import { bilingual as b } from '@/lib/i18n';
import type { GameGuide } from './types';

export const wordGuides = {
  'daily-word': {
    objective:b('Find the secret five-letter word in six guesses.','Adivina la palabra secreta de cinco letras en seis intentos.'),
    steps:[
      b('Enter a five-letter word from the game dictionary.','Introduce una palabra de cinco letras del diccionario del juego.'),
      b('A dot means the letter is in the right place; a circle means it belongs elsewhere. A plain tile means that copy of the letter does not match.','Un punto indica la posición correcta; un círculo indica otra posición. Una casilla sin marca indica que esa aparición de la letra no coincide.'),
      b('Use those clues to try again, then select See results when the round ends.','Usa las pistas para volver a intentarlo y pulsa Ver resultados cuando termine la partida.'),
    ],
    score:b('Solving it on the first try earns 600 points. Each extra try costs 100 points. An unsolved word scores zero.','Acertar a la primera da 600 puntos. Cada intento extra resta 100 puntos. Si no resuelves la palabra, obtienes cero.'),
    tip:b('Start with five different letters. In practice, Easy and Standard also show the category.','Empieza con cinco letras distintas. En práctica, Fácil y Normal también muestran la categoría.'),
    controls:b('Type on your keyboard or phone and press Enter or Check word.','Escribe con el teclado o el móvil y pulsa Intro o Comprobar palabra.'),
  },
  hangman: {
    objective:b('Reveal the hidden word before the lantern runs out of lights.','Descubre la palabra oculta antes de que se apaguen las luces de la linterna.'),
    steps:[
      b('Use the category and number of blanks as clues.','Fíjate en la categoría y en el número de huecos.'),
      b('Choose a letter. If it is in the word, all its positions are revealed. A wrong guess costs one light.','Elige una letra. Si está en la palabra, se muestran todas sus posiciones. Un fallo apaga una luz.'),
      b('Reveal every letter, then select See results.','Descubre todas las letras y pulsa Ver resultados.'),
    ],
    score:b('A solved word earns 100 points per light left, otherwise zero. Hard practice starts with four lights; other rounds start with six.','Resolver la palabra da 100 puntos por luz restante; si no, obtienes cero. En práctica Difícil empiezas con cuatro luces; en las demás partidas, con seis.'),
    tip:b('Try common vowels early and use the category to narrow the options.','Prueba primero vocales comunes y usa la categoría para descartar opciones.'),
    controls:b('Tap the letter buttons. In practice you can also type a letter while the game is focused.','Toca los botones de letras. En práctica también puedes teclear una letra mientras el juego tiene el foco.'),
  },
  'word-search': {
    objective:b('Find the listed words in the letter grid.','Encuentra las palabras de la lista en la cuadrícula.'),
    steps:[
      b('Select one end of a word, then select its other end.','Selecciona un extremo de una palabra y luego el otro.'),
      b('Words run in straight lines horizontally, vertically or diagonally, in either direction.','Las palabras van en línea recta, en horizontal, vertical o diagonal, en ambos sentidos.'),
      b('Found words stay marked. Find the rest or end the round to keep the points you earned.','Las palabras encontradas quedan marcadas. Busca las demás o termina la partida para conservar los puntos.'),
    ],
    score:b('Each distinct word earns 100 points. Practice has four or six words depending on difficulty; the competitive round has six.','Cada palabra distinta da 100 puntos. En práctica hay cuatro o seis según la dificultad; en competición hay seis.'),
    tip:b('Look for the least common letter in a word first. Selecting the first tile again clears the selection in practice.','Busca primero la letra menos frecuente de una palabra. En práctica, pulsa otra vez la primera casilla para quitar la selección.'),
    controls:b('Tap or click the endpoints. In practice, use arrows to move, Enter or Space to select, and Escape to clear.','Toca o haz clic en los extremos. En práctica usa las flechas para moverte, Intro o Espacio para seleccionar y Escape para borrar la selección.'),
  },
  'crossword-challenge': {
    objective:b('Solve one across clue and one down clue. Their shared letter has to fit both answers.','Resuelve una pista horizontal y otra vertical. La letra compartida debe encajar en las dos respuestas.'),
    steps:[
      b('Select Across or Down and read the matching clue. The number shows the answer length.','Selecciona Horizontal o Vertical y lee su pista. El número indica cuántas letras tiene la respuesta.'),
      b('Fill the highlighted letters. The crossing is a single shared square.','Completa las letras resaltadas. El cruce es una sola casilla compartida.'),
      b('Check letters when all squares are filled. If they do not fit, revise both answers.','Pulsa Comprobar letras cuando completes todas las casillas. Si no encajan, revisa las dos respuestas.'),
    ],
    score:b('A completed practice crossword earns 100 points. The competitive board ranks correctly solved grids by time.','Un crucigrama de práctica resuelto da 100 puntos. En competición gana quien resuelve la cuadrícula correctamente en menos tiempo.'),
    tip:b('Start with the clue you know best; its crossing letter makes the other clue easier.','Empieza por la pista que tengas más clara; la letra del cruce te ayudará con la otra.'),
    controls:b('In practice, tap a square and type a letter, or paste a word along the selected clue. In competition, use the answer field or select a square.','En práctica, toca una casilla y escribe una letra, o pega una palabra en la dirección elegida. En competición, usa el campo de respuesta o selecciona una casilla.'),
  },
  'seven-letters': {
    objective:b('Build as many different dictionary words as you can from the seven letters.','Forma tantas palabras distintas del diccionario como puedas con las siete letras.'),
    steps:[
      b('Use at least four letters, including the highlighted one. Letters can repeat.','Usa al menos cuatro letras, incluida la destacada. Puedes repetir letras.'),
      b('Submit each word to check it. Repeated words and words outside the game dictionary do not count.','Envía cada palabra para comprobarla. Las palabras repetidas o que no estén en el diccionario del juego no cuentan.'),
      b('Keep finding words to improve your score, then end the round to save it.','Sigue buscando palabras para mejorar la puntuación y termina la partida para guardarla.'),
    ],
    score:b('Each accepted word earns 10 points per letter plus 50 more if it uses all seven distinct letters.','Cada palabra aceptada da 10 puntos por letra y 50 puntos extra si incluye las siete letras distintas.'),
    tip:b('Start with shorter words. Then try to find one that uses all seven letters for the bonus.','Empieza con palabras cortas. Después busca una que use las siete letras para ganar el extra.'),
    controls:b('Type a word and press Enter. In practice you can also tap the letter buttons.','Escribe una palabra y pulsa Intro. En práctica también puedes tocar los botones de letras.'),
  },
} satisfies Record<string, GameGuide>;
