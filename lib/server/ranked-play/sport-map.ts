import { say } from '@/lib/i18n';
import type { RankCell, RankContext, RankedEngine } from '@/lib/games/ranked-play';
import { clubs } from '@/lib/games/football';
import { playerMatches, playersFor, solveCrossing, type crossingBoard } from '@/lib/games/football-crossing';
import { matchLineups, matchSolution, positionNames } from '@/lib/games/football-fixtures';
import { radarDistance, radarGuess, radarTarget, territoryScore } from '@/lib/games/football-play';
import { practiceCountries } from '@/lib/games/geography';
import mapPaths from '@/lib/games/world-map.json';
import { random, shuffled } from '@/lib/games/random';

const tr = (ctx: RankContext, en: string, es: string) => say(ctx.locale,en,es);
const input = (label: string) => ({label,prefix:'guess:',maxLength:85});
const guess = (value:string) => value.startsWith('guess:') && value.length<=91 ? value.slice(6).trim() : '';
const slot = (value:string,size:number) => /^slot:\d{1,2}$/.test(value) && Number(value.slice(5))<size ? Number(value.slice(5)) : -1;

type LineupState = {fixture:number; selection:number; filled:Record<number,string>; wrong:number; note?:string};
const lineup:RankedEngine<LineupState> = {
  metric:'correct',
  start: ({seed})=>({fixture:(seed>>>0)%matchLineups.length,selection:0,filled:{},wrong:0}),
  view: (state,ctx)=>{
    const match=matchLineups[state.fixture];
    const label=(index:number)=>positionNames[match.slots[index].position][ctx.locale]+' · '+(index+1);
    return {
      prompt:match.team[ctx.locale]+' × '+match.opponent[ctx.locale]+' · '+match.season,
      detail:[match.competition[ctx.locale],tr(ctx,'Errors left','Fallos restantes')+': '+(5-state.wrong),state.note].filter(Boolean).join(' · '),
      grid:{columns:3,cells:match.slots.map((_,i)=>({label:state.filled[i]??label(i),value:'slot:'+i,
        tone:state.filled[i]?'good':state.selection===i?'active':undefined,disabled:Boolean(state.filled[i])}))},
      input:input(tr(ctx,'Name the starter','Escribe el titular')+' · '+label(state.selection)),
      buttons:[{label:tr(ctx,'End attempt','Terminar intento'),value:'end'}],
    };
  },
  step: (state,value,ctx)=>{
    const match=matchLineups[state.fixture];
    const count=Object.keys(state.filled).length;
    if(value==='end')return {state,result:{score:count*100,correct:count}};
    const next=slot(value,match.slots.length);
    if(next>=0)return state.filled[next]?null:{state:{...state,selection:next,note:undefined}};
    const name=guess(value);
    if(!name||state.filled[state.selection])return null;
    const player=matchSolution(match,state.selection,name,new Set(Object.values(state.filled)));
    if(!player){
      const wrong=state.wrong+1;
      const updated={...state,wrong,note:tr(ctx,'Wrong position, unknown name or already used.','Posición incorrecta, nombre desconocido o ya utilizado.')};
      return wrong>=5?{state:updated,result:{score:count*100,correct:count}}:{state:updated};
    }
    const filled={...state.filled,[state.selection]:player.name};
    const open=match.slots.findIndex((_,i)=>!filled[i]);
    const updated={...state,filled,selection:open>=0?open:state.selection,note:tr(ctx,'Correct','Correcto')+': '+player.name};
    return open<0?{state:updated,result:{score:1100,correct:11}}:{state:updated};
  },
};

