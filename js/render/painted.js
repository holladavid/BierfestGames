/**
 * For everything made of many pixels that never changes: painted at the first use, copied from
 * then on.
 *
 *   const wall = painted(320, 200, (ctx) => { ... });
 *   ctx.drawImage(wall(), 0, 0);
 */
export function painted(width, height, paint) {
    let canvas = null;
    return () => {
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            paint(canvas.getContext('2d'));
        }
        return canvas;
    };
}
