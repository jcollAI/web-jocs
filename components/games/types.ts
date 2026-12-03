import type { Game } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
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
  onFinish: (score: number, summary?: string) => void;
};

export const roundsByDifficulty = { easy: 3, standard: 5, hard: 7 } as const;
