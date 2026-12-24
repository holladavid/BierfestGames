import { drawText } from '../render/PixelFont.js';

/**
 * Labelled buttons in the bottom bar of the result screens, drawn on the canvas
 * so mouse and touch have the same choices as the keyboard.
 * The one with `primary` is what a tap anywhere else does ("continue").
 */
/** Under the tables; `next` says where START leads. */
export const summaryButtons = (next) => [
    { id: 'rematch', x: 8, w: 84, key: 'A: ', label: 'REMATCH' },
    { id: 'next', x: 102, w: 116, key: 'SPACE: ', label: next, primary: true },
    { id: 'lobby', x: 228, w: 84, key: 'B: ', label: 'LOBBY' }
];

export const PODIUM_BUTTONS = [
    { id: 'rematch', x: 8, w: 84, key: 'A: ', label: 'REMATCH' },
    { id: 'lobby', x: 102, w: 116, key: 'SPACE: ', label: 'LOBBY', primary: true }
];

const BAR_TOP = 178;

export function hitFooterButton(buttons, vx, vy) {
    if (vy < BAR_TOP) return null;
    return buttons.find((b) => vx >= b.x && vx <= b.x + b.w)?.id ?? null;
}

export function drawFooterButtons(ctx, buttons, { mobile, blink }) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 7px monospace';
    buttons.forEach((b) => {
        ctx.fillStyle = b.primary ? '#002400' : '#1A1A1A';
        ctx.fillRect(b.x, 181, b.w, 16);
        ctx.strokeStyle = b.primary ? '#00DB24' : '#666666';
        ctx.strokeRect(b.x, 181, b.w, 16);
        ctx.fillStyle = b.primary ? (blink ? '#00FF00' : '#00B624') : '#CCCCCC';
        drawText(ctx, `${mobile ? '' : b.key}${b.label}`, b.x + Math.floor(b.w / 2), 192);
    });
    ctx.restore();
}
