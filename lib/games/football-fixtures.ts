import { bilingual as b } from '../i18n';
import { normalize } from './random';

const champions = b('Champions League final','Final de la Liga de Campeones');
const world = b('World Cup final','Final del Mundial');
const barca = 'https://www.uefa.com/uefachampionsleague/match/2003352--barcelona-vs-man-utd/';
const madrid = 'https://www.uefa.com/newsfiles/UCL/2024/2039970_LU.pdf';
const lusail = 'https://www.fifa.com/en/tournaments/mens/worldcup/articles/argentina-france-2022-final-greatest-games';
const moscow = 'https://img.fifa.com/image/upload/evdvpfdkueqrdlbbrrus.pdf';

export const positionNames = {
  GK:b('Goalkeeper','Portero'), RB:b('Right-back','Lateral derecho'), RCB:b('Right centre-back','Central derecho'),
  LCB:b('Left centre-back','Central izquierdo'), LB:b('Left-back','Lateral izquierdo'),
  DM:b('Holding midfielder','Pivote'), RCM:b('Right midfielder','Centrocampista derecho'),
  LCM:b('Left midfielder','Centrocampista izquierdo'), AM:b('Attacking midfielder','Mediapunta'),
  RW:b('Right winger','Extremo derecho'), LW:b('Left winger','Extremo izquierdo'), CF:b('Centre-forward','Delantero centro'),
  DEF:b('Defender','Defensa'), MID:b('Midfielder','Centrocampista'), FWD:b('Forward','Delantero'),
};
type Position = keyof typeof positionNames;
type SlotRow = readonly [Position,string,...string[]];
function fixture(team: ReturnType<typeof b>, opponent: ReturnType<typeof b>, season: string, competition: ReturnType<typeof b>, date:string, source:string, lineup:readonly SlotRow[]) {
  return {team,opponent,season,competition,date,source,slots:lineup.map(([position,name,...aliases])=>({position,name,aliases}))};
}

