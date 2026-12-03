import { bilingual as b, type Text } from '../i18n';
import type { Difficulty } from '../storage';
import { practiceCountries } from './geography';
import populations from './population-2023.json';
import type { Question } from './quiz-model';
import type { Compare, Timeline, Written } from './questions';

type ScopeOption = { id: string; label: Text };
const option=(id:string,en:string,es:string):ScopeOption=>({id,label:b(en,es)});
const all=option('all','All topics','Todos los temas');
const regions:Readonly<Record<string,readonly string[]>>={
  europe:['deu','esp','fin','fra','grc','gbr','ita','nor','pol','prt','swe','aut','dnk','irl','cze','hrv','rou','hun'],
  asia:['chn','idn','ind','jpn','kor','tha','tur','sau','are'],
  africa:['egy','ken','mar','nga','zaf','gha','sen','tun','dza'],
  'north-america':['can','mex','usa'],
  'south-america':['arg','bra','chl','col','per','ecu','ury'],
  oceania:['aus','nzl'],
};
const regionOptions=[
  option('all','All regions','Todas las regiones'),option('europe','Europe','Europa'),
  option('asia','Asia','Asia'),option('africa','Africa','África'),
  option('north-america','North America','Norteamérica'),option('south-america','South America','Sudamérica'),
  option('oceania','Oceania','Oceanía'),
];
const geographyGames=new Set(['flag-master','country-shape','capital-challenge','map-finder','population-battle']);
const topics:Readonly<Record<string,readonly ScopeOption[]>>={
  'true-or-false':[all,option('space','Space','Espacio'),option('earth','Earth and geography','Tierra y geografía'),
    option('science','Chemistry and measurement','Química y medición'),option('culture','Arts and culture','Arte y cultura')],
  'knowledge-battle':[all,option('space','Space','Espacio'),option('science','Earth science, chemistry and physics','Ciencias de la Tierra, química y física'),
    option('culture','Arts, history and sport','Arte, historia y deporte')],
  'orbit-logic':[all,option('planets','Planets and orbits','Planetas y órbitas'),option('moons','Moons and rings','Lunas y anillos'),
    option('missions','Space missions','Misiones espaciales')],
  'element-lab':[all,option('symbols','Symbols and names','Símbolos y nombres'),option('protons','Protons and atomic numbers','Protones y números atómicos')],
  'deep-earth':[all,option('land','Geology and Earth’s interior','Geología e interior terrestre'),
    option('water','Oceans and tides','Océanos y mareas')],
  'higher-or-lower':[all,option('space','Solar System','Sistema solar'),option('elements','Elements','Elementos'),
    option('history','World Cup final years','Años de finales del Mundial')],
  'number-sequence':[all,option('arithmetic','Constant differences','Diferencias constantes'),
    option('quadratic','Growing differences','Diferencias crecientes'),option('geometric','Multiplication','Multiplicación'),
    option('alternating','Alternating patterns','Patrones alternos')],
  'timeline':[all,option('space','Space exploration','Exploración espacial'),option('world-cups','World Cup history','Historia de los Mundiales')],
  'movie-detective':[all,option('classic','Before 2000','Antes de 2000'),option('modern','2000 onward','Desde 2000')],
  'world-cup-vault':[all,option('winners','Winners and runners-up','Campeones y subcampeones'),
    option('matches','Finals and matches','Finales y partidos'),option('scorers','Top scorers','Máximos goleadores'),
    option('early','1930–1978','1930–1978'),option('middle','1982–2002','1982–2002'),option('recent','2006–2022','2006–2022')],
};

const populationRegions=regionOptions.filter(({id})=>id==='all'||new Set(Object.entries(populations)
  .filter(([iso])=>countryInScope(iso,id)).map(([,value])=>value)).size>=2);
export const quizScopeOptions=(gameId:string):ScopeOption[]=>[...(gameId==='population-battle'?populationRegions:
  geographyGames.has(gameId)?regionOptions:topics[gameId]??[])];

export function countryInScope(countryISO:string,scope:string){
  return scope==='all'||Boolean(regions[scope]?.includes(countryISO.toLowerCase()));
}
const countryIsoByName=new Map(practiceCountries.flatMap(country=>
  [country.name.en,country.name.es].map(name=>[name,country.iso] as const)));
export function countryNameInScope(country:Text,scope:string){
  return scope==='all'||countryInScope(countryIsoByName.get(country.en)??countryIsoByName.get(country.es)??'',scope);
}

const categories=(groups:Record<string,string>)=>new Map(Object.entries(groups).flatMap(([topic,ids])=>
  ids.split(/\s+/).filter(Boolean).map(id=>[id,topic] as const)));
