import bottleCaps from './bottle-caps/index.js';
import canStab from './can-stab/index.js';
import chugSiphon from './chug-siphon/index.js';
import fairRun from './fair-run/index.js';
import fingerPull from './finger-pull/index.js';
import { KIDS_EVENTS } from './kids.js';
import massLift from './mass-lift/index.js';
import tableFour from './table-four/index.js';

/**
 * The events of a tournament, in playing order. The Fair Run is the finale: whatever is new comes before it.
 * A new discipline is added here and nowhere else; see doc/ADDING_A_DISCIPLINE.md.
 */
export const DISCIPLINES = [chugSiphon, massLift, tableFour, fingerPull, bottleCaps, canStab, fairRun];

/** Everything that can be on a tab: the children's day as well (kids.js). */
export const ALL_EVENTS = [...DISCIPLINES, ...KIDS_EVENTS];

export const findDiscipline = (id) => DISCIPLINES.find((discipline) => discipline.id === id) || null;

/**
 * The events a link asks for, or null if it leaves that to the innkeeper's slate (core/Programme.js):
 * `?event=3` plays only the third one, `?event=3,1` two of them in that order, and `?event=kids` or `?event=k3` all or the
 * third one of the children's day: for trying something out.
 */
export function eventsFor(search = '') {
    const wanted = (new URLSearchParams(search).get('event') ?? '').toLowerCase().split(',');
    const children = wanted.flatMap((n) => (n === 'kids' ? KIDS_EVENTS : KIDS_EVENTS[Number(/^k(\d)$/.exec(n)?.[1]) - 1] ?? []));
    const known = [...new Set(children.length ? children : wanted.map((n) => DISCIPLINES[Number(n) - 1]).filter(Boolean))]; // either or
    return known.length ? known : null;
}
