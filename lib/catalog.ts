import { bilingual as b, type Locale, pagePath } from './i18n';

export const categories = {
  sports: { title: b('Sports', 'Deportes'), slug: b('sports', 'deportes'), art: 'sports', color: '#75dfb0' },
  geography: { title: b('Geography', 'Geografía'), slug: b('geography', 'geografia'), art: 'globe', color: '#86adff' },
  words: { title: b('Words', 'Palabras'), slug: b('words', 'palabras'), art: 'words', color: '#c3a6ff' },
  trivia: { title: b('Trivia', 'Cultura general'), slug: b('trivia', 'cultura-general'), art: 'trivia', color: '#f5b881' },
  logic: { title: b('Logic', 'Lógica'), slug: b('logic', 'logica'), art: 'logic', color: '#ffd375' },
  arcade: { title: b('Arcade', 'Arcade'), slug: b('arcade', 'arcade'), art: 'arcade', color: '#fa91c9' },
} as const;
export type Category = keyof typeof categories;
export const categoryIds = Object.keys(categories) as Category[];
export type Engine = 'quiz' | 'written' | 'compare' | 'order' | 'map' | 'football-grid' | 'word-five' |
  'hangman' | 'word-search' | 'crossword' | 'seven' | 'sudoku' | 'merge' | 'memory' | 'puzzle' |
  'snake' | 'blocks' | 'reaction' | 'aim' | 'jump';

function game(
  id: string, esSlug: string, category: Category, engine: Engine, title: string, esTitle: string,
  description: string, esDescription: string, rules: string, esRules: string, art: string,
) {
  return { id, slug: b(id, esSlug), category, engine, title: b(title, esTitle),
    description: b(description, esDescription), rules: b(rules, esRules), art };
}

