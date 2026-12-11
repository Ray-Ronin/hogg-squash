-- 2.28.2 (the owner's call): an optional name the player may give in the feedback box ('' when left blank).
ALTER TABLE feedback ADD COLUMN name TEXT NOT NULL DEFAULT '';
