-- ============================================================
-- FirmsData VDR - Initial Schema
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('company_owner', 'super_admin', 'admin', 'sub_admin', 'external_user');
CREATE TYPE subscription_status AS ENUM ('active', 'expired', 'suspended');
CREATE TYPE permission_type AS ENUM ('view', 'download', 'print', 'download_secure');
CREATE TYPE activity_type AS ENUM (
  'login', 'logout', 'upload', 'download', 'view', 'print',
  'edit', 'delete', 'restore', 'share', 'permission_change',
  'user_invite', 'user_remove', 'q_a_post', 'q_a_answer'
);
CREATE TYPE qa_status AS ENUM ('submitted', 'answered', 'closed');
CREATE TYPE invitation_status AS ENUM ('pending', 'accepted', 'expired', 'revoked');

-- ============================================================
-- COMPANIES (managed by Company Owner)
-- ============================================================

CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  logo_url      TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================

CREATE TABLE subscriptions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id        UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  storage_gb        INTEGER NOT NULL DEFAULT 10,
  max_users         INTEGER NOT NULL DEFAULT 10,
  status            subscription_status NOT NULL DEFAULT 'active',
  starts_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at        TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================

CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id    UUID REFERENCES companies(id) ON DELETE SET NULL,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'external_user',
  avatar_url    TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DATA ROOMS (Workspaces)
-- ============================================================

