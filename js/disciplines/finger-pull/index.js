import { rgb } from '../../render/palette.js';
import FingerPullRun from './FingerPullRun.js';
import { COACH } from './coach.js';
import { SMITH } from './smith.js';
import { TRICKS, TRICK_TEXTS } from './tricks.js';

/** Discipline 4: Finger Pull ("Fingerhakeln"), the first one for two at a time. */
export default {
    id: 'fingerhakeln',
    name: 'FINGER PULL',
    short: 'PULL',
    title: 'FINGER PULL',
    duel: true,        // two players a turn, left and right; both hold their own button
    opponent: SMITH,   // for whoever is left over
    rules: [
        { text: 'HOLD = PULL. COSTS BREATH', color: '#00FF49' },
        { text: 'LET GO = BREATHE', color: '#CCCCCC' },
        { text: 'THEY LET GO? BARREL GOLD?', color: rgb([7, 6, 1]) },
        { text: 'PRESS AFRESH = JERK!', color: rgb([7, 4, 0]) }
    ],
    brief: [            // for whoever has played it before
        { text: 'HOLD = PULL', color: '#00FF49' },
        { text: 'GOLD = JERK!', color: rgb([7, 6, 1]) }
    ],
    takes: 35,         // s for each player, from the card to the result: for the slate of the innkeeper
    metric: { label: 'JERK', unit: 'kg', decimals: 1, better: 'higher' },
    record: 110,       // world record to beat, in the metric's unit, until a player does better
    mistakes: 'FAULTS',
    promille: -0.1,    // both hands are busy, and it is hard work
    needs: ['strength', 'stamina', 'technique'],
    party: 'holzhackerbuam',
    tricks: TRICKS,
    trickTexts: TRICK_TEXTS,
    judgeLines: {
        clara: {
            wild: ['WHAT A FINGER!'], happy: ['GOOD TIMING!'], fair: ['BREATHE EARLIER!'], poor: ['NO TECHNIQUE.'], awful: ['DID YOU EVEN PULL?']
        },
        dieter: {
            wild: ['LIKE MY GRANDFATHER!'], happy: ['A PROPER TUG!'], fair: ['MY COW PULLS HARDER'], poor: ['LIMP AS A LEEK.'], awful: ['PINKY PROMISE?']
        },
        svetlana: {
            wild: ['THAT FINGER. MINE.'], happy: ['SUCH A GRIP...'], fair: ['MY NAILS! CAREFUL!'], poor: ['I YAWNED TWICE.'], awful: ['EMBARRASSING.']
        }
    },
    coach: COACH,
    createRun: (context) => new FingerPullRun(context)
};
