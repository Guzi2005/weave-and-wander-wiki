// 邵卓尔、张毅《丝绸》2019(4)。按图版左上角起读，纬向自上而下。
// 图 14 的经纬色序回文，翻转纬序时需同步翻转平纹起点。
const traditional='BWBWBWBBWBWBWB';
const modernWarp='BBWBWBWBWKKWKKWBWBWBWBBBBWBWBWBWBWWWWBWBWBWBWBB';
const modernWeft='BBBWBWBWBWKKWKKWBWBWBWBBBBWBWBWBWBWBWWBWBWBWBWBWB';
const four='BWBWBWBWBBWBWBWBWB';
const well='GGWW'+four+'WWGGRW'+four+'WR';
const colors={B:'#263351',W:'#f2eee2',K:'#181720',G:'#338675',R:'#a74a56'};
function runs(seq,blue){
  return seq.match(/(.)\1*/g).map(s=>({color:s[0]==='B'&&blue||colors[s[0]],width:s.length}));
}
// 图 17 相邻两列、两行同相，不能直接套用 2 × 2 平纹。
const phase=(n,index)=>Array.from({length:n},(_,i)=>(i+Number(i>=index))%2);
export const nantong=[
  {key:'three',name:'三根头',grade:'A',figure:15,plate:9,location:'表 1、2、3，图 10、14、15',
    warp:traditional,ends:21.9,picks:22.9,tex:[49.6,44.9],shrink:[15.9,9.25],
    frame:[1041,897,118.68,354.86,.02475,0,78.26,106.49],tiles:3,rows:3,
    note:'蓝白相间，中央连排两根蓝纱。图 15 的三横、三纵交替与图 14 一致，试样横带间距略大，横纵两向的白线粗细有别。'},
  {key:'modern',name:'新式',grade:'A',figure:19,plate:11,location:'表 3、图 16、17、18、19',
    warp:modernWarp,weft:modernWeft,ends:22,picks:22,tex:[33.1,38.5],shrink:[13.2,14.8],
    blue:'#42618c',frame:[517,705,186.5,355.2,.0015,-.0165,267.28,223.44],tiles:2,rows:2,
    note:'图 17 从左上起第 35、36 经同穿，第 37、38 纬同提。图 19 的竖向深色双线与白带间距接近图 18，横向深色带更突出。试样中横带的间距与配色图有出入。'},
  {key:'four',name:'四根头',grade:'C',figure:8,plate:6,location:'图 8、第 2.5 节',
    warp:four,frame:[442,765,100,97,-.17,.10,123,68],tiles:3,rows:2,
    note:'原布每格四道浅纹。沿用三根头的双蓝换向，两侧各添一组蓝白纱，推得 18 根。图 8 是折叠原布，不能验证这一穿法。'},
  {key:'well',name:'井字',grade:'D',figure:7,plate:5,location:'图 7',
    warp:well,frame:[454,696,105,495,.42,-.24,194,95],tiles:2,rows:1,
    note:'图 7 的绿、红细线围成井字，白地中可见蓝色短条。色带宽度和内部条数按外观试排，折痕处仅比较配色。'},
  {key:'parameter',name:'织造参数变体',grade:'C',figure:20,plate:2,location:'图 14、20',
    warp:traditional,ends:21.9,picks:19,frame:[771,357,106,66,.0,.0015,84.29,97.75],tiles:3,rows:3,
    note:'图 20 的白色横条较短，纵向格距拉长。沿用三根头色序，以降低纬密模拟格距变化。19 根/cm 为试设值，无法据照片确定实际调整项。'},
  {key:'weft',name:'纬材变体',grade:'C',figure:21,plate:3,location:'图 14、21',
    warp:traditional,frame:[466,459,182.7,49,0,.003,102,108],tiles:3,rows:4,
    note:'沿用三根头，试以灰白、浅蓝纬线表现混色。图 21 的彩点沿纬向散布，粗节使浅色浮点时长时短。等粗纱只能比较底纹。'}
].map(row=>{
  const modern=row.key==='modern';
  const threading=modern?phase(47,35):[0,1];
  const treadling=modern?phase(49,37).map(i=>1<<i):[1,2];
  const weft=runs(row.weft||row.warp,row.blue);
  if(row.key==='weft')for(const b of weft)b.color=b.color===colors.B?'#50627b':'#d6d5cc';
  return {...row,region:'320600',title:'南通芦扉花 · '+row.name,photo:'nantong-'+row.plate+'.jpg',
    warp:runs(row.warp,row.blue),weft,
    draft:{shafts:2,threading,tieup:[1,2],treadling,ends:row.ends||21.9,picks:row.picks||22.9,unit:'cm'}};
});
