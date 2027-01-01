import Meter, { GRADES, gradeOf, rateOf } from '../core/Meter.js';
import { rgb } from '../render/palette.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { view } from '../render/view.js';
import { box, drawShelf, drawSign, drawWall } from '../render/woodwork.js';
import { board, drawActionButtons } from '../shared/Hud.js';
import { INK, RED_INK, drawNote, drawRing } from '../shared/inn/paper.js';
import { playStamp } from '../shared/inn/sounds.js';
import { bubble } from '../shared/tent/pixelMaps.js';
import { playCowbell } from '../disciplines/finger-pull/sounds.js';
import { INSPECTOR, drawClipboard, drawInspector } from './check/inspector.js';
import { canWrite, deviceOf, reportOf } from './check/report.js';
import { closeReport, isReportOpen, openReport } from './check/reportSheet.js';
import { SCENES } from './check/scenes.js';

const LOCK = 0.5;                // s: the tap that has opened this shall not start anything
const FORM = { x: 66, y: 29, w: 240, h: 125 };
const ROW = { x: 76, y: 58, step: 10, right: 296 };
const INKPAD = { right: 290, y: 130, h: 19 }; // where the stamp lands
const DESK = { x: 22, y: 178 - INSPECTOR.h };
const BACK = { x: 8, y: 181, w: 84, h: 16 };
const GO = { x: 102, y: 181, w: 116, h: 16 };
const AGAIN = { x: 228, y: 181, w: 84, h: 16 };
const PLATE = { x: 50, y: 183, w: 262, h: 12 };
const STOP = { x: 280, y: 182, w: 32, h: 14 };
const THUMBS = { gives: 9, nods: 0.9 };  // s to find both barrels, and that he then takes to write it down
const EAR = { gives: 14, every: 2.6 };
const SETTLES = 3;               // pictures at the beginning of a scene that do not count: it is only being painted
const WRITES = 0.14;             // s for a line of the form
const flip = (time, pace) => Math.floor(time * pace) % 2;
const hits = ({ x, y, w, h }, vx, vy, room = 4) => vx >= x - room && vx < x + w + room && vy >= y - room && vy < y + h + room;

const WORDS = { smooth: 'SMOOTH', fine: 'FINE', limps: 'LIMPS', stuck: 'STUCK' };
const INKS = { smooth: rgb([0, 3, 1]), fine: rgb([0, 3, 1]), limps: rgb([6, 3, 0]), stuck: RED_INK };
/** What he thinks of the whole, by the worst that he has seen; and what the stamp says. */
export const VERDICTS = {
    smooth: { stamp: 'APPROVED', says: 'I HAVE FOUND NOTHING. SUSPICIOUS.' },
    fine: { stamp: 'APPROVED', says: 'I HAVE SEEN WORSE. IN THE LOWER VILLAGE.' },
    limps: { stamp: 'IT LIMPS', says: 'IT LIMPS. BUT IT LIMPS IN THE RIGHT DIRECTION.' },
    stuck: { stamp: 'TO BED', says: 'THIS DEVICE NEEDS A LIE-DOWN. SO DO I.' }
};
export const SAYS = {
    ask: 'DO NOT MIND ME. I DO NOT DRINK ON DUTY.', thumbs: 'BOTH BARRELS. AT ONCE, PLEASE.', both: 'TWO THUMBS. PRESENT.', one: 'ONE THUMB. I SEE.', none: 'NO THUMBS. NOTED.',
    ear: 'I SHALL NOW RING A COWBELL.', muted: 'YOUR SOUND IS OFF. TOP RIGHT.', stopped: 'AN INTERRUPTION. IN TRIPLICATE.'
};

/**
 * The man from the testing office: is this device fit for a feast? Two thumbs, one ear, and then he sees for himself
 * how the scenes run in which there is the most to do. In the end there is a form with a stamp on it, and a text to
 * copy for whoever has to find out why something does not run (check/report.js). He sends nothing anywhere.
 *
 * To be found at the lower right of the start screen, or with `?check` behind the address.
 */
export default class CheckScreen {
    /** `app`: he looks at everything, so he gets the keys. */
    constructor(app, { storage = null, scenes = SCENES } = {}) {
        this.app = app;
        this.storage = storage;
        this.program = scenes;
        this.time = 0;
        this.step = 'ask';       // 'ask', 'thumbs', 'ear', 'scene', 'form'
        this.stage = null;       // what is being looked at
        this.wantsExit = false;
    }

