/*
# Famly join & invite-preview functions

Tightens family membership creation and adds a secure, invitation-gated join path.

## 1. Policy change
- `members_insert` no longer lets a user freely insert their own membership into an
  arbitrary family (that would let anyone join any family). Membership is now created
  only by the family creator, an existing guardian, or the `join_family_with_code` RPC.

## 2. New functions (SECURITY DEFINER)
- `preview_invite(invite_code text)` — returns the family id, name and role for a valid,
  pending, non-expired invite code, so a prospective member can preview before joining.
- `join_family_with_code(invite_code text)` — validates the code, creates a membership
  for the current user with the invite's role, marks the invite accepted, and returns
  the family id. Guardians are granted only when the invite role is parent/guardian.

## 3. Security
- Both functions validate the invitation status and expiry.
- `join_family_with_code` refuses expired/used/revoked codes and prevents duplicate
  membership for the same user in the same family.
*/

DROP POLICY IF EXISTS "members_insert" ON family_members;
CREATE POLICY "members_insert" ON family_members FOR INSERT TO authenticated
  WITH CHECK (
    is_family_guardian(family_id)
    OR (SELECT created_by FROM families WHERE families.id = family_id) = auth.uid()
  );

CREATE OR REPLACE FUNCTION preview_invite(invite_code text)
RETURNS TABLE (family_id uuid, family_name text, family_color text, role text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT f.id, f.name, f.color, i.role
  FROM invitations i
  JOIN families f ON f.id = i.family_id
  WHERE upper(i.code) = upper(invite_code)
    AND i.status = 'pending'
    AND i.expires_at > now()
  LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION join_family_with_code(invite_code text, member_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inv invitations%ROWTYPE;
  guardian boolean;
  palette text[] := ARRAY['coral','blue','purple','mint','peach','sky','amber','green'];
  existing uuid;
BEGIN
  SELECT * INTO inv FROM invitations
  WHERE upper(code) = upper(invite_code)
    AND status = 'pending'
    AND expires_at > now()
  LIMIT 1;

  IF inv.id IS NULL THEN
    RAISE EXCEPTION 'invalid_invite';
  END IF;

  SELECT id INTO existing FROM family_members
  WHERE family_id = inv.family_id AND user_id = auth.uid();
  IF existing IS NOT NULL THEN
    RETURN inv.family_id;
  END IF;

  guardian := inv.role IN ('parent', 'guardian');

  INSERT INTO family_members (family_id, user_id, name, role, color, is_guardian)
  VALUES (
    inv.family_id,
    auth.uid(),
    member_name,
    inv.role,
    palette[1 + (floor(random() * array_length(palette, 1)))::int],
    guardian
  );

  UPDATE invitations SET status = 'accepted' WHERE id = inv.id;

  RETURN inv.family_id;
END;
$$;