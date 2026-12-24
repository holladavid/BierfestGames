import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';

// Parts of the screen every event draws the same way.

/** Status line directly under the header. */
export function drawToast(ctx, text, alarmed) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
    ctx.fillRect(98, 26, 120, 14);
    ctx.strokeStyle = alarmed ? rgb([7, 0, 0]) : rgb([0, 7, 2]);
    ctx.strokeRect(98, 26, 120, 14);
    ctx.fillStyle = alarmed ? rgb([7, 4, 0]) : rgb([7, 6, 1]);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, 158, 36, 116);
    ctx.textAlign = 'left';
}

/** The player's name in the bottom strip, for as long as no control bar is there. */
export function drawNamePlate(ctx, player) {
    ctx.fillStyle = player.sponsor?.ui_accent || '#FFDB00';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, player.name, 160, 188);
    ctx.textAlign = 'left';
}

/**
 * The big A and B at both sides.
 * @param {object} state
 * @param {'BUTTON_A'|'BUTTON_B'|null} state.next the button that is wanted now
 * @param {boolean} state.locked nothing may be pressed: both show HOLD
 * @param {string} [state.lockedLabel] what they say instead of HOLD
 */
export function drawActionButtons(ctx, { next, locked, lockedLabel = 'HOLD', flashA, flashB, mobile }) {
    const draw = (x, label, sub, isNext, flash) => {
        const y = 118;
        ctx.fillStyle = flash > 0.1
            ? '#FFFFFF'
            : (locked ? '#3A1E00' : (isNext ? rgb([0, 6, 1]) : '#222222'));
        ctx.fillRect(x, y, 48, 28);
        ctx.strokeStyle = locked ? rgb([7, 4, 0]) : (isNext ? '#FFFFFF' : '#555555');
        ctx.strokeRect(x, y, 48, 28);

        ctx.fillStyle = (flash > 0.1 || isNext) ? '#000000' : (locked ? '#FF9200' : '#888888');
        ctx.font = locked ? 'bold 8px monospace' : 'bold 12px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, locked ? lockedLabel : label, x + 24, y + (locked ? 17 : 18));

        ctx.fillStyle = '#CCCCCC';
        ctx.font = '6px monospace';
        drawText(ctx, sub, x + 24, y + 36);
        ctx.textAlign = 'left';
    };

    draw(26, 'A', mobile ? 'TAP A' : 'LEFT / [A]', next === 'BUTTON_A', flashA);
    draw(244, 'B', mobile ? 'TAP B' : 'RIGHT / [D]', next === 'BUTTON_B', flashB);
}
