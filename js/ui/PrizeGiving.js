import { view } from '../render/view.js';
import { drawSign } from '../render/woodwork.js';
import BrassBand from '../shared/tent/BrassBand.js';
import { BAND } from './ceremonyStage.js';
import GoldenBeer from './GoldenBeer.js';
import Actor from './opening/Actor.js';
import { HATLESS, MAID, MASTER } from './opening/leads.js';
import { playMoo } from './opening/sounds.js';
import { playSnore } from '../shared/trickSounds.js';
import Applause from './prizegiving/Applause.js';
import FlyingHats from './prizegiving/FlyingHats.js';
import { drawMeadow } from './prizegiving/meadow.js';
import { drawParade } from './prizegiving/parade.js';
import { BOOM, CROWS, MORNING_LASTS, allThere, bedsFor, calledAt, entranceOf, leadsAt, masterAt } from './prizegiving/script.js';
import { playBirds, playCloths, playCrow, playHands, playHats, playKeg, playName, playRow } from './prizegiving/sounds.js';
import { drawVillage } from './prizegiving/villagers.js';
import VictoryPodium from './VictoryPodium.js';

const LOCK = 0.8;                // s: the tap that has opened this does not clap yet, and does not shorten anything either
/** SHORTER, PLEASE: as far to the right as it goes, in front of somebody's back. */
const sign = () => ({ x: view.right - Math.max(6, view.edge) - 76, y: 185, w: 76, h: 13 });
const HASTE = 0.35;              // s before the point of a picture at which somebody in a hurry gets on
const MARCH = { bpm: 104, call: 8 };   // data/music/radetzky.json: beats a minute, and beats of the trumpets before it starts
const POLITE = { calls: 0, march: 0.3, all: 0.6 }; // how much of the first row claps without being asked
const HOLD_NOSES = 20;           // px round Hias

/**
 * The prize-giving, a play in several pictures (prizegiving/script.js): the morning after, everybody marches in, and then
 * the podium. Whoever sits round the phone claps along: every tap is a pair of hands (prizegiving/Applause.js), and none
 * of them can end anything. SHORTER, PLEASE goes on to the point of a picture, and then to the next one.
 *
 * `short`: a rematch. The morning is over, and they march in all at once.
 */
export default class PrizeGiving {
    /** `tracks`: () => { morgenstimmung, radetzky }; `cut`: the blinds between two pictures. */
    constructor({ renderer, synth, musicPlayer, input, tracks = () => ({}), cut = () => {} }) {
        Object.assign(this, { renderer, synth, musicPlayer, input, tracks, cut });
        this.applause = new Applause();
        this.hats = new FlyingHats();
        this.podium = new VictoryPodium(renderer, synth, musicPlayer, input, { applause: this.applause, hats: this.hats });
        this.band = new BrassBand(Math.random, BAND);
        this.beer = new GoldenBeer();
        this.he = new Actor(MASTER);
        this.bareHeaded = new Actor(HATLESS);
        this.she = new Actor(MAID);
        this.picture = 'podium'; // 'morning', 'entrance', 'podium'
        this.time = 0;
        this.lock = 0;
    }

    /** `results`: best first; `players`: in the order of the sign-up book, and that is how they come in: nobody shall guess anything. */
    start(results = [], players = [], { short = false } = {}) {
        this.results = results;
        this.players = players.filter(({ id }) => results.some((result) => result.player_id === id));
        this.short = short;
        this.applause.reset();
        this.hats.reset();
        this.input?.takeTaps?.();
        this.podium.exitAction = null;
        this.podium.phase = 'OPENING';
        this.lock = LOCK;
        if (!this.players.length) this.show('podium');
        else this.show(short ? 'entrance' : 'morning');
    }

    show(picture) {
        this.picture = picture;
        this.time = 0;
        this.lastBeat = null;
        this.band.reset();
        const { morgenstimmung, radetzky } = this.tracks();
        if (picture === 'morning') {
            this.he.play('stand');
            this.bareHeaded.play('march');
            this.musicPlayer?.playTrack(morgenstimmung, 0, { loop: false });
            playBirds(this.synth, 0.5);
        } else if (picture === 'entrance') {
            this.plan = entranceOf(this.players.length, { short: this.short });
            this.he.play('march');
            this.she.play('carry');
            this.called = null;
            this.musicPlayer?.playTrack(radetzky, 0, { loop: true, startAtBeat: this.short ? MARCH.call : 0 });
        } else {
            this.podium.start(this.results, this.players);
        }
    }

    next() {
        this.cut();
        this.show(this.picture === 'morning' ? 'entrance' : 'podium');
    }

    get exitAction() { return this.podium.exitAction; }
    set exitAction(action) { this.podium.exitAction = action; }
    /** Everybody has seen it. */
    get isOver() { return this.picture === 'podium' && this.podium.phase === 'CELEBRATE'; }

    /** Somebody in a hurry: first to the point of this picture, and from there to the next one. */
    shorten() {
        if (this.lock > 0 || this.isOver) return;
        this.synth?.playSelectSFX?.();
        const point = { morning: BOOM - HASTE, entrance: this.plan?.arrives.at(-1) ?? 0 }[this.picture];
        if (this.picture === 'podium') this.podium.hurry();
        else if (this.time < point) this.time = point;
        else this.next();
        this.lock = 0.3;
    }

    /** The phone is in a pocket, or it has come out again: then this picture once more. */
    setHidden(hidden) {
        if (hidden) this.musicPlayer?.stop();
        else if (this.picture === 'podium') this.podium.resume();
        else this.show(this.picture);
    }

    // --- Hands -------------------------------------------------------------------------------------

