export const profileBodyLimit = 180 * 1024;
export function profileWrite(select='VALUES(?,?,?,?)') {
  return 'INSERT INTO account_profiles(uid,username,city,avatar) '+select+
    ' ON CONFLICT(uid) DO UPDATE SET username=excluded.username,city=excluded.city,avatar=excluded.avatar';
}
export function patchProfileSQL(select="SELECT ?,COALESCE(?,''),COALESCE(?,''),COALESCE(?,'') WHERE TRUE") {
  return 'INSERT INTO account_profiles(uid,username,city,avatar) '+select+
    ' ON CONFLICT(uid) DO UPDATE SET username=COALESCE(?,username),city=COALESCE(?,city),'+
    "avatar=CASE WHEN ? AND avatar<>'' THEN avatar ELSE COALESCE(?,avatar) END";
}
export function patchProfileArgs(uid,input,guard=[]) {
  const username=input.username?.trim() ?? null, city=input.city?.trim() ?? null, avatar=input.avatar ?? null;
  return [uid,username,city,avatar,...guard,username,city,input.initialAvatar===true?1:0,avatar];
}
export const educationSchema = 'CREATE TABLE IF NOT EXISTS account_education (uid TEXT PRIMARY KEY REFERENCES users(id), degree TEXT, university TEXT)';
export const educationWrite = (select='VALUES(?,?,?)') =>
  'INSERT INTO account_education(uid,degree,university) '+select+
  ' ON CONFLICT(uid) DO UPDATE SET degree=COALESCE(excluded.degree,degree),university=COALESCE(excluded.university,university)';
export const profileRead = `SELECT username,city,avatar,COALESCE(degree,'') AS degree,COALESCE(university,'') AS university
  FROM account_profiles LEFT JOIN account_education USING(uid) WHERE uid=?`;
function validText(value, max) {
  return typeof value === 'string' && value.trim().length <= max && !/[\u0000-\u001f\u007f]/u.test(value);
}
function educationError(input) {
  if (input.degree !== undefined && !validText(input.degree,48)) return '学历最多 48 个字符';
  if (input.university !== undefined && !validText(input.university,120)) return '院校最多 120 个字符';
  return '';
}
export function registrationError(input) {
  if (!validText(input.username,48) || !input.username.trim()) return '请填写用户名，最多 48 个字符';
  return educationError(input);
}
export function withProfile(user, profile) {
  return {...user,username:'',city:'',avatar:'',degree:'',university:'',...profile};
}
export function validateProfile(input) {
  if (!input || typeof input!=='object' || Array.isArray(input)) return '账户资料格式错误';
  if (input.username!==undefined && !validText(input.username,48)) return '用户名最多 48 个字符';
  if (input.city!==undefined && !validText(input.city,80)) return '城市最多 80 个字符';
  if (input.initialAvatar!==undefined && typeof input.initialAvatar!=='boolean') return '头像参数错误';
  const invalidEducation=educationError(input);
  if (invalidEducation) return invalidEducation;
  if (input.avatar===undefined || input.avatar==='') return '';
  if (typeof input.avatar!=='string' || input.avatar.length>174787 ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.avatar)) return '请上传 128 KiB 以内的 JPEG 头像';
  try {
    const bytes=atob(input.avatar.slice(23));
    if (bytes.length<=131072 && bytes.startsWith('\xff\xd8\xff') && bytes.endsWith('\xff\xd9')) return '';
  } catch {}
  return '头像文件格式无效';
}

const utf8 = new TextEncoder();
const hours = 3600;
const maxAge = 8 * hours;
const bodyLimit = 4096;
const cookieFlags = '; Path=/; HttpOnly; Secure; SameSite=Strict';
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
const randomHex = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const digest = async text => hex(await crypto.subtle.digest('SHA-256', utf8.encode(text)));
const sessionQuery = 'SELECT users.id,email,role FROM sessions JOIN users ON uid=users.id WHERE token=? AND expires>?';
const activeInvite = 'hash=? AND revoked=0 AND usedBy IS NULL AND expires>?';

function reply(status, body, extra = {}) {
  return Response.json(body, {status, headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff', ...extra}});
}
const error = (status, message) => reply(status, {error:message});

async function sessionHash(request) {
  const token = /(?:^|;\s*)ww_session=([0-9a-f]{64})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1];
  return token ? digest(token) : '';
}

export async function currentAccount(request, db) {
  const hash = await sessionHash(request);
  return hash ? db.prepare(sessionQuery).bind(hash, Date.now()).first() : null;
}

async function readBody(request, limit = bodyLimit) {
  if (request.headers.get('Origin') !== new URL(request.url).origin)
    throw error(403, '请从本站提交');
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''))
    throw error(415, '需要 JSON 请求');
  if (Number(request.headers.get('Content-Length')) > limit) throw error(413,'请求过大');
  const reader = request.body?.getReader();
  if (!reader) throw error(400,'缺少请求内容');
  const decoder = new TextDecoder();
  let size = 0, text = '';
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { await reader.cancel(); throw error(413,'请求过大'); }
    text += decoder.decode(value, {stream:true});
  }
  try {
    const data = JSON.parse(text + decoder.decode());
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  throw error(400, 'JSON 格式无效');
}

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', utf8.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bytes = Uint8Array.from(salt.match(/../g), pair => parseInt(pair,16));
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations:100000}, key, 256));
}

