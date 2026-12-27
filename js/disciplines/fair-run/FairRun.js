import DisciplineRun from '../DisciplineRun.js';
import { playGasp, playGroan, playOvation } from '../../shared/tent/tentSounds.js';
import Runner, { DOES } from './Runner.js';
import { KINDS, LENGTH, PROPS, STATIONS, dice, obstacles } from './course.js';
import { drawHud } from './hud.js';
import { drawRitualFrame, drawScene, poseOf, prepare } from './scene.js';
import * as noises from './stations/sounds.js';
import { SPOTS } from './stations/spots.js';
import * as sounds from './sounds.js';

const SONG = 'cancan';
const PACE = { rests: 0.96, bursts: 1.24 };     // of the song: at rest, and with the heart in the throat
const EVERY = 0.1;                              // s between two notes about where somebody was
const FINALE = 3.4;                             // s until the card opens
const HOPP = 1.6;                               // s between two shouts from beside the way
const STEP = { run: 13, jog: 10 };              // px
const GULPS = 0.27;                             // s between two of them
const TRICKLES = 0.085;
const PANS = 340;                               // px/s: how fast the picture catches up with somebody who has left a station
const numbers = ['NONE', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];

const clamp = (v, from, to) => Math.max(from, Math.min(to, v));

/** What so many seconds are worth, 1.0 to 10.0. */
export const scoreOf = (seconds) => clamp(Math.round((1 + 8.8 * Math.exp(-(seconds - 74) / 22)) * 10) / 10, 1, 10);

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
        this.runner = new Runner(this.player, obstacles(dice(evening.seed)), { random: dice(evening.seed + 7) }); // the same queue as well
        this.ghost = evening.ghost;     // { look, time, splits, track }, or null
        this.track = [];                // [x, pose, up, flip] every tenth of a second
        this.hitAt = this.runner.way.map(() => null);
        this.time = 0;
        this.beat = 0;
        this.started = false;
        this.over = false;
        this.finale = FINALE;
        this.steps = 0;
        this.next = { heart: 0, hopp: 0, note: 0, gulp: 0 };
        this.drops = 0;
        this.pan = 0;                   // px that the picture is still behind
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
        const { x: before, station } = runner;
        const news = runner.update(dt, input.isPressed('BUTTON_A'), input.isPressed('BUTTON_B'));
        if (news.includes('leaves')) this.pan = before - runner.x;
        else this.pan = Math.sign(this.pan) * Math.max(0, Math.abs(this.pan) - PANS * dt);
        news.forEach((what) => this.hear(what, station?.rules));
        this.gulp(dt);
        this.note(dt);
        this.musicPlayer?.setPace?.(PACE.rests + (PACE.bursts - PACE.rests) * runner.pulse ** 1.5);

        if ([DOES.RUNS, DOES.LAPS].includes(runner.does) && !runner.flies && this.footfalls() !== stepsBefore && this.steps++ % 2 === 0) sounds.playFoot(synth, this.steps >> 1, runner.speed > 84);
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
    footfalls() { return Math.floor((this.runner.x + this.runner.lap) / (this.runner.speed > 84 ? STEP.run : STEP.jog)); }

    /** Writes down where the runner is, for the shadow. */
    note(dt) {
        this.next.note -= dt;
        if (this.next.note > 0) return;
        this.next.note += EVERY;
        const { pose, up, dx, lift, flip, away } = poseOf(this.runner, this.time);
        this.track.push([Math.round(this.runner.x) + dx, away ? 'away' : pose, up + lift, flip]);
    }

    /** Where the shadow of the fastest is just now, or null. */
    ghostAt() {
        if (!this.ghost || !this.started) return null;
        const { track } = this.ghost;
        const at = this.runner.time / EVERY;
        const [now, next] = [track[Math.min(track.length - 1, Math.floor(at))], track[Math.min(track.length - 1, Math.floor(at) + 1)]];
        return { x: now[0] + (next[0] - now[0]) * (at % 1), pose: now[1], up: now[2], flip: now[3] };
    }

    /** What has happened to the runner, for eyes and ears; `rules` of the station where it was. */
    hear(what, rules) {
        const { runner, synth } = this;
        if (what === 'jump') sounds.playJump(synth);
        else if (what === 'land') sounds.playLand(synth);
        else if (what === 'stitch') {
            sounds.playStitch(synth);
            this.say('A STITCH! BREATHE!', 1.8);
        } else if (what === 'waits') this.say('AFTER YOU...', 1);
        else if (what === 'presses') { noises.playSquirm(synth); this.say('THE WHEAT WANTS OUT.', 1.6); } else if (what === 'crossed') { noises.playSquirm(synth); this.say('NOT WITH THESE LEGS!', 1); } else if (what === 'off') { noises.playOff(synth); this.say('2 KM? RUN!', 1.4); } else if (what === 'must') { noises.playOff(synth); playGasp(synth); this.say('NOW! NOW! NOW!', 1.4); } else if (what === 'split') this.passStation();
        else if (what === 'finish') this.arrive();
        else if (what === 'lap') this.lapDone();
        else if (runner.mishap && what !== 'missed') this.stumble();
        else if (rules) this.atStation(what, rules);
    }

    gulp(dt) {
        const { station } = this.runner;
        this.next.gulp -= dt;
        if (!station?.rules.flows || this.next.gulp > 0) return;
        if (station.id === 'loo') {
            this.next.gulp = TRICKLES;
            noises.playTrickle(this.synth, station.rules.place, this.drops++);
            return;
        }
        this.next.gulp = GULPS;
        noises.playGulp(this.synth, station.rules.left);
    }

    /** What happens at a station: each has its own words. */
    atStation(what, rules) {
        const { synth } = this;
        const tell = {
            turns: () => noises.playTurn(synth),
            moves: () => noises.playShuffle(synth),
            pushed: () => noises.playShuffle(synth),
            elbow: () => { noises.playElbow(synth); this.shakeTimer = 0.15; this.say('BACK OF THE QUEUE!', 1.2); },
            served: () => { noises.playServed(synth); this.say('ONE WHEAT. DOWN IN ONE!', 1.4); },
            sneeze: () => { noises.playSneeze(synth); this.shakeTimer = 0.2; this.say('FOAM IN THE NOSE!', 1.2); },
            empty: () => { noises.playAah(synth); playOvation(synth, 0.4, 0.1); this.say('EMPTY!', 1); },
            gone: () => { playGroan(synth); this.say('THE INNKEEPER HELPED.', 1.4); },
            throw: () => noises.playThrow(synth),
            hit: () => { noises.playCans(synth, 6 - rules.left); this.shakeTimer = 0.08; },
            thud: () => noises.playCanvasThud(synth),
            cleared: () => { playOvation(synth, 0.6, 0.1); this.say('ALL SIX! NO LAPS!', 1.4); },
            enough: () => { playGroan(synth); this.say(`${numbers[rules.left]} LEFT: ${rules.left} ${rules.left > 1 ? 'LAPS' : 'LAP'}!`, 1.8); },
            chosen: () => { noises.playSizzle(synth); this.say(rules.kind === 'long' ? 'HALF A METRE. RESPECT.' : 'A SMALL ONE. HM.', 1.2); },
            blow: () => noises.playBlow(synth),
            bite: () => noises.playSnap(synth, rules.eaten),
            burnt: () => { noises.playHot(synth); this.shakeTimer = 0.15; this.say('HOT! HOT! HOT!', 1.2); },
            choke: () => { noises.playChoke(synth); this.say('CHEW FIRST!', 1); },
            eaten: () => { noises.playBelch(synth, rules.kind === 'long'); this.say(rules.kind === 'long' ? 'STRONG AS AN OX!' : 'LIGHT ON YOUR FEET!', 1.4); },
            rattle: () => noises.playRattle(synth),
            occupied: () => { noises.playOccupied(synth); this.say('SINCE FOUR O\'CLOCK.', 1.2); },
            found: () => { noises.playIdea(synth); this.say(SPOTS[rules.place].found, 1.2); },
            comes: () => noises.playComes(synth, rules.place),
            caught: () => { noises.playScold(synth, rules.place); this.shakeTimer = 0.15; this.say(SPOTS[rules.place].caught, 1.2); },
            relief: () => { noises.playRelief(synth, rules.place); this.say(SPOTS[rules.place].thanks, 1.6); },
            raise: () => noises.playRaise(synth),
            strike: () => { noises.playStrike(synth, Math.min(1, rules.force / 0.93)); this.shakeTimer = 0.12; },
            mark: () => this.say(`ONLY ${rules.mark}!`, 1),
            bell: () => { noises.playBell(synth); playOvation(synth, 0.8, 0.05); this.say('DING!', 1.2); },
            smith: () => { noises.playStrike(synth, 1); this.say('THE SMITH: ONE FINGER.', 1.4); }
        }[what];
        tell?.();
    }

    lapDone() {
        const { laps } = this.runner;
        sounds.playHonk(this.synth);
        if (!laps) this.say('THE GOOSE IS HAPPY.', 1.2);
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

    /** Somebody rings a bell and chalks up the time. */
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
        const rating = score >= 9.5 ? 'FASTER THAN CLOSING TIME!' : score >= 7.5 ? 'ONLY DUST WAS LEFT!' : score >= 5 ? 'ONE GOOD LEG!' : score >= 3 ? 'SCENIC ROUTE!' : 'THE SUN WAS FASTER!';
        return { value, score, mistakes: runner.hits + runner.stitches + runner.slips, rating, details: `BUMPS:${runner.hits} SLIPS:${runner.slips}` };
    }

    get alarmed() { const { does, station } = this.runner; return [DOES.DOWN, DOES.STITCH].includes(does) || station?.rules.stunned > 0 || Boolean(station?.rules.busy); }

    controls() {
        return { mode: 'split', labels: { a: 'RUN', start: '—', b: 'JUMP', startDim: true } };
    }

    render(ctx) {
        this.withShake(ctx, () => drawScene(ctx, this));
        this.particles.draw(ctx);
        if (!this.started && !prepare(ctx, this.prepared++, this.early, this.player.look)) this.prepared = Infinity;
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
