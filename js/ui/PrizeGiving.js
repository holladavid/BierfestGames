import { view } from '../render/view.js';
import { drawSign } from '../render/woodwork.js';
import { hitFooterButton, summaryButtons } from '../shared/FooterButtons.js';
import { playHang, playStamp } from '../shared/inn/sounds.js';
import BrassBand from '../shared/tent/BrassBand.js';
import { BAND } from './ceremonyStage.js';
import GoldenBeer from './GoldenBeer.js';
import Actor from './opening/Actor.js';
import { HATLESS, MAID, MASTER } from './opening/leads.js';
import { playMoo } from './opening/sounds.js';
import { playSnore } from '../shared/trickSounds.js';
import Applause from './prizegiving/Applause.js';
import { ALL_AT_ONCE, certificatesFor } from './prizegiving/certificates.js';
import { drawDeskPicture, titleOf } from './prizegiving/desk.js';
import FlyingHats from './prizegiving/FlyingHats.js';
import { PLACES, TURN, deskPlan, stampsOf, turnAt } from './prizegiving/honours.js';
import { drawMeadow } from './prizegiving/meadow.js';
import { drawParade } from './prizegiving/parade.js';
import { BOOM, CROWS, MORNING_LASTS, allThere, bedsFor, calledAt, entranceOf, leadsAt, masterAt } from './prizegiving/script.js';
import { playBirds, playCloths, playCrow, playHands, playHats, playKeg, playLantern, playName, playRow, playTusch } from './prizegiving/sounds.js';
import { drawVillage } from './prizegiving/villagers.js';
import VictoryPodium from './VictoryPodium.js';

const LOCK = 0.8;                // s: the tap that has opened this does not clap yet, and does not shorten anything either
/** SHORTER, PLEASE: as far to the right as it goes, in front of somebody's back. */
const sign = () => ({ x: view.right - Math.max(6, view.edge) - 76, y: 185, w: 76, h: 13 });
const HASTE = 0.35;              // s before the point of a picture at which somebody in a hurry gets on
const MARCH = { bpm: 104, call: 8 };   // data/music/radetzky.json: beats a minute, and beats of the trumpets before it starts
const POLITE = { calls: 0, march: 0.3, all: 0.6 }; // how much of the first row claps without being asked
const HOLD_NOSES = 20;           // px round Hias
const STAMPED = 0.9;             // s that they clap for somebody who has got a certificate

/**
 * The prize-giving, a play in several pictures (prizegiving/script.js, honours.js): the morning after, everybody marches
 * in, certificates from the last one to the fourth, and then the podium. Whoever sits round the phone claps along: every tap is a pair of hands (prizegiving/Applause.js), and none
 * of them can end anything. SHORTER, PLEASE goes on to the point of a picture, and then to the next one.
 *
 * `short`: a rematch. The morning is over, they march in all at once, and one certificate has to do for all of them.
 */
export default class PrizeGiving {
    /**
     * `tracks`: () => { morgenstimmung, radetzky, hoch }; `cut`: the blinds between two pictures;
     * `table(time)`: paints the slate with the final result, and what is on its shelf (summaryButtons)
     */
    constructor({ renderer, synth, musicPlayer, input, tracks = () => ({}), cut = () => {}, table = () => {} }) {
        Object.assign(this, { renderer, synth, musicPlayer, input, tracks, cut, table });
        this.applause = new Applause();
        this.hats = new FlyingHats();
        this.podium = new VictoryPodium(renderer, synth, musicPlayer, input, { applause: this.applause, hats: this.hats, song: () => this.tracks().hoch });
        this.band = new BrassBand(Math.random, BAND);
        this.beer = new GoldenBeer();
        this.he = new Actor(MASTER);
        this.bareHeaded = new Actor(HATLESS);
        this.she = new Actor(MAID);
        this.picture = 'podium'; // 'morning', 'entrance', 'desk', 'podium'
        this.slate = null;       // s that the final result has been hanging there, or null
        this.time = 0;
        this.lock = 0;
    }

