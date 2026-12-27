export const gallerySchema=`CREATE TABLE IF NOT EXISTS workshop_posts (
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
CREATE TABLE IF NOT EXISTS workshop_tapes (
 post TEXT PRIMARY KEY REFERENCES workshop_posts(id), version INTEGER NOT NULL, tile TEXT NOT NULL,
 FOREIGN KEY(post,version) REFERENCES workshop_versions(post,version)
);
CREATE TABLE IF NOT EXISTS workshop_flags (
 uid TEXT NOT NULL, post TEXT NOT NULL, version INTEGER NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL,
 PRIMARY KEY(uid,post,version)
);`;
export const galleryLimit=5*1024*1024;
const levels=['view','use','adapt'];
const text=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n;
const fail=(status,error)=>[status,{error}];
const bad=()=>fail(422,'请检查作品、权限和来源信息');
const ok=data=>[200,data];
const columns=`p.id,p.latest,p.state,p.access,p.site,v.version,v.author,v.title,v.kind,v.category,v.format,v.created,
  (SELECT version FROM workshop_tapes WHERE post=p.id) AS featured,p.owner=? AS mine,EXISTS(SELECT 1 FROM workshop_stars WHERE uid=? AND post=p.id) AS starred`;
const join=' FROM workshop_posts p JOIN workshop_versions v ON v.post=p.id ';
const latest=join+'AND v.version=p.latest ';
const visible="p.state='public'";
const sourceFields='p.id,v.version,v.title,v.author,p.state,p.latest,s.relation';
// Only return the selected version. Neither draft IDs nor account identifiers belong in public responses.
export async function galleryRequest(user,review,method,params,input,all,batch){
  const uid=user?.id||'';
  const one=async(sql,...args)=>(await all(sql,args))[0];
  const denied=()=>fail(403,'没有此项权限');
  const missing=()=>fail(404,'作品不存在或已停止公开');
  const write=method==='POST';
  if(!write&&method!=='GET')return fail(405,'不支持的请求');
  if(write&&!uid)return fail(401,'请先登录');
  if(write&&(!input||input.uid!==uid))return denied();
  const id=write?input.id:params.get('id');
  const action=write?input.action:params.get('tab');
  if(!write&&!id){
    if(action==='stamp-tape'){
      // Never expose private recipes or padded gallery covers to practice.
      const tape=await one('SELECT p.id,v.version,v.author,v.title,t.tile'+join+
        "JOIN workshop_tapes t ON t.post=p.id AND t.version=v.version WHERE "+visible+
        " AND p.site=1 AND v.format='ww-tape' ORDER BY (p.id=?) DESC,random() LIMIT 1",params.get('prefer')||'');
      return ok({tape:tape||null});
    }
    if(['reports','tapes'].includes(action)&&!review)return denied();
    if(['mine','stars','draft'].includes(action)&&!uid)return denied();
    if(action==='draft'){
      const draft=params.get('draft');
      return ok({post:await one('SELECT p.id,p.state,p.latest,p.access,p.site,v.notes,v.category'+latest+'WHERE p.owner=? AND p.draft=?',uid,draft)||null});
    }
    const filter=action==='tapes'?visible+" AND p.site=1 AND v.format='ww-tape'":action==='mine'?'p.owner=?':action==='reports'?'EXISTS(SELECT 1 FROM workshop_flags WHERE post=p.id)':
      visible+(action==='stars'?' AND EXISTS(SELECT 1 FROM workshop_stars WHERE post=p.id AND uid=?)':'');
    const args=[uid,uid];
    if(['mine','stars'].includes(action))args.push(uid);
    const search=(params.get('q')||'').trim().slice(0,100);
    const category=params.get('category')||'';
    const offset=Math.max(0,parseInt(params.get('offset'))||0);
    const rows=await all('SELECT '+columns+',v.preview'+latest+'WHERE '+filter+
      " AND instr(lower(v.title||' '||v.author||' '||v.format),lower(?)) AND (?='' OR v.category=?) ORDER BY v.created DESC,p.id LIMIT 13 OFFSET ?",
      [...args,search,category,category,offset]);
    return ok({rows:rows.slice(0,12),more:rows.length>12,review});
  }
  if(write&&action==='publish'){
    const {draft,title,category,kind,payload,preview,access,site,notes=[],sources=[]}=input;
    if(!text(draft,240)||!text(title,100)||!['work','recipe'].includes(category)||!['drawing','palette'].includes(kind)||
      !payload||typeof payload!=='object'||Array.isArray(payload)||!levels.includes(access)||typeof site!=='boolean'||
      !text(preview,135000)||!/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(preview)||
      !Array.isArray(notes)||notes.length>16||notes.some(n=>!['灵感','参考作品','站内词条','文献'].includes(n?.type)||!text(n.label,160)||
        typeof n.url!=='string'||n.url.length>500||n.url&&!/^(?:https?:\/\/|#\/)/.test(n.url))||
      !Array.isArray(sources)||sources.length>40)return bad();
    if(payload.schema==='ww-drawing-file'&&(typeof payload.data!=='string'||!/^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/]+=*$/i.test(payload.data)))return bad();
    if(kind==='palette'&&!['ww-color-set','ww-stripe-palette'].includes(payload.schema))return bad();
    const body=JSON.stringify(payload);
    if(new TextEncoder().encode(body).length>4194304)return bad();
    const old=await one('SELECT * FROM workshop_posts WHERE owner=? AND draft=?',uid,draft);
    if(old?.state==='blocked')return denied();
    if((old?.latest||0)!==input.base)return fail(409,'已发布版本有变化，请重新打开发布面板');
    const post=old?.id||crypto.randomUUID(),version=input.base+1;
    const author=(await one('SELECT username FROM account_profiles WHERE uid=?',uid))?.username||'工坊作者';
    const format=String(payload.schema||payload.format||kind).slice(0,80);
    const ops=[[old?"UPDATE workshop_posts SET state='public',access=?,site=?,latest=? WHERE id=? AND latest=? AND state!='blocked'":
      "INSERT INTO workshop_posts(access,site,latest,id,owner,draft,state) VALUES(?,?,?,?,?,?,'public')",
      [access,+site,version,post,...(old?[input.base]:[uid,draft])]],
      ['INSERT INTO workshop_versions VALUES(?,?,?,?,?,?,?,?,?,?,?)',[post,version,author,title.trim(),kind,category,format,preview,JSON.stringify(notes.map(({type,label,url})=>({type,label,url}))),Date.now(),access]]];
    if(old&&(!site||format!=='ww-tape'))ops.push(['DELETE FROM workshop_tapes WHERE post=?',[post]]);
    const unique=new Set();
    for(const source of sources){
      const {id,version:pinned,relation}=source||{};
      if(!text(id,64)||!Number.isInteger(pinned)||!['use','adapt'].includes(relation)||post===id)return bad();
      const key=JSON.stringify([id,pinned,relation]);
      if(unique.has(key))continue;
      unique.add(key);
      const granted=await one('SELECT 1 FROM workshop_uses WHERE uid=? AND post=? AND version=? AND relation=?',uid,id,pinned,relation);
      if(!granted)return fail(403,'请从原作页取得对应版本的使用权限');
      const canUse=await one("SELECT 1 FROM workshop_posts WHERE id=? AND state='public' AND (access='adapt' OR (access='use' AND ?='use'))",id,relation);
      if(!canUse&&(!old||!await one('SELECT 1 FROM workshop_sources WHERE post=? AND version=? AND source=? AND pinned=? AND relation=?',post,input.base,id,pinned,relation)))
        return fail(403,'原作已停止授权，不能新增引用');
      ops.push(['INSERT INTO workshop_sources VALUES(?,?,?,?,?)',[post,version,id,pinned,relation]]);
    }
    for(let i=0,part=0;i<body.length;){
      let end=Math.min(body.length,i+131072);
      if(/[\uD800-\uDBFF]/.test(body[end-1]))end--;
      ops.push(['INSERT INTO workshop_content VALUES(?,?,?,?)',[post,version,part++,body.slice(i,end)]]);
      i=end;
    }
    await batch(ops);
    return ok({id:post,version});
  }
  if(!text(id,64))return missing();
  const version=Number(write?input.version:params.get('version'))||0;
  const row=await one('SELECT '+columns+',v.preview,v.notes,v.access AS original'+join+'WHERE p.id=? AND v.version=coalesce(nullif(?,0),p.latest)',uid,uid,id,version);
  if(!row)return missing();
  const run=(sql,...args)=>batch([[sql,args]]);
  async function tapeTile(){
    const chunks=await all('SELECT body FROM workshop_content WHERE post=? AND version=? ORDER BY part',[id,row.version]);
    const {preview,schema}=JSON.parse(chunks.map(c=>c.body).join(''));
    return schema==='ww-tape'&&text(preview,1500000)&&/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(preview)?preview:null;
  }
  if(write&&action==='unstar'){await run('DELETE FROM workshop_stars WHERE uid=? AND post=?',uid,id);return ok({});}
  if(!write){
    if(row.state!=='public'&&!review&&!row.mine)return missing();
    const sources=await all('SELECT '+sourceFields+' FROM workshop_sources s JOIN workshop_posts p ON p.id=s.source JOIN workshop_versions v ON v.post=p.id AND v.version=s.pinned WHERE s.post=? AND s.version=?',[id,row.version]);
    const uses=await all('SELECT '+sourceFields+',s.pinned FROM workshop_sources s JOIN workshop_posts p ON p.id=s.post JOIN workshop_versions v ON v.post=p.id AND v.version=s.version WHERE s.source=? AND s.version=p.latest AND '+visible+' ORDER BY v.created DESC',[id]);
    const reports=review?await all('SELECT version,reason,created FROM workshop_flags WHERE post=? ORDER BY created DESC',[id]):[];
    if(review&&row.state==='public'&&row.site&&row.format==='ww-tape')row.tile=await tapeTile();
    row.notes=JSON.parse(row.notes);
    return ok({row,sources,uses,reports,review});
  }
  const remove=['DELETE FROM workshop_tapes WHERE post=?',[id]];
  if(action==='feature'&&review){
    if(!row.site||row.state!=='public'||row.format!=='ww-tape'||version!==row.latest)return denied();
    const preview=await tapeTile();
    if(!preview)return fail(422,'没有可用的循环图，请作者重新保存并发布胶带');
    await run("INSERT OR REPLACE INTO workshop_tapes SELECT id,latest,? FROM workshop_posts WHERE id=? AND latest=? AND state='public' AND site=1",preview,id,version);
    if(!await one('SELECT 1 FROM workshop_tapes WHERE post=? AND version=?',id,version))return fail(409,'作品或授权已更新，请刷新');
  }else if(action==='unfeature'&&review){
    await run('DELETE FROM workshop_tapes WHERE post=? AND version=?',id,input.pinned);
  }else if(action==='withdraw'&&row.mine){
    await batch([["UPDATE workshop_posts SET state='withdrawn',site=0 WHERE id=? AND state='public'",[id]],remove]);
  }else if(action==='policy'&&row.mine&&levels.includes(input.access)&&typeof input.site==='boolean'){
    await batch([["UPDATE workshop_posts SET access=?,site=? WHERE id=? AND state='public'",[input.access,+input.site,id]],...(input.site?[]:[remove])]);
  }else if(['dismiss','block'].includes(action)&&review){
    await batch([...(action==='block'?[["UPDATE workshop_posts SET state='blocked',site=0 WHERE id=?",[id]],remove]:[]),['DELETE FROM workshop_flags WHERE post=?',[id]]]);
  }else if(row.state!=='public')return missing();
  else if(action==='star')await run('INSERT OR IGNORE INTO workshop_stars VALUES(?,?)',uid,id);
  else if(action==='flag'&&text(input.reason,400))await run('INSERT OR REPLACE INTO workshop_flags VALUES(?,?,?,?,?)',uid,id,row.version,input.reason,Date.now());
  else if(['use','adapt'].includes(action)){
    if(levels.indexOf(row.access)<levels.indexOf(action)||row.version!==row.latest&&levels.indexOf(row.original)<levels.indexOf(action))return denied();
    // Only portable inputs used by an editor need structured parameters.
    // Other references receive the flattened artwork, never the editable project.
    const flat=action==='use'&&!['ww-stripe-palette','ww-color-set','ww-bead-material','ww-button','ww-tessellation','ww-wiki-image'].includes(row.format);
    const chunks=flat?[]:await all('SELECT body FROM workshop_content WHERE post=? AND version=? ORDER BY part',[id,row.version]);
    await run('INSERT OR IGNORE INTO workshop_uses VALUES(?,?,?,?)',uid,id,row.version,action);
    return ok({payload:flat?{schema:'ww-drawing-file',name:'作品.webp',data:row.preview}:JSON.parse(chunks.map(c=>c.body).join('')),kind:flat?'drawing':row.kind,source:{id,version:row.version,relation:action,title:row.title,author:row.author}});
  }else return denied();
  return ok({});
}
