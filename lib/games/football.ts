import { bilingual as b } from '../i18n';

export const footballSource = 'https://www.national-football-teams.com/';
export const clubs = {
  bar: 'FC Barcelona', rma: 'Real Madrid', juv: 'Juventus', inter: 'Inter', mil: 'AC Milan',
  mun: 'Manchester United', psg: 'Paris Saint-Germain', ars: 'Arsenal', liv: 'Liverpool',
  che: 'Chelsea', bay: 'Bayern Munich', aja: 'Ajax', nap: 'Napoli', man: 'Manchester City',
  atm: 'Atlético Madrid', dor: 'Borussia Dortmund', val: 'Valencia', ben: 'Benfica',
  por: 'FC Porto', mon: 'Monaco', gal: 'Galatasaray', psv: 'PSV', mar: 'Marseille',
  par: 'Parma', csk: 'CSKA Sofia',
} as const;
export type ClubId = keyof typeof clubs;

type Footballer = {
  name: string; aliases: string[]; path: string[]; clubs: ClubId[];
  hint: ReturnType<typeof b>; detail: ReturnType<typeof b>;
};
function player(name: string, aliases: string[], path: string, history: ClubId[], en: string, es: string, detail: string, esDetail: string): Footballer {
  return { name, aliases, path: path.split(' → '), clubs: history, hint: b(en,es), detail: b(detail,esDetail) };
}

