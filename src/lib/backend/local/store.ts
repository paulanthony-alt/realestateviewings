import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { localDataDir } from "@/lib/env";
import { primaryKeys, type Db, type SelectOptions, type TableName, type Tables } from "../types";

/**
 * Development-only JSON store. Not designed for concurrency or scale — it
 * exists so the full ordering and production workflow can be exercised
 * locally without external accounts. Never used in production.
 */

export interface LocalUser {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

type Data = { [T in TableName]: Tables[T][] } & { _users: LocalUser[] };

const tables: TableName[] = Object.keys(primaryKeys) as TableName[];

function empty(): Data {
  const d = { _users: [] } as unknown as Data;
  for (const t of tables) (d as Record<string, unknown[]>)[t] = [];
  return d;
}

function file() {
  return path.join(process.cwd(), localDataDir(), "db.json");
}

let chain: Promise<unknown> = Promise.resolve();

async function read(): Promise<Data> {
  try {
    const raw = await fs.readFile(file(), "utf8");
    const parsed = JSON.parse(raw) as Partial<Data>;
    return { ...empty(), ...parsed } as Data;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw e;
  }
}

async function write(data: Data) {
  const f = file();
  await fs.mkdir(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 1));
  await fs.rename(tmp, f);
}

/** Serialises read-modify-write cycles within this process. */
export function transact<R>(fn: (data: Data) => R | Promise<R>): Promise<R> {
  const run = chain.then(async () => {
    const data = await read();
    const result = await fn(data);
    await write(data);
    return result;
  });
  chain = run.catch(() => undefined);
  return run;
}

export function snapshot(): Promise<Data> {
  return chain.then(read);
}

const now = () => new Date().toISOString();

/** Column defaults mirroring the SQL schema. */
function withDefaults<T extends TableName>(table: T, row: Partial<Tables[T]>): Tables[T] {
  const base: Record<string, unknown> = {};
  const pk = primaryKeys[table];
  if (pk === "id") base.id = randomUUID();
  base.created_at = now();
  base.updated_at = now();
  const defaults: Partial<Record<TableName, Record<string, unknown>>> = {
    profiles: { role: "customer", full_name: null, phone: null, company: null },
    orders: {
      status: "draft",
      currency: "USD",
      payment_status: "not_required",
      revisions_allowed: 0,
      revisions_used: 0,
      rights_confirmed_at: null,
      ai_disclosure_ack_at: null,
      accuracy_review_ack_at: null,
      portfolio_consent: false,
      is_demo: false,
      submitted_at: null,
      delivered_at: null,
      cancelled_at: null,
    },
    order_assets: { bucket: "order-uploads", sort_index: 0, status: "pending" },
    deliverables: {
      bucket: "deliverables",
      version: 1,
      status: "pending",
      contains_ai_motion: true,
      notes: null,
      qa_approved_at: null,
      qa_approved_by: null,
      published_at: null,
    },
    revision_requests: { status: "open", response: null, counts_against_allowance: true, resolved_at: null, deliverable_id: null },
    order_events: { visibility: "customer", from_status: null, to_status: null, message: null, actor_id: null },
    creative_preferences: { formats: [], include_branding: false, branding: null, notes: null, style: null, music: null },
    production_plans: { scenes: [], editing_notes: null, music_track: null, music_source: null, music_licence_ref: null },
    generation_jobs: {
      provider: "manual",
      status: "planned",
      attempt: 1,
      idempotency_key: null,
      external_job_id: null,
      cost_cents: null,
      error: null,
      approved_by: null,
    },
    qa_checks: { items: {}, notes: null, approved_at: null, approved_by: null },
    payments: { provider: "stripe", status: "pending", currency: "USD" },
    notifications: { channel: "email", status: "queued", sent_at: null },
    contact_inquiries: { handled_at: null, company: null, topic: null },
  };
  return { ...base, ...(defaults[table] ?? {}), ...row } as Tables[T];
}

function matches<T>(row: T, where?: Partial<T>) {
  if (!where) return true;
  return Object.entries(where).every(([k, v]) => (row as Record<string, unknown>)[k] === v);
}

function applySelect<T>(rows: T[], o: SelectOptions<T> = {}): T[] {
  let out = rows.filter((r) => matches(r, o.where));
  if (o.in) {
    const set = new Set(o.in.values);
    out = out.filter((r) => set.has(String((r as Record<string, unknown>)[o.in!.column])));
  }
  if (o.search && o.search.term.trim()) {
    const term = o.search.term.trim().toLowerCase();
    out = out.filter((r) =>
      o.search!.columns.some((c) => String((r as Record<string, unknown>)[c] ?? "").toLowerCase().includes(term)),
    );
  }
  if (o.orderBy) {
    const { column, ascending = true } = o.orderBy;
    out = [...out].sort((a, b) => {
      const x = (a as Record<string, unknown>)[column] as string | number;
      const y = (b as Record<string, unknown>)[column] as string | number;
      return (x > y ? 1 : x < y ? -1 : 0) * (ascending ? 1 : -1);
    });
  }
  if (o.limit) out = out.slice(0, o.limit);
  return structuredClone(out);
}

type Row = Record<string, unknown>;
const rows = (d: Data, table: TableName) => (d as unknown as Record<string, Row[]>)[table];
const setRows = (d: Data, table: TableName, value: Row[]) => {
  (d as unknown as Record<string, Row[]>)[table] = value;
};

export const localDb: Db = {
  async select(table, options) {
    const d = await snapshot();
    return applySelect(rows(d, table), options as SelectOptions<Row>) as never;
  },
  async first(table, where) {
    const d = await snapshot();
    const r = rows(d, table).find((row) => matches(row, where as Row));
    return (r ? structuredClone(r) : null) as never;
  },
  insert(table, row) {
    return transact((d) => {
      const full = withDefaults(table, row) as unknown as Row;
      const pk = primaryKeys[table];
      if (rows(d, table).some((r) => r[pk] === full[pk])) throw new Error(`duplicate key ${table}.${pk}`);
      rows(d, table).push(full);
      return structuredClone(full) as never;
    });
  },
  update(table, where, patch) {
    return transact((d) => {
      const out: Row[] = [];
      for (const r of rows(d, table)) {
        if (matches(r, where as Row)) {
          Object.assign(r, patch, "updated_at" in r ? { updated_at: now() } : {});
          out.push(structuredClone(r));
        }
      }
      return out as never;
    });
  },
  upsert(table, row) {
    return transact((d) => {
      const pk = primaryKeys[table];
      const key = (row as Row)[pk];
      const existing = key !== undefined ? rows(d, table).find((r) => r[pk] === key) : undefined;
      if (existing) {
        Object.assign(existing, row, "updated_at" in existing ? { updated_at: now() } : {});
        return structuredClone(existing) as never;
      }
      const full = withDefaults(table, row) as unknown as Row;
      rows(d, table).push(full);
      return structuredClone(full) as never;
    });
  },
  remove(table, where) {
    return transact((d) => {
      const before = rows(d, table).length;
      setRows(d, table, rows(d, table).filter((r) => !matches(r, where as Row)));
      return before - rows(d, table).length;
    });
  },
  async count(table, where) {
    const d = await snapshot();
    return rows(d, table).filter((r) => matches(r, where as Row | undefined)).length;
  },
};
