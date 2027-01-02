import inventory from '../lib/neprajz-dolls.json' with {type:'json'};
import selection from '../lib/neprajz-selection.json' with {type:'json'};

// Authenticated editing only. Never accept an arbitrary URL or forward cookies.
const paths=new Map(inventory.filter(r=>!selection.excluded[r.id]).flatMap(r=>[r,r.companion].filter(Boolean).map(o=>[o.id,o.image[0]])));
export async function museumPhoto(id){
  const file=paths.get(id);
  if(!/^multimedia\/\d\/multimedia-\d+\.large\.jpg$/.test(file))return new Response(null,{status:404});
  try{
    const response=await fetch('https://gyujtemeny.neprajz.hu/'+file,{redirect:'error',signal:AbortSignal.timeout(18000)});
    if(response.ok&&response.headers.get('content-type')?.startsWith('image/jpeg')){
      return new Response(response.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
    }
  }catch{}
  return new Response(null,{status:502});
}
