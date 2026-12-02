import { bilingual as b, type Text } from '../i18n';
import type { Difficulty } from '../storage';
import { countries, practiceCountries } from './geography';
import { quiz } from './quiz-model';
import { shuffled } from './random';

type Country = typeof countries[number];
type GeographyQuiz = 'flag-master' | 'country-shape' | 'capital-challenge';

const city = (en: string, es = en) => b(en,es);
const capitalAlternatives: Record<string, Text[]> = {
  aut: [city("Graz"),city("Linz"),city("Salzburg")],
  dnk: [city("Aarhus"),city("Odense"),city("Aalborg")],
  irl: [city("Cork"),city("Galway"),city("Limerick")],
  cze: [city("Brno"),city("Ostrava"),city("Plzeň")],
  hrv: [city("Split"),city("Rijeka"),city("Osijek")],
  rou: [city("Cluj-Napoca"),city("Timișoara"),city("Iași")],
  hun: [city("Debrecen"),city("Szeged"),city("Pécs")],
  ecu: [city("Guayaquil"),city("Cuenca"),city("Machala")],
  ury: [city("Salto"),city("Paysandú"),city("Maldonado")],
  gha: [city("Kumasi"),city("Tamale"),city("Sekondi-Takoradi")],
  sen: [city("Thiès"),city("Saint-Louis"),city("Kaolack")],
  tun: [city("Sfax"),city("Sousse"),city("Bizerte")],
  dza: [city("Oran"),city("Constantine"),city("Annaba")],
  sau: [city("Jeddah"),city("Mecca"),city("Medina")],
  are: [city("Dubai"),city("Sharjah"),city("Ajman")],
  arg: [city('Córdoba'),city('Rosario'),city('La Plata')],
  aus: [city('Sydney','Sídney'),city('Melbourne'),city('Perth')],
  bra: [city('Rio de Janeiro','Río de Janeiro'),city('São Paulo'),city('Salvador')],
  can: [city('Toronto'),city('Montreal'),city('Vancouver')],
  chl: [city('Valparaíso'),city('Concepción'),city('Antofagasta')],
  chn: [city('Shanghai','Shanghái'),city('Nanjing','Nankín'),city('Guangzhou','Cantón')],
  col: [city('Medellín'),city('Cali'),city('Cartagena')],
  deu: [city('Bonn'),city('Munich','Múnich'),city('Hamburg','Hamburgo')],
  egy: [city('Alexandria','Alejandría'),city('Giza','Guiza'),city('Luxor')],
  esp: [city('Barcelona'),city('Valencia'),city('Seville','Sevilla')],
  fin: [city('Turku'),city('Tampere'),city('Espoo')],
  fra: [city('Lyon'),city('Marseille','Marsella'),city('Bordeaux','Burdeos')],
  grc: [city('Thessaloniki','Salónica'),city('Patras'),city('Heraklion','Heraclión')],
  gbr: [city('Edinburgh','Edimburgo'),city('Cardiff'),city('Belfast')],
  idn: [city('Nusantara'),city('Surabaya'),city('Bandung')],
  ind: [city('Mumbai','Bombay'),city('Kolkata','Calcuta'),city('Bengaluru','Bangalore')],
  ita: [city('Milan','Milán'),city('Florence','Florencia'),city('Turin','Turín')],
  jpn: [city('Kyoto','Kioto'),city('Osaka'),city('Yokohama')],
  ken: [city('Mombasa'),city('Kisumu'),city('Nakuru')],
  kor: [city('Busan'),city('Incheon'),city('Daejeon')],
  mar: [city('Casablanca'),city('Marrakesh','Marrakech'),city('Fez')],
  mex: [city('Guadalajara'),city('Monterrey'),city('Puebla')],
  nga: [city('Lagos'),city('Kano'),city('Ibadan')],
  nzl: [city('Auckland'),city('Christchurch'),city('Dunedin')],
  nor: [city('Bergen'),city('Trondheim'),city('Stavanger')],
  per: [city('Cusco','Cuzco'),city('Arequipa'),city('Trujillo')],
  pol: [city('Kraków','Cracovia'),city('Gdańsk'),city('Wrocław')],
  prt: [city('Porto','Oporto'),city('Coimbra'),city('Braga')],
  swe: [city('Gothenburg','Gotemburgo'),city('Malmö'),city('Uppsala')],
  tha: [city('Chiang Mai'),city('Ayutthaya'),city('Pattaya')],
  tur: [city('Istanbul','Estambul'),city('Izmir','Esmirna'),city('Bursa')],
  usa: [city('New York','Nueva York'),city('Philadelphia','Filadelfia'),city('Boston')],
  zaf: [city('Cape Town','Ciudad del Cabo'),city('Bloemfontein'),city('Johannesburg','Johannesburgo')],
};

