import crypto from 'node:crypto';
import {
  generateScheduleExcelBuffer,
  ScheduleExcelExportPayload,
} from './lib/export-schedule-excel';

interface D1Result<T = Record<string, any>> {
  results?: T[];
  success: boolean;
  meta?: { changes?: number };
}

interface D1PreparedStatement {
  bind: (...values: any[]) => D1PreparedStatement;
  first: <T = Record<string, any>>() => Promise<T | null>;
  all: <T = Record<string, any>>() => Promise<D1Result<T>>;
  run: () => Promise<D1Result>;
}

interface D1Database {
  prepare: (query: string) => D1PreparedStatement;
  batch: <T = Record<string, any>>(statements: D1PreparedStatement[]) => Promise<D1Result<T>[]>;
}

export interface Env {
  ASSETS: {
    fetch: (req: Request) => Promise<Response>;
  };
  DB: D1Database;
  SYNC_SECRET?: string;
  BUILD_VERSION?: string;
}

const SYNC_TABLES: Record<string, string> = {
  teachers: 'name',
  profiles: 'id',
  sessions: 'id',
  manual_transactions: 'id',
  savings_funds: 'user_id',
  category_budgets: 'id',
  savings_history: 'id',
  bank_receipts: 'id',
  receipt_rules: 'id',
  table_settings: 'id',
  trash_items: 'id',
};

const TABLE_COLUMNS: Record<string, Set<string>> = {
  teachers: new Set(['name', 'created_at', 'updated_at']),
  profiles: new Set(['id', 'username', 'user_name', 'teacher_name', 'role', 'email', 'password', 'created_at', 'updated_at']),
  sessions: new Set([
    'id', 'user_name', 'teacher_name', 'job_name', 'student_name', 'day_of_week',
    'time', 'duration', 'price', 'status', 'month_year', 'color', 'date',
    'grade', 'homework', 'note', 'auto_checkin', 'auto_check_in',
    'loai_hinh_lich', 'loai_hinh', 'income_category', 'created_at', 'updated_at',
  ]),
  manual_transactions: new Set([
    'id', 'user_id', 'user_name', 'teacher_name', 'desc_text', 'amount',
    'type', 'category', 'date', 'created_at', 'updated_at',
  ]),
  savings_funds: new Set([
    'user_id', 'user_name', 'teacher_name', 'emergency_current', 'emergency_target',
    'accumulation_current', 'accumulation_target', 'updated_at',
  ]),
  category_budgets: new Set([
    'id', 'user_id', 'user_name', 'teacher_name', 'category', 'amount',
    'type', 'icon', 'note', 'keywords', 'updated_at',
  ]),
  savings_history: new Set([
    'id', 'user_id', 'user_name', 'teacher_name', 'fund', 'type',
    'amount', 'date', 'created_at', 'updated_at',
  ]),
  bank_receipts: new Set([
    'id', 'user_id', 'order_number', 'trans_date', 'trans_time', 'debit_account',
    'remitter_name', 'sender_name', 'credit_account', 'beneficiary_name',
    'beneficiary_bank', 'amount', 'details', 'status', 'type', 'category',
    'note', 'created_at', 'updated_at',
  ]),
  receipt_rules: new Set([
    'id', 'user_id', 'match_field', 'match_value', 'target_type',
    'target_category', 'created_at', 'updated_at',
  ]),
  table_settings: new Set([
    'id', 'table_id', 'user_id', 'layout', 'setting_key', 'setting_value', 'updated_at',
  ]),
  trash_items: new Set([
    'id', 'item_type', 'item_name', 'item_data', 'related_user', 'scope',
    'deleted_month', 'deleted_at', 'expires_at', 'updated_at',
  ]),
  sync_deletions: new Set(['table_name', 'record_id', 'deleted_at', 'updated_at']),
  sync_meta: new Set(['key', 'value', 'updated_at']),
};

const VALID_TABLES = new Set(Object.keys(TABLE_COLUMNS));

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-cache, no-store, must-revalidate',
};

function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function sanitizeVal(v: any): any {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'object' && v !== null && !(v instanceof Uint8Array)) {
    return JSON.stringify(v);
  }
  return v;
}

function assertSafeColumn(table: string, col: string): string {
  const cols = TABLE_COLUMNS[table];
  if (!cols || !cols.has(col)) {
    throw new Error(`Invalid column "${col}" on table "${table}"`);
  }
  return `"${col}"`;
}

