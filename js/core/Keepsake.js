import { LOOKS } from '../shared/athlete/looks.js';

/** Where the browser keeps the photograph of the last feast. */
export const STORAGE_KEY = 'bierfest-games.photograph';
const MOST = 8;

/**
 * The photograph of the last feast, for the wall of the office: who was on it, best first. Only their looks are written down, for
 * names are nobody's business once the evening is over.
 */
export default class Keepsake {
    /** @param {Pick<Storage, 'getItem'|'setItem'>|null} storage */
    constructor(storage = null) {
        this.storage = storage;
        this.looks = this.read();
    }

    keep(looks) {
        this.looks = looks.slice(0, MOST);
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.looks));
        } catch (_) { /* full: then it hangs there until the page is closed */ }
    }

    /** Anything that is not on the list of figures has never been here. */
    read() {
        try {
            const looks = JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? '[]');
            return Array.isArray(looks) ? looks.filter((id) => LOOKS.some((look) => look.id === id)).slice(0, MOST) : [];
        } catch (_) {
            return [];
        }
    }
}
