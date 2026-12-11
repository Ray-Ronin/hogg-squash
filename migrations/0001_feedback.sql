-- S28: messages sent from the game's SEND FEEDBACK box (src/worker.js). Only the time, the category, the game's
-- version and the message are kept: no names, addresses or anything else about the sender.
CREATE TABLE feedback (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  created  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  category TEXT NOT NULL,
  version  TEXT NOT NULL,
  message  TEXT NOT NULL
);
CREATE INDEX feedback_created ON feedback (created);
