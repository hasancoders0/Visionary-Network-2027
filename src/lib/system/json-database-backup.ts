import { Client } from "pg";

export const maxBackupBytes = 64 * 1024 * 1024;
type Column = { table_name: string; column_name: string; generated: string; identity: string };
type Key = { table_name: string; column_name: string };
type ForeignKey = { child: string; parent: string };
const quote = (name: string) => '"' + name.replaceAll('"', '""') + '"';
const tableSql = (name: string) => '"public".' + quote(name);

async function connect() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("The selected database is not configured.");
  const client = new Client({ connectionString, connectionTimeoutMillis: 15000 });
  await client.connect();
  return client;
}

async function schema(client: Client) {
  const columns = (await client.query<Column>(`
    SELECT c.table_name, c.column_name,
      COALESCE(to_jsonb(c)->>'is_generated', 'NEVER') AS generated, c.is_identity AS identity
    FROM information_schema.columns c
    JOIN information_schema.tables t ON t.table_schema=c.table_schema AND t.table_name=c.table_name
    WHERE c.table_schema='public' AND t.table_type='BASE TABLE' AND c.table_name <> '_prisma_migrations'
    ORDER BY c.table_name, c.ordinal_position`)).rows;
  const keys = (await client.query<Key>(`
    SELECT k.table_name, k.column_name FROM information_schema.table_constraints t
    JOIN information_schema.key_column_usage k ON t.constraint_name=k.constraint_name
      AND t.table_schema=k.table_schema AND t.table_name=k.table_name
    WHERE t.table_schema='public' AND t.constraint_type='PRIMARY KEY'
    ORDER BY k.table_name, k.ordinal_position`)).rows;
  const foreign = (await client.query<ForeignKey>(`
    SELECT child.relname AS child, parent.relname AS parent
    FROM pg_constraint c JOIN pg_class child ON child.oid=c.conrelid
    JOIN pg_namespace ns ON ns.oid=child.relnamespace
    JOIN pg_class parent ON parent.oid=c.confrelid
    JOIN pg_namespace pn ON pn.oid=parent.relnamespace
    WHERE c.contype='f' AND ns.nspname='public' AND pn.nspname='public'`)).rows;
  const tables = new Map<string, { columns: Column[]; keys: string[] }>();
  for (const c of columns) {
    if (!tables.has(c.table_name)) tables.set(c.table_name, { columns: [], keys: [] });
    tables.get(c.table_name)!.columns.push(c);
  }
  for (const k of keys) tables.get(k.table_name)?.keys.push(k.column_name);
  return { tables, foreign };
}

export async function exportJsonBackup() {
  const client = await connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const { tables } = await schema(client);
    const parts: string[] = [];
    let size = 0;
    for (const name of tables.keys()) {
      const result = await client.query<{ rows: string }>(
        `SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json)::text AS rows FROM ${tableSql(name)} t`
      );
      const part = JSON.stringify(name) + ":" + result.rows[0].rows;
      size += Buffer.byteLength(part);
      if (size > maxBackupBytes - 1024) throw new Error("JSON backup exceeds the 64 MB limit.");
      parts.push(part);
    }
    await client.query("COMMIT");
    return '{"format":"vnet-postgres-json","version":1,"createdAt":' + JSON.stringify(new Date().toISOString()) + ',"tables":{' + parts.join(",") + "}}";
  } catch (error) { await client.query("ROLLBACK").catch(() => {}); throw error; }
  finally { await client.end(); }
}

export function inspectJsonBackup(text: string) {
  if (Buffer.byteLength(text) > maxBackupBytes) throw new Error("JSON backup exceeds the 64 MB limit.");
  let data: { format?: unknown; version?: unknown; tables?: unknown };
  try { data = JSON.parse(text); } catch { throw new Error("Invalid JSON backup."); }
  if (!data || data.format !== "vnet-postgres-json" || data.version !== 1 || !data.tables || typeof data.tables !== "object" || Array.isArray(data.tables))
    throw new Error("Unsupported JSON backup format.");
  const tables = data.tables as Record<string, unknown>;
  for (const rows of Object.values(tables))
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row !== "object" || Array.isArray(row))) throw new Error("Invalid table records.");
  return tables as Record<string, Record<string, unknown>[]>;
}

