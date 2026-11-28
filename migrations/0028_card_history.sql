ALTER TABLE cards ADD COLUMN history_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE card_history_write_guard (ok INTEGER NOT NULL CONSTRAINT card_history_stale CHECK(ok = 1));

CREATE TABLE card_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  occurred_at INTEGER NOT NULL,
  kind TEXT NOT NULL,
  changes TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX card_history_owner_card_idx ON card_history(user_id, card_id, id DESC);

CREATE TRIGGER card_history_created AFTER INSERT ON cards
BEGIN
  INSERT INTO card_history(card_id, user_id, occurred_at, kind) VALUES (NEW.id, NEW.user_id, NEW.created_at, 'created');
END;

CREATE TRIGGER card_history_updated AFTER UPDATE ON cards
WHEN OLD.name IS NOT NEW.name OR
     OLD.cert_number IS NOT NEW.cert_number OR
     OLD.game IS NOT NEW.game OR
     OLD.year IS NOT NEW.year OR
     OLD.card_type_label IS NOT NEW.card_type_label OR
     OLD.set_name IS NOT NEW.set_name OR
     OLD.category IS NOT NEW.category OR
     OLD.color_elements IS NOT NEW.color_elements OR
     OLD.subtype_detail IS NOT NEW.subtype_detail OR
     OLD.card_number IS NOT NEW.card_number OR
     OLD.rarity IS NOT NEW.rarity OR
     OLD.grade_label IS NOT NEW.grade_label OR
     OLD.source_finish IS NOT NEW.source_finish OR
     OLD.language_label IS NOT NEW.language_label OR
     OLD.series IS NOT NEW.series OR
     OLD.pokemon_types IS NOT NEW.pokemon_types OR
     OLD.trainer_type IS NOT NEW.trainer_type OR
     OLD.energy_kind IS NOT NEW.energy_kind OR
     OLD.energy_type IS NOT NEW.energy_type OR
     OLD.source_language IS NOT NEW.source_language OR
     OLD.artist IS NOT NEW.artist OR
     OLD.buy_price IS NOT NEW.buy_price OR
     OLD.buy_currency IS NOT NEW.buy_currency OR
     OLD.purchase_source IS NOT NEW.purchase_source OR
     OLD.seller IS NOT NEW.seller OR
     OLD.received_date IS NOT NEW.received_date OR
     OLD.bought_from IS NOT NEW.bought_from OR
     OLD.storage_position IS NOT NEW.storage_position OR
     OLD.storage_location_id IS NOT NEW.storage_location_id OR
     OLD.notes IS NOT NEW.notes
