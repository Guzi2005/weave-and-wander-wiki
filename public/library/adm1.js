import russia from './russia-directory.json' with {type:'json'};
import poland from './poland-directory.json' with {type:'json'};
import belarus from './belarus-directory.json' with {type:'json'};

export const adminCountries={
  '643':{name:'俄罗斯',key:'russia',type:'联邦主体',rows:russia},
  '616':{name:'波兰',key:'poland',type:'省',rows:poland},
  '112':{name:'白俄罗斯',key:'belarus',type:'州与直辖市',rows:belarus}
};
export function divisionType(country,row){
  if(country.key==='belarus')return row.id==='BY-HM'?'直辖市':'州';
  return country.type;
}
export function divisionHref(code,row){
  return '#/region/world-'+code+'/adm1/'+row.id.toLowerCase();
}
