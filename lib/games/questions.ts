import { bilingual as b, type Text } from '../i18n';
import type { Difficulty } from '../storage';
import { practiceCountries } from './geography';
import { elementBank } from './quiz-elements';
import { geographyQuestions } from './quiz-geography';
import { quiz, type Question, type QuestionTier } from './quiz-model';
import { earthBank, factBank, generalBank, orbitBank } from './quiz-science';
import { worldCupBank } from './quiz-world-cup';
import { worldCupHistory } from './quiz-world-cup-history';
import { footballStats, type FootballPeriod, type FootballStat } from './football-stats';

import { footballers, footballSource, practiceFootballers } from './football';
import { modulo, shuffled } from './random';
import { footballersForScope,footballStatsForScope,type FootballScope } from './quiz-football-scope';
import { comparisonInScope,questionInScope,sequenceDifficultyForScope,writtenInScope } from './quiz-topic-scope';
import populations from './population-2023.json';

export type { Question } from './quiz-model';

export type Country = { iso: string; flag: string; name: Text; capital: Text };
export type Written = { prompt: Text; answer: Text; aliases: string[]; hints: Text[]; route?: string[]; initialClues?: Text[]; detail?: Text; source: string };
export type Compare = { unit: Text; left: Text; right: Text; a: number; z: number; source: string };
export type Timeline = { name: Text; year: number; source: string };

const yes = b('True','Verdadero');
const no = b('False','Falso');
const nasa = 'https://science.nasa.gov/solar-system/';
const noaa = 'https://oceanservice.noaa.gov/facts/';
const earth = 'https://www.naturalearthdata.com/about/terms-of-use/';
const wb = 'https://data.worldbank.org/indicator/SP.POP.TOTL';
const fifa = 'https://www.fifa.com/en/tournaments/mens/worldcup';
const info = 'https://unstats.un.org/unsd/demographic-social/products/dyb/dyb_2025/';
const music = 'https://www.britannica.com/art/keyboard-instrument';
const chemistry = 'https://iupac.org/what-we-do/periodic-table-of-elements/';

function fact(id: string, en: string, es: string, correct: boolean, expl: string, esp: string, source: string, tier: QuestionTier = 0): Question {
  return { id, prompt: b(en,es), choices: [yes,no], correct: correct ? 0 : 1, explanation:b(expl,esp), source, tier };
}
export const facts: Question[] = [
  fact('venus-day','Venus takes longer to rotate once than it takes to orbit the Sun.','Venus tarda más en completar una rotación que una órbita alrededor del Sol.',true,'Venus rotates in about 243 Earth days and orbits in about 225.','Venus gira en unos 243 días terrestres y orbita en unos 225.',nasa,1),
  fact('sun-planet','The Sun is a planet.','El Sol es un planeta.',false,'The Sun is a star.','El Sol es una estrella.',nasa),
  fact('pacific','The Pacific Ocean is larger than the Atlantic Ocean.','El océano Pacífico es más grande que el Atlántico.',true,'The Pacific is Earth’s largest ocean basin.','El Pacífico es la cuenca oceánica más grande de la Tierra.',noaa),
  fact('keys','A standard modern concert piano has 88 keys.','Un piano de concierto moderno estándar tiene 88 teclas.',true,'The usual range spans 52 white and 36 black keys.','El teclado habitual tiene 52 teclas blancas y 36 negras.',music,1),
  fact('gold','Ag is the chemical symbol for gold.','Ag es el símbolo químico del oro.',false,'Ag means silver. The symbol for gold is Au.','Ag representa la plata. El símbolo del oro es Au.',chemistry),
  fact('mars','Mars has two known moons.','Marte tiene dos lunas conocidas.',true,'The moons are Phobos and Deimos.','Sus lunas son Fobos y Deimos.',nasa,1),
  fact('antarctica','Antarctica is the smallest continent by area.','La Antártida es el continente más pequeño por superficie.',false,'Australia is smaller than Antarctica.','Australia es más pequeña que la Antártida.',earth,1),
  fact('cap','The capital of Australia is Sydney.','La capital de Australia es Sídney.',false,'Canberra is the capital of Australia.','Canberra es la capital de Australia.',info),
  fact('mercury','Mercury is closer to the Sun than any other planet.','Mercurio está más cerca del Sol que cualquier otro planeta.',true,'Mercury has the innermost planetary orbit.','Mercurio tiene la órbita planetaria más interior.',nasa),
  fact('jupiter','Jupiter is smaller than Neptune.','Júpiter es más pequeño que Neptuno.',false,'Jupiter is the largest planet in the solar system.','Júpiter es el planeta más grande del sistema solar.',nasa),
  fact('carbon','Carbon has atomic number 6.','El carbono tiene número atómico 6.',true,'Every carbon nucleus contains six protons.','Cada núcleo de carbono contiene seis protones.',chemistry,1),
  fact('chile','Chile shares a land border with Brazil.','Chile tiene frontera terrestre con Brasil.',false,'Chile borders Peru, Bolivia and Argentina.','Chile limita con Perú, Bolivia y Argentina.',earth,1),
  fact('moon','Earth’s Moon has phases.','La Luna de la Tierra tiene fases.',true,'We see varying fractions of its sunlit half over its orbit.','Vemos distintas porciones de su mitad iluminada a lo largo de la órbita.',nasa),
  fact('helium','Helium is heavier than oxygen at the atomic level.','El helio pesa más que el oxígeno a nivel atómico.',false,'A helium atom has less mass than an oxygen atom.','Un átomo de helio tiene menos masa que uno de oxígeno.',chemistry),
  fact('nile','The Nile flows into the Mediterranean Sea.','El Nilo desemboca en el mar Mediterráneo.',true,'It reaches the Mediterranean through its delta in northern Egypt.','Desemboca en el Mediterráneo por su delta en el norte de Egipto.',earth,1),
  fact('saturn','Saturn is the only planet that has rings.','Saturno es el único planeta con anillos.',false,'All four giant planets in the solar system have rings.','Los cuatro planetas gigantes del sistema solar tienen anillos.',nasa,1),
  ...factBank,
];

