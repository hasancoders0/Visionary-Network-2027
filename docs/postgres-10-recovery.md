# PostgreSQL 10 migration recovery

The legacy migration files are unchanged to preserve Prisma checksums. A new
earlier migration creates a temporary function only when `gen_random_uuid()`
is unavailable. It raises an exception if called. The final migration drops
the three database defaults and removes only the marked placeholder. Prisma
generates invoice/payment UUIDs and the outbox writer supplies its own IDs.
Existing UUID values and foreign keys remain unchanged.

Back up the database before changing migration state. Upload both new migration
directories, the updated application build, and the recovery check script.
Run the following in the activated cPanel Node environment from the project
directory, with the intended database configured.

    node scripts/check-legacy-migration-recovery.mjs
    npm run db:migrate:status

For the specific failed `20261225040000_inquiry_mail_outbox` case, only if the
check reports the known failure and no outbox table or billing objects exist,
mark that failed attempt rolled back. This records the failed attempt as
rolled back; it does not undo SQL. If objects exist or the failure differs,
stop and review the actual schema first.

    npx prisma migrate resolve --rolled-back 20261225040000_inquiry_mail_outbox
    npm run db:migrate:deploy
    npm run db:migrate:status

Verify the final status and restart the application. Do not run
`migrate reset` on production. If the database already has other failed
migrations, this procedure does not apply.
