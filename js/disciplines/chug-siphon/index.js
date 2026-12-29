import { rgb } from '../../render/palette.js';
import ChugSiphonRun from './ChugSiphonRun.js';
import { COACH } from './coach.js';
import { TRICKS } from './tricks.js';

/** Discipline 1: Chug Siphon ("Trichter-Exen"). */
export default {
    id: 'trichter_exen',
    name: 'CHUG SIPHON',
    short: 'CHUG',
    title: 'CHUG SIPHON (1.5 L)',
    rules: [
        { text: '1. TAP [A] AND [B] IN TURN', color: '#CCCCCC' },
        { text: '2. RED = SWALLOWING. WAIT!', color: rgb([7, 4, 0]) },
        { text: '3. GREEN = TAP! LONG NOTE, BIG GULP', color: '#00FF49' },
        { text: '4. WHEN KARL JUMPS: TAP LIKE MAD!', color: rgb([7, 6, 1]) }
    ],
    brief: [            // for whoever has played it before
        { text: '[A] AND [B] IN TURN', color: '#00FF49' },
        { text: 'RED = WAIT!', color: rgb([7, 4, 0]) }
    ],
    takes: 35,         // s for each player, from the card to the result: for the slate of the innkeeper
    metric: { label: 'TIME', unit: 's', decimals: 2, better: 'lower' },
    record: 9,     // world record to beat, in the metric's unit, until a player does better
    recordId: 'trichter_exen_2', // since the gulps follow the song; before that 4 s were enough
    mistakes: 'CHOKES',
    promille: 0.4,
    needs: ['stamina', 'technique'],
    tricks: TRICKS,
    grip: { kind: 'hose', after: 0.4 }, // the close-up of the hand, once they have walked up to it
    coach: COACH,
    createRun: (context) => new ChugSiphonRun(context)
};