export const knowledge = [
  quiz('orange',b('What is the nearest star to Earth?','¿Cuál es la estrella más cercana a la Tierra?'),[b('The Sun','El Sol'),b('Sirius','Sirio'),b('Proxima Centauri','Próxima Centauri'),b('Polaris','Polaris')],b('The Sun is at the center of our solar system.','El Sol está en el centro de nuestro sistema solar.'),nasa),
  quiz('piano',b('How many black keys does a standard piano have?','¿Cuántas teclas negras tiene un piano estándar?'),['36','52','38','44'].map((value)=>b(value,value)),b('A standard piano has 36 black keys and 52 white keys.','Un piano estándar tiene 36 teclas negras y 52 blancas.'),music,1),
  quiz('zn',b('Which element has the symbol Zn?','¿Qué elemento tiene el símbolo Zn?'),[b('Zinc','Zinc'),b('Zirconium','Circonio'),b('Neon','Neón'),b('Xenon','Xenón')],b('Zinc is element 30.','El zinc es el elemento 30.'),chemistry,1),
  quiz('salt',b('Which ocean basin contains the Mariana Trench?','¿En qué océano está la fosa de las Marianas?'),[b('Pacific','Pacífico'),b('Atlantic','Atlántico'),b('Indian','Índico'),b('Arctic','Ártico')],b('The trench is in the western Pacific.','La fosa está en el Pacífico occidental.'),noaa,1),
  quiz('uranus',b('Which planet was discovered by William Herschel in 1781?','¿Qué planeta descubrió William Herschel en 1781?'),[b('Uranus','Urano'),b('Mercury','Mercurio'),b('Mars','Marte'),b('Neptune','Neptuno')],b('Uranus was the first planet found with a telescope.','Urano fue el primer planeta descubierto con un telescopio.'),nasa,2),
  quiz('two',b('What is the second lightest chemical element?','¿Cuál es el segundo elemento químico más ligero?'),[b('Helium','Helio'),b('Hydrogen','Hidrógeno'),b('Lithium','Litio'),b('Beryllium','Berilio')],b('Helium follows hydrogen in the periodic table.','El helio viene después del hidrógeno en la tabla periódica.'),chemistry,2),
  quiz('met',b('Which metallic element has the symbol W?','¿Qué metal tiene el símbolo W?'),[b('Tungsten','Wolframio'),b('Tin','Estaño'),b('Tantalum','Tántalo'),b('Vanadium','Vanadio')],b('W comes from the name wolfram.','La W procede del nombre wolframio.'),chemistry,2),
  quiz('gen',b('Which of these planets has the shortest year?','¿Cuál de estos planetas tiene el año más corto?'),[b('Mercury','Mercurio'),b('Earth','Tierra'),b('Mars','Marte'),b('Saturn','Saturno')],b('Mercury orbits the Sun in about 88 Earth days.','Mercurio orbita el Sol en unos 88 días terrestres.'),nasa),
  ...generalBank,
];

export function reorder(question: Question, rng: () => number): Question {
  const options = shuffled(question.choices.map((text,index) => ({ text,index })), rng);
  return { ...question, choices: options.map((option) => option.text), correct: options.findIndex((option) => option.index === question.correct) };
}

