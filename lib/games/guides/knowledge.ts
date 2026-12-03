import { bilingual as b, type Text } from '@/lib/i18n';
import type { GameGuide } from './types';

const quizPoints = b('Each correct answer earns 100 points.', 'Cada acierto suma 100 puntos.');
const buttons = b('Click or tap a choice. On a keyboard, use Tab and Enter or Space.', 'Pulsa una opción. Con el teclado, usa Tab y Enter o Espacio.');
const review = b('Read the explanation, then select Next round.', 'Lee la explicación y pulsa Siguiente ronda.');
const region = b('In practice, choose a continent to narrow the pool.', 'En práctica, elige un continente para reducir el conjunto de preguntas.');

function quiz(objective: Text, action: Text, tip: Text): GameGuide {
  return { objective, steps: [action, review], score: quizPoints, tip, controls: buttons };
}

function compare(objective: Text, tip: Text): GameGuide {
  return {
    objective,
    steps: [
      b('Read the statistic and the value on the left.', 'Lee la estadística y el valor de la izquierda.'),
      b('Choose Higher or Lower for the hidden value on the right, then check both values.', 'Elige Mayor o Menor para el valor oculto de la derecha y comprueba los dos valores.'),
    ],
    score: quizPoints, tip, controls: buttons,
  };
}

