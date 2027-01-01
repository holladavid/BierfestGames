import { rgb } from '../../render/palette.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { castShadow } from '../../render/raster.js';
import { view } from '../../render/view.js';
import { STORIES } from '../../shared/athlete/stories.js';
import { BRIGADE, drawFolk, drawRunner } from '../../shared/fair/folk.js';
import { drawBarrow } from '../../shared/fair/tablecloths.js';
import { board } from '../../shared/Hud.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { drawBandstand, drawBoards, drawFairground, drawMast, drawTable } from '../ceremonyStage.js';
import { drawWhatComesWith, gaitAt } from './gaits.js';
import { AT_ONCE, BARROW_FROM, MARKS, allThere, calledAt, leadsAt, walkAt } from './script.js';
import { drawSmallPodium } from './smallPodium.js';
import { drawTribune } from './tribune.js';

// The second picture: everybody marches in. script.js says who is where, gaits.js how they walk.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const SEAT = 11;           // px above the ground, in the barrow

/** Name and trade, on a slate that hangs from the beam. */
function drawNames(ctx, player, since) {
    const drops = Math.max(0, 3 - Math.floor(since * 24)) * 4;
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.left, 24, view.width, 60);
    ctx.clip();
    board(ctx, 96, 29 - drops, 128, 21);
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = player.sponsor?.ui_accent ?? rgb([7, 6, 1]);
    drawText(ctx, player.name, 160, 38 - drops, 122);
    ctx.font = '7px monospace';
    ctx.fillStyle = rgb([6, 6, 6]);
    drawText(ctx, STORIES[player.look]?.job ?? '', 160, 47 - drops, 122);
    ctx.restore();
}

/** Whoever cannot walk any more is brought. He goes back for the next one; they stay where they are, there is a mug in it. */
function drawByBarrow(ctx, player, { x, walks, since }, time, cheers) {
    const y = MARKS.ground;
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    drawBarrow(ctx, 0, y, null, walks ? time : 0, 0);
    ctx.restore();
    const bump = walks ? flip(time, 7) : 0;
    drawRunner(ctx, player.look, `ride_${flip(time, walks ? 7 : 1.5)}`, x - 1, y - SEAT - bump + (cheers ? -flip(time, 5) : 0));
    if (walks || since < 0.4) drawFolk(ctx, BRIGADE, walks ? `pull_${flip(time, 6)}` : 'stand_0', x - 32, y);
    else drawFolk(ctx, BRIGADE, `walk_${Math.floor(time * 7) % 4}`, x - 32 - Math.round((since - 0.4) * 60), y, { flip: true });
}

function drawAthlete(ctx, player, way, time, cheers) {
    if (way.x < view.left - 40) return;
    const y = MARKS.ground;
    if ((player.promille ?? 0) >= BARROW_FROM) {
        drawByBarrow(ctx, player, way, time, cheers);
        return;
    }
    const { pose, flip: turned, dx } = gaitAt(player.look, { time: time + player.look.length * 0.13, since: way.since, merry: (player.promille ?? 0) >= AT_ONCE, cheers });
    castShadow(ctx, way.x + dx, y, 8);
    if (way.walks || cheers) drawWhatComesWith(ctx, player.look, way.x + dx, y, time);
    drawRunner(ctx, player.look, pose, way.x + dx, y, { flip: turned });
}

/**
 * @param {object} scene time; plan: entranceOf(); players in the order in which they come in; band, beer, he, she; beat and meter
 *        of the march; village: draws the first row
 */
export function drawParade(ctx, { time, plan, players, band, beer, he, she, beat, village }) {
    const cheers = allThere(time, plan);
    drawFairground(ctx, time);
    drawTribune(ctx, time);
    drawMast(ctx);
    drawBoards(ctx);
    drawBandstand(ctx, () => band.draw(ctx, { beat, meter: '2/4', swaying: cheers }));
    drawSmallPodium(ctx, { hidden: true });
    beer.drawGlow(ctx, beat === null ? 0 : Math.max(0, 1 - (beat % 1) * 2));
    drawTable(ctx, time);
    beer.draw(ctx, time);

    const leads = leadsAt(time, plan);
    she.draw(ctx, leads.she.x, MARKS.ground - 2);
    he.draw(ctx, leads.he.x, MARKS.ground);
    const ways = players.map((_, i) => walkAt(time, plan.marks[i], plan.arrives[i]));
    players.forEach((player, i) => drawAthlete(ctx, player, ways[i], time, cheers));
    village(ways);

    if (leads.says) {
        const wide = textWidth(leads.says, '6px monospace') + 5;
        bubble(ctx, leads.says, Math.min(view.right - wide - 6, leads.he.x + 12 - (wide >> 1)), MARKS.ground - 57, leads.he.x + 4);
    }
    const called = calledAt(time, plan);
    if (called !== null && !cheers) drawNames(ctx, players[called], time - plan.arrives[called] + 0.5);
}
