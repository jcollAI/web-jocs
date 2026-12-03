import { bilingual as b } from '@/lib/i18n';
import type { GameGuide } from './types';

export const arcadeGuides = {
  snake: {
    objective: b('Collect sparks without hitting the walls or your own tail.','Recoge chispas sin chocar con los bordes ni con tu propia cola.'),
    steps: [
      b('The snake moves on its own. Turn before its head reaches a wall or a section of its body.','La serpiente avanza sola. Gira antes de que su cabeza llegue a un borde o a un tramo de su cuerpo.'),
      b('Steer the head onto a spark. The tail grows one cell and a new spark appears.','Lleva la cabeza hasta una chispa. La cola crece una casilla y aparece otra chispa.'),
      b('Keep collecting sparks until you crash or fill the board. A direct U-turn is not allowed.','Sigue recogiendo chispas hasta chocar o llenar el tablero. No puedes dar media vuelta de golpe.'),
    ],
    score: b('100 points per spark.','100 puntos por chispa.'),
    tip: b('Leave space to turn back toward the middle before you follow a wall.','Deja espacio para poder volver al centro cuando avances junto a un borde.'),
    controls: b('Use the arrow keys or WASD while the game has focus, or tap the arrows. In practice you can turn on swipes on the board.','Usa las flechas o WASD cuando el juego tenga el foco, o toca las flechas en pantalla. En práctica también puedes activar los deslizamientos sobre el tablero.'),
  },
  'falling-blocks': {
    objective: b('Fit pieces together to clear complete horizontal rows.','Encaja las piezas para despejar filas horizontales completas.'),
    steps: [
      b('Move or rotate the falling piece to line it up with a gap. In practice the faint outline shows where it would land.','Mueve o gira la pieza que cae para alinearla con un hueco. En práctica, la silueta tenue muestra dónde aterrizaría.'),
      b('Drop it when it is in place. A full row disappears and the stack above it falls.','Suéltala cuando esté colocada. Una fila completa desaparece y las piezas de encima bajan.'),
      b('Keep the top clear. The run ends when the next piece no longer fits.','Deja espacio arriba. La partida termina cuando la siguiente pieza no cabe.'),
    ],
    score: b('Each piece placed earns 10 points. Clearing 1, 2 or 3 rows together adds 100, 400 or 900 points.','Cada pieza colocada da 10 puntos. Despejar 1, 2 o 3 filas a la vez suma 100, 400 o 900 puntos.'),
    tip: b('Keep the surface fairly flat. Holes under pieces are difficult to fill.','Mantén la superficie bastante plana. Los huecos bajo las piezas son difíciles de rellenar.'),
    controls: b('Use ← / → to move, ↑ to rotate, ↓ to lower and Space to drop, or use the on-screen buttons.','Usa ← / → para mover, ↑ para girar, ↓ para bajar y Espacio para soltar, o usa los botones en pantalla.'),
  },
  'reaction-test': {
    objective: b('React as fast as you can after the signal, not before.','Reacciona lo más rápido posible después de la señal, no antes.'),
    steps: [
      b('Wait while the pad says Wait. The delay changes from one trial to the next.','Espera mientras el panel diga «Espera». La demora cambia de un intento a otro.'),
      b('Tap the pad or press Space as soon as it says GO! An early tap restarts the practice attempt.','Toca el panel o pulsa Espacio en cuanto diga «¡YA!». Si te adelantas en práctica, repites el intento.'),
      b('Continue until you have completed all the trials. Practice uses 2, 3 or 5 trials depending on difficulty.','Continúa hasta completar los intentos. En práctica hay 2, 3 o 5 según la dificultad.'),
    ],
    score: b('A lower median is better. Ranked play uses three server-timed trials; an early or missed response counts as 2,500 ms.','Cuanto menor sea la mediana, mejor. En el ránquing, el servidor mide tres intentos; adelantarse o no responder cuenta como 2500 ms.'),
    tip: b('Keep your finger or thumb ready and react to GO! rather than guessing when it will appear.','Ten preparado el dedo y reacciona al «¡YA!» en vez de adivinar cuándo aparecerá.'),
    controls: b('Tap the large reaction pad or press Space while the game has focus.','Toca el panel grande o pulsa Espacio cuando el juego tenga el foco.'),
  },
  'aim-challenge': {
    objective: b('Hit as many highlighted targets as you can before time runs out.','Acierta tantos blancos señalados como puedas antes de que termine el tiempo.'),
    steps: [
      b('Find the square marked with a crosshair and select it.','Busca la casilla con la mira y selecciónala.'),
      b('A hit moves the target to a different square. An empty square counts as a miss.','Un acierto mueve el blanco a otra casilla. Una casilla vacía cuenta como un fallo.'),
      b('Keep going until the clock runs out. Standard practice and ranked games last 14 seconds.','Sigue hasta que se acabe el tiempo. La práctica normal y el modo competitivo duran 14 segundos.'),
    ],
    score: b('A hit earns 100 points and a miss costs 25. The final score cannot go below zero.','Cada acierto suma 100 puntos y cada fallo resta 25. El resultado final nunca baja de cero.'),
    tip: b('Look for the crosshair before tapping. Rapid guesses on empty squares cost points.','Busca la mira antes de pulsar. Tocar casillas vacías deprisa te cuesta puntos.'),
    controls: b('Tap or click a square. In practice you can also move focus with the arrow keys and select with Enter or Space.','Toca una casilla o haz clic en ella. En práctica también puedes usar las flechas y seleccionar con Intro o Espacio.'),
  },
  'endless-jump': {
    objective: b('Land the moving orb on as many platforms as you can without missing.','Aterriza con la esfera en tantas plataformas como puedas sin fallar.'),
    steps: [
      b('Watch the orb move left and right and notice where the landing platform is heading.','Mira cómo la esfera se mueve de lado a lado y hacia dónde va la plataforma.'),
      b('Jump just before they line up. They keep moving while the orb is in the air.','Salta poco antes de que se alineen. Ambos siguen moviéndose mientras la esfera está en el aire.'),
      b('Land on the platform to reveal the next one. A missed landing ends the run.','Aterriza en la plataforma para que aparezca la siguiente. Si no aterrizas bien, se acaba la partida.'),
    ],
    score: b('120 points per successful landing.','120 puntos por cada aterrizaje correcto.'),
    tip: b('On Hard the orb moves faster and you have less room for error. Practice on Standard first.','En Difícil, la esfera va más rápido y hay menos margen de error. Empieza en Normal.'),
    controls: b('Tap or click Jump, or press Space while the game has focus.','Toca «Saltar», haz clic o pulsa Espacio cuando el juego tenga el foco.'),
  },
} as const satisfies Record<string, GameGuide>;
