import records from './tumenas-limis.json' with {type:'json'};

// Tumėnas (2002), printed pp. 242, 248–250. The current museum photographs are independent works.
const concordance=[
  ['ČDM E 1193','彩照 IV/4',249,'挑织带'],
  ['ČDM E 1112','彩照 IV/9',249,'多纹挑织带'],
  ['ŠAM E–O 230','彩照 IV/11–12',249,'多纹挑织带'],
  ['ŠM LM 614','彩照 V/4',249,'文字织带'],
  ['ŠAM E–O 209','彩照 V/7',249,'文字挑织带'],
  ['LNDM LA 280','彩照 VI/2',249,'挑织带'],
  ['LNDM LA 1924','彩照 VI/4',249,'挑织带'],
  ['LNDM LA 823','彩照 VI/6',249,'挑织带'],
  ['LNDM LA 603','彩照 VI/9',250,'挑织带'],
  ['LNM EMO 380','彩照 VII/2',250,'挑织带'],
  ['ŠAM E–O 200','彩照 IX/13',250,'挑织带样片'],
  ['ŠAM E–O 208','彩照 IX/14',250,'挑织带'],
  ['ŠAM E–O 206','彩照 IX/15',250,'挑织带'],
  ['ŠAM E–O 170','彩照 IX/16',250,'挑织带'],
  ['LNDM LA 2272','表 IV/5',242,'挑织带'],
  ['LNDM LA 810','表 IV/7',242,'挑织带'],
  ['LNDM LA 1421','表 IV/8',242,'挑织带'],
  ['ČDM Ea 952','彩照 IV/10',249,'多纹挑织带','原书记 NMKČDM LA 1438。LIMIS 以 LA 1438 可检得此件，地点与年代相合，现行馆藏号为 ČDM Ea 952，旧号关系待核。'],
  ['LNDM LA 1846','图 32/4',248,'挑织带','原书图录列 LA 1846。馆图的菱形内芯和两侧纹路与印页 203 的图 32/4 不符，暂存疑。']
];
const byNumber=new Map(records.map(r=>[r.inventoryNo,r]));
export const sashGallery=concordance.map(([number,figure,page,title,uncertain])=>{
  const record=byNumber.get(number);
  const tags=['立陶宛','织带'];
  if(record.techniques?.some(t=>t.title==='rinktinis audimas'))tags.push('挑织');
  for(const m of record.materials||[]){
    const material={'lininiai siūlai':'亚麻','vilnoniai siūlai':'羊毛','naminės vilnos siūlai':'羊毛','medvilniniai siūlai':'棉','vilna':'羊毛','medvilnė (audinys)':'棉','metalo siūlai':'金属线'}[m.title];
    if(material)tags.push(material);
  }
  const locators=[{figure,page}];
  if(number==='ŠAM E–O 230')locators.push({figure:'表 V/2',page:242});
  return {record,title,type:'织带',tags:[...new Set(tags)],sash:{locators,uncertain},accessed:'2027-01-01'};
});
