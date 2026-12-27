import "server-only";
import { getPrismaClient } from "@/lib/database/prisma";

type Status = { connected: boolean; checkedAt: string; durationMs: number };

// Share a short-lived result so public traffic cannot trigger a query per visit.
let recent: { expires: number; result: Promise<Status> } | undefined;

export function checkDatabaseStatus(): Promise<Status> {
  const now = Date.now();
  if (recent && recent.expires > now) return recent.result;
  const result = (async (): Promise<Status> => {
    const start = Date.now();
    let connected = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        getPrismaClient().$queryRaw`SELECT 1`,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Database check timed out.")), 8000);
        }),
      ]);
      connected = true;
    } catch {
      // Connection details and database errors must never reach the public page.
    } finally {
      if (timer) clearTimeout(timer);
    }
    return { connected, checkedAt: new Date().toISOString(), durationMs: Date.now() - start };
  })();
  recent = { expires: now + 5000, result };
  return result;
}
