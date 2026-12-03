import { bilingual as b } from '../i18n';
import { clubs, practiceFootballers, type ClubId } from './football';
import { crossingPlayers } from './football-crossing';
import { radarPlayers } from './football-play';
import { footballStats } from './football-stats';
import { normalize } from './random';

export const footballScopeLabels={
  all:b('All leagues in the game','Todas las ligas del juego'),
  'top-five':b('Top five European leagues','Cinco grandes ligas europeas'),
  england:b('England · Premier League','Inglaterra · Premier League'),
  spain:b('Spain · La Liga','España · La Liga'),
  italy:b('Italy · Serie A','Italia · Serie A'),
  germany:b('Germany · Bundesliga','Alemania · Bundesliga'),
  france:b('France · Ligue 1','Francia · Ligue 1'),
} as const;
export type FootballScope=keyof typeof footballScopeLabels;
export type FootballLeague=Exclude<FootballScope,'all'|'top-five'>;
export const footballScopeDescription=b(
  'Filter by clubs or senior club careers, not nationality. The stat shown still belongs to the competition and period named in the question.',
  'Filtra por clubes o trayectorias sénior, no por nacionalidad. La estadística sigue siendo de la competición y el periodo indicados en la pregunta.',
);
export const footballScopes=Object.keys(footballScopeLabels) as FootballScope[];

const clubLeagues:Partial<Record<ClubId,FootballLeague>>={
  mun:'england',ars:'england',liv:'england',che:'england',man:'england',
  bar:'spain',rma:'spain',atm:'spain',val:'spain',
  juv:'italy',inter:'italy',mil:'italy',nap:'italy',par:'italy',
  bay:'germany',dor:'germany',
  psg:'france',mon:'france',mar:'france',
};
export function footballClubInScope(club:ClubId,scope:FootballScope):boolean{
  const league=clubLeagues[club];
  return scope==='all'||(scope==='top-five'?Boolean(league):league===scope);
}

type PracticeFootballer=(typeof practiceFootballers)[number];
const extraCareer=(name:string,aliases:string[],path:string[],teams:ClubId[],hint:ReturnType<typeof b>,detail:ReturnType<typeof b>,source:string):PracticeFootballer=>
  ({name,aliases,path,clubs:teams,hint,detail,source});
// Source-checked older careers help the written games cover Germany with distinct, playable answers.
const supplementalFootballers=[
  extraCareer('Xabi Alonso',['xabi alonso','xabier alonso'],['Real Sociedad','Liverpool','Real Madrid','Bayern Munich'],['liv','rma','bay'],
    b('Spanish holding midfielder','Pivote español'),b('He retired as a Bayern player at the end of 2016/17.','Se retiró como jugador del Bayern al final de 2016/17.'),
    'https://fcbayern.com/en/news/matchreports/2017/05/match-report-bundesliga-fc-bayern---sc-freiburg-20.05.2017'),
  extraCareer('Toni Kroos',['kroos'],['Bayern Munich','Bayer Leverkusen (loan)','Bayern Munich','Real Madrid'],['bay','rma'],
    b('German central midfielder','Centrocampista alemán'),b('He spent a decade at Real Madrid and retired in 2024.','Pasó una década en el Real Madrid y se retiró en 2024.'),
    'https://www.realmadrid.com/en-US/news/club/announcements/comunicado-oficial-toni-kroos-21-05-2024'),
  extraCareer('Arjen Robben',['robben'],['Groningen','PSV','Chelsea','Real Madrid','Bayern Munich','Groningen'],['psv','che','rma','bay'],
    b('Dutch winger','Extremo neerlandés'),b('He won successive English league titles at Chelsea.','Ganó dos ligas inglesas consecutivas con el Chelsea.'),
    'https://www.chelseafc.com/en/news/article/chelsea-champion-arjen-robben-retires-from-football'),
  extraCareer('Mats Hummels',['hummels'],['Bayern Munich','Borussia Dortmund','Bayern Munich','Borussia Dortmund','AS Roma'],['bay','dor'],
    b('German centre-back','Central alemán'),b('He won successive Bundesliga titles at Dortmund under Jürgen Klopp.','Ganó dos Bundesligas consecutivas en el Dortmund de Jürgen Klopp.'),
    'https://www.bundesliga.com/en/bundesliga/news/mats-hummels-announces-retirement-dortmund-bayern-roma-last-match-31590'),
  extraCareer('Christian Pulisic',['pulisic'],['Borussia Dortmund','Chelsea','AC Milan'],['dor','che','mil'],
    b('American winger','Extremo estadounidense'),b('He moved from Chelsea to AC Milan in 2023.','Pasó del Chelsea al AC Milan en 2023.'),
    'https://www.acmilan.com/en/news/articles/media/2023-07-13/official-statement-christian-pulisic'),
  extraCareer('İlkay Gündoğan',['ilkay gundogan','gundogan'],['Borussia Dortmund','Manchester City','FC Barcelona','Manchester City','Galatasaray'],['dor','man','bar','gal'],
    b('German central midfielder','Centrocampista alemán'),b('He captained Manchester City to the treble in 2022/23.','Fue el capitán del Manchester City que ganó el triplete en 2022/23.'),
    'https://www.mancity.com/news/mens/ilkay-gundogan-manchester-city-departure-galatasaray-63892432'),
];
const worldCareers=[
  {player:extraCareer('Pelé',['pele','edson arantes do nascimento'],['Santos','New York Cosmos'],[],
    b('Brazilian forward','Delantero brasileño'),b('He won three World Cups with Brazil.','Ganó tres Mundiales con Brasil.'),
    'https://inside.fifa.com/associations/news/paulista-football-federation-to-name-headquarters-after-pele'),
    nation:b('Brazil','Brasil'),role:'front',roleName:b('Attack','Ataque')},
  {player:extraCareer('Eusébio',['eusebio','eusebio da silva ferreira'],['Sporting de Lourenço Marques','Benfica','Boston Minutemen','Monterrey','Toronto Metros-Croatia','Beira-Mar'],['ben'],
    b('Portuguese forward','Delantero portugués'),b('He was nicknamed the Black Panther.','Le apodaron la Pantera Negra.'),
    'https://portugalstore.fpf.pt/en/editorial/who-was-eusebio-da-silva-ferreira-the-black-panther'),
    nation:b('Portugal','Portugal'),role:'front',roleName:b('Attack','Ataque')},
  {player:extraCareer('Rogério Ceni',['rogerio ceni','ceni'],['São Paulo FC'],[],
    b('Brazilian goalkeeper','Portero brasileño'),b('Despite being a goalkeeper, he scored more than 100 goals.','A pesar de ser portero, marcó más de 100 goles.'),
    'https://inside.fifa.com/news/happy-birthday-to-you-2755723'),
    nation:b('Brazil','Brasil'),role:'keeper',roleName:b('Goalkeeper','Portero')},
  {player:extraCareer('Lev Yashin',['lev yashine','yashin','yachine'],['Dynamo Moscow'],[],
    b('Soviet goalkeeper','Portero soviético'),b('He won the Ballon d’Or in 1963.','Ganó el Balón de Oro en 1963.'),
    'https://www.uefa.com/uefaeuro/history/news/0253-0d7d093f0fcd-0aa143e2ca40-1000--1960-team-of-the-tournament/'),
    nation:b('Soviet Union','Unión Soviética'),role:'keeper',roleName:b('Goalkeeper','Portero')},
] as const;
const practiceRoster=[...practiceFootballers,...supplementalFootballers,...worldCareers.map(({player})=>player)];
const practiceRadar=[...radarPlayers,...worldCareers.map(({player,nation,role,roleName})=>({
  name:player.name,aliases:player.aliases,clubs:player.clubs,nation,role,roleName,
}))];

