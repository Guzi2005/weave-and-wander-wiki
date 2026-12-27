import {galleryRequest,gallerySchema} from '../cloud/gallery.mjs';
import {shelfSchema,shelfRequest} from '../cloud/shelf.mjs';
import {patterns} from '../cloud/continuous-patterns.mjs';
import {sessionLifetime,sessionRenewal,sessionStatusQuery,renewSessionSQL} from '../cloud/accounts.mjs';
import {sectionWriteSQL,sectionHistorySchema,sectionHistoryInsertSQL,validPasswordChange,preferencesSchema,preferencesWrite,preferencesRead,normalizePreferences,mediaAnnotationsSchema,mediaAnnotationUpsertSQL,parseMediaAnnotationInput,mediaAnnotationsMap} from '../cloud/accounts.mjs';
import {beadLibrarySchema,beadLibrary,allowed,rosterSQL,applicantsSQL,publicAccess,accessSchema,accessSelect,sessionQuery,grantError,applicationReason,patchProfileSQL,patchProfileArgs,educationSchema,educationWrite,registrationError,validateProfile,withProfile,profileRead,profileWrite} from '../cloud/accounts.mjs';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);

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
  db.exec("CREATE TABLE IF NOT EXISTS content_origins (digest TEXT PRIMARY KEY, origin TEXT NOT NULL, reviewer TEXT NOT NULL, updatedAt INTEGER NOT NULL DEFAULT 0);");
  db.exec("CREATE TABLE IF NOT EXISTS account_profiles (uid TEXT PRIMARY KEY REFERENCES users(id), username TEXT NOT NULL, city TEXT NOT NULL, avatar TEXT NOT NULL);");
  db.exec("CREATE TABLE IF NOT EXISTS section_edits (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, changes TEXT NOT NULL);");
  db.exec(sectionHistorySchema);
  db.exec(educationSchema);
  db.exec(preferencesSchema);
  try { db.exec("ALTER TABLE account_preferences ADD COLUMN extras TEXT NOT NULL DEFAULT '{}'"); } catch {}
  db.exec(accessSchema);
  db.exec(beadLibrarySchema);
  db.exec(mediaAnnotationsSchema);
  db.exec(shelfSchema);
  db.exec(gallerySchema);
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
    patterns(req,input,page){
      return patterns((sql,args,mode='get')=>db.prepare(sql)[mode](...args),this.current(req),req.method,input,page);
    },
    beadLibrary:(req,input)=>beadLibrary((sql,args)=>db.prepare(sql).get(...args),digest(tokenOf(req)),req.method,input),
    sectionEdits: id => id ? db.prepare('SELECT * FROM section_edits WHERE id=?').all(id) : db.prepare("SELECT * FROM section_edits WHERE id NOT LIKE 'site-collage:%'").all(),
    mediaAnnotations: () => mediaAnnotationsMap(db.prepare('SELECT path,imageKind,photoTone,title,festivalIds,note,updatedAt FROM media_annotations').all()),
    saveMediaAnnotations: (items, editor = '') => transaction(() => {
      const list = Array.isArray(items) ? items : [items];
      if (!list.length || list.length > 500) return {status: 422, error: '图像标注数据无效'};
      const parsed = [];
      for (const row of list) {
        const clean = parseMediaAnnotationInput(row);
        if (!clean) return {status: 422, error: '存在无效的图像标注项'};
        parsed.push(clean);
      }
      const now = Date.now();
      const stmt = db.prepare(mediaAnnotationUpsertSQL);
      for (const item of parsed) {
        stmt.run(item.path, item.imageKind, item.photoTone, item.title, JSON.stringify(item.festivalIds), item.note, editor, now);
      }
      return {status: 200, saved: parsed.length, annotations: mediaAnnotationsMap(db.prepare('SELECT path,imageKind,photoTone,title,festivalIds,note,updatedAt FROM media_annotations').all())};
    }),
    saveSection: (id, revision, changes, editor = '') => transaction(() => {
      const changed = db.prepare(sectionWriteSQL).run(id, changes, revision, id, revision).changes;
      if (changed) db.prepare(sectionHistoryInsertSQL).run(id, revision + 1, changes, editor, Date.now());
      return changed;
    }),
    sectionHistory: id => db.prepare('SELECT revision,changes,editor,savedAt FROM section_edit_history WHERE id=? ORDER BY revision DESC LIMIT 20').all(id),
    rollbackSection: (id, revision, targetRevision, editor = '') => transaction(() => {
      const snap = db.prepare('SELECT changes FROM section_edit_history WHERE id=? AND revision=?').get(id, targetRevision);
      if (!snap) return {status: 404, error: '未找到目标修订版本'};
      const changed = db.prepare(sectionWriteSQL).run(id, snap.changes, revision, id, revision).changes;
      if (!changed) return {status: 409, error: '该小节已被修改，请刷新核对'};
      db.prepare(sectionHistoryInsertSQL).run(id, revision + 1, snap.changes, editor, Date.now());
      return {status: 200, revision: revision + 1, changes: snap.changes};
    }),
    acceptedReviews: () => db.prepare('SELECT digest FROM ai_reviews').all().map(row=>row.digest),
    hasReview: digest => !!db.prepare("SELECT 1 FROM ai_reviews WHERE digest=?").get(digest),
    acceptReview: (digest,reviewer) => db.prepare("INSERT OR IGNORE INTO ai_reviews VALUES(?,?)").run(digest,reviewer),
    revokeReview: digest => db.prepare("DELETE FROM ai_reviews WHERE digest=?").run(digest),
    contentOrigins: () => Object.fromEntries(db.prepare('SELECT digest, origin FROM content_origins').all().map(row=>[row.digest,row.origin])),
    contentOrigin: digest => db.prepare("SELECT origin FROM content_origins WHERE digest=?").get(digest)?.origin || '',
    setContentOrigin: (digest,origin,reviewer) => origin
      ? db.prepare("INSERT INTO content_origins(digest,origin,reviewer,updatedAt) VALUES(?,?,?,?) ON CONFLICT(digest) DO UPDATE SET origin=excluded.origin, reviewer=excluded.reviewer, updatedAt=excluded.updatedAt").run(digest,origin,reviewer,Date.now())
      : db.prepare("DELETE FROM content_origins WHERE digest=?").run(digest),
    close: () => db.close(),
    promote: id => transaction(()=>{
      db.prepare('DELETE FROM admin_grants WHERE uid=?').run(id);
      return db.prepare("UPDATE users SET role='admin' WHERE id=?").run(id).changes;
    }),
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
    accessOverview(){
      return {users:db.prepare(rosterSQL).all().map(publicAccess),applications:db.prepare(applicantsSQL).all()};
    },
    apply(user,input){
      const reason=applicationReason(input);
      if(reason===null)return [422,{error:'申请理由最多 500 字'}];
      if(user.role==='admin')return [409,{error:'已是管理员'}];
      db.prepare('INSERT INTO admin_applications VALUES(?,?,?,?) ON CONFLICT(uid) DO NOTHING').run(randomUUID(),user.id,reason,Date.now());
      return [200,{ok:true}];
    },
    changeAccess(req,input){
      return transaction(()=>{
        const actor=this.current(req);
        if(!allowed(actor,'users'))return [403,{error:'缺少人员管理权限'}];
        const invalid=grantError(input,actor);
        if(invalid)return [422,{error:invalid}];
        const {userId,permissions,applicationId}=input;
        if(!db.prepare('SELECT 1 FROM users WHERE id=?').get(userId) ||
           (applicationId && !db.prepare('SELECT 1 FROM admin_applications WHERE id=? AND uid=?').get(applicationId,userId)))
          return [409,{error:'用户或申请已变更'}];
        db.prepare('INSERT INTO admin_grants VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET grants=excluded.grants').run(userId,JSON.stringify(permissions));
        db.prepare('UPDATE users SET role=? WHERE id=?').run(permissions.length?'admin':'reader',userId);
        db.prepare('DELETE FROM sessions WHERE uid=?').run(userId);
        db.prepare('DELETE FROM admin_applications WHERE uid=?').run(userId);
        return [200,{ok:true}];
      });
    },
    gallery(req,input,params){
      const user=this.current(req);
      return galleryRequest(user,allowed(user,'reviews'),req.method,params,input,
        (sql,args)=>db.prepare(sql).all(...args),
        statements=>transaction(()=>statements.map(([sql,args])=>db.prepare(sql).run(...args))));
    },
    shelf(req,input,known){
      return shelfRequest(this.current(req)?.id,req.method,input,known,
        (sql,args)=>db.prepare(sql).all(...args),
        statements=>transaction(()=>statements.map(([sql,args])=>db.prepare(sql).run(...args))[0].changes));
    },
    current(req) {
      return publicAccess(db.prepare(sessionQuery).get(digest(tokenOf(req)),Date.now()));
    },
    currentProfile(req) {
      const user=this.current(req);
      return user && withProfile(user,db.prepare(profileRead).get(user.id),db.prepare(preferencesRead).get(user.id));
    },
    async handle(action, req, res, input, reply, secure) {
      const cookie = 'ww_session=';
      const flags = '; Path=/; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
      if (action === 'session' && req.method === 'GET') {
        const token = tokenOf(req);
        if (!token) return reply(res, 200, {user:null});
        const hash = digest(token);
        const now = Date.now();
        const session = db.prepare(sessionStatusQuery).get(hash, now);
        if (!session) return reply(res, 200, {user:null});
        const {expires, ...account} = session;
        const next = sessionRenewal(expires, now);
        const headers = {};
        if (next && db.prepare(renewSessionSQL).run(next, hash, expires, Date.now()).changes) {
          headers['Set-Cookie'] = cookie + token + flags + '; Max-Age=' + sessionLifetime;
        }
        const user = withProfile(publicAccess(account), db.prepare(profileRead).get(account.id), db.prepare(preferencesRead).get(account.id));
        return reply(res, 200, {user}, headers);
      }
      if (action === 'profile') {
        const user=this.current(req);
        if(!user)return reply(res,401,{error:'请先登录'});
        const invalid=validateProfile(input);
        if(invalid)return reply(res,422,{error:invalid});
        const existingRow = db.prepare(preferencesRead).get(user.id);
        let existingExtras = {};
        try { existingExtras = existingRow?.extras ? JSON.parse(existingRow.extras) : {}; } catch {}
        const [interests,countries,wardrobe,extras]=normalizePreferences(input,existingExtras,user);
        transaction(() => {
          db.prepare(patchProfileSQL()).run(...patchProfileArgs(user.id,input));
          db.prepare(educationWrite()).run(user.id,input.degree?.trim() ?? null,input.university?.trim() ?? null);
          if (interests!==null || countries!==null || wardrobe!==null || extras!==null) {
            db.prepare(preferencesWrite()).run(user.id,interests,countries,wardrobe,extras,interests,countries,wardrobe,extras);
          }
        });
        return reply(res,200,{user:this.currentProfile(req)});
      }
      if (action === 'logout') {
        db.prepare('DELETE FROM sessions WHERE token=?').run(digest(tokenOf(req)));
        return reply(res, 200, {}, {'Set-Cookie': cookie + flags + '; Max-Age=0'});
      }
      if (action === 'password') {
        const user = this.current(req);
        if (!user) return reply(res, 401, {error: '请先登录'});
        const invalid = validPasswordChange(input);
        if (invalid) return reply(res, 422, {error: invalid});
        if (busy >= 4) return reply(res, 429, {error: '请求繁忙，请稍后再试'});
        busy++;
        try {
          const row = db.prepare('SELECT salt,hash FROM users WHERE id=?').get(user.id);
          const actual = await derive(input.currentPassword, row?.salt || randomBytes(16).toString('hex'), 64);
          if (!row || !timingSafeEqual(row.hash, actual)) return reply(res, 401, {error: '当前密码错误'});
          const nextSalt = randomBytes(16).toString('hex');
          const nextHash = await derive(input.newPassword, nextSalt, 64);
          const nextToken = randomBytes(32).toString('hex');
          transaction(() => {
            db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').run(nextSalt, nextHash, user.id);
            db.prepare('DELETE FROM sessions WHERE uid=?').run(user.id);
            db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(nextToken), user.id, Date.now() + sessionLifetime * 1000);
          });
          return reply(res, 200, {ok: true}, {'Set-Cookie': cookie + nextToken + flags + '; Max-Age=' + sessionLifetime});
        } finally { busy--; }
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
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id,Date.now()+sessionLifetime*1000);
        return reply(res, 200, {user:withProfile(publicAccess(db.prepare(accessSelect+' WHERE users.id=?').get(user.id)),db.prepare(profileRead).get(user.id),db.prepare(preferencesRead).get(user.id))}, {'Set-Cookie':cookie+token+flags+'; Max-Age='+sessionLifetime});
      } finally { busy--; }
    }
  };
}
