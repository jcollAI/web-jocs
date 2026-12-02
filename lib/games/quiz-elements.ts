import { bilingual as b } from '../i18n';
import { quiz } from './quiz-model';

const source = 'https://iupac.org/what-we-do/periodic-table-of-elements/';

// A consecutive block of the table makes number-neighbor choices valid elements.
const elements = [
  ['H','Hydrogen','Hidrógeno'],
  ['He','Helium','Helio'],
  ['Li','Lithium','Litio'],
  ['Be','Beryllium','Berilio'],
  ['B','Boron','Boro'],
  ['C','Carbon','Carbono'],
  ['N','Nitrogen','Nitrógeno'],
  ['O','Oxygen','Oxígeno'],
  ['F','Fluorine','Flúor'],
  ['Ne','Neon','Neón'],
  ['Na','Sodium','Sodio'],
  ['Mg','Magnesium','Magnesio'],
  ['Al','Aluminium','Aluminio'],
  ['Si','Silicon','Silicio'],
  ['P','Phosphorus','Fósforo'],
  ['S','Sulfur','Azufre'],
  ['Cl','Chlorine','Cloro'],
  ['Ar','Argon','Argón'],
  ['K','Potassium','Potasio'],
  ['Ca','Calcium','Calcio'],
  ['Sc','Scandium','Escandio'],
  ['Ti','Titanium','Titanio'],
  ['V','Vanadium','Vanadio'],
  ['Cr','Chromium','Cromo'],
  ['Mn','Manganese','Manganeso'],
  ['Fe','Iron','Hierro'],
  ['Co','Cobalt','Cobalto'],
  ['Ni','Nickel','Níquel'],
  ['Cu','Copper','Cobre'],
  ['Zn','Zinc','Zinc'],
  ['Ga','Gallium','Galio'],
  ['Ge','Germanium','Germanio'],
  ['As','Arsenic','Arsénico'],
  ['Se','Selenium','Selenio'],
  ['Br','Bromine','Bromo'],
  ['Kr','Krypton','Kriptón'],
  ["Rb", "Rubidium", "Rubidio"],
  ["Sr", "Strontium", "Estroncio"],
  ["Y", "Yttrium", "Itrio"],
  ["Zr", "Zirconium", "Circonio"],
  ["Nb", "Niobium", "Niobio"],
  ["Mo", "Molybdenum", "Molibdeno"],
  ["Tc", "Technetium", "Tecnecio"],
  ["Ru", "Ruthenium", "Rutenio"],
  ["Rh", "Rhodium", "Rodio"],
  ["Pd", "Palladium", "Paladio"],
  ["Ag", "Silver", "Plata"],
  ["Cd", "Cadmium", "Cadmio"],
  ["In", "Indium", "Indio"],
  ["Sn", "Tin", "Estaño"],
  ["Sb", "Antimony", "Antimonio"],
  ["Te", "Tellurium", "Telurio"],
  ["I", "Iodine", "Yodo"],
  ["Xe", "Xenon", "Xenón"],
].map(([symbol,en,es],index) => ({ symbol, name:b(en,es), number:index+1 }));

const common = new Set(['H','He','C','N','O','F','Ne','Na','Mg','Al','Si','Cl','K','Ca','Fe','Cu','Zn','Ag','Sn','I','Xe']);
const symbolText = (symbol: string) => b(symbol,symbol);

export const elementBank = elements.flatMap((element) => {
  const { name, number, symbol } = element;
  const nearby = elements.filter((other) => other !== element)
    .sort((a,z) => Math.abs(a.number-number)-Math.abs(z.number-number));
  const matching = nearby.filter((other) => other.symbol[0] === symbol[0]);
  const distractors = [...matching,...nearby.filter((other) => !matching.includes(other))].slice(0,3);
  const explanation = b(name.en + ' is ' + symbol + ', atomic number ' + number + '.',
    name.es + ' se representa con ' + symbol + ' y tiene número atómico ' + number + '.');
  const questions = [
    quiz('element-symbol-'+symbol,b('Which symbol belongs to '+name.en+'?','¿Qué símbolo corresponde a '+name.es+'?'),
      [element,...distractors].map((entry) => symbolText(entry.symbol)),explanation,source,1),
    quiz('element-protons-'+symbol,b('Which of these elements has exactly '+number+' protons per atom?',
      '¿Qué elemento de estos tiene exactamente '+number+' protones por átomo?'),
      [element,...nearby.slice(0,3)].map((entry) => entry.name),explanation,source,2),
  ];
  if (common.has(symbol)) {
    questions.push(quiz('element-name-'+symbol,b('Which element is represented by '+symbol+'?','¿Qué elemento se representa con '+symbol+'?'),
      [element,...distractors].map((entry) => entry.name),explanation,source,0));
  }
  return questions;
});
