import DisciplineRun from '../DisciplineRun.js';
import { playClink, playGold, playHic } from '../../shared/trickSounds.js';
import { playGasp, playGroan, playOvation, playYuck } from '../../shared/tent/tentSounds.js';
import { perkIdOf } from '../../shared/athlete/perks.js';
import Runner, { DOES } from './Runner.js';
import { KIDS, KINDS, LONG, MANY, SHORT, dice } from './course.js';
import { FALLS } from './finish.js';
import { callsFor, drawHud } from './hud.js';
import { drawRitualFrame, drawScene, poseOf, prepare } from './scene.js';
import { BACK, ENDS, STOPS, TURNS } from './stations/Ride.js';
import * as noises from './stations/sounds.js';
import { SPOTS } from './stations/spots.js';
import * as sounds from './sounds.js';
import * as jokes from './trickNoises.js';
import { LINES } from './tricks.js';

const SONG = 'cancan', WALTZ = 'wellen', RETURN = 'wellen_retour';
const PACE = { rests: 0.96, bursts: 1.24, flies: 1.34, dreams: 0.62 };  // of the song: at rest, with the heart in the throat, on a cow or in the air, and asleep
const EVERY = 0.1;                              // s between two notes about where somebody was
const HOPP = 1.6;                               // s between two shouts from beside the way
const STEP = { run: 13, jog: 10 };              // px
const GULPS = 0.27;                             // s between two of them
const TRICKLES = 0.085;
const PANS = 340;                               // px/s: how fast the picture catches up with somebody who has left a station
const numbers = ['NONE', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];

const clamp = (v, from, to) => Math.max(from, Math.min(to, v));

/** What so many seconds are worth, 1.0 to 10.0, on each of the courses; with the children the jury is in no hurry. */
const PAR = new Map([[LONG, [87.7, 21.5]], [SHORT, [67.7, 16.5]], [KIDS, [73.5, 26]]]);
export const scoreOf = (seconds, course = LONG) => {
    const [from, falls] = PAR.get(course);
    return clamp(Math.round((1 + 8.8 * Math.exp(-(seconds - from) / falls)) * 10) / 10, 1, 10);
};
const SPAT = 1;                                 // point, for whoever has not kept it down
/** Every bump has cost time already; the jury only sees what is left of them on the clothes: one stain for so many, and no more than that. */
const STAINS = { each: 4, most: 2 };
export const stainsOf = ({ hits, stitches, slips }) => Math.min(STAINS.most, Math.floor((hits + stitches + slips) / STAINS.each));

/**
 * What is the same for everybody who runs on one evening: what lies in the way, the shadow of the fastest, and who is
 * lying in the grass behind the line already.
 * A new one begins with whoever runs first.
 */
let evening = null;
const newEvening = () => ({ seed: 1 + Math.floor(Math.random() * 100000), ghost: null, field: [] });
/** For the tab (core/SavedGame.js): whoever has yet to run shall meet the same drunks after an empty battery. */
export const memory = {
    take: () => evening,
    give: (kept) => { evening = Number.isFinite(kept?.seed) && Array.isArray(kept.field) ? kept : null; }
};

/** One run across the whole fair. The rules are in Runner.js, the way is in course.js. */
export default class FairRun extends DisciplineRun {
    constructor(context) {
        super(context);
        const fresh = !evening || (this.early ? !this.again : !context.best);
        if (fresh) evening = newEvening();
        this.evening = evening;
        this.course = context.kids ? KIDS : (context.field ?? 1) >= MANY ? SHORT : LONG;
        this.runner = new Runner(this.player, this.course.obstacles(dice(evening.seed)), { course: this.course, random: dice(evening.seed + 7), perk: perkIdOf(this.player) }); // the same queue as well
        this.ghost = evening.ghost;     // { look, time, splits, track }, or null
        this.track = [];                // [x, pose, up, flip] every tenth of a second
        this.hitAt = this.runner.way.map(() => null);
        this.time = 0;
        this.beat = 0;
        this.started = false;
        this.over = false;
        this.finale = FALLS.all;
        this.since = 0;                 // s that it has been over
        this.field = this.early ? [] : [...evening.field];
        this.official = this.course !== SHORT;  // no world records on the short one; the children have only one
        this.steps = 0;
        this.next = { heart: 0, hopp: 0, note: 0, gulp: 0, trick: 0 };
        this.golden = [false, false]; // barrels
        this.drops = 0;
        this.returns = false;           // the chairoplane goes backwards
        this.pan = 0;                   // px that the picture is still behind
        this.award = null;              // { id, at }: the last gingerbread heart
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
        this.strikeUp(SONG);
        this.say('RUN!', 1);
    }