BEGIN
  INSERT INTO card_history(card_id, user_id, occurred_at, kind, changes)
  SELECT NEW.id, NEW.user_id, unixepoch(), 'updated', json_group_array(json(item.value))
  FROM json_each(json_array(
    json_array(
      CASE WHEN OLD.name IS NOT NEW.name THEN json_object('label', 'Card name', 'before', OLD.name, 'after', NEW.name) END,
      CASE WHEN OLD.cert_number IS NOT NEW.cert_number THEN json_object('label', 'Cert number', 'before', OLD.cert_number, 'after', NEW.cert_number) END,
      CASE WHEN OLD.game IS NOT NEW.game THEN json_object('label', 'Brand / Title', 'before', OLD.game, 'after', NEW.game) END,
      CASE WHEN OLD.year IS NOT NEW.year THEN json_object('label', 'Year', 'before', OLD.year, 'after', NEW.year) END,
      CASE WHEN OLD.card_type_label IS NOT NEW.card_type_label THEN json_object('label', 'Card type', 'before', OLD.card_type_label, 'after', NEW.card_type_label) END,
      CASE WHEN OLD.set_name IS NOT NEW.set_name THEN json_object('label', 'Set name', 'before', OLD.set_name, 'after', NEW.set_name) END,
      CASE WHEN OLD.category IS NOT NEW.category THEN json_object('label', 'Category', 'before', OLD.category, 'after', NEW.category) END,
      CASE WHEN OLD.color_elements IS NOT NEW.color_elements THEN json_object('label', 'Colors / elements', 'before', OLD.color_elements, 'after', NEW.color_elements) END
    ),
    json_array(
      CASE WHEN OLD.subtype_detail IS NOT NEW.subtype_detail THEN json_object('label', 'Subtype', 'before', OLD.subtype_detail, 'after', NEW.subtype_detail) END,
      CASE WHEN OLD.card_number IS NOT NEW.card_number THEN json_object('label', 'Card number', 'before', OLD.card_number, 'after', NEW.card_number) END,
      CASE WHEN OLD.rarity IS NOT NEW.rarity THEN json_object('label', 'Rarity', 'before', OLD.rarity, 'after', NEW.rarity) END,
      CASE WHEN OLD.grade_label IS NOT NEW.grade_label THEN json_object('label', 'Condition', 'before', OLD.grade_label, 'after', NEW.grade_label) END,
      CASE WHEN OLD.source_finish IS NOT NEW.source_finish THEN json_object('label', 'Finish', 'before', OLD.source_finish, 'after', NEW.source_finish) END,
      CASE WHEN OLD.language_label IS NOT NEW.language_label THEN json_object('label', 'Language', 'before', OLD.language_label, 'after', NEW.language_label) END,
      CASE WHEN OLD.series IS NOT NEW.series THEN json_object('label', 'Series', 'before', OLD.series, 'after', NEW.series) END,
      CASE WHEN OLD.pokemon_types IS NOT NEW.pokemon_types THEN json_object('label', 'Pokémon types', 'before', OLD.pokemon_types, 'after', NEW.pokemon_types) END
    ),
    json_array(
      CASE WHEN OLD.trainer_type IS NOT NEW.trainer_type THEN json_object('label', 'Trainer type', 'before', OLD.trainer_type, 'after', NEW.trainer_type) END,
      CASE WHEN OLD.energy_kind IS NOT NEW.energy_kind THEN json_object('label', 'Energy kind', 'before', OLD.energy_kind, 'after', NEW.energy_kind) END,
      CASE WHEN OLD.energy_type IS NOT NEW.energy_type THEN json_object('label', 'Energy type', 'before', OLD.energy_type, 'after', NEW.energy_type) END,
      CASE WHEN OLD.source_language IS NOT NEW.source_language THEN json_object('label', 'Source language', 'before', OLD.source_language, 'after', NEW.source_language) END,
      CASE WHEN OLD.artist IS NOT NEW.artist THEN json_object('label', 'Artist', 'before', OLD.artist, 'after', NEW.artist) END,
      CASE WHEN OLD.purchase_source IS NOT NEW.purchase_source THEN json_object('label', 'Acquisition', 'before', OLD.purchase_source, 'after', NEW.purchase_source) END,
      CASE WHEN OLD.seller IS NOT NEW.seller THEN json_object('label', 'Seller', 'before', OLD.seller, 'after', NEW.seller) END,
      CASE WHEN OLD.received_date IS NOT NEW.received_date THEN json_object('label', 'Date received', 'before', OLD.received_date, 'after', NEW.received_date) END
    ),
    json_array(
      CASE WHEN OLD.bought_from IS NOT NEW.bought_from THEN json_object('label', 'Bought from', 'before', OLD.bought_from, 'after', NEW.bought_from) END,
      CASE WHEN OLD.storage_position IS NOT NEW.storage_position THEN json_object('label', 'Position', 'before', OLD.storage_position, 'after', NEW.storage_position) END,
      CASE WHEN OLD.buy_price IS NOT NEW.buy_price OR (OLD.buy_currency IS NOT NEW.buy_currency AND (OLD.buy_price IS NOT NULL OR NEW.buy_price IS NOT NULL)) THEN json_object('label', 'Buy price', 'before', CASE WHEN OLD.buy_price IS NULL THEN NULL ELSE CAST(OLD.buy_price AS TEXT) || ' ' || OLD.buy_currency END, 'after', CASE WHEN NEW.buy_price IS NULL THEN NULL ELSE CAST(NEW.buy_price AS TEXT) || ' ' || NEW.buy_currency END) END,
      CASE WHEN OLD.buy_currency IS NOT NEW.buy_currency AND OLD.buy_price IS NULL AND NEW.buy_price IS NULL THEN json_object('label', 'Currency', 'before', OLD.buy_currency, 'after', NEW.buy_currency) END,
      CASE WHEN OLD.storage_location_id IS NOT NEW.storage_location_id THEN json_object('label', 'Storage location', 'before', (SELECT name FROM storage_locations WHERE id = OLD.storage_location_id AND user_id = OLD.user_id), 'after', (SELECT name FROM storage_locations WHERE id = NEW.storage_location_id AND user_id = NEW.user_id)) END,
      CASE WHEN OLD.notes IS NOT NEW.notes THEN json_object('label', 'Notes', 'before', NULL, 'after', NULL) END
    )
  )) AS batch CROSS JOIN json_each(batch.value) AS item WHERE item.type = 'object';
  UPDATE cards SET history_version = history_version + 1 WHERE id = NEW.id AND user_id = NEW.user_id;
END;

CREATE TRIGGER card_history_location_renamed AFTER UPDATE OF name ON storage_locations
WHEN OLD.name IS NOT NEW.name
BEGIN
  INSERT INTO card_history(card_id, user_id, occurred_at, kind, changes)
  SELECT id, user_id, unixepoch(), 'updated', json_array(json_object('label', 'Storage location', 'before', OLD.name, 'after', NEW.name))
  FROM cards WHERE user_id = OLD.user_id AND storage_location_id = OLD.id;
  UPDATE cards SET history_version = history_version + 1 WHERE user_id = OLD.user_id AND storage_location_id = OLD.id;
END;

-- Changes to showcase membership can race with the private card editor.
CREATE TRIGGER card_history_collection_added AFTER INSERT ON collection_cards
BEGIN
  UPDATE cards SET history_version = history_version + 1 WHERE id = NEW.card_id;
END;
CREATE TRIGGER card_history_collection_removed AFTER DELETE ON collection_cards
BEGIN
  UPDATE cards SET history_version = history_version + 1 WHERE id = OLD.card_id;
END;
