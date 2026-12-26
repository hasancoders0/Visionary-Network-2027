"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { emptyTerms } from "@/components/billing/billing-terms-fields";
import { ProjectBillingFields, billingTypeForBudget } from "@/components/billing/project-billing-fields";
import { budgetTypeForBilling, type BillingTerms } from "@/features/billing/types";
import { projectCurrencies } from "@/features/projects/project-options";
import { FolderKanban } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ProjectPageSkeleton } from "@/components/projects/project-page-skeleton";

type Details = { viewerRole: string; clients: { id: string; fullName: string }[]; leads: { id: string; contactName: string }[]; services: { id: string; title: string }[]; opportunity: { clientId: string | null; leadId: string | null; serviceId: string | null; estimatedValue: string; currency: string } };
const field = "mt-2 w-full rounded-md border border-slate-200 bg-white p-3 text-sm outline-none focus:border-primary";
export function WonProjectRequest({ id }: { id: string }) {
  const router = useRouter();
  const [details, setDetails] = useState<Details | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [brief, setBrief] = useState("");
  const [startDate, setStartDate] = useState("");
  const [completionDate, setCompletionDate] = useState("");
  const [currency, setCurrency] = useState<(typeof projectCurrencies)[number]>("USD");
  const [budget, setBudget] = useState("");
  const [billingTerms, setBillingTerms] = useState<BillingTerms>({ ...emptyTerms, billingType: "FULL", schedule: "ON_COMPLETION" });
  const budgetType = budgetTypeForBilling(billingTerms.billingType ?? "FULL");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/opportunity-editor?id=" + encodeURIComponent(id) + "&view=1", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as Details & { error?: string };
        if (!response.ok || !result.opportunity) throw new Error(result.error || "Opportunity unavailable.");
        if (!controller.signal.aborted) {
          setDetails(result);
          setBudget(result.opportunity.estimatedValue);
          setCurrency(projectCurrencies.find(c => c === result.opportunity.currency) ?? "USD");
          const contact = result.clients.find((c) => c.id === result.opportunity.clientId)?.fullName ?? result.leads.find((c) => c.id === result.opportunity.leadId)?.contactName;
          const service = result.services.find((s) => s.id === result.opportunity.serviceId)?.title;
          if (contact) setName(contact + (service ? " · " + service : ""));
          setNote(sessionStorage.getItem("opportunity-won-note:" + id) ?? "");
          const reviewResponse = await dashboardFetch("/api/project-review?opportunityId=" + encodeURIComponent(id), { signal: controller.signal, cache: "no-store" });
          if (!reviewResponse.ok) throw new Error("Could not load project review.");
          const review = await reviewResponse.json() as { revision: null | { name: string; brief: string; budgetType: string; budget: string; currency?: string; startDate: string; completionDate: string; feedback: string; billingTerms?: BillingTerms } };
          if (!controller.signal.aborted && review.revision) {
            const revision = review.revision;
            const terms = revision.billingTerms ?? emptyTerms;
            const billingType = billingTypeForBudget(revision.budgetType === "NO_BUDGET" ? "No budget" : revision.budgetType === "FIXED_PRICE" ? "Fixed price" : revision.budgetType, terms);
            setBillingTerms({ ...terms, billingType, ...(["HOURLY", "MONTHLY", "WEEKLY"].includes(billingType) ? { rate: terms.rate || revision.budget } : {}) });
            setCurrency(projectCurrencies.find(c => c === revision.currency) ?? projectCurrencies.find(c => c === result.opportunity.currency) ?? "USD");
            setFeedback(revision.feedback); setName(revision.name); setBrief(revision.brief);
            setBudget(revision.budget);
            setStartDate(revision.startDate); setCompletionDate(revision.completionDate);
          }
        }
      }).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load opportunity."); });
    return () => controller.abort();
  }, [id]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (billingTerms.billingType === "MILESTONE" && !billingTerms.milestones?.length) { setError("Add at least one milestone."); return; }
    setSaving(true); setError("");
    try {
      const response = await dashboardFetch(feedback ? "/api/project-review" : "/api/won-project-request", { method: feedback ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: id, name, note, brief, startDate, completionDate, budgetType, budget, currency, billingTerms }) });
      const result = await response.json() as { projectId?: string; error?: string };
      if (!response.ok || !result.projectId) throw new Error(result.error || "Submission failed.");
      sessionStorage.removeItem("opportunity-won-note:" + id);
      router.push(details?.viewerRole === "SALESPERSON" ? "/my-won-projects" : "/projects/" + result.projectId); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Submission failed."); setSaving(false); }
  }
  if (!details && !error) return <ProjectPageSkeleton mode="form" subject="project request" />;
  if (!details) return <p role="alert" className="text-sm text-rose-700">{error}</p>;
  const item = details.opportunity;
  const contact = details.clients.find((c) => c.id === item.clientId)?.fullName ?? details.leads.find((c) => c.id === item.leadId)?.contactName ?? "Unavailable";
  const service = details.services.find((s) => s.id === item.serviceId)?.title ?? "Unavailable";
  return <WorkspacePageLayout icon={<FolderKanban size={18}/>} title={feedback ? "Revise project request" : "Submit project request"} description="Record the won deal and send the project to an administrator for review."
    rightPanelLabel="Deal summary" leftPanel={<form id="won-project-request" onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-semibold">Project name<input required maxLength={180} className={field} value={name} onChange={(e) => setName(e.target.value)} /></label>
      {feedback ? <div className="rounded-md bg-blue-50 p-4 text-sm"><p className="font-bold">Admin feedback</p><p className="mt-2 whitespace-pre-wrap">{feedback}</p></div> : <label className="block text-sm font-semibold">Deal note<textarea required maxLength={5000} rows={4} className={field} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Summarize the agreement with the customer." /></label>}
      <label className="block text-sm font-semibold">Project brief<textarea required maxLength={20000} rows={6} className={field} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Describe the agreed scope and deliverables." /></label>
      <section className="space-y-3 border-t border-slate-200 pt-4">
        <h2 className="font-bold">Billing information</h2>
        <ProjectBillingFields value={billingTerms} onChange={setBillingTerms} budget={budget} onBudget={setBudget} currency={currency} onCurrency={setCurrency}/>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Preferred start date<input type="date" className={field} value={startDate} onChange={(e) => setStartDate(e.target.value)}/></label>
        <label className="block text-sm font-semibold">Target completion date<input type="date" min={startDate || undefined} className={field} value={completionDate} onChange={(e) => setCompletionDate(e.target.value)}/></label>
      </div>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </form>} rightPanel={<div className="space-y-5"><h2 className="font-bold">Deal summary</h2>
      {[["Contact", contact], ["Service", service], ["Agreed value", item.currency + " " + item.estimatedValue]].map(([label, value]) => <div key={label}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>)}
      <button form="won-project-request" type="submit" disabled={saving} className="h-10 w-full rounded-md bg-primary text-sm font-bold text-white disabled:opacity-60">{saving ? "Submitting…" : feedback ? "Resubmit for review" : "Mark won and submit for review"}</button>
      <Link href={"/opportunities/" + id} className="block text-center text-xs text-primary">Cancel</Link>
    </div>} />;
}
