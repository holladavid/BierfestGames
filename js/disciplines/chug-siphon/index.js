import { rgb } from '../../render/palette.js';
import ChugSiphonRun from './ChugSiphonRun.js';
import { TRICKS } from './tricks.js';

/** Discipline 1: Chug Siphon ("Trichter-Exen"). */
export default {
    id: 'trichter_exen',
    name: 'CHUG SIPHON',
    short: 'CHUG',
    title: 'CHUG SIPHON (1.5 L)',
    rules: [
        { text: '1. ALTERNATE [A] AND [B]', color: '#CCCCCC' },
        { text: '2. RED HOLD = SWALLOWING (NO TAP!)', color: rgb([7, 4, 0]) },
        { text: '3. GREEN = PERFECT BOOST!', color: '#00FF49' },
        { text: '4. WATCH FOR AIR BUBBLES AT 70%+!', color: rgb([7, 6, 1]) }
    ],
    metric: { label: 'TIME', unit: 's', decimals: 2, better: 'lower' },
    record: 4.5,   // world record to beat, in the metric's unit, until a player does better
    mistakes: 'CHOKES',
    promille: 0.4,
    needs: ['stamina', 'technique'],
    tricks: TRICKS,
    grip: { kind: 'hose', after: 0.4 }, // the close-up of the hand, once they have walked up to it
    createRun: (context) => new ChugSiphonRun(context)
};
