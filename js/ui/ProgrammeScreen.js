import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { HEADER, box, chalkDust, chalkLine, drawShelf, drawSign, drawWall, piece } from '../render/woodwork.js';
import { KINDS } from '../core/Programme.js';
import { getLook } from '../shared/athlete/looks.js';
import { board } from '../shared/Hud.js';
import { setKidsDay } from '../shared/kids/day.js';
import { drawCaller } from '../shared/inn/callers.js';
import { drawFlyUpClose } from '../shared/inn/fly.js';
import { drawMat, drawPrint } from '../shared/inn/paper.js';
import { playBuzz, playChalk, playDeal, playHang, playStamp } from '../shared/inn/sounds.js';
import { drawn } from '../render/phases.js';
import { CHALK, drawIcon } from '../shared/training/icons.js';
import { coachOf } from '../shared/training/PracticeCard.js';
import { stamp } from '../shared/tent/pixelMaps.js';
import { bustOf } from './photos.js';
import { drawTeam } from './wings.js';

const LOCK = 0.4;               // s: the tap that has opened this shall not start anything
const SLATE = { x: 12, y: 55, w: 296, h: 114 };
export const SIGNS = [[17, 71], [92, 71], [167, 71], [242, 60]].map(([x, w]) => ({ x, y: 60, w, h: 20 })); // as wide as what is on them
const MAT = { x: 17, y: 88, w: 36, h: 47, step: 42 };
const ROPES = [129, 305];
const BACK = { x: 8, y: 181, w: 84, h: 16 };
const GO = { x: 102, y: 181, w: 116, h: 16 };
const AGAIN = { x: 228, y: 181, w: 84, h: 16 };
const HOST = 138;               // his left edge
const MUGS = { x: 13, y: 43, step: 14 }; // the first one, and the shelf below it

/** How the slate comes down, once the blinds are open: so many pixels too high, twelve pictures a second. */
const BLINDS = 0.3;
const FALLS = [150, 118, 78, 30, -4, 3, -1];
const FALL = BLINDS + FALLS.length / 12;
const DEAL = 1 / 12;            // s from one mat to the next
const DUCKS = 0.16;             // s that he is gone when he has something new to say

/** What the fly does, in seconds after the slate hangs: a way, and where she sits until the next one. */
const WAY = 0.7;
const SITS = 0.45;
const DOOR = [326, 34];         // where she comes in

export const NAMES = { short: 'SHORT FEAST', whole: 'WHOLE FEAST', own: 'YOUR CHOICE', kids: 'KIDS\' DAY' };
/** What the innkeeper says to it, a line at a time. */
export const SAYS = {
    short: ['THE FLY DECIDES. SHE IS HONEST.', 'A QUICK ONE? THEY ALL SAY THAT.', 'THE FLY HAS NEVER BEEN BRIBED.'],
    whole: ['ALL OF IT? WAKE THE DOCTOR!', 'I WILL ORDER A SECOND CART.', 'TELL YOUR WIFE. OR DO NOT.'],
    own: ['FUSSY EATERS, ARE WE?', 'WHAT WILL IT BE, THEN?', 'AS YOU LIKE. IT IS YOUR HEAD.'],
    kids: ['POP FOR ALL! DIETER IS CRYING.', 'WELL. IT IS RED, AND IT FIZZES.', 'THE LITTLE ONES WIN ANYWAY.'],
    again: ['SHE HATES BEING ASKED TWICE.', 'NOW SHE IS OFFENDED.', 'ASK HER NICELY.'],
    nothing: ['NOTHING? THEN I AM CLOSING.'],
    less: ['BEDTIME COMES EARLY TODAY?', 'AS YOU LIKE. MORE POP FOR ME.']
};

const flip = (time, pace) => Math.floor(time * pace) % 2;
const hits = ({ x, y, w, h }, vx, vy, room = 2) => vx >= x - room && vx < x + w + room && vy >= y - room && vy < y + h + room;

