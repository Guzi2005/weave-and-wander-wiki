import rows from './polskie-stroje.json' with {type:'json'};

const host='https://www.toybytoy.com';
const guide=host+'/doll/Polish_dolls_in_national_costumes';
const accessed='2027-01-01';
const series='Polskie Stroje Ludowe';
const communities={3:'库尔皮人',6:'波兹南班贝格人',16:'卡舒比人',18:'莱姆科人',44:'库尔皮人',45:'拉索维亚克人'};
const cite=(title,url)=>({site:'ToyByToy',title,url,accessed,language:'ru'});

// 总目图版按期号排列，2 至 49 期两款一图。订阅赠品没有期号。
export function polishDolls(){
  return rows.map(([name,region,article,translation,photo,width,height],index)=>{
    const gift=!name,n=gift?null:index+1;
    const key=gift?'gift':String(n),model=gift?'订户赠品':'第 '+n+' 期';
    const gender=[21,29,36,41].includes(n)?'男装':'女装';
    const title=gift?'波兰新娘人偶':(n===49?'别尔什昌卡':region)+gender;
    const url=article?host+'/doll/'+article:guide;
    // 2012-02-15 创刊，隔周三出版，第 50 期为 2014-01-01。只著录年。
    const year=gift?undefined:n<=23?'2012':n<=49?'2013':'2014';
    const catalog={id:'polskie-stroje',publisher:'De Agostini · 波兰民族服饰',country:'波兰',
      series,year,style:title,numberLabel:gift?'发行方式':'原刊期号',regions:['波兰'],url:guide,
      ethnicities:communities[n]?[communities[n]]:[],
      tags:gift?['婚服','订户赠品']:['随刊人偶','民族服饰',gender]};
    const citations=[cite('波兰民族服饰人偶 · '+(gift?'订户赠品图注':'发行说明与第 '+n+' 期图版')+' · 未见开放许可',guide)];
    if(article)citations.push(cite('第 '+n+' 期 · '+name+' · 服饰说明',url));
    if(translation)citations.push(cite('第 '+n+' 期 · 俄译资料',host+'/doll/'+translation));
    return {
      id:'WW-CAT-SET-PSL-'+key.toUpperCase().padStart(3,'0'),title,names:name?[{lang:'pl',text:name}]:[],
      category:'图像',record_type:'object',collection_id:'doll-catalogs',status:'已整理',revision:1,
      observations:[],tagIds:['representation-2'],culture:{text:region},date_text:year,
      museumObject:{topic:'dolls',dollKind:'costume',type:gift?'订户赠品':'随刊人偶',catalog,model,
        material:'瓷',dimensions:gift?'高约 30 厘米':'高约 19 厘米',
        cultureBasis:n===49?'原文仅推测来自别尔斯科－比亚瓦，未确定具体地点。':undefined},
      source:{site:'ToyByToy',website_id:'toybytoy',title:'Польские куклы в народных костюмах · '+(name||'Кукла-невеста'),
        url,year,language:'ru',country:'波兰',accessed},citations,
      media:[{role:'source',title:model+' · '+title,width,height,
        path:'/assets/research/polskie-stroje/'+key+'.webp',originalUrl:host+photo,
        credit:'De Agostini · ToyByToy 图录节选，未见开放许可'}]
    };
  });
}
