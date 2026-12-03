'use client';
export async function normalRequest(data:Record<string,unknown>,timeout=8000){
  try{
    const response=await fetch('/api/normal-ranking',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(data),signal:AbortSignal.timeout(timeout)});
    return response.ok?await response.json():null;
  }catch{return null;}
}
