import type { Metadata } from "next";
import { connection } from "next/server";
import { checkDatabaseStatus } from "@/lib/database/status";

export const metadata: Metadata = {
  title: "Database status",
  robots: { index: false, follow: false },
};

export default async function DatabaseStatusPage() {
  await connection();
  const status = await checkDatabaseStatus();
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl items-center px-5 py-12">
      <section className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-medium text-slate-500">System status</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Database connection</h1>
        <div className="mt-6 flex items-center gap-3" role="status">
          <span aria-hidden="true" className={`h-3 w-3 rounded-full ${status.connected ? "bg-emerald-500" : "bg-rose-500"}`} />
          <span className={`font-semibold ${status.connected ? "text-emerald-700" : "text-rose-700"}`}>
            {status.connected ? "Connected" : "Connection unavailable"}
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {status.connected ? "The application successfully ran a database query." : "The application could not complete the database query."}
        </p>
        <dl className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
          <div className="flex justify-between gap-4"><dt>Last checked (UTC)</dt><dd>{status.checkedAt}</dd></div>
          <div className="flex justify-between gap-4"><dt>Check duration</dt><dd>{status.durationMs} ms</dd></div>
        </dl>
        <a href="/db-status" className="mt-6 inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Check again
        </a>
      </section>
    </main>
  );
}
