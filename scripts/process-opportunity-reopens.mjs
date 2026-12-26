import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });
const base = process.env.APP_BASE_URL;
const secret = process.env.CRON_WORK_DIARY_SECRET;
if (!base || !secret || secret.length < 32) {
  console.error("APP_BASE_URL and CRON_WORK_DIARY_SECRET are required.");
  process.exit(1);
}
try {
  const response = await fetch(new URL("/api/cron/opportunity-reopens", base), {
    method: "POST",
    headers: { Authorization: "Bearer " + secret },
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const result = await response.json();
  console.log("Scheduled opportunity reopens processed:", result.reopened);
} catch (error) {
  console.error("Opportunity reopen job failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
}
