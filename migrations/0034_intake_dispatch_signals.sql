CREATE TABLE intake_dispatch_signals (
  job_id TEXT NOT NULL,
  lease_token TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('waiting', 'started', 'skipped')),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (job_id, lease_token),
  FOREIGN KEY (job_id) REFERENCES intake_jobs(id) ON DELETE CASCADE
);
