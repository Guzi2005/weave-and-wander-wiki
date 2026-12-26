import {editions} from './catalog.js';
import {byId,people,slot,wearable,pageHref} from './plates.js';
import {scene} from './model.js';
import {stage} from './paint.js';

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

function portrait(row,page,doll,scan,signal){
  const figure=document.createElement('figure'),play=document.createElement('a'),read=document.createElement('a');
  const href=pageHref(page,doll),label=page.title+'篇 · '+doll.name;
  play.href=href+'&view=play';
  play.title=label+' · 换装';
  play.setAttribute('aria-label',play.title);
  read.href=href;
  read.textContent=doll.id==='dolly'?page.title+'篇':doll.toy?'玩偶 · '+doll.name:doll.name;
  read.title=label+' · 查看原图版';
  const canvas=document.createElement('canvas');
  canvas.width=760;canvas.height=940;
  play.append(canvas);figure.append(play,read);row.append(figure);
  scan.then(image=>{
    if(!signal.aborted)stage(canvas,image,page,portraitScene(page,doll));
  }).catch(()=>{if(!signal.aborted)play.textContent='换装'});
}

export function showPortraits(album,edits,signal){
  const lead=document.createElement('div'),friends=document.createElement('div'),heading=document.createElement('h3');
  lead.className='doll-line';friends.className='doll-line doll-friends';heading.textContent='旅伴与玩偶';
  album.replaceChildren(lead,heading,friends);
  for(const page of editions(edits)){
    const image=new Image();
    image.src=page.src;
    const scan=image.decode().then(()=>image);
    for(const doll of people(page))portrait(doll.id==='dolly'?lead:friends,page,doll,scan,signal);
  }
}
