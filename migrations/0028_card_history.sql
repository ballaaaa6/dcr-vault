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
  SELECT NEW.id, NEW.user_id, unixepoch(), 'updated', json_group_array(json_object('label', label, 'before', before, 'after', after))
  FROM (
    SELECT 'Card name' AS label, OLD.name AS before, NEW.name AS after WHERE OLD.name IS NOT NEW.name
    UNION ALL SELECT 'Cert number' AS label, OLD.cert_number AS before, NEW.cert_number AS after WHERE OLD.cert_number IS NOT NEW.cert_number
    UNION ALL SELECT 'Brand / Title' AS label, OLD.game AS before, NEW.game AS after WHERE OLD.game IS NOT NEW.game
    UNION ALL SELECT 'Year' AS label, OLD.year AS before, NEW.year AS after WHERE OLD.year IS NOT NEW.year
    UNION ALL SELECT 'Card type' AS label, OLD.card_type_label AS before, NEW.card_type_label AS after WHERE OLD.card_type_label IS NOT NEW.card_type_label
    UNION ALL SELECT 'Set name' AS label, OLD.set_name AS before, NEW.set_name AS after WHERE OLD.set_name IS NOT NEW.set_name
    UNION ALL SELECT 'Category' AS label, OLD.category AS before, NEW.category AS after WHERE OLD.category IS NOT NEW.category
    UNION ALL SELECT 'Colors / elements' AS label, OLD.color_elements AS before, NEW.color_elements AS after WHERE OLD.color_elements IS NOT NEW.color_elements
    UNION ALL SELECT 'Subtype' AS label, OLD.subtype_detail AS before, NEW.subtype_detail AS after WHERE OLD.subtype_detail IS NOT NEW.subtype_detail
    UNION ALL SELECT 'Card number' AS label, OLD.card_number AS before, NEW.card_number AS after WHERE OLD.card_number IS NOT NEW.card_number
    UNION ALL SELECT 'Rarity' AS label, OLD.rarity AS before, NEW.rarity AS after WHERE OLD.rarity IS NOT NEW.rarity
    UNION ALL SELECT 'Condition' AS label, OLD.grade_label AS before, NEW.grade_label AS after WHERE OLD.grade_label IS NOT NEW.grade_label
    UNION ALL SELECT 'Finish' AS label, OLD.source_finish AS before, NEW.source_finish AS after WHERE OLD.source_finish IS NOT NEW.source_finish
    UNION ALL SELECT 'Language' AS label, OLD.language_label AS before, NEW.language_label AS after WHERE OLD.language_label IS NOT NEW.language_label
    UNION ALL SELECT 'Series' AS label, OLD.series AS before, NEW.series AS after WHERE OLD.series IS NOT NEW.series
    UNION ALL SELECT 'Pokémon types' AS label, OLD.pokemon_types AS before, NEW.pokemon_types AS after WHERE OLD.pokemon_types IS NOT NEW.pokemon_types
    UNION ALL SELECT 'Trainer type' AS label, OLD.trainer_type AS before, NEW.trainer_type AS after WHERE OLD.trainer_type IS NOT NEW.trainer_type
    UNION ALL SELECT 'Energy kind' AS label, OLD.energy_kind AS before, NEW.energy_kind AS after WHERE OLD.energy_kind IS NOT NEW.energy_kind
    UNION ALL SELECT 'Energy type' AS label, OLD.energy_type AS before, NEW.energy_type AS after WHERE OLD.energy_type IS NOT NEW.energy_type
    UNION ALL SELECT 'Source language' AS label, OLD.source_language AS before, NEW.source_language AS after WHERE OLD.source_language IS NOT NEW.source_language
    UNION ALL SELECT 'Artist' AS label, OLD.artist AS before, NEW.artist AS after WHERE OLD.artist IS NOT NEW.artist
    UNION ALL SELECT 'Buy price' AS label, CASE WHEN OLD.buy_price IS NULL THEN NULL ELSE CAST(OLD.buy_price AS TEXT) || ' ' || OLD.buy_currency END AS before, CASE WHEN NEW.buy_price IS NULL THEN NULL ELSE CAST(NEW.buy_price AS TEXT) || ' ' || NEW.buy_currency END AS after WHERE OLD.buy_price IS NOT NEW.buy_price OR (OLD.buy_currency IS NOT NEW.buy_currency AND (OLD.buy_price IS NOT NULL OR NEW.buy_price IS NOT NULL))
    UNION ALL SELECT 'Currency' AS label, OLD.buy_currency AS before, NEW.buy_currency AS after WHERE OLD.buy_currency IS NOT NEW.buy_currency AND OLD.buy_price IS NULL AND NEW.buy_price IS NULL
    UNION ALL SELECT 'Acquisition' AS label, OLD.purchase_source AS before, NEW.purchase_source AS after WHERE OLD.purchase_source IS NOT NEW.purchase_source
    UNION ALL SELECT 'Seller' AS label, OLD.seller AS before, NEW.seller AS after WHERE OLD.seller IS NOT NEW.seller
    UNION ALL SELECT 'Date received' AS label, OLD.received_date AS before, NEW.received_date AS after WHERE OLD.received_date IS NOT NEW.received_date
    UNION ALL SELECT 'Bought from' AS label, OLD.bought_from AS before, NEW.bought_from AS after WHERE OLD.bought_from IS NOT NEW.bought_from
    UNION ALL SELECT 'Position' AS label, OLD.storage_position AS before, NEW.storage_position AS after WHERE OLD.storage_position IS NOT NEW.storage_position
    UNION ALL SELECT 'Storage location', (SELECT name FROM storage_locations WHERE id = OLD.storage_location_id AND user_id = OLD.user_id), (SELECT name FROM storage_locations WHERE id = NEW.storage_location_id AND user_id = NEW.user_id) WHERE OLD.storage_location_id IS NOT NEW.storage_location_id
    UNION ALL SELECT 'Notes', NULL, NULL WHERE OLD.notes IS NOT NEW.notes
  );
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