    get renderer() { return this.app.renderer; }
    get synth() { return this.app.synth; }
    get isMobile() { return this.app.input.isMobileMode(); }

    enter() {
        this.app.musicPlayer.stop();
        this.app.loop.onFrame = (interval, work) => this.measure(interval, work);
        this.wantsExit = false;
        this.begin('ask');
        this.forget();
    }

    leave() {
        closeReport();
        this.clearStage();
        this.app.loop.onFrame = null;
    }

    forget() {
        this.thumbs = null;
        this.ear = null;
        this.scenes = [];
        this.away = 0;
        this.says = SAYS.ask;
    }

    begin(step) {
        this.step = step;
        this.time = 0;
        this.lock = LOCK;
    }

    // --- What he does ------------------------------------------------------------------------------

    /** The next question, or the next scene. */
    next() {
        if (this.step === 'ask' || this.step === 'form') {
            this.forget();
            this.begin('thumbs');
            this.says = SAYS.thumbs;
        } else if (this.step === 'thumbs') {
            this.begin('ear');
            this.rings = 0.6;
            this.says = this.synth.getMuted() ? SAYS.muted : SAYS.ear;
        } else if (this.step === 'ear') {
            this.openScene(0);
        } else if (this.scenes.length < this.program.length) {
            this.openScene(this.scenes.length);
        } else {
            this.begin('form');
            this.says = VERDICTS[this.grade].says;
            playStamp(this.synth, this.writtenAt);
        }
    }

    openScene(index) {
        this.clearStage();
        const { app } = this;
        const began = performance.now();
        this.scene = this.program[index];
        this.stage = this.scene.open(app);
        this.stage.render();
        this.opened = performance.now() - began;
        app.transition.start();
        this.begin('scene');
        this.says = this.scene.says;
        this.meter = new Meter();
        this.settling = SETTLES;
        this.music = { ...app.musicPlayer.made };
    }

    closeScene() {
        const { made } = this.app.musicPlayer;
        const music = Object.fromEntries(Object.keys(made).map((key) => [key, made[key] - this.music[key]]));
        this.scenes.push({ id: this.scene.id, name: this.scene.name, opened: this.opened, result: this.meter.result, music });
        this.clearStage();
        this.next();
    }

    clearStage() {
        if (!this.stage) return;
        this.stage.close();
        this.stage = null;
        this.app.musicPlayer.stop();
    }

    measure(interval, work) {
        if (this.step !== 'scene' || this.time === 0) return;
        if (this.settling > 0) this.settling--;
        else this.meter.add(interval, work);
    }

    /** Somebody has looked at something else: this scene once more, from the beginning. */
    setHidden(hidden) {
        if (this.step !== 'scene') return;
        if (hidden) {
            this.away++;
            this.clearStage();
        } else this.openScene(this.scenes.length);
    }

    stop() {
        this.clearStage();
        this.forget();
        this.begin('ask');
        this.says = SAYS.stopped;
        this.synth.playSelectSFX();
    }

    get rate() { return rateOf(this.scenes.map(({ result }) => result)); }
    get grades() { return this.scenes.map(({ result }) => gradeOf(result, this.rate)); }
    /** The worst of them. */
    get grade() { return GRADES[Math.max(...this.grades.map((grade) => GRADES.indexOf(grade)))]; }
    /** From here on the whole form is filled in. */
    get writtenAt() { return 0.4 + (this.program.length + 2) * WRITES; }

    get report() {
        const { app, thumbs, ear, scenes, away } = this;
        return reportOf({
            version: app.version, now: new Date(), thumbs, ear, scenes, away,
            device: deviceOf(window, { renderer: app.renderer, synth: app.synth, loadedAt: app.loadedAt, storage: canWrite(this.storage), cellar: app.cellar })
        });
    }

    update(dt, input) {
        if (isReportOpen()) return;
        this.time += dt;
        this.lock = Math.max(0, this.lock - dt);
        if (this.step === 'scene') return this.watch(dt, input);
        if (this.step === 'thumbs') return this.askThumbs(input);
        if (this.step === 'ear') return this.askEar(input);
        if (this.lock > 0) return;
        if (input.isJustPressed('START')) this.press('go');
        else if (input.isJustPressed('PAUSE') || input.isJustPressed('BUTTON_A')) this.press('back');
        else if (this.step === 'form' && input.isJustPressed('BUTTON_B')) this.press('again');
    }

