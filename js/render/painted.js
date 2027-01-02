import { occasion } from './occasion.js';
import { view } from './view.js';

/**
 * For everything made of many pixels that never changes: painted at the first use, copied from
 * then on, as long as it is the same kind of day (occasion.js).
 *
 *   const wall = painted(320, 200, (ctx) => { ... });
 *   ctx.drawImage(wall(), 0, 0);
 */
export function painted(width, height, paint) {
    let canvas = null;
    let kids = false;
    return () => {
        if (!canvas || kids !== occasion.kids) {
            kids = occasion.kids;
            canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            paint(canvas.getContext('2d'));
        }
        return canvas;
    };
}

/**
 * The same for a background that reaches into the wings (view.js): as wide as the view is just
 * now, and painted again when that changes. `paint(ctx, from, to)` gets the first and the last
 * x to fill; the stage is where it always is.
 *
 *   const roof = paintedWide(200, (ctx, from, to) => { ... });
 *   roof(ctx);        // draws it; roof(ctx, y) further down
 */
export function paintedWide(height, paint) {
    let canvas = null;
    let wing = 0;
    let kids = false;
    return (target, y = 0) => {
        if (!canvas || wing !== view.wing || kids !== occasion.kids) {
            wing = view.wing;
            kids = occasion.kids;
            canvas = document.createElement('canvas');
            canvas.width = view.width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.translate(wing, 0);
            paint(ctx, view.left, view.right);
        }
        target.drawImage(canvas, -wing, y);
    };
}
