import DisciplineRun from '../DisciplineRun.js';
import { playGroan, playOvation } from '../../shared/tent/tentSounds.js';
import Runner, { DOES } from './Runner.js';
import { KINDS, LENGTH, PROPS, STATIONS, dice, obstacles } from './course.js';
import { drawHud } from './hud.js';
import { drawRitualFrame, drawScene, poseOf, prepare } from './scene.js';
import * as sounds from './sounds.js';

const SONG = 'cancan';
const PACE = { rests: 0.96, bursts: 1.24 };     // of the song: at rest, and with the heart in the throat
const EVERY = 0.1;                              // s between two notes about where somebody was
const FINALE = 3.4;                             // s until the card opens
const HOPP = 1.6;                               // s between two shouts from beside the way
const STEP = { run: 13, jog: 10 };              // px

const clamp = (v, from, to) => Math.max(from, Math.min(to, v));

/** What so many seconds are worth, 1.0 to 10.0. */
export const scoreOf = (seconds) => clamp(Math.round((1 + 8.8 * Math.exp(-(seconds - 55) / 17)) * 10) / 10, 1, 10);

/**
 * What is the same for everybody who runs on one evening: what lies in the way, and the shadow of the fastest.
 * A new one begins with whoever runs first.
 */
let evening = null;
const newEvening = () => ({ seed: 1 + Math.floor(Math.random() * 100000), ghost: null });

/** One run across the whole fair. The rules are in Runner.js, the way is in course.js. */
export default class FairRun extends DisciplineRun {
    constructor(context) {
        super(context);
        const fresh = !evening || (this.early ? !this.again : !context.best);
        if (fresh) evening = newEvening();
        this.evening = evening;
        this.runner = new Runner(this.player, obstacles(dice(evening.seed)));
        this.ghost = evening.ghost;     // { look, time, splits, track }, or null
        this.track = [];                // [x, pose, up] every tenth of a second
        this.hitAt = this.runner.way.map(() => null);
        this.time = 0;
        this.beat = 0;
        this.started = false;
        this.over = false;
        this.finale = FINALE;
        this.steps = 0;
        this.next = { heart: 0, hopp: 0, note: 0 };
        this.split = null;              // { at, by }: at the last station, compared with the shadow
        this.prepared = 0;              // how much of the scenery has been painted already; Infinity: all of it
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        const song = this.musicPlayer;
        this.beat = song?.isPlaying && song.currentTrackId === SONG ? song.getCurrentBeat() : this.time * 2.3;
    }

