import { say } from '@/lib/i18n';
import { random } from '@/lib/games/random';
import {orbFlightMs,orbPositionAt,orbTargetAt} from '@/lib/games/ranked-orb-motion';
import type { RankContext, RankButton, RankedEngine } from '@/lib/games/ranked-play';

const reactionTrials=3;
const reactionPoll=220;
const minimumReactionMs=80;
const reactionTimeoutMs=2500;

function seeded(seed:number,domain:number,round:number){
  return random((seed^domain^Math.imul(round+1, 0x9e3779b9))>>>0);
}

type ReactionState={
  phase:'waiting'|'ready'|'early'|'slow'|'recorded'|'complete';
  starts:number;
  availableAt:number;
  shownAt:number;
  times:number[];
};

function beginReaction(starts:number,times:number[],ctx:RankContext):ReactionState{
  const rng=seeded(ctx.seed,0xbb17b9d1,starts);
  // A fixed poll cadence never tells the browser when the hidden signal is due.
  return {phase:'waiting',starts,availableAt:ctx.now+1300+Math.floor(rng()*2601),shownAt:0,times};
}

function finishReaction(state:ReactionState,ms:number,phase:'recorded'|'early'|'slow'){
  const times=[...state.times,Math.round(ms)];
  if(times.length<reactionTrials)return {state:{...state,phase,times}};
  // Entire session time contains pauses between trials; rank only the median.
  const median=[...times].sort((a,b)=>a-b)[1];
  return {state:{...state,phase:'complete' as const,times},result:{score:median}};
}

const reaction:RankedEngine<ReactionState>={
  metric:'time',
  start:ctx=>beginReaction(0,[],ctx),
  view(state,ctx){
    const t=(en:string,es:string)=>say(ctx.locale,en,es);
    const detail=t('Median of three trials. An early or missed signal counts as 2,500 ms. Network latency is included.','Mediana de tres intentos. Adelantarse o no responder cuenta como 2500 ms. Incluye la latencia de red.');
    const round=Math.min(state.times.length+1,reactionTrials)+' / '+reactionTrials;
    const action:RankButton=state.phase==='waiting'
      ? {label:t('Wait…','Espera…'),value:'react',tone:'muted',keys:['Space']}
      : state.phase==='ready'
      ? {label:t('GO!','¡YA!'),value:'react',tone:'good',keys:['Space']}
      : {label:t('Next attempt','Siguiente intento'),value:'next',keys:['Space']};
    const prompt=state.phase==='early'?t('Too early','Demasiado pronto'):
      state.phase==='slow'?t('The signal expired','La señal caducó'):
      state.phase==='recorded'?state.times.at(-1)+' ms':t('React to the signal','Reacciona a la señal');
    return {prompt,detail:round+' · '+detail,
      ...(state.phase==='complete'?{}:{buttons:[action]}),
      ...(state.phase==='waiting'?{auto:{value:'signal',delayMs:reactionPoll}}:
        state.phase==='ready'?{auto:{value:'expire',delayMs:Math.max(1,state.shownAt+reactionTimeoutMs-ctx.now)}}:{})};
  },
  step(state,value,ctx){
    if(state.phase==='waiting'){
      if(value==='react')return finishReaction(state,reactionTimeoutMs,'early');
      if(value!=='signal')return null;
      if(ctx.now<state.availableAt)return {state};
      return {state:{...state,phase:'ready',shownAt:ctx.now}};
    }
    if(state.phase==='ready'){
      const ms=ctx.now-state.shownAt;
      if(value==='expire')return ms>=reactionTimeoutMs?finishReaction(state,reactionTimeoutMs,'slow'):{state};
      if(value!=='react')return null;
      if(ms<minimumReactionMs)return finishReaction(state,reactionTimeoutMs,'early');
      if(ms>=reactionTimeoutMs)return finishReaction(state,reactionTimeoutMs,'slow');
      return finishReaction(state,ms,'recorded');
    }
    if(value==='next'&&['early','slow','recorded'].includes(state.phase))
      return {state:beginReaction(state.starts+1,state.times,ctx)};
    return null;
  },
};

