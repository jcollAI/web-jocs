import 'server-only';
import { createHmac } from 'node:crypto';
import { bilingual as b, type Text } from '@/lib/i18n';
import { countries } from '@/lib/games/geography';
import { footballers } from '@/lib/games/football';
import { dayNumber,modulo,normalize,random,shuffled } from '@/lib/games/random';

export const rankedChallenges=['world','football'] as const;
export type RankedChallenge=typeof rankedChallenges[number];
export type RankedQuestion={prompt:Text; choices?:Text[]; valid:string[]; explanation:Text};
export type RankedView={ id:string; challenge:RankedChallenge; day:string; round:number; score:number; state:'playing'|'complete'|'expired';
  question?:{prompt:Text;choices?:Text[]} };
export const rankPeriods=['daily','weekly','monthly','all'] as const;
export type RankPeriod=typeof rankPeriods[number];

export function rankedQuestionSet(challenge:RankedChallenge,date:string,secret:string):RankedQuestion[]{
  const seed=createHmac('sha256',secret).update('kivorra/ranked/v1/'+challenge).digest().readUInt32BE(0);
  const rng=random(seed+dayNumber(date)*1597);
  const window=(length:number)=>Array.from({length:5},(_,index)=>modulo(dayNumber(date)*5+index,length));
  if(challenge==='world'){
    const pool=shuffled(countries,random(seed));
    return window(pool.length).map((index)=>{
      const country=pool[index];
      const choices=shuffled([country,...shuffled(pool.filter((entry)=>entry!==country),rng).slice(0,3)],rng);
      return {prompt:b('What is the capital of '+country.name.en+'?','¿Cuál es la capital de '+country.name.es+'?'),choices:choices.map((entry)=>entry.capital),
        valid:[String(choices.indexOf(country))],explanation:country.capital};
    });
  }
  const pool=shuffled(footballers,random(seed));
  return window(pool.length).map((index)=>{
    const player=pool[index];
    const path=player.path.join(' → ');
    return {prompt:b(path,path.replaceAll('loan','cesión')), valid:[player.name,...player.aliases].map(normalize),explanation:b(player.name,player.name)};
  });
}

export function periodStart(period:RankPeriod,today:string){
  const utc=new Date(today+'T00:00:00.000Z');
  if(period==='all')return '1970-01-01';
  if(period==='weekly')utc.setUTCDate(utc.getUTCDate()-(utc.getUTCDay()+6)%7);
  if(period==='monthly')utc.setUTCDate(1);
  return utc.toISOString().slice(0,10);
}
