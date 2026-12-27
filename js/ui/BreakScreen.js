import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { chalkDust, chalkLine, drawShelf, drawShelfHint } from '../render/woodwork.js';
import { board } from '../shared/Hud.js';
import { drawTally } from '../shared/inn/paper.js';
import { playChalk } from '../shared/inn/sounds.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { getLook } from '../shared/athlete/looks.js';
import { DRINKS, PORTIONS, drawDrinking, drinkOf, strengthOf } from '../shared/athlete/drinks/index.js';
import { TRAITS, afterwards, bodyAt, stanceAt } from '../shared/promille.js';
import { playProst } from '../shared/tent/tentSounds.js';
import { STAND, drawBehindTheTent, drawStock } from './behindTheTent.js';
import { drawFooterButtons, hitFooterButton } from '../shared/FooterButtons.js';

export const SLATE = { x: 190, y: 34, w: 124, h: 136 };
const LOCK = 0.5;           // the tap that closed the last screen shall not pour a drink
const COUNTS_AT = 0.62;     // share of the scene after which it has reached the blood
const PHRASE = 48;          // beats of the waltz
const MUFFLED = 1100;       // Hz: canvas swallows the rest
const BAR = { x: 58, w: 58, sober: 36 };

/**
 * Between two events: the player whose turn is next may have some of what they brought along, or
 * not. It goes to the blood, and what that does to the body is on the slate beforehand
 * (shared/promille.js). Skipped by App.js once somebody has nothing left.
 */
