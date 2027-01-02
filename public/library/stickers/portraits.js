import {coveredScan} from './covers.js';
import {sheets} from './family-art.js';
import {albums,world,lane} from './books.js';
import {paperGroupId} from '../image-navigation.js';
import {berlin} from './berlin.js';
import {editions} from './catalog.js';
import {byId,slot,fitting,pageHref,wearable} from './plates.js';
import {scene} from './model.js';
import {stage,tile} from './paint.js';

// Curated combinations by plate. Do not read or overwrite a visitor's saved outfit.
const looks={
  'mckim-arctic':['girl-coat','boy-coat','woman-coat'],
  'mckim-orient':['robe','cap','baby','hair'],
  'mckim-japan':['kimono','hakama','hat'],
  'mckim-holland':['dress','bonnet','jacket','cap'],
  'mckim-balkans':['dress','scarf','coat','hat'],
  'mckim-sweden':['scarf','vest','hat'],
  ...Object.fromEntries(sheets.map(({id,looks})=>[id,looks])),
  'inge-maria':['satin','plumes'],
  elfchen:['flowers','bow'],
  'hans-lutz':['sailor'],
  hildegard:['hat'],
  dingle:['afternoon','flowers','daily','jane-hat'],
  billie:['rider','hat'],
  kitty:['play','bow'],
  daisy:['party','bonnet'],
  betty:['flowers','plumes','toy-coat'],
  billy:['drum','straw'],
  summer:['birds','sunhat'],
  'lane-china':['winter','gold','betrothal','black-cap'],
  'lane-russia':['village','green','holiday','cap'],
  'lane-japan':['yellow','striped'],
  'lane-norway':['red','cap','play','festival','round'],
  'lane-germany':['festival','fan'],
  'lane-austria':['best','best-hat','sunday-boy','top'],
  'lane-italy':['play','country','flowers','flower-bonnet'],
  'lane-spain':['fan','white','country','country-hat'],
  'lane-france':['party','bonnet'],
  'lane-netherlands':['water','boat','outing-hat'],
  'lane-britain':['party','tam','flowers','bonnet'],
  'lane-america':['party','flowers'],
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
  for(const id of looks[page.id]||page.displayLook||[]){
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

// Keep the Dutch Dolly in the middle, with the travelling companions in
// print order. A named toy with its own wardrobe still belongs with the toys.
export function coverCast(ip,pages){
  const cast=[];
  for(const page of pages){
    // Keep the index compact. The IP page still displays the complete cast.
    if(ip==='world-traveler'&&page.id!=='mckim-japan')continue;
    if(ip==='little-americans'&&page.id!=='lands-mina')continue;
    for(const doll of page.pieces){
      const group=portraitGroup(doll,page);
      if(group==='friends'||(group==='lead'&&(ip!=='dolly'||page.id==='holland')))cast.push({page,doll});
    }
  }
  if(ip==='dolly'){
    const lead=cast.findIndex(({doll})=>doll.id==='dolly');
    if(lead>=0){
      const [dolly]=cast.splice(lead,1);
      cast.splice(Math.floor(cast.length/2),0,dolly);
    }
  }
  return cast;
}

// The game leaves space for the entire wardrobe. Trim only the transparent
// margin of the chosen look, so the shoes line up across different sheets.
function fitCover(target,stageCanvas){
  const {width,height}=stageCanvas;
  const pixels=stageCanvas.getContext('2d').getImageData(0,0,width,height);
  let left=width,right=0,top=height,bottom=0;
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      if(!pixels.data[(y*width+x)*4+3])continue;
      if(x<left)left=x;
      if(x>right)right=x;
      if(y<top)top=y;
      bottom=y;
    }
  }
  if(right<left)return;
  target.width=right-left+5;target.height=bottom-top+5;
  target.getContext('2d').putImageData(pixels,2-left,2-top);
}

export function showCovers(covers,edits,signal){
  const groups=new Map(),scans=new Map();
  const frame=document.createElement('canvas');
  frame.getContext('2d',{willReadFrequently:true});
  for(const cover of covers){
    const ip=cover.dataset.ip;
    const choices=ip===world.ipId?[world]:ip===lane.ipId?[lane]:albums.filter(a=>a.ipId===ip&&(ip!=='betty'||a.key==='betty'||a.key==='billy'));
    const pages=(choices.length?choices:[berlin]).flatMap(album=>{
      if(!groups.has(album))groups.set(album,editions(edits,album));
      return groups.get(album).filter(p=>!album.museum||paperGroupId(p.id)===ip);
    });
    const row=cover.querySelector('.doll-cast');
    for(const {page,doll} of coverCast(ip,pages)){
      const canvas=document.createElement('canvas');
      canvas.dataset.actor=doll.id;canvas.dataset.plate=page.id;canvas.title=doll.name;
      canvas.width=760;canvas.height=940;
      row.append(canvas);
      if(!scans.has(page)){
        const image=new Image();image.src=page.src;
        scans.set(page,image.decode().then(()=>coveredScan(page,image)));
      }
      scans.get(page).then(image=>{
        if(signal.aborted)return;
        stage(frame,image,page,portraitScene(page,doll));
        fitCover(canvas,frame);
      }).catch(()=>canvas.remove());
    }
  }
}

const portraitName=(page,p)=>page.id==='popon'&&p.name==='ポポンちゃん'?'波蓬':p.name;
function portraitLabel(page,p){
  if(page.sourceId)return page.title+' · '+portraitName(page,p);
  if(page.album!=='world'&&!p.toy&&!p.pet)return p.name;
  if(p.id==='dolly'||(p.toy&&['玩偶','小人玩偶'].includes(p.name)))return page.title+'篇';
  if(p.id==='wagon-doll')return '车上玩偶';
  if(p.id==='baby')return '蜡娃娃';
  if(p.toy||p.pet)return p.name.replace(/^(玩偶|小狗|小鸭|小猫)(?=.)/,'');
  return p.name;
}

function portrait(row,page,doll,scan,signal){
  const figure=document.createElement('figure'),play=document.createElement('a'),read=document.createElement('a');
  const href=pageHref(page,doll),label=page.title+'篇 · '+portraitName(page,doll);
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
      stage(canvas,coveredScan(page,img),page,portraitScene(page,byId(page,page.id)));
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
    const scan=image.decode().then(()=>coveredScan(page,image));
    for(const p of page.pieces){
      const row=rows[portraitGroup(p,page)];
      if(row)portrait(row,page,p,scan,signal);
    }
  }
  for(const row of Object.values(rows))if(!row.childElementCount)row.parentElement.remove();
}