type Player=ReturnType<typeof playersFor>[number];
type CrossingBoard=ReturnType<typeof crossingBoard>;
type Club=keyof typeof clubs;
// Generated with crossingBoard(seed,3). Cache a representative set of layouts rather
// than enumerating every possible club partition on the Worker's first request.
const layouts: readonly (readonly [readonly Club[],readonly Club[]])[]=[
  [['che','man','bar'],['ars','juv','liv']],
  [['man','psg','juv'],['che','ars','mun']],
  [['dor','mil','liv'],['bay','inter','psg']],
  [['psg','atm','bay'],['aja','che','mil']],
  [['dor','juv','ben'],['man','ars','bay']],
  [['val','che','psg'],['nap','atm','ben']],
  [['val','aja','che'],['juv','atm','bar']],
  [['bay','juv','mil'],['bar','mun','che']],
  [['mil','ars','atm'],['bay','aja','bar']],
  [['ars','juv','atm'],['mil','aja','liv']],
  [['liv','ars','inter'],['aja','mil','man']],
  [['aja','nap','mil'],['liv','inter','rma']],
  [['ars','man','aja'],['mun','inter','psg']],
  [['rma','bar','inter'],['che','mil','juv']],
  [['bar','inter','mil'],['aja','psg','ars']],
  [['mun','man','bar'],['rma','psg','dor']],
  [['liv','man','che'],['dor','bar','bay']],
  [['man','rma','bay'],['juv','liv','val']],
  [['rma','psg','che'],['dor','ars','inter']],
  [['aja','rma','dor'],['ars','mun','psg']],
  [['bay','inter','rma'],['atm','man','ars']],
  [['dor','mun','che'],['mil','bar','rma']],
  [['juv','nap','aja'],['bar','inter','psg']],
  [['mun','bar','ben'],['psg','man','juv']],
];
function rankedCrossing(seed:number):CrossingBoard{
  const rng=random(seed);
  const [a,b]=layouts[Math.floor(rng()*layouts.length)];
  const swap=rng()<0.5;
  const rows=shuffled(swap?b:a,rng),cols=shuffled(swap?a:b,rng);
  return {rows,cols,cells:rows.flatMap((row)=>cols.map((col)=>[row,col] as const))};
}

type Tile={ owner:0|1|2; player?:Player };
type CrossingState={board:CrossingBoard; selected:number; tiles:Record<number,Tile>; wrong:number; note?:string};
function fixed(tiles:CrossingState['tiles']):Record<number,Player>{
  const result:Record<number,Player>={};
  for(const [i,tile] of Object.entries(tiles))if(tile.player)result[Number(i)]=tile.player;
  return result;
}
const gridScore=(tiles:CrossingState['tiles'],count:number)=>territoryScore(Array.from({length:count},(_,i)=>tiles[i]?.owner),Math.sqrt(count),1);
const CPUScore=(tiles:CrossingState['tiles'],count:number)=>territoryScore(Array.from({length:count},(_,i)=>tiles[i]?.owner),Math.sqrt(count),2);
const countClaims=(tiles:CrossingState['tiles'])=>Object.values(tiles).filter((t)=>t.owner===1).length;
const pairName=(pair:CrossingBoard['cells'][number])=>clubs[pair[0]]+' × '+clubs[pair[1]];

