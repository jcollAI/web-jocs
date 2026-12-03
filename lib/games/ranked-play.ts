import type { Locale } from '@/lib/i18n';

export type RankMetric = 'points' | 'correct' | 'time' | 'moves';
export type RankTone = 'active' | 'good' | 'bad' | 'muted' | 'accent';
export type RankButton = { label: string; value: string; aria?: string; tone?: RankTone; disabled?: boolean; keys?: string[] };
export type RankCell = { label: string; value?: string; aria?: string; tone?: RankTone; disabled?: boolean; asset?: string; imagePosition?: string; imageSize?: string };
export type RankBoard = {
  prompt: string;
  detail?: string;
  grid?: { columns: number; cells: RankCell[] };
  map?: { label: string; candidates: { iso: string; value: string; label: string }[] };
  motion?: {kind: 'orb'; label: string; elapsedMs: number; targetBase: number; flightElapsedMs?: number};
  buttons?: RankButton[];
  input?: { label: string; placeholder?: string; maxLength?: number; prefix?: string };
  auto?: { value: string; delayMs: number };
};
export type RankResult = { score: number; correct?: number; moves?: number };
export type RankContext = { locale: Locale; now: number; started: number; last: number; seed: number };
export interface RankedEngine<T> {
  metric: RankMetric;
  start(context: RankContext): T;
  view(state: T, context: RankContext): RankBoard;
  step(state: T, value: string, context: RankContext): { state: T; result?: RankResult } | null;
}

export const rankedPlayGameIds = [
  'starting-eleven', 'football-grid', 'map-finder', 'daily-word', 'hangman',
  'word-search', 'crossword-challenge', 'seven-letters', 'sudoku', 'number-merge',
  'memory-match', 'puzzle-master', 'snake', 'falling-blocks', 'reaction-test',
  'aim-challenge', 'endless-jump', 'touchline-rivals', 'player-radar',
] as const;
export type RankedPlayGame = typeof rankedPlayGameIds[number];
export const hasRankedPlay = (game: string): game is RankedPlayGame =>
  rankedPlayGameIds.includes(game as RankedPlayGame);
export type RankedPlayView = {
  run: string; revision: number; day: string; state: 'playing' | 'complete' | 'expired';
  metric: RankMetric; board?: RankBoard; result?: RankResult;
};
export type RankedPlayRow = {
  alias: string; place: number; gamesPlayed: number; durationMs: number;
  best: number; correct: number; bestMoves: number | null;
};
