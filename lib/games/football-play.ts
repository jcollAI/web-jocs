import { bilingual as b } from '../i18n';
import { footballers, practiceFootballers } from './football';
import { crossingPlayers } from './football-crossing';
import { modulo, normalize, random } from './random';

const roleNames={
  back:b('Defence','Defensa'), mid:b('Midfield','Centrocampo'), front:b('Attack','Ataque'), keeper:b('Goalkeeper','Portero'),
};
type Role=keyof typeof roleNames;
const roleOf=(text:string):Role => /goalkeeper/i.test(text)?'keeper':/midfielder/i.test(text)?'mid':/back|defender/i.test(text)?'back':'front';
const extra: readonly [string,string,string,Role][] = [
  ['Mohamed Salah','Egypt','Egipto','front'],['Kylian Mbappé','France','Francia','front'],
  ['Cesc Fàbregas','Spain','España','mid'],['Xabi Alonso','Spain','España','mid'],
  ['Toni Kroos','Germany','Alemania','mid'],['Mats Hummels','Germany','Alemania','back'],
  ['Christian Eriksen','Denmark','Dinamarca','mid'],['Dani Alves','Brazil','Brasil','back'],
  ['Thiago Silva','Brazil','Brasil','back'],['Sergio Ramos','Spain','España','back'],
  ['Petr Čech','Czechia','Chequia','keeper'],['Keylor Navas','Costa Rica','Costa Rica','keeper'],
  ['Gianluigi Donnarumma','Italy','Italia','keeper'],['Jasper Cillessen','Netherlands','Países Bajos','keeper'],
  ['Pepe Reina','Spain','España','keeper'],['David Silva','Spain','España','mid'],
  ['Nicolas Anelka','France','Francia','front'],['Olivier Giroud','France','Francia','front'],
  ['Luis Suárez','Uruguay','Uruguay','front'],['Edinson Cavani','Uruguay','Uruguay','front'],
  ['Alexis Sánchez','Chile','Chile','front'],['Achraf Hakimi','Morocco','Marruecos','back'],
  ['Christian Pulisic','United States','Estados Unidos','front'],['Matteo Darmian','Italy','Italia','back'],
  ['Patrick Vieira','France','Francia','mid'],['Arjen Robben','Netherlands','Países Bajos','front'],
];
const countries: Record<string,ReturnType<typeof b>> = {
  Argentine:b('Argentina','Argentina'), Portuguese:b('Portugal','Portugal'), Swedish:b('Sweden','Suecia'),
  Brazilian:b('Brazil','Brasil'), Spanish:b('Spain','España'), Dutch:b('Netherlands','Países Bajos'),
  English:b('England','Inglaterra'), Italian:b('Italy','Italia'), French:b('France','Francia'),
  Bulgarian:b('Bulgaria','Bulgaria'),Mexican:b('Mexico','México'),Romanian:b('Romania','Rumanía'),
  Liberian:b('Liberia','Liberia'),Ivorian:b('Côte d’Ivoire','Costa de Marfil'), South:b('South Korea','Corea del Sur'),
  Cameroonian:b('Cameroon','Camerún'), Polish:b('Poland','Polonia'),
};

const toRadar=(p: typeof footballers[number])=>({
  name:p.name,aliases:p.aliases,clubs:p.clubs,nation:countries[p.hint.en.split(' ')[0]],role:roleOf(p.hint.en),
});
export const radarPlayers = [...footballers.map(toRadar),...extra.map(([name,en,es,role])=>{
  const p=crossingPlayers.find((entry)=>entry.name===name);
  if(!p)throw new Error('Missing player for Radar: '+name);
  return { ...p, nation:b(en,es),role };
}),...practiceFootballers.slice(footballers.length).map(toRadar)].map((p)=>({...p,roleName:roleNames[p.role]}));
type RadarPlayer=typeof radarPlayers[number];

export function radarTarget(seed: number, day?: number) {
  return radarPlayers[day===undefined?Math.floor(random(seed)()*radarPlayers.length):modulo(day,footballers.length+extra.length)];
}
export function radarGuess(value: string) {
  const key=normalize(value);
  return radarPlayers.find((p)=>[p.name,...p.aliases].some((name)=>normalize(name)===key));
}
export function radarDistance(target: RadarPlayer, guess: RadarPlayer) {
  const exact=target.name===guess.name;
  const nation=target.nation.en===guess.nation.en;
  const role=target.role===guess.role;
  const shared=guess.clubs.filter((club)=>target.clubs.includes(club));
  return {exact,nation,role,shared,score:exact?100:(nation?30:0)+(role?25:0)+Math.min(40,shared.length*20)};
}

export function territoryScore(board: readonly (0|1|2|undefined)[], size: number, side: 1|2) {
  return board.reduce<number>((score,owner,index)=>{
    if(owner!==side)return score;
    const right=index%size<size-1&&board[index+1]===side;
    const below=board[index+size]===side;
    return score+2+Number(right)+Number(below);
  },0);
}