function chosen<T>(items: T[], count: number, rng: () => number, day?: number): T[] {
  if (day === undefined) return shuffled(items,rng).slice(0,count);
  return Array.from({ length: Math.min(count,items.length) }, (_,index) => items[modulo(day*count+index,items.length)]);
}

const quizBanks = new Map<string, Question[]>([
  ['knowledge-battle',knowledge],
  ['orbit-logic',orbitBank],
  ['element-lab',elementBank],
  ['deep-earth',earthBank],
  ['world-cup-vault',[...worldCupBank,...worldCupHistory]],
]);

const preferredTiers: Record<Difficulty, QuestionTier[]> = {
  easy: [0,1,2],
  standard: [1,2,0],
  hard: [2,1,0],
};

function leastRecent<T extends { id: string }>(pool: T[], rng: () => number, recent: readonly string[], tierOrder?: (question: T) => number) {
  // The stored order is newest first. Shuffle ties (especially unseen questions).
  const rank = new Map(recent.map((id,index) => [id,index]));
  return shuffled(pool,rng).sort((a,z) => {
    const aRecency=rank.get(a.id);
    const zRecency=rank.get(z.id);
    if(aRecency===undefined&&zRecency===undefined)return (tierOrder?.(a)??0)-(tierOrder?.(z)??0);
    if(aRecency===undefined)return -1;
    if(zRecency===undefined)return 1;
    return zRecency-aRecency;
  });
}

function tieredQuestions(pool: Question[], count: number, rng: () => number, difficulty: Difficulty, recent: readonly string[]) {
  const priority = preferredTiers[difficulty];
  const tierOrder = (question: Question) => priority.indexOf(question.tier ?? 0);
  // If the preferred tier runs low, use a neighbouring tier before recycling.
  // Never use Easy in Hard or Hard in Easy when nearer questions can fill a round.
  const nearby = difficulty==='standard' ? pool : pool.filter((question)=>tierOrder(question)<2);
  return leastRecent(nearby.length>=count ? nearby : pool,rng,recent,tierOrder)
    .slice(0,count)
    .sort((a,z) => (a.tier ?? 0)-(z.tier ?? 0));
}

function sequenceQuestions(difficulty: Difficulty, daily: boolean) {
  return Array.from({ length:daily ? 28 : 56 },(_,index) => {
    const start = 2 + index%7;
    const step = 2 + Math.floor(index/7);
    const positions = Array.from({length:6},(_,position) => position);
    let values: number[];
    let distractors: number[];
    let explanation: Text;
    if (difficulty === 'hard') {
      const evenStep = step;
      const oddStep = step + 1 + index%2;
      const oddStart = start+step+6;
      values = positions.map((position) => position%2 ? oddStart + Math.floor(position/2)*oddStep :
        start + Math.floor(position/2)*evenStep);
      distractors = [values[4]+evenStep,values[3]+evenStep,values[3]+2*oddStep];
      explanation = b('The odd positions add '+evenStep+' each time. The even positions add '+oddStep+', so the next term is '+values[5]+'.',
        'Los términos de las posiciones impares suman '+evenStep+'. Los de las pares suman '+oddStep+', así que sigue '+values[5]+'.');
    } else if (difficulty === 'standard' && index%2 === 0) {
      values = positions.map((position) => start+step*position**2);
      distractors = [2*values[4]-values[3],values[5]-step,values[5]+step];
      explanation = b('The differences grow by '+2*step+' each time. The next term is '+values[5]+'.',
        'Las diferencias aumentan de '+2*step+' en '+2*step+'. El término siguiente es '+values[5]+'.');
    } else if (difficulty === 'standard') {
      values = positions.map((position) => start*step**position);
      distractors = [2*values[4]-values[3],values[5]-1,values[5]+values[4]];
      explanation = b('Each term is multiplied by '+step+' to get the next one: '+values[5]+'.',
        'Cada término se multiplica por '+step+' para obtener el siguiente: '+values[5]+'.');
    } else {
      values = positions.map((position) => start+step*position);
      distractors = [values[5]-1,values[5]+1,values[5]+step];
      explanation = b('Add '+step+' at each step to get '+values[5]+'.','Suma '+step+' en cada paso para obtener '+values[5]+'.');
    }
    const prompt = values.slice(0,5).join(' · ')+' · ?';
    const choices = [values[5],...distractors].map((value) => b(String(value),String(value)));
    return quiz('sequence-'+index,b(prompt,prompt),choices,explanation,'');
  });
}

