// Both inputs use the units displayed in the panel. The range remains the
// single source for edits, so typing shares the drag and undo paths.
export function parameterAxis({field,label,min,max,step=1,value,unit='%'}){
  const bounds=`min="${min}" max="${max}" step="${step}" value="${value}"`;
  return `<div class="bead-axis">
    <label><span>${label}</span><input type="range" ${field} ${bounds} aria-label="${label}"></label>
    <label class="bead-reading"><input type="number" data-axis-value ${bounds} aria-label="${label}数值" required><span>${unit}</span></label>
  </div>`;
}

export function axisInput(input){
  if(input.hasAttribute('data-axis-value')){
    if(!input.validity.valid||!Number.isFinite(input.valueAsNumber))return null;
    const range=input.closest('.bead-axis').querySelector('input[type=range]');
    if(range.disabled)return null;
    range.value=input.value;
    return range;
  }
  if(input.type==='range'){
    const reading=input.closest('.bead-axis')?.querySelector('[data-axis-value]');
    if(reading)reading.value=input.value;
  }
  return input;
}

export function bindAxes(panel,signal){
  const options={signal};
  panel.addEventListener('focusin',({target})=>{
    if(target.hasAttribute('data-axis-value'))target.select();
  },options);
  panel.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing&&event.target.hasAttribute('data-axis-value')){
      event.preventDefault();
      event.target.blur();
    }
  },options);
  panel.addEventListener('focusout',({target})=>{
    if(target.hasAttribute('data-axis-value')){
      target.value=target.closest('.bead-axis').querySelector('input[type=range]').value;
    }
  },options);
}
