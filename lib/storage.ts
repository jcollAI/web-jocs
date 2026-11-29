'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { dayNumber, utcDate } from './games/random';

export type Difficulty = 'easy' | 'standard' | 'hard';
export type Result = { id: string; game: string; score: number; minutesMs: number; time: number; day?: string; difficulty: Difficulty };
export type ArcadeState = {
  favorites: string[];
  recent: string[];
  visited: string[];
  results: Result[];
  theme: 'light' | 'dark';
  consent: { analytics: boolean; advertising: boolean } | null;
};
export const emptyState: ArcadeState = { favorites: [], recent: [], visited: [], results: [], theme: 'dark', consent: null };
const key = 'kivorra.player.v1';
const emptySnapshot = JSON.stringify(emptyState);
let sessionSnapshot = emptySnapshot;
function snapshot() {
  try {
    return window.localStorage.getItem(key) ?? sessionSnapshot;
  } catch {
    return sessionSnapshot;
  }
}
function parse(value: string): ArcadeState {
  try {
    const data = JSON.parse(value) as Partial<ArcadeState>;
    return { ...emptyState, ...data };
  } catch {
    return emptyState;
  }
}
const serverSnapshot = () => emptySnapshot;
function subscribe(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener('arcade-state', listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener('arcade-state', listener);
  };
}
export function useArcade() {
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return useMemo(() => parse(value), [value]);
}
export function updateArcade(update: (state: ArcadeState) => ArcadeState) {
  const next = update(parse(snapshot()));
  sessionSnapshot = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, sessionSnapshot);
  } catch { /* Keep the current tab usable when storage is unavailable. */ }
  window.dispatchEvent(new Event('arcade-state'));
}
export function visitGame(game: string) {
  updateArcade((state) => ({ ...state, recent: [game, ...state.recent.filter((id) => id !== game)].slice(0, 10),
    visited: state.visited.includes(game) ? state.visited : [...state.visited,game] }));
}
export function addResult(result: Result) {
  updateArcade((state) => state.results.some((entry) => entry.id === result.id) ? state :
    ({ ...state, results: [result, ...state.results].slice(0, 350) }));
}
export function streaks(results: readonly Result[], today = utcDate()) {
  const days = [...new Set(results.flatMap((result) => result.day ? [dayNumber(result.day)] : []))].sort((a,b) => a-b);
  let run = 0;
  let best = 0;
  let previous = -Infinity;
  for (const day of days) {
    run = day === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { best, current: previous >= dayNumber(today) - 1 ? run : 0 };
}
