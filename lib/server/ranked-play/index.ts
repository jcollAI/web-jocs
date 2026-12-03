import 'server-only';

import type { RankedEngine, RankedPlayGame } from '@/lib/games/ranked-play';
import { sportMapEngines } from './sport-map';
import { wordEngines } from './words';
import { puzzleEngines } from './puzzles';
import { arcadeBoardEngines } from './arcade-board';
import { rhythmEngines } from './rhythm';

// Each game owns its state type. We erase it only at the storage boundary;
// the database key and rule version select the same reducer for the entire run.
export const rankedPlayEngines = {
  ...sportMapEngines, ...wordEngines, ...puzzleEngines, ...arcadeBoardEngines, ...rhythmEngines,
} as Record<RankedPlayGame, RankedEngine<unknown>>;
