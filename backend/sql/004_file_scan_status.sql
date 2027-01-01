-- 004: evidence file scan status.
ALTER TABLE post_files ADD COLUMN IF NOT EXISTS scan_status TEXT NOT NULL DEFAULT 'pending';
