# Follow-up notifications

Upcoming and Overdue are derived from the due time. Notified means SMTP accepted the message. Failed means delivery failed or its outcome is unknown. Completed and Cancelled remain available in history.

The notification job sends reminders to the assigned workspace user's business email, falling back to their account email. The current profile preference is respected. WhatsApp delivery is unavailable.

## Production setup

1. Configure WS_SMTP_HOST, WS_SMTP_PORT, WS_EMAIL, WS_PASS and WS_NAME on the server. Port 465 uses implicit TLS, other ports require STARTTLS.
2. Set CRON_FOLLOW_UP_SECRET to a random secret of at least 32 characters.
3. Apply the Prisma migration with the normal deployment process. It enables existing future scheduled reminders.
4. Configure the hosting scheduler to POST /api/cron/follow-up-notifications with Authorization: Bearer <CRON_FOLLOW_UP_SECRET>. A five-minute interval is a reasonable starting point.

The job claims each reminder before sending. An interrupted delivery is marked failed after 15 minutes for manual review to avoid duplicate mail. SMTP acceptance does not guarantee inbox delivery. No scheduler is installed by the application.
