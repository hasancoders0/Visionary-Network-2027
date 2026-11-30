# Follow-ups

The dashboard separates upcoming reminders into two views:

- **Follow-ups** (`/apps/follow-ups`): upcoming scheduled reminders across the staff workspace. It belongs under the dashboard Apps group. Admins, Employees, and Salespeople may access it; Clients must not.
- **My Follow-ups** (`/my-follow-ups`): only the signed-in user's own scheduled reminders. All roles, including Clients, may access this private view from the avatar menu; it must not appear in the sidebar.

Follow-up records should connect an owner to a project, lead, or opportunity and include due date/time, Email or WhatsApp channel, consent/eligibility, status, and delivery result. Email/WhatsApp sending and scheduled jobs/cron are future integrations; current pages are empty previews and send nothing.

Enforce access in server actions/API handlers and database queries. The team page must exclude Clients at the query boundary; the personal page must filter by authenticated user ID. Do not rely on hiding navigation alone.
