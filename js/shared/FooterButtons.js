import { drawShelf, drawSign } from '../render/woodwork.js';

/**
 * Labelled buttons in the bottom bar of the result screens, drawn on the canvas
 * so mouse and touch have the same choices as the keyboard.
 * The one with `primary` is what a tap anywhere else does ("continue").
 */
/** Under the tables; `next` says where START leads. */
export const summaryButtons = (next) => [
    { id: 'rematch', x: 8, w: 84, key: 'A: ', label: 'REMATCH' },
    { id: 'next', x: 102, w: 116, key: 'SPACE: ', label: next, primary: true },
    { id: 'lobby', x: 228, w: 84, key: 'B: ', label: 'SIGN-UP' }
];

export const PODIUM_BUTTONS = [
    { id: 'rematch', x: 8, w: 84, key: 'A: ', label: 'REMATCH' },
    { id: 'lobby', x: 102, w: 116, key: 'SPACE: ', label: 'SIGN-UP', primary: true },
    { id: 'slate', x: 228, w: 84, key: 'B: ', label: 'THE SLATE' }
];

/** After the last dance there is a photograph as well. */
export const FAREWELL_BUTTONS = [
    { id: 'rematch', x: 4, w: 74, key: 'A: ', label: 'REMATCH' },
    { id: 'lobby', x: 84, w: 96, key: 'SPACE: ', label: 'SIGN-UP', primary: true },
    { id: 'slate', x: 186, w: 62, key: 'B: ', label: 'SLATE' },
    { id: 'photo', x: 254, w: 62, key: 'UP: ', label: 'PHOTO' }
];
/** In front of the photograph. */
export const PHOTO_BUTTONS = [
    { id: 'home', x: 102, w: 116, key: 'SPACE: ', label: 'TAKE IT HOME', primary: true },
    { id: 'back', x: 228, w: 84, key: 'B: ', label: 'BACK' }
];

const BAR_TOP = 178;

export function hitFooterButton(buttons, vx, vy) {
    if (vy < BAR_TOP) return null;
    return buttons.find((b) => vx >= b.x && vx <= b.x + b.w)?.id ?? null;
}

/** Boards on the shelf; the one that a tap anywhere leads to lights up in turn. */
export function drawFooterButtons(ctx, buttons, { mobile, blink }) {
    drawShelf(ctx);
    buttons.forEach(({ x, w, key, label, primary }) => {
        drawSign(ctx, { x, y: 181, w, h: 16 }, `${mobile ? '' : key}${label}`, { kind: primary ? 'go' : 'plain', hot: primary && blink });
    });
}
