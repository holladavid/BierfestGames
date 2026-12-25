import { rgb } from '../render/palette.js';
import { drawMiniFlag } from '../shared/Flags.js';
import { getLook } from '../shared/athlete/looks.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { formatValue } from '../shared/metrics.js';
import { drawFooterButtons, summaryButtons } from './FooterButtons.js';
import { drawText } from '../render/PixelFont.js';
import { view } from '../render/view.js';
import { drawBestAndLast } from './wings.js';

// The two tables between the turns: one event, and the whole tournament.

const GOLD = rgb([7, 6, 1]);
const AMBER = rgb([7, 4, 0]);
const SILVER = rgb([6, 6, 6]);
const BRONZE = rgb([6, 3, 1]);
const ROW_TOP = 53;
const ROW_STEP = 12;

/** Backdrop, header, confetti and the framed board with its title row. */
function drawBoard(renderer, { title, info, time: t, columns, looks }) {
    const ctx = renderer.ctx;
    const gold = GOLD;
    const amber = AMBER;

    renderer.clear('#05050A');
    renderer.updateAndRenderCopperbars();

    // Subtle falling celebratory confetti behind scoreboard
    const confColors = [gold, '#FFFFFF', rgb([2, 5, 7])];
    const pieces = Math.round((18 * view.width) / 320);
    for (let i = 0; i < pieces; i++) {
        const cx = Math.floor((i * 23 + Math.sin(t * 2 + i) * 6 + view.width) % view.width) + view.left;
        const cy = Math.floor((i * 19 + t * (16 + (i % 3) * 8)) % 176) + 22;
        ctx.fillStyle = confColors[i % confColors.length];
        ctx.fillRect(cx, cy, 2, 2);
    }

    renderer.renderStatusHeader(title, info);

    // Festive Bavarian blue-white mini pennants across top
    for (let x = Math.floor(view.left / 16) * 16; x < view.right; x += 16) {
        ctx.fillStyle = (x / 16) % 2 === 0
            ? rgb([1, 4, 7])
            : '#FFFFFF';
        ctx.fillRect(x, 24, 16, 2);
        ctx.fillRect(x + 3, 26, 10, 2);
        ctx.fillRect(x + 6, 28, 4, 2);
    }

    if (looks.length) drawBestAndLast(ctx, { best: looks[0], last: looks.length > 1 ? looks.at(-1) : null, time: t });

    // Framed scoreboard bezel with brass corner rivets
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.fillRect(8, 33, 304, 141);
    ctx.strokeStyle = gold;
    ctx.strokeRect(8, 33, 304, 141);
    ctx.strokeStyle = amber;
    ctx.strokeRect(10, 35, 300, 137);
    // Brass corner rivets
    ctx.fillStyle = gold;
    ctx.fillRect(11, 36, 2, 2);
    ctx.fillRect(307, 36, 2, 2);
    ctx.fillRect(11, 169, 2, 2);
    ctx.fillRect(307, 169, 2, 2);

    // Table header bar
    ctx.fillStyle = rgb([1, 1, 3]);
    ctx.fillRect(12, 37, 296, 13);
    ctx.fillStyle = gold;
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, 'RK', 23, 46);
    ctx.textAlign = 'left';
    drawText(ctx, 'PLAYER', 38, 46);
    ctx.textAlign = 'right';
    columns.forEach(([label, right]) => drawText(ctx, label, right, 46));
    ctx.textAlign = 'left';

    ctx.fillStyle = amber;
    ctx.fillRect(12, 50, 296, 1);
}

