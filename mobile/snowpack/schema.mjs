export const groupTables = [
  `CREATE TABLE IF NOT EXISTS packs (
 id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
 name TEXT NOT NULL, public INTEGER NOT NULL DEFAULT 0, invite TEXT UNIQUE, deadline INTEGER,
 UNIQUE(owner,name))`,
  `CREATE TABLE IF NOT EXISTS members (
 id INTEGER PRIMARY KEY AUTOINCREMENT, pack INTEGER NOT NULL REFERENCES packs(id) ON DELETE CASCADE,
 rider INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE, pending INTEGER,
 UNIQUE(pack,rider))`,
  "CREATE INDEX IF NOT EXISTS member_owner ON members(rider)",
  `CREATE TABLE IF NOT EXISTS trips (
 id INTEGER PRIMARY KEY AUTOINCREMENT, pack INTEGER NOT NULL, host INTEGER NOT NULL,
 area TEXT NOT NULL, meeting TEXT NOT NULL, starts INTEGER NOT NULL, capacity INTEGER NOT NULL,
 FOREIGN KEY(pack,host) REFERENCES members(pack,rider) ON DELETE CASCADE, UNIQUE(pack,id))`,
  `CREATE TABLE IF NOT EXISTS riders_joined (
 pack INTEGER NOT NULL, trip INTEGER NOT NULL, rider INTEGER NOT NULL,
 FOREIGN KEY(pack,trip) REFERENCES trips(pack,id) ON DELETE CASCADE,
 FOREIGN KEY(pack,rider) REFERENCES members(pack,rider) ON DELETE CASCADE,
 PRIMARY KEY(trip,rider))`,
  `CREATE TRIGGER IF NOT EXISTS pack_founder AFTER INSERT ON packs BEGIN
 INSERT INTO members(pack,rider) VALUES(new.id,new.owner); END`,
];
export const entryTable =
  "CREATE TABLE IF NOT EXISTS open_entry(pack INTEGER PRIMARY KEY REFERENCES packs(id) ON DELETE CASCADE)";
export const groupCleanup = [
  "UPDATE packs SET invite=NULL,deadline=NULL WHERE deadline<=?",
  "DELETE FROM members WHERE pending<=?",
  "DELETE FROM trips WHERE starts<=?-86400000",
];

// Keep only the latest point. Consent references a particular friendship or
// pair of memberships, never a dynamic group or a nickname.
export const locationTables = [
  `CREATE TABLE IF NOT EXISTS fixes(
 rider INTEGER PRIMARY KEY REFERENCES riders(id) ON DELETE CASCADE,
 session TEXT NOT NULL REFERENCES sessions(digest) ON DELETE CASCADE,
 ticket TEXT NOT NULL, area TEXT NOT NULL, until_ms INTEGER NOT NULL, once_only INTEGER NOT NULL,
 lat REAL NOT NULL, lon REAL NOT NULL, accuracy INTEGER NOT NULL, measured INTEGER NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS viewers(
 rider INTEGER NOT NULL REFERENCES fixes(rider) ON DELETE CASCADE,
 peer INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
 friendship INTEGER REFERENCES links(id) ON DELETE CASCADE,
 mine INTEGER REFERENCES members(id) ON DELETE CASCADE,
 theirs INTEGER REFERENCES members(id) ON DELETE CASCADE,
 PRIMARY KEY(rider,peer))`,
  "CREATE INDEX IF NOT EXISTS viewer_peer ON viewers(peer)",
  `CREATE TRIGGER IF NOT EXISTS revoke_blocked AFTER UPDATE OF state ON links WHEN new.state='blocked'
 BEGIN DELETE FROM viewers WHERE (rider=new.sender AND peer=new.recipient) OR (rider=new.recipient AND peer=new.sender); END`,
  `CREATE TRIGGER IF NOT EXISTS revoke_removed BEFORE DELETE ON links
 BEGIN DELETE FROM viewers WHERE (rider=old.sender AND peer=old.recipient) OR (rider=old.recipient AND peer=old.sender); END`,
];
export const locationCleanup = [
  "DELETE FROM fixes WHERE until_ms<=?1 OR (once_only=0 AND updated<=?1-120000)",
];
export const advisoryTable =
  "CREATE TABLE IF NOT EXISTS advisory_cache(id TEXT PRIMARY KEY, checked INTEGER NOT NULL, etag TEXT, body TEXT NOT NULL)";
