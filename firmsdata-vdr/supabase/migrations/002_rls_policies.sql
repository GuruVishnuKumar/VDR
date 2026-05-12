-- ============================================================
-- Row Level Security Policies
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ndas ENABLE ROW LEVEL SECURITY;
ALTER TABLE nda_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE folder_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE redactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE watermark_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Helper functions
-- ============================================================

-- Get current user's role
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Get current user's company_id
CREATE OR REPLACE FUNCTION get_my_company_id()
RETURNS UUID AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if user is admin or above in a data room
CREATE OR REPLACE FUNCTION is_admin_in_room(room_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('company_owner', 'super_admin', 'admin', 'sub_admin')
      AND p.company_id = (SELECT company_id FROM data_rooms WHERE id = room_id)
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if user is member of a group that has access to a data room
CREATE OR REPLACE FUNCTION is_member_in_room(room_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM group_members gm
    JOIN groups g ON g.id = gm.group_id
    WHERE gm.user_id = auth.uid()
      AND g.data_room_id = room_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- PROFILES policies
-- ============================================================

CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Admins can view profiles in their company"
  ON profiles FOR SELECT
  USING (
    company_id = get_my_company_id()
    AND get_my_role() IN ('company_owner', 'super_admin', 'admin', 'sub_admin')
  );

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ============================================================
-- COMPANIES policies
-- ============================================================

CREATE POLICY "Company owner can manage their company"
  ON companies FOR ALL
  USING (get_my_role() = 'company_owner');

CREATE POLICY "Users can view their own company"
  ON companies FOR SELECT
  USING (id = get_my_company_id());

-- ============================================================
-- DATA ROOMS policies
-- ============================================================

CREATE POLICY "Admins can manage data rooms in their company"
  ON data_rooms FOR ALL
  USING (
    company_id = get_my_company_id()
    AND get_my_role() IN ('company_owner', 'super_admin', 'admin')
  );

CREATE POLICY "Members can view accessible data rooms"
  ON data_rooms FOR SELECT
  USING (is_member_in_room(id) OR is_admin_in_room(id));

-- ============================================================
-- FOLDERS policies
-- ============================================================

CREATE POLICY "Admins can manage folders"
  ON folders FOR ALL
  USING (is_admin_in_room(data_room_id));

CREATE POLICY "Members can view permitted folders"
  ON folders FOR SELECT
  USING (
    is_member_in_room(data_room_id)
    AND EXISTS (
      SELECT 1 FROM folder_permissions fp
      JOIN group_members gm ON gm.group_id = fp.group_id
      WHERE fp.folder_id = folders.id
        AND gm.user_id = auth.uid()
        AND fp.can_view = true
    )
  );

-- ============================================================
-- DOCUMENTS policies
-- ============================================================

CREATE POLICY "Admins can manage documents"
  ON documents FOR ALL
  USING (is_admin_in_room(data_room_id));

CREATE POLICY "Members can view permitted documents"
  ON documents FOR SELECT
  USING (
    is_deleted = false
    AND is_member_in_room(data_room_id)
    AND (
      -- Check document-level permission first, fall back to folder-level
      EXISTS (
        SELECT 1 FROM document_permissions dp
        JOIN group_members gm ON gm.group_id = dp.group_id
        WHERE dp.document_id = documents.id
          AND gm.user_id = auth.uid()
          AND dp.can_view = true
      )
      OR EXISTS (
        SELECT 1 FROM folder_permissions fp
        JOIN group_members gm ON gm.group_id = fp.group_id
        WHERE fp.folder_id = documents.folder_id
          AND gm.user_id = auth.uid()
          AND fp.can_view = true
          AND NOT EXISTS (
            SELECT 1 FROM document_permissions dp2
            WHERE dp2.document_id = documents.id
              AND dp2.group_id = gm.group_id
          )
      )
    )
  );

-- ============================================================
-- GROUPS policies
-- ============================================================

CREATE POLICY "Admins can manage groups"
  ON groups FOR ALL
  USING (is_admin_in_room(data_room_id));

CREATE POLICY "Members can view their groups"
  ON groups FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM group_members gm
      WHERE gm.group_id = groups.id AND gm.user_id = auth.uid()
    )
  );

-- ============================================================
-- GROUP MEMBERS policies
-- ============================================================

CREATE POLICY "Admins can manage group members"
  ON group_members FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM groups g
      WHERE g.id = group_members.group_id
        AND is_admin_in_room(g.data_room_id)
    )
  );

CREATE POLICY "Members can view group members if visible"
  ON group_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM groups g
      WHERE g.id = group_members.group_id
        AND g.members_visible = true
        AND EXISTS (
          SELECT 1 FROM group_members gm2
          WHERE gm2.group_id = g.id AND gm2.user_id = auth.uid()
        )
    )
  );

-- ============================================================
-- Q&A policies
-- ============================================================

CREATE POLICY "Users can create questions in accessible rooms"
  ON questions FOR INSERT
  WITH CHECK (
    asked_by = auth.uid()
    AND (is_admin_in_room(data_room_id) OR is_member_in_room(data_room_id))
  );

CREATE POLICY "Users can view their own questions"
  ON questions FOR SELECT
  USING (asked_by = auth.uid());

CREATE POLICY "Admins can view all questions in their rooms"
  ON questions FOR SELECT
  USING (is_admin_in_room(data_room_id));

CREATE POLICY "Public questions visible to room members"
  ON questions FOR SELECT
  USING (is_public = true AND is_member_in_room(data_room_id));

CREATE POLICY "Admins can answer questions"
  ON answers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM questions q
      WHERE q.id = answers.question_id
        AND is_admin_in_room(q.data_room_id)
    )
  );

CREATE POLICY "Users can view answers to their questions"
  ON answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM questions q
      WHERE q.id = answers.question_id
        AND (q.asked_by = auth.uid() OR is_admin_in_room(q.data_room_id))
    )
  );

-- ============================================================
-- BOOKMARKS policies
-- ============================================================

CREATE POLICY "Users manage their own bookmarks"
  ON bookmarks FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- NOTIFICATIONS policies
-- ============================================================

CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (user_id = auth.uid());

-- ============================================================
-- AUDIT LOGS policies
-- ============================================================

CREATE POLICY "Admins can view audit logs for their company"
  ON audit_logs FOR SELECT
  USING (
    company_id = get_my_company_id()
    AND get_my_role() IN ('company_owner', 'super_admin', 'admin')
  );

-- Service role inserts audit logs (via server-side API)
CREATE POLICY "Service role can insert audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (true);  -- Restricted to service_role via API routes

-- ============================================================
-- NDA policies
-- ============================================================

CREATE POLICY "Admins can manage NDAs"
  ON ndas FOR ALL
  USING (is_admin_in_room(data_room_id));

CREATE POLICY "Members can view active NDAs"
  ON ndas FOR SELECT
  USING (is_active = true AND is_member_in_room(data_room_id));

CREATE POLICY "Users can record their NDA acceptance"
  ON nda_acceptances FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view their own NDA acceptances"
  ON nda_acceptances FOR SELECT
  USING (user_id = auth.uid());

-- ============================================================
-- WATERMARK CONFIG policies
-- ============================================================

CREATE POLICY "Company owner can manage watermark config"
  ON watermark_configs FOR ALL
  USING (
    company_id = get_my_company_id()
    AND get_my_role() IN ('company_owner', 'super_admin')
  );

CREATE POLICY "All company users can view watermark config"
  ON watermark_configs FOR SELECT
  USING (company_id = get_my_company_id());
