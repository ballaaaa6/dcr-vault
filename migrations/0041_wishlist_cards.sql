CREATE TABLE IF NOT EXISTS wishlist_cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  game_name TEXT NOT NULL DEFAULT '',
  card_uid TEXT NOT NULL,
  lang TEXT NOT NULL,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  card_no TEXT NOT NULL DEFAULT '',
  set_code TEXT NOT NULL DEFAULT '',
  set_name TEXT NOT NULL DEFAULT '',
  set_display TEXT NOT NULL DEFAULT '',
  rarity TEXT NOT NULL DEFAULT '',
  year TEXT NOT NULL DEFAULT '',
  img_url TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, game, card_uid, lang)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user_created
  ON wishlist_cards (user_id, created_at DESC);
