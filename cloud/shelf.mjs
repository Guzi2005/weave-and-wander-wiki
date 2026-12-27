// A private snapshot per account. D1 batches and local SQLite transactions
// must commit the compare-and-swap and all its chunks together.
export const shelfSchema=`CREATE TABLE IF NOT EXISTS workshop_shelves (
 uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 revision TEXT NOT NULL, device TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workshop_parts (
 uid TEXT NOT NULL REFERENCES workshop_shelves(uid) ON DELETE CASCADE,
 part INTEGER NOT NULL, content TEXT NOT NULL, PRIMARY KEY(uid,part)
);`;
export const shelfBodyLimit=4*1024*1024+4096;
const read=`SELECT revision,device,content FROM workshop_shelves
 JOIN workshop_parts USING(uid) WHERE uid=? ORDER BY part`;
const encode=new TextEncoder();
export function snapshotStatements(uid,{entries,revision,device}){
  if(typeof revision!=='string'||revision.length>64||typeof device!=='string'||device.length>80||
     !Array.isArray(entries)||entries.length>40)return null;
  const ids=new Set();
  for(const e of entries){
    if(!e||typeof e.id!=='string'||!e.id.trim()||ids.has(e.id)||
       typeof e.name!=='string'||!e.name.trim()||e.name.length>100||
       !['drawing','palette'].includes(e.kind)||!Object.hasOwn(e,'payload')||
       ![e.createdAt,e.updatedAt].every(v=>typeof v==='string'&&Number.isFinite(Date.parse(v))))return null;
    ids.add(e.id);
  }
  const data=JSON.stringify(entries);
  if(encode.encode(data).length>4*1024*1024)return null;
  const next=crypto.randomUUID();
  const guard='EXISTS(SELECT 1 FROM workshop_shelves WHERE uid=? AND revision=?)';
  const statements=[revision?
    ['UPDATE workshop_shelves SET revision=?,device=? WHERE uid=? AND revision=?',[next,device,uid,revision]]:
    ['INSERT OR IGNORE INTO workshop_shelves(uid,revision,device) VALUES(?,?,?)',[uid,next,device]],
    ['DELETE FROM workshop_parts WHERE uid=? AND '+guard,[uid,uid,next]]];
  let part=0;
  for(let i=0;i<data.length;){
    let end=Math.min(data.length,i+131072);
    if(data.charCodeAt(end-1)>=0xd800&&data.charCodeAt(end-1)<=0xdbff)end--;
    statements.push(['INSERT INTO workshop_parts(uid,part,content) SELECT ?,?,? WHERE '+guard,
      [uid,part++,data.slice(i,end),uid,next]]);
    i=end;
  }
  return {statements,next};
}
export async function shelfRequest(uid,method,input,known,all,batch){
  if(!uid)return [401,{error:'请先登录'}];
  if(method==='GET'){
    const rows=await all(read,[uid]);
    const {revision='',device=''}=rows[0]||{};
    if(known===revision)return [200,{uid,revision,unchanged:true}];
    return [200,{uid,revision,device,entries:rows.length?JSON.parse(rows.map(r=>r.content).join('')):[]}];
  }
  if(method!=='POST')return [405,{error:'不支持的请求'}];
  if(input?.uid!==uid)return [403,{error:'账号已切换'}];
  const change=snapshotStatements(uid,input);
  if(!change)return [422,{error:'抽屉格式或容量不符合要求'}];
  return await batch(change.statements)?[200,{uid,revision:change.next}]:[409,{error:'已有更新，请重新同步'}];
}
