import chugSiphon from './chug-siphon/index.js';
import massLift from './mass-lift/index.js';

/**
 * The events of a tournament, in playing order.
 * A new discipline is added here and nowhere else; see doc/ADDING_A_DISCIPLINE.md.
 */
export const DISCIPLINES = [chugSiphon, massLift];

export const findDiscipline = (id) => DISCIPLINES.find((discipline) => discipline.id === id) || null;