export function questions(id: string, rng: () => number, count: number, day?: number, difficulty: Difficulty = 'standard', recent: readonly string[] = [],scope='all'): Question[] {
  let pool: Question[];
  if (id === 'flag-master' || id === 'country-shape' || id === 'capital-challenge') {
    pool = geographyQuestions(id,rng,difficulty,day!==undefined);
  } else if (id === 'number-sequence') {
    pool = sequenceQuestions(day===undefined?sequenceDifficultyForScope(scope)??difficulty:difficulty,day!==undefined);
  } else {
    pool = quizBanks.get(id) ?? facts;
  }
  // The daily rotation is shared and independent of browser history.
  if(day!==undefined)return chosen(pool,count,rng,day).map((question)=>reorder(question,rng));

  if(scope!=='all'){
    const filtered=pool.filter(question=>questionInScope(id,question,scope));
    const selected=tieredQuestions(filtered,Math.min(count,filtered.length),rng,difficulty,recent);
    return selected.map(question=>reorder(question,rng));
  }
  let selection: Question[];
  if(id==='world-cup-vault'&&difficulty!=='easy'&&count>=3&&count<=7){
    const tier=difficulty==='hard'?2:1;
    const scorer=leastRecent(worldCupHistory.filter((item)=>item.id.startsWith('cup-scorer-')&&item.tier===tier),rng,recent)[0];
    const match=leastRecent(worldCupHistory.filter((item)=>item.id.startsWith('cup-match-')),rng,recent)[0];
    const pairing=leastRecent(worldCupBank.filter((item)=>item.tier===2),rng,recent)[0];
    const anchors=difficulty==='hard'?[scorer,match,pairing]:[scorer];
    const options=leastRecent(pool.filter((item)=>item.tier===tier&&!anchors.some((anchor)=>anchor.id===item.id)),rng,recent);
    selection=shuffled([...anchors,...options.slice(0,count-anchors.length)],rng);
  } else {
    selection=tieredQuestions(pool,count,rng,difficulty,recent);
  }
  return selection.map((question) => reorder(question,rng));
}

const movies = [
  ['Spirited Away','El viaje de Chihiro','A young girl works at a bathhouse for spirits after losing her way.','Una niña trabaja en una casa de baños para espíritus tras perderse.','2001',['sen to chihiro no kamikakushi','chihiro']],
  ['Arrival','La llegada','A linguist tries to interpret an unfamiliar writing system before a conflict starts.','Una lingüista intenta interpretar una escritura desconocida antes de que estalle un conflicto.','2016',['arrival','la llegada']],
  ['The Princess Bride','La princesa prometida','A boy hears a story about a farmhand, a princess and an improbable rescue.','Un niño escucha una historia sobre un mozo de granja, una princesa y un rescate improbable.','1987',['princess bride']],
  ['The Truman Show','El show de Truman','A man notices that seemingly everyday events in his town follow an unusual script.','Un hombre descubre que los sucesos cotidianos de su pueblo siguen un guion extraño.','1998',['truman show']],
  ['Finding Nemo','Buscando a Nemo','A nervous father crosses open water with a forgetful companion to find his child.','Un padre nervioso cruza el océano con una compañera olvidadiza para encontrar a su hijo.','2003',['finding nemo','nemo']],
  ['Parasite','Parásitos','Members of one family seek work in a wealthy household, one role at a time.','Los miembros de una familia encuentran trabajo en una casa acomodada, uno tras otro.','2019',['gisaengchung','parasitos']],
  ['The Lion King','El rey león','An exiled young heir grows up far from home before deciding whether to return.','Un joven heredero exiliado crece lejos de casa antes de decidir si regresa.','1994',['lion king','rey leon']],
  ['Metropolis','Metrópolis','A son from an elite family discovers the underground labor that sustains his futuristic city.','El hijo de una familia privilegiada descubre el trabajo subterráneo que sostiene su ciudad futurista.','1927',['metropolis']],
  ['Rear Window','La ventana indiscreta','An injured photographer studies his neighbors while confined to his apartment.','Un fotógrafo lesionado observa a sus vecinos desde su apartamento.','1954',['rear window','ventana indiscreta']],
] as const;

