PRAGMA foreign_keys = ON;

CREATE TABLE intake_batches (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled', 'expired')),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  UNIQUE (id, user_id)
);
CREATE INDEX intake_batches_owner_idx ON intake_batches(user_id, status, updated_at DESC);
CREATE INDEX intake_batches_expiry_idx ON intake_batches(status, expires_at);

CREATE TABLE intake_items (
  id TEXT PRIMARY KEY NOT NULL,
  batch_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position >= 0),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  image_version INTEGER NOT NULL DEFAULT 0 CHECK (image_version >= 0),
  image_write_token TEXT,
  queue_token TEXT,
  save_lease_token TEXT,
  save_lease_expires_at INTEGER,
  draft_json TEXT NOT NULL DEFAULT '{}',
  field_versions_json TEXT NOT NULL DEFAULT '{}',
  reading_json TEXT NOT NULL DEFAULT '{}',
  reading_status TEXT NOT NULL DEFAULT 'idle' CHECK (reading_status IN ('idle', 'queued', 'reading', 'review', 'failed', 'cancelled')),
  save_status TEXT NOT NULL DEFAULT 'draft' CHECK (save_status IN ('draft', 'saving', 'images_pending', 'saved')),
  saved_card_id TEXT REFERENCES cards(id) ON DELETE SET NULL,
  error_code TEXT NOT NULL DEFAULT '',
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (batch_id, user_id) REFERENCES intake_batches(id, user_id) ON DELETE CASCADE,
  UNIQUE (id, user_id),
  UNIQUE (saved_card_id)
);
CREATE INDEX intake_items_batch_idx ON intake_items(batch_id, position);
CREATE INDEX intake_items_owner_idx ON intake_items(user_id, id);

CREATE TABLE intake_images (
  item_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('front', 'back', 'back-top-left', 'back-top-right', 'back-bottom-left', 'back-bottom-right')),
  object_key TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  byte_size INTEGER NOT NULL CHECK (byte_size BETWEEN 1 AND 10485760),
  sha256 TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (item_id, side),
  FOREIGN KEY (item_id, user_id) REFERENCES intake_items(id, user_id) ON DELETE CASCADE
);

CREATE TABLE intake_jobs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'waiting', 'done', 'failed', 'cancelled')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_attempt_at INTEGER NOT NULL,
  lease_token TEXT,
  lease_expires_at INTEGER,
  model TEXT NOT NULL,
  contract_version TEXT NOT NULL,
  error_code TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (id, user_id)
);
CREATE INDEX intake_jobs_queue_idx ON intake_jobs(status, next_attempt_at, created_at);
CREATE INDEX intake_jobs_owner_idx ON intake_jobs(user_id, status, created_at);

CREATE TABLE intake_rate_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  next_allowed_at INTEGER NOT NULL DEFAULT 0,
  dispatch_seq INTEGER NOT NULL DEFAULT 0,
  interactive_token TEXT,
  interactive_expires_at INTEGER
);
INSERT INTO intake_rate_state (id) VALUES (1);
CREATE TABLE intake_fairness (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  served_seq INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE intake_daily_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  cards INTEGER NOT NULL DEFAULT 0 CHECK (cards >= 0),
  PRIMARY KEY (user_id, day)
);

CREATE TABLE intake_job_items (
  job_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  image_version INTEGER NOT NULL,
  field_versions_json TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (job_id, item_id),
  FOREIGN KEY (job_id, user_id) REFERENCES intake_jobs(id, user_id) ON DELETE CASCADE,
  FOREIGN KEY (item_id, user_id) REFERENCES intake_items(id, user_id) ON DELETE CASCADE
);
CREATE INDEX intake_job_items_item_idx ON intake_job_items(item_id);

CREATE TABLE intake_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  job_id TEXT NOT NULL REFERENCES intake_jobs(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent')),
  next_attempt_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  sent_at INTEGER
);
CREATE INDEX intake_outbox_pending_idx ON intake_outbox(status, next_attempt_at);

-- Independent of draft rows so cleanup remains possible after account or batch deletion.
CREATE TABLE intake_object_cleanup (
  object_key TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  not_before INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX intake_object_cleanup_due_idx ON intake_object_cleanup(not_before);
CREATE INDEX intake_object_cleanup_owner_idx ON intake_object_cleanup(user_id);

-- One-use grants for private draft objects, independent of a saved Vault card.
CREATE TABLE intake_object_capabilities (
  token_hash TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  side TEXT NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('put', 'get', 'delete')),
  content_type TEXT NOT NULL,
  object_key TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE INDEX intake_object_capabilities_expiry_idx ON intake_object_capabilities(expires_at);

-- Independent of cards/users so failed transfers can still be removed after deletion.
CREATE TABLE intake_media_cleanup (
  object_key TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  side TEXT NOT NULL,
  content_type TEXT NOT NULL,
  not_before INTEGER NOT NULL,
  retain_until INTEGER NOT NULL
);
CREATE INDEX intake_media_cleanup_due_idx ON intake_media_cleanup(not_before);
CREATE TABLE intake_media_cleanup_capabilities (
  token_hash TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  side TEXT NOT NULL,
  content_type TEXT NOT NULL,
  object_key TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
