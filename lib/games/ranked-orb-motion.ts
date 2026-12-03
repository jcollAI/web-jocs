const tickMs=31;
const step=1.45;
export const orbFlightMs=17*tickMs;

// Standard physics: advance by one grid step every 31 ms, clamping each bounce.
const firstBounce=Math.floor((94-35)/step)+1;
const bounceSpan=Math.floor((94-6)/step)+1;

export function orbPositionAt(elapsedMs:number){
  const turn=Math.max(0,Math.floor(elapsedMs/tickMs));
  if(turn<firstBounce)return 35+turn*step;
  const after=turn-firstBounce;
  const lap=Math.floor(after/bounceSpan);
  const phase=after%bounceSpan;
  return lap%2===0?94-phase*step:6+phase*step;
}

export function orbTargetAt(base:number,elapsedMs:number){
  return base+Math.sin(Math.max(0,Math.floor(elapsedMs/tickMs))/35)*9;
}

export function orbBottomAt(flightElapsedMs?:number){
  if(flightElapsedMs===undefined)return 26;
  return 26+58*Math.sin(Math.min(orbFlightMs,Math.max(0,flightElapsedMs))/orbFlightMs*Math.PI);
}