    press(sign) {
        if (this.lock > 0) return;
        this.synth.playConfirmSFX();
        if (sign === 'back') this.wantsExit = true;
        else if (sign === 'go' && this.step === 'form') openReport(this.report);
        else this.next();
    }

    askThumbs(input) {
        if (input.isJustPressed('PAUSE')) return this.stop();
        const [a, b] = ['BUTTON_A', 'BUTTON_B'].map((button) => input.isPressed(button));
        this.pressed = { a, b };
        if (this.thumbs) {
            if (this.time - this.answered > THUMBS.nods && !a && !b) this.next(); // and both are let go
            return;
        }
        if (this.time < 0.3) this.some = false;
        else if (a || b) this.some = true;
        const late = this.time > THUMBS.gives;
        if (!(a && b) && !late) return;
        this.thumbs = a && b ? 'both' : this.some ? 'one' : 'none';
        this.answered = this.time;
        this.says = SAYS[this.thumbs];
        this.synth[this.thumbs === 'both' ? 'playConfirmSFX' : 'playSelectSFX']();
    }

    askEar(input) {
        if (input.isJustPressed('PAUSE')) return this.stop();
        if (this.time >= this.rings) {
            playCowbell(this.synth);
            this.rings += EAR.every;
        }
        if (this.time < 1) return; // first listen
        const [no, yes] = ['BUTTON_A', 'BUTTON_B'].map((button) => input.isJustPressed(button));
        if (no !== yes) {
            this.ear = yes ? 'yes' : 'no';
            this.synth.playSelectSFX();
        }
        if (this.ear || this.time > EAR.gives) this.next();
    }

    watch(dt, input) {
        if (!this.stage) return; // the phone is in a pocket
        if (input.isJustPressed('PAUSE')) return this.stop();
        this.stage.update(dt);
        if (this.time >= this.scene.seconds) this.closeScene();
    }

    handleCanvasTap(vx, vy) {
        if (this.step === 'thumbs' || this.step === 'ear') return false; // that is what the barrels are for
        if (this.step === 'scene') {
            if (hits(STOP, vx, vy)) this.stop();
            return true;
        }
        const sign = hits(BACK, vx, vy) ? 'back' : hits(GO, vx, vy) ? 'go' : this.step === 'form' && hits(AGAIN, vx, vy) ? 'again' : null;
        if (sign) this.press(sign);
        return true;
    }

    controls() {
        const { step } = this;
        if (step === 'thumbs') return { mode: 'two', labels: { a: 'A', start: '—', b: 'B' } };
        if (step === 'ear') return { mode: 'split', labels: { a: 'NOTHING', start: '—', b: 'HEARD IT' } };
        if (step === 'scene') return { mode: 'start', labels: { a: '—', start: 'HANDS OFF', b: '—', startDim: true } };
        return { mode: 'start', labels: step === 'form' ? { a: 'TITLE', start: 'REPORT', b: 'AGAIN' } : { a: 'NOT NOW', start: 'GO AHEAD', b: '—' } };
    }

    // --- What is to be seen ---------------------------------------------------------------------------

    render() {
        const { ctx } = this.renderer;
        const { step } = this;
        if (step === 'scene') {
            ctx.save();
            this.stage?.render();
            ctx.restore();
            this.drawPlate(ctx);
            return;
        }
        drawWall(ctx);
        if (step === 'thumbs' || step === 'ear') this.drawQuestion(ctx);
        else this.drawForm(ctx);
        this.renderer.renderStatusHeader('THE TESTING OFFICE', 'FORM 7B');
    }

    /** While he looks on: how far it is. */
    drawPlate(ctx) {
        const { scene, scenes, time, says } = this;
        const { x, y, w, h } = PLATE;
        const inspector = { x: view.left + 12, y: 200 - 32 };
        drawInspector(ctx, inspector.x, inspector.y, { time, look: 1, writes: time > 2.4, talks: time < 1.4 });
        if (time > 0.3 && time < 2.4) bubble(ctx, says, inspector.x + 34, 166);
        board(ctx, x, y, w, h);
        box(ctx, [1, 3, 1], x, y + h - 2, Math.round((w - 36) * Math.min(1, time / scene.seconds)), 2);
        ctx.save();
        ctx.textAlign = 'left';
        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = rgb([7, 6, 1]);
        drawText(ctx, `${scenes.length + 1}/${this.program.length}  ${scene.name}`, x + 5, y + 8);
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([5, 5, 5]);
        drawText(ctx, 'PLEASE DO NOT TOUCH', x + 122, y + 8);
        ctx.restore();
        drawSign(ctx, STOP, 'STOP', { kind: 'bad' });
    }