/** Stripe and medal or number at the start of row `idx`. */
function drawRank(ctx, idx, ry) {
    const gold = GOLD;
    const silver = SILVER;
    const bronze = BRONZE;
    const col = { rk: 23 };

    if (idx === 0) {
        ctx.fillStyle = rgb([3, 2, 0]);
        ctx.fillRect(12, ry, 296, 11);
    } else if (idx % 2 === 1) {
        ctx.fillStyle = '#0E0E1A';
        ctx.fillRect(12, ry, 296, 11);
    }

    // Crisp pixel medal coin for top 3, numeral otherwise
    if (idx < 3) {
        const medalCol = idx === 0 ? gold : (idx === 1 ? silver : bronze);
        ctx.fillStyle = '#000000';
        ctx.fillRect(col.rk - 4, ry + 1, 8, 8);
        ctx.fillStyle = medalCol;
        ctx.fillRect(col.rk - 3, ry + 2, 6, 6);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, String(idx + 1), col.rk, ry + 7);
    } else {
        ctx.fillStyle = '#AAAAAA';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, `${idx + 1}.`, col.rk, ry + 8);
    }
    ctx.textAlign = 'left';
}

/** The strip at the foot of the board that names who is in front. */
function drawLeader(ctx, { name, line, note, points }) {
    ctx.fillStyle = rgb([1, 1, 2]);
    ctx.fillRect(14, 150, 292, 18);
    ctx.strokeStyle = AMBER;
    ctx.strokeRect(14, 150, 292, 18);

    // Tiny pixel gold trophy cup
    const tx = 20;
    const ty = 154;
    ctx.fillStyle = GOLD;
    ctx.fillRect(tx, ty, 6, 4);
    ctx.fillRect(tx + 1, ty + 4, 4, 2);
    ctx.fillRect(tx + 2, ty + 6, 2, 2);
    ctx.fillRect(tx + 1, ty + 8, 4, 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx + 1, ty + 1, 1, 2);

    ctx.fillStyle = GOLD;
    ctx.font = 'bold 7px monospace';
    drawText(ctx, `LEADER: ${name}`, 32, 158);

    if (line) {
        ctx.fillStyle = '#CCCCCC';
        ctx.font = '6px monospace';
        drawText(ctx, line, 32, 165);
    }

    ctx.fillStyle = '#AAAAAA';
    ctx.font = '6px monospace';
    ctx.textAlign = 'right';
    drawText(ctx, note, 300, 165);
    ctx.fillStyle = '#00FF00';
    ctx.font = 'bold 7px monospace';
    drawText(ctx, points, 300, 158);
    ctx.textAlign = 'left';
}

function drawFooter(ctx, { next, mobile, time }) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(view.left, 178, view.width, 22);
    ctx.fillStyle = AMBER;
    ctx.fillRect(view.left, 178, view.width, 1);
    drawFooterButtons(ctx, summaryButtons(next), { mobile, blink: Math.floor(time * 3) % 2 === 0 });
}

/**
 * The table of one event.
 * @param {object} view discipline, results (ranked), players, time, mobile and
 *        `next`, the label of the START button
 */