export const footballers = [
  player('Lionel Messi',['messi'],'FC Barcelona → Paris Saint-Germain → Inter Miami',['bar','psg'],'Argentine forward','Delantero argentino','He captained Argentina at the 2022 World Cup.','Capitaneó a Argentina en el Mundial de 2022.'),
  player('Cristiano Ronaldo',['cristiano','cristiano ronaldo','cr7'],'Sporting CP → Manchester United → Real Madrid → Juventus → Manchester United → Al Nassr',['mun','rma','juv'],'Portuguese forward','Delantero portugués','He won Euro 2016 with Portugal.','Ganó la Eurocopa de 2016 con Portugal.'),
  player('Zlatan Ibrahimović',['zlatan','ibrahimovic','ibra'],'Malmö FF → Ajax → Juventus → Inter → FC Barcelona → AC Milan → Paris Saint-Germain → Manchester United → LA Galaxy → AC Milan',['aja','juv','inter','bar','mil','psg','mun'],'Swedish striker','Delantero sueco','He ended his playing career at AC Milan.','Terminó su carrera en el AC Milan.'),
  player('Ronaldo Nazário',['ronaldo','ronaldo nazario','r9','ronaldo fenomeno'],'Cruzeiro → PSV → FC Barcelona → Inter → Real Madrid → AC Milan → Corinthians',['bar','inter','rma','mil'],'Brazilian striker','Delantero brasileño','He scored twice in the 2002 World Cup final.','Marcó dos goles en la final del Mundial de 2002.'),
  player('Luís Figo',['figo','luis figo'],'Sporting CP → FC Barcelona → Real Madrid → Inter',['bar','rma','inter'],'Portuguese winger','Extremo portugués','He received the Ballon d’Or in 2000.','Recibió el Balón de Oro en 2000.'),
  player('Ronaldinho',['ronaldinho gaucho'],'Grêmio → Paris Saint-Germain → FC Barcelona → AC Milan → Flamengo → Atlético Mineiro → Querétaro → Fluminense',['psg','bar','mil'],'Brazilian attacking midfielder','Mediapunta brasileño','He received the Ballon d’Or in 2005.','Recibió el Balón de Oro en 2005.'),
  player('Gerard Piqué',['pique','gerard pique'],'Manchester United → Real Zaragoza (loan) → FC Barcelona',['mun','bar'],'Spanish centre-back','Defensa central español','He won the 2010 World Cup with Spain.','Ganó el Mundial de 2010 con España.'),
  player('Clarence Seedorf',['seedorf'],'Ajax → Sampdoria → Real Madrid → Inter → AC Milan → Botafogo',['aja','rma','inter','mil'],'Dutch midfielder','Centrocampista neerlandés','He won the European Cup with three different clubs.','Ganó la Copa de Europa con tres clubes distintos.'),
  player('Kaká',['kaka','ricardo kaka'],'São Paulo → AC Milan → Real Madrid → AC Milan → Orlando City (loan to São Paulo)',['mil','rma'],'Brazilian attacking midfielder','Mediapunta brasileño','He received the Ballon d’Or in 2007.','Recibió el Balón de Oro en 2007.'),
  player('David Beckham',['beckham'],'Manchester United → Preston North End (loan) → Real Madrid → LA Galaxy (loans to AC Milan) → Paris Saint-Germain',['mun','rma','mil','psg'],'English midfielder','Centrocampista inglés','He finished his career in Paris in 2013.','Terminó su carrera en París en 2013.'),
  player('Andrea Pirlo',['pirlo'],'Brescia → Inter (loans to Reggina and Brescia) → AC Milan → Juventus → New York City FC',['inter','mil','juv'],'Italian midfielder','Centrocampista italiano','He helped Italy win the 2006 World Cup.','Ayudó a Italia a ganar el Mundial de 2006.'),
  player('Roberto Baggio',['baggio'],'Vicenza → Fiorentina → Juventus → AC Milan → Bologna → Inter → Brescia',['juv','mil','inter'],'Italian forward','Delantero italiano','He reached the 1994 World Cup final.','Llegó a la final del Mundial de 1994.'),
  player('Paul Pogba',['pogba'],'Manchester United → Juventus → Manchester United → Juventus → Monaco',['mun','juv'],'French midfielder','Centrocampista francés','He scored in the 2018 World Cup final.','Marcó en la final del Mundial de 2018.'),
  player('Samuel Eto’o',['eto o','etoo','eto','samuel etoo'],'Real Madrid (loans to Leganés, Espanyol and Mallorca) → Mallorca → FC Barcelona → Inter → Anzhi → Chelsea → Everton → Sampdoria → Antalyaspor → Konyaspor → Qatar SC',['rma','bar','inter','che'],'Cameroonian striker','Delantero camerunés','He won the 2009 and 2010 Champions League finals with different teams.','Ganó las finales de la Champions de 2009 y 2010 con equipos distintos.'),
  player('Neymar',['neymar jr','neymar junior'],'Santos → FC Barcelona → Paris Saint-Germain → Al Hilal → Santos',['bar','psg'],'Brazilian forward','Delantero brasileño','He won Olympic gold with Brazil in 2016.','Ganó el oro olímpico con Brasil en 2016.'),
  player('Sergio Agüero',['aguero','kun aguero','kun'],'Independiente → Atlético Madrid → Manchester City → FC Barcelona',['atm','man','bar'],'Argentine striker','Delantero argentino','He scored Manchester City’s title-winning goal in 2012.','Marcó el gol del título del Manchester City en 2012.'),
  player('Robert Lewandowski',['lewandowski','lewa'],'Znicz Pruszków → Lech Poznań → Borussia Dortmund → Bayern Munich → FC Barcelona',['dor','bay','bar'],'Polish striker','Delantero polaco','He scored five league goals in nine minutes for Bayern.','Marcó cinco goles de liga en nueve minutos con el Bayern.'),
  player('Thierry Henry',['henry'],'Monaco → Juventus → Arsenal → FC Barcelona → New York Red Bulls (loan to Arsenal)',['juv','ars','bar'],'French forward','Delantero francés','He won the 1998 World Cup with France.','Ganó el Mundial de 1998 con Francia.'),
  player('Ángel Di María',['di maria','dimaria','angel di maria'],'Rosario Central → Benfica → Real Madrid → Manchester United → Paris Saint-Germain → Juventus → Benfica → Rosario Central',['ben','rma','mun','psg','juv'],'Argentine winger','Extremo argentino','He scored in the 2022 World Cup final.','Marcó en la final del Mundial de 2022.'),
  player('Fernando Torres',['torres','el nino'],'Atlético Madrid → Liverpool → Chelsea → AC Milan → Atlético Madrid → Sagan Tosu',['atm','liv','che','mil'],'Spanish striker','Delantero español','He scored the only goal in the Euro 2008 final.','Marcó el único gol de la final de la Eurocopa de 2008.'),
  player('Gianluca Zambrotta',['zambrotta'],'Como → Bari → Juventus → FC Barcelona → AC Milan → Chiasso',['juv','bar','mil'],'Italian full-back','Lateral italiano','He started the 2006 World Cup final.','Fue titular en la final del Mundial de 2006.'),
  player('Wesley Sneijder',['sneijder'],'Ajax → Real Madrid → Inter → Galatasaray → Nice → Al-Gharafa',['aja','rma','inter'],'Dutch midfielder','Centrocampista neerlandés','He appeared in the 2010 World Cup final.','Disputó la final del Mundial de 2010.'),
  player('Fabio Cannavaro',['cannavaro'],'Napoli → Parma → Inter → Juventus → Real Madrid → Juventus → Al-Ahli',['nap','inter','juv','rma'],'Italian centre-back','Defensa central italiano','He captained the 2006 World Cup winners.','Capitaneó a los campeones del Mundial de 2006.'),
];

export const footballTitles = [
  ['Real Madrid',15],['AC Milan',7],['Bayern Munich',6],['FC Barcelona',5],['Ajax',4],
  ['Manchester United',3],['Juventus',2],['Benfica',2],['Celtic',1],
] as const;
export const footballTitlesSource = 'https://www.uefa.com/uefachampionsleague/history/winners/';

