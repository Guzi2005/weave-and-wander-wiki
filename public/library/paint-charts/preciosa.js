// PRECIOSA ORNELA，2026-12-26 核对。Rocailles 依 APRIL 2025 版的分栏，保留工艺和货号。
// 同一 Color 可见于不同 ART. No.。原卡只在组头标工艺，没有逐珠色名。
const base='/library/paint-charts/';
const site='https://www.preciosa-ornela.com/';
const downloads=site+'content/files/downloads/';
const bead={
  brand:'PRECIOSA',lang:'en',aliases:'PRECIOSA ORNELA 宝仕奥莎 捷克珠 玻璃珠',
  catalog:'https://catalog.preciosa-ornela.com/catalog-beads/',
  workshop:['珠串工坊','#/experience/beads']
};

function rocailles(page,subject,rows){
  const id='rocailles-'+page;
  return {...bead,id,title:'Seed Beads - Rocailles',model:'APRIL 2025 · p. '+page,
    workshop:['在材质实验室查看米珠','#/experience/material-lab?preset=preciosa-rocailleRH'],
    subject,aliases:bead.aliases+' 米珠 圆珠',source:site+'rocailles',
    imageSource:downloads+'catalogue/Rocailles-Sample-Cards_web.pdf#page='+page,
    product:base+'rocailles-product.jpg',chart:base+id+'.jpg',
    note:'原卡按工艺分组，未逐色命名。同一色号可对应不同货号。',
    // 原图 1241 × 1759。每组记录首行珠串的左边界和中心线，供搜索时显示原卡局部。
    colors:rows.flatMap(([x,y,art,finish,codes])=>codes.split(' ').map((code,i)=>({
      code,art,finish,sample:[x,Math.round(y+24.33*i)]
    })))
  };
}

