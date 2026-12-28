import { rgb } from '../../render/palette.js';
import { COACH } from './coach.js';
import TableFourRun from './TableFourRun.js';

/** Discipline 3: Table Four ("Zuprosten"), up to four players and five guests who all say it differently. */
export default {
    id: 'zuprosten',
    name: 'TABLE FOUR',
    short: 'TOAST',
    title: 'TABLE FOUR (5 TOASTS)',
    table: 4,          // so many sit down together, and drink in turn
    rules: [
        { text: 'GOLD WORD? ANSWER [A] OR [B]', color: rgb([7, 6, 1]) },
        { text: 'NO GOLD? HANDS OFF!', color: rgb([7, 4, 0]) },
        { text: 'THEN HOLD [A] = DRINK', color: '#00FF49' },
        { text: 'THE CLOCK RUNS FROM THE CALL', color: '#CCCCCC' }
    ],
    metric: { label: 'TIME', unit: 's', decimals: 1, better: 'lower' },
    record: 11.0,      // world record to beat, in the metric's unit, until a player does better
    mistakes: 'MIX-UPS',
    promille: 0.3,     // five small ones
    needs: ['stamina', 'technique'],
    party: 'title_waltz',
    tricks: {},
    trickTexts: {},
    judgeLines: {
        clara: {
            wild: ['FIVE OUT OF FIVE!'], happy: ['QUICK EARS!'], fair: ['LISTEN. THEN DRINK.'], poor: ['WAS THAT DUTCH?'], awful: ['THEY WERE POLITE.']
        },
        dieter: {
            wild: ['BOOK THEM A BUS!'], happy: ['MY KIND OF TABLE'], fair: ['I ONLY KNOW PROST'], poor: ['WHO IS ALL THAT?'], awful: ['EVEN I KNEW THAT']
        },
        svetlana: {
            wild: ['SO WORLDLY, DARLING'], happy: ['SO WELL TRAVELLED'], fair: ['A LITTLE ACCENT...'], poor: ['WRONG COUNTRY.'], awful: ['STAY AT HOME.']
        }
    },
    coach: COACH,
    createRun: (context) => new TableFourRun(context)
};
