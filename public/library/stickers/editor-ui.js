import {positions} from './layers.js';
import {lineIcon,categoryIcon} from '../line-icons.js';

const button=(id,label,icon,only=false)=>'<button type="button" data-do="'+id+'" title="'+label+'" aria-label="'+label+'">'+
  (icon?lineIcon(icon):'')+(only?'':'<span>'+label+'</span>')+'</button>';
const icon=(id,label,name)=>button(id,label,name,true);
const slider=(key,label,min,max,value=0,step=1)=>'<label>'+label+'<input aria-label="'+label+'" data-control="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+'</output></label>';
const zoom=(id)=>'<div class="sb-ed-zoom">'+icon(id+'-out','缩小','minus')+icon(id+'-in','放大','plus')+icon(id+'-fit','适合窗口','maximize')+'</div>';
const viewport=label=>'<div class="sb-window" tabindex="0" aria-label="'+label+'"><canvas></canvas></div>';
const notes='<div class="sb-ed-notes"><div>'+
  '<label>名称<input data-name maxlength="60"></label>'+
  '<section data-belongs><div>归属<label><input type="checkbox" data-unsure> 推定</label></div><div class="sb-owners"></div></section>'+
  '<label>图注原文<textarea maxlength="800" rows="3"></textarea></label>'+
  '<div class="sb-label-detail"><canvas aria-label="所选图注局部"></canvas><p>在图版上拖出图注范围</p></div>'+
  '<div class="sb-line">'+button('locate','定位图注','crosshair')+button('remove-note','移除选框','trash')+'</div></div></div>';
const trimming='<div class="sb-ed-tools" data-for="trim">'+
  '<div class="sb-line" data-trim>'+button('erase','擦除')+button('add','补回')+button('ink','沿墨线抠图','scissors')+
  button('hole','镂空')+button('brim','分前后片')+button('outline','重描外轮廓')+'</div>'+
  '<div class="sb-line" data-brim-tools hidden>'+button('brim-line','描点')+button('brim-front','涂前片','pencil')+
  button('brim-back','涂后片','pencil')+'</div>'+button('clear-brim','取消分片')+
  '<div class="sb-line" data-pens>'+slider('size','笔刷',2,48,12)+'</div>'+
  '<div class="sb-line" data-trace>'+slider('ink','墨线',6,90,29)+slider('gap','补断线',0,5,2)+slider('smooth','平滑',0,4,2)+button('apply-ink','采用','check')+'</div>'+
  '<div class="sb-line" data-drawing>'+button('snap','吸附墨线')+button('finish','闭合','check')+button('cancel','取消','x')+'</div>'+
  '<div class="sb-line" data-delete>'+button('delete','删除镂空','trash')+'</div></div>';
const tabs='<div class="sb-ed-tools" data-for="tab" hidden>'+
  button('new-tab','新增折耳','plus')+button('cancel-tab','取消描点','x')+
  button('delete-tab','删除折耳','trash')+'</div>';
const covers='<div class="sb-ed-tools" data-for="cover" hidden>'+
  '<select data-cover-picker aria-label="选择遮盖"></select>'+
  '<textarea data-cover-text aria-label="遮盖文字" rows="2" maxlength="120" placeholder="遮盖文字（可留空，字号自动适应）"></textarea>'+
  button('remove-cover','删除遮盖','trash')+'</div>';
const paper='<div class="sb-ed-tools" data-for="paper">'+
  '<input type="file" accept="image/jpeg,image/png,image/webp" hidden>'+button('file','更换扫描件','upload')+
  slider('exposure','曝光',-1,1,0,.01)+slider('warmth','色温',-30,30)+
  slider('contrast','对比度',-100,100)+slider('saturation','饱和度',-100,100)+slider('angle','旋转',-12,12,0,.1)+button('reset','还原图版','restore')+'</div>';