export async function compareJsonBackup(text: string) {
  const incoming = inspectJsonBackup(text);
  const client = await connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await client.query("SET LOCAL statement_timeout = '120s'");
    const { tables } = await schema(client);
    const report: { table: string; added: number; changed: number; identical: number; databaseOnly: number }[] = [];
    for (const [name, rows] of Object.entries(incoming)) {
      const table = tables.get(name);
      if (!table || (rows.length && !table.keys.length)) throw new Error("Backup columns or primary keys do not match the destination schema.");
      const allowed = new Set(table.columns.map(c => c.column_name));
      if (rows.some(row => Object.keys(row).some(key => !allowed.has(key)) || table.keys.some(key => row[key] == null)))
        throw new Error("Backup columns or primary keys do not match the destination schema.");
      if (!table.keys.length) continue;
      const match = table.keys.map(key => `d.${quote(key)} = b.${quote(key)}`).join(" AND ");
      const marker = quote(table.keys[0]);
      const result = await client.query<{ added: string; changed: string; identical: string; database_only: string }>(`
        WITH backup AS (
          SELECT * FROM jsonb_populate_recordset(NULL::${tableSql(name)}, ($1::jsonb -> 'tables' -> $2::text))
        )
        SELECT count(*) FILTER (WHERE d.${marker} IS NULL)::text AS added,
          count(*) FILTER (WHERE d.${marker} IS NOT NULL AND to_jsonb(d) IS DISTINCT FROM to_jsonb(b))::text AS changed,
          count(*) FILTER (WHERE d.${marker} IS NOT NULL AND to_jsonb(d) IS NOT DISTINCT FROM to_jsonb(b))::text AS identical,
          (SELECT count(*) FROM ${tableSql(name)} d WHERE NOT EXISTS (SELECT 1 FROM backup b WHERE ${match}))::text AS database_only
        FROM backup b LEFT JOIN ${tableSql(name)} d ON ${match}`, [text, name]);
      const counts = result.rows[0];
      report.push({ table: name, added: Number(counts.added), changed: Number(counts.changed), identical: Number(counts.identical), databaseOnly: Number(counts.database_only) });
    }
    await client.query("COMMIT");
    return report;
  } catch (error) { await client.query("ROLLBACK").catch(() => {}); throw error; }
  finally { await client.end(); }
}

export async function restoreJsonBackup(text: string, mode: "keep" | "overwrite") {
  const incoming = inspectJsonBackup(text);
  const client = await connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL statement_timeout = '240s'");
    const { tables, foreign } = await schema(client);
    const pending = new Set(Object.keys(incoming).filter(name => incoming[name].length));
    for (const name of Object.keys(incoming)) {
      const table = tables.get(name);
      if (!table) throw new Error("Backup contains a table absent from the destination schema.");
      if (incoming[name].length && !table.keys.length) throw new Error("A backup table has no primary key.");
      const allowed = new Set(table.columns.map(c => c.column_name));
      for (const row of incoming[name]) if (Object.keys(row).some(key => !allowed.has(key)))
        throw new Error("Backup columns do not match the destination schema.");
    }
    const ordered: string[] = [];
    while (pending.size) {
      const ready = [...pending].filter(name => !foreign.some(f => f.child === name && f.parent !== name && pending.has(f.parent)));
      if (!ready.length) throw new Error("The backup has circular table dependencies. Restore requires a database migration tool.");
      for (const name of ready) { pending.delete(name); ordered.push(name); }
    }
    let affected = 0;
    for (const name of ordered) {
      const table = tables.get(name)!;
      const cols = table.columns.filter(c => c.generated === "NEVER").map(c => c.column_name);
      // Preserve numeric precision by letting PostgreSQL extract the original JSON.
      const updates = cols.filter(c => !table.keys.includes(c) && !table.columns.find(x => x.column_name === c && x.identity === "YES"));
      const conflict = mode === "overwrite" && updates.length
        ? "DO UPDATE SET " + updates.map(c => quote(c) + "=EXCLUDED." + quote(c)).join(",")
        : "DO NOTHING";
      const sql = `INSERT INTO ${tableSql(name)} (${cols.map(quote).join(",")}) OVERRIDING SYSTEM VALUE
        SELECT ${cols.map(quote).join(",")} FROM jsonb_populate_recordset(NULL::${tableSql(name)}, ($1::jsonb -> 'tables' -> $2::text)) WHERE true
        ON CONFLICT (${table.keys.map(quote).join(",")}) ${conflict}`;
      const result = await client.query(sql, [text, name]);
      affected += result.rowCount || 0;
    }
    await client.query("COMMIT");
    return { affected };
  } catch (error) { await client.query("ROLLBACK").catch(() => {}); throw error; }
  finally { await client.end(); }
}
