const channels=hex=>hex.slice(1).match(/../g).map(value=>parseInt(value,16));
export function tint(hex,target,amount){
  const rgb=channels(hex),other=channels(target);
  return '#'+rgb.map((v,i)=>Math.round(v+(other[i]-v)*amount).toString(16).padStart(2,'0')).join('');
}

export function printPalette(color){
  return [tint(color,'#1f2432',.48),tint(color,'#423e50',.24),color,tint(color,'#fff4da',.36)];
}

const DEFAULT_GEM={
  stone:{clarity:.36,marrow:.38,sparkle:.14},
  glass:{clarity:.74,marrow:.10,sparkle:.18},
  amber:{clarity:.54,marrow:.34,sparkle:.16},
};
const unit=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
// Resolves a bead's glass recipe: unset fields fall back to the material's
// defaults, and transmit follows clarity unless it is set on its own.
export function glassParams(bead,material){
  const base=DEFAULT_GEM[material]||{clarity:0,marrow:0,sparkle:0};
  const clarity=unit(bead?.clarity??base.clarity);
  return {clarity,marrow:unit(bead?.marrow??base.marrow),sparkle:unit(bead?.sparkle??base.sparkle),
    frost:unit(bead?.frost),gloss:Number.isFinite(bead?.gloss)?unit(bead.gloss):.5,speckle:unit(bead?.speckle),
    transmit:Number.isFinite(bead?.transmit)?Math.max(0,Math.min(1.5,bead.transmit)):(material==='glass'?.28+.54*clarity:.52*clarity)};
}

const SPARKLE_SEEDS=[
  [-4.4,-2.6,1.25,0.2],[3.1,-3.8,1.05,1.1],[-1.1,3.6,1.35,2.0],[4.8,1.9,1.15,2.9],
  [-5.1,2.2,0.95,3.7],[1.6,-0.7,1.45,4.5],[-2.6,-4.8,0.9,5.3],[3.4,4.2,1.1,0.8],
];

