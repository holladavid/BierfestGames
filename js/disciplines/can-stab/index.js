import { rgb } from '../../render/palette.js';
import { BURGL } from './burgl.js';
import CanStabRun from './CanStabRun.js';
import { COACH } from './coach.js';
import { TRICKS, TRICK_TEXTS } from './tricks.js';

/** Discipline 6: Can Stab ("Dosenstechen"), behind the tent, because cans are forbidden inside. */
export default {
    id: 'dosenstechen',
    name: 'CAN STAB',
    short: 'CANS',
    title: 'CAN STAB',
    duel: true,        // two players a turn, left and right; both hold their own button
    opponent: BURGL,   // for whoever is left over
    loses: 'HAS THE HICCUPS.', // the result card about whoever has not won
    rules: [
        { text: 'TAP = STAB THE BUBBLE', color: '#CCCCCC' },
        { text: 'AT THE HORN: HOLD = DRINK', color: '#00FF49' },
        { text: 'BARREL GOLD: LET GO = GULP', color: rgb([7, 6, 1]) },
        { text: 'HOST LOOKS? HANDS OFF!', color: rgb([7, 4, 0]) }
    ],
    brief: [            // for whoever has played it before
        { text: 'GOLD = LET GO!', color: rgb([7, 6, 1]) },
        { text: 'HOST? HANDS OFF!', color: rgb([7, 4, 0]) }
    ],
    takes: 35,         // s for each player, from the card to the result: for the slate of the innkeeper
    recordId: 'dosenstechen_2', // since a gullet gets the hang of it: whoever is good is faster
    metric: { label: 'BEST CAN', unit: 's', decimals: 2, better: 'lower' },
    record: 7.0,       // world record to beat, in the metric's unit, until a player does better
    mistakes: 'MISHAPS',
    promille: 0.4,     // three small ones are a Mass and a half
    needs: ['stamina', 'technique'],
    party: 'landmann',
    tricks: TRICKS,
    trickTexts: TRICK_TEXTS,
    judgeLines: {
        clara: {
            wild: ['OFFICIALLY: NOTHING.'], happy: ['I SAW NO CAN.'], fair: ['WHAT IS THAT NOISE?'], poor: ['IT IS ON YOUR SHIRT.'], awful: ['EVEN HE SAW YOU.']
        },
        dieter: {
            wild: ['ANY LEFT?'], happy: ['NICE FOREHEAD!'], fair: ['TASTES OF TIN.'], poor: ['MY CAT SWALLOWS MORE'], awful: ['A WASTE OF TIN.']
        },
        svetlana: {
            wild: ['THOSE CHEEKS!'], happy: ['SO DISCREET...'], fair: ['TIN? DARLING.'], poor: ['USE A GLASS.'], awful: ['STRAW IN MY HAIR.']
        }
    },
    coach: COACH,
    createRun: (context) => new CanStabRun(context)
};
