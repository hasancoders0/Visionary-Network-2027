"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState } from "react";
import { Building2, MapPin, UserRound } from "lucide-react";

type ClientRecord = {
  id: string;
  fullName: string;
  email: string | null;
  companyName: string | null;
  phone: string | null;
  location: string | null;
  source: string | null;
  registrationStatus: "UNREGISTERED" | "INVITED" | "REGISTERED" | "ARCHIVED";
  createdAt: string;
};

function ClientField({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return <div className="min-w-0 rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</p></div>;
}

const registrationLabels: Record<ClientRecord["registrationStatus"], string> = {
  UNREGISTERED: "Not registered",
  INVITED: "Invitation pending",
  REGISTERED: "Registered",
  ARCHIVED: "Archived",
};

export function ClientDetailPage({ clientId }: { clientId: string }) {
  const [client, setClient] = useState<ClientRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void dashboardFetch(`/api/clients/${encodeURIComponent(clientId)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { client?: ClientRecord; error?: string };
        if (!response.ok || !result.client) throw new Error(result.error ?? "Could not load this client.");
        if (!cancelled) setClient(result.client);
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load this client."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [clientId]);

  if (loading) return <div className="rounded-md border border-border bg-white p-6 text-sm text-slate-500">Loading client…</div>;
  if (!client) return <section className="rounded-md border border-border bg-white p-6 shadow-sm"><p role="alert" className="text-sm text-rose-700">{error || "This client is unavailable."}</p></section>;

  return <div className="w-full space-y-5">
    <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={20} /></span><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Client profile</p><h1 className="mt-1 break-words font-heading text-2xl font-extrabold text-slate-950 sm:text-3xl">{client.fullName}</h1>{client.companyName && <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500"><Building2 size={14} />{client.companyName}</p>}</div></div>
        <span className="inline-flex w-fit whitespace-nowrap rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary">{registrationLabels[client.registrationStatus]}</span>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <ClientField label="Full name" value={client.fullName} />
        <ClientField label="Email" value={client.email} />
        <ClientField label="Phone" value={client.phone} />
        <ClientField label="Company" value={client.companyName} />
        <ClientField label="Location" value={client.location} />
        <ClientField label="Source" value={client.source} />
        <ClientField label="Added" value={new Date(client.createdAt).toLocaleDateString()} />
      </div>
      {client.location && <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={13} />{client.location}</p>}
    </section>
  </div>;
}
