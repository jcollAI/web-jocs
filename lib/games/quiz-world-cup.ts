import { bilingual as b, type Text } from '../i18n';
import { quiz } from './quiz-model';

const earlyArchive = 'https://www.fifa.com/en/tournaments/mens/worldcup/articles/world-cup-champions-1930-1978-uruguay-italy-germany-brazil-england-argentina';
const modernArchive = 'https://www.fifa.com/en/tournaments/mens/worldcup/articles/world-cup-champions-1982-2026-italy-argentina-germany-brazil-france-spain';

const teams = {
  arg:b('Argentina','Argentina'), aut:b('Austria','Austria'), bel:b('Belgium','Bélgica'), bra:b('Brazil','Brasil'),
  bgr:b('Bulgaria','Bulgaria'), chl:b('Chile','Chile'), cro:b('Croatia','Croacia'), tcs:b('Czechoslovakia','Checoslovaquia'),
  eng:b('England','Inglaterra'), fra:b('France','Francia'), deu:b('Germany','Alemania'), ger:b('West Germany','Alemania Occidental'),
  hun:b('Hungary','Hungría'), ita:b('Italy','Italia'), mar:b('Morocco','Marruecos'), nld:b('Netherlands','Países Bajos'),
  pol:b('Poland','Polonia'), prt:b('Portugal','Portugal'), kor:b('South Korea','Corea del Sur'), urs:b('Soviet Union','Unión Soviética'),
  usa:b('United States','Estados Unidos'),
  esp:b('Spain','España'), swe:b('Sweden','Suecia'), tur:b('Türkiye','Turquía'), uru:b('Uruguay','Uruguay'), yug:b('Yugoslavia','Yugoslavia'),
};
type Team = keyof typeof teams;

// Champion, runner-up, third place and fourth place in each men's tournament.
const editions = [
  [1954,'ger','hun','aut','uru'],
  [1958,'bra','swe','fra','ger'],
  [1962,'bra','tcs','chl','yug'],
  [1966,'eng','ger','prt','urs'],
  [1970,'bra','ita','ger','uru'],
  [1974,'ger','nld','pol','bra'],
  [1978,'arg','nld','bra','ita'],
  [1982,'ita','ger','pol','fra'],
  [1986,'arg','ger','fra','bel'],
  [1990,'ger','arg','ita','eng'],
  [1994,'bra','ita','swe','bgr'],
  [1998,'fra','bra','cro','nld'],
  [2002,'bra','deu','tur','kor'],
  [2006,'ita','fra','deu','prt'],
  [2010,'esp','nld','deu','uru'],
  [2014,'deu','arg','nld','bra'],
  [2018,'fra','cro','bel','eng'],
  [2022,'arg','fra','cro','mar'],
  [1930,'uru','arg','usa','yug'],
  [1934,'ita','tcs','deu','aut'],
  [1938,'ita','hun','bra','swe'],
] as const satisfies readonly (readonly [number, Team, Team, Team, Team])[];

const paired = (a: Text, z: Text) => b(a.en + ' – ' + z.en,a.es + ' – ' + z.es);

export function worldCupContenders(year: number): Text[] {
  const edition = editions.find(([value]) => value === year);
  if (!edition) return [];
  const [,champion,runner,third,fourth] = edition;
  return [teams[champion],teams[runner],teams[third],teams[fourth]];
}

export const worldCupBank = editions.flatMap(([year,champion,runner,third,fourth]) => {
  const first = teams[champion];
  const second = teams[runner];
  const bronze = teams[third];
  const fourthTeam = teams[fourth];
  const source = year < 1982 ? earlyArchive : modernArchive;
  const explanation = b(first.en + ' won the ' + year + ' final against ' + second.en + '.',
    first.es + ' ganó la final de ' + year + ' contra ' + second.es + '.');
  return [
    quiz('cup-winner-'+year,b('Who won the men’s World Cup in '+year+'?','¿Quién ganó el Mundial masculino de '+year+'?'),
      [first,second,bronze,fourthTeam],explanation,source,0),
    quiz('cup-runner-'+year,b('Who finished second at the men’s World Cup in '+year+'?','¿Quién quedó subcampeón del Mundial masculino de '+year+'?'),
      [second,first,bronze,fourthTeam],explanation,source,1),
    quiz('cup-final-'+year,b('Which teams played the men’s World Cup final in '+year+'?','¿Qué selecciones jugaron la final del Mundial masculino de '+year+'?'),
      [paired(first,second),paired(first,bronze),paired(second,fourthTeam),paired(bronze,fourthTeam)],explanation,source,2),
  ];
}).concat([
  quiz('cup-winner-1950',b('Who won the men’s World Cup in 1950?','¿Quién ganó el Mundial masculino de 1950?'),
    [teams.uru,teams.bra,teams.swe,teams.esp],b('Uruguay finished first in the final group.','Uruguay terminó primero en la liguilla final.'),earlyArchive,0),
  quiz('cup-runner-1950',b('Who finished second at the men’s World Cup in 1950?','¿Quién quedó subcampeón del Mundial masculino de 1950?'),
    [teams.bra,teams.uru,teams.swe,teams.esp],b('Brazil finished second in the final group.','Brasil terminó segundo en la liguilla final.'),earlyArchive,1),
  quiz('cup-match-1950-group',b('Which team did Uruguay beat 2–1 in the decisive match of the 1950 final group?','¿A qué selección venció Uruguay por 2–1 en el partido decisivo de la liguilla final de 1950?'),
    [teams.bra,teams.swe,teams.esp,teams.ita],b('Uruguay won the title at the Maracanã. The edition used a final group, not a knockout final.','Uruguay ganó el título en Maracaná. Esa edición se decidió en una liguilla, no en una final eliminatoria.'),earlyArchive,2),
]);
