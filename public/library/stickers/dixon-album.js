// Local reading order, not printed page numbers. The eight sources share one wardrobe.
export const dixon={
  key:'dixon',ipId:'peasant-costumes',ip:'Peasant Costumes of Europe',title:'欧洲乡村服饰纸偶',
  artist:'Rachel Taft Dixon',stamp:'1934',year:1934,historical:true,
  bookId:'WW-BIB-PCE-1934',book:'Peasant Costumes of Europe',original:'Paper Doll Cut-Outs',
  href:'#/research/books/stickers/peasant-costumes/dixon',
  entries:[{plate:'dixon-europe',number:1,end:8}],
  sheets:[
    ['3fb1e5c6d60f','封面 · 两位女孩与猫、鹅','girl1'],
    ['0fdd7a53caf1','人物页 · 四位女孩','girl3'],
    ['e420caf85b47','波兰与捷克斯洛伐克','pl1'],
    ['915e06b3941f','法国与保加利亚','fr1'],
    ['d66f878b9add','丹麦、瑞典与挪威','dk'],
    ['6f2542f25afd','匈牙利、罗马尼亚、希腊与奥地利','hu1'],
    ['1323a32636be','德国与荷兰','de1'],
    ['ef75b6fa6a20','西班牙、葡萄牙与意大利','es-braid']
  ].map(([key,title,piece],i)=>({id:'WW-PD-'+key.toUpperCase(),title,piece,
    src:'/assets/research/paper-dolls/'+key+'.webp',x:i%2*920,y:Math.floor(i/2)*588,
    width:920,height:i===0?587:i===6?468:584}))
};
