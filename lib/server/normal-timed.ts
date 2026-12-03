import type { Locale } from '@/lib/i18n';
import { maxNormalActions, maxNormalDuration, type NormalAction, type NormalResult } from '@/lib/games/normal-rank';
import { random } from '@/lib/games/random';

const aimCells=20;
const aimDuration=14_000;
const aimMinimumTap=65;
const orbFrame=31;
const orbSpeed=1.45;
const flightEnd=18;
const orbLandingTolerance=14;

function timing(actions:readonly NormalAction[]){
  const [start]=actions;
  if(!start||start.kind!=='timed-start'||start.value!==undefined||actions.length<2||actions.length>maxNormalActions)return null;
  let previous=0;
  for(const action of actions){
    if(!Number.isFinite(action.at)||action.at<previous||action.at>maxNormalDuration)return null;
    previous=action.at;
  }
  return start.at;
}

function verifyAim(seed:number,started:number,actions:readonly NormalAction[]):NormalResult|null{
  const rng=random(seed);
  let target=seed%aimCells,hits=0,misses=0,lastShot=-Infinity;
  for(let i=1;i<actions.length;i++){
    const {kind,value,at}=actions[i];
    const elapsed=at-started;
    if(kind==='aim-end'){
      if(i!==actions.length-1||(value!=='manual'&&value!=='timeout')||(value==='timeout'&&elapsed<aimDuration))return null;
      return {score:Math.max(0,hits*100-misses*25),correct:hits};
    }
    if(kind!=='aim-hit'||typeof value!=='number'||!Number.isInteger(value)||value<0||value>=aimCells
      ||elapsed>=aimDuration||elapsed-lastShot<aimMinimumTap)return null;
    lastShot=elapsed;
    if(value===target){
      hits++;
      target=(value+1+Math.floor(rng()*(aimCells-1)))%aimCells;
    }else misses++;
  }
  return null;
}

function verifyOrb(seed:number,started:number,actions:readonly NormalAction[]):NormalResult|null{
  const rng=random(seed);
  let position=35,velocity=1,target=64,flight=0,jumps=0,turn=0,crashTurn:number|null=null;
  let lastTime=0,lastTurn=0;
  for(let i=1;i<actions.length;i++){
    const {kind,value,at}=actions[i];
    if((kind!=='orb-end'&&kind!=='orb-jump')||typeof value!=='number'||!Number.isInteger(value)||value<turn
      ||value>Math.ceil(maxNormalDuration/orbFrame))return null;
    const elapsed=at-started, nominal=value*orbFrame, deltaNominal=(value-lastTurn)*orbFrame;
    // The local animation advances on 31 ms intervals. Allow small scheduling jitter
    // and ordinary drift, but reject material fast-forwarding or time dilation.
    if(nominal>elapsed+35+Math.floor(value*.25)||elapsed>nominal*1.12+160||
      deltaNominal>elapsed-lastTime+40+Math.floor((value-lastTurn)*.25))return null;
    lastTime=elapsed;lastTurn=value;
    while(turn<value&&crashTurn===null){
      turn++;
      position+=velocity*orbSpeed;
      if(position>94||position<6)velocity*=-1;
      position=Math.min(94,Math.max(6,position));
      if(flight&&++flight===flightEnd){
        const landing=target+Math.sin(turn/35)*9;
        if(Math.abs(position-landing)>orbLandingTolerance)crashTurn=turn;
        else{jumps++;flight=0;target=15+Math.floor(rng()*69);}
      }
    }
    if(kind==='orb-end'){
      if(i!==actions.length-1||(crashTurn!==null&&crashTurn!==value))return null;
      return {score:jumps*120,correct:jumps};
    }
    if(flight||crashTurn!==null)return null;
    flight=1;
  }
  return null;
}

export function verifyNormalTimed(gameId:string,seed:number,_locale:Locale,actions:readonly NormalAction[]):NormalResult|null{
  if(!Number.isInteger(seed)||seed<0||seed>0xffff_ffff)return null;
  const started=timing(actions);
  if(started===null)return null;
  if(gameId==='aim-challenge')return verifyAim(seed,started,actions);
  if(gameId==='endless-jump')return verifyOrb(seed,started,actions);
  return null;
}
