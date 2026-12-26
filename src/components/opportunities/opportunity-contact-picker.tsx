"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { ChevronDown, Search, UserRound } from "lucide-react";
import type { OpportunityContact } from "@/features/opportunities/opportunity-types";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "block text-xs font-semibold text-slate-700";

export function OpportunityContactPicker({ contacts, selected, onSelect }: { contacts: OpportunityContact[]; selected?: OpportunityContact; onSelect: (contact: OpportunityContact | undefined) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return contacts.filter((contact) => !normalized || `${contact.name} ${contact.company} ${contact.email} ${contact.phone}`.toLowerCase().includes(normalized));
  }, [contacts, query]);



  function choose(contact: OpportunityContact) {
    onSelect(contact);
    setQuery(`${contact.name}${contact.company ? ` · ${contact.company}` : ""}`);
    setOpen(false);
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && open && matches.length) {
      event.preventDefault();
      choose(matches[0]);
    }
    if (event.key === "Escape") setOpen(false);
  }

  return <div className="relative">
    <label htmlFor="opportunity-contact-search" className={labelClass}>Client or lead <span className="text-rose-500">*</span></label>
    <Search size={15} className="absolute left-3.5 top-[calc(50%+4px)] -translate-y-1/2 text-slate-400"/>
    <input id="opportunity-contact-search" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="opportunity-contact-options" required={!selected} autoComplete="off" value={open ? query : selected ? `${selected.name}${selected.company ? ` · ${selected.company}` : ""}` : query} onFocus={() => { setQuery(selected ? `${selected.name}${selected.company ? ` · ${selected.company}` : ""}` : query); setOpen(true); }} onKeyDown={onSearchKeyDown} onChange={(event) => { setQuery(event.target.value); onSelect(undefined); setOpen(true); }} className={`${inputClass} pl-9 pr-10`} placeholder="Search existing leads or clients"/>
    <ChevronDown size={15} className={`absolute right-3.5 top-[calc(50%+4px)] -translate-y-1/2 text-slate-400 transition ${open ? "rotate-180" : ""}`}/>
    {open && <div id="opportunity-contact-options" role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl">
      {matches.map((contact) => <button key={contact.id} type="button" role="option" aria-selected={selected?.id === contact.id} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(contact)} className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition hover:bg-slate-50">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={16}/></span>
        <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{contact.name}{contact.company ? ` · ${contact.company}` : ""}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{contact.email || contact.phone || "No email or phone saved"}</span></span>
        <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-semibold ${contact.type === "Lead" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"}`}>{contact.type}</span>
      </button>)}
      {!matches.length && <p className="px-3 py-3 text-xs text-slate-500">No matching lead or client found.</p>}
    </div>}
    {selected && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500"><span className={`rounded px-2 py-1 font-semibold ${selected.type === "Lead" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"}`}>{selected.type}{selected.registrationStatus ? ` · ${selected.registrationStatus}` : ""}</span>{selected.email && <a href={`mailto:${selected.email}`} className="hover:text-primary">{selected.email}</a>}{selected.phone && <a href={`tel:${selected.phone}`} className="hover:text-primary">{selected.phone}</a>}</div>}
  </div>;
}