const subjectLeagues=new Map<string,Set<FootballLeague>>();
function add(name:string,league:FootballLeague){
  const key=normalize(name);
  if(!subjectLeagues.has(key))subjectLeagues.set(key,new Set());
  subjectLeagues.get(key)!.add(league);
}
for(const [id,name] of Object.entries(clubs)){
  const league=clubLeagues[id as ClubId]; if(league)add(name,league);
}
for(const entry of [...practiceRoster,...crossingPlayers,...radarPlayers]){
  for(const club of entry.clubs){
    const league=clubLeagues[club]; if(league)add(entry.name,league);
  }
}

// Senior career associations missing from the selected crossing clubs, and clubs
// that occur in the statistics but do not belong to the game board catalogue.
// Premier League source series supply their own English associations below.
// UEFA's 2024/25 competition atlas verifies present-season clubs:
// https://www.uefa.com/uefachampionsleague/history/seasons/2025/statistics/
const extras:Record<FootballLeague,readonly string[]>={
  england:['Julián Álvarez','Enner Valencia','Cody Gakpo','Mohammed Kudus','Harry Kane','Erling Haaland','Raphinha','Leicester City'],
  spain:['Julián Álvarez','Raphinha','Ousmane Dembélé','Sevilla'],
  italy:['Lautaro Martínez','Charles De Ketelaere','Mats Hummels','Mohamed Salah','Atalanta','AS Roma'],
  germany:['Ritsu Dōan','Serhou Guirassy','Harry Kane','Ousmane Dembélé','Erling Haaland','Joshua Kimmich','Bayer Leverkusen'],
  france:['Vincent Aboubakar','Serhou Guirassy','Raphinha','Ousmane Dembélé','Désiré Doué','Paul Pogba','Thierry Henry','Wesley Sneijder','Olivier Giroud','Patrick Vieira'],
};
for(const [league,subjects] of Object.entries(extras))for(const name of subjects)add(name,league as FootballLeague);
for(const set of footballStats)if(set.unit.en.includes('Premier League'))for(const {name} of set.values)add(name.en,'england');

export function footballSubjectInScope(name:string,scope:FootballScope):boolean{
  if(scope==='all')return true;
  const leagues=subjectLeagues.get(normalize(name));
  return scope==='top-five'?Boolean(leagues?.size):Boolean(leagues?.has(scope));
}
export function footballersForScope(scope:FootballScope):readonly PracticeFootballer[]{
  return scope==='all'?practiceRoster:practiceRoster.filter(({name})=>footballSubjectInScope(name,scope));
}
export function radarPlayersForScope(scope:FootballScope):readonly (typeof radarPlayers)[number][]{
  return scope==='all'?practiceRadar:practiceRadar.filter(({name})=>footballSubjectInScope(name,scope));
}
export function radarGuessForScope(value:string,scope:FootballScope){
  const key=normalize(value);
  return radarPlayersForScope(scope).find((player)=>[player.name,...player.aliases].some((name)=>normalize(name)===key));
}
export function footballStatsForScope(scope:FootballScope):typeof footballStats {
  if(scope==='all')return footballStats;
  return footballStats.flatMap((set)=>{
    const values=set.values.filter(({name})=>footballSubjectInScope(name.en,scope));
    return new Set(values.map(({value})=>value)).size>=2?[{...set,values}]:[];
  });
}