async function limitAttempts(request, db, email) {
  const now = Date.now(), expires = now + 10 * 60 * 1000;
  const keys = await Promise.all(['ip:' + (request.headers.get('CF-Connecting-IP') || 'local'), 'email:' + email].map(digest));
  const query = 'INSERT INTO auth_attempts(key,expires,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts';
  const [,ip,account] = await db.batch([
    db.prepare('DELETE FROM auth_attempts WHERE expires<=?').bind(now),
    ...keys.map(key => db.prepare(query).bind(key,expires)),
  ]);
  return ip.results[0].attempts <= 60 && account.results[0].attempts <= 15;
}

async function authenticate(request, db, action, body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || !password.length || password.length > 1024)
    return error(422,'请填写有效邮箱和密码');
  if (!await limitAttempts(request, db, email)) return error(429,'尝试次数过多，请十分钟后再试');

  let user;
  if (action === 'register') {
    const invalidProfile=registrationError(body);
    if(invalidProfile)return error(422,invalidProfile);
    const code = typeof body.invite === 'string' ? body.invite.trim() : '';
    const invite = await digest(code);
    const invalid = () => error(403,'请填写有效且未使用的邀请码');
    if (!code || !await db.prepare('SELECT id FROM invites WHERE ' + activeInvite).bind(invite,Date.now()).first()) return invalid();
    const id = crypto.randomUUID(), salt = randomHex(16), hash = await derive(password,salt);
    const now = Date.now();
    const [inserted,,available] = await db.batch([
      db.prepare('INSERT INTO users(id,email,salt,hash) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM invites WHERE ' + activeInvite + ') ON CONFLICT(email) DO NOTHING')
        .bind(id,email,salt,hash,invite,now),
      db.prepare('UPDATE invites SET usedBy=? WHERE ' + activeInvite + ' AND EXISTS (SELECT 1 FROM users WHERE id=?)').bind(id,invite,now,id),
      db.prepare('SELECT id FROM invites WHERE ' + activeInvite).bind(invite,now),
      db.prepare("INSERT INTO account_profiles(uid,username,city,avatar) SELECT id,?,'','' FROM users WHERE id=?").bind(body.username.trim(),id),
      db.prepare('INSERT INTO account_education(uid,degree,university) SELECT id,?,? FROM users WHERE id=?').bind(body.degree?.trim() || null, body.university?.trim() || null,id),
    ]);
    if (!inserted.meta.changes) return available.results.length ? error(409,'邮箱已注册，请登录') : invalid();
    user = {id,email,role:'reader'};
  } else {
    const record = await db.prepare('SELECT id,email,role,salt,hash FROM users WHERE email=?').bind(email).first();
    const actual = await derive(password, record?.salt || '00'.repeat(16));
    const expected = record?.hash || '00'.repeat(32);
    let mismatch = actual.length ^ expected.length;
    for (let i=0; i<actual.length; i++) mismatch |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
    if (!record || mismatch) return error(401,'邮箱或密码错误');
    user = {id:record.id,email,role:record.role};
  }
  const token = randomHex(32);
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').bind(Date.now(),await sessionHash(request)),
    db.prepare('INSERT INTO sessions(token,uid,expires) VALUES(?,?,?)').bind(await digest(token), user.id, Date.now()+maxAge*1000),
  ]);
  return reply(200,{user:withProfile(user,await db.prepare(profileRead).bind(user.id).first())},{'Set-Cookie':'ww_session='+token+cookieFlags+'; Max-Age='+maxAge});
}