    begin() {
        this.started = true;
        this.runner.start();
        sounds.playStart(this.synth);
        const track = this.musicPlayer?.getTrack?.(SONG);
        if (track) this.musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * 0.72 }, 0, { loop: true, lookAhead: 0.6 });
        this.say('RUN!', 1);
    }

    play(dt, input) {
        const { runner, synth } = this;
        const stepsBefore = this.footfalls();
        const news = runner.update(dt, input.isPressed('BUTTON_A'), input.isPressed('BUTTON_B'));
        news.forEach((what) => this.hear(what));
        this.note(dt);
        this.musicPlayer?.setPace?.(PACE.rests + (PACE.bursts - PACE.rests) * runner.pulse ** 1.5);

        if (runner.does === DOES.RUNS && !runner.flies && this.footfalls() !== stepsBefore && this.steps++ % 2 === 0) sounds.playFoot(synth, this.steps >> 1, runner.speed > 84);
        this.next.heart -= dt;
        if (runner.pulse > 0.7 && this.next.heart <= 0) {
            this.next.heart = 0.62 - runner.pulse * 0.28;
            sounds.playHeartbeat(synth, 0.05 + (runner.pulse - 0.7) * 0.25);
        }
        this.next.hopp -= dt;
        if (this.next.hopp <= 0 && runner.speed > 84 && PROPS.some(({ what, x }) => what === 'table' && Math.abs(x + 30 - runner.x) < 60)) {
            this.next.hopp = HOPP;
            sounds.playHopp(synth, 0.2);
        }
        return this.over;
    }

    /** How many steps it has been so far: they go with the way. */
    footfalls() { return Math.floor(this.runner.x / (this.runner.speed > 84 ? STEP.run : STEP.jog)); }

    /** Writes down where the runner is, for the shadow. */
    note(dt) {
        this.next.note -= dt;
        if (this.next.note > 0) return;
        this.next.note += EVERY;
        const { pose, up } = poseOf(this.runner, this.time);
        this.track.push([Math.round(this.runner.x), pose, up]);
    }

    /** Where the shadow of the fastest is just now, or null. */
    ghostAt() {
        if (!this.ghost || !this.started) return null;
        const { track } = this.ghost;
        const at = this.runner.time / EVERY;
        const [now, next] = [track[Math.min(track.length - 1, Math.floor(at))], track[Math.min(track.length - 1, Math.floor(at) + 1)]];
        return { x: now[0] + (next[0] - now[0]) * (at % 1), pose: now[1], up: now[2] };
    }

    /** What has happened to the runner, for eyes and ears. */
    hear(what) {
        const { runner, synth } = this;
        if (what === 'jump') sounds.playJump(synth);
        else if (what === 'land') sounds.playLand(synth);
        else if (what === 'stitch') {
            sounds.playStitch(synth);
            this.say('A STITCH! BREATHE!', 1.8);
        } else if (what === 'waits') this.say('AFTER YOU...', 1);
        else if (what === 'split') this.passStation();
        else if (what === 'finish') this.arrive();
        else if (runner.mishap && what !== 'missed') this.stumble();
    }

    stumble() {
        const { runner: { mishap: { how, kind, id } }, synth } = this;
        this.hitAt[id] = this.time;
        this.shakeTimer = how === 'sticks' ? 0 : 0.18;
        this.say(KINDS[kind].says, 1.6);
        ({ fall: sounds.playFall, slide: sounds.playSlide, foam: sounds.playMugs, hug: sounds.playHug, bounce: sounds.playBoing, sticks: sounds.playSticky })[how](synth);
        ({ hen: sounds.playCackle, goose: sounds.playHonk, cow: sounds.playMoo, leash: sounds.playBark, tractor: sounds.playHorn })[kind]?.(synth, 0.15);
        if (how !== 'hug') playGroan(synth);
    }

    /** Somebody rings a bell and chalks up the time; the stations themselves are still shut. */
    passStation() {
        const { runner: { splits }, ghost, synth } = this;
        const n = splits.length - 1;
        const by = ghost ? splits[n] - ghost.splits[n] : null;
        this.split = { at: this.time, by };
        sounds.playSplit(synth, by === null || by <= 0);
        playOvation(synth, 0.3, 0.1);
        const gap = by === null ? '' : Math.abs(by) < 0.05 ? ' (LEVEL!)' : ` (${by > 0 ? '+' : '-'}${Math.abs(by).toFixed(1)})`;
        this.say(`${splits[n].toFixed(1)} s${gap}`, 1.8);
    }

    arrive() {
        const { runner, player } = this;
        this.over = true;
        this.note(EVERY);
        if (!this.evening.ghost || runner.time < this.evening.ghost.time) this.evening.ghost = { look: player.look, name: player.name, time: runner.time, splits: [...runner.splits], track: this.track };
        this.particles.confetti(60);
        playOvation(this.synth, 0.9, 0.05);
        sounds.playSplit(this.synth, true);
        this.musicPlayer?.setPace?.(1);
    }

    outcome() {
        const { runner } = this;
        const value = Math.round(runner.time * 10) / 10;
        const score = scoreOf(value);
        const rating = score >= 9.5 ? 'FASTER THAN CLOSING TIME!' : score >= 7.5 ? 'ONLY DUST WAS LEFT!' : score >= 5 ? 'A GOOD LEG AND A WOODEN ONE!' : score >= 3 ? 'SCENIC ROUTE!' : 'THE SUN WAS FASTER!';
        return { value, score, mistakes: runner.hits + runner.stitches, rating, details: `BUMPS:${runner.hits}  STITCHES:${runner.stitches}` };
    }

    get alarmed() { return [DOES.DOWN, DOES.STITCH].includes(this.runner.does); }

    controls() {
        return { mode: 'split', labels: { a: 'RUN', start: '—', b: 'JUMP', startDim: true } };
    }

    render(ctx) {
        this.withShake(ctx, () => drawScene(ctx, this));
        this.particles.draw(ctx);
        if (!this.started && !prepare(ctx, this.prepared++, this.early)) this.prepared = Infinity;
        if (this.warmUp?.acting) drawRitualFrame(ctx, this.warmUp);
        else if (!this.over) drawHud(ctx, this);
    }

    onPause() {
        super.onPause();
        this.musicPlayer?.stop();
    }

    destroy() {
        if (this.musicPlayer?.currentTrackId === SONG) this.musicPlayer.stop();
    }
}

export { LENGTH, STATIONS };