const facts=categories({
  space:'venus-day sun-planet mars mercury jupiter moon saturn fact-solar-eclipse fact-day-mercury fact-titan-nitrogen fact-orbital-4 fact-luna-rocks',
  earth:'pacific antarctica cap chile nile fact-moon-midlight fact-heavy-core fact-full-spring fact-machu-peru',
  science:'gold carbon helium fact-si-litres fact-periodic-neighbours fact-candela-flux',
  culture:'keys fact-sanger-two fact-starry-watercolour',
});
const general=categories({
  space:'orange uranus gen quiz-lunar-shadow quiz-axis-season quiz-solar-shape',
  science:'salt zn two met quiz-oxygen-symbol quiz-electric-base quiz-air-order quiz-ca-or-c quiz-light-base quiz-chemical-letters quiz-element-z quiz-kelvin quiz-marie-elements',
  culture:'piano quiz-olympic-city quiz-vermeer-gallery quiz-nobel-first quiz-olympic-winter quiz-folio-date quiz-starry-night quiz-curie-awards quiz-machu-civilization',
});
const orbit=categories({
  planets:'orbit-farthest orbit-shortest-year orbit-between orbit-fast-spin orbit-math-discovery orbit-long-solar-day orbit-tilt orbit-four-outer orbit-low-density orbit-inside-a-day orbit-dark-spot orbit-pluto-ratio',
  moons:'orbit-titan-parent orbit-big-moon orbit-europa-order orbit-ice-plumes orbit-methane-lakes orbit-resonance-out orbit-retrograde orbit-two-tones orbit-resonant-ratio orbit-cassini-division orbit-io-heating',
  missions:'orbit-mariner orbit-magellan-radar orbit-messenger orbit-farside orbit-venus-soft orbit-lunokhod',
});
const earth=categories({
  land:'earth-fresh-crust earth-first-layer earth-epicentre earth-primary earth-plates-skin earth-liquid-core earth-ages earth-andes earth-age-bands earth-s-wave-signal earth-himalaya earth-offset-ridge earth-yellowstone-trail earth-shield-lava earth-steam-vent earth-san-andreas earth-geyser-mechanism',
  water:'earth-sunlit-depth earth-midnight-name earth-neap earth-no-light earth-denser-water earth-marianas earth-spring-new-full earth-deep-trench-zone earth-vent-pressure earth-sound-channel earth-gyre-direction',
});

export function sequenceDifficultyForScope(scope:string):Difficulty|undefined{
  if(scope==='arithmetic')return 'easy';
  if(scope==='quadratic'||scope==='geometric')return 'standard';
  if(scope==='alternating')return 'hard';
}

export function questionInScope(gameId:string,question:Question,scope:string){
  if(scope==='all')return true;
  if(geographyGames.has(gameId))return countryInScope(question.id,scope);
  if(gameId==='true-or-false')return facts.get(question.id)===scope;
  if(gameId==='knowledge-battle')return general.get(question.id)===scope;
  if(gameId==='orbit-logic')return orbit.get(question.id)===scope;
  if(gameId==='deep-earth')return earth.get(question.id)===scope;
  if(gameId==='element-lab')return scope==='protons'?question.id.startsWith('element-protons-'):
    scope==='symbols'&&/^element-(symbol|name)-/.test(question.id);
  if(gameId==='world-cup-vault'){
    if(scope==='winners')return /^cup-(winner|runner)-/.test(question.id);
    if(scope==='matches')return /^cup-(match|final)-/.test(question.id);
    if(scope==='scorers')return question.id.startsWith('cup-scorer-');
    const year=Number(question.id.match(/^cup-[a-z]+-(\d{4})/)?.[1]);
    return scope==='early'?year>=1930&&year<=1978:scope==='middle'?year>=1982&&year<=2002:scope==='recent'&&year>=2006&&year<=2022;
  }
  if(gameId==='number-sequence'){
    const explanation=question.explanation.en;
    return scope==='arithmetic'?explanation.startsWith('Add '):
      scope==='quadratic'?explanation.startsWith('The differences grow by '):
      scope==='geometric'?explanation.startsWith('Each term is multiplied by '):
      scope==='alternating'&&explanation.startsWith('The odd positions add ');
  }
  return false;
}

export function writtenInScope(gameId:string,question:Written,scope:string){
  if(scope==='all')return true;
  if(gameId!=='movie-detective')return false;
  const year=question.hints.map(h=>h.en.match(/^Original release: (\d{4})$/)?.[1]).find(Boolean);
  return Boolean(year)&&(scope==='classic'?Number(year)<2000:scope==='modern'&&Number(year)>=2000);
}

export function timelineInScope(round:readonly Timeline[],scope:string){
  if(scope==='all')return true;
  if(!round.length)return false;
  if(scope==='space')return round.every(entry=>entry.source.startsWith('https://science.nasa.gov/'));
  if(scope==='world-cups')return round.every(entry=>entry.source.startsWith('https://www.fifa.com/'));
  return false;
}

export function comparisonInScope(gameId:string,comparison:Pick<Compare,'unit'>&Partial<Pick<Compare,'left'|'right'>>,scope:string){
  if(scope==='all')return true;
  if(gameId==='population-battle')return Boolean(comparison.left&&comparison.right&&
    countryNameInScope(comparison.left,scope)&&countryNameInScope(comparison.right,scope));
  return gameId==='higher-or-lower'&&(scope==='space'?comparison.unit.en==='Number of known moons':
    scope==='elements'?comparison.unit.en==='Atomic number':scope==='history'&&comparison.unit.en==='Year of FIFA World Cup final');
}
