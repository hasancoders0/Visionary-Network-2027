# Projects

The New Project form is split between `src/components/projects/project-form.tsx`, the searchable `ClientPicker`, and the repeatable `ProjectAssetsField`. It reuses the shared CMS rich-text editor, the public service catalog, the team directory, and the workspace record store.

Project records currently capture the project name, selected client and registration status, client email, service type, delivery status (including Revisions), budget type and conditional amount/currency, start and completion dates, assigned members, repository URL, labeled asset links, and sanitized project brief. Completed projects require a completion date, which cannot be earlier than the start date. Project Owner is intentionally not part of the form.

Client and project changes are stored in this browser preview until the database and email services are connected. Client lookup combines registered demo accounts, existing client invitations, and clients added from the project form; an unregistered client record can later be linked to their account by email.