function hashPassword(password: string): string {
  if (!password) return '';
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt}:${derivedKey.toString('hex')}`;
}

function verifyPassword(password: string, storedHashOrPlain: string): boolean {
  if (!password || !storedHashOrPlain) return false;
  if (!storedHashOrPlain.startsWith('scrypt:')) {
    return password === storedHashOrPlain;
  }
  const parts = storedHashOrPlain.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hash] = parts;
  const derivedKey = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(hash, 'hex');
  if (keyBuffer.length !== derivedKey.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedKey);
}

function buildWhereClause(
  table: string,
  opts: {
    eq?: Record<string, any>;
    neq?: Record<string, any>;
    in?: Record<string, any[]>;
    ilike?: Record<string, string>;
    lt?: Record<string, any>;
    lte?: Record<string, any>;
    gt?: Record<string, any>;
    gte?: Record<string, any>;
    or?: string;
  }
): { whereSql: string; params: any[] } {
  const whereClauses: string[] = [];
  const params: any[] = [];

  if (opts.eq) {
    for (const [k, v] of Object.entries(opts.eq)) {
      whereClauses.push(`${assertSafeColumn(table, k)} = ?`);
      params.push(sanitizeVal(v));
    }
  }
  if (opts.neq) {
    for (const [k, v] of Object.entries(opts.neq)) {
      whereClauses.push(`${assertSafeColumn(table, k)} != ?`);
      params.push(sanitizeVal(v));
    }
  }
  if (opts.ilike) {
    for (const [k, v] of Object.entries(opts.ilike)) {
      whereClauses.push(`${assertSafeColumn(table, k)} LIKE ?`);
      params.push(v.includes('%') ? v : `%${v}%`);
    }
  }
  if (opts.lt) {
    for (const [k, v] of Object.entries(opts.lt)) {
      whereClauses.push(`${assertSafeColumn(table, k)} < ?`);
      params.push(sanitizeVal(v));
    }
  }
  if (opts.lte) {
    for (const [k, v] of Object.entries(opts.lte)) {
      whereClauses.push(`${assertSafeColumn(table, k)} <= ?`);
      params.push(sanitizeVal(v));
    }
  }
  if (opts.gt) {
    for (const [k, v] of Object.entries(opts.gt)) {
      whereClauses.push(`${assertSafeColumn(table, k)} > ?`);
      params.push(sanitizeVal(v));
    }
  }
  if (opts.gte) {
    for (const [k, v] of Object.entries(opts.gte)) {
      whereClauses.push(`${assertSafeColumn(table, k)} >= ?`);
      params.push(sanitizeVal(v));
    }
  }
  if (opts.in) {
    for (const [k, vals] of Object.entries(opts.in)) {
      const col = assertSafeColumn(table, k);
      if (Array.isArray(vals) && vals.length > 0) {
        whereClauses.push(`${col} IN (${vals.map(() => '?').join(', ')})`);
        params.push(...vals.map(sanitizeVal));
      } else {
        whereClauses.push('0 = 1');
      }
    }
  }
  if (opts.or) {
    const subClauses: string[] = [];
    for (const p of opts.or.split(',')) {
      const match = p.match(/^([a-zA-Z0-9_]+)\.eq\.(.*)$/);
      if (match) {
        subClauses.push(`${assertSafeColumn(table, match[1])} = ?`);
        params.push(match[2]);
      }
    }
    if (subClauses.length > 0) {
      whereClauses.push(`(${subClauses.join(' OR ')})`);
    }
  }

  return {
    whereSql: whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '',
    params,
  };
}

async function d1QueryTable(db: D1Database, table: string, options: any = {}) {
  if (!VALID_TABLES.has(table)) {
    throw new Error(`Invalid table name: ${table}`);
  }

  if (table === 'trash_items') {
    try {
      await db.prepare("DELETE FROM trash_items WHERE expires_at < datetime('now')").run();
    } catch {}
  }

  const { whereSql, params } = buildWhereClause(table, options || {});

  if (options.count === 'exact' && options.head) {
    const row = await db
      .prepare(`SELECT COUNT(*) as count FROM "${table}" ${whereSql}`)
      .bind(...params)
      .first<{ count: number }>();
    return { data: null, count: Number(row?.count || 0), error: null };
  }

  const orderSql = options.order?.column
    ? `ORDER BY ${assertSafeColumn(table, options.order.column)} ${options.order.ascending ? 'ASC' : 'DESC'}`
    : '';
  const limitSql = options.limit
    ? `LIMIT ${Number(options.limit)}`
    : options.maybeSingle
    ? 'LIMIT 1'
    : '';

  const cols =
    options.columns && options.columns !== '*'
      ? String(options.columns)
          .split(',')
          .map((c) => assertSafeColumn(table, c.trim()))
          .join(', ')
      : '*';

  const sql = `SELECT ${cols} FROM "${table}" ${whereSql} ${orderSql} ${limitSql}`;

  try {
    let resultData: any;
    let totalCount: number | undefined;

    if (options.maybeSingle) {
      const row = await db.prepare(sql).bind(...params).first();
      resultData = row || null;
    } else {
      const res = await db.prepare(sql).bind(...params).all();
      const rows = res.results || [];
      resultData = rows;
      totalCount = rows.length;
      if (options.count === 'exact') {
        const countRow = await db
          .prepare(`SELECT COUNT(*) as count FROM "${table}" ${whereSql}`)
          .bind(...params)
          .first<{ count: number }>();
        totalCount = Number(countRow?.count || 0);
      }
    }

    if (table === 'profiles') {
      if (Array.isArray(resultData)) {
        resultData = resultData.map((r) => {
          if (!r) return r;
          const copy = { ...r };
          delete copy.password;
          return copy;
        });
      } else if (resultData && typeof resultData === 'object') {
        const copy = { ...resultData };
        delete copy.password;
        resultData = copy;
      }
    }

    return { data: resultData, count: totalCount, error: null };
  } catch (err: any) {
    return { data: null, error: { message: err.message } };
  }
}

async function d1WriteTable(db: D1Database, table: string, records: any | any[], mode: 'insert' | 'upsert') {
  if (!VALID_TABLES.has(table)) {
    throw new Error(`Invalid table: ${table}`);
  }
  const arr = Array.isArray(records) ? records : [records];
  if (arr.length === 0) return { data: [], error: null };

  const validCols = TABLE_COLUMNS[table];
  const results: any[] = [];
  const statements: D1PreparedStatement[] = [];
  const nowIso = new Date().toISOString();

  for (const rawRec of arr) {
    const cleanRec: Record<string, any> = {};
    for (const [k, v] of Object.entries(rawRec || {})) {
      if (validCols.has(k)) {
        cleanRec[k] = sanitizeVal(v);
      }
    }
    if (
      table !== 'savings_funds' &&
      table !== 'teachers' &&
      table !== 'sync_deletions' &&
      table !== 'sync_meta' &&
      (!cleanRec.id || typeof cleanRec.id !== 'string' || cleanRec.id.trim() === '')
    ) {
      cleanRec.id = crypto.randomUUID();
    }
    if (validCols.has('created_at') && !cleanRec.created_at) {
      cleanRec.created_at = nowIso;
    }
    if (validCols.has('updated_at') && !cleanRec.updated_at) {
      cleanRec.updated_at = nowIso;
    }

    const keys = Object.keys(cleanRec);
    const cols = keys.map((k) => `"${k}"`).join(', ');
    const placeholders = keys.map(() => '?').join(', ');
    const vals = keys.map((k) => cleanRec[k]);
    const verb = mode === 'upsert' ? 'INSERT OR REPLACE INTO' : 'INSERT INTO';

    statements.push(db.prepare(`${verb} "${table}" (${cols}) VALUES (${placeholders})`).bind(...vals));
    results.push(cleanRec);
  }

  try {
    // Execute in chunks of 50 statements for D1 batch limits
    for (let i = 0; i < statements.length; i += 50) {
      await db.batch(statements.slice(i, i + 50));
    }
    return { data: results, error: null };
  } catch (err: any) {
    return { data: null, error: { message: err.message } };
  }
}

async function d1UpdateTable(db: D1Database, table: string, updates: Record<string, any>, conditions: any = {}) {
  if (!VALID_TABLES.has(table)) {
    throw new Error(`Invalid table: ${table}`);
  }
  const validCols = TABLE_COLUMNS[table];
  const setClauses: string[] = [];
  const params: any[] = [];

  for (const [k, v] of Object.entries(updates || {})) {
    if (!validCols.has(k)) continue;
    setClauses.push(`"${k}" = ?`);
    params.push(sanitizeVal(v));
  }
  if (validCols.has('updated_at') && !updates?.updated_at) {
    setClauses.push('"updated_at" = ?');
    params.push(new Date().toISOString());
  }
  if (setClauses.length === 0) {
    return { data: { changes: 0 }, error: null };
  }

  const { whereSql, params: whereParams } = buildWhereClause(table, conditions || {});
  try {
    const res = await db
      .prepare(`UPDATE "${table}" SET ${setClauses.join(', ')} ${whereSql}`)
      .bind(...params, ...whereParams)
      .run();
    return { data: { changes: res.meta?.changes || 0 }, error: null };
  } catch (err: any) {
    return { data: null, error: { message: err.message } };
  }
}

async function d1DeleteTable(db: D1Database, table: string, conditions: any = {}) {
  if (!VALID_TABLES.has(table)) {
    throw new Error(`Invalid table: ${table}`);
  }

  const { whereSql, params } = buildWhereClause(table, conditions || {});
  const idCol = SYNC_TABLES[table] || 'id';

  try {
    const existing = await db
      .prepare(`SELECT "${idCol}" as del_id FROM "${table}" ${whereSql}`)
      .bind(...params)
      .all<{ del_id: any }>();

    const rowsToDelete = existing.results || [];
    const statements: D1PreparedStatement[] = [
      db.prepare(`DELETE FROM "${table}" ${whereSql}`).bind(...params),
    ];

    if (SYNC_TABLES[table]) {
      const now = new Date().toISOString();
      for (const r of rowsToDelete) {
        if (r.del_id !== undefined && r.del_id !== null) {
          statements.push(
            db
              .prepare(
                'INSERT OR REPLACE INTO sync_deletions (table_name, record_id, deleted_at, updated_at) VALUES (?, ?, ?, ?)'
              )
              .bind(table, String(r.del_id), now, now)
          );
        }
      }
    }

    for (let i = 0; i < statements.length; i += 50) {
      await db.batch(statements.slice(i, i + 50));
    }

    return { data: { changes: rowsToDelete.length }, error: null };
  } catch (err: any) {
    return { data: null, error: { message: err.message } };
  }
}

async function d1AuthenticateUser(db: D1Database, usernameOrEmail: string, password: string) {
  const cleanInput = (usernameOrEmail || '').trim().toLowerCase();
  const profile = await db
    .prepare('SELECT * FROM profiles WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1')
    .bind(cleanInput, cleanInput)
    .first<any>();

  if (!profile) {
    return { error: 'Tên đăng nhập hoặc mật khẩu không chính xác!', user: null, session: null };
  }

  const isPasswordValid = !profile.password || verifyPassword(password, profile.password);
  if (!isPasswordValid) {
    return { error: 'Tên đăng nhập hoặc mật khẩu không chính xác!', user: null, session: null };
  }

  if (profile.password && !String(profile.password).startsWith('scrypt:')) {
    try {
      const hashed = hashPassword(password);
      await db.prepare('UPDATE profiles SET password = ?, updated_at = ? WHERE id = ?').bind(hashed, new Date().toISOString(), profile.id).run();
    } catch {}
  }

  const user = {
    id: profile.id,
    email: profile.email || `${profile.username}@local.com`,
    user_metadata: {
      role: profile.role,
      teacher_name: profile.teacher_name || profile.user_name || profile.username,
      username: profile.username,
    },
  };

  const session = {
    access_token: `local_token_${profile.id}_${Date.now()}`,
    user,
    expires_at: Math.floor(Date.now() / 1000) + 86400 * 30,
  };

  const safeProfile = { ...profile };
  delete safeProfile.password;
  return { error: null, user, session, profile: safeProfile };
}

async function handleApiDb(request: Request, env: Env): Promise<Response> {
  const startTime = Date.now();
  try {
    const body = (await request.json()) as any;
    const { action, table, options, records, updates, conditions, username, password, newPassword, userId, fn, args, operations } = body;

    if (action === 'batch' && Array.isArray(operations)) {
      const results: any[] = [];
      for (const op of operations) {
        if (!op || !op.table) {
          return jsonResponse({ data: null, error: { message: 'Missing table in batch operation' } }, 400);
        }
        let res: any;
        if (op.action === 'query') res = await d1QueryTable(env.DB, op.table, op.options);
        else if (op.action === 'insert') res = await d1WriteTable(env.DB, op.table, op.records, 'insert');
        else if (op.action === 'upsert') res = await d1WriteTable(env.DB, op.table, op.records, 'upsert');
        else if (op.action === 'update') res = await d1UpdateTable(env.DB, op.table, op.updates, op.conditions);
        else if (op.action === 'delete') res = await d1DeleteTable(env.DB, op.table, op.conditions);
        else return jsonResponse({ data: null, error: { message: `Unsupported action: ${op.action}` } }, 400);

        if (res?.error) return jsonResponse({ data: null, error: res.error }, 400);
        results.push(res);
      }
      return jsonResponse({ data: results, error: null }, 200, { 'X-Response-Time': `${Date.now() - startTime}ms` });
    }

    if (action === 'auth_login') {
      const res = await d1AuthenticateUser(env.DB, username, password);
      if (res.error) return jsonResponse({ error: { message: res.error } }, 400);
      return jsonResponse({ data: { user: res.user, session: res.session, profile: res.profile }, error: null });
    }

    if (action === 'auth_update_password') {
      const hashed = hashPassword(newPassword);
      const res = await env.DB
        .prepare('UPDATE profiles SET password = ?, updated_at = ? WHERE id = ?')
        .bind(hashed, new Date().toISOString(), userId)
        .run();
      return jsonResponse({ data: { success: (res.meta?.changes || 0) > 0 }, error: null });
    }

    if (action === 'rpc') {
      if (fn === 'resolve_username_email') {
        const cleanInput = (args?.p_username || '').trim().toLowerCase();
        const profile = await env.DB
          .prepare('SELECT email FROM profiles WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1')
          .bind(cleanInput, cleanInput)
          .first<{ email: string }>();
        return jsonResponse({ data: profile?.email || null, error: null });
      }
      return jsonResponse({ data: null, error: { message: `Unknown RPC function: ${fn}` } }, 400);
    }

    if (!table) {
      return jsonResponse({ error: { message: 'Missing table name' } }, 400);
    }

    let result: any;
    switch (action) {
      case 'query':
        result = await d1QueryTable(env.DB, table, options);
        break;
      case 'insert':
        result = await d1WriteTable(env.DB, table, records, 'insert');
        break;
      case 'upsert':
        result = await d1WriteTable(env.DB, table, records, 'upsert');
        break;
      case 'update':
        result = await d1UpdateTable(env.DB, table, updates, conditions || {});
        break;
      case 'delete':
        result = await d1DeleteTable(env.DB, table, conditions || {});
        break;
      default:
        return jsonResponse({ error: { message: `Unsupported action: ${action}` } }, 400);
    }

    return jsonResponse(result, 200, { 'X-Response-Time': `${Date.now() - startTime}ms` });
  } catch (err: any) {
    return jsonResponse({ error: { message: err.message } }, 500);
  }
}

async function handleApiSync(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'GET') {
    try {
      const tableCounts: Record<string, number> = {};
      const tableNames = Object.keys(SYNC_TABLES);
      const countStmts = [
        ...tableNames.map((t) => env.DB.prepare(`SELECT COUNT(*) as cnt FROM "${t}"`)),
        env.DB.prepare('SELECT COUNT(*) as cnt FROM sync_deletions'),
        env.DB.prepare("SELECT value FROM sync_meta WHERE key = 'last_synced_at'"),
      ];

      const batchResults = await env.DB.batch<any>(countStmts);
      tableNames.forEach((t, idx) => {
        tableCounts[t] = Number(batchResults[idx]?.results?.[0]?.cnt || 0);
      });
      const deletionCount = Number(batchResults[tableNames.length]?.results?.[0]?.cnt || 0);
      const lastSynced = batchResults[tableNames.length + 1]?.results?.[0]?.value || null;

      return jsonResponse({
        success: true,
        server_time: new Date().toISOString(),
        last_synced_at: lastSynced,
        remote_sync_url: url.origin,
        table_counts: tableCounts,
        deletion_tombstones: deletionCount,
      });
    } catch (err: any) {
      return jsonResponse({ success: false, error: err.message }, 500);
    }
  }

  if (request.method === 'POST') {
    try {
      const body = (await request.json()) as any;
      const { action } = body;

      if (action === 'test_connection') {
        return jsonResponse({
          success: true,
          isOnline: true,
          message: 'Cloudflare Worker + D1 đang hoạt động ổn định.',
          remote_time: new Date().toISOString(),
        });
      }

      if (action === 'set_remote_url') {
        return jsonResponse({
          success: true,
          message: 'Cloudflare Worker là máy chủ đám mây chính.',
          remote_sync_url: url.origin,
        });
      }

      if (action === 'export_backup') {
        const exportData: Record<string, any[]> = {};
        const tableNames = Object.keys(SYNC_TABLES);
        const batchRes = await env.DB.batch(tableNames.map((t) => env.DB.prepare(`SELECT * FROM "${t}"`)));
        tableNames.forEach((t, idx) => {
          exportData[t] = batchRes[idx]?.results || [];
        });
        return jsonResponse({
          success: true,
          data: exportData,
          exported_at: new Date().toISOString(),
        });
      }

      if (action === 'import_backup') {
        const importPayload = body.data;
        if (!importPayload || typeof importPayload !== 'object') {
          return jsonResponse({ success: false, error: 'Dữ liệu JSON không hợp lệ' }, 400);
        }
        let importedCount = 0;
        for (const table of Object.keys(SYNC_TABLES)) {
          const rows = importPayload[table];
          if (Array.isArray(rows) && rows.length > 0) {
            await d1WriteTable(env.DB, table, rows, 'upsert');
            importedCount += rows.length;
          }
        }
        return jsonResponse({
          success: true,
          message: `Đã nhập thành công ${importedCount} bản ghi vào Cloudflare D1`,
          imported_count: importedCount,
        });
      }

      // Incoming bidirectional sync from Local desktop client
      const expectedSecret = env.SYNC_SECRET || 'chamcong_sync_secure_token_2026';
      const incomingSecret = request.headers.get('x-sync-secret') || body.secretToken || '';
      const isSecretValid =
        incomingSecret.length === expectedSecret.length &&
        crypto.timingSafeEqual(Buffer.from(incomingSecret), Buffer.from(expectedSecret));
      if (!isSecretValid) {
        return jsonResponse({ success: false, error: 'Unauthorized: Invalid sync secret' }, 401);
      }

      const { since, changes, deletions } = body;
      let appliedRecords = 0;
      let appliedDeletions = 0;
      let conflictsResolved = 0;

      // 1. Apply incoming deletions (LWW with tombstones)
      if (Array.isArray(deletions) && deletions.length > 0) {
        const stmts: D1PreparedStatement[] = [];
        for (const del of deletions) {
          const pkCol = SYNC_TABLES[del.table_name];
          if (!pkCol) continue;
          const existing = await env.DB
            .prepare(`SELECT * FROM "${del.table_name}" WHERE "${pkCol}" = ?`)
            .bind(del.record_id)
            .first<any>();
          if (existing) {
            const existingTime = new Date(existing.updated_at || existing.created_at || 0).getTime();
            const delTime = new Date(del.deleted_at || 0).getTime();
            if (delTime >= existingTime) {
              stmts.push(env.DB.prepare(`DELETE FROM "${del.table_name}" WHERE "${pkCol}" = ?`).bind(del.record_id));
              stmts.push(
                env.DB
                  .prepare('INSERT OR REPLACE INTO sync_deletions (table_name, record_id, deleted_at) VALUES (?, ?, ?)')
                  .bind(del.table_name, del.record_id, del.deleted_at)
              );
              appliedDeletions++;
            } else {
              conflictsResolved++;
            }
          } else {
            stmts.push(
              env.DB
                .prepare('INSERT OR REPLACE INTO sync_deletions (table_name, record_id, deleted_at) VALUES (?, ?, ?)')
                .bind(del.table_name, del.record_id, del.deleted_at)
            );
          }
        }
        for (let i = 0; i < stmts.length; i += 50) {
          await env.DB.batch(stmts.slice(i, i + 50));
        }
      }

      // 2. Apply incoming upserts (LWW respecting tombstones)
      if (changes && typeof changes === 'object') {
        // Load all tombstones once for fast in-memory lookup
        const tombRes = await env.DB.prepare('SELECT table_name, record_id, deleted_at FROM sync_deletions').all<any>();
        const tombMap = new Map<string, string>();
        for (const t of tombRes.results || []) {
          tombMap.set(`${t.table_name}::${t.record_id}`, t.deleted_at);
        }

        const stmts: D1PreparedStatement[] = [];
        const nowIso = new Date().toISOString();

        for (const [table, records] of Object.entries(changes)) {
          const pkCol = SYNC_TABLES[table];
          const validCols = TABLE_COLUMNS[table];
          if (!pkCol || !validCols || !Array.isArray(records) || records.length === 0) continue;

          // Load existing timestamps for this table in one query
          const tsCols = [
            `"${pkCol}" as pk_val`,
            validCols.has('updated_at') ? 'updated_at' : 'NULL as updated_at',
            validCols.has('created_at') ? 'created_at' : 'NULL as created_at',
          ].join(', ');
          const existingRes = await env.DB.prepare(`SELECT ${tsCols} FROM "${table}"`).all<any>();
          const existingTimeMap = new Map<string, number>();
          for (const row of existingRes.results || []) {
            existingTimeMap.set(String(row.pk_val), new Date(row.updated_at || row.created_at || 0).getTime());
          }

          for (const rawRec of records) {
            if (!rawRec) continue;
            const recId = rawRec[pkCol];
            if (recId === undefined || recId === null || recId === '') continue;
            const recKey = String(recId);
            const incomingTime = new Date(rawRec.updated_at || rawRec.created_at || 0).getTime();

            const tombTs = tombMap.get(`${table}::${recKey}`);
            if (tombTs) {
              const tombTime = new Date(tombTs || 0).getTime();
              if (tombTime >= incomingTime) {
                conflictsResolved++;
                continue;
              } else {
                stmts.push(
                  env.DB
                    .prepare('DELETE FROM sync_deletions WHERE table_name = ? AND record_id = ?')
                    .bind(table, recKey)
                );
              }
            }

            const existingTime = existingTimeMap.get(recKey);
            if (existingTime !== undefined && incomingTime <= existingTime) {
              conflictsResolved++;
              continue;
            }

            const cleanRec: Record<string, any> = {};
            for (const [k, v] of Object.entries(rawRec)) {
              if (validCols.has(k)) cleanRec[k] = sanitizeVal(v);
            }
            if (validCols.has('created_at') && !cleanRec.created_at) cleanRec.created_at = nowIso;
            if (validCols.has('updated_at') && !cleanRec.updated_at) cleanRec.updated_at = nowIso;

            const keys = Object.keys(cleanRec);
            const cols = keys.map((k) => `"${k}"`).join(', ');
            const placeholders = keys.map(() => '?').join(', ');
            const vals = keys.map((k) => cleanRec[k]);

            stmts.push(
              env.DB.prepare(`INSERT OR REPLACE INTO "${table}" (${cols}) VALUES (${placeholders})`).bind(...vals)
            );
            appliedRecords++;
          }
        }

        for (let i = 0; i < stmts.length; i += 50) {
          await env.DB.batch(stmts.slice(i, i + 50));
        }
      }

      // 3. Collect outgoing changes from D1 since `since`
      const outgoingChanges: Record<string, any[]> = {};
      let totalOutgoing = 0;

      for (const table of Object.keys(SYNC_TABLES)) {
        const colSet = TABLE_COLUMNS[table];
        let rows: any[] = [];
        if (since) {
          const tsPreds: string[] = [];
          const tsParams: any[] = [];
          for (const col of ['updated_at', 'created_at', 'deleted_at']) {
            if (colSet.has(col)) {
              tsPreds.push(`("${col}" IS NOT NULL AND "${col}" > ?)`);
              tsParams.push(since);
            }
          }
          if (tsPreds.length > 0) {
            const res = await env.DB
              .prepare(`SELECT * FROM "${table}" WHERE ${tsPreds.join(' OR ')}`)
              .bind(...tsParams)
              .all();
            rows = res.results || [];
          } else {
            const res = await env.DB.prepare(`SELECT * FROM "${table}"`).all();
            rows = res.results || [];
          }
        } else {
          const res = await env.DB.prepare(`SELECT * FROM "${table}"`).all();
          rows = res.results || [];
        }
        outgoingChanges[table] = rows;
        totalOutgoing += rows.length;
      }

      const outgoingDelRes = since
        ? await env.DB
            .prepare('SELECT table_name, record_id, deleted_at FROM sync_deletions WHERE deleted_at > ?')
            .bind(since)
            .all()
        : await env.DB.prepare('SELECT table_name, record_id, deleted_at FROM sync_deletions').all();
      const outgoingDeletions = outgoingDelRes.results || [];

      const nowTime = new Date().toISOString();
      await env.DB
        .prepare("INSERT OR REPLACE INTO sync_meta (key, value, updated_at) VALUES ('last_synced_at', ?, ?)")
        .bind(nowTime, nowTime)
        .run();

      return jsonResponse({
        success: true,
        server_time: nowTime,
        changes: outgoingChanges,
        deletions: outgoingDeletions,
        applied_stats: { appliedRecords, appliedDeletions, conflictsResolved },
        outgoing_stats: {
          total_records: totalOutgoing,
          total_deletions: outgoingDeletions.length,
        },
      });
    } catch (err: any) {
      return jsonResponse({ success: false, error: err.message }, 500);
    }
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

function generateUsername(name: string): string {
  if (!name) return 'user';
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]/g, '') || 'user'
  );
}

async function verifyAdminProfile(request: Request, db: D1Database) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return { error: 'No authorization header', status: 401, profile: null };
  const token = authHeader.replace('Bearer ', '').trim();

  let profile: any = null;
  if (token.startsWith('local_token_')) {
    const extractedId = token.split('_')[2];
    if (extractedId) {
      profile = await db.prepare('SELECT * FROM profiles WHERE id = ? LIMIT 1').bind(extractedId).first();
    }
  }
  if (!profile) {
    profile = await db
      .prepare('SELECT * FROM profiles WHERE id = ? OR username = ? LIMIT 1')
      .bind(token, token)
      .first();
  }
  if (!profile) return { error: 'Invalid or expired session', status: 401, profile: null };
  if (profile.role !== 'admin') return { error: 'Access denied: Admin role required', status: 403, profile: null };
  return { error: null, status: 200, profile };
}

async function handleApiTeachers(request: Request, env: Env): Promise<Response> {
  const { error, status, profile: adminUser } = await verifyAdminProfile(request, env.DB);
  if (error || !adminUser) return jsonResponse({ error }, status);

  try {
    const body = (await request.json()) as any;
    const nowIso = new Date().toISOString();

    if (request.method === 'POST') {
      const { name, username: customUsername, role: rawRole, password = '123456' } = body;
      if (!name || !String(name).trim()) return jsonResponse({ error: 'Tên giáo viên không được để trống' }, 400);
      if (password && String(password).length < 6) {
        return jsonResponse({ error: 'Mật khẩu phải từ 6 ký tự trở lên' }, 400);
      }
      const trimmedName = String(name).trim();
      const finalRole = rawRole === 'admin' ? 'admin' : 'user';
      const finalUsername =
        customUsername && String(customUsername).trim()
          ? String(customUsername).trim().toLowerCase()
          : generateUsername(trimmedName);
      const mockEmail = finalUsername.includes('@') ? finalUsername : `${finalUsername}@giasupro.com`;
      const userId = crypto.randomUUID();
      const hashedPassword = hashPassword(password || '123456');

      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO teachers (name, created_at, updated_at) VALUES (?, ?, ?)').bind(trimmedName, nowIso, nowIso),
        env.DB
          .prepare(
            'INSERT OR REPLACE INTO profiles (id, username, user_name, teacher_name, role, email, password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(userId, finalUsername, trimmedName, trimmedName, finalRole, mockEmail, hashedPassword, nowIso, nowIso),
      ]);

      return jsonResponse({
        status: 'success',
        message: `Tài khoản giáo viên "${trimmedName}" đã được tạo thành công!`,
        user: { id: userId, username: finalUsername, teacherName: trimmedName, role: finalRole },
      });
    }

    if (request.method === 'PUT') {
      const { oldName, newName, newUsername, newPassword, newRole: rawNewRole } = body;
      if (!oldName || !String(oldName).trim()) {
        return jsonResponse({ error: 'Tên nhận diện giáo viên là bắt buộc' }, 400);
      }
      const trimmedOld = String(oldName).trim();
      const trimmedNewName = newName?.trim() || trimmedOld;
      const trimmedNewUsername = newUsername?.trim().toLowerCase() || generateUsername(trimmedNewName);
      const finalRole = rawNewRole === 'admin' ? 'admin' : 'user';

      const existingProfile = await env.DB
        .prepare('SELECT * FROM profiles WHERE user_name = ? OR teacher_name = ? LIMIT 1')
        .bind(trimmedOld, trimmedOld)
        .first<any>();

      const stmts: D1PreparedStatement[] = [];
      if (trimmedNewName !== trimmedOld) {
        stmts.push(env.DB.prepare('UPDATE teachers SET name = ?, updated_at = ? WHERE name = ?').bind(trimmedNewName, nowIso, trimmedOld));
        stmts.push(env.DB.prepare('INSERT OR IGNORE INTO teachers (name, created_at, updated_at) VALUES (?, ?, ?)').bind(trimmedNewName, nowIso, nowIso));
        stmts.push(
          env.DB
            .prepare(
              `UPDATE sessions
               SET teacher_name = CASE WHEN teacher_name = ? THEN ? ELSE teacher_name END,
                   user_name = CASE WHEN user_name = ? THEN ? ELSE user_name END,
                   updated_at = ?
               WHERE teacher_name = ? OR user_name = ?`
            )
            .bind(trimmedOld, trimmedNewName, trimmedOld, trimmedNewName, nowIso, trimmedOld, trimmedOld)
        );
      }

      const profileId = existingProfile?.id || crypto.randomUUID();
      if (newPassword && String(newPassword).trim()) {
        if (String(newPassword).trim().length < 6) {
          return jsonResponse({ error: 'Mật khẩu mới phải từ 6 ký tự trở lên' }, 400);
        }
        const hashed = hashPassword(String(newPassword).trim());
        stmts.push(
          env.DB
            .prepare('UPDATE profiles SET username = ?, user_name = ?, teacher_name = ?, role = ?, password = ?, updated_at = ? WHERE id = ?')
            .bind(trimmedNewUsername, trimmedNewName, trimmedNewName, finalRole, hashed, nowIso, profileId)
        );
      } else {
        stmts.push(
          env.DB
            .prepare('UPDATE profiles SET username = ?, user_name = ?, teacher_name = ?, role = ?, updated_at = ? WHERE id = ?')
            .bind(trimmedNewUsername, trimmedNewName, trimmedNewName, finalRole, nowIso, profileId)
        );
      }

      await env.DB.batch(stmts);
      return jsonResponse({
        status: 'success',
        message: 'Cập nhật thông tin tài khoản thành công!',
        newUsername: trimmedNewUsername,
      });
    }

    if (request.method === 'DELETE') {
      const { name } = body;
      if (!name || !String(name).trim()) return jsonResponse({ error: 'Teacher name is required' }, 400);
      const trimmedName = String(name).trim();

      const targetProfile = await env.DB
        .prepare('SELECT * FROM profiles WHERE teacher_name = ? OR user_name = ? LIMIT 1')
        .bind(trimmedName, trimmedName)
        .first<any>();

      if (targetProfile && targetProfile.id === adminUser.id) {
        return jsonResponse({ error: 'Không thể tự xóa tài khoản của chính mình!' }, 403);
      }

      await d1DeleteTable(env.DB, 'teachers', { eq: { name: trimmedName } });
      if (targetProfile?.id) {
        await d1DeleteTable(env.DB, 'profiles', { eq: { id: targetProfile.id } });
      } else {
        await d1DeleteTable(env.DB, 'profiles', { or: `teacher_name.eq.${trimmedName},user_name.eq.${trimmedName}` });
      }
      await d1DeleteTable(env.DB, 'sessions', { or: `teacher_name.eq.${trimmedName},user_name.eq.${trimmedName}` });

      return jsonResponse({
        status: 'success',
        message: `Đã xóa giáo viên "${trimmedName}" và toàn bộ dữ liệu thành công!`,
      });
    }

    return jsonResponse({ error: 'Method not allowed' }, 405);
  } catch (err: any) {
    return jsonResponse({ error: err.message }, 500);
  }
}

function isDefaultTransferDetails(details?: string): boolean {
  if (!details) return true;
  const norm = String(details)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm || norm.length < 3) return true;
  return /^(bui duc hung|pham thi thu trang|nguyen|tran|le)?\s*(chuyen tien|chuyen khoan|ck|ct|ibft|qr|thanh toan|nop tien)$/.test(norm);
}

async function handleApiBankReceipts(request: Request, env: Env): Promise<Response> {
  if (request.method === 'GET') {
    try {
      const [receiptsRes, rulesRes] = await Promise.all([
        d1QueryTable(env.DB, 'bank_receipts', { order: { column: 'trans_date', ascending: false } }),
        d1QueryTable(env.DB, 'receipt_rules', { order: { column: 'created_at', ascending: false } }),
      ]);
      return jsonResponse({
        success: true,
        receipts: receiptsRes.data || [],
        rules: rulesRes.data || [],
      });
    } catch {
      return jsonResponse({ success: true, receipts: [], rules: [] });
    }
  }

  if (request.method === 'POST') {
    try {
      const body = (await request.json()) as any;
      const { receiptId, type, category, userId, createRule, matchField, matchValue, note, unclassify, isZeroPoint } = body;
      if (!receiptId) return jsonResponse({ success: false, error: 'Missing required parameters' }, 400);

      if (unclassify) {
        const rawId = String(receiptId).replace(/^tx-receipt-/, '').replace(/^(vcb-)+/, '');
        const possibleIds = [
          receiptId,
          rawId,
          `vcb-${rawId}`,
          `vcb-vcb-${rawId}`,
          `tx-receipt-${receiptId}`,
          `tx-receipt-${rawId}`,
          `tx-receipt-vcb-${rawId}`,
          `tx-receipt-vcb-vcb-${rawId}`,
        ];
        await d1UpdateTable(
          env.DB,
          'bank_receipts',
          { status: 'unclassified', type: null, category: null, note: null },
          { in: { id: possibleIds } }
        );
        await d1DeleteTable(env.DB, 'manual_transactions', { in: { id: possibleIds } });

        const finalRes = await d1QueryTable(env.DB, 'bank_receipts', { order: { column: 'trans_date', ascending: false } });
        return jsonResponse({ success: true, receipts: finalRes.data || [] });
      }

      if (!type || !category) {
        return jsonResponse({ success: false, error: 'Missing type or category' }, 400);
      }

      const finalCategory =
        (isZeroPoint && type === 'exchange') || category === 'Trao đổi (Reset)'
          ? 'Trao đổi (Reset)'
          : category;
      const trimmedNote = note ? String(note).trim() : '';

      const receiptRes = await d1QueryTable(env.DB, 'bank_receipts', { eq: { id: receiptId }, maybeSingle: true });
      const receipt = receiptRes.data;
      if (!receipt) return jsonResponse({ success: false, error: 'Receipt not found' }, 404);

      const baseDetails = String(receipt.details || '').split(' | Ghi chú: ')[0];
      const updatedDetails = trimmedNote ? `${baseDetails} | Ghi chú: ${trimmedNote}` : baseDetails;

      await d1WriteTable(
        env.DB,
        'bank_receipts',
        {
          ...receipt,
          status: 'classified',
          type,
          category: finalCategory,
          details: updatedDetails,
          user_id: userId || receipt.user_id,
          updated_at: new Date().toISOString(),
        },
        'upsert'
      );

      const notePrefix = trimmedNote ? `${trimmedNote} ` : '';
      const sName =
        receipt.remitter_name ||
        receipt.sender_name ||
        (String(receipt.debit_account || '').includes('9981397845') ? 'PHAM THI THU TRANG' : 'BUI DUC HUNG');
      const bName = receipt.beneficiary_name || '';

      await d1WriteTable(
        env.DB,
        'manual_transactions',
        {
          id: `tx-receipt-${receiptId}`,
          user_id: userId || receipt.user_id || '2d3a11e1-4d71-474c-b8df-abb85394e9c8',
          user_name: 'Admin',
          teacher_name: 'Admin',
          desc_text: `${notePrefix}[Biên lai Vietcombank] ${sName} -> ${bName}: ${baseDetails}`,
          amount: Number(receipt.amount),
          type: type === 'saving' ? 'expense' : type,
          category: finalCategory,
          date: receipt.trans_date || new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString(),
        },
        'upsert'
      );

      if (isZeroPoint && type === 'exchange') {
        const targetDate = receipt.trans_date || new Date().toISOString();
        const monthStart = `${String(targetDate).substring(0, 7)}-01 00:00:00`;
        const uName = String(receipt.remitter_name || receipt.sender_name || '').toUpperCase();
        const dAcc = String(receipt.debit_account || '');
        const isTrang = uName.includes('PHAM THI THU TRANG') || uName.includes('THU TRANG') || dAcc.includes('9981397845');

        const candRes = await d1QueryTable(env.DB, 'bank_receipts', {
          columns: 'id,trans_date,remitter_name,sender_name,debit_account,status',
          gte: { trans_date: monthStart },
          lt: { trans_date: targetDate },
          neq: { id: receiptId },
        });
        const unclassIds = (candRes.data || [])
          .filter((r: any) => {
            const rsName = String(r.remitter_name || r.sender_name || '').toUpperCase();
            const rdAcc = String(r.debit_account || '');
            const rIsTrang = rsName.includes('PHAM THI THU TRANG') || rsName.includes('THU TRANG') || rdAcc.includes('9981397845');
            return isTrang ? rIsTrang : !rIsTrang;
          })
          .map((r: any) => r.id);

        if (unclassIds.length > 0) {
          await d1UpdateTable(
            env.DB,
            'bank_receipts',
            { status: 'unclassified', type: null, category: null, note: null },
            { in: { id: unclassIds } }
          );
          const allTxIdsToDelete: string[] = [];
          unclassIds.forEach((id: string) => {
            const raw = id.replace(/^vcb-/, '');
            allTxIdsToDelete.push(id, raw, `vcb-${raw}`, `tx-receipt-${id}`, `tx-receipt-vcb-${raw}`);
          });
          await d1DeleteTable(env.DB, 'manual_transactions', { in: { id: allTxIdsToDelete } });
        }
      }

      const isDefault =
        (matchField === 'details' || matchField === 'remitter_beneficiary_details') &&
        isDefaultTransferDetails(matchValue);

      if (createRule && matchField && matchValue && !isDefault) {
        const ruleId = `rule-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        await d1WriteTable(
          env.DB,
          'receipt_rules',
          {
            id: ruleId,
            user_id: userId || receipt.user_id,
            match_field: matchField === 'credit_account' ? 'details' : matchField,
            match_value: matchValue,
            target_type: type,
            target_category: category,
          },
          'upsert'
        );

        const unRes = await d1QueryTable(env.DB, 'bank_receipts', { eq: { status: 'unclassified' } });
        for (const unRec of unRes.data || []) {
          let fieldVal = '';
          if (matchField === 'sender_name' || matchField === 'remitter_name') {
            fieldVal = unRec.sender_name || unRec.remitter_name || '';
          } else if (matchField === 'credit_account') {
            fieldVal = unRec.credit_account || '';
          } else if (matchField === 'details') {
            fieldVal = `${unRec.details || ''} ${unRec.credit_account || ''}`;
          } else if (matchField === 'beneficiary_name') {
            fieldVal = `${unRec.credit_account || ''} ${unRec.beneficiary_name || ''}`;
          }

          if (fieldVal && fieldVal.toLowerCase().includes(String(matchValue).toLowerCase())) {
            const unBaseDetails = String(unRec.details || '').split(' | Ghi chú: ')[0];
            const unUpdatedDetails = trimmedNote ? `${unBaseDetails} | Ghi chú: ${trimmedNote}` : unBaseDetails;
            await d1WriteTable(
              env.DB,
              'bank_receipts',
              { ...unRec, status: 'classified', type, category, details: unUpdatedDetails, updated_at: new Date().toISOString() },
              'upsert'
            );
            await d1WriteTable(
              env.DB,
              'manual_transactions',
              {
                id: `tx-receipt-${unRec.id}`,
                user_id: userId || unRec.user_id || '2d3a11e1-4d71-474c-b8df-abb85394e9c8',
                user_name: 'Admin',
                teacher_name: 'Admin',
                desc_text: `${notePrefix}[Biên lai Vietcombank] ${unRec.sender_name || unRec.remitter_name || ''} -> ${unRec.beneficiary_name || ''}: ${unBaseDetails}`,
                amount: Number(unRec.amount),
                type: type === 'saving' ? 'expense' : type,
                category,
                date: unRec.trans_date || new Date().toISOString().split('T')[0],
                updated_at: new Date().toISOString(),
              },
              'upsert'
            );
          }
        }
      }

      const finalRes = await d1QueryTable(env.DB, 'bank_receipts', { order: { column: 'trans_date', ascending: false } });
      return jsonResponse({ success: true, receipts: finalRes.data || [], rules: [] });
    } catch (err: any) {
      return jsonResponse({ success: false, error: err.message }, 500);
    }
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

