/** The pictures on the beer mats of the training, 17 px high and up to 21 wide: one for each event. */
import { box } from '../../render/woodwork.js';

const COLOURS = {
    k: '#000000', y: [7, 5, 0], Y: [7, 7, 3], w: '#FFFFFF', W: [5, 5, 5], g: [5, 6, 7], b: [2, 3, 5], s: [7, 5, 3], S: [5, 3, 1], r: [6, 0, 1], R: [4, 0, 0], o: [5, 3, 0], n: [3, 1, 0]
};

/** `rows` as a discipline has them in its coach.js. */
export function drawIcon(ctx, rows, x, y) {
    rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length;) {
            let to = dx + 1;
            while (row[to] === row[dx]) to++;
            if (COLOURS[row[dx]]) box(ctx, COLOURS[row[dx]], x + dx, y + dy, to - dx, 1);
            dx = to;
        }
    });
}
