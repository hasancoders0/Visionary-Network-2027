# Dashboard workspace preview

`workspace-preview-store.ts` provides one browser-only record shape for Projects, Tasks, Personal Todo, Leads, Opportunities, and Invoices. Feature pages are rendered from `src/components/dashboard/workspace-records.tsx` and their fields/statuses stay grouped by module there. This is a temporary UI preview store, not an authorization boundary or production persistence layer. Move these records to database models and enforce the same role filters in server actions/API queries before launch.