async function route(request, db, contributions) {
  const {pathname} = new URL(request.url);
  if (request.method === 'GET' && pathname === '/api/auth/session') {
    const user=await currentAccount(request,db);
    return reply(200,{user:user && withProfile(user,await db.prepare(profileRead).bind(user.id).first())});
  }
  if(pathname==='/api/auth/contributions' && request.method==='GET'){
    const user=await currentAccount(request,db);
    return user ? reply(200,contributions[user.id] ?? {created:[],revised:[]}) : error(401,'请先登录');
  }
  const admin = pathname === '/api/admin' || pathname.startsWith('/api/admin/');
  let actor, token;
  if (admin) {
    token = await sessionHash(request);
    actor = token && await db.prepare(sessionQuery).bind(token,Date.now()).first();
    if (!actor || actor.role !== 'admin') return error(actor ? 403 : 401,'请使用管理员账号登录');
    if(pathname==='/api/admin/reviews' && request.method==='GET'){
      const [rows]=await db.batch([db.prepare('SELECT digest FROM ai_reviews')]);
      return reply(200,{accepted:rows.results.map(row=>row.digest)});
    }
    const review=/^\/api\/admin\/reviews\/([a-f0-9]{64})$/.exec(pathname);
    if(review && ['GET','POST'].includes(request.method)){
      if(request.method==='POST'){
        if(request.headers.get('Origin')!==new URL(request.url).origin)return error(403,'请从本站提交');
        await db.prepare('INSERT OR IGNORE INTO ai_reviews(digest,reviewer) SELECT ?,? WHERE EXISTS ('+sessionQuery+" AND role='admin')").bind(review[1],actor.id,token,Date.now()).run();
      }
      return reply(200,{accepted:!!await db.prepare('SELECT 1 FROM ai_reviews WHERE digest=?').bind(review[1]).first()});
    }
    if (request.method === 'GET' && pathname === '/api/admin') {
      const [users,invites] = await db.batch([
        db.prepare('SELECT id,email,role FROM users ORDER BY email'),
        db.prepare('SELECT id,expires,usedBy,revoked FROM invites ORDER BY rowid DESC'),
      ]);
      return reply(200,{self:actor.id,users:users.results,invites:invites.results});
    }
  }
  if (request.method !== 'POST') return error(405,'方法不允许');
  if(pathname==='/api/auth/profile'){
    const token=await sessionHash(request);
    const user=token && await db.prepare(sessionQuery).bind(token,Date.now()).first();
    if(!user)return error(401,'请先登录');
    const input=await readBody(request,profileBodyLimit);
    const invalid=validateProfile(input);
    if(invalid)return error(422,invalid);
    const now=Date.now();
    const write=patchProfileSQL("SELECT ?,COALESCE(?,''),COALESCE(?,''),COALESCE(?,'') WHERE EXISTS ("+sessionQuery+')');
    const [result]=await db.batch([
      db.prepare(write).bind(...patchProfileArgs(user.id,input,[token,now])),
      db.prepare(educationWrite('SELECT ?,?,? WHERE EXISTS ('+sessionQuery+')'))
        .bind(user.id,input.degree?.trim() ?? null,input.university?.trim() ?? null,token,now),
    ]);
    return result.meta.changes ? reply(200,{user:withProfile(user,await db.prepare(profileRead).bind(user.id).first())}) : error(401,'请重新登录');
  }
  const input = await readBody(request);
  if (pathname === '/api/auth/login' || pathname === '/api/auth/register')
    return authenticate(request,db,pathname.split('/').pop(),input);
  if (pathname === '/api/auth/logout') {
    await db.prepare('DELETE FROM sessions WHERE token=?').bind(await sessionHash(request)).run();
    return reply(200,{},{'Set-Cookie':'ww_session='+cookieFlags+'; Max-Age=0'});
  }
  const now = Date.now();
  const stillAdmin = 'EXISTS (' + sessionQuery + " AND role='admin')";
  if (pathname === '/api/admin/invites') {
    const code = randomHex(18);
    const result = await db.prepare('INSERT INTO invites(id,hash,expires) SELECT ?,?,? WHERE '+stillAdmin)
      .bind(crypto.randomUUID(),await digest(code), now+7*86400000,token,now).run();
    return result.meta.changes ? reply(201,{code}) : error(403,'需要管理员权限');
  }
  if (pathname === '/api/admin/revoke' || pathname === '/api/admin/role') {
    if (typeof input.id !== 'string' || !input.id || input.id.length > 128) return error(422,'缺少编号');
    let result;
    if (pathname.endsWith('/revoke')) {
      result = await db.prepare('UPDATE invites SET revoked=1 WHERE id=? AND usedBy IS NULL AND revoked=0 AND expires>? AND '+stillAdmin)
        .bind(input.id,now,token,now).run();
    } else {
      if (input.id === actor.id || !['admin','reader'].includes(input.role)) return error(422,'请选择其他用户和有效角色');
      result = await db.prepare('UPDATE users SET role=? WHERE id=? AND role<>? AND '+stillAdmin)
        .bind(input.role,input.id,input.role,token,now).run();
    }
    return result.meta.changes ? reply(200,{ok:true}) : error(409,'操作未生效，请刷新列表');
  }
  return error(404,'未知账户操作');
}

export async function handleAccounts(request, db, contributions={}) {
  try { return await route(request,db,contributions); }
  catch (failure) {
    if (failure instanceof Response) return failure;
    return error(500,'账户服务暂时无法处理请求');
  }
}