export function written(id: string, rng: () => number, count: number, day?: number,scope?: string): Written[] {
  const players=day===undefined?(scope&&id!=='movie-detective'?footballersForScope(scope as FootballScope):practiceFootballers):footballers.map(entry=>({...entry,source:footballSource}));
  const pool: Written[] = id === 'movie-detective' ? movies.map(([en,es,prompt,promptEs,year,aliases]) => ({
    prompt:b(prompt,promptEs), answer:b(en,es), aliases:[...aliases], hints:[b('Original release: '+year,'Estreno original: '+year)], source:'https://www.bfi.org.uk/',
  })) : players.map((player) => ({
    prompt: id === 'guess-the-player' ? player.hint : b(player.path.join(' → '),player.path.join(' → ').replaceAll('loan','cesión')),
    answer: b(player.name,player.name), aliases: player.aliases,
    route: id==='football-journey'?player.path:undefined,
    initialClues:id==='guess-the-player'?[player.hint,player.detail]:undefined,
    hints: id === 'guess-the-player' ? [b(player.path.slice(0,3).join(' → '),player.path.slice(0,3).join(' → '))] :
      [player.hint,player.detail], source:player.source,
  }));
  const eligible=day===undefined&&id==='movie-detective'&&scope&&scope!=='all'?pool.filter(question=>writtenInScope(id,question,scope)):pool;
  return chosen(eligible,count,rng,day);
}

export function comparisons(id: string, rng: () => number, count: number, filter?: {stat:FootballStat|'all';period:FootballPeriod},scope='all'): Compare[] {
  const values = Object.entries(populations).map(([iso,value]) => ({ name: practiceCountries.find((country) => country.iso.toUpperCase() === iso)!.name, value }));
  const sets = id === 'population-battle' ? [{ unit:b('Population in 2023','Población en 2023'), source: wb, values }] :
    id === 'football-higher-lower' ? (scope==='all'?footballStats:footballStatsForScope(scope as FootballScope)).filter(({stat,period})=>
      (!filter||filter.stat==='all'||filter.stat===stat)&&(!filter||filter.period==='all'||filter.period===period)) :
    [
      { unit:b('Number of known moons','Número de lunas conocidas'), source:nasa, values:[
        {name:b('Earth','Tierra'),value:1},{name:b('Mars','Marte'),value:2},{name:b('Mercury','Mercurio'),value:0}] },
      { unit:b('Atomic number','Número atómico'),source:chemistry, values:[
        {name:b('Oxygen','Oxígeno'),value:8},{name:b('Zinc','Zinc'),value:30},{name:b('Gold','Oro'),value:79},{name:b('Calcium','Calcio'),value:20}] },
      { unit:b('Year of FIFA World Cup final','Año de la final del Mundial'),source:fifa, values:[
        {name:b('Mexico City · Estadio Azteca (second final)','Ciudad de México · Estadio Azteca (segunda final)'),value:1986},
        {name:b('London · Wembley','Londres · Wembley'),value:1966},{name:b('Paris · Stade de France','París · Stade de France'),value:1998}] },
    ];
  const pairs = sets.flatMap(({unit,source,values})=>values.flatMap(({name,value})=>values.filter((other)=>other.value!==value)
    .map((other)=>({unit,source,left:name,right:other.name,a:value,z:other.value}))));
  return shuffled(scope==='all'||id==='football-higher-lower'?pairs:pairs.filter(item=>comparisonInScope(id,item,scope)),rng).slice(0,count);
}

export const timelines: Timeline[][] = [
  [
    {name:b('First crewed Moon landing','Primer alunizaje tripulado'),year:1969,source:nasa},
    {name:b('Space Shuttle Columbia’s first launch','Primer lanzamiento del transbordador Columbia'),year:1981,source:nasa},
    {name:b('Launch of Voyager 1','Lanzamiento de la Voyager 1'),year:1977,source:nasa},
    {name:b('Launch of the first ISS module','Lanzamiento del primer módulo de la EEI'),year:1998,source:nasa},
    {name:b('First Viking landing on Mars','Primer aterrizaje de Viking en Marte'),year:1976,source:nasa},
    {name:b('Launch of Hubble','Lanzamiento del Hubble'),year:1990,source:nasa},
  ],
  [
    {name:b('First men’s FIFA World Cup','Primer Mundial de fútbol masculino'),year:1930,source:fifa},
    {name:b('Spain wins its first men’s FIFA World Cup','España gana su primer Mundial masculino'),year:2010,source:fifa},
    {name:b('France wins its first men’s FIFA World Cup','Francia gana su primer Mundial masculino'),year:1998,source:fifa},
    {name:b('First FIFA Women’s World Cup','Primer Mundial de fútbol femenino'),year:1991,source:'https://www.fifa.com/en/tournaments/womens/womensworldcup'},
    {name:b('Brazil wins its first men’s FIFA World Cup','Brasil gana su primer Mundial masculino'),year:1958,source:fifa},
    {name:b('Germany hosts the men’s FIFA World Cup as a unified country','Alemania unificada acoge un Mundial masculino'),year:2006,source:fifa},
  ],
];
