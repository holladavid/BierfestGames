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
        { text: 'GOLD WORD? ANSWER [A] OR [B]', color: '#FFFFFF' },
        { text: 'NO GOLD? HANDS OFF!', color: rgb([7, 4, 0]) },
        { text: 'THEN HOLD [A] = DRINK', color: '#00FF49' },
        { text: 'GOLD BARREL? DO AS IT SAYS!', color: rgb([7, 6, 1]) }
    ],
    metric: { label: 'TIME', unit: 's', decimals: 1, better: 'lower' },
    recordId: 'zuprosten_2', // since there are customs to be observed
    record: 12.2,      // world record to beat, in the metric's unit, until a player does better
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
