// Muted hues on the atlas paper. Province codes keep neighbouring provinces
// distinct even when a source file changes its feature order.
const hues=[165,34,218,344,86,266,12,193,49,310,132,235];
const provinces={
  11:355,12:218,13:165,14:266,15:34,21:310,22:193,23:86,
  31:327,32:247,33:149,34:22,35:227,36:296,37:53,41:206,
  42:173,43:42,44:132,45:273,46:12,50:190,51:31,52:344,
  53:158,54:254,61:10,62:198,63:92,64:313,65:49,71:28,81:339,82:212
};

export function divisionHue(id,index){
  const province=/^\d{2}0000$/.test(id)&&provinces[id.slice(0,2)];
  return province||hues[index%hues.length];
}

export function divisionColor(hue,index){
  // Alternate lightness on later passes through the palette.
  const steps=[80,74,85,77,82,71,87,75,83];
  const lightness=steps[Math.floor(index/hues.length)%steps.length];
  return `hsl(${hue} ${hue===344?52:43}% ${lightness}%)`;
}

export function relatedColor(hue,index){
  // Interleave light and dark siblings instead of a sequential value scale.
  const shade=[0,-8,6,-4,10,-11,3,-6,8][index%9];
  const offset=[0,6,-6][Math.floor(index/9)%3];
  return `hsl(${(hue+offset)%360} ${hue===344?51:42}% ${79+shade}%)`;
}

// Compare the visible parent with the usable map, excluding the cover legend.
// Hysteresis prevents repeated palette changes at the zoom threshold.
export function focusScore(bounds,view,inset,active){
  const [x,y,width,height]=view;
  const w=width*(1-inset),left=x+width*inset;
  const dx=Math.min(x+width,bounds.x+bounds.width)-Math.max(left,bounds.x);
  const dy=Math.min(y+height,bounds.y+bounds.height)-Math.max(y,bounds.y);
  if(dx<=0||dy<=0)return 0;
  const scale=Math.max(bounds.width/w,bounds.height/height);
  const visible=dx*dy/Math.min(w*height,bounds.width*bounds.height);
  if(scale<(active ? .40 : .51)||visible<.32)return 0;
  return dx*dy/(w*height);
}
