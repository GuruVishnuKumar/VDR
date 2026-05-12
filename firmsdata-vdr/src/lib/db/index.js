const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const DB_PATH = path.join(process.cwd(), "data", "vdr.db");

let _db = null;

function getDb() {
  if (!_db) {
    // Ensure data directory exists
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    initSchema(_db);
  }
  return _db;
}

function initSchema(db) {
  db.exec(`
    -- Companies
    CREATE TABLE IF NOT EXISTS companies (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT NOT NULL UNIQUE,
      logo_url    TEXT,
      is_active   INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Subscriptions
    CREATE TABLE IF NOT EXISTS subscriptions (
      id          TEXT PRIMARY KEY,
      company_id  TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      storage_gb  INTEGER NOT NULL DEFAULT 10,
      max_users   INTEGER NOT NULL DEFAULT 10,
      status      TEXT NOT NULL DEFAULT 'active',
      starts_at   TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at  TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Users
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      company_id    TEXT REFERENCES companies(id) ON DELETE SET NULL,
      full_name     TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'external_user',
      avatar_url    TEXT,
      is_active     INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Sessions
    CREATE TABLE IF NOT EXISTS sessions (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token      TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Data Rooms
    CREATE TABLE IF NOT EXISTS data_rooms (
      id          TEXT PRIMARY KEY,
      company_id  TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      description TEXT,
      is_active   INTEGER NOT NULL DEFAULT 1,
      created_by  TEXT NOT NULL REFERENCES users(id),
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Groups
    CREATE TABLE IF NOT EXISTS groups (
      id              TEXT PRIMARY KEY,
      data_room_id    TEXT NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
      name            TEXT NOT NULL,
      members_visible INTEGER NOT NULL DEFAULT 0,
      created_by      TEXT NOT NULL REFERENCES users(id),
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS group_members (
      id          TEXT PRIMARY KEY,
      group_id    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      added_by    TEXT NOT NULL REFERENCES users(id),
      added_at    TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(group_id, user_id)
    );

    -- Invitations
    CREATE TABLE IF NOT EXISTS invitations (
      id            TEXT PRIMARY KEY,
      data_room_id  TEXT NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
      group_id      TEXT REFERENCES groups(id) ON DELETE SET NULL,
      email         TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'external_user',
      token         TEXT NOT NULL UNIQUE,
      status        TEXT NOT NULL DEFAULT 'pending',
      invited_by    TEXT NOT NULL REFERENCES users(id),
      expires_at    TEXT NOT NULL,
      accepted_at   TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- NDAs
    CREATE TABLE IF NOT EXISTS ndas (
      id            TEXT PRIMARY KEY,
      data_room_id  TEXT NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
      file_url      TEXT NOT NULL,
      file_name     TEXT NOT NULL,
      is_active     INTEGER NOT NULL DEFAULT 1,
      created_by    TEXT NOT NULL REFERENCES users(id),
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS nda_acceptances (
      id          TEXT PRIMARY KEY,
      nda_id      TEXT NOT NULL REFERENCES ndas(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      accepted_at TEXT NOT NULL DEFAULT (datetime('now')),
      ip_address  TEXT,
      UNIQUE(nda_id, user_id)
    );

    -- Folders
    CREATE TABLE IF NOT EXISTS folders (
      id            TEXT PRIMARY KEY,
      data_room_id  TEXT NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
      parent_id     TEXT REFERENCES folders(id) ON DELETE CASCADE,
      name          TEXT NOT NULL,
      index_number  INTEGER,
      created_by    TEXT NOT NULL REFERENCES users(id),
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Documents
    CREATE TABLE IF NOT EXISTS documents (
      id            TEXT PRIMARY KEY,
      folder_id     TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
      data_room_id  TEXT NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
      name          TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_path     TEXT NOT NULL,
      file_size     INTEGER NOT NULL,
      mime_type     TEXT NOT NULL,
      version       INTEGER NOT NULL DEFAULT 1,
      is_deleted    INTEGER NOT NULL DEFAULT 0,
      deleted_at    TEXT,
      deleted_by    TEXT REFERENCES users(id),
      uploaded_by   TEXT NOT NULL REFERENCES users(id),
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Permissions
    CREATE TABLE IF NOT EXISTS folder_permissions (
      id                  TEXT PRIMARY KEY,
      folder_id           TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
      group_id            TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      can_view            INTEGER NOT NULL DEFAULT 1,
      can_download        INTEGER NOT NULL DEFAULT 0,
      can_print           INTEGER NOT NULL DEFAULT 0,
      can_download_secure INTEGER NOT NULL DEFAULT 0,
      set_by              TEXT NOT NULL REFERENCES users(id),
      created_at          TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at          TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(folder_id, group_id)
    );

    CREATE TABLE IF NOT EXISTS document_permissions (
      id                  TEXT PRIMARY KEY,
      document_id         TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      group_id            TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      can_view            INTEGER NOT NULL DEFAULT 1,
      can_download        INTEGER NOT NULL DEFAULT 0,
      can_print           INTEGER NOT NULL DEFAULT 0,
      can_download_secure INTEGER NOT NULL DEFAULT 0,
      set_by              TEXT NOT NULL REFERENCES users(id),
      created_at          TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at          TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(document_id, group_id)
    );

    -- Bookmarks
    CREATE TABLE IF NOT EXISTS bookmarks (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      folder_id   TEXT REFERENCES folders(id) ON DELETE CASCADE,
      document_id TEXT REFERENCES documents(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Q&A
    CREATE TABLE IF NOT EXISTS questions (
      id            TEXT PRIMARY KEY,
      data_room_id  TEXT NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
      document_id   TEXT REFERENCES documents(id) ON DELETE SET NULL,
      asked_by      TEXT NOT NULL REFERENCES users(id),
      question_text TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'submitted',
      is_public     INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS answers (
      id              TEXT PRIMARY KEY,
      question_id     TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      answered_by     TEXT NOT NULL REFERENCES users(id),
      answer_text     TEXT NOT NULL,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Comments
    CREATE TABLE IF NOT EXISTS comments (
      id            TEXT PRIMARY KEY,
      document_id   TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      comment_text  TEXT NOT NULL,
      is_deleted    INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id            TEXT PRIMARY KEY,
      company_id    TEXT REFERENCES companies(id) ON DELETE SET NULL,
      data_room_id  TEXT REFERENCES data_rooms(id) ON DELETE SET NULL,
      user_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
      activity      TEXT NOT NULL,
      resource_type TEXT,
      resource_id   TEXT,
      resource_name TEXT,
      metadata      TEXT,
      ip_address    TEXT,
      user_agent    TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Watermark config
    CREATE TABLE IF NOT EXISTS watermark_configs (
      id            TEXT PRIMARY KEY,
      company_id    TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE UNIQUE,
      show_name     INTEGER NOT NULL DEFAULT 1,
      show_email    INTEGER NOT NULL DEFAULT 1,
      show_ip       INTEGER NOT NULL DEFAULT 1,
      show_datetime INTEGER NOT NULL DEFAULT 1,
      opacity       REAL NOT NULL DEFAULT 0.3,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Notifications
    CREATE TABLE IF NOT EXISTS notifications (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title      TEXT NOT NULL,
      message    TEXT NOT NULL,
      is_read    INTEGER NOT NULL DEFAULT 0,
      link       TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_users_company ON users(company_id);
    CREATE INDEX IF NOT EXISTS idx_data_rooms_company ON data_rooms(company_id);
    CREATE INDEX IF NOT EXISTS idx_folders_room ON folders(data_room_id);
    CREATE INDEX IF NOT EXISTS idx_documents_folder ON documents(folder_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_company ON audit_logs(company_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
  `);
}

module.exports = { getDb };
