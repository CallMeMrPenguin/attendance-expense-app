-- Standard SQLite Schema (Compatible with Local SQLite & Cloudflare D1)

CREATE TABLE IF NOT EXISTS teachers (
  name TEXT PRIMARY KEY,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  user_name TEXT,
  teacher_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user', 'teacher')),
  email TEXT,
  password TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_name TEXT NOT NULL,
  teacher_name TEXT,
  job_name TEXT NOT NULL,
  student_name TEXT,
  day_of_week TEXT NOT NULL,
  time TEXT NOT NULL,
  duration REAL NOT NULL,
  price REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Chưa làm', 'Đã làm', 'Chưa dạy', 'Đã dạy', 'Chưa học', 'Đã học', 'Hủy')),
  month_year TEXT NOT NULL,
  color TEXT NOT NULL,
  date TEXT NOT NULL,
  grade TEXT,
  homework TEXT,
  note TEXT,
  auto_checkin INTEGER DEFAULT 1,
  auto_check_in INTEGER DEFAULT 1,
  loai_hinh_lich TEXT,
  loai_hinh TEXT,
  income_category TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS manual_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT,
  teacher_name TEXT,
  desc_text TEXT NOT NULL,
  amount REAL NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'saving', 'exchange')),
  category TEXT NOT NULL,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS savings_funds (
  user_id TEXT PRIMARY KEY,
  user_name TEXT,
  teacher_name TEXT,
  emergency_current REAL DEFAULT 0,
  emergency_target REAL DEFAULT 30000000,
  accumulation_current REAL DEFAULT 0,
  accumulation_target REAL DEFAULT 150000000,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS category_budgets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT,
  teacher_name TEXT,
  category TEXT NOT NULL,
  amount REAL NOT NULL,
  type TEXT DEFAULT 'expense',
  icon TEXT,
  note TEXT,
  keywords TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS savings_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT,
  teacher_name TEXT,
  fund TEXT NOT NULL CHECK (fund IN ('emergency', 'accumulation')),
  type TEXT NOT NULL CHECK (type IN ('deposit', 'withdraw')),
  amount REAL NOT NULL,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bank_receipts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  order_number TEXT,
  trans_date TEXT,
  trans_time TEXT,
  debit_account TEXT,
  remitter_name TEXT,
  sender_name TEXT,
  credit_account TEXT,
  beneficiary_name TEXT,
  beneficiary_bank TEXT,
  amount REAL NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'unclassified',
  type TEXT,
  category TEXT,
  note TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS receipt_rules (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  match_field TEXT NOT NULL,
  match_value TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_category TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS table_settings (
  id TEXT PRIMARY KEY,
  table_id TEXT,
  user_id TEXT,
  layout TEXT,
  setting_key TEXT,
  setting_value TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trash_items (
  id TEXT PRIMARY KEY,
  item_type TEXT NOT NULL,
  item_name TEXT NOT NULL,
  item_data TEXT NOT NULL,
  related_user TEXT,
  scope TEXT,
  deleted_month TEXT,
  deleted_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sync_deletions (
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  deleted_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT,
  PRIMARY KEY (table_name, record_id)
);

CREATE TABLE IF NOT EXISTS sync_meta (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(date);
CREATE INDEX IF NOT EXISTS idx_sessions_month_year ON sessions(month_year);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher ON sessions(teacher_name);
CREATE INDEX IF NOT EXISTS idx_sessions_user_month ON sessions(user_name, month_year);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher_month ON sessions(teacher_name, month_year);
CREATE INDEX IF NOT EXISTS idx_sessions_updated_at ON sessions(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_manual_tx_date ON manual_transactions(date);
CREATE INDEX IF NOT EXISTS idx_manual_tx_date_desc ON manual_transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_manual_tx_type ON manual_transactions(type);
CREATE INDEX IF NOT EXISTS idx_manual_tx_cat ON manual_transactions(category);
CREATE INDEX IF NOT EXISTS idx_manual_tx_updated_at ON manual_transactions(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_bank_receipts_created_desc ON bank_receipts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bank_receipts_trans_date ON bank_receipts(trans_date);
CREATE INDEX IF NOT EXISTS idx_bank_receipts_trans_date_desc ON bank_receipts(trans_date DESC);
CREATE INDEX IF NOT EXISTS idx_bank_receipts_status ON bank_receipts(status);
CREATE INDEX IF NOT EXISTS idx_bank_receipts_updated_at ON bank_receipts(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_receipt_rules_created_desc ON receipt_rules(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_receipt_rules_updated_at ON receipt_rules(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_category_budgets_user_cat ON category_budgets(user_id, category);
CREATE INDEX IF NOT EXISTS idx_category_budgets_updated_at ON category_budgets(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_savings_history_date_desc ON savings_history(date DESC);

CREATE INDEX IF NOT EXISTS idx_trash_expires ON trash_items(expires_at);
CREATE INDEX IF NOT EXISTS idx_trash_type ON trash_items(item_type);
CREATE INDEX IF NOT EXISTS idx_trash_user ON trash_items(related_user);

CREATE INDEX IF NOT EXISTS idx_sync_deletions_time ON sync_deletions(deleted_at);
CREATE INDEX IF NOT EXISTS idx_sync_deletions_table_time_desc ON sync_deletions(table_name, deleted_at DESC);
