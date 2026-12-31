import { view } from '../../render/view.js';
import { FAREWELL_BUTTONS, PHOTO_BUTTONS, drawFooterButtons, hitFooterButton } from '../../shared/FooterButtons.js';
import { heart } from '../../shared/trickArt.js';
import { playStamp } from '../../shared/inn/sounds.js';
import { burp, engine, honk } from '../../shared/athlete/rituals/sounds.js';
import { playSweep } from '../../shared/tent/morningSounds.js';
import { playMoo } from '../opening/sounds.js';
import Fireworks from './Fireworks.js';
import Heave from './Heave.js';
import { drawDancePicture, onEasel } from './dancePicture.js';
import { playAsks, playFlash, playHau, playLift, playNoise, playPull, playQuak, playRuck, playStuck, playYes } from './farewellSounds.js';
import { drawFlagPicture } from './flagPicture.js';
import { takePhoto } from './groupPhoto.js';
import { FLOOR, NOISES, SIGNS, coupleAt } from './lastDance.js';
import { PHOTO, drawPhotoOnWall, drawPhotoPicture } from './photoPicture.js';
import { takeHome } from './takeHome.js';

const HASTE = 0.35;         // s before the point of a picture at which somebody in a hurry gets on
const ROCKETS = 0.6;        // s from one to the next, as long as there are any left
const HEART = 1.6;          // s that one is in the air
const HEARTS = 6;
const LOCK = 0.4;           // s after which a double tap is over

/**
 * How a first prize-giving of an evening ends, once everybody has been honoured on the podium: 'flag', everybody at one rope against the
 * Lower Village (Heave.js); 'photo', all of them in one picture (groupPhoto.js); 'dance', the last one, during which somebody can go home
 * (lastDance.js). PrizeGiving.js says which of them it is; this is what happens in them, what is to be heard and what is to be seen.
 */
export default class Farewell {
    /** `song`: () => the lullaby; `signs`: Signs.js, those of the podium; `keep(looks)`: the photograph is for the wall of the office as well. */
    constructor({ renderer, synth, musicPlayer, input, song = () => null, signs, band, actors, keep = () => {} }) {
        Object.assign(this, { renderer, synth, musicPlayer, input, song, signs, band, actors, keep });
        this.heave = new Heave();
        this.sparks = new Fireworks();
        this.start();
    }

    /** `results`: best first, promille included; `label`: what the beam says about the anthem. */
    start({ results = [], label = '' } = {}) {
        Object.assign(this, { results, label, picture: null, time: 0, photo: null, hangs: null, hearts: [], played: 0 });
        this.winner = results[0] ?? null;
    }

    show(picture) {
        Object.assign(this, { picture, time: 0, news: 0, hangs: null, hearts: [], played: 0 });
        if (picture === 'flag') {
            this.heave.reset();
            this.sparks.reset();
            this.sing();
        } else if (picture === 'photo') {
            this.photo = null;
            if (!this.musicPlayer?.isPlaying) this.sing({ startAtChorus: true });
        } else {
            this.signs.reset();
            this.musicPlayer?.playTrack(this.song(), 0, { loop: true });
        }
    }

    /** The anthem, or what the rope allows of it: with every RUCK the band gets on by another bar. */
    sing(options = {}) {
        if (this.winner?.sponsor) this.musicPlayer?.playSponsorAnthem(this.winner.sponsor, this.winner.promille ?? 0, { loop: true, ...options });
    }
    hush() {
        if (this.musicPlayer?.isPlaying) this.played = this.musicPlayer.getCurrentBeat();
        this.musicPlayer?.stop();
    }

    /** From now on there are signs. */
    get isOver() { return this.picture === 'dance' && this.time >= SIGNS; }
    get isPulling() { return this.picture === 'flag' && this.heave.up === null; }

