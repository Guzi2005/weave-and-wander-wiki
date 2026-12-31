import {CatmullRomCurve3,Vector3} from '../public/vendor/three/build/three.module.js';

// ŠAM E–O 23/1-5, LIMIS 211140388. X and Y are points on the front view.
// The number of yarns and their depth order are modelling choices.
// Linear RGB yarn colours. Only red and ivory continue out of the terminal weave.
const red=[.59,.012,.007],ivory=[.96,.737,.48];
const dyed={
  rose:[.60,.009,.098],pink:[.89,.084,.15],scarlet:[.71,.025,.006],
  rust:[.40,.045,.009],orange:[.92,.136,.023],gold:[.84,.377,.032],
  pine:[.005,.078,.037],green:[.019,.245,.046],blue:[.031,.105,.12],
  navy:[.016,.025,.053],plum:[.205,.007,.031],straw:[.90,.58,.27]
};
const {sin,cos,PI,min,max}=Math;
const mix=(a,b,t)=>a+(b-a)*t;

// One unbroken tube per yarn. Transport the cross section along the tangent
// even where the yarn turns from a horizontal pick into a hanging tassel.
function yarn(grid,points,colour,radius,n,seed){
  const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
  const frames=path.computeFrenetFrames(n,false);
  const centres=path.getSpacedPoints(n);
  grid(7,n,(u,v,_col,j)=>{
    const point=centres[j],normal=frames.normals[j],binormal=frames.binormals[j];
    const taper=min(1,(1-v)*18+.12,v*18+.12);
    const angle=u*2*PI;
    const r=radius*taper*(1+.07*sin(55*v+seed));
    const p=point.clone().addScaledVector(normal,r*cos(angle)).addScaledVector(binormal,r*sin(angle));
    const shade=.77+.13*cos(2*angle+83*v+seed)+.10*sin(1.4*seed);
    return [p.x,p.y,p.z,0,0,colour.map(c=>c*shade)];
  });
}

// Guide curves for the bundles growing out of the lower edge. Width tapers
// independently of the lateral yarns. Each pair is [source x, source y].
const warpGuides=[
  [
    [[305,1837],[302,1856],[297,1876],[283,1898],[264,1909]],
    [[304,1844],[298,1875],[283,1908],[280,1923]],
    [[304,1849],[301,1880],[286,1907],[285,1929]],
    [[306,1851],[301,1886],[293,1914],[292,1936]],
    [[307,1841],[305,1879],[299,1906],[294,1934]],
    [[312,1840],[309,1866],[302,1898],[294,1920]]
  ],
  [
    [[418,1759],[415,1772],[406,1787],[401,1802],[397,1819]],
    [[425,1760],[421,1773],[414,1787],[405,1802],[397,1820]],
    [[429,1759],[423,1766],[421,1779],[414,1787],[409,1790]],
    [[434,1760],[429,1774],[415,1791],[402,1805],[393,1839]],
    [[439,1755],[437,1775],[432,1792],[421,1809],[400,1823],[382,1820]],
    [[441,1757],[438,1774],[433,1789],[420,1808],[402,1828],[394,1837]],
    [[445,1760],[444,1782],[441,1795],[436,1817],[426,1852]],
    [[449,1761],[448,1783],[446,1811],[444,1830],[439,1858]]
  ]
];