export function drawEventTable(renderer, { discipline, results, players, time, mobile, next }) {
    const ctx = renderer.ctx;
    const gold = GOLD;
    const amber = AMBER;
    const col = { face: 30, flag: 41, name: 55, valueRight: 180, scoreRight: 226, bacRight: 266, errRight: 298 };
    const count = results.length;

    drawBoard(renderer, {
        title: `${discipline.name} RESULTS`,
        info: `${count} ${count === 1 ? 'PLAYER' : 'PLAYERS'}`,
        time,
        looks: results.map((r) => getLook(r.look)),
        columns: [
            [discipline.metric.label, col.valueRight], ['SCORE', col.scoreRight],
            ['BAC', col.bacRight], ['ERR', col.errRight]
        ]
    });

    results.forEach((r, idx) => {
        const ry = ROW_TOP + idx * ROW_STEP;
        const player = players.find(p => p.id === r.player_id);
        const bac = (player?.promille ?? 0).toFixed(2);
        const mistakes = r.mistakes ?? 0;

        drawRank(ctx, idx, ry);

        ctx.textAlign = 'left';
        drawPortrait(ctx, getLook(r.look), col.face, ry + 1);
        if (r.sponsor) drawMiniFlag(ctx, r.sponsor, col.flag, ry + 2);

        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = idx === 0 ? gold : (r.sponsor?.ui_accent || '#FFFFFF');
        drawText(ctx, r.player_name.slice(0, 10), col.name, ry + 8);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, formatValue(discipline.metric, r.raw_value), col.valueRight, ry + 8);

        ctx.fillStyle = r.calculated_score >= 8.0 ? '#00FF00' : (r.calculated_score >= 5.0 ? gold : rgb([7, 2, 2]));
        drawText(ctx, r.calculated_score.toFixed(1), col.scoreRight, ry + 8);

        ctx.fillStyle = amber;
        drawText(ctx, bac, col.bacRight, ry + 8);

        ctx.fillStyle = mistakes > 0 ? rgb([7, 2, 2]) : '#888888';
        drawText(ctx, String(mistakes), col.errRight, ry + 8);
        ctx.textAlign = 'left';
    });

    const leader = results[0];
    if (leader) {
        const judged = Array.isArray(leader.judges) && leader.judges.length === 3;
        drawLeader(ctx, {
            name: leader.player_name,
            line: judged ? `JUDGES ${leader.judges.map(j => `${j.name[0]}:${j.score.toFixed(1)}`).join('  ')}` : '',
            note: 'BAC IN PERMILLE',
            points: `${leader.calculated_score.toFixed(1)} PTS`
        });
    }

    drawFooter(ctx, { next, mobile, time });
}

/**
 * The overall table: a column per event, gold where that event was won.
 * @param {object} view events (disciplines), rows (from Tournament.standings()),
 *        played (events so far), time, mobile and `next`
 */
export function drawOverallTable(renderer, { events, rows, played, time, mobile, next }) {
    const ctx = renderer.ctx;
    const totalRight = 262;
    const bacRight = 298;
    const eventRight = (i) => 228 - (events.length - 1 - i) * 28;

    drawBoard(renderer, {
        title: 'OVERALL STANDINGS',
        info: played < events.length ? `AFTER ${played} OF ${events.length}` : 'FINAL',
        time,
        looks: rows.map((row) => getLook(row.player.look)),
        columns: [
            ...events.map((event, i) => [event.short, eventRight(i)]),
            ['TOTAL', totalRight], ['BAC', bacRight]
        ]
    });

    rows.forEach((row, idx) => {
        const ry = ROW_TOP + idx * ROW_STEP;
        const { player } = row;
        drawRank(ctx, idx, ry);

        drawPortrait(ctx, getLook(player.look), 30, ry + 1);
        if (player.sponsor) drawMiniFlag(ctx, player.sponsor, 41, ry + 2);
        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = idx === 0 ? GOLD : (player.sponsor?.ui_accent || '#FFFFFF');
        drawText(ctx, player.name.slice(0, 10), 55, ry + 8);

        ctx.textAlign = 'right';
        events.forEach((_, i) => {
            const score = row.scores[i];
            ctx.fillStyle = row.won[i] ? GOLD : (score === undefined ? '#666666' : '#CCCCCC');
            drawText(ctx, score === undefined ? '-' : score.toFixed(1), eventRight(i), ry + 8);
        });
        ctx.fillStyle = '#00FF00';
        drawText(ctx, row.total.toFixed(1), totalRight, ry + 8);
        ctx.fillStyle = AMBER;
        drawText(ctx, (player.promille ?? 0).toFixed(2), bacRight, ry + 8);
        ctx.textAlign = 'left';
    });

    const leader = rows[0];
    if (leader) {
        drawLeader(ctx, {
            name: leader.player.name,
            line: `WON ${leader.wins} OF ${played} ${played === 1 ? 'EVENT' : 'EVENTS'}`,
            note: 'GOLD: EVENT WON',
            points: `${leader.total.toFixed(1)} PTS`
        });
    }

    drawFooter(ctx, { next, mobile, time });
}
