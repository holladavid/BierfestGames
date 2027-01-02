/**
 * The children's day. By order of Mrs. Huber there is not a drop of beer in the village: in every mug is red raspberry pop
 * ("Kracherl"), nobody goes behind the tent, and everybody minds their language. It is the same village with the same people;
 * the grown-ups find it harder than the children.
 *
 * It begins with the fourth sign on the slate (ui/ProgrammeScreen.js) and lasts until somebody wants something else there. What
 * is played are the events of disciplines/kids.js; core/App.js knows when to put it on and off.
 */
import { occasion } from '../../render/occasion.js';
import { forChildren } from './words.js';

export const isKidsDay = () => occasion.kids;

/** Who pays: on the children's day every one of the eight has a stall with something else on it (data/sponsors.json). */
export const nameOf = ({ name, for_children: other }) => (occasion.kids && other ? other.name : name).toUpperCase();
export const poursOf = ({ drink_type: drink, for_children: other }) => (occasion.kids && other ? other.pours : drink).toUpperCase();

export function setKidsDay(on) {
    occasion.kids = Boolean(on);
    occasion.say = on ? forChildren : null;
}