// Colors, striping or a shared motif in the supplied flag illustrations.
const flagLookalikes: Record<string, string[]> = {
  aut: ['pol','idn','tha','per'], dnk: ['nor','swe','fin','gbr'], irl: ['ita','ind','nga','fra'],
  cze: ['pol','fra','tha','gbr'], hrv: ['tha','fra','grc','usa'], rou: ['col','esp','deu','fra'],
  hun: ['ita','mar','idn','ind'], ecu: ['col','esp','rou','deu'], ury: ['arg','grc','fin','swe'],
  gha: ['sen','mar','col','deu'], sen: ['gha','ita','nga','prt'], tun: ['tur','mar','chn','can'],
  dza: ['prt','nga','tun','sau'], sau: ['dza','are','nga','mar'], are: ['egy','sau','ken','mar'],
  arg: ['grc','fin','ind','swe'],
  aus: ['nzl','gbr','usa','grc'],
  bra: ['nga','prt','mex','swe'],
  can: ['per','jpn','kor','tur'],
  chl: ['usa','grc','nor','tha'],
  chn: ['mar','tur','esp','prt'],
  col: ['deu','esp','ind','tha'],
  deu: ['col','esp','ind','tha'],
  egy: ['deu','idn','pol','ken'],
  esp: ['col','deu','prt','chn'],
  fin: ['nor','swe','grc','arg'],
  fra: ['ita','mex','prt','tha'],
  grc: ['arg','fin','usa','swe'],
  gbr: ['aus','nzl','nor','usa'],
  idn: ['pol','per','jpn','tha'],
  ind: ['arg','nga','col','mex'],
  ita: ['mex','fra','nga','per'],
  jpn: ['kor','can','pol','idn'],
  ken: ['zaf','egy','mar','prt'],
  kor: ['jpn','can','ind','fin'],
  mar: ['tur','chn','prt','ken'],
  mex: ['ita','nga','prt','per'],
  nga: ['ita','mex','per','ind'],
  nzl: ['aus','gbr','usa','grc'],
  nor: ['fin','swe','gbr','grc'],
  per: ['can','mex','ita','nga'],
  pol: ['idn','jpn','per','tha'],
  prt: ['mar','mex','esp','bra'],
  swe: ['fin','nor','grc','aus'],
  tha: ['usa','fra','nor','idn'],
  tur: ['mar','chn','jpn','can'],
  usa: ['chl','tha','grc','gbr'],
  zaf: ['ken','bra','prt','egy'],
};

const outlineGroups = [
  ['aut','cze','hrv','rou','hun','deu','pol','ita'],
  ['dnk','irl','gbr','fin','nor','swe'],
  ['ecu','ury','col','bra','per','arg','chl'],
  ['gha','sen','tun','dza','nga','mar','egy','zaf'],
  ['sau','are','egy','dza','mar'],
  ['chl','nor','ita','jpn','nzl','grc'],
  ['arg','chl','per','col','bra','mex'],
  ['can','usa','bra','aus','chn','ind'],
  ['fin','nor','swe','gbr','jpn'],
  ['deu','fra','esp','prt','ita','pol','grc','tur'],
  ['jpn','nzl','idn','gbr','kor'],
  ['tha','kor','jpn','chn','ind','idn'],
  ['mar','egy','nga','ken','zaf'],
];