    clap(left, right) {
        const many = left + right;
        if (!many || this.lock > 0) return;
        for (let i = 0; i < Math.min(3, many); i++) playHands(this.synth, i < left ? -0.5 : 0.5, i * 0.02);
        if (!this.applause.tap(many)) return;
        this.hats.fly();
        playHats(this.synth);
    }

    /** Only the sign ends something; everything else is applause. */
    handleCanvasTap(vx, vy) {
        const { x, y, w } = sign();
        if (this.isOver) return this.podium.handleCanvasTap(vx, vy) || (this.clap(vx < 160 ? 1 : 0, vx < 160 ? 0 : 1), true);
        if (vx < x - 4 || vx > x + w + 8 || vy < y - 5) return false; // counted by UnifiedInput: takeTaps()
        this.shorten();
        return true;
    }

    controls() {
        if (this.isOver) return { mode: 'start', labels: { a: 'REMATCH', start: 'SIGN-UP', b: '—', bDim: true } };
        return { mode: 'many', labels: { a: 'CLAP', start: 'SHORTER', b: 'CLAP' } };
    }

    // --- What happens ---------------------------------------------------------------------------------

    /** Position in the march, or in whatever the band is playing; null while it does not. */
    get beat() {
        if (this.musicPlayer?.isPlaying) return this.musicPlayer.getCurrentBeat();
        return this.picture === 'entrance' ? (this.time * MARCH.bpm) / 60 : null;
    }

    update(dt, input) {
        const before = this.time;
        this.time += dt;
        this.lock = Math.max(0, this.lock - dt);
        this.applause.update(dt);
        this.hats.update(dt);
        if (!this.isOver) {
            const { left, right } = input.takeTaps?.() ?? { left: 0, right: 0 };
            this.clap(left, right);
        }
        if (this.picture === 'podium') {
            if (!this.isOver && input.isJustPressed('START')) this.shorten();
            this.podium.update(dt, input);
            return;
        }
        if (input.isJustPressed('START')) this.shorten();
        this.band.update(dt, { notes: this.musicPlayer?.getNotes?.() ?? null, beat: this.beat });
        if (this.picture === 'morning') this.wakeUp(dt, before);
        else this.marchIn(dt);
    }

    wakeUp(dt, before) {
        const passes = (moment) => before < moment && this.time >= moment;
        const { pose, hatless, quick } = masterAt(this.time);
        const he = hatless ? this.bareHeaded : this.he;
        he.play(pose, { once: pose === 'strike' });
        he.update(dt * quick);
        if (passes(1.0)) playSnore(this.synth);
        if (passes(CROWS)) playCrow(this.synth);
        if (passes(4.6)) playSnore(this.synth);
        if (passes(BOOM)) {
            this.musicPlayer?.stop();
            playKeg(this.synth);
            playCloths(this.synth, 0.08);
            playMoo(this.synth, 0.35);
            this.band.tusch();
        }
        if (this.time >= MORNING_LASTS) this.next();
    }

    marchIn(dt) {
        const { plan, time } = this;
        const leads = leadsAt(time, plan);
        this.he.play(leads.he.pose);
        this.he.update(dt);
        this.she.play(leads.she.pose);
        this.she.update(dt);
        const called = calledAt(time, plan);
        if (called !== this.called && called !== null) playName(this.synth);
        this.called = called;
        const beat = Math.floor(this.beat ?? 0);
        if (this.lastBeat !== null && beat !== this.lastBeat) playRow(this.synth, this.applause.power);
        this.lastBeat = beat;
        if (time >= plan.lasts) this.next();
    }

    // --- What is to be seen ---------------------------------------------------------------------------

    render() {
        const { ctx } = this.renderer;
        const { time, players, band, beer, beat } = this;
        if (this.picture === 'podium') this.podium.render();
        else if (this.picture === 'morning') {
            drawMeadow(ctx, { time, looks: bedsFor(players.map(({ look }) => look)), band, beer, he: masterAt(time).hatless ? this.bareHeaded : this.he, beat });
            this.renderer.renderStatusHeader('THE MORNING AFTER', '8 A.M.');
        } else {
            const { plan } = this;
            drawParade(ctx, {
                time, plan, players, band, beer, beat, he: this.he, she: this.she,
                village: (ways) => this.drawVillage(ctx, players.flatMap(({ look }, i) => (look === 'hias' ? [ways[i].x] : [])))
            });
            this.renderer.renderStatusHeader('THE PRIZE-GIVING', time < plan.leads ? 'CLAP ALONG!' : allThere(time, plan) ? 'ALL OF THEM!' : 'CLAP ALONG!');
        }
        if (this.isOver) return;
        const mobile = Boolean(this.input?.isMobileMode());
        drawSign(ctx, sign(), mobile ? 'SHORTER, PLEASE' : 'SPACE: SHORTER', { font: '6px monospace' });
    }

    /** The first row while they march in. `smells`: where somebody is whom one notices with the eyes shut. */
    drawVillage(ctx, smells) {
        const { applause, plan, time, beat } = this;
        const marches = (beat ?? 0) >= MARCH.call || plan.short;
        const polite = allThere(time, plan) ? POLITE.all : marches ? POLITE.march : POLITE.calls;
        drawVillage(ctx, {
            time, claps: (n) => applause.claps(n, polite), together: applause.together(beat),
            raises: (n) => allThere(time, plan) && n % 3 === 0,
            holds: (x) => smells.some((at) => Math.abs(at - x) < HOLD_NOSES),
            hops: (n) => (applause.power > 0.5 && ((Math.floor(beat ?? 0) + n) & 1) ? 1 : 0)
        });
        this.hats.draw(ctx);
    }
}
