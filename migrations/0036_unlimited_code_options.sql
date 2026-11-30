ALTER TABLE vault_codes ADD COLUMN unlimited_cards INTEGER NOT NULL DEFAULT 0 CHECK (unlimited_cards IN (0, 1));
ALTER TABLE vault_codes ADD COLUMN unlimited_uses INTEGER NOT NULL DEFAULT 0 CHECK (unlimited_uses IN (0, 1));
UPDATE vault_codes SET unlimited_cards = 1 WHERE bonus IS NULL;
DROP VIEW vault_limits;
CREATE VIEW vault_limits AS
SELECT u.id AS user_id, CASE WHEN EXISTS (
  SELECT 1 FROM vault_code_uses x JOIN vault_codes c ON c.id = x.code_id
  WHERE x.user_id = u.id AND (c.bonus IS NULL OR c.unlimited_cards = 1)
) THEN NULL ELSE 100 + 50 * (
  (SELECT count(*) FROM vault_referrals WHERE inviter_id = u.id) +
  (SELECT count(*) FROM vault_referrals WHERE invitee_id = u.id)
) + COALESCE((
  SELECT sum(c.bonus) FROM vault_code_uses x JOIN vault_codes c ON c.id = x.code_id WHERE x.user_id = u.id
), 0) END AS capacity
FROM users u;
