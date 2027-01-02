import { rgb } from '../render/palette.js';
import { drawMiniFlag } from '../shared/Flags.js';
import { getLook } from '../shared/athlete/looks.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { isKidsDay } from '../shared/kids/day.js';
import { formatValue } from '../shared/metrics.js';
import { drawFooterButtons, summaryButtons } from '../shared/FooterButtons.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { view } from '../render/view.js';
import { chalkLine } from '../render/woodwork.js';
import { SLATE, drawAnnouncement, drawColumns, drawDoodles, drawSlate, drawTentWall } from './standingsBoard.js';
import { signed } from '../shared/tug/TugOfWar.js';
import { drawBestAndLast } from './wings.js';

// The two tables between the turns: one event, and the whole tournament.

const GOLD = rgb([7, 6, 1]);
const AMBER = rgb([7, 4, 0]);
const SILVER = rgb([6, 6, 6]);
const BRONZE = rgb([6, 3, 1]);
const ROW_TOP = 53;
const ROW_STEP = 12;
const LEADER_TOP = 150;

/** How far the names have been written: the last one first, the winner at the end. */
const WRITE = { from: 0.25, each: 0.16 };
/** 0..1 of row `idx` is on the slate `time` seconds after it was hung up. */
export function writtenOf(idx, count, time) {
    return Math.max(0, Math.min(1, (time - WRITE.from) / WRITE.each - (count - 1 - idx)));
}
/** When the last stroke is done, in seconds. */
export const writingTime = (count) => WRITE.from + count * WRITE.each;

/** Tent, header, confetti and the slate with its column titles. */
function drawBoard(renderer, { title, info, time: t, columns, looks }) {
    const { ctx } = renderer;
    drawTentWall(ctx);

    // what is left of the celebration still comes down
    const confetti = [GOLD, '#FFFFFF', rgb([2, 5, 7])];
    const pieces = Math.round((18 * view.width) / 320);
    for (let i = 0; i < pieces; i++) {
        const cx = Math.floor((i * 23 + Math.sin(t * 2 + i) * 6 + view.width) % view.width) + view.left;
        const cy = Math.floor((i * 19 + t * (16 + (i % 3) * 8)) % 142) + 24;
        ctx.fillStyle = confetti[i % confetti.length];
        ctx.fillRect(cx, cy, 2, 2);
    }

    renderer.renderStatusHeader(title, info);
    if (looks.length) drawBestAndLast(ctx, { best: looks[0], last: looks.length > 1 ? looks.at(-1) : null, time: t });
    drawSlate(ctx, t);
    drawColumns(ctx, columns);
}

/** Below the last row: scribbles, and the latest from the loudspeaker. */
function drawFreeSpace(ctx, count, time, news) {
    const top = ROW_TOP + count * ROW_STEP + 1;
    drawDoodles(ctx, top, LEADER_TOP - 2);
    const since = time - writingTime(count) - 0.4;
    if (since > 0) drawAnnouncement(ctx, top, LEADER_TOP - 2, since, news);
}

