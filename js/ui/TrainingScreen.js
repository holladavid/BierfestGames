import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { box, chalkDust, chalkLine, drawShelf, drawSign } from '../render/woodwork.js';
import { HEADS } from '../core/Training.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { drawAura } from '../shared/athlete/quirks.js';
import { getLook } from '../shared/athlete/looks.js';
import { board } from '../shared/Hud.js';
import { drawMat } from '../shared/inn/paper.js';
import { formatValue } from '../shared/metrics.js';
import { stanceAt } from '../shared/promille.js';
import { drawIcon } from '../shared/training/icons.js';
import { DREAMS, coachOf, drawDream, snoreAlong } from '../shared/training/PracticeCard.js';
import Festzelt from '../shared/tent/Festzelt.js';
import { COACH_HEAD, drawCoach } from '../shared/tent/grandpa.js';

const LOCK = 0.4;           // s: the tap that has opened this shall not start anything
const REHEARSAL = 0.5;      // so loud is the band
const SLATE = { x: 8, y: 66, w: 94, h: 105 };
const MAT = { w: 29, h: 29, step: 34, y: 28 };
const COACH = { x: 226, floor: 176 };
const STAND = { x: 160, y: 172 };
const NAME = { x: 124, y: 61, w: 73, h: 11 };
const TITLE = { x: 8, y: 181, w: 62, h: 16 };
const GO = { x: 102, y: 181, w: 116, h: 16 };
const ARROW = { w: 13, h: 13 };

const flip = (time, pace) => Math.floor(time * pace) % 2;
const hits = ({ x, y, w, h }, vx, vy, room = 3) => vx >= x - room && vx < x + w + room && vy >= y - room && vy < y + h + room;

/**
 * What to train, and who: the tent in the morning, a beer mat for each event, a slate for the rest. The
 * coach is grandpa, who sleeps, and talks in his sleep. core/Training.js knows what has been chosen.
 */
export default class TrainingScreen {
    constructor({ renderer, synth, musicPlayer, training, records, isMobile, titleTrack = () => null }) {
        Object.assign(this, { renderer, synth, musicPlayer, training, records, isMobile, titleTrack });
        this.time = 0;
        this.row = 'event';
        this.choice = null;     // 'go' or 'title'
        this.tent = null;
    }

    enter() {
        this.choice = null;
        this.lock = LOCK;
        this.dreams = 0;        // s since he has begun to talk about this event
        this.step = 9;          // s since somebody else has come onto the stage
        this.tent = new Festzelt({ early: true });
        this.tent.absent = ['dog'];
        this.tent.hum.start(this.synth);
        this.musicPlayer?.stop(); // the waltz of the title is louder than a rehearsal
        this.rehearse();
    }

    leave() {
        this.tent?.hum.stop();
        this.tent = null;
        this.musicPlayer?.stop();
    }

    /** The phone is in a pocket, or it has come out again. */
    setHidden(hidden) {
        if (hidden) this.musicPlayer?.stop();
        else this.rehearse();
    }

    /** The band goes through the song of the event. */
    rehearse() {
        const { party } = this.training.discipline;
        const track = this.musicPlayer?.getTrack?.(party) ?? this.titleTrack();
        if (!track || (this.musicPlayer?.isPlaying && this.musicPlayer.currentTrackId === track.id)) return;
        this.musicPlayer?.playTrack({ ...track, gain: (track.gain ?? 1) * REHEARSAL }, 0, { loop: true });
    }

    change(row, delta) {
        this.row = row;
        this.training.step(row, delta);
        this.synth?.playSelectSFX();
        if (row === 'event') {
            this.dreams = 0;
            this.rehearse();
        }
        if (row === 'look' || row === 'friend') this.step = 0;
    }

    finish(choice) {
        if (this.lock > 0 || this.choice) return;
        this.synth?.[choice === 'go' ? 'playConfirmSFX' : 'playSelectSFX']();
        this.choice = choice;
    }

    update(dt, input) {
        this.time += dt;
        this.dreams += dt;
        this.step += dt;
        this.lock = Math.max(0, this.lock - dt);
        const song = this.musicPlayer?.isPlaying ? this.musicPlayer : null;
        this.tent.update(dt, { heat: 0, notes: song?.getNotes() ?? null });
        snoreAlong(this.time, dt, this.synth);
        if (this.lock > 0) return;
        const { rows } = this.training;
        if (!rows.includes(this.row)) this.row = rows.at(-1);
        const at = rows.indexOf(this.row);
        for (const [key, delta] of [['ROW_UP', -1], ['ROW_DOWN', 1]]) {
            if (!input.isJustPressed(key)) continue;
            this.row = rows[(at + delta + rows.length) % rows.length];
            this.synth?.playSelectSFX();
        }
        if (input.isJustPressed('BUTTON_A')) this.change(this.row, -1);
        else if (input.isJustPressed('BUTTON_B')) this.change(this.row, 1);
        else if (input.isJustPressed('START')) this.finish('go');
        else if (input.isJustPressed('PAUSE')) this.finish('title');
    }

