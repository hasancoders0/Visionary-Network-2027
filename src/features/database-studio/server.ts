import { randomUUID } from "node:crypto";
import { parse } from "pgsql-ast-parser";
import { getPrismaClient } from "@/lib/database/prisma";

const writable = ["Service", "Product", "Tool", "BlogPost", "CaseStudy", "ServiceArea", "Category", "Project", "Task", "Lead", "Opportunity"] as const;
const userFields = new Set(["id", "email", "role", "status", "createdAt", "updatedAt"]);
type Column = { table_name: string; column_name: string; data_type: string };
export type StudioTable = { name: string; writable: boolean; columns: { name: string; type: string }[] };

export async function studioSchema() {
  const names = [...writable, "User"];
  const rows = await getPrismaClient().$queryRawUnsafe<Column[]>(
    'SELECT table_name::text AS table_name, column_name::text AS column_name, data_type::text AS data_type FROM information_schema.columns WHERE table_schema = \'public\' AND table_name = ANY($1::text[]) ORDER BY table_name, ordinal_position', names
  );
  return names.map(name => ({
    name, writable: name !== "User",
    columns: rows.filter(r => r.table_name === name && (name !== "User" || userFields.has(r.column_name)))
      .map(r => ({ name: r.column_name, type: r.data_type }))
  })).filter(t => t.columns.length);
}

function fail(message = "Unsupported SQL syntax. See Guide for supported queries."): never { throw new Error(message); }
function keys(value: object, allowed: string[]) {
  if (Object.keys(value).some(k => !allowed.includes(k))) fail();
}
function quote(s: string) { return '"' + s.replaceAll('"', '""') + '"'; }

