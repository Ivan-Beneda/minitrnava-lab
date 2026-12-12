-- Fixed slots keep every projection bounded by the lifetime of its parent day.
-- Only catalogue numbers, game minutes and random-token digests are recorded.
CREATE TABLE IF NOT EXISTS trnky_registrations (
  slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 8191),
  card INTEGER NOT NULL CHECK(card BETWEEN 0 AND 5),
  seal TEXT NOT NULL CHECK(length(seal)=64),
  guardian INTEGER NOT NULL CHECK(guardian BETWEEN 0 AND 2),
  meeting INTEGER NOT NULL CHECK(meeting BETWEEN 0 AND 2),
  pickup INTEGER NOT NULL CHECK(pickup BETWEEN 0 AND 3),
  method TEXT NOT NULL CHECK(method IN ('desk','qr')),
  proof TEXT NOT NULL CHECK(proof IN ('sample','checked')),
  registered_min INTEGER NOT NULL CHECK(registered_min BETWEEN 0 AND 390),
  joined_min INTEGER CHECK(joined_min BETWEEN registered_min AND 390),
  left_min INTEGER CHECK(left_min BETWEEN joined_min AND 390),
  PRIMARY KEY (slot,card)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS trnky_passes (
  slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 8191),
  card INTEGER NOT NULL CHECK(card BETWEEN 0 AND 5),
  seal TEXT NOT NULL CHECK(length(seal)=64),
  invitation TEXT UNIQUE CHECK(invitation IS NULL OR length(invitation)=64),
  valid_until INTEGER,
  player TEXT UNIQUE CHECK(player IS NULL OR length(player)=64),
  CHECK((invitation IS NULL)=(valid_until IS NULL)),
  CHECK(player IS NULL OR invitation IS NULL),
  PRIMARY KEY (slot,card)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS trnky_meals (
  slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 8191),
  ticket INTEGER NOT NULL CHECK(ticket BETWEEN 1 AND 90),
  seal TEXT NOT NULL CHECK(length(seal)=64),
  card INTEGER NOT NULL CHECK(card BETWEEN 0 AND 5),
  dish INTEGER NOT NULL CHECK(dish BETWEEN 0 AND 2),
  price INTEGER NOT NULL CHECK(price BETWEEN 1 AND 100),
  ordered_min INTEGER NOT NULL CHECK(ordered_min BETWEEN 0 AND 390),
  served_min INTEGER CHECK(served_min BETWEEN ordered_min AND 390),
  cancelled_min INTEGER CHECK(cancelled_min BETWEEN ordered_min AND 390),
  CHECK(served_min IS NULL OR cancelled_min IS NULL),
  PRIMARY KEY (slot,ticket)
);
