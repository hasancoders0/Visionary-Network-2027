import { randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { getPrismaClient } from "@/lib/database/prisma";
import { deleteWorkScreenshot } from "@/lib/storage/backblaze-b2";

export type WorkDiaryCleanupStatus = {
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  lastStatus: "SUCCESS" | "FAILED" | null;
  lastError: string | null;
  cutoffDate: string | null;
  runCount: number;
  deletedScreenshotCount: number;
  deletedSessionCount: number;
  deletedManualEntryCount: number;
  morePending: boolean;
};

const statusDirectory = path.join(process.cwd(), "cron");
const statusPath = path.join(statusDirectory, "work-diary-cleanup-status.json");
const emptyStatus: WorkDiaryCleanupStatus = {
  lastRunAt: null,
  lastSuccessAt: null,
  lastStatus: null,
  lastError: null,
  cutoffDate: null,
  runCount: 0,
  deletedScreenshotCount: 0,
  deletedSessionCount: 0,
  deletedManualEntryCount: 0,
  morePending: false,
};

export function isWorkDiaryCronSecretConfigured() {
  return Boolean(process.env.CRON_WORK_DIARY_SECRET && process.env.CRON_WORK_DIARY_SECRET.length >= 32);
}

export function hasValidWorkDiaryCronAuthorization(authorization: string | null) {
  const secret = process.env.CRON_WORK_DIARY_SECRET;
  if (!secret || secret.length < 32 || !authorization?.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(authorization.slice(7).trim());
  const expected = Buffer.from(secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function readWorkDiaryCleanupStatus(): Promise<WorkDiaryCleanupStatus> {
  try {
    const value = JSON.parse(await readFile(statusPath, "utf8")) as Partial<WorkDiaryCleanupStatus>;
    if (Number.isInteger(value.runCount) && (value.runCount ?? -1) >= 0) return { ...emptyStatus, ...value };
    throw new Error("The Work Diary cron status file has an invalid format.");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return emptyStatus;
    throw error;
  }
}

async function writeStatus(status: WorkDiaryCleanupStatus) {
  await mkdir(statusDirectory, { recursive: true });
  const temporaryPath = path.join(statusDirectory, `.work-diary-cleanup-${randomUUID()}.tmp`);
  await writeFile(temporaryPath, `${JSON.stringify(status, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
  await rename(temporaryPath, statusPath);
}

function dhakaCutoffDate(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const cutoff = new Date(Date.UTC(year, month - 2, 1));
  return cutoff.toISOString().slice(0, 10);
}

async function runCleanup(now: Date) {
  const prisma = getPrismaClient();
  const cutoffDate = dhakaCutoffDate(now);
  const cutoff = new Date(`${cutoffDate}T00:00:00+06:00`);
  const manualCutoff = new Date(`${cutoffDate}T00:00:00.000Z`);
  const screenshots = await prisma.workScreenshot.findMany({
    where: { capturedAt: { lt: cutoff } },
    orderBy: { capturedAt: "asc" },
    take: 250,
    select: { id: true, storageProvider: true, storageKey: true },
  });

  // Delete B2 objects first. If B2 fails, keep their database rows so the next run can retry.
  for (let index = 0; index < screenshots.length; index += 10) {
    await Promise.all(screenshots.slice(index, index + 10).map(async (screenshot) => {
      if (screenshot.storageProvider === "BACKBLAZE_B2" && screenshot.storageKey) await deleteWorkScreenshot(screenshot.storageKey);
    }));
  }
  const deletedScreenshots = screenshots.length
    ? await prisma.workScreenshot.deleteMany({ where: { id: { in: screenshots.map((screenshot) => screenshot.id) } } })
    : { count: 0 };

  const oldSessions = await prisma.workSession.findMany({
    where: { endedAt: { not: null, lt: cutoff }, screenshots: { none: { capturedAt: { gte: cutoff } } } },
    orderBy: { endedAt: "asc" },
    take: 1000,
    select: { id: true },
  });
  const deletedSessions = oldSessions.length
    ? await prisma.workSession.deleteMany({ where: { id: { in: oldSessions.map((session) => session.id) } } })
    : { count: 0 };

  const oldManualEntries = await prisma.projectManualWorkEntry.findMany({ where: { date: { lt: manualCutoff } }, orderBy: { date: "asc" }, take: 1000, select: { id: true } });
  const deletedManualEntries = oldManualEntries.length
    ? await prisma.projectManualWorkEntry.deleteMany({ where: { id: { in: oldManualEntries.map((entry) => entry.id) } } })
    : { count: 0 };

  const oldWorkerManualEntries = await prisma.projectWorkerManualWorkEntry.findMany({ where: { date: { lt: manualCutoff } }, orderBy: { date: "asc" }, take: 1000, select: { id: true } });
  const deletedWorkerManualEntries = oldWorkerManualEntries.length
    ? await prisma.projectWorkerManualWorkEntry.deleteMany({ where: { id: { in: oldWorkerManualEntries.map((entry) => entry.id) } } })
    : { count: 0 };

  const [remainingScreenshots, remainingSessions, remainingManualEntries, remainingWorkerManualEntries] = await Promise.all([
    prisma.workScreenshot.count({ where: { capturedAt: { lt: cutoff } } }),
    prisma.workSession.count({ where: { endedAt: { not: null, lt: cutoff }, screenshots: { none: { capturedAt: { gte: cutoff } } } } }),
    prisma.projectManualWorkEntry.count({ where: { date: { lt: manualCutoff } } }),
    prisma.projectWorkerManualWorkEntry.count({ where: { date: { lt: manualCutoff } } }),
  ]);

  return {
    cutoffDate,
    deletedScreenshotCount: deletedScreenshots.count,
    deletedSessionCount: deletedSessions.count,
    deletedManualEntryCount: deletedManualEntries.count + deletedWorkerManualEntries.count,
    morePending: remainingScreenshots > 0 || remainingSessions > 0 || remainingManualEntries > 0 || remainingWorkerManualEntries > 0,
  };
}

export async function executeWorkDiaryCleanup() {
  const previous = await readWorkDiaryCleanupStatus();
  const lastRunAt = new Date().toISOString();
  try {
    const result = await runCleanup(new Date(lastRunAt));
    const status: WorkDiaryCleanupStatus = {
      ...previous,
      ...result,
      lastRunAt,
      lastSuccessAt: lastRunAt,
      lastStatus: "SUCCESS",
      lastError: null,
      runCount: previous.runCount + 1,
    };
    await writeStatus(status);
    return status;
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : "Unknown Work Diary cleanup error.";
    await writeStatus({ ...previous, lastRunAt, lastStatus: "FAILED", lastError: message, runCount: previous.runCount + 1 });
    throw error;
  }
}
