# Invoice flow QA

## Verified

- Admin creates an opportunity, submits a won project request with full-payment billing, and approves it with a team member.
- Project billing survives the request and approval.
- Project-linked and standalone draft invoices save successfully.
- Both PDFs return valid PDF content.
- Standalone invoice view, edit page and update succeed.

## Fix

The running development server retained an older Prisma client without the invoice billing metadata field. Invoice creation failed with a validation error despite the database migrations being current. Regenerated the client and updated the cached client key in `src/lib/database/prisma.ts`.

## Follow-up improvements

- Add automated integration tests using a separate test database for partial payments, milestones, recurring billing and permission boundaries.
- Restrict invoice creation to approved projects if invoices should never be issued for requests still in review.
- Add a consistent development startup check for schema/client mismatches.
- Confirm PDF layout visually and test email delivery using a sandbox mailbox.

## Test records

The test created two QA opportunities and projects. The first invoice attempt failed before saving. The second project and standalone invoice succeeded. Records are labelled with the `QA invoice flow` prefix. No emails were sent.