const STONE = ['.kkkkkkkk...', 'kGSSSSSSkkk.', 'kGggggggkSSk', 'kccccccckkSk', 'kccccccck.kk', 'kccccccck.kk', 'kccccccckkSk', 'kccccccckSk.', 'kccccccckk..', 'kGSSSSSgk...', 'kkkkkkkkk...'];
const EMPTY = STONE.map((row) => row.replace(/c/g, 'S'));
/** The shelf of the regulars: a stone mug for everybody who has signed up, in the colours of who pays for it. */
function drawMugs(ctx, players, time) {
    const w = MUGS.step * 8 + 1;
    piece(ctx, 'mug shelf', MUGS.x - 3, MUGS.y, w + 4, 7, (sheet) => {
        box(sheet, '#000000', 0, 0, w + 4, 4);
        box(sheet, [6, 4, 1], 1, 1, w + 2, 1);
        box(sheet, [4, 2, 0], 1, 2, w + 2, 1);
        for (const x of [9, w - 9]) {
            box(sheet, '#000000', x, 4, 5, 3);
            box(sheet, [4, 2, 0], x + 1, 4, 3, 2);
        }
    });
    for (let i = 0; i < 8; i++) {
        const player = players[i];
        const x = MUGS.x + i * MUGS.step;
        const hop = player && Math.floor(time * 2) % 16 === i * 2 ? 1 : 0; // one after the other cannot wait
        stamp(ctx, player ? STONE : EMPTY, x, MUGS.y - STONE.length + 1 - hop, {
            k: '#000000', S: rgb(player ? [5, 5, 5] : [2, 1, 1]), G: rgb(player ? [7, 7, 7] : [2, 1, 1]), g: rgb(player ? [3, 3, 4] : [1, 0, 0]), c: player?.sponsor?.ui_accent ?? '#FFDB00'
        });
        if (!player) continue;
        ctx.save();
        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#000000';
        drawText(ctx, String(i + 1), x + 3, MUGS.y - 2 - hop);
        ctx.restore();
    }
}

/**
 * After the sign-up: the innkeeper hangs up the slate with what there is today. Four signs, and below them
 * a beer mat for every event that is played; the others are only drawn in chalk. For the short feast a
 * fly decides, by sitting down. core/Programme.js knows what has been chosen.
 */
export default class ProgrammeScreen {
    /** `tune`: what is playing at the desk, { track, beat }. */
    constructor({ renderer, synth, musicPlayer, programme, isMobile, tune = () => null }) {
        Object.assign(this, { renderer, synth, musicPlayer, programme, isMobile, tune });
        this.players = [];
        this.time = 0;
        this.choice = null;     // 'go' or 'back'
        this.events = [];       // what is to be played, once it is 'go'
    }

    enter(players) {
        this.players = players;
        this.programme.open();
        setKidsDay(this.programme.kind === 'kids');
        this.choice = null;
        this.lock = LOCK;
        this.time = 0;
        this.row = 'kind';
        this.cursor = 0;
        this.fly = -FALL - 0.4; // s since she has come in; first the slate, then he, then she
        this.sat = 0;           // how many of her mats are on the slate
        this.put = {};          // when a mat has been put down, by event
        this.lines = Math.floor(Math.random() * 3);
        this.say(this.programme.kind, FALL);
        playHang(this.synth, BLINDS + FALLS.indexOf(-4) / 12);
        this.play();
    }

    leave() {
        this.musicPlayer?.stop();
    }

    play() {
        const { track, beat = 0 } = this.tune() ?? {};
        if (track) this.musicPlayer?.playTrack(track, 0, { loop: true, startAtBeat: beat });
    }

    /** The phone is in a pocket, or it has come out again. */
    setHidden(hidden) {
        if (hidden) this.musicPlayer?.stop();
        else this.play();
    }

    say(what, delay = DUCKS) {
        this.said = SAYS[what][this.lines++ % SAYS[what].length];
        this.saidAt = this.time + delay;
    }

    // --- What they do ------------------------------------------------------------------------------

    /** Can she be asked again? */
    get asks() { return this.programme.kind === 'short'; }
    /** Is it up to them what is on the slate? */
    get chooses() { return ['own', 'kids'].includes(this.programme.kind); }
    get rows() { return this.programme.kind === 'whole' ? ['kind'] : ['kind', 'more', 'go']; }

    choose(kind) {
        const { programme } = this;
        if (kind === programme.kind) return;
        this.sitDown();
        const before = new Set(programme.events);
        programme.choose(kind);
        setKidsDay(kind === 'kids'); // from now on everybody in here minds their language
        this.cursor = Math.max(0, Math.min(this.cursor, programme.disciplines.length - 1));
        this.synth?.playSelectSFX();
        playDeal(this.synth, this.mark(before));
        this.say(kind);
        this.row = 'kind';
    }

