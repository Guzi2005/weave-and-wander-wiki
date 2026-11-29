// UN Statistics Division M49: https://unstats.un.org/unsd/methodology/m49/overview/
// North America includes Central America and the Caribbean.
export const continents = [
  {id:'asia', label:'亚洲', codes:'AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR UZ VN YE'},
  {id:'europe', label:'欧洲', codes:'AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA'},
  {id:'africa', label:'非洲', codes:'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW IO KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TF TG TN TZ UG YT ZA ZM ZW'},
  {id:'north-america', label:'北美洲', codes:'AG AI AW BB BL BM BQ BS BZ CA CR CU CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS MX NI PA PM PR SV SX TC TT US VC VG VI'},
  {id:'south-america', label:'南美洲', codes:'AR BO BR BV CL CO EC FK GF GS GY PE PY SR UY VE'},
  {id:'oceania', label:'大洋洲', codes:'AS AU CC CK CX FJ FM GU HM KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS'},
];
const codeIndex=new Map(continents.flatMap(group=>group.codes.split(' ').map(code=>[code,group.id])));
export function countryContinent(row){
  return codeIndex.get(/-([A-Z]{2})\/?$/.exec(row?.url||'')?.[1]);
}
