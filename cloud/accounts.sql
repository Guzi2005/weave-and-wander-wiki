CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'reader' CHECK (role IN ('reader', 'admin'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES users(id),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  hash TEXT UNIQUE NOT NULL,
  expires INTEGER NOT NULL,
  usedBy TEXT REFERENCES users(id),
  revoked INTEGER NOT NULL DEFAULT 0
);
CREATE TRIGGER IF NOT EXISTS invalidate_sessions_after_role_change
AFTER UPDATE OF role ON users WHEN OLD.role <> NEW.role
BEGIN
  DELETE FROM sessions WHERE uid = NEW.id;
END;
CREATE TABLE IF NOT EXISTS auth_attempts (
  key TEXT PRIMARY KEY,
  expires INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_attempts_expiry ON auth_attempts(expires);

CREATE TABLE IF NOT EXISTS account_profiles (uid TEXT PRIMARY KEY REFERENCES users(id), username TEXT NOT NULL, city TEXT NOT NULL, avatar TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS section_edits (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, changes TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS section_edit_history (id TEXT NOT NULL, revision INTEGER NOT NULL, changes TEXT NOT NULL, editor TEXT NOT NULL, savedAt INTEGER NOT NULL, PRIMARY KEY (id, revision));
CREATE TABLE IF NOT EXISTS ai_reviews (digest TEXT PRIMARY KEY, reviewer TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS content_origins (digest TEXT PRIMARY KEY, origin TEXT NOT NULL, reviewer TEXT NOT NULL, updatedAt INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS account_education (uid TEXT PRIMARY KEY REFERENCES users(id), degree TEXT, university TEXT);
CREATE TABLE IF NOT EXISTS account_preferences (uid TEXT PRIMARY KEY REFERENCES users(id), interests TEXT NOT NULL DEFAULT '[]', countries TEXT NOT NULL DEFAULT '[]', wardrobe TEXT NOT NULL DEFAULT '{}', extras TEXT NOT NULL DEFAULT '{}');

CREATE TABLE IF NOT EXISTS admin_grants(uid TEXT PRIMARY KEY REFERENCES users(id), grants TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_applications(id TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL REFERENCES users(id), reason TEXT NOT NULL, createdAt INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS media_annotations(path TEXT PRIMARY KEY, imageKind TEXT NOT NULL DEFAULT '', photoTone TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', festivalIds TEXT NOT NULL DEFAULT '[]', note TEXT NOT NULL DEFAULT '', updatedBy TEXT NOT NULL DEFAULT '', updatedAt INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS bead_libraries(owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, items TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS workshop_shelves (
 uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 revision TEXT NOT NULL, device TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workshop_parts (
 uid TEXT NOT NULL REFERENCES workshop_shelves(uid) ON DELETE CASCADE,
 part INTEGER NOT NULL, content TEXT NOT NULL, PRIMARY KEY(uid,part)
);

CREATE TABLE IF NOT EXISTS workshop_posts (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), draft TEXT NOT NULL,
 state TEXT NOT NULL, latest INTEGER NOT NULL, access TEXT NOT NULL, site INTEGER NOT NULL,
 UNIQUE(owner,draft)
);
CREATE TABLE IF NOT EXISTS workshop_versions (
 post TEXT NOT NULL REFERENCES workshop_posts(id), version INTEGER NOT NULL, author TEXT NOT NULL,
 title TEXT NOT NULL, kind TEXT NOT NULL, category TEXT NOT NULL, format TEXT NOT NULL,
 preview TEXT NOT NULL, notes TEXT NOT NULL, created INTEGER NOT NULL, access TEXT NOT NULL,
 PRIMARY KEY(post,version)
);
CREATE TABLE IF NOT EXISTS workshop_sources (
 post TEXT NOT NULL, version INTEGER NOT NULL, source TEXT NOT NULL, pinned INTEGER NOT NULL, relation TEXT NOT NULL,
 PRIMARY KEY(post,version,source,pinned,relation)
);
CREATE INDEX IF NOT EXISTS workshop_reverse ON workshop_sources(source);
CREATE TABLE IF NOT EXISTS workshop_content (
 post TEXT NOT NULL, version INTEGER NOT NULL, part INTEGER NOT NULL, body TEXT NOT NULL,
 PRIMARY KEY(post,version,part)
);
CREATE TABLE IF NOT EXISTS workshop_uses (
 uid TEXT NOT NULL, post TEXT NOT NULL, version INTEGER NOT NULL, relation TEXT NOT NULL,
 PRIMARY KEY(uid,post,version,relation)
);
CREATE TABLE IF NOT EXISTS workshop_stars (
 uid TEXT NOT NULL, post TEXT NOT NULL, PRIMARY KEY(uid,post)
);
CREATE TABLE IF NOT EXISTS workshop_flags (
 uid TEXT NOT NULL, post TEXT NOT NULL, version INTEGER NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL,
 PRIMARY KEY(uid,post,version)
);
CREATE TABLE IF NOT EXISTS workshop_tapes (
 post TEXT PRIMARY KEY REFERENCES workshop_posts(id), version INTEGER NOT NULL, tile TEXT NOT NULL,
 FOREIGN KEY(post,version) REFERENCES workshop_versions(post,version)
);