    toggle(index) {
        const { programme } = this;
        const discipline = programme.disciplines[index];
        if (!discipline) return;
        this.sitDown();
        const was = programme.kind;
        const before = new Set(programme.events);
        programme.toggle(discipline);
        this.mark(before);
        this.cursor = index;
        if (programme.has(discipline)) playStamp(this.synth);
        else this.synth?.playSelectSFX();
        if (was === 'kids') this.say(programme.events.length ? 'less' : 'nothing');
        else if (was !== 'own') this.say('own');
    }

    /** Whatever was not there before is being put down just now, one after the other: how many that are. */
    mark(before) {
        const fresh = this.programme.events.filter((event) => !before.has(event));
        fresh.forEach(({ id }, i) => { this.put[id] = this.time + i * DEAL; });
        return fresh.length;
    }

    askAgain() {
        this.programme.draw();
        this.sat = 0;
        this.fly = -0.35;
        this.synth?.playSelectSFX();
        this.say('again');
    }

    /** Somebody is quicker than the fly: both mats are down. */
    sitDown() {
        this.fly = Math.max(this.fly, 2 * (WAY + SITS));
        this.sat = this.programme.drawn.length;
    }

    finish(choice) {
        if (this.lock > 0 || this.choice) return;
        if (choice === 'go') {
            const events = this.programme.settle();
            if (!events) {
                this.synth?.playSelectSFX();
                this.say('nothing');
                return;
            }
            this.events = events;
        }
        this.synth?.[choice === 'go' ? 'playConfirmSFX' : 'playSelectSFX']();
        this.choice = choice;
    }

    update(dt, input) {
        this.time += dt;
        this.lock = Math.max(0, this.lock - dt);
        if (this.asks) this.flyAbout(dt);
        if (this.lock > 0 || this.choice) return;
        const { rows } = this;
        const at = Math.max(0, rows.indexOf(this.row));
        for (const [key, delta] of [['ROW_UP', -1], ['ROW_DOWN', 1]]) {
            if (!input.isJustPressed(key) || !rows[at + delta]) continue;
            this.row = rows[at + delta];
            this.synth?.playSelectSFX();
        }
        const delta = input.isJustPressed('BUTTON_B') - input.isJustPressed('BUTTON_A');
        if (delta) this.step(delta);
        else if (input.isJustPressed('START')) this.press();
        else if (input.isJustPressed('PAUSE')) this.finish('back');
    }

    step(delta) {
        const { programme } = this;
        const wrap = (value, length) => (value + delta + length) % length;
        if (this.row === 'more' && this.chooses) {
            this.cursor = wrap(this.cursor, programme.disciplines.length);
            this.synth?.playSelectSFX();
        } else this.choose(KINDS[wrap(KINDS.indexOf(programme.kind), KINDS.length)]);
    }

    press() {
        if (this.row !== 'more') this.finish('go');
        else if (this.asks) this.askAgain();
        else this.toggle(this.cursor);
    }

    /** She flies, she sits down, and a mat comes under her. */
    flyAbout(dt) {
        const before = this.fly;
        this.fly += dt;
        const passes = (moment) => before < moment && this.fly >= moment;
        this.programme.drawn.forEach((id, i) => {
            const starts = i * (WAY + SITS);
            if (passes(starts)) playBuzz(this.synth, i ? this.panOf(this.programme.drawn[i - 1]) : 1, this.panOf(id), WAY);
            if (this.sat > i || this.fly < starts + WAY) return;
            this.sat = i + 1;
            this.put[id] = this.time;
            playStamp(this.synth);
            if (this.sat === this.programme.drawn.length) playChalk(this.synth, 0.25, 0.35);
        });
    }

    // --- Where everything is ----------------------------------------------------------------------

    indexOf(id) { return this.programme.disciplines.findIndex((discipline) => discipline.id === id); }
    panOf(id) { return (this.matAt(this.indexOf(id)).x + MAT.w / 2 - 160) / 200; }
    matAt(index) {
        const wide = this.programme.disciplines.length * MAT.step - (MAT.step - MAT.w);
        return { x: Math.round(160 - wide / 2) + index * MAT.step, y: MAT.y, w: MAT.w, h: MAT.h };
    }