    // --- Where everything is --------------------------------------------------------------------

    get mats() {
        const { disciplines } = this.training;
        const left = Math.round(160 - (disciplines.length * MAT.step - (MAT.step - MAT.w)) / 2);
        return disciplines.map((discipline, i) => ({ discipline, x: left + i * MAT.step, y: MAT.y, w: MAT.w, h: MAT.h }));
    }

    /** The two little boards that change a row; the words are between them. */
    arrowsOf(row) {
        const [left, right, y] = {
            look: [NAME.x - ARROW.w - 4, NAME.x + NAME.w + 4, NAME.y - 1],
            head: [SLATE.x + 4, SLATE.x + SLATE.w - 4 - ARROW.w, SLATE.y + 63],
            friend: [SLATE.x + 4, SLATE.x + SLATE.w - 4 - ARROW.w, SLATE.y + 87]
        }[row];
        return [{ x: left, y, ...ARROW }, { x: right, y, ...ARROW }];
    }

    handleCanvasTap(vx, vy) {
        if (this.lock > 0) return true;
        const { training } = this;
        if (hits(TITLE, vx, vy)) this.finish('title');
        else if (hits(GO, vx, vy)) this.finish('go');
        const mat = this.mats.findIndex((place) => hits(place, vx, vy, 2));
        if (mat >= 0) this.change('event', mat - training.event);
        for (const row of training.rows.filter((name) => name !== 'event')) {
            const [left, right] = this.arrowsOf(row);
            const inRow = vy >= left.y - 4 && vy < left.y + ARROW.h + 4 && vx >= left.x - 4 && vx < right.x + ARROW.w + 4;
            const onStage = row === 'look' && vy > 80 && vy < 176 && vx >= left.x - 4 && vx < right.x + ARROW.w + 4;
            if (inRow || onStage) this.change(row, vx < (left.x + right.x + ARROW.w) / 2 ? -1 : 1);
        }
        return true;
    }

    controls() {
        return { mode: 'split', labels: { a: '◀', start: 'TRAIN!', b: '▶' } };
    }

    // --- What is to be seen ------------------------------------------------------------------------

    render() {
        const { ctx } = this.renderer;
        const { training, tent, time } = this;
        if (!tent) return;
        const mobile = this.isMobile();
        tent.drawBack(ctx);
        this.drawContestants(ctx);
        this.drawSlate(ctx);
        drawCoach(ctx, COACH.x, COACH.floor, time);
        if (this.dreams > 0.5) drawDream(ctx, coachOf(training.discipline).boast, 217, 73, DREAMS.boast, [COACH.x + COACH_HEAD.x + 12, COACH.floor + COACH_HEAD.y - 1], this.dreams - 0.7);
        this.drawMats(ctx);
        this.renderer.renderStatusHeader('TRAINING', 'OPENS AT 10');
        drawShelf(ctx);
        drawSign(ctx, TITLE, mobile ? '< TITLE' : 'ESC: TITLE');
        drawSign(ctx, GO, mobile ? 'TRAIN!' : 'SPACE: TRAIN!', { kind: 'go', hot: flip(time, 3) === 0, font: 'bold 8px monospace' });
    }

    /** On a rope across the stage, with pegs. */
    drawMats(ctx) {
        const { training, time } = this;
        const { mats } = this;
        const [from, to] = [mats[0].x - 12, mats.at(-1).x + MAT.w + 12];
        for (let x = from; x < to; x++) box(ctx, x % 3 ? [6, 5, 3] : [4, 3, 1], x, 27 + Math.round(Math.sin(((x - from) / (to - from)) * Math.PI) * 3), 1, 1);
        mats.forEach(({ discipline, x, y }, i) => {
            const chosen = i === training.event;
            const swing = chosen && this.row === 'event' ? flip(time, 2) : 0;
            drawMat(ctx, x, y + swing, MAT.w, MAT.h, chosen ? 'hot' : 'plain');
            const { icon } = coachOf(discipline);
            drawIcon(ctx, icon, x + ((MAT.w - icon[0].length) >> 1), y + 3 + swing);
            ctx.font = '6px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = chosen ? '#000000' : rgb([1, 2, 5]);
            drawText(ctx, discipline.short, x + ((MAT.w + 1) >> 1), y + 26 + swing, MAT.w - 4);
            ctx.textAlign = 'left';
            box(ctx, '#000000', x + 12, y - 5 + swing, 5, 8);
            box(ctx, [6, 4, 1], x + 13, y - 4 + swing, 3, 6);
        });
    }

