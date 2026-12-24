import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';

// The regulars along the bottom of the pub.
const GUESTS = [
    { x: 18,  hair: [3, 1, 0], shirt: [1, 3, 6], hat: true,  braid: false, mugSide:  1, phase: 0.0 },
    { x: 48,  hair: [7, 6, 1], shirt: [6, 0, 1], hat: false, braid: true,  mugSide: -1, phase: 0.8 },
    { x: 78,  hair: [2, 1, 0], shirt: [0, 4, 1], hat: true,  braid: false, mugSide:  1, phase: 1.6 },
    { x: 230, hair: [4, 2, 0], shirt: [1, 3, 6], hat: false, braid: false, mugSide: -1, phase: 0.4 },
    { x: 262, hair: [7, 5, 1], shirt: [6, 0, 1], hat: false, braid: true,  mugSide:  1, phase: 1.2 },
    { x: 294, hair: [2, 1, 0], shirt: [4, 2, 0], hat: true,  braid: false, mugSide: -1, phase: 2.0 }
];

/**
 * @param {'calm'|'playing'|'wild'|'choke'|'shock'} mood calm before the start, playing while
 *        the clock runs, wild on a roll, choke when the player coughs, shock at the burp
 */
export function drawCrowd(ctx, mood, time) {
    GUESTS.forEach(g => {
        let bounce = 0;
        if (mood === 'choke' || mood === 'shock') {
            bounce = 4;
        } else if (mood === 'wild') {
            bounce = -Math.floor(Math.abs(Math.sin(time * 9.5 + g.phase)) * 4);
        } else if (mood === 'playing') {
            bounce = -Math.floor(Math.abs(Math.sin(time * 5.0 + g.phase)) * 2);
        } else {
            bounce = -Math.floor(Math.abs(Math.sin(time * 2.2 + g.phase)) * 1);
        }

        const baseY = 186 + bounce;

        ctx.fillStyle = '#000000';
        ctx.fillRect(g.x - 8, baseY - 1, 16, 16);
        ctx.fillStyle = rgb(g.shirt);
        ctx.fillRect(g.x - 7, baseY, 14, 15);
        ctx.fillStyle = g.braid ? rgb([7, 7, 7]) : rgb([2, 1, 0]);
        ctx.fillRect(g.x - 4, baseY, 2, 12);
        ctx.fillRect(g.x + 2, baseY, 2, 12);

        ctx.fillStyle = '#000000';
        ctx.fillRect(g.x - 5, baseY - 9, 10, 9);
        ctx.fillStyle = rgb(g.hair);
        ctx.fillRect(g.x - 4, baseY - 8, 8, 7);
        ctx.fillStyle = rgb([6, 4, 2]);
        ctx.fillRect(g.x - 2, baseY - 2, 4, 2);

        if (g.hat) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(g.x - 6, baseY - 11, 12, 3);
            ctx.fillStyle = rgb([0, 4, 1]);
            ctx.fillRect(g.x - 5, baseY - 10, 10, 2);
            ctx.fillRect(g.x - 4, baseY - 13, 8, 3);
            ctx.fillStyle = rgb([7, 7, 7]);
            ctx.fillRect(g.x + 4, baseY - 14, 1, 2);
        } else if (g.braid) {
            ctx.fillStyle = rgb(g.hair);
            ctx.fillRect(g.x - 5, baseY - 3, 2, 6);
            ctx.fillRect(g.x + 3, baseY - 3, 2, 6);
            ctx.fillStyle = rgb([6, 0, 1]);
            ctx.fillRect(g.x - 5, baseY + 2, 2, 1);
            ctx.fillRect(g.x + 3, baseY + 2, 2, 1);
        }

        if (mood === 'shock') {
            ctx.fillStyle = rgb([7, 6, 1]);
            ctx.fillRect(g.x - 1, baseY - 15, 2, 3);
            ctx.fillRect(g.x - 1, baseY - 11, 2, 1);
        } else if (mood !== 'choke') {
            const armLift = mood === 'wild' ? 5 : (mood === 'playing' ? 2 : 0);
            const ax = g.mugSide > 0 ? g.x + 7 : g.x - 10;
            const ay = baseY - 5 - armLift;
            ctx.fillStyle = rgb(g.shirt);
            ctx.fillRect(ax, ay + 4, 3, 6 + armLift);
            ctx.fillStyle = rgb([7, 5, 3]);
            ctx.fillRect(ax, ay + 2, 3, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(ax - 1, ay - 4, 5, 6);
            ctx.fillStyle = rgb([7, 6, 1]);
            ctx.fillRect(ax, ay - 2, 3, 3);
            ctx.fillStyle = rgb([7, 7, 7]);
            ctx.fillRect(ax, ay - 3, 3, 1);
        }
    });

    if (mood === 'wild') {
        const flash = Math.floor(time * 4) % 2 === 0;
        ctx.fillStyle = rgb([7, 6, 1]);
        ctx.font = 'bold 7px monospace';
        drawText(ctx, flash ? 'EX!' : 'GO!', flash ? 32 : 270, 164);
    }
}