    handleCanvasTap(vx, vy) {
        if (this.lock > 0) return true;
        const sign = SIGNS.findIndex((place) => hits(place, vx, vy, 1));
        const mat = this.programme.disciplines.findIndex((_, i) => hits(this.matAt(i), vx, vy));
        if (hits(BACK, vx, vy, 4)) this.finish('back');
        else if (hits(GO, vx, vy, 4)) this.finish('go');
        else if (this.asks && hits(AGAIN, vx, vy, 4)) this.askAgain();
        else if (sign >= 0) this.choose(KINDS[sign]);
        else if (mat >= 0) this.toggle(mat);
        return true;
    }

    controls() {
        return { mode: 'split', labels: { a: '◀', start: 'START!', b: '▶' } };
    }

    // --- What is to be seen ---------------------------------------------------------------------------

    render() {
        const { ctx } = this.renderer;
        const { players, time } = this;
        const high = time < BLINDS ? FALLS[0] : FALLS[Math.floor((time - BLINDS) * 12)] ?? 0;
        drawWall(ctx);
        drawTeam(ctx, { players, bust: (player) => bustOf(getLook(player.look)), beat: Math.floor(time * 2), time });
        drawMugs(ctx, players, time);
        this.drawRopes(ctx, high);
        const age = time - this.saidAt;
        const hides = age < 0 ? Math.min(1, (age + DUCKS) / (DUCKS / 2)) : Math.max(0, 1 - age * 9);
        if (time > FALL - DUCKS) drawCaller(ctx, { who: 'host', says: this.said }, HOST, SLATE.y - 3 + Math.round(hides * 30), Math.max(0, age), 312);
        ctx.save();
        ctx.translate(0, -high);
        this.drawSlate(ctx);
        ctx.restore();
        if (this.asks) this.drawFly(ctx);
        this.renderer.renderStatusHeader('WHAT WILL IT BE?', `${players.length} ${players.length === 1 ? 'IS' : 'ARE'} THIRSTY`);
        this.drawFooter(ctx);
    }

    drawRopes(ctx, high) {
        for (const x of ROPES) {
            for (let y = HEADER; y < SLATE.y - high; y++) box(ctx, (y + high) % 3 ? [6, 5, 3] : [4, 3, 1], x + (Math.floor((y + high) / 3) % 2), y, 2, 1);
        }
    }

    drawSlate(ctx) {
        const { x, y, w, h } = SLATE;
        const { programme } = this;
        board(ctx, x, y, w, h);
        chalkDust(ctx, x, y, w, h);
        KINDS.forEach((kind, i) => {
            drawSign(ctx, SIGNS[i], NAMES[kind], { hot: kind === programme.kind, font: 'bold 8px monospace', base: 13 });
        });
        programme.disciplines.forEach((discipline, i) => this.drawEvent(ctx, discipline, i));
        chalkLine(ctx, x + 6, MAT.y + MAT.h + 4, w - 12, [3, 3, 3]);
        const [line, hint] = this.words();
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = rgb([7, 6, 1]);
        drawText(ctx, line, 160, MAT.y + MAT.h + 16);
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([5, 5, 5]);
        drawText(ctx, hint, 160, MAT.y + MAT.h + 28, w - 10);
        ctx.restore();
    }

    /** Is its mat on the slate? The fly takes her time. */
    lies(discipline) {
        const { programme, sat } = this;
        const turn = this.asks ? programme.drawn.indexOf(discipline.id) : -1;
        return turn >= 0 ? sat > turn : programme.has(discipline);
    }

    drawEvent(ctx, discipline, i) {
        const { programme, row, time } = this;
        const place = this.matAt(i);
        const { x, y, w, h } = place;
        const since = time - (this.put[discipline.id] ?? -9);
        const lies = this.lies(discipline) && since >= 0;
        const marked = this.chooses && row === 'more' && i === this.cursor;
        const top = y - (lies && since < DEAL ? 3 : 0);
        const { icon } = coachOf(discipline);
        if (lies) drawMat(ctx, x, top, w, h, marked ? 'hot' : 'plain');
        else if (marked) for (const [dx, dy, ww, hh] of [[0, 0, w, 1], [0, h - 1, w, 1], [0, 0, 1, h], [w - 1, 0, 1, h]]) box(ctx, [7, 6, 1], x + dx, y + dy, ww, hh);
        drawIcon(ctx, icon, x + ((w - (icon[0]?.length ?? 0)) >> 1), top + 6, lies ? undefined : CHALK);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '6px monospace';
        ctx.fillStyle = lies ? rgb(marked ? [0, 0, 0] : [1, 2, 5]) : rgb([4, 4, 4]);
        discipline.name.replace(/^THE /, '').split(' ').forEach((word, n) => drawText(ctx, word, x + (w >> 1) + 1, top + 33 + n * 8, w - 4));
        ctx.restore();
        if (!lies || !programme.isFinale(discipline)) return;
        box(ctx, [7, 7, 5], x + w - 13, top - 4, 16, 11); // a slip of paper: this one counts more
        drawPrint(ctx, `x${discipline.counts}`, x + w - 13, top - 4);
    }

