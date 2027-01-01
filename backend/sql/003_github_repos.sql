-- 003: GitHub repository metadata cache (post link previews).
-- 24h reuse per repository; only public repos; no token stored.
CREATE TABLE IF NOT EXISTS github_repos (
    owner       TEXT NOT NULL,
    repo        TEXT NOT NULL,
    full_name   TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    language    TEXT NOT NULL DEFAULT '',
    topics      JSONB NOT NULL DEFAULT '[]',
    stars       INTEGER NOT NULL DEFAULT 0,
    forks       INTEGER NOT NULL DEFAULT 0,
    html_url    TEXT NOT NULL DEFAULT '',
    readme      TEXT NOT NULL DEFAULT '',
    state       TEXT NOT NULL DEFAULT 'ok'
                CHECK (state IN ('ok','not_found','rate_limited','unreachable','error')),
    fetched_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (owner, repo)
);

CREATE INDEX IF NOT EXISTS github_repos_fetched_idx ON github_repos(fetched_at);
