import {validateProject} from './weave.js';

// 邓璐瑶等，《产业用纺织品》2024(5)，图 4、5 及表 2。由上至下读取图版。
// The straight lift plans are a reconstruction, not a recorded loom setup.

const blue='#324989',white='#f7f5ee',red='#b72f42';
const runs=s=>s.match(/B+|W+/g).map(run=>({width:run.length,color:run[0]==='B'?blue:white}));
const repeats=(counts,a,b)=>counts.flatMap((n,i)=>Array(n).fill(i%2?b:a).flat());
const band=(color,width)=>({color,width});
const common={version:1,linked:false,mirror:false,weave:'twill',texture:.24,scale:1,palette:0};
// Photo-based trial counts, not measurements. Repeat enough units to compare the field.
const yarns={B:'#334271',W:'#eeeae1',R:'#a54056',C:'#779bbb',N:'#283055'};
const bands=seq=>seq.split(' ').map(s=>band(yarns[s[0]],Number(s.slice(1))));
const jiaxing=[
  ['willow','柳条纹布','2b','B30 W2','C32',10],
  ['bamboo','竹条纹布','2d','B14 R2 B14 C2 B2 W2 B2 C2','B40',5],
  ['silver','银线格','4b','B10 W2','B10 W2',30],
  ['rice','米通纹','4d','N10 C2 W2 C2','N10 C2 W2 C2',13],
  ['tricolor','蓝白红大格','7b','B12 C4 B6 R2 W2 C4 B2 C6','B12 C4 B6 R2 W2 C4 B2 C6',5],
  ['redcheck','红白大格','7c','R40 W64','R56 W48',1]
].map(([key,title,figure,x,y,tiles])=>({
  key,title:'嘉兴土布 · '+title,figure,tiles,warp:bands(x),weft:bands(y),
  draft:{shafts:2,threading:[0,1],tieup:[1,2],treadling:[1,2],ends:20,picks:20,unit:'cm'}
}));
export const ballFlowers=[
  {key:'pointed',title:'皮球花 · 纬山形斜纹',figure:4,
    warp:runs('BWWBBBBWWBBWWBBBBWWBBWWWWBBWWBBBBWWBBWWBBWWB'+
      'BWWBBBBWWBBWWBBWWBBWWBBWWBBWWBBWWBBWWBBBBWWB'+
      'BWWBBWWBBWWBBWWWWBBWWBBBBWWBBWWWWBBWWBBBBWWB'),
    weft:[band(red,140)],
    draft:{shafts:4,threading:[0,1,2,3],tieup:[1,2,4,8],
      treadling:repeats([3,3,3,3,10,3,3,3,4],[9,12,9,3],[6,12,6,3]),ends:22.5,picks:23.5,unit:'cm'}},
  {key:'broken',title:'皮球花 · 破斜纹',figure:5,
    warp:[band(blue,164),band(blue,164)],weft:[band(white,180),band(white,180)],
    draft:{shafts:8,threading:repeats([5,5,5,8,10,16,10,8,5,5,5],[0,1,2,3],[4,5,6,7]),
      tieup:[1,2,4,8,16,32,64,128],
      treadling:repeats([4,5,6,8,12,20,12,8,6,5,4],
        [0x4d,0x2b,0x17,0x8e],[0x74,0xb2,0xd1,0xe8]),ends:45.5,picks:43,unit:'cm'}},
  ...jiaxing
].map(r=>({...r,id:'WW-PAT-CN-JIANGNAN-'+(r.tiles?'JIAXING-':'BALL-')+r.key.toUpperCase(),preset:'ball-'+r.key,cover:'/assets/patterns/jiangnan/'+r.key+'.webp'}));

export function fromBallFlower(key){
  const row=ballFlowers.find(r=>r.preset===key);
  if(!row)throw Error('未知皮球花织样');
  return validateProject({...common,weave:row.tiles?'plain':'twill',name:row.title,warp:row.warp,weft:row.weft,draft:row.draft,origin:'folio:'+key});
}
