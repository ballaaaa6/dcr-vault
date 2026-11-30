CREATE TABLE vault_invite_links (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE
);
CREATE TABLE vault_referrals (
  invitee_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  inviter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  CHECK (invitee_id <> inviter_id)
);
CREATE INDEX vault_referrals_inviter ON vault_referrals(inviter_id);
CREATE TABLE vault_codes (
  id TEXT PRIMARY KEY,
  digest TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  bonus INTEGER CHECK (bonus > 0),
  max_uses INTEGER NOT NULL CHECK (max_uses > 0),
  expires_at INTEGER,
  disabled INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  CHECK (bonus IS NOT NULL OR max_uses = 1)
);
CREATE TABLE vault_code_uses (
  code_id TEXT NOT NULL REFERENCES vault_codes(id),
  user_id TEXT NOT NULL,
  used_at INTEGER NOT NULL,
  PRIMARY KEY (code_id, user_id)
);
CREATE INDEX vault_code_uses_user ON vault_code_uses(user_id);

CREATE VIEW vault_limits AS
SELECT u.id AS user_id, CASE WHEN EXISTS (
  SELECT 1 FROM vault_code_uses x JOIN vault_codes c ON c.id = x.code_id
  WHERE x.user_id = u.id AND c.bonus IS NULL
) THEN NULL ELSE 100 + 50 * (
  (SELECT count(*) FROM vault_referrals WHERE inviter_id = u.id) +
  (SELECT count(*) FROM vault_referrals WHERE invitee_id = u.id)
) + COALESCE((
  SELECT sum(c.bonus) FROM vault_code_uses x JOIN vault_codes c ON c.id = x.code_id WHERE x.user_id = u.id
), 0) END AS capacity
FROM users u;

CREATE TRIGGER vault_card_limit BEFORE INSERT ON cards
WHEN (SELECT count(*) FROM cards WHERE user_id = NEW.user_id) >=
     (SELECT capacity FROM vault_limits WHERE user_id = NEW.user_id)
BEGIN
  SELECT RAISE(ABORT, 'vault_capacity_reached');
END;
CREATE TRIGGER vault_draft_front_limit BEFORE INSERT ON intake_images
WHEN NEW.side = 'front'
AND NOT EXISTS (SELECT 1 FROM intake_images WHERE item_id = NEW.item_id AND side = 'front')
AND (SELECT count(*) FROM cards WHERE user_id = NEW.user_id) + (
  SELECT count(*) FROM intake_images im JOIN intake_items i ON i.id = im.item_id
  WHERE im.side = 'front' AND i.user_id = NEW.user_id AND i.deleted_at IS NULL
    AND i.save_status = 'draft' AND i.batch_id = (SELECT batch_id FROM intake_items WHERE id = NEW.item_id)
) >= (SELECT capacity FROM vault_limits WHERE user_id = NEW.user_id)
BEGIN
  SELECT RAISE(ABORT, 'vault_capacity_reached');
END;