    /** What it is, how long it takes, and what can be done about it. */
    words() {
        const { programme, isMobile, row } = this;
        const { events, kind } = programme;
        if (this.asks && this.sat < programme.drawn.length) return ['...', 'WHERE THE FLY SITS DOWN, WE PLAY.'];
        const line = !events.length ? 'NOTHING AT ALL' : `${events.length} ${events.length === 1 ? 'EVENT' : 'EVENTS'}, ABOUT ${programme.minutes(this.players.length)} MINUTES`;
        if (this.chooses && row === 'kind' && kind === 'kids') return [line, 'RASPBERRY POP IN EVERY MUG. MRS. HUBER HAS SAID SO.'];
        if (this.chooses && isMobile()) return [line, events.length ? 'TAP A MAT TO TAKE IT AWAY, OR TO PUT IT BACK.' : 'TAP WHAT YOU WANT TO PLAY.'];
        if (this.chooses) return [line, row === 'more' ? 'SPACE: PUT IT DOWN, OR AWAY. ARROW DOWN: ENOUGH.' : 'ARROW DOWN: TO THE MATS. OR CLICK ON THEM.'];
        return [line, kind === 'whole' ? 'EVERYTHING THERE IS. THE LAST ONE COUNTS DOUBLE.' : 'TWO FROM THE FLY, AND THE FINALE. IT COUNTS DOUBLE.'];
    }

    drawFly(ctx) {
        const { drawn: ids } = this.programme;
        if (this.fly < 0 || !ids.length) return;
        const leg = Math.min(ids.length - 1, Math.floor(this.fly / (WAY + SITS)));
        const seat = (id) => { const { x, y, w } = this.matAt(this.indexOf(id)); return [x + w - 9, y + 11]; };
        const to = seat(ids[leg]);
        const from = leg ? seat(ids[leg - 1]) : DOOR;
        const p = Math.min(1, (this.fly - leg * (WAY + SITS)) / WAY);
        if (p >= 1) {
            drawFlyUpClose(ctx, ...to, { rubs: this.time % 2.3 < 1.3, time: this.time });
            return;
        }
        const at = (q) => [ // in loops, as they do
            Math.round(from[0] + (to[0] - from[0]) * q + Math.sin(q * 11) * 12 * (1 - q)),
            Math.round(from[1] + (to[1] - from[1]) * q - Math.sin(q * Math.PI) * 14 + Math.sin(q * 15) * 9 * (1 - q))
        ];
        const q = drawn(p * WAY, 24) / WAY;
        for (let i = 2; i < 13; i++) if (q - i * 0.028 > 0) box(ctx, i < 8 ? [6, 6, 6] : [4, 4, 4], ...at(q - i * 0.028).map((v, k) => v - k * 3), 1, 1); // as in the funny papers
        drawFlyUpClose(ctx, ...at(q), { left: to[0] < from[0], wings: true, lit: true, time: this.time });
    }

    drawFooter(ctx) {
        const { row, time, programme } = this;
        const mobile = this.isMobile();
        drawShelf(ctx);
        drawSign(ctx, BACK, mobile ? '< SIGN-UP' : 'ESC: SIGN-UP');
        const ready = programme.events.length > 0;
        drawSign(ctx, GO, mobile || row === 'more' ? 'START!' : 'SPACE: START!', { kind: ready ? 'go' : 'off', hot: ready && row !== 'more' && flip(time, 3) === 0, font: 'bold 8px monospace' });
        if (this.asks) drawSign(ctx, AGAIN, mobile ? 'ASK HER AGAIN' : row === 'more' ? 'SPACE: AGAIN!' : 'DOWN: ASK AGAIN', { hot: row === 'more' && flip(time, 3) === 0 });
    }
}
