import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makePreset,parseStrand,strandLayers,layerViewBox,strandLayout,strandDrawing,exportStrandSvg,MAX_LAYERS} from '../public/experience/beads/model.js';
import {preparePlacement} from '../public/experience/beads/placement.js';

test('叠戴图纸往返保存各串和环境，旧单串保持原格式',()=>{
  const first=makePreset(0),other=makePreset(1);
  assert.deepEqual(parseStrand(first),first);
  assert.equal(layerViewBox(strandLayers(first),0,'bracelet'),'-196 -180 392 360');
  const document={...first,mode:'necklace',environment:'strong',matColor:'#81a7be',activeLayer:1,
    layers:[{beads:other.beads,length:other.length}]};
  const result=parseStrand(JSON.parse(JSON.stringify(document)));
  assert.deepEqual(result,document);
  const layers=strandLayers(result);
  assert.equal(layers.length,2);
  const bounds=layers.map((l,i)=>layerViewBox(layers,i,'necklace').split(' ').map(Number));
  assert.ok(Math.abs(bounds[0][2]/bounds[1][2]-other.length/first.length)<1e-6);
  const thumb=exportStrandSvg(result);
  assert.match(thumb,/export-0-face-/);assert.match(thumb,/export-1-face-/);assert.match(thumb,/#81a7be/);
  for(const invalid of [{activeLayer:2},{mode:'ring'},{environment:'shadow'},{matColor:'pink'},
      {layers:[{length:0,beads:[]}]},{layers:Array(MAX_LAYERS).fill(layers[0])}]){
    assert.throws(()=>parseStrand({...result,...invalid}));
  }
});

test('项链以等弧长布珠，移动后的每个候选位置可在同一处吸附',()=>{
  const design=makePreset(0),view={mode:'necklace',yaw:1.45,pitch:.44};
  const necklace=strandLayout(design,view).positions,ring=strandLayout(design,{...view,mode:'bracelet'}).positions;
  const extent=(set,key)=>Math.max(...set.map(p=>p[key]))-Math.min(...set.map(p=>p[key]));
  assert.ok(extent(necklace,'y')/extent(necklace,'x')>extent(ring,'y')/extent(ring,'x')*1.2);
  assert.match(strandDrawing(design,view),/<path d="M[^"]+" data-cord/);
  const plan=preparePlacement(design,design.beads[5],5,view);
  for(let i=0;i<design.beads.length;i++){
    const point=strandLayout(plan.at(i).strand,view).positions[i];
    assert.equal(plan.locate(point,1.5)?.slot,i);
  }
});
