import {parsePattern} from '../public/experience/sansheng/recipe.js';

const schema=`CREATE TABLE IF NOT EXISTS continuous_patterns(
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL, recipe TEXT NOT NULL,
  parent TEXT, created INTEGER NOT NULL)`;
const valid=value=>typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value);
export async function patterns(query,user,method,input,page=0){
  const fail=(code,error)=>[code,{error}];
  const moderator=user?.role==='admin'&&user.permissions?.includes('content');
  if(!['GET','DELETE','POST'].includes(method))return fail(405,'不支持的操作');
  if(method!=='GET'&&!user)return fail(401,'请登录后发布或撤回配方');
  await query(schema,[],'run');
  if(method==='GET'){
    const offset=Number.isSafeInteger(page)&&page>=0&&page<100000?page*12:0;
    const items=await query(`SELECT p.id, p.title AS name, p.owner, p.parent,p.recipe,a.username AS author,
      base.title AS original FROM continuous_patterns p
      LEFT JOIN account_profiles a ON a.uid=p.owner
      LEFT JOIN continuous_patterns base ON base.id=p.parent
      ORDER BY p.created DESC,p.id LIMIT 13 OFFSET ?`,[offset],'all');
    return [200,{more:items.length>12,rows:items.slice(0,12).map(({owner,recipe,...row})=>({
      ...row,canRemove:owner===user?.id||!!moderator,payload:JSON.parse(recipe)
    }))}];
  }
  if(method==='DELETE'){
    if(!valid(input?.id))return fail(422,'请选择已发布的配方');
    const removed=await query('DELETE FROM continuous_patterns WHERE id=? AND (owner=? OR ?=1) RETURNING id',[input.id,user.id,moderator?1:0]);
    return removed?[200,removed]:fail(404,'无法撤回这份配方');
  }
  const title=typeof input?.name==='string'?input.name.trim():'';
  if(!title||title.length>60)return fail(422,'配方名称需为 1–60 字');
  let recipe;
  try{recipe=JSON.stringify(parsePattern(input.payload))}
  catch{return fail(422,'无法读取连续纹样配方')}
  if(recipe.length>24000)return fail(422,'请精简节点后再发布');
  const id=crypto.randomUUID(),parent=valid(input.parent)?input.parent:null;
  const saved=await query(`INSERT INTO continuous_patterns(id,owner,title,recipe,parent,created)
    SELECT ?,?,?,?,(SELECT id FROM continuous_patterns WHERE id=?),?
    WHERE (SELECT COUNT(*) FROM continuous_patterns WHERE owner=?)<40
      AND NOT EXISTS(SELECT 1 FROM continuous_patterns WHERE owner=? AND recipe=?)
    RETURNING id`,[id,user.id,title,recipe,parent,Date.now(),user.id,user.id,recipe]);
  return saved?[201,saved]:fail(409,'这份配方已发布，或已达到 40 份上限');
}