const aimCells=20;
const aimDurationMs=14_000;
const aimMinimumMs=100;
type AimState={target:number;changes:number;hits:number;misses:number;endsAt:number;lastShotAt:number;complete:boolean};
const aim:RankedEngine<AimState>={
  metric:'points',
  start(ctx){
    const rng=seeded(ctx.seed,0x826cf00b,0);
    return {target:Math.floor(rng()*aimCells),changes:0,hits:0,misses:0,endsAt:ctx.now+aimDurationMs,lastShotAt:ctx.now,complete:false};
  },
  view(state,ctx){
    const t=(en:string,es:string)=>say(ctx.locale,en,es);
    const remaining=Math.max(0,state.endsAt-ctx.now);
    return {prompt:t('Hit the highlighted target','Acierta el blanco señalado'),
      detail:Math.ceil(remaining/1000)+' s · '+state.hits+' '+t('hits','aciertos')+' · '+state.misses+' '+t('misses','fallos'),
      grid:{columns:5,cells:Array.from({length:aimCells},(_,i)=>({label:i===state.target?'◎':'·',value:'hit:'+i,
        aria:i===state.target?t('Target','Blanco'):t('Empty spot','Casilla vacía')+' '+(i+1),
        tone:i===state.target?'active':'muted',disabled:state.complete||remaining<=0}))},
      ...(!state.complete?{auto:{value:'expire',delayMs:Math.max(1,remaining)}}:{})};
  },
  step(state,value,ctx){
    if(state.complete)return null;
    const shot=/^hit:(0|[1-9][0-9]?)$/.exec(value);
    if(value!=='expire'&&(!shot||Number(shot[1])>=aimCells))return null;
    if(ctx.now>=state.endsAt)return {state:{...state,complete:true},result:{score:Math.max(0,state.hits*100-state.misses*25),correct:state.hits}};
    if(value==='expire')return {state}; // An early timeout is just re-armed.
    if(!shot||ctx.now-state.lastShotAt<aimMinimumMs)return null;
    const index=Number(shot[1]);
    if(index!==state.target)return {state:{...state,lastShotAt:ctx.now,misses:state.misses+1}};
    const rng=seeded(ctx.seed,0x826cf00b,state.changes+1);
    const target=(state.target+1+Math.floor(rng()*(aimCells-1)))%aimCells;
    return {state:{...state,target,lastShotAt:ctx.now,changes:state.changes+1,hits:state.hits+1}};
  },
};

const maxOrbMs=75_000;

type OrbState={beginsAt:number;platform:number;jumps:number;launchAt:number|null;complete:boolean};
const orb:RankedEngine<OrbState>={
  metric:'points',
  start:ctx=>({beginsAt:ctx.now,platform:64,jumps:0,launchAt:null,complete:false}),
  view(state,ctx){
    const t=(en:string,es:string)=>say(ctx.locale,en,es);
    const elapsedMs=Math.max(0,ctx.now-state.beginsAt);
    const flightElapsedMs=state.launchAt===null?undefined:Math.max(0,ctx.now-state.launchAt);
    const label=t('Moving orb and landing pad','Esfera móvil y plataforma de aterrizaje');
    const motion={kind:'orb' as const,label,elapsedMs,targetBase:state.platform,...(flightElapsedMs===undefined?{}:{flightElapsedMs})};
    // Also supply a semantic text snapshot for players who cannot see the animation.
    const ball=Math.round(orbPositionAt(elapsedMs)), pad=Math.round(orbTargetAt(state.platform,elapsedMs));
    const remaining=maxOrbMs-elapsedMs;
    return {prompt:t('Time the landing','Calcula el aterrizaje'),
      detail:state.jumps+' '+t('jumps','saltos')+' · '+t('Orb','Esfera')+' '+ball+'% · '+t('Pad','Plataforma')+' '+pad+'% · '+t('Server timing includes network latency.','Los tiempos del servidor incluyen la latencia de red.'),
      motion,
      ...(!state.complete?{buttons:[{label:t('Jump','Saltar'),value:'jump',tone:'active',keys:['Space'],disabled:state.launchAt!==null},{label:t('End run','Terminar partida'),value:'end',disabled:state.launchAt!==null}],
        auto:state.launchAt===null?{value:'expire',delayMs:Math.max(1,remaining)}:
          {value:'land',delayMs:Math.max(1,orbFlightMs-(flightElapsedMs??0))}}:{})};
  },
  step(state,value,ctx){
    if(state.complete||!['jump','land','expire','end'].includes(value))return null;
    const finish=(jumps:number)=>({state:{...state,jumps,launchAt:null,complete:true},result:{score:jumps*120,correct:jumps}});
    const limit=state.beginsAt+maxOrbMs;
    if(state.launchAt!==null){
      if(value!=='land')return null;
      const landsAt=state.launchAt+orbFlightMs;
      if(ctx.now<landsAt)return {state};
      const elapsed=landsAt-state.beginsAt;
      if(Math.abs(orbPositionAt(elapsed)-orbTargetAt(state.platform,elapsed))>14)return finish(state.jumps);
      const jumps=state.jumps+1;
      if(landsAt>=limit||ctx.now>=limit)return finish(jumps);
      const platform=15+Math.floor(seeded(ctx.seed,0xdb09ea1a,jumps)()*69);
      return {state:{...state,jumps,platform,launchAt:null}};
    }
    if(ctx.now>=limit||value==='end')return finish(state.jumps);
    if(value==='expire')return {state};
    if(value!=='jump'||ctx.now-state.beginsAt<150)return null;
    return {state:{...state,launchAt:ctx.now}};
  },
};

export const rhythmEngines={'reaction-test':reaction,'aim-challenge':aim,'endless-jump':orb};
