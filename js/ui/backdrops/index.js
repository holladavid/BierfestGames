/**
 * What stands behind the highlighted figure in the picker: the place its story talks about. Each is
 * a picture in up to sixteen colours with four phases; they are painted when they are first shown.
 */
import { occasion } from '../../render/occasion.js';
import { PHASES } from './Scene.js';
import { MEN_AT_HOME } from './men.js';
import { WOMEN_AT_HOME } from './women.js';

export const BACKDROPS = { ...MEN_AT_HOME, ...WOMEN_AT_HOME };

const painted = new Map();

/** The backdrop of a figure as a canvas, or null if nobody has painted one. */
export function backdropOf(id, step) {
    if (!BACKDROPS[id]) return null;
    const phase = ((step % PHASES) + PHASES) % PHASES;
    const key = `${id}${phase}${occasion.kids}`;
    if (!painted.has(key)) painted.set(key, BACKDROPS[id](phase).toCanvas());
    return painted.get(key);
}
