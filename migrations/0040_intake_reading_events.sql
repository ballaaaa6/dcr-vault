CREATE TABLE intake_reading_events (
  id TEXT PRIMARY KEY NOT NULL,
  request_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  event_json TEXT NOT NULL
);
CREATE INDEX intake_reading_events_request_idx ON intake_reading_events(user_id, request_id, created_at);
CREATE INDEX intake_reading_events_expiry_idx ON intake_reading_events(expires_at);
