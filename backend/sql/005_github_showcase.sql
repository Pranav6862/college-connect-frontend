-- 005: owner-chosen GitHub showcase repositories on the profile.
-- Repo NAMES only (max 3, enforced by the API schema); NULL means
-- the first-3-most-recent default. Fetched GitHub data itself is
-- never stored in College Connect tables.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS github_showcase_repos JSONB;
