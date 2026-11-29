CREATE TABLE certificate_reports (
  id TEXT PRIMARY KEY NOT NULL,
  notification_id TEXT NOT NULL UNIQUE REFERENCES notifications(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  card_id TEXT NOT NULL,
  cert_number TEXT NOT NULL,
  card_name TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX certificate_reports_reporter_time_idx ON certificate_reports(reporter_id, created_at DESC);
CREATE INDEX certificate_reports_owner_idx ON certificate_reports(owner_id, notification_id);
