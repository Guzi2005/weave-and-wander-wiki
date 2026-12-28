// Image IDs follow Carol Wang's home page, followed by three detail pages.
// Names in the last two columns are glossary entries, never provenance tags.
export const basics=[
  [15,'四耳酢浆草结','cloverleaf/#howto4','4 Cloverleaf Knot','几帳結び','생쪽매듭'],
  [4,'六耳团锦结','cloverleaf/#howto6','6 Cloverleaf Knot / Round Brocade Knot'],
  [2,'纽扣结','button/#howto1','Chinese Button Knot','玉結び','연봉매듭'],
  [0,'双联结','connection/#howto2','Double Connection Knot','双聯結び','도래매듭'],
  [1,'双钱结','coin/howto2/','Double Coin Knot','淡路結び','날개매듭'],
  [14,'万字结','overhand/sauvastika/','Sauvastika Knot','総角結び','잠자리매듭'],
  [3,'十字结','cross/','Cross Knot','叶結び','정자매듭'],
  [11,'平结','square/','Square Knot','平結び','평매듭'],
  [13,'藻井结','overhand/ceiling/','Plafond Knot','国結び','안경매듭'],
  [8,'二回盘长结','mystic/','2 × 2 Mystic Knot','玉房結び','국화매듭'],
  [5,'吉祥结','luck/','Good Luck Knot','菊結び','동심결매듭']
];
export const more=[
  [6,'星辰结','stellar/','Stellar Knots','星形結び'],
  [7,'宝结','bao/','Treasure Knots','宝結','매화매듭'],
  [9,'花箍结','#knots','Braided Knots'],
  [10,'单结变化','overhand/','Overhand Knots'],
  [12,'连续结','sennit/','Sennits / Knot Chains']
];

export const knotTypes=[...basics,...more].map(([number,title,path,...names])=>({
  id:'ck-'+number,title,path,names,number,basic:basics.some(([n])=>n===number),
  parent:'chinese-knotting',regions:['world-156'],ethnicities:[],
  aliases:names,cover:'/library/ich/ck-'+number+'.webp'
}));