CREATE TABLE data_rooms (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  description   TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_by    UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUPS (within a data room)
-- ============================================================

CREATE TABLE groups (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data_room_id    UUID NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  members_visible BOOLEAN NOT NULL DEFAULT false,
  created_by      UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE group_members (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  added_by    UUID NOT NULL REFERENCES profiles(id),
  added_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- ============================================================
-- INVITATIONS
-- ============================================================

CREATE TABLE invitations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data_room_id  UUID NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
  group_id      UUID REFERENCES groups(id) ON DELETE SET NULL,
  email         TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'external_user',
  token         TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  status        invitation_status NOT NULL DEFAULT 'pending',
  invited_by    UUID NOT NULL REFERENCES profiles(id),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- NDA / DISCLAIMERS
-- ============================================================

CREATE TABLE ndas (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data_room_id  UUID NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
  file_url      TEXT NOT NULL,
  file_name     TEXT NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_by    UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE nda_acceptances (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nda_id      UUID NOT NULL REFERENCES ndas(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address  INET,
  UNIQUE(nda_id, user_id)
);

-- ============================================================
-- FOLDERS & DOCUMENTS
-- ============================================================

CREATE TABLE folders (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data_room_id  UUID NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
  parent_id     UUID REFERENCES folders(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  index_number  INTEGER,
  created_by    UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE documents (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  folder_id       UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  data_room_id    UUID NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  original_name   TEXT NOT NULL,
  file_path       TEXT NOT NULL,   -- Supabase Storage path
  file_size       BIGINT NOT NULL,
  mime_type       TEXT NOT NULL,
  version         INTEGER NOT NULL DEFAULT 1,
  is_deleted      BOOLEAN NOT NULL DEFAULT false,
  deleted_at      TIMESTAMPTZ,
  deleted_by      UUID REFERENCES profiles(id),
  uploaded_by     UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Document version history
CREATE TABLE document_versions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id   UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version       INTEGER NOT NULL,
  file_path     TEXT NOT NULL,
  file_size     BIGINT NOT NULL,
  uploaded_by   UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PERMISSIONS (folder & document level, per group)
-- ============================================================

CREATE TABLE folder_permissions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  folder_id     UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  group_id      UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  can_view      BOOLEAN NOT NULL DEFAULT true,
  can_download  BOOLEAN NOT NULL DEFAULT false,
  can_print     BOOLEAN NOT NULL DEFAULT false,
  can_download_secure BOOLEAN NOT NULL DEFAULT false,
  set_by        UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(folder_id, group_id)
);

CREATE TABLE document_permissions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id   UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  group_id      UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  can_view      BOOLEAN NOT NULL DEFAULT true,
  can_download  BOOLEAN NOT NULL DEFAULT false,
  can_print     BOOLEAN NOT NULL DEFAULT false,
  can_download_secure BOOLEAN NOT NULL DEFAULT false,
  set_by        UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(document_id, group_id)
);

-- ============================================================
-- REDACTIONS
-- ============================================================

CREATE TABLE redactions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id   UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  page_number   INTEGER NOT NULL,
  x             FLOAT NOT NULL,
  y             FLOAT NOT NULL,
  width         FLOAT NOT NULL,
  height        FLOAT NOT NULL,
  created_by    UUID NOT NULL REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- BOOKMARKS
-- ============================================================

CREATE TABLE bookmarks (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  folder_id     UUID REFERENCES folders(id) ON DELETE CASCADE,
  document_id   UUID REFERENCES documents(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (folder_id IS NOT NULL AND document_id IS NULL) OR
    (folder_id IS NULL AND document_id IS NOT NULL)
  ),
  UNIQUE(user_id, folder_id),
  UNIQUE(user_id, document_id)
);

-- ============================================================
-- Q&A
-- ============================================================

CREATE TABLE questions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data_room_id  UUID NOT NULL REFERENCES data_rooms(id) ON DELETE CASCADE,
  document_id   UUID REFERENCES documents(id) ON DELETE SET NULL,
  asked_by      UUID NOT NULL REFERENCES profiles(id),
  question_text TEXT NOT NULL,
  status        qa_status NOT NULL DEFAULT 'submitted',
  is_public     BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE answers (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id     UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  answered_by     UUID NOT NULL REFERENCES profiles(id),
  answer_text     TEXT NOT NULL,
  attached_files  TEXT[],   -- array of storage paths
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- COMMENTS
-- ============================================================

CREATE TABLE comments (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id   UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  comment_text  TEXT NOT NULL,
  is_deleted    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AUDIT LOGS
-- ============================================================

CREATE TABLE audit_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id    UUID REFERENCES companies(id) ON DELETE SET NULL,
  data_room_id  UUID REFERENCES data_rooms(id) ON DELETE SET NULL,
  user_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  activity      activity_type NOT NULL,
  resource_type TEXT,          -- 'document', 'folder', 'user', etc.
  resource_id   UUID,
  resource_name TEXT,
  metadata      JSONB,
  ip_address    INET,
  user_agent    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- WATERMARK CONFIG
-- ============================================================

CREATE TABLE watermark_configs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE UNIQUE,
  show_name     BOOLEAN NOT NULL DEFAULT true,
  show_email    BOOLEAN NOT NULL DEFAULT true,
  show_ip       BOOLEAN NOT NULL DEFAULT true,
  show_datetime BOOLEAN NOT NULL DEFAULT true,
  opacity       FLOAT NOT NULL DEFAULT 0.3,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  message       TEXT NOT NULL,
  is_read       BOOLEAN NOT NULL DEFAULT false,
  link          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance
-- ============================================================

CREATE INDEX idx_profiles_company ON profiles(company_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_data_rooms_company ON data_rooms(company_id);
CREATE INDEX idx_folders_data_room ON folders(data_room_id);
CREATE INDEX idx_folders_parent ON folders(parent_id);
CREATE INDEX idx_documents_folder ON documents(folder_id);
CREATE INDEX idx_documents_data_room ON documents(data_room_id);
CREATE INDEX idx_documents_deleted ON documents(is_deleted);
CREATE INDEX idx_audit_logs_company ON audit_logs(company_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_questions_data_room ON questions(data_room_id);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_data_rooms_updated_at BEFORE UPDATE ON data_rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_groups_updated_at BEFORE UPDATE ON groups FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_folders_updated_at BEFORE UPDATE ON folders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_documents_updated_at BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_folder_permissions_updated_at BEFORE UPDATE ON folder_permissions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_document_permissions_updated_at BEFORE UPDATE ON document_permissions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_watermark_configs_updated_at BEFORE UPDATE ON watermark_configs FOR EACH ROW EXECUTE FUNCTION update_updated_at();
