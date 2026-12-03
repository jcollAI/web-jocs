import { bilingual as b, type Text } from '@/lib/i18n';

type GameGuide={
  objective:Text;
  steps:readonly Text[];
  score:Text;
  tip:Text;
  controls:Text;
};
const boardControls=b(
  'Tap or click a square. With a keyboard, Tab to the board, use the arrows between open squares and press Enter to select one. Type a name and press Enter to check it.',
  'Toca o pulsa una casilla. Con teclado, usa Tab para entrar al tablero, muévete entre casillas libres con las flechas y pulsa Intro para elegir. Escribe un nombre y pulsa Intro para comprobarlo.',
);
const writtenControls=b(
  'Tap the answer field and type a name. Submit with the button or Enter. Hint and Reveal are available until the round ends.',
  'Toca el campo de respuesta y escribe un nombre. Envíalo con el botón o con Intro. Pista y Mostrar están disponibles hasta que termine la ronda.',
);

export const sportsGuides={
  'football-journey':{
    objective:b('Name the footballer from a sequence of clubs.','Identifica al futbolista por la secuencia de clubes.'),
    steps:[
      b('Read the club shields in the order shown.','Lee los escudos en el orden indicado.'),
      b('Enter the player’s name. You can retry after a mistake, ask for a hint or reveal the answer.','Escribe el nombre del futbolista. Puedes volver a intentarlo tras un fallo, pedir una pista o ver la respuesta.'),
      b('After three wrong guesses, the answer is revealed. Continue to the next round.','Tras tres fallos se muestra la respuesta. Pasa a la siguiente ronda.'),
    ],
    score:b('In practice, a correct answer starts at 100 points. Each hint costs 20 and each previous wrong guess costs 15, with a minimum of 20 for a correct answer. Revealed answers score zero.','En práctica, un acierto parte de 100 puntos. Cada pista resta 20 y cada fallo previo resta 15, con un mínimo de 20 por acierto. Si se revela la respuesta, no hay puntos.'),
    tip:b('Start with an unusual club change. The route shows selected clubs, so it may not list every spell.','Empieza por un cambio de club poco habitual. La ruta muestra una selección de clubes, no necesariamente todos.'),
    controls:writtenControls,
  },
  'starting-eleven':{
    objective:b('Rebuild the eleven starters of a real match.','Reconstruye el once titular de un partido real.'),
    steps:[
      b('Pick the match before you fill the first position.','Elige el partido antes de completar la primera posición.'),
      b('Select a position and enter a player who started there. Do not reuse names.','Elige una posición y escribe el nombre de un titular de esa posición. No repitas nombres.'),
      b('Reveal a position if you are stuck. Select See results when the lineup is filled, or End run to finish early.','Revela una posición si te atascas. Pulsa Ver resultados al completar el once o Terminar partida para acabar antes.'),
    ],
    score:b('Each starter you guess earns 100 points. Revealed positions fill the lineup but score zero.','Cada titular que aciertas suma 100 puntos. Las posiciones reveladas completan el once, pero no puntúan.'),
    tip:b('Start with the goalkeeper, then work through the positions you remember.','Empieza por el portero y después completa las posiciones que recuerdes.'),
    controls:b('Select a position, type a player’s name and submit with Check player or Enter.','Selecciona una posición, escribe el nombre y pulsa Comprobar jugador o Intro.'),
  },
  'football-grid':{
    objective:b('Fill the grid with different footballers, each matching both clubs for their square.','Completa la cuadrícula con futbolistas distintos que hayan jugado en los dos clubes de su casilla.'),
    steps:[
      b('Choose a square and read the row and column club names.','Elige una casilla y lee los clubes de su fila y columna.'),
      b('Enter a player from the game’s roster who played senior football for both clubs. A player can only be used once.','Escribe un jugador del banco del juego que haya jugado en ambos clubes a nivel sénior. No puedes repetir jugadores.'),
      b('Keep each remaining square solvable. You can reveal a square or end the run when you are ready.','Deja una solución posible para cada casilla libre. Puedes revelar una casilla o terminar la partida cuando quieras.'),
    ],
    score:b('Each square you solve earns 100 points. Reveals earn zero. Unmatched guesses use up your errors; practice allows three on Hard or five on other settings.','Cada casilla que resuelves suma 100 puntos. Las casillas reveladas no puntúan. Las respuestas sin coincidencia consumen fallos: quedan tres en Difícil o cinco en los demás niveles de práctica.'),
    tip:b('Fill the rare club combinations first so you do not use their only suitable player elsewhere.','Completa primero los cruces más difíciles para no gastar su único jugador posible en otra casilla.'),
    controls:boardControls,
  },
  'football-higher-lower':{
    objective:b('Decide whether the hidden football statistic is higher or lower.','Decide si la estadística de fútbol oculta es mayor o menor.'),
    steps:[
      b('In practice, choose a statistic or period before playing the first round, or keep the defaults.','En práctica puedes elegir la estadística o el periodo antes de la primera ronda, o dejar los valores por defecto.'),
      b('Read the competition and compare the second player or club with the first value shown.','Lee la competición y compara al segundo jugador o club con el primer valor visible.'),
      b('Choose Higher or Lower. Check the revealed number and move on.','Pulsa Mayor o Menor. Comprueba el número revelado y sigue.'),
    ],
    score:b('Each correct comparison earns 100 points. A wrong answer adds nothing.','Cada comparación correcta suma 100 puntos. Las respuestas incorrectas no suman.'),
    tip:b('Use the stated competition and season, not a player’s total career record unless the question says so.','Fíjate en la competición y la temporada indicadas. No uses el total de la carrera a menos que la pregunta lo pida.'),
    controls:b('Tap Higher or Lower, or use Tab and Enter. Then select Next round or See results.','Toca Mayor o Menor, o usa Tab e Intro. Después elige Siguiente ronda o Ver resultados.'),
  },
  'guess-the-player':{
    objective:b('Identify the footballer from two clues about their career.','Identifica al futbolista con dos pistas sobre su carrera.'),
    steps:[
      b('Read both opening clues before entering a name.','Lee las dos pistas iniciales antes de escribir un nombre.'),
      b('Try again after a mistake or ask for part of the player’s club history as a hint.','Vuelve a intentarlo si fallas o pide una parte de su trayectoria como pista.'),
      b('After three mistakes or a reveal, review the answer and continue.','Tras tres fallos o al revelar, revisa la respuesta y sigue.'),
    ],
    score:b('In practice, a correct answer starts at 100 points. A hint costs 20 and each previous wrong guess costs 15, with a minimum of 20 for a correct answer. Revealed answers score zero.','En práctica, un acierto parte de 100 puntos. La pista resta 20 y cada fallo previo resta 15, con un mínimo de 20 por acierto. Si se revela la respuesta, no hay puntos.'),
    tip:b('Combine both clues. A nationality or a position on its own can fit several players.','Combina las dos pistas. Una nacionalidad o una posición por sí sola puede encajar con varios jugadores.'),
    controls:writtenControls,
  },
  'world-cup-vault':{
    objective:b('Answer questions about men’s World Cup matches, winners and top scorers.','Responde preguntas sobre partidos, campeones y goleadores del Mundial masculino.'),
    steps:[
      b('Read the year, teams and match details in the question.','Lee el año, las selecciones y los detalles del partido indicados.'),
      b('Choose one answer. That choice is final for the round.','Elige una respuesta. Esa elección es definitiva para la ronda.'),
      b('Review the explanation and select Next round, or See results at the end.','Lee la explicación y pulsa Siguiente ronda, o Ver resultados al terminar.'),
    ],
    score:b('Each correct answer earns 100 points. A wrong answer adds nothing.','Cada acierto suma 100 puntos. Las respuestas incorrectas no suman.'),
    tip:b('Watch for questions about a specific match, not the overall tournament winner.','Distingue si preguntan por un partido concreto o por el campeón del torneo.'),
    controls:b('Tap an answer or focus it with Tab and press Enter. Use the Next round button to continue.','Toca una respuesta o selecciónala con Tab y pulsa Intro. Usa Siguiente ronda para continuar.'),
  },
  'touchline-rivals':{
    objective:b('Score more territory points than your opponent by claiming and connecting squares.','Consigue más puntos de territorio que tu rival al conquistar y conectar casillas.'),
    steps:[
      b('In practice, play the computer or pick two players on this device. Local two-player matches can use a clock.','En práctica, juega contra el ordenador o elige dos jugadores en este dispositivo. Las partidas locales a dos pueden usar reloj.'),
      b('Choose an open square and name a player in the roster who played for both clubs. Do not reuse players. Passing or an unmatched guess blocks the square.','Elige una casilla libre y nombra un jugador del banco que haya jugado en ambos clubes. No repitas futbolistas. Un pase o una respuesta sin coincidencia bloquea la casilla.'),
      b('The match ends when the board is full or a player runs out of time. Select See results to finish.','La partida acaba cuando se llena el tablero o un jugador se queda sin tiempo. Pulsa Ver resultados para terminar.'),
    ],
    score:b('Each claimed square is worth 2 territory points. Each shared edge between your squares adds 1. In practice the saved score is Player 1’s territory total × 100.','Cada casilla conquistada vale 2 puntos de territorio. Cada borde compartido entre tus casillas añade 1. En práctica se guarda el total de territorio del Jugador 1 × 100.'),
    tip:b('Claim neighboring squares to earn extra points. If you have to pass, consider blocking a square the rival needs.','Conquista casillas contiguas para ganar puntos extra. Si tienes que pasar, intenta bloquear una casilla que necesite el rival.'),
    controls:boardControls,
  },
  'player-radar':{
    objective:b('Find the secret footballer by comparing your guesses with their career.','Encuentra al futbolista secreto comparando tus intentos con su trayectoria.'),
    steps:[
      b('Type a name and tap a suggestion or submit the full name.','Escribe un nombre y toca una sugerencia o comprueba el nombre completo.'),
      b('Check the national team, position group and shared clubs. Use a position hint if needed.','Compara la selección, el grupo de posición y los clubes en común. Usa la pista de posición si la necesitas.'),
      b('You have 12 guesses on Easy, 9 on Standard or 6 on Hard in practice. You can give up to see the player.','En práctica tienes 12 intentos en Fácil, 9 en Normal o 6 en Difícil. Puedes rendirte para ver al futbolista.'),
    ],
    score:b('Similarity is a clue, not your final score. Solving with fewer guesses earns more points; using the hint costs 50, with a 100-point minimum if solved. Giving up or missing every guess scores zero.','La similitud es una pista, no tu puntuación final. Acertar con menos intentos suma más puntos. La pista resta 50, con un mínimo de 100 si aciertas. Si te rindes o agotas los intentos sin acertar, no puntúas.'),
    tip:b('Compare players with very different careers first to make each clue easier to interpret.','Compara primero futbolistas con trayectorias muy distintas para interpretar mejor cada pista.'),
    controls:b('Type at least two letters to see suggestions. Tap a suggested player, or press Enter with a complete name.','Escribe al menos dos letras para ver sugerencias. Toca un nombre sugerido o pulsa Intro tras escribir el nombre completo.'),
  },
} satisfies Record<string,GameGuide>;
