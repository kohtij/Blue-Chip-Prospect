// HOW THE SPRING ENDED, drawn: a picture and lettering for each ending. In a
// picture __CREST__ is the club's crest and __LG__ the league's name.
import books from '../art/ends/books.svg?raw';
import clock from '../art/ends/clock.svg?raw';
import down from '../art/ends/down.svg?raw';
import stick from '../art/ends/stick.svg?raw';
import swept from '../art/ends/swept.svg?raw';
import tDown from '../art/ends/t-down.svg?raw';
import tMissed from '../art/ends/t-missed.svg?raw';
import tOne from '../art/ends/t-one.svg?raw';
import t3 from '../art/ends/t-out-3.svg?raw';
import t4 from '../art/ends/t-out-4.svg?raw';
import t5 from '../art/ends/t-out-5.svg?raw';
import t6 from '../art/ends/t-out-6.svg?raw';
import t7 from '../art/ends/t-out-7.svg?raw';
import tShort from '../art/ends/t-short.svg?raw';
import tSwept from '../art/ends/t-swept.svg?raw';
import tUp from '../art/ends/t-up.svg?raw';
import up from '../art/ends/up.svg?raw';

/** The title, lettered. */
export const ENDINGS = { swept: tSwept, one: tOne, short: tShort, missed: tMissed, 'out-3': t3, 'out-4': t4, 'out-5': t5, 'out-6': t6, 'out-7': t7, down: tDown, up: tUp };
/** What stands over it. One win short has the trophy itself. */
export const endingArt = { swept, one: clock, exit: clock, missed: books, 'out-3': stick, 'out-4': stick, 'out-5': stick, 'out-6': stick, 'out-7': stick, down, up };
