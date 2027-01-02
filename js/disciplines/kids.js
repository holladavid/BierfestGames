/**
 * The events of the children's day (shared/kids/day.js): four of the seven, without a drop of beer, and nothing that anybody
 * has to drink. They are the same events under another name, with records of their own; the Fair Run has a way of its own, on
 * which one makes candy floss instead of emptying a glass.
 */
import { rgb } from '../render/palette.js';
import bottleCaps from './bottle-caps/index.js';
import fairRun from './fair-run/index.js';
import fingerPull from './finger-pull/index.js';
import massLift from './mass-lift/index.js';

/** `like`: the event it has been made of. Whoever drinks nothing has nothing to sweat out either. */
const forChildren = (event, changes) => ({
    ...event, kids: true, like: event.id, id: `${event.id}_kids`, recordId: `${event.recordId ?? event.id}_kids`, promille: 0,
    ...changes,
    createRun: (context) => event.createRun({ ...context, kids: true })
});

export const KIDS_EVENTS = [
    forChildren(massLift, { name: 'MUG LIFT', title: 'MUG LIFT (2.4 KG)', record: 20, party: 'augustin' }),
    forChildren(fingerPull, { record: 90 }),
    forChildren(bottleCaps, { record: 25 }),
    forChildren(fairRun, {
        record: 85, takes: 95,
        rules: [
            { text: 'HOLD [A] = RUN. LET GO = REST', color: '#CCCCCC' },
            { text: '[B] = JUMP. WHAT WALKS: LET IT', color: '#00FF49' },
            { text: 'SUGAR AT THE STICK? [A] = CATCH', color: rgb([7, 4, 6]) },
            { text: 'POP WANTS OUT: [B] AT A WC SIGN', color: rgb([7, 6, 1]) }
        ]
    })
];
