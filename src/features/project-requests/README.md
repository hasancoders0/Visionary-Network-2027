# Project requests

The public form at `/project-request` submits to `POST /api/inquiries`. Service and product links can prefill the form. The server validates contact details, request information, consent and WhatsApp numbers before saving to PostgreSQL.

Administrators can review inquiries and update their status at `/inquiries`. The header notification link shows the number of new inquiries and opens the New filter. Notifications refresh on navigation, window focus and every minute. Email and WhatsApp links open the administrator's chosen communication app. No automatic outbound messages are sent.

Apply the Prisma migrations and generate the client when deploying. Browser-only preview records from the previous implementation are not migrated automatically.

## Spam protection

The public form includes a hidden honeypot. The API uses an atomic PostgreSQL fixed-window counter and returns HTTP 429 after the limit. No external CAPTCHA service is required.

By default, the limiter uses a shared limit of 60 submissions per 10 minutes. Set `TRUST_PROXY_HEADERS=true` only when your trusted reverse proxy overwrites incoming `X-Forwarded-For` headers. With that setting, each address receives 5 attempts per 10 minutes. Addresses are HMAC-hashed using `AUTH_SECRET`. Periodically remove rate-window rows older than 24 hours as part of database maintenance.