function crossingEngine(territory:boolean):RankedEngine<CrossingState>{
  const result=(state:CrossingState)=>{
    const correct=countClaims(state.tiles);
    return {state,result:{score:territory?gridScore(state.tiles,state.board.cells.length)*100:correct*100,correct}};
  };
  return {
    metric:territory?'points':'correct',
    start:({seed})=>({board:rankedCrossing(seed),selected:0,tiles:{},wrong:0}),
    view:(state,ctx)=>{
      const {board,tiles}=state;
      const label=territory?tr(ctx,'Claim territory against the computer','Conquista zonas contra el ordenador'):tr(ctx,'Find a player who played for both clubs','Encuentra un jugador que jugó en los dos clubes');
      const detail=territory?tr(ctx,'You / Computer','Tú / Ordenador')+': '+gridScore(tiles,9)+' / '+CPUScore(tiles,9):tr(ctx,'Errors left','Fallos restantes')+': '+(5-state.wrong);
      return {
        prompt:label,detail:detail+(state.note?' · '+state.note:''),
        grid:{columns:4,cells:[
          {label:''},...board.cols.map((code)=>({label:clubs[code],tone:'muted'} as const)),
          ...board.rows.flatMap((row,r):RankCell[]=>[{label:clubs[row],tone:'muted'},...board.cols.map((_,c):RankCell=>{
            const i=r*3+c,tile=tiles[i];
            return {label:tile?.player?.name??(tile?tr(ctx,'Blocked','Bloqueada'):'+'),value:'slot:'+i,
              aria:pairName(board.cells[i])+(tile?.player?' · '+tile.player.name:''),
              tone:tile?.owner===1?'good':tile?.owner===2?'bad':tile?'muted':state.selected===i?'active':undefined,
              disabled:Boolean(tile)};
          })]),
        ]},
        input:input(pairName(board.cells[state.selected])),
        buttons:territory?[{label:tr(ctx,'Pass and block','Pasar y bloquear'),value:'pass'}]:
          [{label:tr(ctx,'End attempt','Terminar intento'),value:'end'}],
      };
    },
    step:(state,value,ctx)=>{
      const {board,selected,tiles}=state;
      if(value==='end'&&!territory)return result(state);
      const next=slot(value,board.cells.length);
      if(next>=0)return tiles[next]?null:{state:{...state,selected:next,note:undefined}};
      const pass=territory&&value==='pass';
      const name=guess(value);
      if((!name&&!pass)||tiles[selected])return null;
      const used=fixed(tiles);
      const candidate=pass?undefined:playersFor(board.cells[selected]).find((p)=>playerMatches(p,name));
      if(candidate&&Object.values(used).some((p)=>p.name===candidate.name))
        return {state:{...state,note:tr(ctx,'That player is already on the board.','Ese jugador ya está en el tablero.')}};
      const solution=solveCrossing(board.cells,candidate?{...used,[selected]:candidate}:used);
      if(candidate&&!solution)
        return {state:{...state,note:tr(ctx,'That fit would leave another square without a solution.','Esa respuesta dejaría otra casilla sin solución.')}};
      if(!candidate&&!pass&&!territory){
        const wrong=state.wrong+1;
        const updated={...state,wrong,note:tr(ctx,'No match for both clubs.','No coincide con ambos clubes.')};
        return wrong>=5?result(updated):{state:updated};
      }
      const updatedTiles:CrossingState['tiles']={...tiles,[selected]:candidate?{owner:1,player:candidate}:{owner:0}};
      let note=candidate?tr(ctx,'Correct','Correcto')+': '+candidate.name:tr(ctx,'Space blocked','Zona bloqueada');
      if(territory&&solution){
        const available=board.cells.map((_,i)=>i).filter((i)=>!updatedTiles[i]);
        if(available.length){
          const potential=(i:number)=>CPUScore({...updatedTiles,[i]:{owner:2}},board.cells.length);
          const best=available.reduce((a,b)=>potential(a)>=potential(b)?a:b);
          updatedTiles[best]={owner:2,player:solution[best]};
          note+=' · '+tr(ctx,'Computer','Ordenador')+': '+solution[best].name;
        }
      }
      const open=board.cells.findIndex((_,i)=>!updatedTiles[i]);
      const updated={...state,tiles:updatedTiles,selected:open>=0?open:selected,note};
      return open<0?result(updated):{state:updated};
    },
  };
}

