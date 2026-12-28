"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Building2, CalendarDays, MapPin, Mail, Phone, UserRound, Users, Pencil } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ClientInvitationPanel } from "@/components/clients/client-invitation-panel";
import { NewClientPanel } from "@/components/clients/new-client-panel";

type ClientRecord = {
  id: string;
  fullName: string;
  accountEmail: string | null;
  email: string | null;
  companyName: string | null;
  phone: string | null;
  location: string | null;
  source: string | null;
  whatsappNumber: string | null;
  userStatus: string;
  registrationStatus: string;
  createdAt: string;
};

function ClientDetail({ label, value, icon: Icon }: { label: string; value?: string | null; icon: typeof UserRound }) {
  if (!value) return null;
  return <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800"><Icon size={14} className="shrink-0 text-slate-400" />{value}</p></div>;
}

function ClientPreview({ client, onInvite }: { client?: ClientRecord; onInvite: () => void }) {
  if (!client) return <div className="flex min-h-72 flex-col items-center justify-center text-center text-sm text-slate-500"><span className="mb-3 flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Users size={18}/></span>Select a client to view their details.</div>;
  const status = client.registrationStatus === "REGISTERED" ? "Registered account" : client.registrationStatus.replaceAll("_", " ").toLowerCase();
  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={18}/></span><div className="min-w-0"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{client.fullName}</h2><span className="mt-2 inline-flex rounded-md bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold leading-4 text-emerald-700">{status}</span></div></div>
    {client.userStatus === "UNREGISTERED" && client.email && <button type="button" onClick={onInvite} className="inline-flex rounded-md bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover">Invite to register</button>}
    <div className="grid grid-cols-1 gap-y-4"><ClientDetail label="Account email" value={client.accountEmail} icon={Mail}/><ClientDetail label="Account status" value={client.userStatus.replaceAll("_", " ").toLowerCase()} icon={UserRound}/><ClientDetail label="Contact email" value={client.email} icon={Mail}/><ClientDetail label="Company" value={client.companyName} icon={Building2}/><ClientDetail label="Phone" value={client.phone} icon={Phone}/><ClientDetail label="WhatsApp" value={client.whatsappNumber} icon={Phone}/><ClientDetail label="Location" value={client.location} icon={MapPin}/><ClientDetail label="Source" value={client.source} icon={UserRound}/><ClientDetail label="Client since" value={new Date(client.createdAt).toLocaleDateString()} icon={CalendarDays}/></div>
  </div>;
}

export function ClientDirectoryPage() {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [invite, setInvite] = useState<{ name: string; email: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void dashboardFetch("/api/clients", { cache: "no-store" }).then(async (response) => {
      const result = await response.json() as { clients?: ClientRecord[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load clients.");
      if (!cancelled) {
        const nextClients = result.clients ?? [];
        setClients(nextClients);
        setSelectedId(current => nextClients.some(client => client.id === current) ? current : nextClients[0]?.id ?? "");
      }
    }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load clients."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refreshVersion]);

  const selectedClient = useMemo(() => clients.find((client) => client.id === selectedId) ?? clients[0], [clients, selectedId]);
  const columns = useMemo<DataTableColumn<ClientRecord>[]>(() => [
    { id: "name", header: "Client", cell: (client) => <span className="font-semibold text-slate-900">{client.fullName}</span>, sortValue: (client) => client.fullName, className: "min-w-48" },
    { id: "status", header: "Account status", cell: (client) => <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${client.userStatus === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{client.userStatus.replaceAll("_", " ").toLowerCase()}</span>, sortValue: (client) => client.userStatus },
    { id: "created", header: "Client since", cell: (client) => <span className="whitespace-nowrap text-slate-500">{new Date(client.createdAt).toLocaleDateString()}</span>, sortValue: (client) => client.createdAt },
    { id: "actions", header: "Actions", cell: (client) => <Link href={`/clients/${encodeURIComponent(client.id)}/edit`} onClick={(event) => event.stopPropagation()} aria-label={`Edit ${client.fullName}`} title="Edit client account" className="relative z-20 inline-flex size-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><Pencil size={14}/></Link>, className: "w-20 text-center" },
  ], []);

  const table = <DataTable rows={clients} columns={columns} getRowId={(client) => client.id} selectedRowId={selectedClient?.id} onRowSelect={(client) => { setSelectedId(client.id); setInvite(null); setCreating(false); }} getSearchText={(client) => [client.fullName, client.companyName, client.accountEmail, client.email, client.phone, client.location].filter(Boolean).join(" ")} searchPlaceholder="Search clients" loading={loading} title="Client directory" description={`${clients.length} ${clients.length === 1 ? "client" : "clients"}`} emptyTitle="No clients yet" emptyDescription="Add a client to get started." variant="plain" />;

  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout icon={<Users size={18}/>} title="Clients" description="Review client accounts, contact details, and the relationships or projects connected to them." headerAction={<button type="button" onClick={() => { setInvite(null); setCreating(true); }} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover">New Client</button>} leftPanel={table} rightPanel={creating ? <NewClientPanel onCancel={() => setCreating(false)} onSaved={(id) => { setSelectedId(id); setCreating(false); setRefreshVersion(version => version + 1); }}/> : invite ? <ClientInvitationPanel key={invite.email} name={invite.name} email={invite.email} onCancel={() => setInvite(null)} onSent={() => setRefreshVersion(version => version + 1)}/> : <ClientPreview client={selectedClient} onInvite={() => selectedClient?.email && setInvite({ name: selectedClient.fullName, email: selectedClient.email })}/>} rightPanelLabel="Selected client details" rightPanelClassName="flex flex-col"/>
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800">{error}</p>}
    <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Clients can be registered or unregistered. Invite an unregistered client when portal access is needed.</p>
  </div>;
}
