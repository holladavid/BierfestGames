import bottleCaps from './bottle-caps/index.js';
import canStab from './can-stab/index.js';
import chugSiphon from './chug-siphon/index.js';
import fairRun from './fair-run/index.js';
import fingerPull from './finger-pull/index.js';
import massLift from './mass-lift/index.js';
import tableFour from './table-four/index.js';

/**
 * The events of a tournament, in playing order. The Fair Run is the finale: whatever is new comes before it.
 * A new discipline is added here and nowhere else; see doc/ADDING_A_DISCIPLINE.md.
 */
export const DISCIPLINES = [chugSiphon, massLift, tableFour, fingerPull, bottleCaps, canStab, fairRun];

export const findDiscipline = (id) => DISCIPLINES.find((discipline) => discipline.id === id) || null;

/**
 * The events a link asks for, or null if it leaves that to the innkeeper's slate (core/Programme.js):
 * `?event=3` plays only the third one, `?event=3,1` two of them in that order: for trying something out.
 */
export function eventsFor(search = '') {
    const wanted = (new URLSearchParams(search).get('event') ?? '').split(',').map((n) => DISCIPLINES[Number(n) - 1]);
    const known = [...new Set(wanted.filter(Boolean))];
    return known.length ? known : null;
}