export const matchLineups = [
  fixture(b('FC Barcelona','FC Barcelona'),b('Manchester United','Manchester United'),'2010/11',champions,'2011-05-28',barca,[
    ['GK','Víctor Valdés','valdes','victor valdes'],['RB','Dani Alves','alves','daniel alves'],
    ['RCB','Gerard Piqué','pique'],['LCB','Javier Mascherano','mascherano'],['LB','Éric Abidal','abidal'],
    ['DM','Sergio Busquets','busquets'],['RCM','Xavi Hernández','xavi'],['LCM','Andrés Iniesta','iniesta'],
    ['RW','Pedro Rodríguez','pedro'],['CF','Lionel Messi','messi'],['LW','David Villa','villa'],
  ]),
  fixture(b('Real Madrid','Real Madrid'),b('Borussia Dortmund','Borussia Dortmund'),'2023/24',champions,'2024-06-01',madrid,[
    ['GK','Thibaut Courtois','courtois'],['RB','Dani Carvajal','carvajal','daniel carvajal'],
    ['RCB','Antonio Rüdiger','rudiger'],['LCB','Nacho Fernández','nacho'],['LB','Ferland Mendy','mendy'],
    ['DM','Eduardo Camavinga','camavinga'],['RCM','Federico Valverde','valverde','fede valverde'],
    ['LCM','Toni Kroos','kroos'],['AM','Jude Bellingham','bellingham'],
    ['RW','Rodrygo','rodrygo goes'],['LW','Vinícius Júnior','vinicius','vini jr'],
  ]),
  fixture(b('Argentina','Argentina'),b('France','Francia'),'2022',world,'2022-12-18',lusail,[
    ['GK','Emiliano Martínez','dibu','dibu martinez','e martinez'],
    ['DEF','Nahuel Molina','molina'],['DEF','Cristian Romero','romero','cuti romero'],
    ['DEF','Nicolás Otamendi','otamendi'],['DEF','Nicolás Tagliafico','tagliafico'],
    ['MID','Rodrigo De Paul','de paul'],['MID','Enzo Fernández','enzo'],['MID','Alexis Mac Allister','mac allister'],
    ['FWD','Lionel Messi','messi'],['FWD','Julián Álvarez','julian','julian alvarez'],['FWD','Ángel Di María','di maria'],
  ]),
  fixture(b('France','Francia'),b('Argentina','Argentina'),'2022',world,'2022-12-18',lusail,[
    ['GK','Hugo Lloris','lloris'],['DEF','Jules Koundé','kounde'],['DEF','Raphaël Varane','varane'],
    ['DEF','Dayot Upamecano','upamecano'],['DEF','Theo Hernández','theo','theo hernandez'],
    ['MID','Aurélien Tchouaméni','tchouameni'],['MID','Adrien Rabiot','rabiot'],['MID','Antoine Griezmann','griezmann'],
    ['FWD','Ousmane Dembélé','dembele'],['FWD','Olivier Giroud','giroud'],['FWD','Kylian Mbappé','mbappe'],
  ]),
  fixture(b('Croatia','Croacia'),b('France','Francia'),'2018',world,'2018-07-15',moscow,[
    ['GK','Danijel Subašić','subasic'],['DEF','Šime Vrsaljko','vrsaljko'],['DEF','Dejan Lovren','lovren'],
    ['DEF','Domagoj Vida','vida'],['DEF','Ivan Strinić','strinic'],['MID','Marcelo Brozović','brozovic'],
    ['MID','Luka Modrić','modric'],['MID','Ivan Rakitić','rakitic'],['FWD','Ante Rebić','rebic'],
    ['FWD','Mario Mandžukić','mandzukic'],['FWD','Ivan Perišić','perisic'],
  ]),
  fixture(b('FC Porto','FC Porto'),b('Monaco','Mónaco'),'2003/04',champions,'2004-05-26','https://www.uefa.com/uefachampionsleague/match/75433/',[
    ['GK','Vítor Baía','baia'],['DEF','Paulo Ferreira','ferreira'],['DEF','Jorge Costa','costa'],
    ['DEF','Ricardo Carvalho','carvalho'],['DEF','Nuno Valente','valente'],
    ['MID','Costinha'],['MID','Maniche'],['MID','Pedro Mendes','mendes'],['MID','Deco'],
    ['FWD','Derlei'],['FWD','Carlos Alberto'],
  ]),
  fixture(b('Monaco','Mónaco'),b('FC Porto','FC Porto'),'2003/04',champions,'2004-05-26','https://www.uefa.com/uefachampionsleague/match/75433/',[
    ['GK','Flavio Roma','roma'],['DEF','Hugo Ibarra','ibarra'],['DEF','Julien Rodriguez','rodriguez'],
    ['DEF','Gaël Givet','givet'],['DEF','Patrice Evra','evra'],
    ['MID','Akis Zikos','zikos'],['MID','Lucas Bernardi','bernardi'],['MID','Édouard Cissé','cisse'],
    ['MID','Jérôme Rothen','rothen'],['FWD','Ludovic Giuly','giuly'],['FWD','Fernando Morientes','morientes'],
  ]),
  fixture(b('Manchester City','Manchester City'),b('Chelsea','Chelsea'),'2020/21',champions,'2021-05-29','https://www.uefa.com/newsfiles/UCL/2021/2029498_LU.pdf',[
    ['GK','Ederson'],['DEF','Kyle Walker','walker'],['DEF','John Stones','stones'],
    ['DEF','Rúben Dias','dias'],['DEF','Oleksandr Zinchenko','zinchenko'],
    ['MID','İlkay Gündoğan','gundogan'],['MID','Kevin De Bruyne','de bruyne','kdb'],['MID','Bernardo Silva','bernardo'],
    ['FWD','Riyad Mahrez','mahrez'],['FWD','Phil Foden','foden'],['FWD','Raheem Sterling','sterling'],
  ]),
];

type Match = typeof matchLineups[number];
export function matchSolution(match: Match, index: number, guess: string, used: ReadonlySet<string>) {
  const position=match.slots[index].position;
  const value=normalize(guess);
  return value ? match.slots.find((slot)=>slot.position===position&&!used.has(slot.name)&&
    [slot.name,...slot.aliases].some((name)=>normalize(name)===value)) : undefined;
}
