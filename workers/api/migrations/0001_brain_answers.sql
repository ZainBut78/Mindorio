-- Anonymous brain-test answers. NO personal data: no IP, no user agent, no email, no account id.
-- session_id is a random value generated in the browser per test run and is not linked to a person.
CREATE TABLE IF NOT EXISTS brain_answers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT    NOT NULL,
  item_id    TEXT    NOT NULL,
  answer     TEXT    NOT NULL,
  correct    INTEGER NOT NULL CHECK (correct IN (0, 1)),
  ms         INTEGER NOT NULL CHECK (ms >= 0),
  locale     TEXT    NOT NULL CHECK (locale IN ('en', 'tr', 'it', 'pl', 'pt-br')),
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_brain_answers_item ON brain_answers (item_id);
CREATE INDEX IF NOT EXISTS idx_brain_answers_session ON brain_answers (session_id);
