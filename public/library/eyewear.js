// Collection dimensions belong in the image records. Values here fit the stylised head.
export const eyewear = [
  ['round','glasses','圆框','基础框型','细圆框，弧形鼻桥。'],
  ['oval','glasses-oval','椭圆框','基础框型','横向舒展的椭圆镜圈。'],
  ['square','glasses-square','圆角方框','基础框型','平直上缘和圆角过渡。'],
  ['aviator','glasses-aviator','飞行员镜 · Aviator','1937 年推出，二战后进入大众时尚，1980 年代再度流行','以 Ray-Ban RB3025 为例，双梁连接两片向外下方延伸的水滴镜片。'],
  ['wayfarer','glasses-wayfarer','旅行者 · Wayfarer','1952 年设计，1950 至 1960 年代流行，1980 年代复兴','厚板材向下收窄，外角有铆钉。参考影像为约 1983 年的 Wayfarer II。'],
  ['clubmaster','glasses-clubmaster','眉线镜 · Clubmaster','眉线框始于 1947 年，盛行于 1950 至 1960 年代，1980 年代复兴','粗眉与细金属下缘分色。1947 年指眉线结构的起源，图示为后来推出的 Clubmaster。'],
  ['lemtosh','glasses-lemtosh','钥匙孔桥 · LEMTOSH','1950 年代的经典款，延续至今','以 MOSCOT LEMTOSH 为例，圆方过渡的板材镜圈之间留有钥匙孔形开口。'],
  ['cat-eye','glasses-cat-eye','猫眼镜 · Harlequin','1930 年代末已上市，1950 至 1960 年代盛行','向上挑起的外角和弧形下缘。藏品为同类上挑镜架，未署设计师姓名。'],
  ['cable','glasses-cable','卷耳细圆镜','1920 至 1930 年代流行','金色细框配马鞍桥，镜腿末端向耳后回卷。参考藏品装有一体式双焦镜片。'],
  ['monocle','monocle','单片眼镜 · Monocle','19 世纪欧洲流行，参考实物约制于 1930 年','Dixey 金色镜圈后设支托，镜片与睫毛之间留有空隙。原件配黑绳。模型将绳圈穿过外侧吊环，经颈后绕回胸前成环。金属链为搭配选项。'],
  ['snow','inuit-snow-goggles','因纽特雪镜 · 图勒文化','约公元 800 至 1200 年（藏品断代）','以大都会艺术博物馆图勒文化藏品为据。海象牙镜体通宽 12.7 厘米、高 2.9 厘米，狭缝透空，边缘刻有双线与分叉纹。背部曲率和可选系带为佩戴推演。']
].map(([shape,id,label,era,description],i)=>({shape,id,label,era,description,record:i<3?null:'WW-EYE-'+shape.toUpperCase()}));

export const frameShapes=eyewear.map(({shape,label})=>[shape,label]);
export const frameColors=['#48302c','#252731','#9c4346','#b08a48','#8b989d','#225860','#cca071'];
export const lensColors=['#95b5ca','#353541','#754733','#40594a','#b97784'];
export const glassesDefaults={
  frameShape:'round',frameColor:'#48302c',lensColor:'#95b5ca',frameSize:1,frameThickness:.005,
  glassesHeight:0,lensOpacity:.06,lensAspect:1,bridgeWidth:.05,bridgeRise:.014,frameTilt:6,
  temples:'on',templeRadius:.005,earHook:.056,earGrip:.003,nosePad:.012,browColor:'#272326',
  monocleSide:'right',retainer:'cord',cordLength:.36,cordColor:'#151413',galleryDepth:.015,
  slitHeight:.013,snowCurve:.122,snowDepth:.019,engraving:'on',snowStrap:'off'
};
const gold='#dbb372', sun={lensColor:'#464633',lensOpacity:.94};
const variants={
  oval:{frameColor:'#225860'},square:{frameColor:'#252731'},
  aviator:{...sun,frameColor:gold,frameThickness:.003,templeRadius:.003,bridgeWidth:.035},
  wayfarer:{...sun,lensColor:'#24251a',frameColor:'#6e351c',frameThickness:.011,templeRadius:.009},
  clubmaster:{...sun,frameColor:gold,frameThickness:.0035,templeRadius:.007},
  lemtosh:{frameColor:'#131217',frameThickness:.009,templeRadius:.008},
  'cat-eye':{frameColor:'#613828',lensOpacity:0,frameThickness:.008},
  cable:{frameColor:gold,frameThickness:.0025,earHook:.085,templeRadius:.0025},
  monocle:{frameColor:gold,frameThickness:.003},
  snow:{frameColor:'#d6a266',cordColor:'#61412e'}
};
export const defaultsFor=shape=>({...glassesDefaults,...variants[shape],frameShape:shape});
export const glassesSpecs=[
  ['frameSize','整体尺寸',.86,1.12,.01,'×'],
  ['glassesHeight','佩戴高低',-.018,.018,.001,' m'],
  ['frameThickness','镜框粗细',.002,.012,.0005,' m'],
  ['lensOpacity','镜片深浅',0,.95,.01,''],
  ['lensAspect','镜片高度',.8,1.18,.01,'×'],
  ['bridgeWidth','鼻桥宽度',.03,.075,.001,' m'],
  ['bridgeRise','鼻桥拱高',.006,.032,.001,' m'],
  ['nosePad','鼻托宽度',.007,.018,.001,' m'],
  ['frameTilt','前倾角',0,12,1,'°'],
  ['templeRadius','镜腿粗细',.002,.011,.001,' m'],
  ['earGrip','耳侧内收',0,.01,.001,' m'],
  ['earHook','耳后弯长',.035,.098,.001,' m'],
  ['galleryDepth','后托深度',.008,.024,.001,' m'],
  ['cordLength','挂绳或链垂度',.14,.54,.01,' m'],
  ['slitHeight','眼缝高度',.007,.022,.001,' m'],
  ['snowCurve','贴面弧深',.08,.16,.002,' m'],
  ['snowDepth','镜体厚度',.012,.026,.001,' m']
];
export const controlsFor=shape=>{
  const snow=shape==='snow', mono=shape==='monocle';
  const colors=[['frameColor',snow?'镜体颜色':'镜框颜色',frameColors]];
  if(!snow)colors.push(['lensColor','镜片颜色',lensColors]);
  if(shape==='clubmaster')colors.push(['browColor','眉框颜色',frameColors]);
  if(snow||mono)colors.push(['cordColor',snow?'系带颜色':'挂绳颜色',frameColors]);
  const choices=snow?[['engraving','刻纹',[['on','双线分叉'],['off','素面']]],['snowStrap','系带',[['on','佩戴'],['off','不加']]]]:
    mono?[['monocleSide','佩戴侧',[['right','右眼'],['left','左眼']]],['retainer','防坠配件',[['cord','挂绳'],['chain','金属链'],['off','无']]]]:[['temples','镜脚',[['on','装配'],['off','无镜脚']]]];
  return {colors,choices,specs:glassesSpecs.filter((_,i)=>i<2||(snow?i>=14:mono?i<4||i===12||i===13:i<12))};
};
