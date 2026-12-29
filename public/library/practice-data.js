import {exercises,grids,makeRound} from './practice-deck.js';

const pattern=['grid','stamp','motif','heritage'];
export function mixedSlots(){
  return Array.from({length:10},(_,index)=>({pending:pattern[index%pattern.length]}));
}

export function fillSlots(round,kind,deck){
  const used=new Set(round.map(item=>item.id));
  const batch=makeRound(deck.filter(q=>q.kind===kind&&!used.has(q.id)));
  return round.flatMap(item=>item.pending===kind?batch.splice(0,1):[item]);
}

export function practiceSources(api,published,stampModule=()=>import('./practice-stamps.js')){
  const requests=new Map(),byId=new Map();
  let stamps;
  async function load(source){
    if(source==='stamp'){
      stamps=await stampModule();
      return exercises({stamps:stamps.stamps});
    }
    let data;
    if(published){
      data=await api('/library/practice-'+source+'.json');
    }else if(source==='motif'){
      const [families,plates]=await Promise.all(['/library/black-silk-catalog.json','/library/black-silk-plates.json'].map(path=>api(path)));
      data={families,plates};
    }else if(source==='heritage'){
      data=await api('/library/ich/china-catalog.json');
    }else{
      data={approved:(await api('/api/questions')).questions};
    }
    const rows=exercises(data);
    return source==='motif'?rows.concat(grids(rows)):rows;
  }
  function ensure(kind){
    const source=kind==='grid'?'motif':kind;
    if(!['stamp','motif','heritage','approved'].includes(source))return Promise.resolve();
    if(!requests.has(source)){
      requests.set(source,load(source).then(rows=>{
        for(const row of rows)byId.set(row.id,row);
      }).catch(error=>{requests.delete(source);throw error}));
    }
    return requests.get(source);
  }
  return {ensure,byId,get stamps(){return stamps}};
}