export const knowledgeGuides: Record<string, GameGuide> = {
  'flag-master': quiz(
    b('Identify the country shown by its flag.', 'Identifica el país al que pertenece la bandera.'),
    b('Look at the flag and select the matching country.', 'Mira la bandera y selecciona el país correspondiente.'),
    region,
  ),
  'country-shape': quiz(
    b('Recognize a country from its outline.', 'Reconoce un país por su silueta.'),
    b('Look at the shape and select the matching country.', 'Observa la silueta y selecciona el país correspondiente.'),
    b('Look for distinctive coastlines and borders; use the continent filter to practice a region.', 'Fíjate en las costas y fronteras distintivas; usa el filtro de continente para practicar una región.'),
  ),
  'capital-challenge': quiz(
    b('Match countries with their capitals.', 'Relaciona cada país con su capital.'),
    b('Read the question and choose the matching answer.', 'Lee la pregunta y elige la respuesta correspondiente.'),
    region,
  ),
  'map-finder': {
    objective: b('Locate the named country on the world map.', 'Localiza el país indicado en el mapa mundial.'),
    steps: [
      b('Read the country name above the map and find its position.', 'Lee el nombre del país encima del mapa y localiza su posición.'),
      b('Choose the highlighted country, its letter on the map, or the matching letter below.', 'Elige el país resaltado, su letra en el mapa o la letra correspondiente debajo.'),
    ],
    score: quizPoints, tip: region,
    controls: b('Tap a marker on the map, or use Tab and Enter or Space on the letter buttons below.', 'Pulsa un marcador del mapa o usa Tab y Enter o Espacio en los botones de letras de abajo.'),
  },
  'population-battle': compare(
    b('Decide which country had more people in 2023.', 'Decide qué país tenía más habitantes en 2023.'),
    b('Higher and Lower always refer to the country on the right.', 'Mayor y Menor siempre se refieren al país de la derecha.'),
  ),
  'true-or-false': quiz(
    b('Decide whether each statement is true or false.', 'Decide si cada afirmación es verdadera o falsa.'),
    b('Read the entire statement and choose True or False.', 'Lee toda la afirmación y elige Verdadero o Falso.'),
    b('Pay attention to words like “all” and “always.”', 'Fíjate en palabras como «todos» y «siempre».'),
  ),
  'knowledge-battle': quiz(
    b('Answer questions across different areas of knowledge.', 'Responde preguntas de distintas áreas de conocimiento.'),
    b('Read the question and pick one answer.', 'Lee la pregunta y elige una respuesta.'),
    b('In easy or standard practice, use the lifeline once to remove one wrong option.', 'En práctica fácil o normal, usa el comodín una vez para eliminar una opción incorrecta.'),
  ),
  'higher-or-lower': compare(
    b('Compare two items using the statistic shown.', 'Compara dos elementos según la estadística indicada.'),
    b('Check the unit each round: a year, an atomic number or a number of moons.', 'Comprueba la unidad de cada ronda: un año, un número atómico o una cantidad de lunas.'),
  ),
  timeline: {
    objective: b('Put the events in order from earliest to latest.', 'Ordena los sucesos del más antiguo al más reciente.'),
    steps: [
      b('Select events one by one in the order you want.', 'Selecciona los sucesos uno a uno en el orden que prefieras.'),
      b('To change the order, select an event in your list to remove it. Select Check order when all events are placed.', 'Para cambiar el orden, pulsa un suceso de tu lista para quitarlo. Cuando estén todos colocados, pulsa Comprobar orden.'),
    ],
    score: b('Earn 100 points for each event in its exact position.', 'Gana 100 puntos por cada suceso en su posición exacta.'),
    tip: b('In practice, choose space exploration or World Cup history to focus your round.', 'En práctica, elige exploración espacial o historia de los Mundiales para centrar la ronda.'),
    controls: buttons,
  },
  'movie-detective': {
    objective: b('Identify a film from its plot clue.', 'Identifica una película por la pista sobre su argumento.'),
    steps: [
      b('Read the clue, type the title and submit your guess. You have three attempts.', 'Lee la pista, escribe el título y comprueba tu respuesta. Tienes tres intentos.'),
      b('Ask for the release year as a hint, or reveal the title to skip.', 'Pide el año de estreno como pista o muestra el título para pasar.'),
    ],
    score: b('A correct guess earns up to 100 points. A hint costs 20 points and each previous miss costs 15. Skips earn zero.', 'Un acierto suma hasta 100 puntos. Una pista resta 20 puntos y cada fallo anterior resta 15. Saltar no suma puntos.'),
    tip: b('You can use the English or Spanish film title.', 'Puedes usar el título de la película en inglés o español.'),
    controls: b('Type a title and press Enter or select Submit.', 'Escribe un título y pulsa Enter o Comprobar.'),
  },
  'number-sequence': quiz(
    b('Work out the next number in the sequence.', 'Averigua el siguiente número de la secuencia.'),
    b('Look for the rule connecting the terms and select the next one.', 'Busca la regla que conecta los términos y elige el siguiente.'),
    b('Check the differences, repeated multiplication or alternating steps.', 'Comprueba las diferencias, las multiplicaciones repetidas o los pasos alternos.'),
  ),
  'orbit-logic': quiz(
    b('Answer astronomy and space exploration questions.', 'Responde preguntas de astronomía y exploración espacial.'),
    b('Pick the answer about the planet, moon or mission in the question.', 'Elige la respuesta sobre el planeta, la luna o la misión de la pregunta.'),
    b('Use the practice topic filter to focus on one kind of question.', 'Usa el filtro temático de práctica para centrarte en un tipo de pregunta.'),
  ),
  'element-lab': quiz(
    b('Match chemical elements with their names, symbols or atomic numbers.', 'Relaciona los elementos químicos con sus nombres, símbolos o números atómicos.'),
    b('Check what the question asks for before selecting an option.', 'Comprueba qué pide la pregunta antes de elegir una opción.'),
    b('An atomic number counts protons, not atomic mass.', 'El número atómico cuenta protones; no indica la masa atómica.'),
  ),
  'deep-earth': quiz(
    b('Answer questions about Earth and its oceans.', 'Responde preguntas sobre la Tierra y sus océanos.'),
    b('Read each question and select the best answer.', 'Lee cada pregunta y elige la mejor respuesta.'),
    b('In practice, choose geology or oceans to focus the round.', 'En práctica, elige geología u océanos para centrar la ronda.'),
  ),
};