// Compile a deliberately small SQL subset. No raw input is sent to PostgreSQL.
export function compileStudioQuery(sql: string, tables: StudioTable[]) {
  if (sql.length > 20000) fail("Query is too long.");
  // AST nodes are validated below before any SQL is generated.
  let statements: any[];
  try { statements = parse(sql); } catch { return fail("Invalid SQL. See Guide for supported syntax."); }
  if (statements.length !== 1) fail("Run one statement at a time.");
  const s = statements[0];
  const action: string = s.type;
  if (!["select", "insert", "update", "delete"].includes(action)) fail("Only SELECT, INSERT, UPDATE and DELETE are supported.");
  const allowedKeys: Record<string, string[]> = {
    select: ["type","columns","from","where","orderBy","limit"],
    insert: ["type","into","columns","insert"],
    update: ["type","table","sets","where"],
    delete: ["type","from","where"]
  };
  keys(s, allowedKeys[action]);
  let name;
  if (action === "select") {
    if (s.from?.length !== 1 || s.from[0].type !== "table") fail();
    keys(s.from[0], ["type","name"]); name = s.from[0].name;
  } else name = action === "insert" ? s.into : action === "update" ? s.table : s.from;
  if (!name) fail();
  keys(name, ["name"]);
  const table = tables.find(t => t.name === name.name);
  if (!table) fail("Table is not available in Database.");
  if (action !== "select" && !table.writable) fail("This table is read-only.");
  const params: (string | number | boolean | null)[] = [];
  function column(n: string) {
    if (!table!.columns.some(c => c.name === n)) fail("Column is not available: " + n);
    return quote(n);
  }
  function expr(e: any): string {
    if (!e || typeof e !== "object") return fail();
    if (e.type === "ref") { keys(e, ["type","name"]); return column(e.name); }
    if (["string","integer","numeric","boolean","null"].includes(e.type)) {
      keys(e, ["type","value"]);
      const value = e.type === "null" ? null : e.value;
      if (value !== null && !["string","number","boolean"].includes(typeof value)) fail();
      params.push(value); return "$" + params.length;
    }
    if (e.type === "binary") {
      keys(e, ["type","left","right","op"]);
      const ops = ["=","!=","<>",">","<",">=","<=","AND","OR","LIKE","ILIKE","IS","IS NOT","+","-","*","/"];
      if (!ops.includes(e.op)) fail();
      if (e.op === "IS" || e.op === "IS NOT") {
        if (e.right.type !== "null") fail();
        return '(' + expr(e.left) + ' ' + e.op + ' NULL)';
      }
      return '(' + expr(e.left) + ' ' + e.op + ' ' + expr(e.right) + ')';
    }
    return fail();
  }
  const target = quote(table.name);
  const where = s.where ? " WHERE " + expr(s.where) : "";
  let result: string;
  if (action === "select") {
    if (!s.columns?.length) fail();
    const cols = s.columns.flatMap((c: { expr: { type: string; name: string } }) => {
      keys(c, ["expr"]);
      if (c.expr.type === "ref" && c.expr.name === "*") return table!.columns.map(x => x.type === "USER-DEFINED" ? quote(x.name) + "::text AS " + quote(x.name) : quote(x.name));
      if (c.expr.type !== "ref") fail();
      return [table!.columns.find(x => x.name === c.expr.name)?.type === "USER-DEFINED" ? column(c.expr.name) + "::text AS " + quote(c.expr.name) : expr(c.expr)];
    });
    let order = "";
    if (s.orderBy?.length) order = " ORDER BY " + s.orderBy.map((o: {by: unknown; order?: string}) => {
      keys(o, ["by","order"]);
      if (o.order && !["ASC","DESC"].includes(o.order)) fail();
      return expr(o.by) + " " + (o.order || "ASC");
    }).join(", ");
    let limit = 200;
    if (s.limit) {
      keys(s.limit, ["limit"]);
      if (s.limit.limit?.type !== "integer" || !Number.isSafeInteger(s.limit.limit.value) || s.limit.limit.value < 0) fail();
      limit = Math.min(200, s.limit.limit.value);
    }
    result = "SELECT " + cols.join(", ") + " FROM " + target + where + order + " LIMIT " + limit;
  } else if (action === "insert") {
    if (!s.columns?.length || s.insert?.type !== "values" || !s.insert.values?.length || s.insert.values.length > 100) fail();
    keys(s.insert, ["type","values"]);
    const inputCols: string[] = s.columns.map((c: {name: string}) => { keys(c, ["name"]); return c.name; });
    const cols = inputCols.map(column);
    const autoId = !inputCols.includes("id") && table.columns.some(c => c.name === "id");
    const autoUpdated = !inputCols.includes("updatedAt") && table.columns.some(c => c.name === "updatedAt");
    if (autoId) cols.push(column("id"));
    if (autoUpdated) cols.push(column("updatedAt"));
    const values = s.insert.values.map((row: {type: string}[]) => {
      if (row.length !== inputCols.length) fail();
      const values = row.map(v => { if (!["string","integer","numeric","boolean","null"].includes(v.type)) fail(); return expr(v); });
      if (autoId) values.push(expr({ type: "string", value: randomUUID() }));
      if (autoUpdated) values.push(expr({ type: "string", value: new Date().toISOString() }));
      return "(" + values.join(", ") + ")";
    });
    result = "INSERT INTO " + target + " (" + cols.join(", ") + ") VALUES " + values.join(", ") + ' RETURNING "id"';
  } else {
    if (!s.where) fail("UPDATE and DELETE require a WHERE clause.");
    if (action === "update") {
      if (!s.sets?.length) fail();
      const sets = s.sets.map((v: {column: {name: string}; value: unknown}) => {
        keys(v, ["column","value"]); keys(v.column, ["name"]);
        return column(v.column.name) + " = " + expr(v.value);
      });
      if (table.columns.some(c => c.name === "updatedAt") && !s.sets.some((v: {column: {name: string}}) => v.column.name === "updatedAt")) {
        sets.push(column("updatedAt") + " = " + expr({ type: "string", value: new Date().toISOString() }));
      }
      result = "UPDATE " + target + " SET " + sets.join(", ") + where + ' RETURNING "id"';
    } else result = "DELETE FROM " + target + where + ' RETURNING "id"';
  }
  return { sql: result, params, action, table: table.name, write: action !== "select" };
}

export async function runStudioQuery(sql: string, confirmed: boolean) {
  const tables = await studioSchema();
  const query = compileStudioQuery(sql, tables);
  if (query.write && !confirmed) fail("Confirm the change before running a write query.");
  const started = Date.now();
  const rows = await getPrismaClient().$transaction(async tx => {
    await tx.$executeRawUnsafe("SET LOCAL statement_timeout = '5s'");
    const result = await tx.$queryRawUnsafe<Record<string, unknown>[]>(query.sql, ...query.params);
    if (query.write && result.length > 100) fail("More than 100 rows affected. Changes were rolled back.");
    return result;
  }, { timeout: 10000 });
  return { rows: JSON.parse(JSON.stringify(rows, (_, v) => typeof v === "bigint" ? v.toString() : v)), count: rows.length, elapsed: Date.now() - started, action: query.action };
}
