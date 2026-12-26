/**
 * Draws something that leans over: the feet stay where they are, and the further up, the further it
 * goes to the side. Upright onto a sheet first, and then copied in strips that are moved one whole
 * pixel each, the way a sprite was bent when nobody could turn one.
 *
 *   leaning(ctx, { x, y, lean, from, height, size: [w, h], pivot: [px, py] }, (sheet) => { ... });
 *
 * (px, py) is the point on the sheet that ends up at (x, y). From `from` px above it upwards everything
 * moves, by `lean` px (below 0: to the left) at `height` px above it. Returns what `draw` returns.
 */
const sheets = new Map(); // one per size, used over and over

/** How far to the side something is moved that is `up` px above the pivot. */
export function leanAt(up, { lean, from, height }) {
    return up <= from ? 0 : Math.round((lean * (up - from)) / (height - from)) || 0;
}

export function leaning(ctx, { x, y, lean, from, height, size, pivot }, draw) {
    const [left, top] = [Math.round(x) - pivot[0], Math.round(y) - pivot[1]];
    if (typeof document === 'undefined' || !lean) { // upright, or a test without a page
        ctx.save();
        ctx.translate(left, top);
        const done = draw(ctx);
        ctx.restore();
        return done;
    }
    const key = size.join();
    if (!sheets.has(key)) {
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = size;
        sheets.set(key, canvas);
    }
    const canvas = sheets.get(key);
    const sheet = canvas.getContext('2d');
    const [w, h] = size;
    sheet.clearRect(0, 0, w, h);
    const done = draw(sheet);
    const shiftOf = (row) => leanAt(pivot[1] - row, { lean, from, height });
    for (let row = 0; row < h;) {
        const shift = shiftOf(row);
        let end = row + 1;
        while (end < h && shiftOf(end) === shift) end++;
        ctx.drawImage(canvas, 0, row, w, end - row, left + shift, top + row, w, end - row);
        row = end;
    }
    return done;
}
