import { rgb } from '../../render/palette.js';
import FairRun, { memory } from './FairRun.js';
import { COACH } from './coach.js';
import { TRICKS, TRICK_TEXTS } from './tricks.js';

/** The finale: the Fair Run ("Volksfestlauf"), one after the other, the leader last. */
export default {
    id: 'volksfestlauf',
    name: 'THE FAIR RUN',
    short: 'RUN',
    title: 'THE FAIR RUN',
    chase: true,       // the last one of the overall table starts first
    memory,            // the course of this evening, and whose shadow runs along
    rules: [
        { text: 'HOLD [A] = RUN. LET GO = REST', color: '#CCCCCC' },
        { text: '[B] = JUMP. WHAT WALKS: LET IT', color: '#00FF49' },
        { text: 'HEART IN THE RED = A STITCH', color: rgb([7, 4, 0]) },
        { text: 'WHEAT WANTS OUT: [B] AT A WC SIGN', color: rgb([7, 6, 1]) }
    ],
    brief: [            // for whoever has played it before
        { text: '[A] = RUN. [B] = JUMP', color: '#00FF49' },
        { text: 'HEART IN THE RED = A STITCH', color: rgb([7, 4, 0]) }
    ],
    takes: 110,         // s for each player, from the card to the result: for the slate of the innkeeper
    metric: { label: 'TIME', unit: 's', decimals: 1, better: 'lower' },
    counts: 2,         // it is the finale
    recordId: 'volksfestlauf_4', // since the chairoplane sways to a slower waltz; hearts to be won since 3
    record: 84,        // world record to beat, in the metric's unit, until a player does better
    mistakes: 'STAINS', // what the jury sees of the bumps
    promille: 0.5,     // one wheat beer, in one go and in the middle of a run
    needs: ['strength', 'stamina', 'balance', 'technique'],
    grip: { kind: null }, // nothing to hold on to; but everybody does what they always do first
    party: 'cancan',
    tricks: TRICKS,
    trickTexts: TRICK_TEXTS,
    judgeLines: {
        clara: {
            wild: ['THAT WAS A RUN!', 'THE BELL STILL RINGS!'], happy: ['GOOD LEGS!'], fair: ['KNEES HIGHER!'], poor: ['GRASS ON YOUR NOSE.', 'THERE WAS A QUEUE!', 'WASH YOUR HANDS.'], awful: ['THE GOOSE WAS FASTER.']
        },
        dieter: {
            wild: ['I SAW ONLY DUST.'], happy: ['LIKE ME AT CLOSING!', 'HALF A METRE. GOOD.'], fair: ['DID YOU SAVE A BEER?', 'WHO SPILLS WHEAT?!', 'WHO WAS IN THERE?'], poor: ['THE COW SAYS HELLO.'], awful: ['THE SUN IS UP, YOU KNOW']
        },
        svetlana: {
            wild: ['RUN TO ME, DARLING!'], happy: ['SUCH CALVES...', 'MY GERANIUMS NEXT TIME?'], fair: ['YOU ARE GLOWING.'], poor: ['TAKE A TAXI.', 'MUSTARD ON YOUR CHIN.', 'THE UMBRELLA WAS MINE.'], awful: ['SWEET. ARE YOU ALIVE?', 'SLEEP IN THE GRASS.']
        }
    },
    coach: COACH,
    createRun: (context) => new FairRun(context)
};
