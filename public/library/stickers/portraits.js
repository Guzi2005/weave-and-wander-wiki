import {editions} from './catalog.js';
import {byId,slot,wearable,pageHref} from './plates.js';
import {scene} from './model.js';
import {stage,tile} from './paint.js';

// Curated combinations by plate. Do not read or overwrite a visitor's saved outfit.
const looks={
  japan:['kimono','wig','cherry-kimono'],
  china:['princess','wig'],
  india:['sari','prince','turban'],
  egypt:['veil','robe','turban'],
  italy:['costume','scarf','guitar','hat'],
  spain:['costume','mantilla','jacket','juan-hat'],
  scotland:['costume','bonnet','right-shoe','left-shoe','plaid']
};
export function portraitScene(page,doll){
  const look={};
  for(const id of looks[page.id]||[]){
    const part=byId(page,id);
    if(wearable(part)&&part.owner===doll.id)look[slot(part)]=id;
  }
  return scene(page,{actor:doll.id,looks:{[doll.id]:look}});
}

// Keep the printed piece kind for old edits. Only the doll with a separate
// pattern has its own outfit, but every toy and named pet gets a portrait.
export function portraitGroup(p){
  if(p.toy)return 'toys';
  if(p.pet)return 'pets';
  if(p.kind==='person')return p.id==='dolly'?'lead':'friends';
}

function portraitLabel(page,p){
  if(p.id==='dolly'||(p.toy&&['玩偶','小人玩偶'].includes(p.name)))return page.title+'篇';
  if(p.toy||p.pet)return p.name.replace(/^(玩偶|小狗|小鸭)(?=.)/,'');
  return p.name;
}

function portrait(row,page,doll,scan,signal){
  const figure=document.createElement('figure'),play=document.createElement('a'),read=document.createElement('a');
  const href=pageHref(page,doll),label=page.title+'篇 · '+doll.name;
  play.href=href+'&view=play';
  play.title=label+(doll.toy||doll.pet?' · 带入布景':' · 换装');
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
    const frame=doll.toy?{center:x+w/2,baseline:y+h,scale:Math.min(660/w,820/h)}:undefined;
    stage(canvas,image,page,portraitScene(page,doll),{frame});
  }).catch(()=>{if(!signal.aborted)play.textContent='进入游戏'});
}

export function showPortraits(album,edits,signal){
  const rows={};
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
  for(const page of editions(edits)){
    const image=new Image();
    image.src=page.src;
    const scan=image.decode().then(()=>image);
    for(const p of page.pieces){
      const row=rows[portraitGroup(p)];
      if(row)portrait(row,page,p,scan,signal);
    }
  }
}
