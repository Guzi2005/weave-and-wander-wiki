// Front reference: crown 31, waist 606, end of pleats 705, apron
// 1170, checked hem 1230, sole 1392. Only grade clothing, never skin.
const {abs,min,max}=Math;
const clamp=t=>max(0,min(1,t));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const samWaist=1.526;
export function fitSamLayer(p,rest,name,form){
  const {W,S,doll}=form;
  const skirt=name==='Skirt_full',apron=name.startsWith('Apron_');
  const pleats=name==='Vest_pleats',top=!pleats&&name.startsWith('Vest_');
  const necklace=name.startsWith('Necklace_');
  const tail=name.startsWith('Belt_')&&name!=='Belt_wrap_and_knot';
  for(let i=0;i<p.length;i+=3){
    const x=rest[i]-.00216,y=rest[i+1],z=rest[i+2];
    if(doll){
      const h=clamp((y-.915)/.425);
      if(necklace){
        const front=smooth(z/.11);
        p[i]=x*1.39;
        p[i+1]=S+(y-1.337)*1.18-.011+front*(name.startsWith('Necklace_inner')?.047:.031);
        p[i+2]=z*(1.48-.178*front);
      }else if(top){
        const shoulder=smooth((h-.58)/.42);
        const waist=smooth((.58-h)/.52);
        const xx=x*(1.219+.277*waist-.035*shoulder);
        const fall=.644*max(0,abs(xx)-.095)*shoulder;
        p[i]=xx;
        p[i+1]=W+(y-.914)*(S-W)/.426-fall-.020*smooth(h)*smooth((.12-abs(xx))/.08);
        p[i+2]=z*(1.16+.245*waist+.22*shoulder);
      }else{
        const down=clamp((.912-y)/.903);
        const hip=smooth(down/.16),flare=smooth((down-.11)/.89);
        const hem=smooth((down-.68)/.32);
        const width=1.493-.033*hip+(skirt?1.07:.8)*flare;
        p[i]=x*(tail?1.69:width);
        p[i+1]=W+(y-.914)*1.335-.038*hem*(x/.24)**2;
        p[i+2]=z*(1.40+.16*hip+.36*flare);
        if(pleats){
          p[i]=x*1.517;
          p[i+1]=W+(y-.914)*1.49;
          p[i+2]=z*(1.41+.13*hip);
        }
        if(tail)p[i+2]-=.033*(1-smooth((down-.146)/.046));
      }
    }
    const drop=(W-p[i+1])/W;
    if(skirt){
      const inset=1-smooth(drop/.09)*(.033+.014*smooth(drop/.33));
      p[i]*=inset;
      p[i+2]*=inset;
    }
    if(apron)p[i+2]*=1+.014*smooth(drop/.33);
    if(tail)p[i+2]+=smooth((drop-.13)/.08)*(doll?.012:.006);
  }
}