export default class BreakScreen {
    constructor(renderer, synth, musicPlayer) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.done = false;
    }

    /**
     * @param {object} player whose break it is: look, name, promille, drinks
     * @param {object} next the event that comes now
     * @param {() => void} drink takes one portion off the player and puts it into the blood
     * @param {object} [track] what the band plays inside
     */
    start({ player, next, drink, track = null }) {
        this.player = player;
        this.next = next;
        this.drink = drink;
        this.look = getLook(player.look);
        this.time = 0;
        this.lock = LOCK;
        this.done = false;
        this.scene = null;      // { age, cues, from } while they drink
        this.counted = Infinity; // s since the last one was chalked up
        this.track = track;
        this.musicPlayer?.stop(); // whatever was still going on after the last event
        this.strikeUp();
    }

    /** The band inside, from the start of a line; also after the game has been in a pocket. */
    strikeUp() {
        const { track, musicPlayer } = this;
        if (!track || !musicPlayer || musicPlayer.isPlaying) return;
        musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * 0.8 }, 0, { loop: true, startAtBeat: PHRASE * Math.floor(Math.random() * 3), muffled: MUFFLED });
    }

    get left() { return this.player.drinks; }

    get mayDrink() { return this.left > 0 && !this.scene; }

    /** Beats of the waltz inside, or a guess if there is no sound. */
    get beat() {
        const heard = this.musicPlayer?.isPlaying ? this.musicPlayer.getCurrentBeat() : 0;
        return heard || this.time * 2.6;
    }

    update(dt, input) {
        this.time += dt;
        this.counted += dt;
        this.lock = Math.max(0, this.lock - dt);
        this.strikeUp();
        const [drinks, goes] = [input.isJustPressed('BUTTON_A'), input.isJustPressed('START')];
        if (this.scene) return this.watch(dt, drinks || goes);
        if (this.lock > 0) return;
        if (drinks && this.mayDrink) this.pour();
        else if (goes) this.leave();
    }

    pour() {
        const { player, look } = this;
        const from = player.promille;
        this.drink(player);
        this.scene = { age: 0, from, chalked: false, cues: [...DRINKS[look.id].cues].sort((a, b) => a[0] - b[0]), seconds: DRINKS[look.id].seconds };
        this.lock = LOCK;
        this.synth?.playSelectSFX();
        playProst(this.synth);
    }

    /** The scene goes on; a tap jumps to its end. */
    watch(dt, skipped) {
        const { scene } = this;
        scene.age += dt;
        if (skipped && this.lock <= 0) scene.age = scene.seconds;
        while (scene.cues[0]?.[0] <= scene.age) {
            const [at, sound] = scene.cues.shift();
            if (scene.age - at < 0.2) sound(this.synth);
        }
        if (!scene.chalked && scene.age >= scene.seconds * COUNTS_AT) {
            scene.chalked = true;
            this.counted = 0;
            playChalk(this.synth, 0, 0.35);
        }
        if (scene.age >= scene.seconds) {
            this.scene = null;
            this.lock = 0.3;
        }
    }

    leave() {
        this.synth?.playConfirmSFX();
        this.musicPlayer?.stop();
        this.done = true;
    }

    /** A tap on one of the boards; anywhere else it is START, which skips the scene but never leaves. */
    handleCanvasTap(vx, vy) {
        if (this.scene) return false;
        if (this.lock > 0) return true;
        const hit = hitFooterButton(this.buttons, vx, vy);
        if (hit === 'drink' && this.mayDrink) this.pour();
        else if (hit === 'go') this.leave();
        return true;
    }

    get buttons() {
        const go = { id: 'go', x: 166, w: 146, key: 'SPACE: ', label: 'TO THE EVENT', primary: true };
        return this.left > 0 ? [{ id: 'drink', x: 8, w: 146, key: 'A: ', label: `DRINK (${this.left} LEFT)` }, go] : [{ ...go, x: 87 }];
    }

    /** What the touch buttons should offer. */
    controls() {
        if (this.scene) return { a: '—', start: 'SKIP', b: '—', aDim: true, bDim: true };
        return { a: this.left > 0 ? 'DRINK' : '—', start: 'EVENT', b: '—', aDim: this.left === 0, bDim: true };
    }

    render(mobile) {
        const { ctx } = this.renderer;
        const { player, look, scene, time } = this;
        const shown = scene && !scene.chalked ? scene.from : player.promille;
        const cheers = Boolean(scene) && scene.age < 1.6;
        drawBehindTheTent(ctx, { time, beat: this.beat, cheers });
        this.renderer.renderStatusHeader('BEHIND THE TENT', player.name.slice(0, 10));
        drawStock(ctx, look, { left: this.left, of: PORTIONS, time });
        this.drawSlate(ctx, shown);
        if (scene) drawDrinking(ctx, look, STAND.x, STAND.y, scene.age);
        else drawFrontFigure(ctx, look, STAND.x, STAND.y, stanceAt(player.promille, time));
        if (scene) {
            drawShelf(ctx);
            drawShelfHint(ctx, `${player.name}: ${DRINKS[look.id].line}`, 118);
            drawShelfHint(ctx, mobile ? 'TAP: SKIP' : 'SPACE: SKIP', 286);
        } else {
            drawFooterButtons(ctx, this.buttons, { mobile, blink: Math.floor(time * 3) % 2 === 0 });
        }
    }

    /** On two ropes: what it is, what the next event asks for, and what another one would change. */
    drawSlate(ctx, promille) {
        const { x, y, w, h } = SLATE;
        const { player, next, scene } = this;
        const accent = player.sponsor?.ui_accent || '#FFDB00';
        for (const dx of [14, w - 16]) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(x + dx - 1, 24, 4, y - 26);
            ctx.fillStyle = rgb([6, 5, 3]);
            ctx.fillRect(x + dx, 24, 2, y - 27);
        }
        board(ctx, x, y, w, h);
        chalkDust(ctx, x, y, w, h);
        const drink = drinkOf(player);
        const write = (text, dx, dy, colour, font = '7px monospace', align = 'left') => {
            ctx.font = font;
            ctx.textAlign = align;
            ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
            drawText(ctx, text, x + dx, y + dy, w - 8);
        };
        ctx.save();
        write(`${player.name} HAS BROUGHT:`, 5, 10, accent);
        write(drink.name, 5, 22, '#FFFFFF', 'bold 9px monospace');
        drink.about.forEach((line, i) => write(line, 5, 32 + i * 8, [5, 5, 5]));
        chalkLine(ctx, x + 5, y + 45, w - 10, accent);

        write(`NEXT: ${next.name}`, 5, 55, [7, 6, 1], 'bold 7px monospace');
        const more = this.left > 0 && !scene;
        const [now, then] = [bodyAt(promille), bodyAt(afterwards(promille, strengthOf(player)))];
        TRAITS.forEach((trait, i) => this.drawTrait(ctx, trait, y + 66 + i * 11, { now: now[trait], then: more ? then[trait] : now[trait], needed: next.needs?.includes(trait) }));

        const fresh = this.counted < 1.2 && Math.floor(this.counted * 6) % 2 === 0;
        chalkLine(ctx, x + 5, y + 106, w - 10, [4, 4, 4]);
        write('PERMILLE', 5, 117, [5, 5, 5]);
        write(promille.toFixed(2), 46, 117, fresh ? '#FFFFFF' : [7, 4, 0], 'bold 8px monospace');
        if (more) write(`+${strengthOf(player).toFixed(2)} EACH`, w - 5, 117, [7, 4, 0], '7px monospace', 'right');
        drawTally(ctx, x + 5, y + 123, Math.min(35, Math.round(promille * 10)), [6, 6, 6]);
        ctx.restore();
    }

    /** One line of the slate: a chalk bar, a notch where they would be sober, and what would come or go. */
    drawTrait(ctx, trait, y, { now, then, needed }) {
        const x = SLATE.x;
        const px = (value) => Math.min(BAR.w, Math.round(value * BAR.sober));
        const [from, to] = [px(now), px(then)];
        ctx.font = '7px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = needed ? '#FFFFFF' : rgb([3, 3, 3]);
        drawText(ctx, trait.toUpperCase(), x + 11, y);
        if (needed) { // what the next event asks for
            ctx.fillStyle = rgb([7, 6, 1]);
            ctx.fillRect(x + 5, y - 5, 1, 5);
            ctx.fillRect(x + 6, y - 4, 1, 3);
            ctx.fillRect(x + 7, y - 3, 1, 1);
        }
        const bar = (colour, a, b) => { ctx.fillStyle = rgb(colour); if (b > a) ctx.fillRect(x + BAR.x + a, y - 5, b - a, 5); };
        bar([2, 2, 2], 0, BAR.w);
        bar(needed ? [6, 6, 6] : [3, 3, 3], 0, Math.min(from, to));
        const on = Math.floor(this.time * 3) % 2 === 0;
        if (to > from) bar(on ? [2, 7, 2] : [0, 4, 1], from, to);
        else if (to < from) bar(on ? [7, 1, 1] : [4, 0, 0], to, from);
        bar([7, 6, 1], BAR.sober, BAR.sober + 1);
    }
}
