import { gameById } from '@/lib/catalog';
import type { Text } from '@/lib/i18n';

export const GAME_LEADERBOARD_LIMIT=50;
export const GAME_RANKED_ROUNDS=5;

export function gameRankingMode(gameId:string):'world'|'football'|'quiz'|undefined {
  if(gameId==='capital-challenge')return 'world';
  if(gameId==='football-journey')return 'football';
  const game=gameById(gameId);
  if(game?.engine==='quiz'||game?.engine==='compare'||['guess-the-player','movie-detective','timeline'].includes(gameId))return 'quiz';
}

export type PersonalStanding={alias:string;place:number|null};
export type StandingsMeta={viewer?:PersonalStanding|null;sessionUnavailable?:boolean};
export type GameRankingRow={place:number;username:string;gamesPlayed:number;durationMs:number;correctAnswers:number;bestScore:number};
export type GameQuizView={id:string;day:string;round:number;correctAnswers:number;state:'playing'|'complete'|'expired';
  question?:({prompt:Text}&({input?:'choice';choices:Text[];imageUrl?:string}|{input:'written'}|{input:'order';entries:Text[]}))};
export type GameQuizFeedback={correct:boolean;correctAnswer:Text;explanation:Text};
