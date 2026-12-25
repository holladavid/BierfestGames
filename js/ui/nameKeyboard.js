/**
 * The lobby's on-screen keyboard in the German QWERTZ layout: where the keys are (in the
 * game's 320x200 coordinates), how the cursor moves between them and which characters a
 * name may have. No drawing here; LobbyManager does that.
 */

const UNIT = 25; // one key and the gap after it
const ROW_PITCH = 22;
const TOP = 62;
const LEFT = 13;

// Each row with its indent, staggered like a real keyboard. A key is a character,
// or [key, width in keys].
const ROWS = [
    [0, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'ß']],
    [12, ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P', 'Ü']],
    [19, ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ö', 'Ä']],
    [31, ['Y', 'X', 'C', 'V', 'B', 'N', 'M', '-', ['DEL', 2]]],
    [81, [[' ', 6], ['OK', 2]]]
];

/** All keys in reading order. */
export const KEYS = ROWS.flatMap(([indent, keys], row) => {
    let x = LEFT + indent;
    return keys.map((entry) => {
        const [key, units] = Array.isArray(entry) ? entry : [entry, 1];
        const cell = { key, row, x, y: TOP + row * ROW_PITCH, w: units * UNIT - 2, h: ROW_PITCH - 2 };
        x += units * UNIT;
        return cell;
    });
});

export const OK_KEY = KEYS.findIndex((cell) => cell.key === 'OK');

export const centreOf = (index) => KEYS[index].x + KEYS[index].w / 2;

/** The key under a tap, or -1. The gaps belong to the key before them: no dead spots. */
export function keyAt(vx, vy) {
    return KEYS.findIndex(({ x, y, w, h }) => vx >= x && vx < x + w + 2 && vy >= y && vy < y + h + 2);
}

/** Left or right in reading order, round the corner into the next row. */
export function stepKey(index, delta) {
    return (index + delta + KEYS.length) % KEYS.length;
}

/** The key one row up or down that is nearest to `aim`, a horizontal position. */
export function stepRow(index, delta, aim = centreOf(index)) {
    const row = (KEYS[index].row + delta + ROWS.length) % ROWS.length;
    let best = -1;
    KEYS.forEach((cell, i) => {
        if (cell.row !== row) return;
        if (best < 0 || Math.abs(centreOf(i) - aim) < Math.abs(centreOf(best) - aim)) best = i;
    });
    return best;
}

const ALLOWED = /[A-ZÄÖÜß0-9 -]/;

/**
 * What a name may contain: capitals (with umlauts), ß, digits, space and hyphen.
 * Other accented letters lose their accent; anything else is dropped.
 */
export function cleanName(text, maxLength) {
    const upper = String(text).normalize('NFC').replace(/ẞ/g, 'ß')
        .split('ß').map((part) => part.toUpperCase()).join('ß'); // 'ß' would become 'SS'
    return [...upper]
        .map((char) => (ALLOWED.test(char) ? char : char.normalize('NFD')[0]))
        .filter((char) => ALLOWED.test(char))
        .join('')
        .replace(/ {2,}/g, ' ')
        .slice(0, maxLength);
}
