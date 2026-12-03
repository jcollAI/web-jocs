import type { Game } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import type { InputValue } from '@/lib/games/normal-rank';
import type { Difficulty } from '@/lib/storage';

export type RunProps = {
  locale: Locale;
  game: Game;
  seed: number;
  day?: number;
  endless?: boolean;
  scope?: string;
  difficulty: Difficulty;
  paused: boolean;
  ranked?: boolean;
  record?: (kind:string,value?:InputValue)=>void;
  rankedRunId?: string;
  onFinishVerified?: (score:number, summary?:string)=>void;
  onFinish: (score: number, summary?: string) => void;
};

export const roundsByDifficulty = { easy: 3, standard: 5, hard: 7 } as const;