    /** The band, or whoever has the barrel organ; quieter than on its own, because there is a lot to be heard besides. */
    strikeUp(song) {
        const track = this.musicPlayer?.getTrack?.(song);
        if (track) this.musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * 0.72 }, 0, { loop: true, lookAhead: 0.6 });
    }

    /** How fast it goes: with the pulse; on the chairoplane with the man at the lever. */
    get pace() {
        const { runner } = this;
        if (runner.does === DOES.RIDES || runner.does === DOES.ROCKET) return PACE.flies;
        if (runner.does === DOES.DREAMS) return PACE.dreams;
        if (runner.station?.id !== 'carousel') return PACE.rests + (PACE.bursts - PACE.rests) * runner.pulse ** 1.5;
        const { bar } = runner.station.rules;
        const slows = bar < BACK ? (bar - TURNS) / (BACK - TURNS) : (bar - STOPS) / (ENDS - STOPS);
        return 1 - 0.5 * clamp(slows, 0, 1);
    }

    play(dt, input) {
        const { runner, synth } = this;
        const stepsBefore = this.footfalls();
        const { x: before, station } = runner;
        const news = runner.update(dt, input.isPressed('BUTTON_A'), input.isPressed('BUTTON_B'));
        if (news.includes('leaves')) this.pan = before - runner.x;
        else this.pan = Math.sign(this.pan) * Math.max(0, Math.abs(this.pan) - PANS * dt);
        news.forEach((what) => this.hear(what, station?.rules));
        const golden = callsFor(runner.station).map(Boolean);
        golden.forEach((now, side) => { if (now && !this.golden[side]) playGold(synth, side ? 0.4 : -0.4); });
        this.golden = golden;
        this.gulp(dt);
        this.carryOn(dt);
        this.note(dt);
        this.musicPlayer?.setPace?.(this.pace);
        this.turnRound(station);

        if ([DOES.RUNS, DOES.LAPS].includes(runner.does) && !runner.flies && this.footfalls() !== stepsBefore && this.steps++ % 2 === 0) sounds.playFoot(synth, this.steps >> 1, runner.speed > 84);
        this.next.heart -= dt;
        if (runner.pulse > 0.7 && this.next.heart <= 0) {
            this.next.heart = 0.62 - runner.pulse * 0.28;
            sounds.playHeartbeat(synth, 0.05 + (runner.pulse - 0.7) * 0.25);
        }
        this.next.hopp -= dt;
        if (this.next.hopp <= 0 && runner.speed > 84 && this.course.props.some(({ what, x }) => what === 'table' && Math.abs(x + 30 - runner.x) < 60)) {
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
        return { x: now[0] + (next[0] - now[0]) * (at % 1), pose: now[1], up: now[2], flip: now[3], gone: at > track.length + 4 }; // by then they lie in the grass themselves
    }

    /** What has happened to the runner, for eyes and ears; `rules` of the station where it was. */
    hear(what, rules) {
        const { runner, synth } = this;
        if (what === 'trick') this.showTrick();
        else if (what === 'hic') playHic(synth);
        else if (what === 'heart') {
            this.award = { id: runner.hearts.at(-1), at: this.time };
            noises.playHeart(synth);
            playOvation(synth, 0.35, 0.15);
        }
        else if (what === 'kiss') { jokes.playLick(synth); this.say('A KISS FOR THE RIDE!', 1.2); } else if (what === 'jump') sounds.playJump(synth);
        else if (what === 'land') sounds.playLand(synth);
        else if (what === 'stitch') {
            sounds.playStitch(synth);
            this.say('A STITCH! BREATHE!', 1.8);
        } else if (what === 'waits') this.say('AFTER YOU...', 1);
        else if (what === 'presses' && rules?.asleep) return; // in the dream it is a waterfall
        else if (what === 'presses') { noises.playSquirm(synth); this.say('THE WHEAT WANTS OUT.', 1.6); } else if (what === 'crossed') { noises.playSquirm(synth); this.say('NOT WITH THESE LEGS!', 1); } else if ((what === 'off' || what === 'must') && runner.station?.rules.phase === 'ANGEL') return; // no need to run
        else if (what === 'off') { noises.playOff(synth); this.say('2 KM? RUN!', 1.4); } else if (what === 'must') { noises.playOff(synth); playGasp(synth); this.say('NOW! NOW! NOW!', 1.4); } else if (what === 'split') this.passStation();
        else if (what === 'finish') this.arrive();
        else if (what === 'lap') this.lapDone();
        else if (runner.mishap && what !== 'missed') this.stumble();
        else if (rules) this.atStation(what, rules);
    }

    /** The organ plays it the other way round as soon as it goes the other way round. */
    turnRound(station) {
        if (station?.id !== 'carousel') return;
        const { bar } = station.rules;
        if (bar >= BACK && !this.returns) {
            this.returns = true;
            this.strikeUp(RETURN);
        }
        if (!this.runner.station) this.strikeUp(SONG);
    }

    gulp(dt) {
        const { station } = this.runner;
        this.next.gulp -= dt;
        if (!station?.rules.flows || this.next.gulp > 0) return;
        if (station.id === 'loo') {
            this.next.gulp = TRICKLES * (1.25 - station.rules.rush * 0.55);
            noises.playTrickle(this.synth, station.rules.place, this.drops++);
            return;
        }
        this.next.gulp = GULPS * (station.rules.gushes ? 0.62 : 1);
        noises.playGulp(this.synth, station.rules.left);
    }

    /** What there is to hear and to read when it is somebody's great moment. */
    showTrick() {
        const { runner, synth } = this;
        ({
            regular: jokes.playReserved, charmer: (it) => { sounds.playMoo(it, 0); jokes.playGallop(it); }, fart: jokes.playLaunch,
            yodel: jokes.playValley, lucky: jokes.playHeaven
        })[runner.perk]?.(synth);
        if (runner.perk === 'fart') this.shakeTimer = 0.3;
        if (['sleeper', 'turbo', 'liver'].includes(runner.perk)) return; // theirs comes a little later (atStation)
        this.say(LINES[this.player.look], 1.8);
    }

    /** Hooves, popping and snoring, for as long as it takes. */
    carryOn(dt) {
        const { runner, synth } = this;
        this.next.trick -= dt;
        const sleeps = runner.does === DOES.DREAMS || runner.station?.rules.asleep;
        const rides = runner.does === DOES.RIDES && runner.kissing === null;
        if (this.next.trick > 0 || !(sleeps || rides || runner.does === DOES.ROCKET)) return;
        this.next.trick = sleeps ? 1.35 : rides ? 0.36 : 0.26;
        this.beats = (this.beats ?? 0) + 1;
        if (sleeps) jokes.playSnore(synth);
        else if (rides) jokes.playGallop(synth, this.beats);
        else if (runner.age > 0.8) jokes.playPopping(synth, this.beats);
    }

    /** What happens at a station: each has its own words. */
    atStation(what, rules) {
        const { synth } = this;
        const tell = {
            turns: () => noises.playTurn(synth),
            moves: () => noises.playShuffle(synth),
            pushed: () => noises.playShuffle(synth),
            elbow: () => { noises.playElbow(synth); this.shakeTimer = 0.15; this.say('BACK OF THE QUEUE!', 1.2); },
            served: () => { noises.playServed(synth); this.say(rules.cloud === undefined ? 'ONE WHEAT. DOWN IN ONE!' : 'CATCH THE SUGAR: [A]!', 1.6); },
            sneeze: () => { noises.playSneeze(synth); this.shakeTimer = 0.2; this.say('FOAM IN THE NOSE!', 1.2); },
            empty: () => { noises.playAah(synth); playOvation(synth, 0.4, 0.1); this.say(rules.cloud === undefined ? 'EMPTY!' : 'NOSE: STICKY!', 1); },
            tuft: () => noises.playTuft(synth, rules.cloud, false),
            fluffy: () => noises.playTuft(synth, rules.cloud, true),
            air: () => { noises.playAir(synth); this.say('ONLY AIR!', 0.8); },
            made: () => { noises.playCloud(synth); playOvation(synth, 0.35, 0.1); this.say('BIGGER THAN YOUR HEAD!', 1.3); },
            nibble: () => noises.playNibble(synth, rules.bites),
            gone: () => { playGroan(synth); this.say(rules.cloud === undefined ? 'THE INNKEEPER HELPED.' : 'THE WIND HAS TAKEN IT.', 1.4); },
            throw: () => noises.playThrow(synth),
            hit: () => { noises.playCans(synth, 6 - rules.left); this.shakeTimer = 0.08; },
            thud: () => noises.playCanvasThud(synth),
            cleared: () => { playOvation(synth, 0.6, 0.1); this.say('ALL SIX! NO LAPS!', 1.4); },
            struck: () => { noises.playCans(synth, 6); playOvation(synth, 0.9, 0.1); this.shakeTimer = 0.2; this.say('ALL OF THEM! WITH ONE!', 1.6); },
            enough: () => { playGroan(synth); this.say(`${numbers[rules.left]} LEFT: ${rules.left} ${rules.left > 1 ? 'LAPS' : 'LAP'}!`, 1.8); },
            chosen: () => { noises.playSizzle(synth); this.say(rules.kind === 'long' ? 'HALF A METRE. RESPECT.' : 'A SMALL ONE. HM.', 1.2); },
            blow: () => noises.playBlow(synth),
            bite: () => noises.playSnap(synth, rules.eaten, rules.row),
            burnt: () => { noises.playHot(synth); this.shakeTimer = 0.15; this.say('HOT! HOT! HOT!', 1.2); },
            choke: () => { noises.playChoke(synth); this.say('CHEW FIRST!', 1); },
            eaten: () => { noises.playBelch(synth, rules.kind === 'long'); this.say(rules.kind === 'long' ? 'STRONG AS AN OX!' : 'LIGHT ON YOUR FEET!', 1.4); },
            rattle: () => noises.playRattle(synth),
            occupied: () => { noises.playOccupied(synth); this.say('SINCE FOUR O\'CLOCK.', 1.2); },
            found: () => { noises.playIdea(synth); this.say(SPOTS[rules.place].found, 1.2); },
            comes: () => noises.playComes(synth, rules.place),
            caught: () => { noises.playScold(synth, rules.place); this.shakeTimer = 0.15; this.say(SPOTS[rules.place].caught, 1.2); },
            relief: () => { if (rules.phase === 'THRONE') { jokes.playFlush(synth); this.say('EVEN WITH PAPER!', 1.6); return; } noises.playRelief(synth, rules.place); this.say(SPOTS[rules.place].thanks, 1.6); },
            free: () => { noises.playIdea(synth); this.say('FREE! AND CLEAN!', 1.2); },
            inhales: () => { jokes.playInhale(synth); this.shakeTimer = 0.15; this.say(LINES[this.player.look], 1.4); },
            bows: () => { noises.playRaise(synth); this.say(LINES[this.player.look], 1.4); },
            clang: () => { jokes.playForehead(synth); this.shakeTimer = 0.25; },
            sleeps: () => { jokes.playDozeOff(synth); this.next.trick = 1.2; this.say(LINES[this.player.look], 1.6); },
            great: () => noises.playBim(synth, true),
            good: () => noises.playBim(synth, false),
            missed: () => this.say('WHERE IS THE CHURCH?', 1),
            cow: () => { sounds.playMoo(synth, 0); this.say('THAT WAS A COW.', 1); },
            rises: () => { noises.playRising(synth); if (!this.risen) this.say('IT COMES UP! SWALLOW: [B]', 1.4); this.risen = true; },
            gulp: () => { noises.playSwallowed(synth); this.say('DOWN AGAIN!', 0.9); },
            dry: () => noises.playSwallowed(synth),
            up: () => { noises.playHick(synth); this.shakeTimer = 0.12; },
            backwards: () => { noises.playReverse(synth); this.say('AND NOW BACKWARDS!', 1.6); },
            stops: () => sounds.playHorn(synth),
            spat: () => { noises.playSpat(synth); playYuck(synth); this.shakeTimer = 0.25; this.say('UMBRELLAS! MINUS 1!', 1.6); },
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
        if (this.runner.station?.id === 'carousel') this.strikeUp(WALTZ);
        const by = ghost ? splits[n] - ghost.splits[n] : null;
        this.split = { at: this.time, by };
        this.risen = false;
        sounds.playSplit(synth, by === null || by <= 0);
        playOvation(synth, 0.3, 0.1);
        const gap = by === null ? '' : Math.abs(by) < 0.05 ? ' (LEVEL!)' : ` (${by > 0 ? '+' : '-'}${Math.abs(by).toFixed(1)})`;
        this.say(`${splits[n].toFixed(1)} s${gap}`, 1.8);
    }

    arrive() {
        const { runner, player } = this;
        this.over = true;
        if (runner.tricks.sleeper) { // the line is made of flour, and flour gets into the nose
            jokes.playRooster(this.synth);
            this.say('GOOD MORNING!', 1.4);
        }
        this.note(EVERY);
        if (!this.evening.ghost || runner.time < this.evening.ghost.time) this.evening.ghost = { look: player.look, name: player.name, time: runner.time, splits: [...runner.splits], track: this.track };
        if (!this.early) this.evening.field.push(player.look);
        this.particles.confetti(60);
        playOvation(this.synth, 0.9, 0.05);
        sounds.playSplit(this.synth, true);
        sounds.playRip(this.synth);
        this.musicPlayer?.setPace?.(1);
    }

    outcome() {
        const { runner } = this;
        const value = Math.round(runner.time * 10) / 10;
        const score = Math.max(1, Math.round((scoreOf(value, this.course) - (runner.spat ? SPAT : 0)) * 10) / 10);
        const rating = runner.spat ? 'MINUS 1: IT CAME BACK!' : runner.tried.length > 3 && runner.hearts.length === runner.tried.length ? 'ALL HEARTS ARE YOURS!' : score >= 9.5 ? 'BEFORE LAST ORDERS!' : score >= 7.5 ? 'ONLY DUST WAS LEFT!' : score >= 5 ? 'ONE GOOD LEG!' : score >= 3 ? 'SCENIC ROUTE!' : 'THE SUN WAS FASTER!';
        return { value, score, mistakes: stainsOf(runner), tricks: runner.tricks, rating, details: `HEARTS:${runner.hearts.length}/${runner.tried.length} BUMPS:${runner.hits}` };
    }

    celebrate(dt, time) {
        const before = this.since;
        this.since = time;
        const passes = (at) => before < at && time >= at;
        const { synth } = this;
        if (passes(FALLS.knees)) sounds.playFall(synth);
        if (passes(FALLS.flat)) sounds.playPant(synth);
        if (passes(FALLS.comes)) sounds.playBarrow(synth);
        if (passes(FALLS.hose)) this.say('FIRST AID: ONE MASS.', 1.7);
        if (this.course === KIDS) { // theirs is for the outside
            if (passes(FALLS.pours)) noises.playBucket(synth, FALLS.wakes - FALLS.pours);
        } else for (let at = FALLS.pours; at < FALLS.wakes - 0.1; at += GULPS) if (passes(at)) noises.playGulp(synth, 1 - (at - FALLS.pours) / (FALLS.wakes - FALLS.pours));
        if (passes(FALLS.wakes)) {
            sounds.playBoing(synth);
            sounds.playCloth(synth);
            this.particles.confetti(30);
        }
        if (passes(FALLS.stands)) {
            noises.playAah(synth);
            playOvation(synth, 0.8, 0.05);
            this.say('AND UP AGAIN!', 1.6);
        }
        if (passes(FALLS.stands + 0.9)) playClink(synth, 0);
    }

    get alarmed() { const { does, station } = this.runner; return [DOES.DOWN, DOES.STITCH].includes(does) || station?.rules.stunned > 0 || station?.rules.spits > 0 || Boolean(station?.rules.busy); }

    controls() {
        return { mode: 'split', labels: { a: 'RUN', start: '—', b: 'JUMP', startDim: true } };
    }

    render(ctx) {
        this.withShake(ctx, () => drawScene(ctx, this));
        this.particles.draw(ctx);
        if (!this.started && !prepare(ctx, this.prepared++, { day: this.early, look: this.player.look, course: this.course })) this.prepared = Infinity;
        if (this.warmUp?.acting) drawRitualFrame(ctx, this.warmUp);
        else if (!this.over) drawHud(ctx, this);
    }

    onPause() {
        super.onPause();
        this.musicPlayer?.stop();
    }

    destroy() {
        if ([SONG, WALTZ, RETURN].includes(this.musicPlayer?.currentTrackId)) this.musicPlayer.stop();
    }
}
