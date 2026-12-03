import { gameById } from '@/lib/catalog';

export type InputValue=string|number|boolean|number[];
export type NormalAction={kind:string;value?:InputValue;at:number};
export type NormalResult={score:number;correct?:number};
export type NormalTicket={id:string;seed:number};
export const normalRankEvent='kivorra.normal-result.saved';
export const maxNormalActions=6000;
export const maxNormalDuration=20*60_000;
export const normalRankable=(game:string)=>Boolean(gameById(game));
