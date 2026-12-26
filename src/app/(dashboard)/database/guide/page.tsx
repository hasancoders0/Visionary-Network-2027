import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

export const metadata = { title: "Database guide" };
export const dynamic = "force-dynamic";

const sections = [
  ["Getting started", "Choose Guide from Database, then return to the terminal. Select a table in Database information to inspect its columns and types. Use SELECT template to populate the editor. Run with the button or Ctrl / Cmd + Enter."],
  ["SQL syntax", "Run one statement at a time. Quote mixed-case table and column names with double quotes. Use single quotes for text and UUID values. Escape a single quote inside text by doubling it."],
  ["Reading records", "SELECT supports named columns or *, WHERE, ORDER BY and LIMIT. Results are capped at 200 rows. Filters support comparisons, LIKE, ILIKE, AND, OR and IS NULL. Select only the columns you need for large records."],
  ["Creating records", "Use INSERT with an explicit column list and VALUES. IDs and updatedAt are generated when omitted. Supply all other required fields that lack database defaults. Check the table schema and existing unique slugs before inserting."],
  ["Editing records", "UPDATE requires a WHERE clause. First run a SELECT with the same filter to verify the target records. The editor updates updatedAt automatically when available. Confirm the change when prompted."],
  ["Deleting records", "DELETE requires a WHERE clause and confirmation. Review related records and database backups first. Foreign key rules can delete or modify related records. A write affecting more than 100 directly returned rows is rolled back."],
  ["Access and limitations", "Only listed tables are available. User accounts are read-only. Joins, functions, subqueries, schema changes and multiple statements are unsupported. Direct SQL bypasses application validation. Use the application for account management and billing."],
  ["Troubleshooting", "If a query is rejected, check quoted names, supported syntax, required fields, data types, unique values and foreign keys. Queries time out after five seconds. Changes rejected by the database are rolled back."]
];

const examples = [
  'SELECT "id", "title", "slug" FROM "Service" LIMIT 20;',
  'SELECT "id", "title" FROM "Service" WHERE "title" ILIKE \'%design%\' ORDER BY "title" LIMIT 20;',
  'INSERT INTO "Tool" ("title", "slug", "summary", "externalUrl")\nVALUES (\'Example\', \'example\', \'Summary\', \'https://example.com\');',
  'UPDATE "Service" SET "title" = \'New title\' WHERE "id" = \'00000000-0000-0000-0000-000000000000\';',
  'DELETE FROM "Service" WHERE "id" = \'00000000-0000-0000-0000-000000000000\';'
];

export default async function DatabaseGuidePage() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") notFound();
  return <div className="workspace-directory-layout">
    <WorkspacePageLayout icon={<BookOpen size={20}/>} title="Database guide" description="SQL terminal reference and safe database workflows."
      headerAction={<Link href="/database" className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-slate-50"><ArrowLeft size={16}/> Database</Link>}
      leftPanel={<div className="max-w-4xl space-y-7">{sections.map(([title, description], index) => <section key={title} id={"section-" + index} className="scroll-mt-24 space-y-2">
        <h2 className="text-base font-bold text-slate-900">{title}</h2><p className="text-sm leading-6 text-slate-600">{description}</p>
        {index >= 2 && index <= 5 && <pre className="overflow-x-auto rounded-md bg-slate-950 p-4 text-sm leading-6 text-slate-100"><code>{examples[index === 2 ? 0 : index === 3 ? 2 : index === 4 ? 3 : 4]}</code></pre>}
        {index === 2 && <pre className="overflow-x-auto rounded-md bg-slate-950 p-4 text-sm leading-6 text-slate-100"><code>{examples[1]}</code></pre>}
      </section>)}
      <p className="text-sm text-slate-500">Replace example IDs and values with records from your database before running a write.</p></div>}
      rightPanel={<div><h2 className="font-semibold">On this page</h2><nav aria-label="Guide sections" className="mt-3 space-y-1">{sections.map(([title], index) => <a key={title} href={"#section-" + index} className="block rounded-md px-2 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-primary">{title}</a>)}</nav></div>}
    />
  </div>;
}