export const preciosaCharts=[
  rocailles(2,'透明与镀银',[
    [177,460,'311 19 001','Natural Transparent','00050 10020 10050 10070 10090 10110 10140 20010 20060 20080 20420 30030 30050 30080 30100 30110 40010 50100 50120 50220 50430 50710 50150 50060 50290 50620 60000 60010 60030 60150 60100 60210 60300 80010 80060 90000 90030 90050 90070 90090 90120'],
    [433,460,'331 29 001','Transparent - Silver Lined','78102 17020 17050 17070 17090 17110 17140 27010 27060 27080 37030 37050 37080 37100 37110 47010 57100 57120 57220 57430 57710 57150 57060 57290 67000 67010 67030 67150 67100 67300 87010 87060 97000 97030 97050 97070 97090 97120'],
    [688,460,'331 39 001','Transparent - Matt','10050 20060 30050 50120 80060 90070'],
    [688,703,'331 19 001','Transparent - Rainbow','58205 11050 21060 31050 41010 51120 51430 51710 61030 61300 81060 91050 91090'],
    [688,1117,'331 19 001','Crystal - Color Lustered','58141 58142 48013 48015 48018 48025 48035 48055 48095 48042 48049'],
    [943,460,'331 29 001','Transparent - Silver Lined and Rainbow','17059 27069 37059 57129 87069 97079'],
    [943,703,'331 19 001','Transparent - Sfinx','48102 16050 26060 36050 46010 56120 56430 66030 66300 86060 96050 96090'],
    [943,1117,'331 19 001','Travertin','66209 29980 89110 99190 99110 59943 69130 69930 39000 39940 59310'],
    [177,1603,'331 19 001','Crystal - Copper Lined','68105'],
    [433,1603,'331 19 001','Crystal - Bronze Lined','68106'],
    [688,1603,'331 19 001','Crystal - Aluminum Lined','68108'],
    [943,1603,'331 19 001','Crystal - Photoluminescent Lined','68102']
  ]),
  rocailles(3,'不透明与金属色',[
    [177,339,'311 19 001','Natural Opaque','02090 32010 52240 03050 13600 13780 23020 23040 23420 23980 33000 33020 33040 33050 33060 33070 33080 33210 33220 43020 53210 53230 53240 53250 53270 53310 53410 53430 63000 63020 63030 63050 63080 63130 73420 83110 83130 93110 93140 93170 93190 93210 93300 93310'],
    [177,1530,'331 19 001','Opaque Bronze','01700 01710 01770'],
    [433,339,'331 19 001','Opaque - Color Lustered','46085 46088 46095 83111 33062 33021 63025 53233 83113 83119 83112 93192 49095'],
    [433,776,'331 19 001','Opaque - Sfinx','46102 57102 28020 38020 38050 38070 38210 38220 48020 58230 58250 58310 58410 68020 68050 68130 88110 88130 98110 98140 98170 98190 98210'],
    [433,1530,'331 19 001','Silver and Gold Plated','68303 68304'],
    [688,339,'331 19 001','Opaque - Rainbow','46205 57205 59205 24020 34020 34210 44020 54250 64050 84110 94140 94190'],
    [688,802,'331 39 001','Opaque - Matt','13600 33210 53250 83110 93140 93190'],
    [688,1142,'331 19 001','Iris','49102 59115 59135 59155 59195'],
    [688,1433,'331 19 001','Metallic, Metallic and Iris','59142 59145 59148 19102 19135 19155 19195'],
    [943,339,'331 19 001','Shell','47102 57206 47112 47113 47115 47185 46112 46113'],
    [943,680,'331 19 001','Chalk - Lustered and Terra Pearl','46381 46316 46318 46387 46389 46383 46326'],
    [943,997,'331 19 001','Metallic Terra','68805 68807 68388'],
    [943,1215,'331 19 001','Rose Solgel','07331 07332'],
    [943,1409,'331 19 001','Coraline Solgel','09351'],
    [943,1579,'331 39 001','Coraline Solgel - Matt','09351']
  ]),
  rocailles(4,'内染与哑光',[
    [177,339,'331 19 001','Crystal - Terra Lined and Sfinx','38602 38681 38683 38686 38687 38689 38694 38695 38697 38698 38625 38626 38627 38628 38617 38618 38619 38642 38649 38662 38665 38632 38636 38638 38652 38656 38653 38658 38657 38659'],
    [433,339,'331 19 001','Crystal - Terra Lined','38302 38386 38389 38394 38398 38328 38318 38342 38365 38336 38356 38358'],
    [433,874,'331 19 001','Alabaster - Terra','17886 17889 17897 17899 17828 17836 17856 17858'],
    [688,339,'331 39 001','Crystal - Terra Lined and Matt','38302 38386 38398 38336 38358'],
    [688,607,'331 19 001','Crystal - Solgel','01181 01191 01134 01161 01141'],
    [688,874,'331 19 001','Alabaster - Lustered and Terra','17383 17386 17389 17398 17325 17328 17365 17336 17356 17358'],
    [943,339,'331 19 001','Alabaster - Lustered and Terra Lined','37383 37386 37389 37398 37325 37328 37365 37336 37356 37358 37342'],
    [943,874,'331 19 001','Chalk - Sfinx and Terra','16383 16386 16389 16398 16325 16328 16365 16336 16356 16358'],
    [177,1263,'331 19 001','Crystal - Terra Metallic','18503 18586 18581 18583 18589 18598 18595 18528 18565 18536 18556 18558 18542 18549'],
    [433,1263,'331 39 001','Crystal - Terra Metallic and Matt','18503 18586 18581 18583 18589 18598 18595 18528 18565 18536 18556 18558 18542 18549'],
    [688,1263,'331 19 001','Crystal - Solgel Metallic','18181 18184 18191 18192 18123 18161 18165 18131 18134 18151 18154 18112 18113 18141'],
    [943,1263,'331 19 001','Crystal - Silver Lined and Solgel','08283 08286 08288 08289 08273 08275 08277 08225 08228 08298 08256 08258 08265 08236']
  ]),
  rocailles(5,'珠光与霓虹',[
    [177,339,'331 19 001','Chalk - Terra Pearl','16218 16228 16236 16249 16258 16286 16292 16298'],
    [433,339,'331 19 001','Chalk - Terra Pearl','16918 16928 16936 16949 16958 16986 16992 16998'],
    [688,339,'331 19 001','Alabaster - Terra Pearl','17218 17228 17236 17249 17258 17286 17292 17298'],
    [943,339,'331 19 001','Alabaster - Terra Pearl','17918 17928 17936 17949 17958 17986 17992 17998'],
    [177,680,'331 19 001','Crystal - Terra Pearl Lined','38218 38228 38236 38249 38258 38286 38292 38298'],
    [433,680,'331 19 001','Crystal - Terra Pearl Lined','38918 38928 38936 38949 38958 38986 38992 38998'],
    [688,680,'331 19 001','Crystal - Terra Pearl','08118 08128 08136 08149 08158 08186 08192 08198'],
    [943,680,'331 19 001','Crystal - Terra Pearl','08318 08328 08336 08349 08358 08386 08392 08398'],
    [177,1021,'331 19 001','Crystal - Neon Lined','08786 08789 08777 08756 08728'],
    [433,1021,'331 39 001','Crystal - Neon Lined and Matt','08786 08789 08777 08756 08728'],
    [688,1021,'331 19 001','Jet - Terra Pearl','28918 28928 28936 28958 28998'],
    [943,1021,'331 39 001','Jet - Terra Pearl and Matt','28918 28928 28936 28958 28998'],
    [177,1312,'331 19 001','Crystal - Terra Pearl Lined and Sfinx','382PI 382PA 382PS 382PC 382PY 382PP 382PG 382PB 382PV 382PD'],
    [433,1312,'331 19 001','Chalk - Metallic','16708 16786 16784 16783 16796 16798 16728 16742 16749 16765 16736 16756 16758'],
    [688,1312,'331 19 001','Crystal - Metallic Lined','68284 68283 68286 68298 68228 68236 68258'],
    [943,1312,'331 19 001','Crystal - Metallic Lined and Rainbow','68484 68483 68486 68498 68428 68436 68458']
  ]),
  {...bead,id:'pressed-2444',title:'Pressed Beads',model:'CARD No. 2444',subject:'圆珠与橄榄珠',
    aliases:bead.aliases+' 压制珠 模压珠',source:site+'pressed-beads',
    imageSource:downloads+'PressedBeads-Colors.pdf#page=1',
    product:base+'pressed-product.jpg',chart:base+'pressed.png',
    legend:'ART No. 111 19 001, Rounds / 111 29 002, Olives',
    colors:[
      ['00030','Crystal'],['10110','Dark Topaz'],['50500','Light Peridot'],['20210','Alexandrite'],
      ['01000','White Opal'],['10230','Smoked Topaz'],['50520','Peridot'],['30010','Light Sapphire'],
      ['03000','Chalk White'],['18016','Tortoise'],['50120','Chrysolite'],['30030','Sapphire'],
      ['23980','Jet'],['70110','Rosaline'],['50140','Dark Chrysolite'],['30050','Dark Sapphire'],
      ['40010','Black Diamond'],['70200','Rose'],['50730','Emerald'],['30080','Cobalt Blue'],
      ['80120','Jonquille'],['71200','Pink Opal'],['50230','Olivine'],['90030','Hyacinth'],
      ['80020','Amber'],['20020','Light Amethyst'],['30330','Montana'],['90080','Siam Ruby'],
      ['10020','Light Topaz'],['20060','Amethyst'],['60010','Aquamarine'],['90110','Garnet'],
      ['10060','Topaz'],['20080','Dark Amethyst'],['60080','Capri Blue'],['70350','Fuchsia']
    ].map(([code,name])=>({code,name}))
  }
];
