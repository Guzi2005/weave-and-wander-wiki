import {parseUnit} from './unit.js';
// A receiving tab owns a snapshot. No shared mutable shelf entry or URL payload.
const key='ww.pattern.transfer';
export function sendUnit(app,input){
  const data=JSON.stringify(parseUnit(input));
  const tab=window.open('about:blank','_blank');
  if(!tab)throw Error('请允许本站打开新标签页');
  try{
    tab.opener=null;
    tab.sessionStorage.setItem(key,data);
    tab.location.replace(location.href.split('#')[0]+'#/experience/'+app+'?preset=unit');
  }catch(error){tab.close();throw error}
}
export function receivedUnit(){
  const data=sessionStorage.getItem(key);
  if(!data)throw Error('本页没有收到纹样单元，请从纹样编辑器重新发送');
  return parseUnit(JSON.parse(data));
}