    /** `results`: best first; `players`: in the order of the sign-up book, and that is how they come in: nobody shall guess anything; `book`: the tournament, for what is on the certificates. */
    start(results = [], players = [], { short = false, book = { events: [], history: [], players } } = {}) {
        this.results = results;
        this.players = players.filter(({ id }) => results.some((result) => result.player_id === id));
        this.short = short;
        this.facts = certificatesFor(book, results);
        this.slate = null;
        this.applause.reset();
        this.hats.reset();
        this.input?.takeTaps?.();
        this.podium.exitAction = null;
        this.podium.phase = 'HONOURS';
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
        } else if (picture === 'desk') {
            this.musicPlayer?.stop();
            this.sitDown(this.short);
        } else {
            this.podium.start(this.results, this.players, { short: this.short, facts: this.facts });
        }
    }

    /** Certificates: one after the other, or all of them on one sheet. */
    sitDown(atOnce) {
        this.desk = deskPlan(this.results.length, { atOnce });
        this.guests = this.results.slice(PLACES).map((result, i) => ({
            player: this.players.find(({ id }) => id === result.player_id) ?? result, name: result.player_name, id: result.player_id, place: i + PLACES, points: result.calculated_score
        }));
        this.time = 0;
        this.playedTurn = null;
    }

    /** Who is on the sheet that hangs there now, and what it says. */
    get sheet() {
        const { i } = turnAt(this.time, this.desk);
        if (this.desk.atOnce) return { guests: this.guests, lines: ALL_AT_ONCE[this.short ? 'again' : 'first'], last: true };
        const guest = this.guests.at(-1 - i);
        return { guests: [guest], lines: this.facts.get(guest.id)?.lines ?? [], last: i === 0 };
    }

    next() {
        this.cut();
        if (this.picture === 'morning') this.show('entrance');
        else this.show(this.picture === 'entrance' && this.results.length > PLACES ? 'desk' : 'podium');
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
        else if (this.picture === 'desk' && !this.desk.atOnce) this.sitDown(true);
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
        if (this.picture === 'podium' && this.podium.wantsSilence) return this.podium.shush();
        for (let i = 0; i < Math.min(3, many); i++) playHands(this.synth, i < left ? -0.5 : 0.5, i * 0.02);
        if (!this.applause.tap(many)) return;
        this.hats.fly();
        playHats(this.synth);
    }

    /** Only the sign ends something; everything else is applause. */
    handleCanvasTap(vx, vy) {
        const { x, y, w } = sign();
        if (this.slate !== null) return this.tapSlate(hitFooterButton(summaryButtons(''), vx, vy));
        if (this.isOver) return this.podium.handleCanvasTap(vx, vy) || (this.clap(vx < 160 ? 1 : 0, vx < 160 ? 0 : 1), true);
        if (vx < x - 4 || vx > x + w + 8 || vy < y - 5) return false; // counted by UnifiedInput: takeTaps()
        this.shorten();
        return true;
    }

    /** The final result hangs there for as long as somebody wants to look at it; anything but its two signs takes it away again. */
    tapSlate(hit) {
        if (this.podium.actionLock > 0) return true;
        this.synth?.playSelectSFX?.();
        if (hit === 'rematch') this.podium.exitAction = 'REMATCH';
        else if (hit === 'lobby') this.podium.leave();
        else this.showSlate(false);
        return true;
    }

    showSlate(shown) {
        this.slate = shown ? 0 : null;
        this.podium.actionLock = 0.4; // a double tap
        this.cut();
    }

    controls() {
        if (this.slate !== null) return { mode: 'start', labels: { a: 'REMATCH', start: 'PODIUM', b: 'SIGN-UP' } };
        if (this.isOver) return { mode: 'start', labels: { a: 'REMATCH', start: 'SIGN-UP', b: 'SLATE' } };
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
            if (this.slate === null) this.podium.update(dt, input);
            else this.readSlate(dt, input);
            if (this.podium.exitAction !== 'SLATE') return;
            this.podium.exitAction = null;
            this.showSlate(true);
            return;
        }
        if (input.isJustPressed('START')) this.shorten();
        this.band.update(dt, { notes: this.musicPlayer?.getNotes?.() ?? null, beat: this.beat });
        if (this.picture === 'morning') this.wakeUp(dt, before);
        else if (this.picture === 'entrance') this.marchIn(dt);
        else this.certify(before);
    }

    /** Behind the slate the party goes on, only nobody can press anything there. */
    readSlate(dt, input) {
        this.slate += dt;
        this.podium.update(dt, { isJustPressed: () => false });
        if (this.podium.actionLock > 0) return;
        const hit = [['BUTTON_A', 'rematch'], ['BUTTON_B', 'lobby'], ['START', 'next']].find(([key]) => input.isJustPressed(key));
        if (hit) this.tapSlate(hit[1]);
    }

    certify(before) {
        const { time, desk } = this;
        if (time >= desk.lasts) return this.next();
        const { i, since } = turnAt(time, desk);
        const was = i === this.playedTurn ? since - (time - before) : -1;
        const passes = (moment) => was < moment && since >= moment;
        this.playedTurn = i;
        if (passes(0)) playHang(this.synth, TURN.comes);
        stampsOf(desk).forEach((stamp, n, all) => {
            if (!passes(stamp)) return;
            playStamp(this.synth);
            if (n < all.length - 1) return;
            playTusch(this.synth, 2, -2);
            this.band.tusch(2);
        });
        if (this.sheet.last && passes(TURN.lantern)) playLantern(this.synth);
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
        if (this.slate !== null) return this.table(this.slate);
        if (this.picture === 'podium') this.podium.render();
        else if (this.picture === 'morning') {
            drawMeadow(ctx, { time, looks: bedsFor(players.map(({ look }) => look)), band, beer, he: masterAt(time).hatless ? this.bareHeaded : this.he, beat });
            this.renderer.renderStatusHeader('THE MORNING AFTER', '8 A.M.');
        } else if (this.picture === 'desk') {
            const { sheet, desk } = this;
            const turn = turnAt(time, desk);
            drawDeskPicture(ctx, {
                time, turn, plan: desk, ...sheet, band, beer,
                village: (places) => this.drawVillage(ctx, sheet.guests.at(-1).player.look === 'hias' ? places : [], turn.since > stampsOf(desk).at(-1) && turn.since < stampsOf(desk).at(-1) + STAMPED ? 0.6 : 0)
            });
            this.renderer.renderStatusHeader('THE PRIZE-GIVING', titleOf(sheet.guests));
        } else {
            const { plan } = this;
            drawParade(ctx, {
                time, plan, players, band, beer, beat, he: this.he, she: this.she,
                village: (ways) => this.drawVillage(ctx, players.flatMap(({ look }, i) => (look === 'hias' ? [ways[i].x] : [])), allThere(time, plan) ? POLITE.all : (beat ?? 0) >= MARCH.call || plan.short ? POLITE.march : POLITE.calls)
            });
            this.renderer.renderStatusHeader('THE PRIZE-GIVING', time < plan.leads ? 'CLAP ALONG!' : allThere(time, plan) ? 'ALL OF THEM!' : 'CLAP ALONG!');
        }
        if (this.isOver) return;
        const mobile = Boolean(this.input?.isMobileMode());
        drawSign(ctx, sign(), mobile ? 'SHORTER, PLEASE' : 'SPACE: SHORTER', { font: '6px monospace' });
    }

    /** The first row. `smells`: where somebody is whom one notices with the eyes shut; `polite`: how many clap anyway. */
    drawVillage(ctx, smells, polite) {
        const { applause, plan, time, beat } = this;
        const cheers = this.picture === 'entrance' && allThere(time, plan);
        drawVillage(ctx, {
            time, claps: (n) => applause.claps(n, polite), together: applause.together(beat),
            raises: (n) => cheers && n % 3 === 0,
            holds: (x) => smells.some((at) => Math.abs(at - x) < HOLD_NOSES),
            hops: (n) => (applause.power > 0.5 && ((Math.floor(beat ?? 0) + n) & 1) ? 1 : 0)
        });
        this.hats.draw(ctx);
    }
}
