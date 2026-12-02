'use client';

export const gameActivityEvent='kivorra.game-activity.saved';

async function post(data:Record<string,string>) {
  try {
    const response=await fetch('/api/game-activity',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
      signal:AbortSignal.timeout(9000),keepalive:true,
    });
    return response.ok?await response.json():null;
  }catch{return null;}
}

export async function startGameActivity(game:string):Promise<string|null>{
  const response=await post({action:'start',game});
  return typeof response?.token==='string'?response.token:null;
}

export async function finishGameActivity(game:string,token:string):Promise<void>{
  const response=await post({action:'finish',game,token});
  if(response?.saved===true)window.dispatchEvent(new CustomEvent(gameActivityEvent,{detail:game}));
}