// Left and right free sections, in corresponding order on the two ends
// of the same transverse yarn. Each guide is read from the selvage down.
const transverse=[
  [
    ['pine',   [[294,1791],[288,1806],[281,1848],[275,1886],[269,1908]], [[324,1827],[323,1854],[316,1885],[302,1916]]],
    ['orange', [[291,1797],[285,1815],[281,1844],[269,1878],[263,1889]], [[321,1829],[318,1857],[306,1895],[291,1924]]],
    ['straw',  [[294,1799],[291,1821],[292,1844],[295,1863],[297,1888]], [[327,1828],[326,1847],[324,1868]]],
    ['plum',   [[295,1803],[288,1831],[278,1865],[266,1885]], [[316,1827],[307,1862],[287,1906],[280,1929]]],
    ['rose',   [[291,1800],[285,1828],[274,1855],[264,1876]], [[314,1823],[303,1858],[283,1902],[278,1923]]],
    ['green',  [[294,1803],[291,1837],[286,1875],[272,1904]], [[324,1833],[322,1855],[316,1881],[311,1902]]],
    ['blue',   [[298,1789],[293,1804],[290,1835],[286,1872],[278,1900]], [[318,1831],[306,1870],[295,1903],[286,1923]]],
    ['scarlet',[[294,1797],[289,1818],[288,1852],[282,1881]], [[316,1826],[312,1854],[303,1883],[289,1924]]],
    ['pink',   [[294,1803],[287,1817],[282,1845],[276,1873]], [[317,1825],[314,1856],[303,1888],[296,1913]]]
  ],
  [
    ['pine',   [[398,1708],[388,1729],[374,1768],[364,1798],[359,1814]], [[466,1727],[470,1754],[473,1800],[469,1846]]],
    ['gold',   [[396,1717],[385,1744],[380,1778],[374,1816]], [[470,1720],[475,1745],[473,1783],[472,1808],[466,1853]]],
    ['navy',   [[397,1716],[386,1746],[375,1775],[364,1818]], [[465,1729],[467,1763],[464,1813],[459,1841]]],
    ['pink',   [[394,1716],[382,1741],[370,1778],[363,1814]], [[467,1716],[472,1744],[468,1783],[472,1829]]],
    ['rose',   [[402,1726],[394,1759],[396,1782],[381,1811],[378,1826]], [[466,1734],[469,1775],[474,1814],[471,1847]]],
    ['green',  [[397,1711],[384,1739],[369,1771],[359,1817]], [[464,1737],[464,1761],[470,1800],[464,1856]]],
    ['straw',  [[405,1720],[401,1751],[410,1777],[402,1799],[398,1818]], [[468,1737],[470,1773],[471,1811],[466,1851]]],
    ['scarlet',[[396,1711],[384,1739],[372,1772],[363,1818]], [[459,1735],[454,1760],[455,1804],[451,1856]]],
    ['blue',   [[396,1711],[381,1741],[372,1777],[363,1816]], [[456,1738],[448,1770],[449,1801],[451,1844]]],
    ['plum',   [[402,1714],[393,1740],[391,1773],[380,1822]], [[461,1735],[453,1764],[455,1816],[456,1857]]]
  ]
];

export function fringe(batch,end,side,tag){
  const index=side<0?0:1;
  const guides=warpGuides[index],cross=transverse[index];
  const tip=index?1749:1824;
  const prefix='Belt_'+tag;
  batch(prefix+'_fringe','yarn',grid=>{
    const count=guides.length*4;
    for(let j=0;j<count;j++){
      const u=(j+.5)/count*2-1;
      const [x,y,z]=end(side,1,u);
      const g=Math.floor(j/4),guide=guides[g];
      const group=(j%4-1.5);
      const path=[[x,y-1,z],[x+group*.44,y+4,z+1]];
      guide.forEach(([cx,cy],i)=>{
        const t=(i+1)/guide.length;
        path.push([cx+group*1.74+1.45*sin(i*1.83+j*1.77),
          cy+4*t*sin(j*5.6),z+2.5*sin(6*t+j*.63)+t*(4+3*sin(j*2.4))]);
      });
      const white=index?[false,true,true,false,true,false,false,true][g]:[true,false,false,true,true,false][g];
      yarn(grid,path,white?ivory:red,1.35+.15*cos(j),36,j);
    }
  });

  batch(prefix+'_cross','yarn',grid=>{
    for(let j=0;j<cross.length*2;j++){
      const g=Math.floor(j/2),[colour,left,right]=cross[g];
      const row=(j+.5)/(cross.length*2)-.5;
      // The near-vertical long drop is turned edge-on. Its two exits
      // therefore span a larger height interval in this projection.
      const bridge=[];
      for(let k=0;k<=12;k++){
        const t=k/12;
        const y=(index?mix(1705,1714,t):mix(1787,1817,t))+12*row;
        const [x,yy,z]=end(side,(y-820)/(tip-820),2*t-1);
        // Meet both selvages exactly, with the hidden span on the reverse.
        const recess=min(1,k/2,(12-k)/2);
        bridge.push([x,yy,z-recess*((index?4:10)-.72*sin(PI*(t*4+j)))]);
      }
      const hang=(guide,anchor,s)=>{
        const near=index?(s>0&&g>=4)||(s<0&&[4,6,7].includes(g)):s>0;
        const order=index?(s>0?[0,-4,-3,2,10,9,-8,-5,15,0]:[-4,4,0,1,11,0,16,17,0,-2])
          :(s>0?[12,9,-4,6,11,-3,10,7,4]:[-4,4,13,-5,7,-2,-8,10,0]);
        return guide.map(([x,y],i)=>{
          const t=(i+1)/guide.length;
          const depth=mix(anchor[2],end(side,1,0)[2]+(near?16:-13)+order[g],min(1,1.8*t));
          return [x+(j%2-.5)*2.78+(1.7+1.33*t)*sin(j*2.54+i*1.75),y+5.2*t*sin(4.7*j+s),
            depth+2*cos(i+j*.98)+3*sin(t*6+g)];
        });
      };
      const path=[...hang(left,bridge[0],-1).reverse(),...bridge,...hang(right,bridge.at(-1),1)];
      yarn(grid,path,dyed[colour],2.05+.18*sin(j*4),92,2*j);
    }
  });
}