const closeCount = { easy: 1, standard: 2, hard: 3 } as const;

function alternatives(near: Text[], far: Text[], rng: () => number, difficulty: Difficulty): Text[] {
  const related = shuffled(near,rng).slice(0,closeCount[difficulty]);
  return [...related, ...shuffled(far,rng).slice(0,3-related.length)];
}

function capitalChoice(country: Country): Text {
  return country.iso === 'zaf' ? city('Pretoria') : country.capital;
}

function capitalQuestion(country: Country, rng: () => number, difficulty: Difficulty, eligible: Country[]) {
  const southAfrica = country.iso === 'zaf';
  const indonesia = country.iso === 'idn';
  const correct = capitalChoice(country);
  const prompt = southAfrica
    ? b('Which city is South Africa’s executive capital?','¿Cuál es la capital ejecutiva de Sudáfrica?')
    : indonesia
      ? b('Which city was Indonesia’s capital in 2023?','¿En qué ciudad estaba la capital de Indonesia en 2023?')
      : b('What is the capital of ' + country.name.en + '?','¿Cuál es la capital de ' + country.name.es + '?');
  const explanation = southAfrica
    ? b('Pretoria is the executive capital. Parliament sits in Cape Town, and Bloemfontein is the judicial capital.',
        'Pretoria es la capital ejecutiva. El Parlamento está en Ciudad del Cabo y Bloemfontein es la capital judicial.')
    : indonesia
      ? b('Jakarta was still the capital in 2023. The move to Nusantara was being prepared.',
          'Yakarta seguía siendo la capital en 2023. El traslado a Nusantara se estaba preparando.')
      : b(correct.en + ' is the capital of ' + country.name.en + '.',correct.es + ' es la capital de ' + country.name.es + '.');
  const source = southAfrica ? 'https://www.gov.za/about-sa/south-africa-glance-1' :
    'https://unstats.un.org/unsd/demographic-social/products/dyb/dyb_2025/';
  const distractors = alternatives(capitalAlternatives[country.iso] ?? [],
    eligible.filter((entry) => entry !== country).map(capitalChoice),rng,difficulty);
  return quiz(country.iso,prompt,[correct,...distractors],explanation,source);
}

export function geographyQuestions(id: GeographyQuiz, rng: () => number, difficulty: Difficulty, daily = false) {
  const eligible = daily ? countries : practiceCountries;
  if (id === 'capital-challenge') return eligible.map((country) => capitalQuestion(country,rng,difficulty,eligible));

  const flag = id === 'flag-master';
  const prompt = flag
    ? b('Which country uses this flag?','¿De qué país es esta bandera?')
    : b('Which country has this outline?','¿A qué país pertenece esta silueta?');
  const source = flag ? 'https://github.com/lipis/flag-icons' : 'https://www.naturalearthdata.com/about/terms-of-use/';
  return eligible.map((country) => {
    const groups = daily ? outlineGroups.slice(5) : outlineGroups;
    const related = new Set(flag ? flagLookalikes[country.iso] :
      groups.filter((group) => group.includes(country.iso)).flat());
    const others = eligible.filter((entry) => entry !== country);
    const near = others.filter((entry) => related.has(entry.iso)).map((entry) => entry.name);
    const far = others.filter((entry) => !related.has(entry.iso)).map((entry) => entry.name);
    const choices = [country.name,...alternatives(near,far,rng,difficulty)];
    const visual = flag ? '/flags/' + country.flag + '.svg' : '/shapes/' + country.iso + '.svg';
    return { ...quiz(country.iso,prompt,choices,country.name,source), visual };
  });
}
