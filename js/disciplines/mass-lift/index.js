import { rgb } from '../../render/palette.js';
import MassLiftRun from './MassLiftRun.js';
import { COACH } from './coach.js';
import { TRICKS, TRICK_TEXTS } from './tricks.js';

/** Discipline 2: Mass Lift ("Masskrug-Stemmen"). */
export default {
    id: 'masskrug_stemmen',
    name: 'MASS LIFT',
    short: 'LIFT',
    title: 'MASS LIFT (2.4 KG)',
    rules: [
        { text: '1. HOLD [A] = LIFT, LET GO = SINK', color: '#CCCCCC' },
        { text: '2. STAY AT THE CORD: IT SAVES POWER', color: '#00FF49' },
        { text: '3. [B] = BREATHE: POWER BACK...', color: rgb([7, 6, 1]) },
        { text: '   ...AND IT BLOWS PESTS AWAY!', color: rgb([7, 4, 0]) }
    ],
    brief: [            // for whoever has played it before
        { text: '[A] = LIFT. STAY AT THE CORD', color: '#00FF49' },
        { text: '[B] = BREATHE AND BLOW', color: rgb([7, 6, 1]) }
    ],
    takes: 40,         // s for each player, from the card to the result: for the slate of the innkeeper
    metric: { label: 'HOLD', unit: 's', decimals: 1, better: 'higher' },
    record: 32,    // world record to beat, in the metric's unit, until a player does better
    mistakes: 'SPILLS',
    promille: -0.1, // nothing to drink here, only to hold: some of it is sweated out
    needs: ['strength', 'stamina', 'balance'],
    party: 'bier_her',
    tricks: TRICKS,
    trickTexts: TRICK_TEXTS,
    judgeLines: {
        clara: {
            wild: ['ARM OF STEEL!'], happy: ['GOOD SHOULDER!'], fair: ['USE YOUR BACK!'], poor: ['SHAKY!'], awful: ['WET NOODLE.']
        },
        dieter: {
            wild: ['I WOULD MARRY IT'], happy: ['A MASS WELL HELD'], fair: ['AT LEAST FULL.'], poor: ['THE POOR BEER!'], awful: ['BEER ABUSE!!']
        },
        svetlana: {
            wild: ['HOLD ME NEXT.'], happy: ['WHAT AN ARM.'], fair: ['MY PURSE WEIGHS MORE'], poor: ['IT DRIPPED ON ME'], awful: ['MY SHOES! WET!']
        }
    },
    grip: { kind: 'handle', after: 0.8 }, // the close-up of the hand, once the Mass has come
    coach: COACH,
    createRun: (context) => new MassLiftRun(context)
};