    drawQuestion(ctx) {
        const { step, time, says, thumbs, pressed = {} } = this;
        const thumb = step === 'thumbs';
        const [x, y] = [145, 98];
        drawInspector(ctx, x, y, { time, writes: Boolean(thumbs) && thumb, talks: time < 1.6 && !thumbs });
        box(ctx, '#000000', x - 22, y + INSPECTOR.h, 74, 34);
        box(ctx, [4, 2, 0], x - 21, y + INSPECTOR.h + 1, 72, 32);
        box(ctx, [6, 4, 1], x - 21, y + INSPECTOR.h + 1, 72, 2);
        if (!thumb) this.drawBell(ctx, x + 27, y + 34, this.rings > 1 ? EAR.every - (this.rings - time) : 9);
        else drawClipboard(ctx, x + 3, y + 26, { time, writes: Boolean(thumbs) && thumb });
        const wide = textWidth(says, '6px monospace') + 5;
        bubble(ctx, says, 160 - (wide >> 1), y - 16, x + 15);
        board(ctx, 70, 36, 180, 22);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = rgb([7, 6, 1]);
        drawText(ctx, thumb ? 'PRESS BOTH BARRELS AT ONCE' : 'DID YOU HEAR THAT?', 160, 46);
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([5, 5, 5]);
        drawText(ctx, thumb ? 'AND KEEP THEM DOWN FOR A MOMENT' : 'LEFT: NOTHING.  RIGHT: YES.', 160, 55);
        ctx.restore();
        const late = thumb ? 0 : Math.max(0, 1 - time);
        drawActionButtons(ctx, {
            locked: false, flashA: pressed.a ? 1 : 0, flashB: pressed.b ? 1 : 0, mobile: this.isMobile, lit: { a: !late, b: !late },
            subs: thumb ? null : ['NOTHING', 'HEARD IT']
        });
    }

    /** (x, y) is his shoulder: at arm's length he holds a bell as cows wear it. `age` in s since he has rung it. */
    drawBell(ctx, x, y, age) {
        const swing = age < 0.7 ? (flip(age, 14) ? 2 : -2) : 0;
        for (const [grow, colour] of [[1, '#000000'], [0, [4, 4, 3]]]) for (let i = 0; i < 15; i++) box(ctx, colour, x + i - grow, y - i - grow, 6 + 2 * grow, 5 + 2 * grow);
        const [hx, hy] = [x + 15, y - 19]; // the hand, and the strap that hangs from it
        box(ctx, '#000000', hx - 1, hy - 1, 10, 8);
        box(ctx, [7, 7, 7], hx, hy + 4, 3, 2);
        box(ctx, [7, 5, 3], hx + 2, hy, 6, 6);
        for (const dy of [2, 4]) box(ctx, [6, 4, 2], hx + 4, hy + dy, 4, 1);
        const top = hy + 12;
        for (const dx of [0, 8]) for (let i = 0; i < 7; i++) box(ctx, [5, 1, 0], hx + dx + (dx ? -(3 - (i >> 1)) : 3 - (i >> 1)), hy + 6 + i, 1, 1);
        for (let i = 0; i < 12; i++) {
            const half = 4 + (i >> 1);
            const lean = hx + 4 + Math.round((swing * i) / 8);
            box(ctx, '#000000', lean - half - 1, top + i, half * 2 + 3, 1);
            if (i && i < 11) box(ctx, i > 8 ? [5, 3, 0] : [7, 5, 0], lean - half, top + i, half * 2 + 1, 1);
            if (i && i < 9) box(ctx, [7, 7, 3], lean - half + 2, top + i, 2, 1);
        }
        box(ctx, '#000000', hx + 3 - swing, top + 11, 4, 4);
        if (swing) for (const dx of [-13, 20]) for (let i = 0; i < 3; i++) box(ctx, [7, 7, 7], hx + dx, top + 1 + i * 4, 3, 1);
    }

