-- 002: content moderation — reports + post visibility override.
CREATE TABLE IF NOT EXISTS reports (
    id                  SERIAL PRIMARY KEY,
    reporter_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entity_type         TEXT NOT NULL,
    entity_id           INTEGER NOT NULL,
    reason              TEXT NOT NULL,
    status              TEXT NOT NULL DEFAULT 'Open',
    moderation_hidden   BOOLEAN NOT NULL DEFAULT FALSE,
    moderation_reason   TEXT NOT NULL DEFAULT '',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE posts ADD COLUMN IF NOT EXISTS hidden BOOLEAN NOT NULL DEFAULT FALSE;