/** Runs `write` for a row that is just being written, letter by letter. */
function writeRow(ctx, idx, count, time, write) {
    const done = writtenOf(idx, count, time);
    if (done <= 0) return;
    const ry = ROW_TOP + idx * ROW_STEP;
    if (done >= 1) {
        write(ry);
        return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(SLATE.x, ry, Math.round(SLATE.w * done), ROW_STEP);
    ctx.clip();
    write(ry);
    ctx.restore();
    ctx.fillStyle = '#FFFFFF'; // the chalk
    ctx.fillRect(SLATE.x + Math.round(SLATE.w * done), ry + 2 + (Math.floor(time * 60) % 5), 3, 4);
}

/** Medal or number at the start of a row; the winner gets an underline. */
function drawRank(ctx, idx, ry) {
    if (idx === 0) chalkLine(ctx, 14, ry + 10, 291, [5, 4, 1]);
    ctx.textAlign = 'center';
    if (idx < 3) {
        const medal = [GOLD, SILVER, BRONZE][idx];
        ctx.fillStyle = '#000000';
        ctx.fillRect(18, ry, 9, 10);
        ctx.fillStyle = medal;
        ctx.fillRect(19, ry + 2, 7, 6);
        ctx.fillRect(20, ry + 1, 5, 8);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 6px monospace';
        drawText(ctx, String(idx + 1), 23, ry + 7);
    } else {
        ctx.fillStyle = '#AAAAAA';
        ctx.font = 'bold 7px monospace';
        drawText(ctx, `${idx + 1}.`, 23, ry + 8);
    }
    ctx.textAlign = 'left';
}

/** At the foot of the slate, in a frame of chalk: who is in front. */
function drawLeader(ctx, { name, line, note, points }) {
    chalkLine(ctx, 14, LEADER_TOP, 291, [4, 4, 4]);
    const [tx, ty] = [19, 155]; // a cup
    ctx.fillStyle = GOLD;
    ctx.fillRect(tx, ty, 7, 4);
    ctx.fillRect(tx - 1, ty + 1, 9, 1);
    ctx.fillRect(tx + 1, ty + 4, 5, 2);
    ctx.fillRect(tx + 3, ty + 6, 1, 2);
    ctx.fillRect(tx + 1, ty + 8, 5, 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx + 1, ty + 1, 1, 2);

    ctx.fillStyle = GOLD;
    ctx.font = 'bold 7px monospace';
    drawText(ctx, `${name} BUYS THE NEXT ROUND`, 33, 159);
    if (line) {
        ctx.fillStyle = '#CCCCCC';
        ctx.font = '6px monospace';
        drawText(ctx, line, 33, 167);
    }
    ctx.fillStyle = '#AAAAAA';
    ctx.font = '6px monospace';
    ctx.textAlign = 'right';
    drawText(ctx, note, 302, 167);
    ctx.fillStyle = rgb([2, 7, 2]);
    ctx.font = 'bold 7px monospace';
    drawText(ctx, points, 302, 159);
    ctx.textAlign = 'left';
}

function drawFooter(ctx, { next, mobile, time }) {
    drawFooterButtons(ctx, summaryButtons(next), { mobile, blink: Math.floor(time * 3) % 2 === 0 });
}

/**
 * The table of one event.
 * @param {object} view discipline, results (ranked), players, time, mobile and
 *        `next`, the label of the START button; `news` is the announcement to begin with
 */
export function drawEventTable(renderer, { discipline, results, players, time, mobile, next, news = 0 }) {
    const { ctx } = renderer;
    const gold = GOLD;
    const amber = AMBER;
    const sober = isKidsDay(); // nobody has anything in the blood that would have to be measured
    const col = { face: 30, flag: 41, name: 55, ...(sober ? { valueRight: 196, scoreRight: 250 } : { valueRight: 180, scoreRight: 226, bacRight: 266 }), errRight: 298 };
    const count = results.length;

    drawBoard(renderer, {
        title: `${discipline.name} RESULTS`,
        info: `${count} ${count === 1 ? 'PLAYER' : 'PLAYERS'}`,
        time,
        looks: results.map((r) => getLook(r.look)),
        columns: [
            [discipline.metric.label, col.valueRight], ['SCORE', col.scoreRight],
            ...(sober ? [] : [['BAC', col.bacRight]]), ['ERR', col.errRight]
        ]
    });

    results.forEach((r, idx) => writeRow(ctx, idx, count, time, (ry) => {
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
        if (!sober) drawText(ctx, bac, col.bacRight, ry + 8);

        ctx.fillStyle = mistakes > 0 ? rgb([7, 2, 2]) : '#888888';
        drawText(ctx, String(mistakes), col.errRight, ry + 8);
        ctx.textAlign = 'left';
    }));
    drawFreeSpace(ctx, count, time, news);

    const leader = results[0];
    if (leader && time > writingTime(count)) {
        const judged = Array.isArray(leader.judges) && leader.judges.length === 3;
        drawLeader(ctx, {
            name: leader.player_name,
            line: judged ? `JUDGES ${leader.judges.map(j => `${j.name[0]}:${j.score.toFixed(1)}`).join('  ')}${leader.tent ? `  TENT:${signed(leader.tent)}` : ''}` : '',
            note: sober ? 'ERR: MISTAKES' : 'BAC IN PERMILLE',
            points: `${leader.calculated_score.toFixed(1)} PTS${discipline.counts > 1 ? ` x${discipline.counts}` : ''}`
        });
    }

    drawFooter(ctx, { next, mobile, time });
}

/**
 * The overall table: a column per event, gold where that event was won.
 * @param {object} view events (disciplines), rows (from Tournament.standings()),
 *        played (events so far), time, mobile and `next`
 */
export function drawOverallTable(renderer, { events, rows, played, time, mobile, next, news = 0 }) {
    const { ctx } = renderer;
    const sober = isKidsDay();
    const bacRight = 298;
    const totalRight = sober ? bacRight : 267;
    const wide = Math.min(28, Math.floor(134 / Math.max(1, events.length - 0.6))); // the names need room as well
    const widths = events.map(({ short }) => Math.max(wide, textWidth(short, 'bold 7px monospace') + 4));
    const eventRight = (i) => totalRight - 30 - widths.slice(i + 1).reduce((sum, w) => sum + w, 0);
    const nameRoom = Math.min(62, eventRight(0) - 17 - 55); // "10.0", and a little air

    drawBoard(renderer, {
        title: 'THE BIG SLATE',
        info: played < events.length ? `AFTER ${played} OF ${events.length}` : 'FINAL',
        time,
        looks: rows.map((row) => getLook(row.player.look)),
        columns: [
            ...events.map((event, i) => [event.short, eventRight(i)]),
            ['TOTAL', totalRight], ...(sober ? [] : [['BAC', bacRight]])
        ]
    });

    rows.forEach((row, idx) => writeRow(ctx, idx, rows.length, time, (ry) => {
        const { player } = row;
        drawRank(ctx, idx, ry);

        drawPortrait(ctx, getLook(player.look), 30, ry + 1);
        if (player.sponsor) drawMiniFlag(ctx, player.sponsor, 41, ry + 2);
        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = idx === 0 ? GOLD : (player.sponsor?.ui_accent || '#FFFFFF');
        drawText(ctx, player.name.slice(0, 10), 55, ry + 8, nameRoom);
        ctx.font = 'bold 7px monospace';

        ctx.textAlign = 'right';
        events.forEach((_, i) => {
            const score = row.scores[i];
            ctx.fillStyle = row.won[i] ? GOLD : (score === undefined ? '#666666' : '#CCCCCC');
            drawText(ctx, score === undefined ? '-' : score.toFixed(1), eventRight(i), ry + 8);
        });
        ctx.fillStyle = '#00FF00';
        drawText(ctx, row.total.toFixed(1), totalRight, ry + 8);
        ctx.fillStyle = AMBER;
        if (!sober) drawText(ctx, (player.promille ?? 0).toFixed(2), bacRight, ry + 8);
        ctx.textAlign = 'left';
    }));
    drawFreeSpace(ctx, rows.length, time, news);

    const leader = rows[0];
    const double = events.find(({ counts }) => counts > 1);
    if (leader && time > writingTime(rows.length)) {
        drawLeader(ctx, {
            name: leader.player.name,
            line: `WON ${leader.wins} OF ${played} ${played === 1 ? 'EVENT' : 'EVENTS'}`,
            note: double && rows.some(({ scores }) => scores[events.indexOf(double)] !== undefined) ? `${double.short} COUNTS DOUBLE` : 'GOLD: EVENT WON',
            points: `${leader.total.toFixed(1)} PTS`
        });
    }

    drawFooter(ctx, { next, mobile, time });
}
