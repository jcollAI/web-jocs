import { adjacentTiles, dropTile, makeSudoku, slidingStart } from '@/lib/games/puzzles';
import { random, shuffled } from '@/lib/games/random';
import type { RankContext, RankedEngine } from '@/lib/games/ranked-play';
import { say } from '@/lib/i18n';

const t = ({ locale }: RankContext, en: string, es: string) => say(locale, en, es);
function getIndex(value: string, prefix: string, limit: number) {
  if (!value.startsWith(prefix)) return null;
  const part = value.slice(prefix.length);
  if (!/^(?:0|[1-9]\d{0,2})$/.test(part)) return null;
  const index = Number(part);
  return index < limit ? index : null;
}

type SudokuState = { puzzle: number[]; solution: number[]; entries: number[]; selected: number };
const sudoku: RankedEngine<SudokuState> = {
  metric: 'time',
  start({seed}) {
    const { puzzle, solution } = makeSudoku(seed, 'standard');
    return { puzzle, solution, entries: [...puzzle], selected: puzzle.indexOf(0) };
  },
  view({ puzzle, entries, selected }, context) {
    const remaining = entries.filter(n => n === 0).length;
    return {
      prompt: t(context, 'Complete the Sudoku', 'Completa el sudoku'),
      detail: t(context, remaining+' empty cells · fastest valid solution wins', remaining+' casillas vacías · gana la solución válida más rápida'),
      grid: { columns: 9, cells: entries.map((n, i) => ({
        label: n ? String(n) : '', ...(puzzle[i] ? {} : {value:'cell:'+i}),
        aria: t(context, 'Row ', 'Fila ')+(Math.floor(i/9)+1)+t(context, ', column ', ', columna ')+(i%9+1)+' · '+(n||t(context, 'empty', 'vacía')),
        tone: selected===i ? 'active' : puzzle[i] ? 'muted' : (Math.floor(i/27)+Math.floor(i%9/3))%2 ? 'accent' : undefined,
      })) },
      buttons: [
        ...Array.from({ length: 9 }, (_, i) => ({label: String(i+1), value:'digit:'+(i+1)})),
        { label: '⌫', aria: t(context, 'Clear selected cell', 'Borrar la casilla seleccionada'), value:'digit:0' },
      ],
    };
  },
  step(state, value) {
    const { entries, selected, puzzle, solution } = state;
    if (entries.every((n,i) => n===solution[i])) return null;
    const cell = getIndex(value, 'cell:', 81);
    if (cell !== null) return puzzle[cell] || cell===selected ? null : {state:{...state, selected:cell}};
    const digit = getIndex(value, 'digit:', 10);
    if (digit===null || selected<0 || puzzle[selected] || entries[selected]===digit) return null;
    const next = entries.map((old,index)=>index===selected?digit:old);
    const solved = next.every((n,i)=>n===solution[i]);
    return { state:{...state,entries:next}, ...(solved ? {result:{score:0}} : {}) };
  },
};

const mergeCap = 5, mergeTurns = 42, mergeWidth = 5;
type MergeState = { columns: number[][]; tiles: number[]; turn: number; score: number };
const canDrop = (state:MergeState,i:number) => state.turn<mergeTurns &&
  (state.columns[i].length<mergeCap || state.columns[i].at(-1)===state.tiles[state.turn]);
const merge: RankedEngine<MergeState> = {
  metric: 'points',
  start({seed}) {
    const rng = random(seed);
    return {columns:Array.from({length:mergeWidth},()=>[]),tiles:Array.from({length:mergeTurns},()=>rng()<.76 ? 2 : 4),turn:0,score:0};
  },
  view(state, context) {
    const {columns,turn,tiles,score}=state;
    return {
      prompt:t(context, 'Drop and combine','Suelta y combina'),
      detail:score+' pts · '+turn+' / '+mergeTurns+' · '+t(context,'Next: ','Siguiente: ')+(tiles[turn]??'—'),
      grid:{columns:mergeWidth,cells:Array.from({length:mergeCap*mergeWidth},(_,i)=>{
        const n=columns[i%mergeWidth][mergeCap-1-Math.floor(i/mergeWidth)];
        return {label:n?String(n):'',tone:n?'accent':undefined};
      })},
      buttons:[
        ...columns.map((_,i)=>({label:'↓ '+(i+1),aria:t(context,'Drop in column ','Soltar en columna ')+(i+1),value:'drop:'+i,disabled:!canDrop(state,i)})),
        {label:t(context,'End run','Terminar partida'),value:'finish',disabled:turn===0},
      ],
    };
  },
  step(state,value) {
    if (!state.columns.some((_,i)=>canDrop(state,i))) return null;
    if (value==='finish') return state.turn>0 ? {state,result:{score:state.score}} : null;
    const i=getIndex(value,'drop:',mergeWidth);
    if(i===null || !canDrop(state,i)) return null;
    const drop=dropTile(state.columns[i],state.tiles[state.turn]);
    const next={...state,columns:state.columns.map((old,j)=>j===i?drop.column:old),turn:state.turn+1,score:state.score+drop.points};
    return {state:next,...(next.columns.some((_,j)=>canDrop(next,j))?{}:{result:{score:next.score}})};
  },
};