// frost scatters the highlight into a milky veil, gloss scales the polished
// reflections (0.5 keeps the original finish), speckle seeds fixed mineral flecks.
function gemLayers(color,id,angle,roll,strong,clarity,marrow,sparkle,includeAmberWax,frost,gloss,speckle){
  const rad=angle+roll*Math.PI/180;
  const phase=Math.sin(rad),cosP=Math.cos(rad);
  const shift=(1.5*phase).toFixed(2);
  const polish=Math.min(2,gloss*2),soft=1+frost*.9;
  let defs='',body='';

  if(frost>.02){
    const veil=tint(color,'#f4f6f2',.55);
    const fx=(3.2+1.2*phase).toFixed(2),fy=(3.8+.6*cosP).toFixed(2);
    defs+=`<radialGradient id="${id}-frost" gradientUnits="userSpaceOnUse" cx="${fx}" cy="${fy}" r="13.5">`
      +`<stop stop-color="${veil}" stop-opacity="${(frost*.6).toFixed(2)}"/>`
      +`<stop offset=".55" stop-color="${veil}" stop-opacity="${(frost*.32).toFixed(2)}"/>`
      +`<stop offset="1" stop-color="${veil}" stop-opacity="0"/></radialGradient>`;
    body+=`<rect x="-18" y="-16" width="36" height="32" fill="url(#${id}-frost)"/>`;
  }

  if(clarity>.02){
    const c=Math.min(1,clarity);
    const bright=tint(color,'#fffef6',.68+.16*c);
    const rim=tint(color,'#eefbff',.54+.2*c);
    const deep=tint(color,'#111a22',.35*(1-c*.4));
    const gx=(3.2+1.2*phase).toFixed(2),gy=(3.8+.6*cosP).toFixed(2);
    defs+=`<radialGradient id="${id}-clarity" gradientUnits="userSpaceOnUse" cx="${gx}" cy="${gy}" r="11.5">`
      +`<stop stop-color="${bright}" stop-opacity="${Math.min(1,(.28+.48*c)*polish).toFixed(2)}"/>`
      +`<stop offset=".45" stop-color="${rim}" stop-opacity="${(.12+.22*c).toFixed(2)}"/>`
      +`<stop offset=".85" stop-color="${color}" stop-opacity="0"/>`
      +`<stop offset="1" stop-color="${deep}" stop-opacity="${(.14+.14*(1-c)).toFixed(2)}"/></radialGradient>`;
    body+=`<rect x="-18" y="-16" width="36" height="32" fill="url(#${id}-clarity)"/>`;
    const sheen=Math.min(1,(strong?.84:.64)*(.42+.58*c)*polish*(1-frost*.45)).toFixed(2);
    body+=`<path d="M${(-5.6*soft+.3*phase).toFixed(2)} ${(-2.2*soft).toFixed(2)}Q${(-4.4*soft+.3*phase).toFixed(2)} ${(-6.1*soft).toFixed(2)} ${(-.5*soft+.3*phase).toFixed(2)} ${(-6.5*soft).toFixed(2)}Q${(-3.3*soft+.3*phase).toFixed(2)} ${(-4.8*soft).toFixed(2)} ${(-4.5*soft+.3*phase).toFixed(2)} ${(-1.5*soft).toFixed(2)}Z" fill="#fffdf6" opacity="${sheen}"/>`;
    body+=`<ellipse cx="${(3.8+.4*phase).toFixed(2)}" cy="4.4" rx="${((2.6+.8*c)*soft).toFixed(2)}" ry="${((1.1+.4*c)*soft).toFixed(2)}" transform="rotate(-28 3.8 4.4)" fill="${bright}" opacity="${Math.min(1,(.18+.36*c)*polish).toFixed(2)}"/>`;
    if(polish>1.05){
      const rx=(-3.6+.35*phase).toFixed(2),ry=Number((1.3+.9*(polish-1)).toFixed(2));
      body+=`<ellipse cx="${rx}" cy="-4.1" rx="${(ry*.62).toFixed(2)}" ry="${ry}" transform="rotate(-26 ${rx} -4.1)" fill="#ffffff" opacity="${Math.min(1,(polish-1)*1.15).toFixed(2)}"/>`;
    }
  }

  if(includeAmberWax){
    const m=Math.min(1,Math.max(.12,marrow));
    const milk=tint(color,'#ffe4a2',.67),honey=tint(color,'#ecad48',.52);
    defs+=`<linearGradient id="${id}-wax" x2=".9" y2="1"><stop stop-color="${milk}" stop-opacity="${(.3+.42*m).toFixed(2)}"/>`
      +`<stop offset=".53" stop-color="${honey}" stop-opacity=".05"/><stop offset="1" stop-color="${milk}" stop-opacity="${(.42+.4*m).toFixed(2)}"/></linearGradient>`;
    body+=`<rect x="-16" y="-14" width="32" height="28" fill="url(#${id}-wax)"/>`
      +`<g transform="translate(${shift} 0) rotate(-18)" opacity="${(.45+.55*m).toFixed(2)}">`
      +`<path d="M-16 5Q-12 2-7 3T3 2Q7-.5 13-1Q8 1 4 4T-7 6Q-12 5-16 7Z" fill="url(#${id}-wax)"/>`
      +`<path d="M-14 7Q-9 4-4 6T7 4Q2 8-4 7T-14 8Z" fill="${milk}" opacity="${(.22+.32*m).toFixed(2)}"/>`
      +`<path d="M-10-2Q-6-5-1-4T7-6Q4-3-1-3T-10-1Z" fill="${milk}" opacity="${(.18+.28*m).toFixed(2)}"/></g>`
      +`<ellipse cx="-3.5" cy="-4.5" rx="1.7" ry=".8" transform="rotate(-29 -3.5 -4.5)" fill="#fff4db" opacity="${Math.min(1,(strong?.92:.74)*polish).toFixed(2)}"/>`;
  } else if(marrow>.02){
    const m=Math.min(1,marrow);
    const cloud=tint(color,'#f8f4e8',.68),vein=tint(color,'#1e2932',.32);
    const mx=(-1.2+1.6*phase).toFixed(2),my=(.8+.8*cosP).toFixed(2);
    defs+=`<radialGradient id="${id}-marrow" gradientUnits="userSpaceOnUse" cx="${mx}" cy="${my}" r="9.4">`
      +`<stop stop-color="${cloud}" stop-opacity="${(.16+.46*m).toFixed(2)}"/>`
      +`<stop offset=".52" stop-color="${cloud}" stop-opacity="${(.08+.24*m).toFixed(2)}"/>`
      +`<stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
    body+=`<rect x="-16" y="-14" width="32" height="28" fill="url(#${id}-marrow)"/>`
      +`<g transform="translate(${shift} 0) rotate(${(-14+9*cosP).toFixed(1)})">`
      +`<path d="M-12 2.4Q-6 -1.8 0 0.6T11 -2.2Q6 2.8 -1 3.4T-12 4.6Z" fill="${cloud}" opacity="${(.16+.40*m).toFixed(2)}"/>`
      +`<path d="M-9 -3.6Q-3 -6.2 3 -3.2T10 -4.8Q5 -1.4 -1 -2.0T-9 -2.2Z" fill="${cloud}" opacity="${(.12+.28*m).toFixed(2)}"/>`
      +`<path d="M-11 4.8Q-4 2.1 2 4.3T11 2.7Q6 5.2 1 5.4T-11 5.8Z" fill="${vein}" opacity="${(.08+.22*m).toFixed(2)}"/>`
      +`</g>`;
  }

  if(sparkle>.02){
    const sp=Math.min(1,sparkle);
    const warmFleck=tint(color,'#fff6d2',.86),coolFleck=tint(color,'#e8f8ff',.88);
    let glints='';
    SPARKLE_SEEDS.forEach(([sx,sy,size,seed],idx)=>{
      const rx=sx*Math.cos(rad*.35)-sy*Math.sin(rad*.35);
      const ry=sx*Math.sin(rad*.35)+sy*Math.cos(rad*.35);
      const twinkle=.38+.62*Math.max(0,Math.cos(rad*1.6+seed));
      const op=(sp*twinkle*(strong?1:.88)).toFixed(2);
      if(Number(op)<.08)return;
      const r=(size*(.7+.55*sp)).toFixed(2);
      const fill=idx%2===0?warmFleck:coolFleck;
      const x=rx.toFixed(2),y=ry.toFixed(2);
      if(idx<4){
        const rIn=(Number(r)*.26).toFixed(2);
        glints+=`<path d="M${x} ${(ry-Number(r)).toFixed(2)}Q${x} ${y} ${(rx+Number(r)).toFixed(2)} ${y}Q${x} ${y} ${x} ${(ry+Number(r)).toFixed(2)}Q${x} ${y} ${(rx-Number(r)).toFixed(2)} ${y}Q${x} ${y} ${x} ${(ry-Number(r)).toFixed(2)}Z" fill="${fill}" opacity="${op}"/>`;
        glints+=`<circle cx="${x}" cy="${y}" r="${rIn}" fill="#ffffff" opacity="${Math.min(1,Number(op)*1.1).toFixed(2)}"/>`;
      }else{
        glints+=`<circle cx="${x}" cy="${y}" r="${(Number(r)*.45).toFixed(2)}" fill="${fill}" opacity="${op}"/>`;
      }
    });
    if(glints)body+=`<g>${glints}</g>`;
  }

  if(speckle>.02){
    const s=Math.min(1,speckle),[r,g,b]=channels(color);
    const dot=(.299*r+.587*g+.114*b)/255>.5?tint(color,'#262c33',.5):tint(color,'#f4f3ec',.74);
    const seed=[...id].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%97;
    const count=Math.max(2,Math.round(s*18));
    let flecks='';
    for(let i=0;i<count;i++){
      const a=Math.sin(i*12.9898+seed)*43758.5453,b=Math.sin(i*78.233+seed*1.7)*12543.123;
      const turnA=(a-Math.floor(a))*Math.PI*2+rad*.35,dist=Math.sqrt(b-Math.floor(b))*7.4;
      const size=(.2+.5*(Math.sin(i*3.7+seed)*.5+.5))*(.5+.5*s);
      flecks+=`<circle cx="${(dist*Math.cos(turnA)).toFixed(2)}" cy="${(dist*Math.sin(turnA)*.94).toFixed(2)}" r="${size.toFixed(2)}" fill="${dot}" opacity="${(.4+.4*s).toFixed(2)}"/>`;
    }
    body+=`<g>${flecks}</g>`;
  }

  if(!body)return '';
  return (defs?`<defs>${defs}</defs>`:'')+body;
}

// The reflections are clipped by the actual bead silhouette. Nacre has a
// wide, cool reflected rim and a soft warm centre. Beeswax scatters light
// inside milky ribbons beneath a smaller polished surface reflection.
export function materialFinish(material,color,id,angle,roll,strong,gem={}){
  const phase=Math.sin(angle+roll*Math.PI/180);
  if(material==='pearl'){
    const [r,g,b]=channels(color);
    const lum=(.299*r+.587*g+.114*b)/255;
    if(lum<.38){
      // Tahitian / dark pearl: deep satin body with peacock teal-violet orient and crisp cool specular.
      const peacock=tint(color,'#4f9b93',.58),violet=tint(color,'#7b609c',.48),mist=tint(color,'#d6eef2',.78);
      return `<defs><radialGradient id="${id}-nacre" gradientUnits="userSpaceOnUse" cx="-3.2" cy="-4.1" r="14.5">
        <stop stop-color="#f2fbff" stop-opacity="${strong?.92:.78}"/><stop offset=".16" stop-color="${mist}" stop-opacity=".46"/>
        <stop offset=".42" stop-color="${color}" stop-opacity=".08"/><stop offset=".66" stop-color="${peacock}" stop-opacity=".56"/>
        <stop offset=".84" stop-color="${violet}" stop-opacity=".44"/><stop offset="1" stop-color="${peacock}" stop-opacity=".34"/></radialGradient></defs>
        <rect x="-18" y="-16" width="36" height="32" fill="url(#${id}-nacre)"/>
        <ellipse cx="${(-3+.35*phase).toFixed(2)}" cy="-3.9" rx="${strong?1.5:1.95}" ry=".95" transform="rotate(-26 -3 -4)" fill="#f4fcff" opacity=".88"/>`;
    }
    const isBlush=r-g>16;
    const pink=isBlush?tint(color,'#e88ca8',.52):tint(color,'#daadbc',.51);
    const cool=isBlush?tint(color,'#f7d0dc',.55):tint(color,strong?'#627f8b':'#94b4b6',.62);
    const core=isBlush?'#fff4f6':'#fff9ec';
    const halo=isBlush?'#ffe2ea':'#fce6dc';
    return `<defs><radialGradient id="${id}-nacre" gradientUnits="userSpaceOnUse" cx="-3.3" cy="-4.3" r="15">
      <stop stop-color="${core}" stop-opacity=".94"/><stop offset=".14" stop-color="${core}" stop-opacity="${strong?.86:.68}"/>
      <stop offset=".41" stop-color="${color}" stop-opacity=".18"/><stop offset=".61" stop-color="${pink}" stop-opacity=".47"/>
      <stop offset=".79" stop-color="${cool}" stop-opacity=".64"/><stop offset=".92" stop-color="${halo}" stop-opacity=".48"/>
      <stop offset="1" stop-color="${cool}" stop-opacity=".35"/></radialGradient></defs>
      <rect x="-18" y="-16" width="36" height="32" fill="url(#${id}-nacre)"/>
      <ellipse cx="${(-3+.35*phase).toFixed(2)}" cy="-3.8" rx="${strong?1.65:2.1}" ry="1.1" transform="rotate(-26 -3 -4)" fill="#fffdf4" opacity=".84"/> `;
  }
  const base=DEFAULT_GEM[material]||{clarity:0,marrow:0,sparkle:0};
  const clarity=gem?.clarity??base.clarity;
  const marrow=gem?.marrow??base.marrow;
  const sparkle=gem?.sparkle??base.sparkle;
  const unit=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
  const frost=unit(gem?.frost),gloss=Number.isFinite(gem?.gloss)?Math.max(0,Math.min(1,gem.gloss)):.5,speckle=unit(gem?.speckle);
  if(material==='amber')return gemLayers(color,id,angle,roll,strong,clarity,marrow,sparkle,true,frost,gloss,speckle);
  if(clarity<=.02&&marrow<=.02&&sparkle<=.02&&frost<=.02&&speckle<=.02)return '';
  return gemLayers(color,id,angle,roll,strong,clarity,marrow,sparkle,false,frost,gloss,speckle);
}
