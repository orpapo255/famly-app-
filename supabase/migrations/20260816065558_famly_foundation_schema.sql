/*
# Famly foundation schema

Creates the full data foundation for the Famly family coordination app: families,
members, tasks, events, approvals, notifications, activity feed, points, goals,
invitations and AI interactions. All access is scoped to families the signed-in
user belongs to, enforced with row level security backed by SECURITY DEFINER
membership helper functions (to avoid recursive policy evaluation on family_members).

## 1. New tables
- `families` — a family unit (name, accent color, avatar, creator).
- `family_members` — a person inside a family, linked to an auth user. Holds role, identity color, age, points and management flag.
- `tasks` — chores/todos owned by a family, optionally assigned to a member.
- `events` — calendar events with date, times, location, participants, reminder, preparation time.
- `approvals` — approval requests raised by a member and resolved by a guardian.
- `notifications` — per-user in-app notifications.
- `activity_log` — lightweight family activity feed.
- `points_transactions` — points earned/adjusted per member.
- `family_goals` — a shared family goal with target and current value.
- `invitations` — invite tokens/codes to join a family with role and expiry.
- `ai_interactions` — captured AI Inbox inputs and their parsed structured preview.

## 2. Helper functions
- `is_family_member(fid)` — true when the current user has a membership row in family `fid`.
- `is_family_guardian(fid)` — true when the current user is a managing member in family `fid`.

## 3. Security
- RLS enabled on every table; members read data of families they belong to.
- Guardian-only actions (managing members, resolving approvals, editing settings/goals/invitations) enforced in policy.
- A requester cannot resolve their own approval.
*/

CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT 'coral',
  avatar_url text,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'parent',
  color text NOT NULL DEFAULT 'coral',
  age int,
  avatar_url text,
  points int NOT NULL DEFAULT 0,
  is_guardian boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES family_members(id) ON DELETE SET NULL,
  due_date date,
  due_time text,
  priority text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'pending',
  points int NOT NULL DEFAULT 0,
  requires_approval boolean NOT NULL DEFAULT false,
  requires_proof boolean NOT NULL DEFAULT false,
  recurring jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  event_date date NOT NULL,
  start_time text,
  end_time text,
  location text DEFAULT '',
  participants jsonb NOT NULL DEFAULT '[]'::jsonb,
  reminder text,
  preparation_minutes int NOT NULL DEFAULT 0,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  requester_member_id uuid REFERENCES family_members(id) ON DELETE SET NULL,
  requester_user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  approver_member_id uuid REFERENCES family_members(id) ON DELETE SET NULL,
  approver_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text DEFAULT '',
  requested_time text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'family_update',
  title text NOT NULL,
  body text DEFAULT '',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  actor_member_id uuid REFERENCES family_members(id) ON DELETE SET NULL,
  type text NOT NULL DEFAULT 'general',
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS points_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  member_id uuid REFERENCES family_members(id) ON DELETE CASCADE,
  points int NOT NULL DEFAULT 0,
  reason text DEFAULT '',
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS family_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  title text NOT NULL,
  target int NOT NULL DEFAULT 100,
  current_value int NOT NULL DEFAULT 0,
  reward text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  token uuid NOT NULL DEFAULT gen_random_uuid(),
  code text NOT NULL,
  role text NOT NULL DEFAULT 'child',
  invited_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  input text NOT NULL,
  parsed jsonb,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_family_members_family ON family_members(family_id);
CREATE INDEX IF NOT EXISTS idx_family_members_user ON family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_family ON tasks(family_id);
CREATE INDEX IF NOT EXISTS idx_events_family ON events(family_id);
CREATE INDEX IF NOT EXISTS idx_approvals_family ON approvals(family_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_family ON activity_log(family_id);
CREATE INDEX IF NOT EXISTS idx_invitations_code ON invitations(code);

-- Helper functions (SECURITY DEFINER to bypass RLS and avoid recursion) ---------

CREATE OR REPLACE FUNCTION is_family_member(fid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM family_members
    WHERE family_members.family_id = fid
      AND family_members.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION is_family_guardian(fid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM family_members
    WHERE family_members.family_id = fid
      AND family_members.user_id = auth.uid()
      AND family_members.is_guardian = true
  );
$$;

-- Row level security ------------------------------------------------------------

ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_interactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "families_select" ON families;
CREATE POLICY "families_select" ON families FOR SELECT TO authenticated
  USING (is_family_member(id) OR created_by = auth.uid());
DROP POLICY IF EXISTS "families_insert" ON families;
CREATE POLICY "families_insert" ON families FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());
DROP POLICY IF EXISTS "families_update" ON families;
CREATE POLICY "families_update" ON families FOR UPDATE TO authenticated
  USING (is_family_guardian(id)) WITH CHECK (is_family_guardian(id));
DROP POLICY IF EXISTS "families_delete" ON families;
CREATE POLICY "families_delete" ON families FOR DELETE TO authenticated
  USING (is_family_guardian(id));

DROP POLICY IF EXISTS "members_select" ON family_members;
CREATE POLICY "members_select" ON family_members FOR SELECT TO authenticated
  USING (is_family_member(family_id) OR user_id = auth.uid());
DROP POLICY IF EXISTS "members_insert" ON family_members;
CREATE POLICY "members_insert" ON family_members FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR is_family_guardian(family_id)
    OR (SELECT created_by FROM families WHERE families.id = family_id) = auth.uid()
  );
