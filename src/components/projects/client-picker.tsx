"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Plus, Search, UserRound } from "lucide-react";
import { type ClientDirectoryRecord } from "@/features/clients/client-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "block text-xs font-semibold text-slate-700";

const statusClasses: Record<ClientDirectoryRecord["registrationStatus"], string> = {
  Registered: "bg-emerald-50 text-emerald-700",
  "Invitation pending": "bg-amber-50 text-amber-700",
  "Not registered": "bg-slate-100 text-slate-600",
};

export function ClientPicker({ selected, onSelect }: { selected: ClientDirectoryRecord | null; onSelect: (client: ClientDirectoryRecord | null) => void }) {
  const [clients, setClients] = useState<ClientDirectoryRecord[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    dashboardFetch("/api/clients", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data = await response.json() as { clients?: { id: string; fullName: string; email: string | null; accountEmail: string | null; registrationStatus: string }[]; error?: string };
        if (!response.ok) throw new Error(data.error || "Could not load clients.");
        if (!controller.signal.aborted) setClients((data.clients ?? []).map(c => ({
          id: c.id, fullName: c.fullName, email: c.email ?? c.accountEmail ?? "",
          registrationStatus: c.registrationStatus === "REGISTERED" ? "Registered" : c.registrationStatus === "INVITED" ? "Invitation pending" : "Not registered"
        })).filter(c => c.email) as ClientDirectoryRecord[]);
      }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load clients."); });
    return () => controller.abort();
  }, []);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return clients.filter((client) => !term || `${client.fullName} ${client.email}`.toLowerCase().includes(term));
  }, [clients, query]);

  function selectClient(client: ClientDirectoryRecord) {
    onSelect(client);
    setQuery("");
    setOpen(false);
    setAdding(false);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && open && matches.length) {
      event.preventDefault();
      selectClient(matches[0]);
    }
    if (event.key === "Escape") setOpen(false);
  }

  function createClient() {
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!newName.trim()) { setError("Enter the client’s full name."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) { setError("Enter a valid email address."); return; }
    const existing = clients.find((client) => client.email === normalizedEmail);
    if (existing) {
      selectClient(existing);
      setError("");
      return;
    }
    const client: ClientDirectoryRecord = { id: "pending-" + crypto.randomUUID(), fullName: newName.trim(), email: normalizedEmail, registrationStatus: "Not registered" };
    setClients(current => [...current, client]);
    selectClient(client);
    setNewName("");
    setNewEmail("");
    setError("");
  }

  return (
    <div>
      <label className={labelClass} htmlFor="project-client-search">Client name <span className="text-rose-500">*</span></label>
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-[calc(50%+4px)] -translate-y-1/2 text-slate-400" />
        <input
          id="project-client-search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="project-client-options"
          autoComplete="off"
          required={!selected}
          value={selected ? selected.fullName : query}
          onFocus={() => { setOpen(true); setAdding(false); }}
          onKeyDown={handleSearchKeyDown}
          onChange={(event) => { onSelect(null); setQuery(event.target.value); setOpen(true); setError(""); }}
          className={`${inputClass} pl-9 pr-10`}
          placeholder="Search existing clients by name or email"
        />
        <ChevronDown size={15} className={`absolute right-3.5 top-[calc(50%+4px)] -translate-y-1/2 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
        {open && !adding && <div id="project-client-options" role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl">
          {matches.map((client) => <button key={client.id} type="button" role="option" aria-selected={selected?.id === client.id} onMouseDown={(event) => event.preventDefault()} onClick={() => selectClient(client)} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition hover:bg-slate-50">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={16}/></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{client.fullName}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{client.email}</span></span>
            <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-semibold ${statusClasses[client.registrationStatus]}`}>{client.registrationStatus}</span>
          </button>)}
          {!matches.length && <p className="px-3 py-3 text-xs text-slate-500">No matching client found.</p>}
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setAdding(true); setNewName(query || selected?.fullName || ""); setNewEmail(""); setError(""); }} className="mt-1 flex w-full items-center gap-2 rounded-md border-t border-slate-100 px-3 py-3 text-left text-xs font-semibold text-primary hover:bg-blue-50"><Plus size={15}/>Add a new client</button>
        </div>}
      </div>

      {selected && <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]"><span className={`rounded px-2 py-1 font-semibold ${statusClasses[selected.registrationStatus]}`}>{selected.registrationStatus}</span>{selected.registrationStatus === "Not registered" && <span className="text-slate-500">This client does not have a workspace account yet.</span>}{selected.registrationStatus === "Invitation pending" && <span className="text-slate-500">The client invitation has not been accepted yet.</span>}</div>}

      {adding && <section className="mt-3 rounded-md border border-blue-100 bg-blue-50/40 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="text-xs font-bold text-slate-800">Add a client</h3><p className="mt-1 text-[11px] leading-5 text-slate-500">The client will be saved with the project. You can invite them separately.</p></div><button type="button" onClick={() => { setAdding(false); setError(""); }} className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-white">Cancel</button></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className={labelClass}>Full name<input autoFocus value={newName} onChange={(event) => { setNewName(event.target.value); setError(""); }} className={inputClass} placeholder="Client’s full name" /></label><label className={labelClass}>Email<input type="email" value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setError(""); }} className={inputClass} placeholder="name@example.com" /></label></div>{error && <p role="alert" className="mt-2 text-[11px] text-rose-700">{error}</p>}<button type="button" onClick={createClient} className="mt-3 inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-bold text-white hover:bg-primary-hover"><Check size={14}/>Add and select client</button></section>}
    </div>
  );
}
