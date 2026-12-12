CREATE TABLE IF NOT EXISTS trnky_days (
  slot INTEGER PRIMARY KEY CHECK(slot >= 0 AND slot < 8192),
  seal TEXT NOT NULL UNIQUE CHECK(length(seal) = 64),
  revision INTEGER NOT NULL CHECK(revision > 0),
  snapshot TEXT NOT NULL CHECK(length(snapshot) BETWEEN 1 AND 110000),
  expires INTEGER NOT NULL
);