async function handleApiBankReceiptsSync(env: Env): Promise<Response> {
  try {
    const [receiptsRes, rulesRes, txsRes] = await Promise.all([
      d1QueryTable(env.DB, 'bank_receipts', { order: { column: 'trans_date', ascending: false } }),
      d1QueryTable(env.DB, 'receipt_rules', { order: { column: 'created_at', ascending: false } }),
      d1QueryTable(env.DB, 'manual_transactions', { order: { column: 'date', ascending: false } }),
    ]);

    const dbReceipts = receiptsRes.data || [];
    const dbRules = rulesRes.data || [];
    const dbTxs = (txsRes.data || []).map((t: any) => {
      const rawDesc = t.desc_text || t.desc || '';
      const isRecurring = !!(t.isRecurring || t.is_recurring || /^\[(CỐ ĐỊNH|RECURRING)\]/i.test(rawDesc));
      const desc = rawDesc.replace(/^\[(CỐ ĐỊNH|RECURRING)\]\s*/i, '');
      return {
        id: t.id,
        desc,
        amount: Number(t.amount) || 0,
        type: t.type,
        category: t.category,
        date: t.date,
        isRecurring,
        isManual: true,
      };
    });

    return jsonResponse({
      success: true,
      syncing: false,
      syncedCount: dbReceipts.length,
      newlySyncedCount: 0,
      syncWarning: null,
      receipts: dbReceipts,
      rules: dbRules,
      transactions: dbTxs,
    });
  } catch (err: any) {
    return jsonResponse({ success: false, error: err.message }, 500);
  }
}