    /** Hands: on the rope, if there is one. Whoever taps while the two of them dance wishes them well. */
    pull(many) {
        if (this.isPulling) {
            if (this.heave.pull(many)) playPull(this.synth, this.heave.taps);
            return true;
        }
        if (this.picture !== 'dance') return false;
        if (this.hearts.length < HEARTS) this.hearts.push({ at: this.time, dx: ((this.hearts.length * 7) % 5) * 5 - 10 });
        return true;
    }

    /** SHORTER, PLEASE: to the point of this picture; true if there is none any more. */
    shorten() {
        const { picture, heave } = this;
        if (picture === 'flag') {
            if (heave.up !== null) return true;
            heave.finish();
            this.isUp();
        } else if (picture === 'photo') {
            if (this.time >= PHOTO.flash - HASTE) return true;
            this.time = PHOTO.flash - HASTE;
        } else this.time = Math.max(this.time, SIGNS - 0.01);
        return false;
    }

    /** The phone has been in a pocket: only the music has to begin again. */
    resume() {
        if (this.picture === 'dance') this.musicPlayer?.playTrack(this.song(), 0, { loop: true });
        else this.show(this.picture);
    }

    /** True once this picture is over; the last one never is. */
    update(dt) {
        const before = this.time;
        this.time += dt;
        const passes = (moment) => before < moment && this.time >= moment;
        const beat = this.musicPlayer?.isPlaying ? this.musicPlayer.getCurrentBeat() : null;
        this.band.update(dt, { notes: this.musicPlayer?.getNotes?.() ?? null, beat });
        this.beat = beat;
        this.sparks.update(dt);
        if (this.picture === 'flag') return this.raise(dt);
        if (this.picture === 'photo') return this.pose(dt, passes);
        this.dance(dt, passes);
        return false;
    }

    raise(dt) {
        const { heave, synth } = this;
        const lifted = heave.dragged > 0.55;
        for (const news of heave.update(dt)) {
            if (news === 'stuck') {
                this.hush();
                playStuck(synth);
            } else if (news === 'hau') {
                this.hush();
                playHau(synth);
            } else if (news === 'ruck') {
                playRuck(synth, heave.power);
                if (heave.up === null) this.sing({ startAtBeat: Math.floor(this.played) });
            } else this.isUp();
        }
        if (!lifted && heave.dragged > 0.55) playLift(synth);
        if (heave.up !== null && this.sparks.isDue(dt, ROCKETS)) this.rocket();
        return heave.isOver;
    }

    isUp() {
        this.sing({ startAtChorus: true });
        this.synth?.playCrowdCheerSFX?.(1.2);
        this.rocket();
    }

    rocket() {
        this.sparks.rocket(view.left + 36 + Math.random() * (view.width - 72), 34 + Math.random() * 40, this.winner?.sponsor?.ui_accent);
        this.synth?.playFireworkSFX?.();
    }

    pose(dt, passes) {
        const { synth } = this;
        if (this.time < PHOTO.cheese && this.sparks.isDue(dt, ROCKETS * 1.6)) this.rocket();
        if (passes(PHOTO.looks)) playAsks(synth);
        if (passes(PHOTO.cheese)) playAsks(synth, true);
        PHOTO.pops.forEach((pop, i) => { if (passes(pop)) playYes(synth, i); });
        if (passes(PHOTO.flash)) {
            this.musicPlayer?.stop();
            playFlash(synth);
            this.keep(this.results.map(({ look }) => look));
        }
        if (passes(PHOTO.hangs + 0.5)) playStamp(synth);
        if (passes(PHOTO.croaks)) playQuak(synth);
        return this.time >= PHOTO.lasts;
    }