    drawContestants(ctx) {
        const { training, time, step } = this;
        const walks = Math.round(Math.max(0, 1 - step / 0.25) * 26); // in from the side
        const people = training.withFriend ? [[training.lookId, STAND.x - 22], [training.friendId, STAND.x + 22]] : [[training.lookId, STAND.x]];
        people.forEach(([id, x], i) => {
            const look = getLook(id);
            const stance = stanceAt(training.promille, time + i * 0.7);
            drawAura(ctx, look, x + walks, STAND.y, time);
            drawFrontFigure(ctx, look, x + walks, STAND.y, { ...stance, sway: Math.max(-3, Math.min(3, stance.sway ?? 0)) });
        });
        const names = people.map(([id]) => getLook(id).name).join(' & ');
        this.drawArrows(ctx, 'look');
        board(ctx, NAME.x, NAME.y, NAME.w, NAME.h);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = this.row === 'look' ? '#FFFFFF' : rgb([7, 6, 1]);
        drawText(ctx, names, STAND.x + 1, NAME.y + 9, NAME.w - 3);
        ctx.restore();
    }

    drawArrows(ctx, row) {
        const hot = this.row === row && flip(this.time, 3) === 0;
        this.arrowsOf(row).forEach((place, i) => drawSign(ctx, place, i ? '>' : '<', { hot, font: 'bold 8px monospace', base: 10 }));
    }

    drawSlate(ctx) {
        const { x, y, w, h } = SLATE;
        const { training } = this;
        const { discipline } = training;
        const { metric } = discipline;
        const tall = training.takesFriend ? h : h - 22;
        board(ctx, x, y, w, tall);
        chalkDust(ctx, x, y, w, tall);
        const write = (text, dx, dy, colour, font = '7px monospace', align = 'left', wide = w - 8) => {
            ctx.font = font;
            ctx.textAlign = align;
            ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
            drawText(ctx, text, x + dx, y + dy, wide);
        };
        ctx.save();
        write(discipline.name, w / 2, 11, '#FFFFFF', 'bold 8px monospace', 'center');
        chalkLine(ctx, x + 5, y + 15, w - 10, [7, 6, 1]);
        const best = training.bestOf();
        const record = this.records.get(discipline);
        const line = (label, value, dy, colour) => {
            write(label, 5, dy, [5, 5, 5]);
            write(value, w - 5, dy, colour, 'bold 7px monospace', 'right', 48);
        };
        line('RECORD', record ? formatValue(metric, record.value, { gap: true }) : '-', 25, [5, 5, 5]);
        line('YOUR BEST', best ? formatValue(metric, best.value, { gap: true }) : 'NONE', 35, best ? [7, 6, 1] : [4, 4, 4]);
        const tries = training.triesOf(); // strokes of chalk, as high as they were good
        chalkLine(ctx, x + 5, y + 50, w - 10, [3, 3, 3]);
        tries.forEach(({ score }, i) => box(ctx, i === tries.length - 1 ? '#FFFFFF' : [4, 4, 4], x + 7 + i * 8, y + 50 - Math.max(1, Math.round(score)), 5, Math.max(1, Math.round(score))));
        if (!tries.length) write('NOT TRIED TODAY', w / 2, 47, [3, 3, 3], '6px monospace', 'center');

        const pick = (row, label, value) => {
            const [left] = this.arrowsOf(row);
            const on = this.row === row;
            write(label, w / 2, left.y - y - 2, [5, 5, 5], '6px monospace', 'center');
            write(value, w / 2, left.y - y + 9, on ? '#FFFFFF' : [7, 6, 1], 'bold 7px monospace', 'center', w - 40);
            this.drawArrows(ctx, row);
        };
        pick('head', `HEAD: ${training.promille.toFixed(1)} BAC`, HEADS[training.head].name);
        if (training.takesFriend) {
            const friend = getLook(training.friendId).name;
            const alone = discipline.duel ? discipline.opponent.name : 'NOBODY';
            pick('friend', discipline.duel ? 'AGAINST' : 'WITH', training.withFriend ? friend : alone);
        }
        ctx.restore();
    }
}