async function handleApiScheduleExport(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<ScheduleExcelExportPayload>;
    if (!body || !Array.isArray(body.schedules) || !Array.isArray(body.sessions)) {
      return jsonResponse({ error: 'Thiếu dữ liệu lịch trình để xuất Excel.' }, 400);
    }

    const teacherName = String(body.teacherName || 'ADMIN');
    const selectedMonth = String(body.selectedMonth || '');

    const buffer = await generateScheduleExcelBuffer({
      selectedMonth,
      teacherName,
      schedules: body.schedules,
      sessions: body.sessions,
      includeStudents: Boolean(body.includeStudents),
    });

    const displayTeacher =
      !teacherName || teacherName.trim().toUpperCase() === 'ADMIN'
        ? 'Hung'
        : teacherName
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[đĐ]/g, 'd')
            .replace(/[^a-zA-Z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '') || 'GiaoVien';
    const safeMonth = selectedMonth.replace(/[^0-9-]/g, '');
    const filename = `Lich_Day_${displayTeacher}_${safeMonth}.xlsx`;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Lỗi khi xuất file Excel.' }, 500);
  }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/version') {
      return jsonResponse(
        { version: env.BUILD_VERSION || 'cf-worker-d1', timestamp: Date.now() },
        200,
        { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=30' }
      );
    }

    if (pathname === '/api/db' && request.method === 'POST') {
      return handleApiDb(request, env);
    }

    if (pathname === '/api/login' && request.method === 'POST') {
      try {
        const { username, password } = (await request.json()) as any;
        if (!username || !password) {
          return jsonResponse({ error: 'Vui lòng nhập tài khoản và mật khẩu.' }, 400);
        }
        const authResult = await d1AuthenticateUser(env.DB, username, password);
        if (authResult.error) return jsonResponse({ error: authResult.error }, 400);
        return jsonResponse({
          status: 'success',
          email: authResult.user?.email,
          user: authResult.user,
          session: authResult.session,
          profile: authResult.profile,
        });
      } catch (err: any) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    if (pathname === '/api/sync') {
      return handleApiSync(request, env, url);
    }

    if (pathname === '/api/teachers') {
      return handleApiTeachers(request, env);
    }

    if (pathname === '/api/bank-receipts') {
      return handleApiBankReceipts(request, env);
    }

    if (pathname === '/api/bank-receipts/sync' && request.method === 'POST') {
      return handleApiBankReceiptsSync(env);
    }

    if (pathname === '/api/schedule/export' && request.method === 'POST') {
      return handleApiScheduleExport(request);
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
