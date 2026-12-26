# Manual JSON database backup

In System Settings → Backup and restore, download a JSON file to your computer. Upload it to restore records. No PostgreSQL command-line tools, server backup directory or scheduled job are required.

After selecting a file, select Check status. The report compares primary keys against the connected database and shows new, changed, identical and database-only records by table. This check is read-only. Choose Keep existing records to insert missing records while leaving matching records unchanged. Choose Overwrite matching records to update records with the same primary key and insert missing records. Records absent from the backup are retained in both modes. Type RESTORE to confirm. The comparison must be repeated if the file changes or the check expires after 15 minutes.

The restore runs in one transaction. Schema mismatches, circular dependencies between tables or constraint violations stop the restore and roll back changes. The destination must already have a compatible Prisma schema. Run the appropriate Prisma migrations before restoring into a new database.

Backup and restore use the application's connected `DATABASE_URL`.

Backups cover records in public tables, excluding Prisma migration history. They do not include database schema, uploaded media files, environment variables or server configuration. Files are limited to 64 MB. Use PostgreSQL's native backup tools for larger databases or full disaster recovery.

JSON backups include private data, including authentication records. Store them securely and use only trusted files. Download a fresh backup before an overwrite.