export const games = [
  game('football-journey','adivina-el-futbolista','sports','written','Club Routes','Rutas de Club','Name the footballer from their club history.','Adivina el futbolista a partir de su trayectoria de clubes.','Read the senior clubs in order, then type the player name. Reveal a hint for fewer points.','Lee los clubes de su carrera sénior en orden y escribe el nombre. Las pistas reducen los puntos.','sports'),
  game('starting-eleven','once-inicial','sports','quiz','Eleven Reveal','Once a la Vista','Identify a team from a historic starting eleven.','Identifica un equipo a partir de su once titular histórico.','Match the real lineup to the correct club or national team. The match year helps narrow the options.','Relaciona la alineación real con el club o la selección. El año del partido sirve de pista.','sports'),
  game('football-grid','cuadricula-de-futbol','sports','football-grid','Crossclub','Cruce de Clubes','Find a footballer for every pair of club clues.','Encuentra un futbolista para cada cruce de clubes.','Each answer must have played senior football for both clubs. Use each player only once.','Cada futbolista debe haber jugado con los dos clubes en categoría sénior. Úsalo una sola vez.','sports'),
  game('football-higher-lower','futbol-mayor-o-menor','sports','compare','Cup Count','Copa o Copa','Compare clubs by European Cup and Champions League titles.','Compara los títulos de Copa de Europa y Champions de distintos clubes.','Decide whether the next club has more or fewer titles through the end of the 2023–24 season.','Decide si el siguiente club tiene más o menos títulos hasta el final de la temporada 2023–24.','sports'),
  game('guess-the-player','quien-es-el-jugador','sports','written','Player Signal','Señal de Jugador','Identify a footballer from clues about their career.','Identifica un futbolista con pistas sobre su carrera.','Guess from a nationality and a position, then reveal career details if you need them.','Adivina con la nacionalidad y la posición, y pide detalles de su carrera si los necesitas.','sports'),
  game('flag-master','adivina-la-bandera','geography','quiz','Flag Sprint','Esprint de Banderas','How well do you know the flags of the world?','¿Cuántas banderas del mundo reconoces?','Choose the country that matches each flag. Compare color order and symbols before answering.','Elige el país de cada bandera. Compara el orden de los colores y los símbolos antes de responder.','globe'),
  game('country-shape','siluetas-de-paises','geography','quiz','Borderlines','Contornos','Recognize countries from their outlines.','Reconoce países por su silueta.','Look for coastlines, peninsulas and the overall shape, then choose the matching country.','Fíjate en la costa, las penínsulas y la forma general, y elige el país correspondiente.','globe'),
  game('capital-challenge','capitales-del-mundo','geography','quiz','Capital Circuit','Circuito de Capitales','Match countries with their capital cities.','Empareja cada país con su capital.','Choose the capital city from the four listed answers. Large cities are not always capitals.','Elige la capital entre cuatro respuestas. Las ciudades más grandes a veces son distractores.','globe'),
  game('map-finder','busca-en-el-mapa','geography','map','Atlas Finder','Busca en el Atlas','Find countries on an interactive world map.','Localiza países en un mapa mundial interactivo.','Select the requested country on the map or use the keyboard-accessible region controls.','Selecciona el país indicado en el mapa o usa los controles de regiones con el teclado.','globe'),
  game('population-battle','duelo-de-poblacion','geography','compare','People Count','Duelo de Población','Compare country populations using World Bank data.','Compara poblaciones nacionales con datos del Banco Mundial.','Decide whether the next country had a higher or lower population in 2023.','Decide si el siguiente país tenía una población mayor o menor en 2023.','globe'),
  game('daily-word','palabra-diaria','words','word-five','Lexicon Five','Léxico Cinco','Crack a five-letter word in six attempts.','Descifra una palabra de cinco letras en seis intentos.','Enter a five-letter guess to get feedback for positions and repeated letters. Use the category clue to narrow your guesses.','Escribe cinco letras y revisa las pistas de posición y letras repetidas. La categoría te ayudará a acotar las opciones.','words'),
  game('hangman','palabra-oculta','words','hangman','Letter Lantern','Linterna de Letras','Reveal a hidden word one letter at a time.','Descubre una palabra oculta letra a letra.','Use the category and pick letters. Every wrong guess dims one light in the lantern.','Usa la categoría y elige letras. Cada fallo apaga una de las luces de la linterna.','words'),
  game('word-search','sopa-de-letras','words','word-search','Word Trails','Rutas de Letras','Trace hidden words through a grid of letters.','Traza palabras escondidas en una cuadrícula.','Select a start and end tile; words may run across, down, or diagonally.','Selecciona la casilla inicial y la final. Las palabras pueden aparecer en horizontal, vertical o diagonal.','words'),
  game('crossword-challenge','crucigrama','words','crossword','Cross Notes','Notas Cruzadas','Solve a compact grid of crossing word clues.','Resuelve una pequeña cuadrícula de pistas cruzadas.','Fill the across and down answers; write shared letters only once.','Completa las palabras horizontales y verticales. Escribe una sola vez la letra del cruce.','words'),
  game('seven-letters','siete-letras','words','seven','Letter Forge','Forja de Letras','Find words using a set of seven letters.','Forma palabras con un conjunto de siete letras.','Find words with four or more letters using the central letter in every answer. Letters can repeat.','Encuentra palabras de cuatro letras o más usando la letra central en cada respuesta. Puedes repetir letras.','words'),
  game('true-or-false','verdadero-o-falso','trivia','quiz','Fact Pulse','Pulso de Hechos','Decide what’s real in quick rounds of trivia.','Descubre qué afirmaciones son ciertas en rondas rápidas.','Choose true or false for each statement. Read the explanation before moving to the next round.','Elige verdadero o falso. Lee la explicación antes de pasar al siguiente enunciado.','trivia'),
  game('knowledge-battle','batalla-de-conocimientos','trivia','quiz','Bright Rounds','Rondas Brillantes','Move through increasingly difficult trivia questions.','Responde preguntas de cultura general cada vez más difíciles.','Answer across subjects. Use your single lifeline to remove one wrong option.','Responde preguntas de varias materias. Tu comodín elimina una respuesta incorrecta.','trivia'),
  game('higher-or-lower','mayor-o-menor','trivia','compare','Bigger Picture','En Perspectiva','Compare quantities from science, nature and history.','Compara cifras de ciencia, naturaleza e historia.','Read the unit, then decide if the second fact has a higher or lower value.','Lee la unidad y decide si el segundo valor es mayor o menor.','logic'),
  game('timeline','linea-del-tiempo','trivia','order','Time Stack','Pila del Tiempo','Put historic milestones in chronological order.','Ordena hitos históricos cronológicamente.','Select events one at a time, from the earliest to the most recent.','Selecciona los acontecimientos del más antiguo al más reciente.','trivia'),
  game('movie-detective','detective-de-cine','trivia','written','Scene Sleuth','Rastreador de Cine','Name a film from original plot and release clues.','Adivina una película con pistas originales sobre la trama y el estreno.','Type the title. You can reveal more details about the characters or release year.','Escribe el título. Puedes ver más detalles sobre los personajes o el año de estreno.','trivia'),
  game('sudoku','sudoku','logic','sudoku','Grid Nine','Cuadrícula Nueve','Solve a Sudoku with a unique solution.','Resuelve un sudoku con solución única.','Fill every row, column and 3×3 box with the numbers 1–9 exactly once.','Coloca los números del 1 al 9 una sola vez en cada fila, columna y bloque de 3 × 3.','logic'),
  game('number-merge','fusion-de-numeros','logic','merge','Sumshift','Giro de Sumas','Drop number tiles and combine matching neighbors.','Suelta fichas y fusiona números iguales contiguos.','Choose a column. Tiles fall to the lowest free slot and equal tiles in the same column merge in a chain.','Elige una columna. La ficha cae a la casilla libre más baja y las iguales de esa columna se fusionan en cadena.','logic'),
  game('memory-match','juego-de-memoria','logic','memory','Twin Sparks','Chispas Gemelas','Turn tiles over and remember where each pair lives.','Gira las fichas y recuerda dónde está cada pareja.','Reveal two tiles. Matching symbols stay face up. Find every pair in as few moves as you can.','Levanta dos fichas. Los símbolos iguales quedan visibles. Encuentra todas las parejas en pocos movimientos.','logic'),
  game('number-sequence','secuencias-de-numeros','logic','quiz','Pattern Pulse','Pulso de Patrones','Predict which number comes next.','Predice qué número va a continuación.','Compare neighboring terms, then choose the option that follows the pattern.','Compara los términos contiguos y elige la opción que sigue el patrón.','logic'),
  game('puzzle-master','puzzle-deslizante','logic','puzzle','Tile Drift','Deriva de Fichas','Recompose an illustration by sliding its tiles.','Reconstruye una ilustración deslizando fichas.','Move a tile beside the gap to restore the original image. Compare with the reference.','Mueve una ficha junto al hueco para restaurar la imagen original. Consulta la referencia.','logic'),
  game('snake','serpiente','arcade','snake','Neon Coil','Espiral de Neón','Guide a glowing snake through a neon grid.','Guía una serpiente brillante por un tablero de neón.','Steer with arrow keys, WASD or the on-screen controls. Collect sparks and avoid the walls and your tail.','Usa las flechas, WASD o los botones. Atrapa chispas sin tocar los bordes ni la cola.','snake'),
  game('falling-blocks','bloques-que-caen','arcade','blocks','Sky Stack','Pila Aérea','Fit falling clusters into rows before they pile up.','Encaja grupos de bloques en filas antes de que se amontonen.','Slide and rotate pieces. Complete a row to clear it and free up room.','Desplaza y rota las piezas. Completa una fila para despejarla y hacer espacio.','arcade'),
  game('reaction-test','prueba-de-reaccion','arcade','reaction','Reflex Flash','Destello de Reflejos','Measure how quickly you respond to a signal.','Mide lo rápido que respondes a una señal.','Wait for the GO signal, then tap the panel or press Space. Early taps restart the attempt.','Espera a la señal YA y toca el panel o pulsa Espacio. Un toque prematuro reinicia el intento.','arcade'),
  game('aim-challenge','prueba-de-punteria','arcade','aim','Target Relay','Relevo de Puntería','Hit moving targets before time runs out.','Apunta a blancos cambiantes antes de que termine el tiempo.','Tap the highlighted target. The next target appears as soon as you hit it.','Toca el blanco señalado. El siguiente aparece en cuanto aciertas.','arcade'),
  game('endless-jump','saltos-infinitos','arcade','jump','Orb Hopper','Salto Orbital','Jump between moving platforms for as long as you can.','Salta de una plataforma a otra todo lo que puedas.','Time each jump so the moving orb lands on the next platform.','Calcula cada salto para que la esfera aterrice en la próxima plataforma.','arcade'),
] as const;

export type Game = typeof games[number];
export const featuredIds = ['snake', 'daily-word', 'flag-master', 'sudoku', 'football-journey', 'reaction-test'];
export const gameById = (id: string) => games.find((entry) => entry.id === id);
export const gameBySlug = (locale: Locale, slug: string) => games.find((entry) => entry.slug[locale] === slug);
export const gamePath = (locale: Locale, entry: Game) => pagePath(locale, 'games', entry.slug[locale]);
export const categoryPath = (locale: Locale, id: Category) => pagePath(locale, 'categories', categories[id].slug[locale]);

export const challenges = [
  { id: 'world', gameId: 'flag-master', title: b('World Daily', 'Mundo Diario'), icon: 'geography' },
  { id: 'football', gameId: 'football-journey', title: b('Football Daily', 'Fútbol Diario'), icon: 'sports' },
  { id: 'word', gameId: 'daily-word', title: b('Word Daily', 'Palabra Diaria'), icon: 'words' },
  { id: 'brain', gameId: 'sudoku', title: b('Brain Daily', 'Lógica Diaria'), icon: 'logic' },
  { id: 'speed', gameId: 'reaction-test', title: b('Speed Daily', 'Velocidad Diaria'), icon: 'arcade' },
] as const;
