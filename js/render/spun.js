/**
 * Draws something turned round a point, in whole pixels: `draw(ctx)` paints it upright onto a
 * sheet of its own, and the sheet is copied at an angle without smoothing.
 *
 *   spun(ctx, { x, y, angle, size: [w, h], pivot: [px, py] }, (sheet) => { ... });
 *
 * (px, py) is the point on the sheet that ends up at (x, y).
 */
const sheets = new Map(); // one per size, used over and over

export function spun(ctx, { x, y, angle, size, pivot }, draw) {
    if (typeof document === 'undefined' || Math.abs(angle) < 0.01) { // upright, or a test without a page
        ctx.save();
        ctx.translate(Math.round(x) - pivot[0], Math.round(y) - pivot[1]);
        draw(ctx);
        ctx.restore();
        return;
    }
    const key = size.join();
    if (!sheets.has(key)) {
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = size;
        sheets.set(key, canvas);
    }
    const canvas = sheets.get(key);
    const sheet = canvas.getContext('2d');
    sheet.clearRect(0, 0, ...size);
    draw(sheet);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    ctx.drawImage(canvas, -pivot[0], -pivot[1]);
    ctx.restore();
}
