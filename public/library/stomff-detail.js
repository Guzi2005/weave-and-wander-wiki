export const princeId='WW-RO-STOMFF-2065';
const site='https://cartipostale.cimec.ro/Detaliu.php?id=2065';
export function princeMetadata(row){
  const fields=[
    ['类型','单色摄影明信片'],['主题所属国','<a href="#/region/world-642">罗马尼亚</a>'],
    ['人物','尼古拉王子（Prințul Nicolae，1903–1978）'],['出版','Editura C. Sfetea，布加勒斯特（București）'],
    ['印号','34'],['目录号','<a href="'+site+'" target="_blank" rel="noreferrer">2065 ↗</a>'],
    ['目录本','未寄发，背印 Colecția A. Brand, Sinaia'],['摄影者、时间及地点','未详'],
    ['目录','<a href="#/research/websites/entries/stomff">安德烈·什托姆夫明信片集</a>'],
    ['维护机构','<a href="#/research/institutions/entries/inp-romania">罗马尼亚国家遗产研究所</a>']
  ];
  return '<dl class="ich-facts ap-entry-metadata ap-sampler-facts sfb-meta" data-toc-title="著录项">'+fields.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+row+'</dl>';
}
export function princeNotes(item){
  const refs=[site,...(item.record.citations||[]).map(c=>c.url)];
  const cite=i=>{
    const href=/^https:\/\//.test(refs[i-1])?refs[i-1].replaceAll('&','&amp;').replaceAll('"','&quot;'):site;
    return '<sup><a href="'+href+'" target="_blank" rel="noreferrer">['+i+']</a></sup>';
  };
  return `<section class="ap-detail-section" data-ai-section="${item.id}:edition"><h2>肖像与版本</h2>
    <p>目录记载，尼古拉是斐迪南一世与玛丽亚王后的次子。照片中的他戴白色 cușmă，穿黑色外套、白衬衫和白色传统皮鞋（opinci），双手搭在长杖上。${cite(1)}</p>
    <p>供图左下的 34、出版印记和人物姿势与目录正面相合，但左上未见目录本的题名。另一张同构图的照片也可见右下压印。${cite(2)}${cite(4)} 目录本背面的西奈亚（Sinaia）见于系列名，不能据此判定拍摄地。背面注明禁止复制，目录扫描仅提供外链。${cite(3)}</p>
    <h3>白色 cușmă</h3><p>目录明确写出帽色，cușmă 一词可指毛皮帽。${cite(1)}${cite(5)} 模型依据供图估计帽身比例、前额弧度和右倾角。毛长、内里与背面结构均为模拟，无法从这张照片判断毛皮种类。</p>
    <p><a href="#/asset/images-${princeId}?ref=node-fur-hat">查看原图框选</a>　<a href="#/asset/${princeId}">查看三维复刻</a>　<a href="#/asset/node-fur-hat">调整帽型与毛面</a></p>
  </section>`;
}
