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
  let busy = 0;
  return {
    close: () => db.close(),
    promote: id => db.prepare("UPDATE users SET role='admin' WHERE id=?").run(id).changes,
    current(req) {
      return db.prepare('SELECT id,email,role FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?')
        .get(digest(tokenOf(req)), Date.now()) || null;
    },
    async handle(action, req, res, input, reply, secure) {
      const cookie = 'ww_session=';
      const flags = '; Path=/; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
      if (action === 'logout') {
        db.prepare('DELETE FROM sessions WHERE token=?').run(digest(tokenOf(req)));
        return reply(res, 200, {}, {'Set-Cookie': cookie + flags + '; Max-Age=0'});
      }
      if (!['login','register'].includes(action)) return reply(res, 404, {error:'未知账户操作'});
      const email = String(input?.email || '').trim().toLowerCase();
      const password = input?.password;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          typeof password !== 'string' || password.length < 12 || password.length > 256)
        return reply(res, 422, {error:'请填写有效邮箱和 12 至 256 字符的密码'});
      if (busy >= 4) return reply(res, 429, {error:'请求繁忙，请稍后再试'});
      busy++;
      try {
        let user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
        const salt = (action === 'login' && user?.salt) || randomBytes(16).toString('hex');
        const hash = await derive(password, salt, 64);
        if (action === 'register') {
          const id = randomUUID();
          const result = db.prepare('INSERT INTO users(id,email,salt,hash) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING').run(id,email,salt,hash);
          if (!result.changes) return reply(res, 409, {error:'邮箱已注册，请登录'});
          user = {id,email,role:'reader'};
        } else if (!user || !timingSafeEqual(user.hash, hash)) {
          return reply(res, 401, {error:'邮箱或密码错误'});
        }
        const token = randomBytes(32).toString('hex');
        db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').run(Date.now(),digest(tokenOf(req)));
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id,Date.now()+lifetime*1000);
        return reply(res, 200, {user:{id:user.id,email,role:user.role}}, {'Set-Cookie':cookie+token+flags+'; Max-Age='+lifetime});
      } finally { busy--; }
    }
  };
}
