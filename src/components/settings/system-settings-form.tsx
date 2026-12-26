"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, Save, Mail, Database, RefreshCw } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ActionButton } from "@/components/ui/action-button";
import { ActionFeedback, type ActionNotice } from "@/components/ui/action-feedback";
import { refreshDashboardCache, getDashboardCacheStatus } from "@/features/dashboard/dashboard-cache";
import { systemDefaults, systemTimezones, systemDateFormats, systemCurrencies } from "@/lib/system/shared";
import { DatabaseBackupSettings } from "@/components/settings/database-backup-settings";

type SettingsValues = typeof systemDefaults;
type Status = { database: boolean; smtpConfigured: boolean; senderEmail: string; environment: string; version: string };
const input = "block w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-primary";
export function SystemSettingsForm() {
  const router = useRouter();
  const [values, setValues] = useState<SettingsValues>(systemDefaults);
  const [status, setStatus] = useState<Status | null>(null);
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [cacheStatus, setCacheStatus] = useState<ReturnType<typeof getDashboardCacheStatus> | null>(null);
  useEffect(() => {
    const update = () => setCacheStatus(getDashboardCacheStatus());
    update();
    const timer = window.setInterval(update, 5000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    fetch("/api/system-settings", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load settings.");
      setValues(data.settings); setStatus(data.status);
    }).catch(error => setNotice({ kind: "error", text: error.message }));
  }, []);
  async function submit(method: "PUT" | "POST", action?: string) {
    setBusy(action || "save"); setNotice(null);
    try {
      const response = await fetch("/api/system-settings", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(action ? { action } : values) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request failed.");
      if (action === "clear-cache") { refreshDashboardCache(); setNotice({ kind: "success", text: "Public cache invalidated and this dashboard session refreshed." }); }
      else if (action === "test-email") setNotice({ kind: "success", text: "Test email accepted for " + result.recipient + "." });
      else { setNotice({ kind: "success", text: "System settings saved." }); router.refresh(); }
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Request failed." }); }
    finally { setBusy(null); }
  }
  function select(key: "timezone" | "dateFormat" | "defaultCurrency", label: string, options: string[]) {
    return <label className="block space-y-1.5 text-sm font-medium"><span>{label}</span><select className={input} value={values[key]} onChange={event => setValues(prev => ({ ...prev, [key]: event.target.value }))}>{options.map(option => <option key={option}>{option}</option>)}</select></label>;
  }
  return <WorkspacePageLayout icon={<Settings size={20}/>} title="System settings" description="Manage workspace defaults, email and cache."
    headerAction={<ActionButton size="sm" disabled={Boolean(busy) || !status} loading={busy === "save"} onClick={() => submit("PUT")} icon={<Save size={16}/>} iconPosition="left">{busy === "save" ? "Saving…" : "Save settings"}</ActionButton>}
    leftPanel={<div className="space-y-6"><ActionFeedback notice={notice} onDismiss={dismiss}/>
      <section className="space-y-4 border-b border-border pb-6"><h2 className="font-semibold">General settings</h2><div className="grid gap-4 md:grid-cols-2">
        {select("timezone", "Timezone", systemTimezones)}{select("dateFormat", "Date format", systemDateFormats)}{select("defaultCurrency", "Default currency", systemCurrencies)}
      </div></section>
      <section className="space-y-4"><h2 className="font-semibold">Email settings</h2><div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-medium"><span>Sender name</span><input className={input} placeholder="Workspace sender name" value={values.senderName} onChange={event => setValues(prev => ({ ...prev, senderName: event.target.value }))}/></label>
        <div className="space-y-1.5 text-sm"><span className="font-medium">Sender email</span><p className={input + " bg-slate-50"}>{status?.senderEmail || "Not configured"}</p></div>
      </div><p className="text-xs text-slate-500">The sender address and SMTP credentials are configured on the server.</p>
      <ActionButton size="sm" variant="outline" disabled={Boolean(busy) || !status?.smtpConfigured} loading={busy === "test-email"} onClick={() => submit("POST", "test-email")} icon={<Mail size={15}/>} iconPosition="left">{busy === "test-email" ? "Sending…" : "Send test email to my account"}</ActionButton></section>
      <DatabaseBackupSettings/>
    </div>}
    rightPanel={<div className="space-y-5"><section className="space-y-3"><h2 className="flex items-center gap-2 font-semibold"><Database size={17}/>System information</h2>
      <dl className="space-y-2 text-sm"><div><dt className="text-slate-500">Environment</dt><dd>{status?.environment || "Loading..."}</dd></div><div><dt className="text-slate-500">Database</dt><dd>{status ? status.database ? "Connected" : "Unavailable" : "Loading..."}</dd></div><div><dt className="text-slate-500">Version</dt><dd>{status?.version || "—"}</dd></div><div><dt className="text-slate-500">SMTP</dt><dd>{status ? status.smtpConfigured ? "Configured" : "Not configured" : "Loading..."}</dd></div></dl>
    </section><section className="space-y-3 border-t border-border pt-5"><h2 className="font-semibold">Cache management</h2>
      <dl className="space-y-2 text-sm"><div><dt className="text-slate-500">Public website</dt><dd>15-minute settings cache</dd></div>
      <div><dt className="text-slate-500">Dashboard session</dt><dd>{cacheStatus ? cacheStatus.active ? `Active · ${cacheStatus.entries} cached responses · ${cacheStatus.minutes} min` : "Inactive" : "Loading..."}</dd></div></dl>
      <p className="text-xs text-slate-500">Clearing invalidates public pages and refreshes this browser session.</p>
      <ActionButton size="sm" variant="outline" disabled={Boolean(busy)} loading={busy === "clear-cache"} onClick={() => submit("POST", "clear-cache")} icon={<RefreshCw size={15}/>} iconPosition="left">{busy === "clear-cache" ? "Clearing…" : "Clear cache"}</ActionButton>
    </section></div>}
  />;
}

