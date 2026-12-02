import type { Difficulty } from '../storage';

const maxHistory = 128;
const memory = new Map<string,string[]>();
const storagePending = new Set<string>();
const historyKey = (game: string,difficulty: Difficulty) => `kivorra.quiz-history.v1.${game}.${difficulty}`;

export function readQuizHistory(game: string,difficulty: Difficulty): readonly string[] {
  const key=historyKey(game,difficulty);
  if(storagePending.has(key))return memory.get(key)??[];
  try {
    const raw=window.localStorage.getItem(key);
    if(raw===null)return memory.get(key)??[];
    const parsed: unknown=JSON.parse(raw);
    if(Array.isArray(parsed))return [...new Set(parsed.slice(0,maxHistory).filter((value): value is string =>
      typeof value==='string'&&value.length<=128))];
  } catch { /* Continue without persistent storage. */ }
  return memory.get(key)??[];
}

export function rememberQuizQuestion(game: string,difficulty: Difficulty,id: string) {
  const key=historyKey(game,difficulty);
  const recent=readQuizHistory(game,difficulty);
  if(recent[0]===id)return;
  const next=[id,...recent.filter((previous)=>previous!==id)].slice(0,maxHistory);
  memory.set(key,next);
  try {
    window.localStorage.setItem(key,JSON.stringify(next));
    storagePending.delete(key);
  } catch { storagePending.add(key); }
}