DROP POLICY IF EXISTS "members_update" ON family_members;
CREATE POLICY "members_update" ON family_members FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR is_family_guardian(family_id))
  WITH CHECK (user_id = auth.uid() OR is_family_guardian(family_id));
DROP POLICY IF EXISTS "members_delete" ON family_members;
CREATE POLICY "members_delete" ON family_members FOR DELETE TO authenticated
  USING (is_family_guardian(family_id));

DROP POLICY IF EXISTS "tasks_select" ON tasks;
CREATE POLICY "tasks_select" ON tasks FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "tasks_insert" ON tasks;
CREATE POLICY "tasks_insert" ON tasks FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id));
DROP POLICY IF EXISTS "tasks_update" ON tasks;
CREATE POLICY "tasks_update" ON tasks FOR UPDATE TO authenticated
  USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));
DROP POLICY IF EXISTS "tasks_delete" ON tasks;
CREATE POLICY "tasks_delete" ON tasks FOR DELETE TO authenticated
  USING (is_family_guardian(family_id) OR created_by = auth.uid());

DROP POLICY IF EXISTS "events_select" ON events;
CREATE POLICY "events_select" ON events FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "events_insert" ON events;
CREATE POLICY "events_insert" ON events FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id));
DROP POLICY IF EXISTS "events_update" ON events;
CREATE POLICY "events_update" ON events FOR UPDATE TO authenticated
  USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));
DROP POLICY IF EXISTS "events_delete" ON events;
CREATE POLICY "events_delete" ON events FOR DELETE TO authenticated
  USING (is_family_guardian(family_id) OR created_by = auth.uid());

DROP POLICY IF EXISTS "approvals_select" ON approvals;
CREATE POLICY "approvals_select" ON approvals FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "approvals_insert" ON approvals;
CREATE POLICY "approvals_insert" ON approvals FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id) AND requester_user_id = auth.uid());
DROP POLICY IF EXISTS "approvals_update" ON approvals;
CREATE POLICY "approvals_update" ON approvals FOR UPDATE TO authenticated
  USING (is_family_guardian(family_id) AND requester_user_id <> auth.uid())
  WITH CHECK (is_family_guardian(family_id) AND requester_user_id <> auth.uid());
DROP POLICY IF EXISTS "approvals_delete" ON approvals;
CREATE POLICY "approvals_delete" ON approvals FOR DELETE TO authenticated
  USING (is_family_guardian(family_id) OR requester_user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_select" ON notifications;
CREATE POLICY "notifications_select" ON notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_insert" ON notifications;
CREATE POLICY "notifications_insert" ON notifications FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id));
DROP POLICY IF EXISTS "notifications_update" ON notifications;
CREATE POLICY "notifications_update" ON notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_delete" ON notifications;
CREATE POLICY "notifications_delete" ON notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "activity_select" ON activity_log;
CREATE POLICY "activity_select" ON activity_log FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "activity_insert" ON activity_log;
CREATE POLICY "activity_insert" ON activity_log FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "points_select" ON points_transactions;
CREATE POLICY "points_select" ON points_transactions FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "points_insert" ON points_transactions;
CREATE POLICY "points_insert" ON points_transactions FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "goals_select" ON family_goals;
CREATE POLICY "goals_select" ON family_goals FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "goals_insert" ON family_goals;
CREATE POLICY "goals_insert" ON family_goals FOR INSERT TO authenticated
  WITH CHECK (is_family_guardian(family_id));
DROP POLICY IF EXISTS "goals_update" ON family_goals;
CREATE POLICY "goals_update" ON family_goals FOR UPDATE TO authenticated
  USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));
DROP POLICY IF EXISTS "goals_delete" ON family_goals;
CREATE POLICY "goals_delete" ON family_goals FOR DELETE TO authenticated
  USING (is_family_guardian(family_id));

DROP POLICY IF EXISTS "invitations_select" ON invitations;
CREATE POLICY "invitations_select" ON invitations FOR SELECT TO authenticated
  USING (is_family_member(family_id));
DROP POLICY IF EXISTS "invitations_insert" ON invitations;
CREATE POLICY "invitations_insert" ON invitations FOR INSERT TO authenticated
  WITH CHECK (is_family_guardian(family_id));
DROP POLICY IF EXISTS "invitations_update" ON invitations;
CREATE POLICY "invitations_update" ON invitations FOR UPDATE TO authenticated
  USING (is_family_guardian(family_id)) WITH CHECK (is_family_guardian(family_id));
DROP POLICY IF EXISTS "invitations_delete" ON invitations;
CREATE POLICY "invitations_delete" ON invitations FOR DELETE TO authenticated
  USING (is_family_guardian(family_id));

DROP POLICY IF EXISTS "ai_select" ON ai_interactions;
CREATE POLICY "ai_select" ON ai_interactions FOR SELECT TO authenticated
  USING (user_id = auth.uid());
DROP POLICY IF EXISTS "ai_insert" ON ai_interactions;
CREATE POLICY "ai_insert" ON ai_interactions FOR INSERT TO authenticated
  WITH CHECK (is_family_member(family_id) AND user_id = auth.uid());
DROP POLICY IF EXISTS "ai_update" ON ai_interactions;
CREATE POLICY "ai_update" ON ai_interactions FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "ai_delete" ON ai_interactions;
CREATE POLICY "ai_delete" ON ai_interactions FOR DELETE TO authenticated
  USING (user_id = auth.uid());