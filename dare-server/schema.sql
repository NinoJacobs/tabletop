CREATE TABLE IF NOT EXISTS tabletop_dare_rooms (
 code text PRIMARY KEY,
 state jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 0,
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '6 hours')
);
ALTER TABLE tabletop_dare_rooms ADD COLUMN IF NOT EXISTS presence jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE tabletop_dare_rooms ADD COLUMN IF NOT EXISTS closed_at timestamptz;
REVOKE ALL ON tabletop_dare_rooms FROM PUBLIC;
