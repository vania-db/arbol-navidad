CREATE TABLE IF NOT EXISTS trees(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, code_hash TEXT NOT NULL, code_salt TEXT NOT NULL,
  config TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS letters(
  id TEXT PRIMARY KEY, tree_id TEXT NOT NULL REFERENCES trees(id), object_type TEXT NOT NULL, object_config TEXT NOT NULL,
  body_enc TEXT NOT NULL, iv TEXT NOT NULL, seal TEXT NOT NULL, from_name TEXT, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_letters_tree ON letters(tree_id, created_at);
CREATE TABLE IF NOT EXISTS rate_limits(k TEXT NOT NULL, bucket INTEGER NOT NULL, hits INTEGER NOT NULL, PRIMARY KEY(k, bucket));
