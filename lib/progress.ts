export type Difficulty = 'easy' | 'standard' | 'hard';
export type Result = { id: string; game: string; score: number; minutesMs: number; time: number; day?: string; difficulty: Difficulty };
export type ProgressRecord = { game: string; difficulty: Difficulty; best: number; runs: number };
export type ProgressSummary = { records: ProgressRecord[]; activeDays: string[]; minutesMs: number };
export type PlayerProgress = {
  favorites: string[];
  recent: string[];
  visited: string[];
  results: Result[];
  summary?: ProgressSummary;
};
export type PlayerProgressOperation =
  | { action:'favorite'; game:string; saved:boolean }
  | { action:'visit'; game:string; time:number }
  | { action:'result'; result:Result };

export function applyProgressOperation<T extends PlayerProgress>(state:T, operation:PlayerProgressOperation):T {
  if(operation.action==='favorite'){
    const {game,saved}=operation;
    return {...state,favorites:saved?[...new Set([...state.favorites,game])]:state.favorites.filter((id)=>id!==game)};
  }
  if(operation.action==='visit'){
    const {game}=operation;
    return {...state,recent:[game,...state.recent.filter((id)=>id!==game)].slice(0,10),
      visited:[...new Set([...state.visited,game])]};
  }
  const {result}=operation;
  if(state.results.some((item)=>item.id===result.id))return state;
  const summary=state.summary;
  if(!summary)return {...state,results:[result,...state.results].slice(0,350)};
  const previous=summary.records.find((row)=>row.game===result.game&&row.difficulty===result.difficulty);
  const updated={game:result.game,difficulty:result.difficulty,best:Math.max(result.score,previous?.best??0),runs:(previous?.runs??0)+1};
  return {...state,results:[result,...state.results].slice(0,350),summary:{
    records:[...summary.records.filter((row)=>row!==previous),updated],
    activeDays:result.day?[...new Set([...summary.activeDays,result.day])]:summary.activeDays,
    minutesMs:summary.minutesMs+result.minutesMs,
  }};
}