    drawForm(ctx) {
        const { step, time, says } = this;
        const done = step === 'form';
        const { x, y, w, h } = FORM;
        drawNote(ctx, x, y, w, h);
        if (done) drawRing(ctx, x + 44, y + 104, 14); // he does not drink on duty
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = INK;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, 'INSPECTION OF ONE (1) FEAST', x + w / 2, y + 14);
        ctx.font = '7px monospace';
        drawText(ctx, done ? 'TO BE FILLED IN BY THE OFFICE' : 'TAKES A MINUTE. NOTHING IS SENT ANYWHERE.', x + w / 2, y + 24);
        ctx.restore();
        const rows = [['TWO THUMBS', ...this.answerOf('thumbs')], ['ONE EAR', ...this.answerOf('ear')], ...this.program.map(({ name }, i) => [name, ...this.sceneRow(i)])];
        rows.forEach(([name, text, ink], i) => this.drawRow(ctx, i, name, done && time > 0.3 + i * WRITES ? text : '', ink));
        if (done && time > this.writtenAt) this.drawStamp(ctx);

        drawInspector(ctx, DESK.x, DESK.y, { time, talks: time > 0.3 && time < 2.2, look: 1, merry: done ? 2 : 0 });
        if (time > 0.3) {
            bubble(ctx, says, 62, 161);
            box(ctx, '#000000', 58, 165, 4, 3);
            box(ctx, '#FFFFFF', 59, 166, 4, 1);
        }
        const mobile = this.isMobile;
        drawShelf(ctx);
        drawSign(ctx, BACK, done ? (mobile ? '< TITLE' : 'ESC: TITLE') : mobile ? 'NOT NOW' : 'ESC: NOT NOW');
        drawSign(ctx, GO, `${mobile ? '' : 'SPACE: '}${done ? 'REPORT' : 'GO AHEAD'}`, { kind: 'go', hot: flip(time, 3) === 0, font: 'bold 8px monospace' });
        if (done) drawSign(ctx, AGAIN, mobile ? 'ONCE MORE' : 'RIGHT: AGAIN');
    }

    answerOf(what) {
        if (what === 'thumbs') return { both: ['BOTH AT ONCE', INKS.fine], one: ['ONLY ONE AT A TIME', RED_INK], none: ['NOBODY PRESSED', INKS.limps] }[this.thumbs] ?? ['-', INK];
        return { yes: ['HAS HEARD THE BELL', INKS.fine], no: ['HAS HEARD NOTHING', RED_INK] }[this.ear] ?? ['NO ANSWER', INKS.limps];
    }

    sceneRow(index) {
        const seen = this.scenes[index];
        if (!seen) return ['', INK];
        const grade = this.grades[index];
        const { gaps } = seen.music;
        return [`${gaps ? `${gaps} ${gaps === 1 ? 'GAP' : 'GAPS'} IN THE MUSIC, ` : ''}${Math.round(seen.result.fps)}/S  ${WORDS[grade]}`, gaps ? RED_INK : INKS[grade]];
    }

    drawRow(ctx, i, name, text, ink) {
        const y = ROW.y + i * ROW.step;
        ctx.save();
        ctx.font = '7px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = INK;
        drawText(ctx, name, ROW.x, y + 7);
        const from = ROW.x + textWidth(name, ctx.font) + 4;
        const to = ROW.right - (text ? textWidth(text, ctx.font) + 4 : 0);
        for (let dot = from + (from % 3); dot < to; dot += 3) box(ctx, [5, 5, 4], dot, y + 6, 1, 1);
        ctx.textAlign = 'right';
        ctx.fillStyle = ink ?? INK;
        if (text) drawText(ctx, text, ROW.right, y + 7);
        ctx.restore();
    }

    /** Down it comes, a little big for the form. */
    drawStamp(ctx) {
        const { stamp } = VERDICTS[this.grade];
        const font = 'bold 10px monospace';
        const w = textWidth(stamp, font) + 16;
        const { h } = INKPAD;
        const [x, y] = [INKPAD.right - w, INKPAD.y - (this.time - this.writtenAt < 0.08 ? 3 : 0)];
        const red = this.grade === 'smooth' || this.grade === 'fine' ? INKS.fine : RED_INK;
        ctx.save();
        ctx.fillStyle = red;
        for (const [dx, dy, ww, hh] of [[1, 0, w - 2, 2], [1, h - 2, w - 2, 2], [0, 1, 2, h - 2], [w - 2, 1, 2, h - 2]]) ctx.fillRect(x + dx, y + dy, ww, hh);
        ctx.font = font;
        ctx.textAlign = 'center';
        drawText(ctx, stamp, x + w / 2 + 1, y + 13);
        ctx.restore();
    }
}
