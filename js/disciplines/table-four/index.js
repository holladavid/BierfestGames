import { rgb } from '../../render/palette.js';
import { COACH } from './coach.js';
import TableFourRun from './TableFourRun.js';
import { TRICKS, TRICK_TEXTS } from './tricks.js';

/** Discipline 3: Table Four ("Zuprosten"), up to four players and five guests who all say it differently. */
export default {
    id: 'zuprosten',
    name: 'TABLE FOUR',
    short: 'TOAST',
    title: 'TABLE FOUR (5 TOASTS)',
    table: 4,          // so many sit down together, and drink in turn
    rules: [
        { text: 'GOLD WORD? ANSWER [A] OR [B]', color: '#FFFFFF' },
        { text: 'NO GOLD? HANDS OFF!', color: rgb([7, 4, 0]) },
        { text: 'THEN HOLD [A] = DRINK', color: '#00FF49' },
        { text: 'GOLD BARREL? DO AS IT SAYS!', color: rgb([7, 6, 1]) }
    ],
    brief: [            // for whoever has played it before
        { text: 'GOLD WORD? ANSWER!', color: rgb([7, 6, 1]) },
        { text: 'NO GOLD? HANDS OFF!', color: rgb([7, 4, 0]) }
    ],
    takes: 40,         // s for each player, from the card to the result: for the slate of the innkeeper
    metric: { label: 'TIME', unit: 's', decimals: 1, better: 'lower' },
    recordId: 'zuprosten_2', // since there are customs to be observed
    record: 12.2,      // world record to beat, in the metric's unit, until a player does better
    mistakes: 'MIX-UPS',
    promille: 0.3,     // five small ones
    needs: ['stamina', 'technique'],
    party: 'title_waltz',
    tricks: TRICKS,
    trickTexts: TRICK_TEXTS,
    judgeLines: {
        clara: {
            wild: ['FIVE OUT OF FIVE!', 'BOTH THUMBS! YES!'], happy: ['QUICK EARS!', 'WELL TIMED!'], fair: ['LISTEN. THEN DRINK.', 'GOLD MEANS NOW!'], poor: ['WAS THAT DUTCH?', 'THAT WAS A TUBA.'], awful: ['THEY WERE POLITE.', 'CHANGE THAT SHIRT!']
        },
        dieter: {
            wild: ['BOOK THEM A BUS!', 'IS THAT SEAT FREE?'], happy: ['MY KIND OF TABLE', 'WHAT IS IN THE BOX?'], fair: ['I ONLY KNOW PROST', 'I LIKE THE HORN.'], poor: ['WHO IS ALL THAT?', 'WASTE OF A KORN!'], awful: ['EVEN I KNEW THAT', 'THE FLY DID BETTER']
        },
        svetlana: {
            wild: ['SO WORLDLY, DARLING', 'TOAST TO ME. NOW.'], happy: ['SO WELL TRAVELLED', 'THOSE EYES...'], fair: ['A LITTLE ACCENT...', 'WINE ON WHITE. BOLD.'], poor: ['WRONG COUNTRY.', 'YOUR NOSE IS BLUE.'], awful: ['STAY AT HOME.', 'POOR MR TANAKA.']
        }
    },
    coach: COACH,
    createRun: (context) => new TableFourRun(context)
};