const layerTools='<div class="sb-ed-tools" data-for="layers" hidden>'+
  '<div class="sb-line">'+button('stack-mode','整件排序')+button('region-mode','局部遮挡')+'</div>'+
  '<label data-layer-actor>纸偶<select aria-label="试穿纸偶"></select></label>'+
  '<div class="sb-line" data-stack-tools>'+button('stack-top','置顶')+button('stack-up','上移')+
    button('stack-down','下移')+button('stack-bottom','置底')+button('stack-reset','还原顺序','restore')+'</div>'+
  '<div class="sb-line" data-region-tools role="group" aria-label="本件衣装的遮挡关系">'+
    Object.entries(positions).map(([value,label])=>button('layer-'+value,label)).join('')+'</div>'+
  '<div class="sb-line" data-region-tools>'+button('layer-paint','涂选','pencil')+button('layer-erase','擦除')+
    slider('diameter','笔刷',4,80,24)+'</div></div>';
const layerList='<aside class="sb-order" aria-label="图层顺序" hidden>'+
  '<div class="sb-line"><strong>从前到后</strong>'+button('stack-worn','只看已穿')+'</div>'+
  '<div data-stack-list></div></aside><aside class="sb-layers" aria-label="底偶图层" hidden>'+
  '<div class="sb-line"><strong>底偶图层</strong>'+icon('layer-add','新建图层','plus')+
  icon('layer-up','上移图层','chevron-left')+icon('layer-down','下移图层','chevron-right')+
  icon('layer-remove','删除图层','trash')+'</div>'+
  '<div data-regions></div><input data-layer-name aria-label="图层名称" maxlength="32" placeholder="图层名称"></aside>';

export function editorHTML(){
  return '<header><h2 id="sb-ed-title">'+categoryIcon('recipes')+'贴纸书整理台<small></small></h2>'+
    '<div class="sb-ed-modes">'+button('fit','试穿','hanger')+button('layers','图层','layers')+button('trim','修边','scissors')+button('tab','折耳','copy')+button('cover','遮盖','typography')+button('notes','图注与归属','pencil')+button('paper','矫正图版','crop')+'</div>'+
    '<div class="sb-line" data-commit><output data-dirty></output>'+icon('undo','撤销 (Ctrl+Z)','arrow-back-up')+icon('redo','重做 (Ctrl+Shift+Z)','arrow-back-up')+
    '<button class="sb-primary" type="button" title="保存本页 (Ctrl+S)">'+lineIcon('check')+'保存本页</button>'+icon('close','关闭','x')+'</div></header>'+
    trimming+tabs+covers+paper+layerTools+'<div class="sb-ed-tools" data-fitting hidden>'+
      '<div class="sb-line" data-wearers role="group" aria-label="试穿角色"></div>'+
      button('unfit','取消适配','minus')+'<div class="sb-line" data-tilt>'+slider('tilt','贴片角度',-180,180)+button('level','归零','restore')+'</div></div>'+
    '<div class="sb-panes">'+layerList+
    '<section class="sb-source"><div class="sb-panel-title"><h3>图版</h3>'+
    button('pan','平移')+button('focus','定位贴片','crosshair')+zoom('left')+'</div>'+viewport('图版，滚轮缩放，拖动空白处平移')+'<p></p></section>'+
    '<section class="sb-fit"><div class="sb-panel-title"><h3></h3>'+
    button('ghost','透视','contrast')+button('home','还原位置','restore')+button('light','切换底色','contrast')+zoom('right')+'</div>'+
    viewport('预览，拖动衣装或用方向键微调')+notes+'<p></p></section></div>'+
    '<div class="sb-mobile"><div class="sb-line">'+button('left','图版')+button('right','预览')+'</div></div>'+
    '<footer><div class="sb-piece-name"><small></small><button data-do="rename" title="编辑名称和图注"><span></span>'+lineIcon('pencil')+'</button></div>'+
    icon('prev','上一片','chevron-left')+'<div class="sb-film" aria-label="本页贴片"></div>'+icon('next','下一片','chevron-right')+
    icon('revert','还原这张贴片的全部修改','restore')+'</footer><output class="sb-feedback" role="status" hidden></output>';
}
