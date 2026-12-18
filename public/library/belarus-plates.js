export const belarusAlbum={
  id:'by-ornaments',title:'白俄罗斯纹样字母表',native:'Азбука беларускага арнаменту',
  cover:'/assets/patterns/belarus/classic_0_0.png'
};
export const plateSources=[
  ['SYMBAL.BY · SMB28 原题与次序','https://symbalby.com/28-torba-tekstylnaja-azbuka-bielaruskaha-arnamientu-bielaja/'],
  ['Тузін Гітоў · Shuma 纹样库发布报道（2014）','https://tuzin.byculture.org/article/1055/bols-cym-muzyka-shuma-pradstavila-biblijateku.html'],
  ['Elena Gapova · Digital Icons 第 17 期，图 7','https://digitalicons.org/wp-content/uploads/2017/06/DI17_4_Gapova.pdf#page=14']
];
// Published order, not a classification of historical textiles. The last
// column keeps old saved projects discoverable by their workshop labels.
export const belarusPlates=[
  ['Агонь','火','八角焰花'],['Багацце','财富','丰穗星花'],['Вясна','春天','春日回菱'],['Душа','灵魂','回廊之菱'],
  ['Жыццё','生命','回旋生命纹'],['Зямля','大地','四方田花'],['Краса','美','梳齿菱花'],['Маладосць','青春','双菱光芒'],
  ['Насенне','种子','种子织格'],['Продкі','祖先','祖辈编结'],['Росквіт','繁荣','繁花网格'],['Сонца','太阳','四向太阳'],
  ['Сям’я','家庭','家族联菱'],['Ураджай','收成','丰收连结'],['Чысціня','纯洁','四菱净纹'],['Энергія','能量','菱心织带']
].map(([native,title,alias],i)=>{
  const stamp='classic_'+Math.floor(i/4)+'_'+i%4;
  return {id:'by-ornament-'+String(i+1).padStart(2,'0'),kind:'motifs',stamp,native,title,alias,
    cover:'/assets/patterns/belarus/'+stamp+'.png',number:i+1};
});
