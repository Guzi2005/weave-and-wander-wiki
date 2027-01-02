// Seam from left to right in the cutout's unrotated local coordinates.
// Everything above it overlaps the doll. The underside and loose ends stay behind.
// Each wearer has an independent [x,y,angle?] in sheet space.
const hats={
  'egypt/turban':['-4 94Q65 58 128 105Q166 128 182 197L197 269'],
  'china/wig':['-4 300L118 300L118 194C126 115 216 164 213 225L213 302L307 302'],
  'india/turban':['-4 284Q18 220 81 176Q145 203 178 254L181 295'],
  'scotland/bonnet':['-4 102Q89 152 195 153'],
  'mckim-japan/hat':['-4 45L38 48Q81 46 102 116L146 134'],
  'mckim-balkans/scarf':['-4 159L32 158L35 47Q76 55 100 84L103 155L157 155'],
  'lands-selma/bonnet':['-4 70C24 44 63 25 111 64',{selma:[301,427]}],
  'lands-selma/cap':['-4 92L17 90Q45 4 106 68',{selma:[301,418]}],
  'lands-selma/blue':['-4 57Q47 32 106 52',{selma:[305,415]}],
  'lands-manuel/white':['-4 31Q29 14 57 31'],
  'lands-manuel/yellow':['-4 40Q41 34 92 18',{manuel:[153,210,7]}],
  'lands-manuel/hat':['-4 50L14 33Q31 26 68 11',{manuel:[168,215,6]}],
  'lands-eileen/red':['-4 79L26 73Q66 16 87 35L120 62',{eileen:[279,394]}],
  'lands-eileen/white':['-4 66Q50 55 122 61'],
  'lands-eileen/yellow':['-4 107L26 83Q33 48 102 62L144 94',{eileen:[257,383]}],
  'lands-eileen/tinyhat':['-4 55L15 49Q30 13 45 44L64 55'],
  'lands-angelo/straw':['-4 30Q35 23 66 32',{angelo:[170,212]}],
  'lands-angelo/navy':['-4 40Q21 18 43 5',{angelo:[180,210,9]}],
  'lands-angelo/feather':['-4 48L10 33Q31 25 49 16',{angelo:[178,213]}],
  'lands-angelo/rim':['-4 35Q36 17 79 6',{angelo:[164,218,5]}],
  'lands-sonia/braid':['-4 82L24 82L21 30Q33 17 44 32L40 82L63 82',{sonia:[139,202,-10]}],
  'lands-sonia/scarf':['-4 38L12 48L18 48L20 77L34 77L31 48L38 43L53 37',{sonia:[144,204,-14]}],
  'lands-franz/hat':['-4 40Q28 31 57 5',{franz:[148,193]}],
  'lands-franz/green':['-4 43Q22 28 54 39'],
  'lands-franz/cap':['-4 26Q22 14 55 24'],
  'lands-keith/beige':['-4 60C15 39 74 38 100 58',{keith:[218,279]}],
  'lands-keith/feather':['-4 66L16 61Q55 19 97 40',{keith:[214,282]}],
  'lands-sigrid/brown':['-4 50L13 44Q34 12 62 21',{sigrid:[160,199,6]}],
  'lands-sigrid/bonnet':['-4 62L11 62L13 29Q22 17 43 21L49 62L62 62',{sigrid:[164,205]}],
  'lands-sigrid/ribbon':['-4 35Q32 12 82 31',{sigrid:[153,205]}],
  'lands-cecile/hat':['-4 52Q19 35 63 38',{cecile:[126,166,5]}],
  'lands-cecile/cap':['-4 42Q28 12 58 12',{cecile:[128,184]}],
  'lands-cecile/white':['-4 32L22 21Q48 10 88 18',{cecile:[112,190]}],
  'lands-mina/blue':['-4 55L12 55L11 20Q27 16 42 17',{mina:[115,203,23]}],
  'lands-mina/white':['-4 27Q18 4 48 25',{mina:[113,201,16]}],
  'lands-mina/hat':['-4 32Q17 15 45 22'],
  'lands-mina/cap':['-4 21Q21 14 42 18'],
  'lands-carlotta/bonnet':['-4 31Q20 10 55 27'],
  'lands-carlotta/bow':['-4 65L7 65L10 30Q26 19 46 31L50 65L60 65',{carlotta:[121,169]}],
  'lands-carlotta/cap':['-4 40Q20 12 52 36'],
  'norske-sogn/white':['-4 44L12 33C14 12 46 11 51 34L67 44',{girl:[281,13]}],
  'norske-sogn/green':['-4 30Q22 -9 52 28'],
  'norske-sogn/red':['-4 27Q20 -8 45 26'],
  'norske-sogn/gold':['-4 48L13 48L17 21Q28 8 42 23L45 48L61 48'],
  'norske-sogn/black':['-4 22L8 18Q21 -3 35 17L47 22'],
  'norske-setesdal/red':['-4 29Q20 -5 46 28'],
  'norske-setesdal/orange':['-4 23Q17 10 39 21',{girl:[293,17]}],
  'norske-setesdal/purple':['-4 27Q22 9 49 24',{girl:[288,16]}],
  'norske-setesdal/dark':['-4 29Q26 3 56 27'],
  'norske-setesdal/cap':['-4 50L12 46C12 24 48 22 49 45L63 49',{girl:[282,3]}],
  'norske-vest/crown':['-4 45Q24 19 56 45',{girl:[225,-9]}],
  'norske-vest/cap':['-4 24Q20 -1 47 24',{girl:[230,9]}],
  'norske-vest/bluecap':['-4 20Q15 -4 36 20'],
  'norske-vest/ribbon':['-4 19Q17 -2 37 18'],
  'norske-vest/white':['-4 19L11 21Q27 10 43 21L58 19',{girl:[224,7]}],
  'bunad/black':['-4 30C5 7 37 7 48 30',{left:[34,87],right:[549,85]}],
  'bunad/blue':['-4 29C5 8 36 9 49 27',{left:[34,87],right:[548,85]}],
  'bunad/red':['-4 23Q18 5 53 22',{left:[31,86],right:[547,84]}],
  'bunad/bows':['-4 29Q19 5 55 22',{left:[30,85],right:[546,84]}],
  'popon/beret':['-4 39Q40 20 93 31'],
  'dixon-europe/de1-hat':['-4 58Q50 61 124 30'],
  'dixon-europe/es-hat':['-4 57L9 54L16 64L8 96L58 96L48 64L56 48L68 51',{girl1:[121,57,-10],girl2:[736,55],girl3:[998,63],girl4:[1177,104,14],girl5:[1531,105,-12],girl6:[1726,69]}],
  'vanderpool/bonnet':['-4 153L30 153L37 85L22 60Q47 10 83 42L85 79L101 153L126 153'],
  'marit/white':['-4 99L29 99L29 55L21 42Q30 4 66 32L56 58L58 99L90 99'],
  'twins/lace':['-4 56L32 51Q70 5 112 61L151 85',{sister:[375,616,-16]}],
  'twins/straw':['-4 38L46 53Q64 33 108 94L153 125',{brother:[553,592,-39]}],
  'twins/round':['-4 71L43 60Q81 17 110 77L149 96',{brother:[555,595,-10]}],
  'twins/cap':['-4 41Q44 27 101 61',{brother:[581,610,-12]}],
  'twins/ribbon':['-4 42L40 48Q68 27 100 77L136 91',{sister:[376,607,-13]}],
  'twins/flower':['-4 50L46 34Q79 28 129 77L168 80',{sister:[382,602,-24]}],
  'twins/bonnet':['-4 115L56 92Q67 48 88 57L162 29',{sister:[365,589,31]}],
  'twins/pink':[null,{sister:[382,566,32]}],
  'twins/daisy':['-4 106L39 74Q56 40 116 29L152 24',{sister:[362,592,26]}],
  'twins/sailor-hat':['-4 21L33 42Q56 27 91 83L124 100',{brother:[569,592,-47]}],
  'guests/bonnet':[null,{child:[548,158,48]}],
  'guests/lace':['-4 76L43 67Q65 33 113 86L166 102',{right:[634,736,-20]}],
  'grandparents/ribbon':['-4 30L42 23L71 32L89 108L135 135',{lady:[570,206,0]}],
  'lands-matsue/hat':['-4 170Q98 77 232 98',{matsue:[568,962]}],
  'lands-sonia/pinkhat':[null,{sonia:[128,195,-14]}],
  'lands-sonia/hat':[null,{sonia:[140,199,-5]}],
  'dixon-europe/no1-hat':[null,{girl1:[94,38,36],girl2:[712,24,38],girl3:[969,42,36],girl4:[1146,83,46],girl5:[1508,82,30],girl6:[1703,50,36]}],
};

export function applyHatFittings(page){
  for(const hat of page.pieces){
    if(hat.kind!=='head')continue;
    const spec=hats[page.id+'/'+hat.id];
    if(!spec)continue;
    const [seam,placements]=spec;
    if(seam){
      const [x,y,w]=hat.box;
      const path='M-4 -4L'+seam+'L'+(w+4)+' -4Z';
      hat.front=path.replace(/(-?\d+) (-?\d+)/g,(_,u,v)=>(x+Number(u))+' '+(y+Number(v)));
    }
    for(const [id,[x,y,angle]] of Object.entries(placements??{})){
      const target=hat.owner===id?hat:hat.fits[id];
      target.fit=[x,y,1,1];
      if(angle)target.angle=angle;
      else delete target.angle;
    }
  }
}
