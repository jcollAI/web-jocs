import { bilingual as b } from '@/lib/i18n';
import type { GameGuide } from './types';

export const logicGuides = {
  sudoku: {
    objective: b('Fill the 9 × 9 grid without repeating a digit in any row, column or 3 × 3 box.','Completa la cuadrícula de 9 × 9 sin repetir ningún número en una fila, columna o bloque de 3 × 3.'),
    steps: [
      b('Select an empty cell. The starting numbers are fixed.','Selecciona una casilla vacía. Los números iniciales no se pueden cambiar.'),
      b('Enter a digit from 1 to 9, or clear the cell to try again.','Escribe un número del 1 al 9 o borra la casilla para volver a intentarlo.'),
      b('In practice, use Check entries to see mistakes. Complete every cell to solve the puzzle.','En práctica, usa «Comprobar casillas» para ver los errores. Completa todas las casillas para resolver el sudoku.'),
    ],
    score: b('Practice awards 20 points per starting blank when you solve the grid. Ranked play compares completion time.','En práctica, resolver la cuadrícula da 20 puntos por cada casilla inicialmente vacía. En competitivo cuenta el tiempo empleado.'),
    tip: b('Start with a row or box that has only a few blanks. Check what each crossing column already contains.','Empieza por una fila o un bloque con pocas casillas vacías. Comprueba qué números hay en las columnas que lo cruzan.'),
    controls: b('Tap a cell and use the number pad. In practice you can also use the arrow keys, 1–9 and Backspace or Delete.','Toca una casilla y usa el teclado numérico en pantalla. En práctica también puedes usar las flechas, 1–9 y Retroceso o Suprimir.'),
  },
  'number-merge': {
    objective: b('Drop tiles into five columns and merge equal numbers to earn points.','Suelta fichas en cinco columnas y combina números iguales para sumar puntos.'),
    steps: [
      b('Look at the next tile and choose a column. The tile falls to the bottom of the stack or rests on top of it.','Mira la ficha siguiente y elige una columna. La ficha cae al fondo o se coloca encima de las demás.'),
      b('If the number at the top matches, the two tiles double. A new match in that column triggers another merge.','Si coincide con el número de arriba, las fichas se fusionan y duplican su valor. Si el resultado coincide con la siguiente ficha, vuelven a fusionarse.'),
      b('You can still use a full column if the tile on top matches. The run ends when you run out of turns or no column can take the next tile.','Puedes usar una columna llena si el número de arriba coincide. La partida termina al agotar los turnos o cuando ninguna columna admite la siguiente ficha.'),
    ],
    score: b('Every merge adds the new tile’s value to the score. Chain merges add each new value.','Cada fusión suma el valor de la ficha resultante. En una cadena se suman todos los valores nuevos.'),
    tip: b('Keep a column open for stray tiles and build stacks that can merge in a chain.','Deja una columna libre para las fichas sueltas y prepara pilas donde puedan encadenarse varias fusiones.'),
    controls: b('Tap a numbered arrow to drop a tile. In practice, press 1–5 while the board controls have focus.','Toca una flecha numerada para soltar una ficha. En práctica, pulsa 1–5 con el foco en los controles del tablero.'),
  },
  'memory-match': {
    objective: b('Find all the matching pairs in as few moves as possible.','Encuentra todas las parejas con el menor número de movimientos posible.'),
    steps: [
      b('Turn over two tiles. Each pair you try counts as one move.','Da la vuelta a dos fichas. Cada pareja que pruebas cuenta como un movimiento.'),
      b('Matching symbols stay face up. If they differ, look at them and choose Turn tiles back to continue.','Los símbolos iguales quedan boca arriba. Si son distintos, míralos y pulsa «Volver a tapar» para continuar.'),
      b('Keep going until all pairs have been found.','Sigue hasta encontrar todas las parejas.'),
    ],
    score: b('Extra moves reduce the practice score. Ranked play compares the number of moves it takes to clear the board.','Los movimientos extra reducen la puntuación de práctica. En competitivo cuenta cuántos movimientos necesitas para completar el tablero.'),
    tip: b('Remember both the symbol and where you saw it, even when your guess did not match.','Recuerda tanto el símbolo como su posición, aunque las fichas no formen pareja.'),
    controls: b('Tap or click tiles. In practice, navigate with the arrow keys and turn tiles with Enter or Space.','Toca las fichas. En práctica, usa las flechas para moverte y Entrar o Espacio para girarlas.'),
  },
  'puzzle-master': {
    objective: b('Slide the pieces into order to restore the picture.','Desliza las fichas para ordenarlas y reconstruir la imagen.'),
    steps: [
      b('Find the empty space. Only a tile directly above, below, left or right can slide into it.','Localiza el hueco. Solo puedes mover una ficha situada directamente arriba, abajo, a la izquierda o a la derecha.'),
      b('Slide a highlighted tile into the gap and repeat. The tile numbers should increase from left to right, row by row.','Desliza una ficha marcada al hueco y repite. Los números deben ir de menor a mayor, de izquierda a derecha y por filas.'),
      b('Finish with the empty space in the lower-right corner.','Termina con el hueco en la esquina inferior derecha.'),
    ],
    score: b('Each slide counts as one move. Fewer moves give more practice points and a better ranked result.','Cada desplazamiento cuenta como un movimiento. Cuantos menos uses, más puntos de práctica y mejor resultado competitivo.'),
    tip: b('Build from the top left. Use the reference image in practice whenever you need to check the layout.','Empieza por la esquina superior izquierda. En práctica, consulta la imagen de referencia si necesitas comprobar la posición de las fichas.'),
    controls: b('Tap an adjacent tile. In practice you can focus the board and use the arrow keys to move the gap.','Toca una ficha contigua. En práctica, puedes enfocar el tablero y usar las flechas para mover el hueco.'),
  },
} satisfies Record<string, GameGuide>;
