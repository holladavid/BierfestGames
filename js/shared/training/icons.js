/** The pictures on the beer mats of the training, 17 px high and up to 21 wide: one for each event. */
import { pouredSet } from '../../render/occasion.js';
import { box } from '../../render/woodwork.js';

const COLOURS = {
    k: '#000000', y: [7, 5, 0], Y: [7, 7, 3], w: '#FFFFFF', W: [5, 5, 5], g: [5, 6, 7], b: [2, 3, 5], s: [7, 5, 3], S: [5, 3, 1], r: [6, 0, 1], R: [4, 0, 0], o: [5, 3, 0], n: [3, 1, 0]
};

/** The same in chalk on a slate. */
export const CHALK = { ...Object.fromEntries(Object.keys(COLOURS).map((key) => [key, [2, 2, 2]])), k: [4, 4, 4] };

/** `rows` as a discipline has them in its coach.js. */
export function drawIcon(ctx, rows, x, y, colours = pouredSet(COLOURS, 'yY')) {
    rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length;) {
            let to = dx + 1;
            while (row[to] === row[dx]) to++;
            if (colours[row[dx]]) box(ctx, colours[row[dx]], x + dx, y + dy, to - dx, 1);
            dx = to;
        }
    });
}