type RadarState={guessNames:string[];hint:boolean;note?:string};
const radar:RankedEngine<RadarState>={
  metric:'points',
  start:()=>({guessNames:[],hint:false}),
  view:(state,ctx)=>{
    const target=radarTarget(ctx.seed);
    const hints=state.guessNames.map((name)=>{
      const distance=radarDistance(target,radarGuess(name)!);
      return name+' · '+distance.score+'% · '+(distance.nation?tr(ctx,'same national team','misma selección'):tr(ctx,'different national team','selección distinta'))+
        ' · '+(distance.role?tr(ctx,'same position','misma posición'):tr(ctx,'different position','posición distinta'))+' · '+
        distance.shared.length+' '+tr(ctx,'shared clubs','clubes en común');
    });
    return {prompt:tr(ctx,'Find the mystery player','Encuentra al futbolista secreto'),
      detail:[state.guessNames.length+' / 9 '+tr(ctx,'guesses','intentos'),state.hint?tr(ctx,'Position','Posición')+': '+target.roleName[ctx.locale]:'',state.note].filter(Boolean).join(' · '),
      ...(hints.length&&{grid:{columns:1,cells:hints.map((label)=>({label}))}}),input:input(tr(ctx,'Footballer','Futbolista')),
      buttons:[...(!state.hint?[{label:tr(ctx,'Position hint','Pista de posición'),value:'hint'}]:[]),
        {label:tr(ctx,'Give up','Rendirse'),value:'end'}]};
  },
  step:(state,value,ctx)=>{
    if(value==='hint')return state.hint?null:{state:{...state,hint:true,note:undefined}};
    if(value==='end')return {state,result:{score:0,correct:0}};
    const name=guess(value);
    if(!name)return null;
    const player=radarGuess(name);
    if(!player)return {state:{...state,note:tr(ctx,'Player not found in the roster.','Futbolista no encontrado en la lista.')}};
    if(state.guessNames.includes(player.name))return {state:{...state,note:tr(ctx,'You have already tried this player.','Ya has probado con ese jugador.')}};
    const updated={...state,guessNames:[...state.guessNames,player.name],note:undefined};
    const count=updated.guessNames.length;
    return player.name===radarTarget(ctx.seed).name?{state:updated,result:{score:Math.max(100,(10-count)*100-(state.hint?50:0)),correct:1}}
      :count>=9?{state:updated,result:{score:0,correct:0}}:{state:updated};
  },
};

type AtlasState={round:number;correct:number;note?:string};
const mapCountries=practiceCountries.filter((c)=>mapPaths.some(([iso])=>iso.toLowerCase()===c.iso));
function atlasRound(seed:number,round:number){
  const rng=random(seed);
  const target=shuffled(mapCountries,rng)[round];
  const options=shuffled([target,...shuffled(mapCountries.filter((c)=>c!==target),rng).slice(0,3)],rng);
  return {target,options};
}
const atlas:RankedEngine<AtlasState>={
  metric:'correct',
  start:()=>({round:0,correct:0}),
  view:(state,ctx)=>{
    const {target,options}=atlasRound(ctx.seed,state.round);
    const candidates=options.map((c,i)=>({iso:c.iso,value:'region:'+String(i),label:'ABCD'[i]}));
    return {
      prompt:tr(ctx,'Find','Localiza')+' '+target.name[ctx.locale],
      detail:(state.round+1)+' / 5'+(state.note?' · '+state.note:''),
      map:{label:tr(ctx,'World map with candidate regions','Mapa mundial con regiones candidatas'),candidates},
      buttons:candidates.map(({value,label})=>({label,value,aria:tr(ctx,'Region','Región')+' '+label})),
    };
  },
  step:(state,value,ctx)=>{
    if(!/^region:[0-3]$/.test(value))return null;
    const {target,options}=atlasRound(ctx.seed,state.round);
    const correct=options[Number(value.slice(7))].iso===target.iso;
    const updated={round:state.round+1,correct:state.correct+Number(correct),
      note:correct?tr(ctx,'Previous answer: correct.','Respuesta anterior: correcta.'):tr(ctx,'Previous answer: incorrect.','Respuesta anterior: incorrecta.')};
    return updated.round===5?{state:updated,result:{score:updated.correct*100,correct:updated.correct}}:{state:updated};
  },
};

export const sportMapEngines={
  'starting-eleven':lineup,
  'football-grid':crossingEngine(false),
  'touchline-rivals':crossingEngine(true),
  'player-radar':radar,
  'map-finder':atlas,
};
