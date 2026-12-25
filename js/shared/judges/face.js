// Bigger, brighter eyes for the two ladies. An eye is five pixels wide and sits with its
// lid at (x, y); gx moves the iris left or right, gy -1 makes her look up.

import { px, rect } from './pixels.js';

export function eye(buf, x, y, { state = 'open', gx = 0, gy = 0, iris = 'green', lash = 0 } = {}) {
    if (state === 'happy') {
        rect(buf, x + 1, y, 3, 1, 'ink');
        px(buf, x, y + 1, 'ink');
        px(buf, x + 4, y + 1, 'ink');
        return;
    }
    if (state === 'closed') {
        rect(buf, x, y + 1, 5, 1, 'ink');
        px(buf, x + (lash < 0 ? -1 : 5), y, 'ink');
        return;
    }
    const tall = state === 'wide' ? 1 : 0;
    const half = state === 'half' ? 1 : 0;
    const lid = y - tall + half;
    if (half) rect(buf, x, y, 5, 1, 'shade');
    rect(buf, x, lid, 5, 1, 'ink');
    const rows = 2 + tall - half;
    for (let row = 1; row <= rows; row++) rect(buf, x, lid + row, 5, 1, 'white');
    // iris: two pixels wide around the pupil, narrower towards the lower lid
    const c = x + 2 + gx;
    const top = lid + 1 + (tall && gy >= 0 ? 1 : 0);
    rect(buf, c - 1, top, 3, 1, iris);
    px(buf, c, top, 'ink');
    if (rows > 1 && gy >= 0) rect(buf, c, top + 1, 1, 1, iris);
    if (gy >= 0) px(buf, c - 1, top, 'white');
    // the flick of the lashes at the outer corner
    if (lash) {
        px(buf, x + (lash < 0 ? -1 : 5), lid, 'ink');
        px(buf, x + (lash < 0 ? -1 : 5), lid - 1, 'ink');
    }
}