// Selected, documented senior clubs in chronological order; not exhaustive career lists.
export const practiceFootballers = [
  ...footballers.map((entry)=>({...entry,source:footballSource})),
  {...player("Hristo Stoichkov",["stoichkov", "hristo"],"CSKA Sofia → FC Barcelona → Parma → FC Barcelona → CSKA Sofia → Al Nassr → Kashiwa Reysol → Chicago Fire → D.C. United",["csk", "bar", "par"],"Bulgarian forward","Delantero búlgaro","He won the Ballon d’Or in 1994.","Ganó el Balón de Oro en 1994."),source:"https://www.fcbarcelona.com/en/football/barca-legends/jugadores/1054352/stoichkov"},
  {...player("Hugo Sánchez",["hugo sanchez"],"Atlético Madrid → Real Madrid",["atm", "rma"],"Mexican forward","Delantero mexicano","He won five consecutive Spanish league titles at Real Madrid.","Ganó cinco ligas españolas consecutivas con el Real Madrid."),source:"https://www.realmadrid.com/en-US/the-club/history/football-legends/hugo-sanchez/"},
  {...player("Gheorghe Hagi",["hagi"],"Brescia → FC Barcelona → Galatasaray",["bar", "gal"],"Romanian attacking midfielder","Mediapunta rumano","He won the UEFA Cup with Galatasaray.","Ganó la Copa de la UEFA con el Galatasaray."),source:"https://www.fcbarcelona.com/en/football/barca-legends/players/1054331/hagi"},
  {...player("George Weah",["weah", "george weah"],"Monaco → Paris Saint-Germain → AC Milan → Manchester City",["mon", "psg", "mil", "man"],"Liberian forward","Delantero liberiano","He played for both Paris Saint-Germain and Manchester City.","Jugó tanto en el Paris Saint-Germain como en el Manchester City."),source:"https://www.mancity.com/features/psg-prog/"},
  {...player("Didier Drogba",["drogba"],"Guingamp → Marseille → Chelsea → Shanghai Shenhua → Galatasaray → Chelsea",["mar", "che", "gal"],"Ivorian forward","Delantero marfileño","He made more than 100 appearances for Côte d’Ivoire.","Disputó más de 100 partidos con Costa de Marfil."),source:"https://www.didierdrogba.com/en/biographie/index.asp"},
  {...player("Park Ji-sung",["park ji sung", "ji sung park", "park"],"PSV → Manchester United → Queens Park Rangers",["psv", "mun"],"South Korean midfielder","Centrocampista surcoreano","He played at the 2002 World Cup for South Korea.","Disputó el Mundial de 2002 con Corea del Sur."),source:"https://www.manutd.com/en/news/ji-sung-park-deserving-of-man-utd-acclaim-20-years-on-from-signing"},
  {...player("Deco",["anderson luis de souza"],"FC Porto → FC Barcelona → Chelsea → Fluminense",["por", "bar", "che"],"Portuguese midfielder","Centrocampista portugués","He won the Champions League with Porto in 2004 and Barcelona in 2006.","Ganó la Liga de Campeones con el Oporto en 2004 y el Barcelona en 2006."),source:"https://www.uefa.com/news/0252-0cd3991e3b1b-5811fc90cbba-1000--former-portugal-midfielder-deco-retires/"},
  {...player("Ricardo Carvalho",["ricardo carvalho", "carvalho"],"FC Porto → Chelsea → Real Madrid → Monaco",["por", "che", "rma", "mon"],"Portuguese centre-back","Defensa central portugués","He started the 2004 Champions League final for Porto.","Fue titular con el Oporto en la final de la Liga de Campeones de 2004."),source:"https://www.uefa.com/news/0266-118ed0535133-62f15586ab75-1000--portugal-s-top-performers/"},
  {...player("Vítor Baía",["vitor baia", "baia"],"FC Porto → FC Barcelona → FC Porto",["por", "bar"],"Portuguese goalkeeper","Portero portugués","He represented both Porto and Barcelona in UEFA competition.","Representó al Oporto y al Barcelona en competiciones de la UEFA."),source:"https://www.uefa.com/news/0266-118ed0535133-62f15586ab75-1000--portugal-s-top-performers/"},
  {...player("José Bosingwa",["bosingwa"],"Boavista → FC Porto → Chelsea",["por", "che"],"Portuguese right-back","Lateral derecho portugués","He played in the Champions League for Boavista, Porto and Chelsea.","Disputó la Liga de Campeones con el Boavista, el Oporto y el Chelsea."),source:"https://www.uefa.com/news/0266-118ed0535133-62f15586ab75-1000--portugal-s-top-performers/"},
];