    dance(dt, passes) {
        const { synth, actors: { he, she } } = this;
        const couple = coupleAt(this.time);
        for (const [actor, { pose }] of [[he, couple.he], [she, couple.she]]) {
            actor.play(pose, { once: pose === 'puts' });
            if (pose === 'dance') actor.at = actor.tags.get(pose)[0] + couple.step;
            else actor.update(dt);
        }
        this.hearts = this.hearts.filter(({ at }) => this.time - at < HEART);
        for (const [moment, what] of NOISES) {
            if (!passes(moment)) continue;
            const known = { moo: () => playMoo(synth, 0.8), burp: () => burp(synth), honk: () => honk(synth), engine: () => engine(synth), sweep: () => playSweep(synth) }[what];
            if (known) known();
            else playNoise(synth, what);
        }
        if (passes(SIGNS)) this.signs.put(FAREWELL_BUTTONS, 0.6);
    }

    // --- The photograph, once more ----------------------------------------------------------------------------------------

    /** It can be looked at for as long as somebody wants to. */
    hang(shown) {
        this.hangs = shown ? 0 : null;
        this.taken = null;
        this.signs.lock = LOCK;
    }

    /** Keys in front of it. */
    look(dt, input) {
        this.hangs += dt;
        if (this.signs.lock > 0) return;
        if (input.isJustPressed('START')) this.choose('home');
        else if (['BUTTON_B', 'BUTTON_A', 'ROW_UP'].some((key) => input.isJustPressed(key))) this.choose('back');
    }

    /** `id` of a sign, or null for anywhere else: that takes it away again. */
    choose(id) {
        this.synth?.playSelectSFX?.();
        if (id !== 'home') return this.hang(false);
        this.signs.lock = LOCK;
        takeHome(this.photo).then((how) => { this.taken = how; });
    }

    tap(vx, vy) {
        if (this.signs.lock > 0) return;
        if (this.hangs !== null) this.choose(hitFooterButton(PHOTO_BUTTONS, vx, vy));
        else if (this.isOver && onEasel(vx, vy)) this.signs.choose('photo');
        else if (!this.signs.tap(vx, vy)) this.pull(1);
    }

    // --- What is to be seen --------------------------------------------------------------------------------------------------

    /** Two words for the beam. */
    get heading() {
        if (this.hangs !== null) return ['DABEI', this.taken === 'failed' ? 'IT WILL NOT COME OFF.' : this.taken ? 'IT IS YOURS.' : 'ALL OF US'];
        if (this.picture === 'flag') return ['THE PRIZE-GIVING', this.isPulling ? 'EVERYBODY PULL!' : this.label];
        return this.picture === 'photo' ? ['THE PRIZE-GIVING', 'ALL OF US'] : ['GOOD NIGHT!', '9 A.M.'];
    }

    /** `village`: draws the first row. */
    render(village) {
        const { ctx } = this.renderer;
        const { time, results, band, beat, sparks } = this;
        const mobile = Boolean(this.input?.isMobileMode());
        const blink = Math.floor(time * 3) % 2 === 0;
        if (this.picture !== 'flag') this.photo ??= takePhoto(results);
        if (this.hangs !== null) {
            drawPhotoOnWall(ctx, this.photo);
            drawFooterButtons(ctx, PHOTO_BUTTONS, { mobile, blink });
        } else if (this.picture === 'flag') {
            drawFlagPicture(ctx, { heave: this.heave, players: results, sponsor: this.winner?.sponsor, band, beat, village, sparks: () => sparks.draw(ctx) });
        } else if (this.picture === 'photo') {
            drawPhotoPicture(ctx, { time, players: results, beat, photo: this.photo, sparks: () => sparks.draw(ctx) });
        } else {
            drawDancePicture(ctx, { time, looks: results.map(({ look }) => look), sponsor: this.winner?.sponsor, band, beat, ...this.actors, blush: time > 1.5 ? 1 : 0 });
            this.hearts.forEach(({ at, dx }) => heart(ctx, 160 + dx + Math.round(Math.sin((time - at) * 5 + dx) * 2), Math.round(FLOOR - 44 - (time - at) * 26), { big: dx % 2 === 0 }));
            if (this.isOver) this.signs.draw(ctx, time);
        }
        this.renderer.renderStatusHeader(...this.heading);
    }
}
