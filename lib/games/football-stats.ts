import { bilingual as b } from '../i18n';
import { footballTitles, footballTitlesSource } from './football';

export const footballStatLabels = {
  all:b('All statistics','Todas las estadísticas'), goals:b('Goals','Goles'), assists:b('Assists','Asistencias'),
  saves:b('Saves','Paradas'), penalties:b('Penalties saved','Penaltis parados'), titles:b('Team titles','Títulos de equipos'),
};
export const footballPeriodLabels = {
  all:b('All periods','Todos los periodos'), total:b('Totals','Totales'),
  '2022':b('2022 World Cup','Mundial 2022'), '2023/24':b('2023/24','2023/24'), '2024/25':b('2024/25','2024/25'),
};
export type FootballStat = Exclude<keyof typeof footballStatLabels,'all'>;
export type FootballPeriod = keyof typeof footballPeriodLabels;
type Period = Exclude<FootballPeriod,'all'>;

const league='https://www.premierleague.com/en/stats/records';
const europa='https://www.uefa.com/uefaeuropaleague/news/0275-152d42886a65-efc6ff0e2d60-1000--europa-league-roll-of-honour/';
function dataset(stat: FootballStat, period: Period, en: string, es: string, source: string, entries: readonly (readonly [string,number])[]) {
  return {stat,period,unit:b(en,es),source,values:entries.map(([name,value])=>({name:b(name,name),value}))};
}
const champions2025='https://www.uefa.com/uefachampionsleague/news/0291-1be52628e744-a25f57a62887-1000--champions-league-top-scorers-serhou-guirassy-leads-the-way/';

export const footballStats = [
  dataset('goals','2022','Goals · 2022 World Cup','Goles · Mundial 2022',
    'https://www.fifa.com/en/member-associations/france/articles/top-goalscorers-leading-marksmen-golden-boot-fifa-world-cup-qatar-2022',[
      ['Kylian Mbappé',8],['Lionel Messi',7],['Olivier Giroud',4],['Julián Álvarez',4],['Enner Valencia',3],
      ['Cody Gakpo',3],['Mohammed Kudus',2],['Ritsu Dōan',2],['Vincent Aboubakar',2],['Salem Al-Dawsari',2],
    ]),
  dataset('goals','2024/25','Goals · Champions League 2024/25','Goles · Champions League 2024/25',
    champions2025,[
      ['Serhou Guirassy',13],['Raphinha',13],['Harry Kane',11],['Robert Lewandowski',11],['Lautaro Martínez',9],['Ousmane Dembélé',8],['Erling Haaland',8]
    ]),
  dataset('assists','2024/25','Assists · Champions League 2024/25','Asistencias · Champions League 2024/25',
    champions2025,[
      ['Raphinha',9],['Joshua Kimmich',6],['Ousmane Dembélé',6],['Charles De Ketelaere',5],['Désiré Doué',5],['Achraf Hakimi',5]
    ]),
  dataset('goals','2023/24','Goals · Premier League 2023/24','Goles · Premier League 2023/24',
    'https://www.premierleague.com/en/news/4029023',[
      ['Erling Haaland',27],['Cole Palmer',22],['Ollie Watkins',19],['Mohamed Salah',18]
    ]),
  dataset('goals','total','Career goals · Premier League','Goles de carrera · Premier League',
    'https://www.premierleague.com/en/news/4299108',[
      ['Alan Shearer',260],['Harry Kane',213],['Wayne Rooney',208],['Andy Cole',187],['Sergio Agüero',184],['Ryan Giggs',109]
    ]),
  dataset('assists','2023/24','Assists · Premier League 2023/24','Asistencias · Premier League 2023/24',
    'https://www.premierleague.com/es/news/4021251',[
      ['Ollie Watkins',13],['Cole Palmer',11],['Mohamed Salah',10]
    ]),
  dataset('assists','total','Career assists · Premier League','Asistencias de carrera · Premier League',
    'https://www.premierleague.com/en/news/4004812',[
      ['Ryan Giggs',162],['Cesc Fàbregas',111],['Wayne Rooney',103],['Frank Lampard',102]
    ]),
  dataset('saves','2023/24','Saves · Premier League 2023/24','Paradas · Premier League 2023/24',
    'https://www.premierleague.com/en/news/4025787',[
      ['André Onana',149],['Thomas Kaminski',145],['Bernd Leno',134],['Jordan Pickford',121],['Mark Flekken',115],['James Trafford',106]
    ]),
  dataset('penalties','total','Career penalties saved · Premier League','Penaltis parados en la carrera · Premier League',
    'https://www.premierleague.com/ar/news/648792',[
      ['David James',13],['Thomas Sørensen',12],['Brad Friedel',10]
    ]),
  dataset('titles','total','European Cup and Champions League titles through 2023/24','Copas de Europa y Champions hasta 2023/24',
    footballTitlesSource,footballTitles),
  dataset('titles','total','UEFA Cup and Europa League titles through 2023/24','Copas UEFA y Europa League hasta 2023/24',
    europa,[['Sevilla',7],['Inter',3],['Liverpool',3],['Juventus',3],['Chelsea',2],['FC Porto',2],['Real Madrid',2],['Benfica',0]]),
  dataset('titles','total','Premier League titles through 2023/24','Títulos de Premier League hasta 2023/24',
    league,[['Manchester United',13],['Manchester City',8],['Chelsea',5],['Arsenal',3],['Liverpool',1],['Leicester City',1]]),
  dataset('titles','total','Champions League plus Europa League titles through 2023/24','Títulos sumados de Champions y Europa League hasta 2023/24',
    europa,[['Real Madrid',17],['AC Milan',7],['Sevilla',7],['Inter',6],['Juventus',5],['Chelsea',4],['Benfica',2]]),
  dataset('titles','2023/24','European club titles · Champions League or Europa League 2023/24','Títulos europeos de clubes · Champions o Europa League 2023/24',
    'https://www.uefa.com/uefaeuropaleague/history/seasons/2024/',[
      ['Real Madrid',1],['Atalanta',1],['Borussia Dortmund',0],['Bayer Leverkusen',0],['AS Roma',0]
    ]),
];
