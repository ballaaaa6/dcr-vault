CREATE TABLE intake_key_cooldowns (
  key_id TEXT PRIMARY KEY NOT NULL,
  retry_after INTEGER NOT NULL
);
