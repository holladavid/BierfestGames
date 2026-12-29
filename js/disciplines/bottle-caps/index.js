import { rgb } from '../../render/palette.js';
import BottleCapsRun from './BottleCapsRun.js';
import { COACH } from './coach.js';
import { TRICKS, TRICK_TEXTS } from './tricks.js';

/** Discipline 5: Bottle Caps ("Kronkorkenschnippen"), up to four at one table, one cap each in turn. */
export default {
    id: 'kronkorken',
    name: 'BOTTLE CAPS',
    short: 'CAPS',
    title: 'BOTTLE CAPS (5 EACH)',
    table: 4,          // so many sit down together, and play in turn
    rules: [
        { text: 'HOLD [A]: THE DIRECTION STAYS', color: '#CCCCCC' },
        { text: 'LONGER = FARTHER. LET GO!', color: '#00FF49' },
        { text: '[B] = BLOW WHILE IT SLIDES', color: rgb([7, 6, 1]) },
        { text: 'CHALKED UP IS CHALKED UP', color: rgb([7, 4, 0]) }
    ],
    brief: [            // for whoever has played it before
        { text: 'LONGER = FARTHER', color: '#00FF49' },
        { text: '[B] = BLOW', color: rgb([7, 6, 1]) }
    ],
    takes: 40,         // s for each player, from the card to the result: for the slate of the innkeeper
    metric: { label: 'POINTS', unit: '', decimals: 0, better: 'higher' },
    record: 37,        // world record to beat, in the metric's unit, until a player does better
    mistakes: 'LOST',
    promille: 0,       // nothing to drink, nothing to sweat
    needs: ['technique'],
    party: 'augustin',
    tricks: TRICKS,
    trickTexts: TRICK_TEXTS,
    judgeLines: {
        clara: {
            wild: ['WHAT A WRIST!'], happy: ['CLEAN SHOT!'], fair: ['TRAIN THAT FINGER!'], poor: ['EYES OPEN?'], awful: ['AIM. THEN FLICK.']
        },
        dieter: {
            wild: ['GOLD ON THE TABLE!'], happy: ['LIKE IN THE OLD DAYS'], fair: ['I ONCE HIT A COW'], poor: ['WHO CLEANS THAT UP?'], awful: ['MY EYE!']
        },
        svetlana: {
            wild: ['FLICK ME A DIAMOND'], happy: ['SUCH FINGERS...'], fair: ['MY NAILS DO BETTER'], poor: ['TIN. HOW SWEET.'], awful: ['IN MY HAIR!!']
        }
    },
    coach: COACH,
    createRun: (context) => new BottleCapsRun(context)
};
