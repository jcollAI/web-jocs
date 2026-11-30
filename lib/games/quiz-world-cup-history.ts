import { bilingual as b } from '../i18n';
import { quiz } from './quiz-model';

const scorers = 'https://www.fifa.com/en/member-associations/france/articles/top-goalscorers-leading-marksmen-golden-boot-fifa-world-cup-qatar-2022';
const finals = 'https://www.archives.fifa.com/fifa_world_cup';
const leaders = [
  [1954,'Sándor Kocsis',11],[1958,'Just Fontaine',13],[1966,'Eusébio',9],[1970,'Gerd Müller',10],
  [1974,'Grzegorz Lato',7],[1978,'Mario Kempes',6],[1982,'Paolo Rossi',6],[1986,'Gary Lineker',6],
  [1990,'Salvatore Schillaci',6],[1998,'Davor Šuker',6],[2002,'Ronaldo Nazário',8],[2006,'Miroslav Klose',5],
  [2014,'James Rodríguez',6],[2018,'Harry Kane',6],[2022,'Kylian Mbappé',8],
] as const;
const scorelines = [
  [1954,'3–2','West Germany','Alemania Occidental','Hungary','Hungría','Uruguay','Uruguay','Austria','Austria'],
  [1958,'5–2','Brazil','Brasil','Sweden','Suecia','France','Francia','West Germany','Alemania Occidental'],
  [1966,'4–2 (AET)','England','Inglaterra','West Germany','Alemania Occidental','Portugal','Portugal','Soviet Union','Unión Soviética'],
  [1970,'4–1','Brazil','Brasil','Italy','Italia','Uruguay','Uruguay','West Germany','Alemania Occidental'],
  [1978,'3–1 (AET)','Argentina','Argentina','Netherlands','Países Bajos','Brazil','Brasil','Italy','Italia'],
  [1982,'3–1','Italy','Italia','West Germany','Alemania Occidental','Poland','Polonia','France','Francia'],
  [1986,'3–2','Argentina','Argentina','West Germany','Alemania Occidental','France','Francia','Belgium','Bélgica'],
  [1998,'3–0','France','Francia','Brazil','Brasil','Netherlands','Países Bajos','Croatia','Croacia'],
  [2002,'2–0','Brazil','Brasil','Germany','Alemania','South Korea','Corea del Sur','Türkiye','Turquía'],
  [2010,'1–0 (AET)','Spain','España','Netherlands','Países Bajos','Germany','Alemania','Uruguay','Uruguay'],
  [2014,'1–0 (AET)','Germany','Alemania','Argentina','Argentina','Brazil','Brasil','Netherlands','Países Bajos'],
  [2018,'4–2','France','Francia','Croatia','Croacia','Belgium','Bélgica','England','Inglaterra'],
  [2022,'3–3, 4–2 on penalties','Argentina','Argentina','France','Francia','Croatia','Croacia','Morocco','Marruecos'],
] as const;
export const worldCupHistory = [
  ...leaders.flatMap(([year,name,goals])=>[1,2].map((level)=>quiz('cup-scorer-'+year+'-'+level,
    b(name+' topped the scoring in '+year+'. How many goals did he score?',name+' fue máximo goleador en '+year+'. ¿Cuántos goles marcó?'),
    [goals,goals-1,goals+1,goals+2].map((number)=>b(String(number),String(number))),
    b(name+' scored '+goals+' goals in the '+year+' finals.',name+' marcó '+goals+' goles en el Mundial de '+year+'.'),
    scorers,level===1?1:2))),
  ...scorelines.map(([year,score,a,ae,z,ze,c,ce,d,de])=>quiz('cup-match-'+year,
    b('The '+year+' final ended '+score+'. Which team lifted the trophy?',
      'La final de '+year+' terminó '+score.replace('(AET)','tras prórroga').replace('on penalties','en penaltis')+'. ¿Qué selección levantó el trofeo?'),
    [b(a,ae),b(z,ze),b(c,ce),b(d,de)],b(a+' defeated '+z+' in the '+year+' final.',ae+' venció a '+ze+' en la final de '+year+'.'),finals,2)),
  quiz('cup-match-2014-semi',b('Who won the 2014 semi-final in Belo Horizonte that ended 7–1?',
    '¿Quién ganó la semifinal de 2014 en Belo Horizonte que terminó 7–1?'),
    [b('Germany','Alemania'),b('Brazil','Brasil'),b('Argentina','Argentina'),b('Netherlands','Países Bajos')],
    b('Germany beat hosts Brazil 7–1.', 'Alemania ganó 7–1 a Brasil.'),finals,2),
  quiz('cup-match-2022-quarter',b('Which team advanced from the 2022 quarter-final against Brazil, 1–1 then 4–2 on penalties?',
    '¿Qué selección eliminó a Brasil en cuartos de 2022 tras el 1–1 y el 4–2 en penaltis?'),
    [b('Croatia','Croacia'),b('Morocco','Marruecos'),b('Netherlands','Países Bajos'),b('Argentina','Argentina')],
    b('Croatia equalised in extra time and won the shoot-out.','Croacia empató en la prórroga y ganó la tanda.'),finals,2),
];
