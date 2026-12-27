// Source centre and scale, followed by mother strokes in catalogue units.
// Each stroke can carry an equal translation [count, dx, dy].
const tip=5.5/Math.SQRT2;
export const lineTemplates={
  bys_tree_01:{label:'生命之树 · 08',crop:[191,1077,105],axis:'x',lines:[
    [-67,-67,34,33,10],[-34,-99,67,1,10],[0,-2,0,103,10]]},
  bys_tree_04:{label:'生命之树 · 11',crop:[819,1082,100,110,58],axis:'x',lines:[
    [0,-72,24+tip,-48+tip,11,3,0,48],[24+tip,-48-tip,0,-24,11,3,0,48],
    [24,-96,0,-72,11],[0,72,24,96,11]]},
  bys_tree_07:{label:'生命之树 · 14',crop:[1469,1085,104,111],axis:'x',lines:[
    [-4,-96-4*65/69,69,-31,11,3,0,65],[0,-98,0,104,10]]},
  bys_fertility_01:{label:'繁衍与丰饶 · 15',crop:[159,1623,43,47],axis:'x',lines:[
    [0,-37,17,-37,10,2,0,74],[12,-37,12,-7,10,2,0,44],
    [12,-12,42,-12,10,2,0,24],[37,-12,37,12,10]]},
  bys_field_04:{label:'土地与田地 · 26',crop:[814,2186,69,75],lines:[
    [-68,-63,68,-63,10,2,0,126],[-63,-63,-63,63,10,2,126,0]]},
  bys_field_11:{label:'土地与田地 · 33',crop:[992,2398,153,46],axis:'y',lines:[
    [-116,0,-87+tip,-29-tip,11,4,58,0],[-87-tip,-29-tip,-58,0,11,4,58,0],
    [-148,-30,-116,0,11],[116,0,148,-30,11]]},
  bys_field_12:{label:'土地与田地 · 34',crop:[1352,2399,160,63],lines:[
    [-154,33,-92,-33,12,5,62,0]]}
};