const memorySymbols = [
  ['☀','Sun','Sol'],['☾','Moon','Luna'],['★','Star','Estrella'],
  ['◆','Diamond','Diamante'],['♥','Heart','Corazón'],['♨','Flame','Llama'],
] as const;
type MemoryState = { deck:number[]; revealed:number[]; matched:number[]; moves:number };
const memory: RankedEngine<MemoryState> = {
  metric:'moves',
  start({seed}) {
    return {deck:shuffled(Array.from({length:12},(_,i)=>i%6),random(seed)),revealed:[],matched:[],moves:0};
  },
  view(state,context) {
    const {deck,revealed,matched,moves}=state;
    return {
      prompt:t(context,'Find the pairs','Encuentra las parejas'),
      detail:moves+t(context,' moves · ',' movimientos · ')+matched.length/2+' / 6',
      grid:{columns:4,cells:deck.map((id,i)=>{
        const found=matched.includes(i), faceUp=found||revealed.includes(i);
        const [glyph,en,es]=memorySymbols[id];
        return {
          label:faceUp?glyph:'?', value:'tile:'+i,
          aria:t(context,'Tile ','Ficha ')+(i+1)+(faceUp?' · '+t(context,en,es):''),
          tone:found?'good':faceUp?'active':undefined,
          disabled:faceUp||revealed.length===2,
        };
      })},
      ...(revealed.length===2?{buttons:[{label:t(context,'Turn tiles back','Volver a tapar'),value:'hide'}]}:{}),
    };
  },
  step(state,value) {
    if(state.matched.length===state.deck.length)return null;
    if(value==='hide')return state.revealed.length===2?{state:{...state,revealed:[]}}:null;
    const i=getIndex(value,'tile:',state.deck.length);
    if(i===null||state.revealed.length===2||state.revealed.includes(i)||state.matched.includes(i))return null;
    if(!state.revealed.length)return {state:{...state,revealed:[i]}};
    const pair=[...state.revealed,i];
    const equal=state.deck[pair[0]]===state.deck[i];
    const next={...state,revealed:equal?[]:pair,matched:equal?[...state.matched,...pair]:state.matched,moves:state.moves+1};
    return {state:next,...(next.matched.length===next.deck.length?{result:{score:0,moves:next.moves}}:{})};
  },
};

const slideSize=3, blank=slideSize**2-1;
type SlideState = { cells:number[]; moves:number };
const slide: RankedEngine<SlideState> = {
  metric:'moves',
  start({seed}) { return {cells:slidingStart(slideSize,seed), moves:0}; },
  view({cells,moves},context) {
    const hole=cells.indexOf(blank), adjacent=adjacentTiles(hole,slideSize);
    return {
      prompt:t(context,'Restore the picture','Reconstruye la imagen'),
      detail:moves+t(context,' moves · put the tiles in numerical order',' movimientos · ordena las fichas de menor a mayor'),
      grid:{columns:slideSize,cells:cells.map((tile,i)=>({
        label:tile===blank?'':String(tile+1), ...(tile===blank?{}:{
          value:'tile:'+i,
          asset:'/art/globe.webp',
          imagePosition:((tile%slideSize)/(slideSize-1)*100)+'% '+(Math.floor(tile/slideSize)/(slideSize-1)*100)+'%',
          imageSize:slideSize*100+'% '+slideSize*100+'%',
        }),
        aria:tile===blank?t(context,'Empty space','Espacio vacío'):t(context,'Tile ','Ficha ')+(tile+1),
        tone:adjacent.includes(i)?'active':undefined, disabled:!adjacent.includes(i),
      }))},
    };
  },
  step(state,value) {
    if(state.cells.every((n,i)=>n===i))return null;
    const hole=state.cells.indexOf(blank), i=getIndex(value,'tile:',state.cells.length);
    if(i===null||!adjacentTiles(hole,slideSize).includes(i))return null;
    const cells=[...state.cells];[cells[hole],cells[i]]=[cells[i],cells[hole]];
    const moves=state.moves+1;
    return {state:{cells,moves},...(cells.every((n,i)=>n===i)?{result:{score:0,moves}}:{})};
  },
};

export const puzzleEngines = { sudoku, 'number-merge':merge, 'memory-match':memory, 'puzzle-master':slide };
