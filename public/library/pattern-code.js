export function patternCode(id,category){
  if(typeof id!=='string')return id;
  if(category==='纹样')id=id.replace(/^WW-(LSYI|4DC)-/,'WW-PAT-$1-');
  if(/^WW-PAT-0\d\d$/.test(id)&&Number(id.slice(-3))>=1&&Number(id.slice(-3))<=80)return 'WW-PAT-HQS-2021-'+id.slice(-3);
  return id.replace(/^WW-KAMON-CREST-/,'WW-PAT-JP-KAMON-')
    .replace(/^WW-KAMON-/,'WW-PAT-JP-KAMON-')
    .replace(/^WW-PAT-JP-SAKURA-00$/,'WW-PAT-JP-KAMON-SAKURA')
    .replace(/^WW-PAT-JP-SAKURA-/,'WW-PAT-JP-KAMON-SAKURA-');
}
