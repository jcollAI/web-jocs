import { games } from '@/lib/catalog';
import type { GameGuide } from './types';
import { sportsGuides } from './sports';
import { knowledgeGuides } from './knowledge';
import { wordGuides } from './words';
import { logicGuides } from './logic';
import { arcadeGuides } from './arcade';

export const gameGuides={
  ...sportsGuides,...knowledgeGuides,...wordGuides,...logicGuides,...arcadeGuides,
} as Record<string,GameGuide>;

export function gameGuide(id:string): GameGuide {
  const guide=gameGuides[id];
  if(!guide)throw new Error('Missing guide for '+id);
  return guide;
}

export const hasEveryGameGuide=()=>games.length===Object.keys(gameGuides).length&&games.every(game=>Boolean(gameGuides[game.id]));
