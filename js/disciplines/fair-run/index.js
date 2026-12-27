import { rgb } from '../../render/palette.js';
import FairRun from './FairRun.js';
import { COACH } from './coach.js';

/** The finale: the Fair Run ("Volksfestlauf"), one after the other, the leader last. */
export default {
    id: 'volksfestlauf',
    name: 'THE FAIR RUN',
    short: 'RUN',
    title: 'THE FAIR RUN',
    chase: true,       // the last one of the overall table starts first
    rules: [
        { text: 'HOLD [A] = RUN. LET GO = REST', color: '#CCCCCC' },
        { text: '[B] = JUMP OVER WHAT LIES THERE', color: '#00FF49' },
        { text: 'WHAT WALKS: WAIT FOR A GAP', color: rgb([7, 6, 1]) },
        { text: 'HEART IN THE RED = A STITCH', color: rgb([7, 4, 0]) }
    ],
    metric: { label: 'TIME', unit: 's', decimals: 1, better: 'lower' },
    record: 54,        // world record to beat, in the metric's unit, until a player does better
    mistakes: 'BUMPS',
    promille: -0.1,    // so far nobody gets anything on the way
    needs: ['stamina', 'balance'],
    grip: { kind: null }, // nothing to hold on to; but everybody does what they always do first
    party: 'cancan',
    judgeLines: {
        clara: {
            wild: ['THAT WAS A RUN!'], happy: ['GOOD LEGS!'], fair: ['KNEES HIGHER!'], poor: ['GRASS ON YOUR NOSE.'], awful: ['THE GOOSE WAS FASTER.']
        },
        dieter: {
            wild: ['I SAW ONLY DUST.'], happy: ['LIKE ME AT CLOSING!'], fair: ['DID YOU SAVE A BEER?'], poor: ['THE COW SAYS HELLO.'], awful: ['THE SUN IS UP, YOU KNOW']
        },
        svetlana: {
            wild: ['RUN TO ME, DARLING!'], happy: ['SUCH CALVES...'], fair: ['YOU ARE GLOWING.'], poor: ['TAKE A TAXI.'], awful: ['SWEET. ARE YOU ALIVE?']
        }
    },
    coach: COACH,
    createRun: (context) => new FairRun(context)
};
