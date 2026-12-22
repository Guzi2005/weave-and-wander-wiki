// Retain the native picker, form events and keyboard navigation.
function ink(hex){
  const [r,g,b]=[1,3,5].map(i=>{
    const c=parseInt(hex.slice(i,i+2),16)/255;
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b>.179?'#000':'#fff';
}
export function colorChip(title,hex,attr){
  return `<label class="node-color-chip" style="color:${ink(hex)}"><span>${title}</span><input type="color" ${attr} value="${hex}"></label>`;
}
export function syncChip(input){
  if(input.parentElement.classList.contains('node-color-chip'))input.parentElement.style.color=ink(input.value);
}
