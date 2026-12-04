import {patchProfileSQL,patchProfileArgs,educationSchema,educationWrite,registrationError,validateProfile,withProfile,profileRead,profileWrite} from '../cloud/accounts.mjs';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const lifetime = 8 * 60 * 60;
const digest = token => createHash('sha256').update(token).digest('hex');
const tokenOf = req => /(?:^|;\s*)ww_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1] || '';

export function accounts(file) {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL,
    hash BLOB NOT NULL, role TEXT NOT NULL DEFAULT 'reader'
  );
  CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, uid TEXT NOT NULL, expires INTEGER NOT NULL);`);
  db.exec(`CREATE TABLE IF NOT EXISTS invites (
    id TEXT PRIMARY KEY, hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL,
    usedBy TEXT, revoked INTEGER NOT NULL DEFAULT 0
  )`);
  db.exec("CREATE TABLE IF NOT EXISTS ai_reviews (digest TEXT PRIMARY KEY, reviewer TEXT NOT NULL);");
  db.exec("CREATE TABLE IF NOT EXISTS account_profiles (uid TEXT PRIMARY KEY REFERENCES users(id), username TEXT NOT NULL, city TEXT NOT NULL, avatar TEXT NOT NULL);");
  db.exec(educationSchema);
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  let busy = 0;
  return {
    acceptedReviews: () => db.prepare('SELECT digest FROM ai_reviews').all().map(row=>row.digest),
    hasReview: digest => !!db.prepare("SELECT 1 FROM ai_reviews WHERE digest=?").get(digest),
    acceptReview: (digest,reviewer) => db.prepare("INSERT OR IGNORE INTO ai_reviews VALUES(?,?)").run(digest,reviewer),
    close: () => db.close(),
    promote: id => db.prepare("UPDATE users SET role='admin' WHERE id=?").run(id).changes,
    issueInvite() {
      const code = randomBytes(18).toString('base64url');
      db.prepare('INSERT INTO invites(id,hash,expires) VALUES(?,?,?)')
        .run(randomUUID(), digest(code), Date.now()+7*86400000);
      return {code};
    },
    overview(self) {
      return {self,users:db.prepare('SELECT id,email,role FROM users ORDER BY email').all(),
        invites:db.prepare('SELECT id,expires,usedBy,revoked FROM invites ORDER BY rowid DESC').all()};
    },
    revoke(id) {
      return db.prepare('UPDATE invites SET revoked=1 WHERE id=? AND usedBy IS NULL AND revoked=0 AND expires>?').run(id,Date.now()).changes;
    },
    changeRole(id,role) {
      return transaction(() => {
        const changed = db.prepare('UPDATE users SET role=? WHERE id=? AND role<>?').run(role,id,role).changes;
        if (changed) db.prepare('DELETE FROM sessions WHERE uid=?').run(id);
        return changed;
      });
    },
    current(req) {
      return db.prepare('SELECT id,email,role FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?')
        .get(digest(tokenOf(req)), Date.now()) || null;
    },
    currentProfile(req) {
      const user=this.current(req);
      return user && withProfile(user,db.prepare(profileRead).get(user.id));
    },
    async handle(action, req, res, input, reply, secure) {
      const cookie = 'ww_session=';
      const flags = '; Path=/; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
      if (action === 'profile') {
        const user=this.current(req);
        if(!user)return reply(res,401,{error:'请先登录'});
        const invalid=validateProfile(input);
        if(invalid)return reply(res,422,{error:invalid});
        transaction(() => {
          db.prepare(patchProfileSQL()).run(...patchProfileArgs(user.id,input));
          db.prepare(educationWrite()).run(user.id,input.degree?.trim() ?? null,input.university?.trim() ?? null);
        });
        return reply(res,200,{user:this.currentProfile(req)});
      }
      if (action === 'logout') {
        db.prepare('DELETE FROM sessions WHERE token=?').run(digest(tokenOf(req)));
        return reply(res, 200, {}, {'Set-Cookie': cookie + flags + '; Max-Age=0'});
      }
      if (!['login','register'].includes(action)) return reply(res, 404, {error:'未知账户操作'});
      const email = String(input?.email || '').trim().toLowerCase();
      const password = input?.password;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          typeof password !== 'string' || password.length === 0)
        return reply(res, 422, {error:'请填写有效邮箱和密码'});
      if (action==='register') {
        const invalid=registrationError(input);
        if(invalid)return reply(res,422,{error:invalid});
      }
      if (busy >= 4) return reply(res, 429, {error:'请求繁忙，请稍后再试'});
      busy++;
      try {
        let user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
        const salt = (action === 'login' && user?.salt) || randomBytes(16).toString('hex');
        const hash = await derive(password, salt, 64);
        if (action === 'register') {
          const id = randomUUID();
          const outcome = transaction(() => {
            const invite = db.prepare('SELECT id FROM invites WHERE hash=? AND revoked=0 AND usedBy IS NULL AND expires>?')
              .get(digest(String(input.invite || '').trim()),Date.now());
            if (!invite) return 403;
            const inserted = db.prepare('INSERT INTO users(id,email,salt,hash) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING')
              .run(id,email,salt,hash);
            if (!inserted.changes) return 409;
            db.prepare(profileWrite()).run(id,input.username.trim(),'','');
            db.prepare(educationWrite()).run(id,input.degree?.trim() ?? null,input.university?.trim() ?? null);
            db.prepare('UPDATE invites SET usedBy=? WHERE id=?').run(id,invite.id);
            return 201;
          });
          if (outcome === 403) return reply(res,403,{error:'请填写有效且未使用的邀请码'});
          if (outcome === 409) return reply(res,409,{error:'邮箱已注册，请登录'});
          user = {id,email,role:'reader'};
        } else if (!user || !timingSafeEqual(user.hash, hash)) {
          return reply(res, 401, {error:'邮箱或密码错误'});
        }
        const token = randomBytes(32).toString('hex');
        db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').run(Date.now(),digest(tokenOf(req)));
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id,Date.now()+lifetime*1000);
        return reply(res, 200, {user:withProfile({id:user.id,email,role:user.role},db.prepare(profileRead).get(user.id))}, {'Set-Cookie':cookie+token+flags+'; Max-Age='+lifetime});
      } finally { busy--; }
    }
  };
}
