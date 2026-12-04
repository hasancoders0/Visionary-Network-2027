# Feature modules

Keep business logic, hooks, schemas, types, and data access isolated by feature here. UI components live in the central `src/components/` tree and are grouped by their owning feature.

## Component placement

- `src/components/<feature>/` contains components grouped by feature, such as `cms/`, `dashboard/`, `team/`, `homepage/`, `authentication/`, and `project-requests/`.
- `src/components/shared/` contains only cross-feature controls and shells, such as the dashboard shell, site header/footer, and reusable image source field.
- `src/components/public/` contains reusable public page sections, collection layouts, and policy layouts. `src/components/ui/` contains small reusable interface primitives.
- Do not create another `components/` folder inside `src/components/` or `src/features/`. Keep feature logic and data in `src/features/<feature>/`, and keep App Router files focused on route composition and metadata.

- projects/
- tasks/
- leads/
- clients/
- attendance/
- invoices/
- cms/
- project-requests/
- apps/
- authentication/
- dashboard/
- homepage/
- follow-ups/
- team/
