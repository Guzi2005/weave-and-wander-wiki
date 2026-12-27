import {albums,world} from './books.js';
import {editions} from './catalog.js';
import {byId,slot,fitting,pageHref,wearable} from './plates.js';
import {scene} from './model.js';
import {stage,tile} from './paint.js';

// Curated combinations by plate. Do not read or overwrite a visitor's saved outfit.
const looks={
  'inge-maria':['satin','plumes'],
  elfchen:['flowers','bow'],
  'hans-lutz':['sailor'],
  hildegard:['hat'],
  dingle:['afternoon','flowers','daily','jane-hat'],
  billie:['rider','hat'],
  kitty:['play','bow'],
  swiss:['daily','formal','wedding-hat'],
  japan:['kimono','wig','cherry-kimono'],
  china:['princess','wig'],
  india:['sari','prince','turban'],
  egypt:['veil','robe','turban'],
  italy:['costume','scarf','guitar','hat'],
  spain:['costume','mantilla','jacket','juan-hat'],
  tyrol:['costume','hat','climber','hans-hat'],
  france:['alsace','bow','suzette-dress','suzette-hat'],
  holland:['costume','cap','katrinka-dress'],
  ireland:['cloak','peggy-cloak'],
  christmas:['coat','hat','gown','alice-hat'],
  scotland:['costume','bonnet','right-shoe','left-shoe','plaid']
};
export function portraitScene(page,doll){
  const look={};
  for(const id of looks[page.id]||[]){
    const part=byId(page,id);
    if(part?.owner===doll.id&&fitting(part,doll.id))look[slot(part)]=id;
  }
  return scene(page,{actor:doll.id,looks:{[doll.id]:look}});
}

// Preserve the original piece kind, including toys that own a wardrobe.
export function portraitGroup(p,page){
  if(p.toy)return 'toys';
  if(p.pet)return 'pets';
  if(p.kind==='person')return p.id==='dolly'||page&&page.album!==world.key?'lead':'friends';
}

function portraitLabel(page,p){
  if(page.album!=='world'&&!p.toy&&!p.pet)return p.name;
  if(p.id==='dolly'||(p.toy&&['玩偶','小人玩偶'].includes(p.name)))return page.title+'篇';
  if(p.id==='wagon-doll')return '车上玩偶';
  if(p.id==='baby')return '蜡娃娃';
  if(p.toy||p.pet)return p.name.replace(/^(玩偶|小狗|小鸭|小猫)(?=.)/,'');
  return p.name;
}

function portrait(row,page,doll,scan,signal){
  const figure=document.createElement('figure'),play=document.createElement('a'),read=document.createElement('a');
  const href=pageHref(page,doll),label=page.title+'篇 · '+doll.name;
  play.href=href+'&view=play';
  const dressable=page.pieces.some(p=>wearable(p)&&p.owner===doll.id);
  play.title=label+(doll.toy||doll.pet?' · 带入布景':dressable?' · 换装':' · 进入布景');
  play.setAttribute('aria-label',play.title);
  read.href=href;
  read.textContent=portraitLabel(page,doll);
  read.title=label+' · 查看原图版';
  const canvas=document.createElement('canvas');
  canvas.width=760;canvas.height=940;
  play.append(canvas);figure.append(play,read);row.append(figure);
  scan.then(image=>{
    if(signal.aborted)return;
    if(doll.kind==='prop')return tile(canvas,image,doll,2);
    const [x,y,w,h]=doll.box;
    const frame=doll.toy?{center:x+w/2,baseline:y+h,scale:Math.min(660/w,740/h)}:undefined;
    stage(canvas,image,page,portraitScene(page,doll),{frame});
  }).catch(()=>{if(!signal.aborted)play.textContent='进入游戏'});
}

// A direct link to the museum record stays available if a scan fails to decode.
export function showMuseumPortraits(figures,album,edits,signal){
  const pages=editions(edits,album);
  for(const canvas of figures){
    const page=pages.find(p=>p.id===canvas.dataset.dress);
    if(!page)continue;
    const img=new Image();
    img.onload=()=>{
      if(signal.aborted)return;
      stage(canvas,img,page,portraitScene(page,byId(page,page.id)));
      canvas.previousElementSibling.hidden=true;
      canvas.hidden=false;
    };
    img.src=page.src;
  }
}

export function showPortraits(album,edits,signal){
  const rows={},group=albums.find(a=>a.key===album.dataset.dollAlbum)||world;
  album.replaceChildren();
  for(const [key,title] of Object.entries({lead:'',friends:'旅伴',toys:'玩偶',pets:'宠物'})){
    const section=document.createElement('div');
    section.className='doll-'+key;
    if(title){
      const heading=document.createElement('h3');
      heading.textContent=title;
      section.append(heading);
    }
    const row=document.createElement('div');
    row.className='doll-line';
    section.append(row);album.append(section);
    rows[key]=row;
  }
  for(const page of editions(edits,group)){
    const image=new Image();
    image.src=page.src;
    const scan=image.decode().then(()=>image);
    for(const p of page.pieces){
      const row=rows[portraitGroup(p,page)];
      if(row)portrait(row,page,p,scan,signal);
    }
  }
  for(const row of Object.values(rows))if(!row.childElementCount)row.parentElement.remove();
}
