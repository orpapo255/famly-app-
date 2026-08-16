/*
# Add relationship and emoji columns

Adds two nullable columns to support richer family member profiles and family identity:

1. `family_members.relationship` (text) — the relationship of the member to the family
   creator (e.g. "בן", "בת", "אח", "בן זוג"). Nullable so existing rows are unaffected.
2. `families.emoji` (text) — an optional family emoji shown alongside the family avatar
   throughout the app (e.g. "🏡"). Nullable.
3. `family_members.pending_invite_id` (uuid) — links a placeholder member row (created
   during the add-member wizard) to the invitation that was generated for them, so the
   Family screen can show invitation status on the member card. Nullable, no FK to
   avoid circular dependency issues.

No security changes — existing RLS policies continue to apply to the new columns
automatically since they are on already-RLS-enabled tables.
*/

ALTER TABLE family_members ADD COLUMN IF NOT EXISTS relationship text;
ALTER TABLE family_members ADD COLUMN IF NOT EXISTS pending_invite_id uuid;
ALTER TABLE families ADD COLUMN IF NOT EXISTS emoji text;