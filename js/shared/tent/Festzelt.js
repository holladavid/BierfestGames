/**
 * The tent every contest takes place in, seen from the front of the stage: guests at their
 * table on the left, the brass band on the right, the crowd far behind and the first row in
 * front. The middle belongs to the event. On a wide screen the tent goes on to both sides
 * (render/view.js): more tables, more people, and they go along with everything.
 *
 * An event tells the tent three things, and everybody in it goes along:
 *   heat          0..1 how exciting it is right now
 *   pulse()       something was done well: they clap, bob and chant on it
 *   react(act)    something happened, see ACTS
 *
 * With `early` it is the morning before: hardly anybody is there yet, and they are cleaning (morning.js).
 */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { paintedWide } from '../../render/painted.js';
import { MAX_WING, STAGE, view } from '../../render/view.js';
import { drawMiniFlag } from '../Flags.js';
import { heart } from '../trickArt.js';
import BrassBand from './BrassBand.js';
import { drawHangings } from './hangings.js';
import { boxOn, bunting, canvasRoof, post, stageFloor, tableCloth } from './scenery.js';
import { drawGuest, LOOKS, swayOffset } from './SchunkelCrowd.js';
import { drawSparrow, drawWolpertinger } from './curiosities.js';
import { HECKLES, playHeckle } from './heckles.js';
import { drawDust, drawEmptyBench, drawSweeper, drawUpturned, EARLY_HECKLES, morningTent, sweeperAt, upturnedAt } from './morning.js';
import { playChirp, playSweep } from './morningSounds.js';
import { drawKnitting, drawSleeper } from './regulars.js';
import { drawBandName, drawHen, drawPeeper, drawPosters, drawShoes, POSTERS } from './tableLife.js';
import { TentHum } from './tentSounds.js';
import { drawWaitress } from './Waitress.js';

const FLOOR = 172;     // the boards of the stage
const TABLE = 113;     // top of the table and of the bandstand
const LEFT = 98;       // where the guests end
const RIGHT = 222;     // where the band begins
const HEM = 5;         // the cloth ends above the floor: there are shoes
const AISLE = 129;     // where the waitress walks, between the two tables
const HECKLE = { from: 1.2, pause: 5.5, seconds: 1.9 }; // s between two of them

/** What the tent does. Anything else means: watch, clap or chant, as the heat commands. */
export const ACTS = [
    'toast',  // mugs up, to the contestant
    'party',  // everybody on the benches
    'polite', // a little applause
    'gasp',   // wide eyes, held breath
    'groan',  // hands on the cheeks
    'nose',   // hold it!
    'hush',   // finger on the lips, lights down
    'swoon',  // hearts for eyes, and one of them faints
    'lean',   // drawn towards the middle
    'duck',   // under the table
    'pogo',   // jumping
    'jolt',   // one bump goes through all benches
    'breath', // nobody dares to breathe; the longer, the redder
    'count'   // all together, a finger up
];

const MUSICIANS = [
    { part: 'drums', x: 231, y: 98, head: 'short', h: [2, 1, 0] },
    { part: 'tuba', x: 267, y: 98, head: 'hat', h: [3, 1, 0] },
    { part: 'trombone', x: 293, y: 98, head: 'bald', h: [6, 6, 6] },
    { part: 'accordion', x: 230, y: 115, head: 'hat', h: [5, 5, 5] },
    { part: 'clarinet', x: 250, y: 115, head: 'braids', h: [7, 5, 1], H: [7, 7, 3] },
    { part: 'trumpet', x: 270, y: 115, head: 'hat', h: [3, 1, 0] },
    { part: 'horn', x: 296, y: 115, head: 'hat', h: [5, 2, 0] }
];

const GUESTS = [
    { row: 'rear', x: 12, seat: 98, look: 'wastl' },
    { row: 'rear', x: 32, seat: 98, look: 'leni' },
    { row: 'rear', x: 52, seat: 98, look: 'franz' },
    { row: 'rear', x: 72, seat: 98, look: 'zenzi' },
    { row: 'front', x: 3, seat: 114, look: 'oma', habit: 'knits' },
    { row: 'front', x: 22, seat: 114, look: 'sepp' },
    { row: 'front', x: 42, seat: 114, look: 'resi' },
    { row: 'front', x: 62, seat: 114, look: 'alois' },
    { row: 'front', x: 81, seat: 114, look: 'hansi', habit: 'sleeps' } // nearest to the stage, of all people
];
const FAINTS = 6; // whose heart is the weakest

/** The first row, from behind. */
const BACKS = [
    { x: 13, hair: [3, 1, 0], shirt: [1, 2, 5], hat: [0, 3, 1] },
    { x: 38, hair: [7, 5, 1], shirt: [5, 0, 1], braids: true },
    { x: 63, hair: [2, 1, 0], shirt: [0, 3, 1], hat: [2, 2, 2] },
    { x: 87, hair: [4, 2, 0], shirt: [5, 4, 3] },
    { x: 234, hair: [5, 5, 5], shirt: [2, 1, 0], hat: [0, 3, 1] },
    { x: 258, hair: [4, 1, 0], shirt: [0, 3, 4], braids: true },
    { x: 283, hair: [1, 1, 1], shirt: [5, 1, 1] },
    { x: 307, hair: [6, 4, 1], shirt: [1, 2, 5], hat: [3, 1, 0] }
];

/** `count` silhouettes over `width` pixels from x on. */
const silhouettes = (count, from, width) => Array.from({ length: count }, (_, i) => ({
    x: ((i * 53) % width) + from, y: 74 + ((i * 7) % 5) * 5, phase: i * 1.7, mug: i % 5 === 0,
    tone: [[2, 1, 1], [3, 2, 1], [2, 1, 2], [1, 1, 2]][i % 4]
})).sort((a, b) => a.y - b.y);
const FAR = [
    ...silhouettes(62, -3, 326),
    ...silhouettes(23, -MAX_WING - 5, MAX_WING - 2), ...silhouettes(23, STAGE.width + 4, MAX_WING - 2)
];

const BULBS = Array.from({ length: 35 }, (_, n) => {
    const i = n - 7; // the first seven hang to the left of the stage
    const x = 4 + i * 15.6;
    return { x: Math.round(x), y: Math.round(47 + 7 * Math.sin((((x + 208) % 104) / 104) * Math.PI)), group: (i + 9) % 3 };
});

/** Is any of it to be seen, `width` pixels from x on? */
const inView = (x, width) => x + width > view.left && x < view.right;

// --- Beside the stage --------------------------------------------------------

const SEAT = 19;       // pixels for one guest at a table
const BODY = 14;       // as wide as they are
const PLACE = 23;      // for one in the first row
const POSTS = [-5, 321]; // they carry the roof where the stage ends
const NEIGHBOURS = {   // from the stage outwards
    left: { front: ['gustl', 'kathi', 'sigi', 'burgl', 'franz'], rear: ['rosi', 'hansi', 'leni', 'gustl', 'kathi'] },
    right: { front: ['burgl', 'hansi', 'rosi', 'sigi', 'leni'], rear: ['sigi', 'kathi', 'gustl', 'rosi', 'hansi'] }
};
const NEIGHBOURS_BACKS = [
    { hair: [6, 3, 0], shirt: [6, 6, 6], braids: true }, { hair: [2, 1, 0], shirt: [4, 0, 1], hat: [1, 1, 2] },
    { hair: [6, 6, 6], shirt: [0, 2, 1] }, { hair: [5, 4, 1], shirt: [2, 3, 5], hat: [0, 3, 1] }
];

/**
 * Who sits in wings of that width: as many as fit whole, evenly spread. Nobody is cut in two
 * by the edge of the screen.
 */
export function neighbours(wing) {
    const room = wing - 8; // a post on one side, a little air on the other
    const seats = Math.floor(room / SEAT);
    const guests = [];
    for (const side of ['left', 'right']) {
        const at = (offset) => Math.round(side === 'left' ? -6 - offset - BODY : STAGE.width + 6 + offset);
        for (let n = 0; n < seats; n++) {
            guests.push({ row: 'front', x: at((n + 0.5) * (room / seats) - BODY / 2), seat: 114, look: NEIGHBOURS[side].front[n % 5] });
            const step = seats > 1 ? (room - BODY) / (seats - 1) : 0;
            guests.push({ row: 'rear', x: at(seats > 1 ? n * step : (room - BODY) / 2), seat: 98, look: NEIGHBOURS[side].rear[n % 5] });
        }
    }
    const places = Math.floor(wing / PLACE);
    const backs = [];
    for (let n = 0; n < places; n++) {
        const offset = Math.round((n + 0.5) * (wing / places));
        backs.push({ x: -offset, ...NEIGHBOURS_BACKS[n % 4] }, { x: STAGE.width + offset, ...NEIGHBOURS_BACKS[(n + 2) % 4] });
    }
    return { guests, backs };
}

/** Who is there in the morning: one has kept her seat since yesterday, the other has not left. */
const EARLY = GUESTS.filter(({ habit }) => habit);

let seated = { wing: -1 };
/** Everybody at the tables and in the first row; those on the stage's own seats come first. */
function people() {
    if (seated.wing !== view.wing) {
        const { guests, backs } = neighbours(view.wing);
        seated = { wing: view.wing, guests: [...GUESTS, ...guests], backs: [...BACKS, ...backs] };
    }
    return seated;
}

/** Where eyes and mouth are in the heads of schunkelSprites.js. */
const FACES = {
    hat: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    short: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    bun: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    bald: { eyes: [[3, 5], [5, 5]], mouth: [4, 8] },
    braids: { eyes: [[3, 5], [6, 5]], mouth: [4, 7] }
};

export default class Festzelt {
    constructor({ player = null, random = Math.random, early = false } = {}) {
        this.player = player;
        this.early = early;
        this.random = random;
        this.time = 0;
        this.heat = 0;
        this.gloom = 0;        // how far the lamps are down, 0..1
        this.act = null;
        this.actAge = 0;
        this.actFor = 0;
        this.beats = 0;        // pulses so far
        this.pulseAge = 9;
        this.musicBeat = null; // while a song plays they sway to it
        this.shouted = null;   // { text, until, right }
        this.clock = random() * 60;           // of the hen, who stops when the tent does
        this.poster = Math.floor(random() * POSTERS.length);
        this.nextHeckle = HECKLE.from;
        this.absent = [];      // 'waitress', 'dog': they are on the stage just now
        this.band = new BrassBand(random, { players: MUSICIANS, backY: 98 });
        this.hum = new TentHum();
    }

    /** `seconds` can be Infinity: until something else happens. */
    react(act, seconds, text = null) {
        this.act = act;
        this.actAge = 0;
        this.actFor = seconds;
        if (text) this.call(text, Math.min(seconds, 1.6));
    }

    /** Somebody at the table calls something out. */
    call(text, seconds) {
        this.shouted = { text, until: this.time + seconds };
    }

    pulse() {
        this.beats++;
        this.pulseAge = 0;
    }

    /**
     * notes: what the band plays, as MusicPlayer.getNotes() puts it, or null.
     * beat: the position in a song, if one is playing: then the whole tent sways to it.
     */
    update(dt, { heat = this.heat, notes = null, beat = null } = {}) {
        this.musicBeat = beat;
        this.time += dt;
        this.pulseAge += dt;
        this.heat += (heat - this.heat) * Math.min(1, dt * 5);
        // the lamps go down while everybody holds their breath
        const still = this.heat < 0.3 && (this.act === 'breath' || this.act === 'count');
        this.gloom += ((still ? 0.26 : 0) - this.gloom) * Math.min(1, dt * 3);
        if (this.act) {
            this.actAge += dt;
            if (this.actAge >= this.actFor) this.act = null;
        }
        if (this.shouted && this.time > this.shouted.until) this.shouted = null;
        if (!['hush', 'breath', 'gasp', 'nose'].includes(this.act)) this.clock += dt;
        this.heckle(dt);
        this.band.update(dt, { notes, beat });
        if (this.early) {
            this.hum.setHeat(0);
            this.tidy(dt);
            return;
        }
        const loud = { party: this.musicBeat === null ? 1 : 0.4, polite: 0.35, hush: 0.02, gasp: 0.06, groan: 0.2, breath: 0.005, count: 0.03 }[this.act] ?? 0.12 + this.heat * 0.6;
        this.hum.setHeat(loud);
    }

    /** Nothing is going on up there? Then somebody at the tables has something to say. */
    heckle(dt) {
        if (this.doing !== 'watch' && this.doing !== 'polite' && !(this.doing === 'clap' && this.pulseAge > 2)) {
            this.nextHeckle = Math.max(this.nextHeckle, HECKLE.from);
            return;
        }
        this.nextHeckle -= dt;
        if (this.nextHeckle > 0 || this.shouted) return;
        this.nextHeckle = HECKLE.pause + this.random() * 3;
        const lines = this.early ? EARLY_HECKLES : HECKLES;
        const text = lines[Math.floor(this.random() * lines.length)];
        this.call(text, HECKLE.seconds);
        playHeckle(this.hum.synth, text);
    }

    /** In the morning the tent sounds of a broom and of sparrows. */
    tidy(dt) {
        const strokes = (time) => { const { stroke, walking } = sweeperAt(time + 2, view.left); return walking ? -1 : Math.floor(stroke + 0.75); };
        const stroke = strokes(this.time);
        if (stroke > 0 && stroke !== strokes(this.time - dt) && this.heat < 0.3) playSweep(this.hum.synth);
        if (Math.floor(this.time / 4.3) !== Math.floor((this.time - dt) / 4.3) && this.heat < 0.3) playChirp(this.hum.synth, this.random());
    }

    /** What people do now: the current act, or what the heat makes of them. */
    get doing() {
        if (this.musicBeat !== null) return 'sway';
        if (this.act) return this.act;
        if (this.heat > 0.55) return 'chant';
        return this.heat > 0.12 ? 'clap' : 'watch';
    }

    // --- Behind the event -----------------------------------------------------

    drawBack(ctx) {
        (this.early ? morning : tent)(ctx);
        this.drawBulbs(ctx);
        if (this.early) drawDust(ctx, this.time);
        else this.drawFarCrowd(ctx);
        this.drawHangings(ctx);
        this.drawOddities(ctx);
        this.drawBanner(ctx);

        const { doing } = this;
        const guests = this.early ? EARLY : people().guests;
        const benches = (row, table) => { if (this.early) upturnedAt(view.wing, row).forEach(({ x, w }) => drawUpturned(ctx, x, table, w)); };
        benches('rear', 99);
        guests.forEach((guest, i) => { if (guest.row === 'rear') this.drawOne(ctx, guest, i, doing); });
        ctx.fillStyle = rgb([3, 1, 0]); // their table
        ctx.fillRect(view.left, 98, LEFT + view.wing, 2);
        ctx.fillRect(STAGE.width, 98, view.wing, 2);
        if (!this.absent.includes('waitress')) (this.early ? drawSweeper : drawWaitress)(ctx, this.time + 2, AISLE);
        guests.forEach((guest, i) => { if (guest.row === 'front') this.drawOne(ctx, guest, i, doing); });
        benches('front', TABLE + 1);

        drawHen(ctx, this, view.left + view.edge + 4, LEFT - 34, TABLE + 1);

        ctx.save();
        if (doing === 'jolt') ctx.translate(0, -this.bump());
        if (doing === 'duck') ctx.translate(1 + (Math.floor(this.time * 20) % 2), 0); // leaning into the storm
        this.band.draw(ctx, { beat: this.musicBeat, swaying: this.musicBeat !== null });
        ctx.restore();
        panels(ctx, TABLE);
        this.drawBelow(ctx, guests);
        if (doing === 'swoon' && !this.early) this.drawFainted(ctx);
        if (this.shouted) this.drawCall(ctx);
        if (doing === 'hush') this.dim(ctx);
        else {
            if (this.gloom > 0.02) this.dim(ctx, this.gloom);
            if (!this.early) this.drawSpotlight(ctx, doing);
        }
    }

    bump() {
        return Math.max(0, Math.round(4 * (1 - this.actAge * 5)));
    }

    drawBulbs(ctx) {
        const { doing, time } = this;
        const quick = doing === 'party' || doing === 'pogo';
        const step = Math.floor(quick ? time * 8 : this.beats) % 3;
        const green = doing === 'nose' && Math.floor(time * 12) % 2;
        for (const { x, y, group } of BULBS) {
            if (!inView(x - 1, 3)) continue;
            const lit = !this.early && doing !== 'hush' && (group === step || (quick && this.beats % 2));
            ctx.fillStyle = rgb(lit ? [6, 3, 0] : [3, 1, 0]);
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
            let colour = lit ? [7, 7, 4] : this.early ? [3, 3, 3] : [6, 4, 1];
            if (green) colour = [2, 7, 1];
            ctx.fillStyle = rgb(colour);
            ctx.fillRect(x, y, 1, 1);
        }
    }

    /** Hearts and pretzels over the tables beside the stage. */
    drawHangings(ctx) {
        drawHangings(ctx, this.time, ['party', 'pogo', 'jolt', 'duck'].includes(this.doing));
    }

    /** On the beam and the posts of the bays beside the stage. */
    drawOddities(ctx) {
        const { doing, time } = this;
        if (view.wing < 16) return;
        drawWolpertinger(ctx, -11, 60, { time, look: 1, down: doing === 'party' ? 0 : 1 });
        if (view.wing < 44 || ['party', 'pogo', 'jolt', 'duck', 'nose'].includes(doing)) return; // off they are
        const x = Math.max(view.left + view.edge + 3, -52);
        const near = Math.floor(time * 0.3) % 2 ? 2 : 0;
        drawSparrow(ctx, x + 14 - near, 30);
        drawSparrow(ctx, x, 30 - (Math.floor(time * 2.3) % 5 ? 0 : 1), true);
    }

    /** The cloths, and what is below and on them. */
    drawBelow(ctx, guests) {
        const { doing } = this;
        const taps = doing === 'sway' ? this.musicBeat % 1 < 0.5 : this.pulseAge < 0.14;
        drawShoes(ctx, guests.filter(({ row, x }) => row === 'front' && x < LEFT), FLOOR, taps ? 1 : 0);
        drawPosters(ctx, this.poster, LEFT, TABLE + 9);
        drawBandName(ctx, 249, TABLE + 14);
        if (!this.absent.includes('dog')) drawPeeper(ctx, 237, FLOOR, this.time + 3, doing);
    }

    /** `up` lifts them, `bottom` is where the furniture in front of them begins. */
    drawFarCrowd(ctx, { up = 0, bottom = 98 } = {}) {
        const { doing, time } = this;
        const wild = ['party', 'pogo', 'chant'].includes(doing);
        const still = ['hush', 'gasp', 'groan'].includes(doing);
        for (const { x, y, phase, mug, tone } of FAR) {
            if (!inView(x - 2, 12)) continue;
            const hop = still ? 0 : Math.round(Math.abs(Math.sin(time * (wild ? 8 : 2.4) + phase)) * (wild ? 3 : 1));
            const top = y - hop - up;
            ctx.fillStyle = rgb(tone);
            ctx.fillRect(x - 2, top + 5, 9, bottom - 5 - top);
            ctx.fillRect(x, top, 5, 6);
            ctx.fillStyle = rgb([4, 2, 1]);
            ctx.fillRect(x + 1, top + 2, 3, 3);
            if (mug && (wild || doing === 'toast')) {
                ctx.fillStyle = rgb([5, 4, 1]);
                ctx.fillRect(x + 7, top - 5, 3, 4);
                ctx.fillStyle = rgb([6, 6, 5]);
                ctx.fillRect(x + 7, top - 6, 3, 1);
                ctx.fillStyle = rgb(tone);
                ctx.fillRect(x + 7, top - 1, 2, 8);
            }
        }
    }

    /** The sponsor's banner under the roof. */
    drawBanner(ctx) {
        const { sponsor } = this.player || {};
        if (!sponsor) return;
        const sway = Math.round(Math.sin(this.time * 1.3));
        ctx.fillStyle = rgb([2, 1, 0]);
        ctx.fillRect(16, 42, 1, 6);
        ctx.fillRect(84, 42, 1, 6);
        ctx.fillStyle = '#000000';
        ctx.fillRect(7 + sway, 47, 87, 16);
        ctx.fillStyle = rgb([6, 6, 5]);
        ctx.fillRect(8 + sway, 48, 85, 14);
        ctx.fillStyle = '#111111';
        ctx.fillRect(10 + sway, 50, 81, 10);
        drawMiniFlag(ctx, sponsor, 12 + sway, 51);
        ctx.fillStyle = sponsor.ui_accent || '#FFDB00';
        ctx.font = 'bold 6px monospace';
        drawText(ctx, sponsor.name.toUpperCase().slice(0, 14), 27 + sway, 58, 62);
    }

    /** Where a guest is and what hands and face do: { dx, dy, toast, hands, eyes, mouth, green }. */
    poseOf(i, doing) {
        const { time, actAge, pulseAge, beats } = this;
        const side = i % 2 ? 1 : -1;
        const onPulse = pulseAge < 0.14;
        const standing = (age = 3) => ({ age, length: 6, side });
        switch (doing) {
        case 'toast': return { toast: { age: Math.min(5.9, actAge * 4), length: 6, side: 1 }, mouth: 'open' };
        case 'party': return {
            toast: standing(3 + (time % 1)), dy: -Math.round(Math.abs(Math.sin(time * 7 + i)) * 4), mouth: 'open'
        };
        case 'pogo': return { toast: standing(), dy: -Math.round(Math.abs(Math.sin(time * 11 + (i % 2) * 1.5)) * 6), mouth: 'open' };
        case 'sway': return i % 4 === Math.floor(this.musicBeat / 12) % 4 // every four bars others stand up
            ? { toast: standing(3 + (this.musicBeat % 1)), mouth: 'open' } : { mouth: this.musicBeat % 3 < 1 ? 'open' : null };
        case 'polite': return { hands: 'clap', together: Math.floor(time * 5 + i * 0.3) % 2 === 0 };
        case 'gasp': return { eyes: 'wide', mouth: 'o', dy: -1 };
        case 'groan': return { hands: 'cheeks', mouth: 'o', dy: 1 };
        case 'nose': return { hands: 'nose', eyes: 'shut', green: true, dx: -2 };
        case 'hush': return { hands: 'lips', eyes: 'shut', dy: 1 };
        case 'swoon': return { eyes: 'hearts', mouth: 'smile', dx: Math.round(Math.sin(time * 3 + i)), hidden: i === FAINTS && actAge > 0.35 };
        case 'lean': return { eyes: 'wide', mouth: 'o', dx: 2 + Math.floor(time * 16 + i) % 2 };
        case 'duck': return { eyes: 'wide', dy: 9 + side };
        case 'jolt': return { eyes: 'wide', dy: -this.bump() };
        case 'breath': return { eyes: 'wide', cheeks: Math.min(1, actAge / 6 + (i % 3) * 0.1), dx: actAge > 3 ? Math.floor(time * 13 + i) % 2 : 0 };
        case 'count': return { mouth: 'open', dy: -2, toast: i % 2 ? standing() : null };
        case 'chant': return i % 3 === beats % 3
            ? { toast: standing(), mouth: onPulse ? 'open' : null, dy: onPulse ? -1 : 0 }
            : { hands: 'clap', together: onPulse, mouth: onPulse ? 'open' : null };
        case 'clap': return { hands: 'clap', together: onPulse };
        default: return { dy: Math.sin(time * 2 + i) > 0.8 ? -1 : 0 };
        }
    }

    drawOne(ctx, guest, i, doing) {
        const pose = this.poseOf(i, doing);
        if (pose.hidden) return;
        if (guest.habit === 'sleeps') { // whatever happens
            drawSleeper(ctx, guest, LOOKS[guest.look], pose.toast ? { age: Math.max(1.2, Math.min(5, pose.toast.age)), length: 6 } : null, this.time)();
            return;
        }
        const knits = guest.habit === 'knits' && !pose.hands && !pose.toast; // whenever she has a hand free
        const parts = drawGuest(ctx, {
            ...guest, x: guest.x + (pose.dx || 0), seat: guest.seat + (pose.dy || 0), arms: !pose.hands && !knits
        }, pose.toast || null, doing === 'sway' ? this.musicBeat : null);
        drawFace(ctx, parts, pose, this.time);
        if (knits) drawKnitting(ctx, guest, parts, this.musicBeat, this.time);
        if (pose.hands) drawHands(ctx, parts, pose);
    }

    /** All that is left of whoever fainted. */
    drawFainted(ctx) {
        if (this.actAge < 0.35) return;
        const { x } = GUESTS[FAINTS];
        const kick = Math.floor(this.time * 6) % 2;
        for (const side of [0, 1]) {
            const top = TABLE - 13 + (side ? kick : 1 - kick);
            ctx.fillStyle = '#000000';
            ctx.fillRect(x + side * 6 - 1, top - 1, 6, 15);
            ctx.fillStyle = rgb([7, 7, 7]);
            ctx.fillRect(x + side * 6, top + 4, 3, 10);
            ctx.fillStyle = rgb([3, 1, 0]);
            ctx.fillRect(x + side * 6, top, 4, 4);
        }
    }

    drawCall(ctx) {
        const { text } = this.shouted;
        const shake = Math.floor(this.time * 14) % 2;
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        const width = Math.min(92, text.length * 6 + 8);
        const x = Math.max(3, 50 - (width >> 1));
        const y = 65 - shake;
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 1, y - 1, width + 2, 14);
        ctx.fillRect(x + (width >> 1) - 2, y + 12, 6, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, y, width, 12);
        ctx.fillRect(x + (width >> 1) - 1, y + 11, 4, 3);
        ctx.fillStyle = '#000000';
        drawText(ctx, text, x + (width >> 1) + 1, y + 10, width - 4);
        ctx.textAlign = 'left';
    }

    drawSpotlight(ctx, doing) {
        const party = doing === 'party' || doing === 'pogo';
        const cones = party
            ? [[60, 160 + Math.sin(this.time * 3) * 60], [260, 160 + Math.cos(this.time * 2.6) * 60]]
            : [[160, 160]];
        ctx.fillStyle = party ? 'rgba(255, 225, 120, 0.10)' : 'rgba(255, 225, 120, 0.09)';
        for (const [from, to] of cones) {
            ctx.beginPath();
            ctx.moveTo(Math.round(from) - 6, 24);
            ctx.lineTo(Math.round(from) + 6, 24);
            ctx.lineTo(Math.round(to) + 38, FLOOR + 2);
            ctx.lineTo(Math.round(to) - 38, FLOOR + 2);
            ctx.fill();
        }
    }

    dim(ctx, by = 0.45) {
        ctx.fillStyle = `rgba(0, 0, 40, ${by.toFixed(2)})`;
        ctx.fillRect(view.left, 24, view.width, 176);
    }

    // --- In front of the event -------------------------------------------------

    /** `free`: [from, to] of the first row where nobody is to be seen, or null. */
    drawFront(ctx, free = null) {
        const { doing, time, pulseAge } = this;
        if (this.early) {
            drawEmptyBench(ctx, free);
            return;
        }
        people().backs.forEach((back, i) => {
            if (free && back.x + 8 > free[0] && back.x < free[1]) return;
            const side = i % 2 ? 1 : -1;
            const lean = doing === 'sway' ? swayOffset(this.musicBeat, 3) : 0;
            const bob = pulseAge < 0.14 ? 2 : 0;
            let y = 184 - bob;
            let arms = null;
            if (doing === 'party' || doing === 'pogo') {
                y = 183 - Math.round(Math.abs(Math.sin(time * 8 + i * 1.3)) * 6);
                arms = i % 3 ? 'mug' : 'up';
            } else if (doing === 'toast') arms = 'mug';
            else if (doing === 'chant') arms = (i + this.beats) % 3 === 0 ? 'mug' : 'clap';
            else if (doing === 'clap' || doing === 'polite') arms = 'clap';
            else if (doing === 'groan') arms = 'head';
            else if (doing === 'duck') y = 193;
            else if (doing === 'breath') y = 186;
            else if (doing === 'count') arms = i % 2 ? 'mug' : 'up';
            else if (doing === 'jolt') y -= this.bump();
            else if (doing === 'nose') y = 187;
            drawFromBehind(ctx, { ...back, x: back.x + lean }, y, arms, { side, together: pulseAge < 0.14 || (doing === 'polite' && Math.floor(time * 5 + i) % 2 === 0) });
        });
    }
}

/** Two pixels wide with a black rim: arms. */
function limb(ctx, x0, y0, x1, y1, colour) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (const [paint, grow] of [['#000000', 1], [colour, 0]]) {
        ctx.fillStyle = paint;
        for (let i = 0; i <= steps; i++) {
            ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps) - grow, Math.round(y0 + ((y1 - y0) * i) / steps) - grow, 2 + grow * 2, 2 + grow * 2);
        }
    }
}

function drawHands(ctx, { headX, headY, bodyX, bodyY, colours }, { hands, together }) {
    const reach = {
        clap: together ? [[3, 9], [5, 9]] : [[-2, 8], [10, 8]],
        cheeks: [[-1, 6], [9, 6]],
        nose: [[-1, 12], [6, 7]],
        lips: [[-1, 12], [5, 8]]
    }[hands];
    reach.forEach(([dx, dy], i) => {
        const shoulder = [bodyX + (i ? 9 : -1), bodyY + 3];
        const elbow = [shoulder[0] + (i ? 2 : -2), bodyY + 1];
        const hand = [headX + dx, headY + dy];
        limb(ctx, ...shoulder, ...elbow, colours.s || colours.w);
        limb(ctx, ...elbow, ...hand, colours.s || colours.w);
        ctx.fillStyle = colours.f;
        ctx.fillRect(hand[0], hand[1], 2, 2);
    });
}

function drawFace(ctx, { headX, headY, head }, { eyes, mouth, green, cheeks }, time) {
    const face = FACES[head];
    const [mx, my] = [headX + face.mouth[0], headY + face.mouth[1]];
    if (green) {
        ctx.fillStyle = 'rgba(90, 200, 40, 0.45)';
        ctx.fillRect(headX + 2, headY + face.eyes[0][1] - 1, 6, 4);
    }
    if (cheeks !== undefined) { // full of air, and turning red
        ctx.fillStyle = rgb([7, 3 - Math.round(cheeks * 2), 2 + Math.round(cheeks * 2)]);
        ctx.fillRect(mx - 3, my - 2, 2, 3);
        ctx.fillRect(mx + 3, my - 2, 2, 3);
        if (cheeks > 0.5) ctx.fillRect(mx - 2, my - 4, 6, 1);
        ctx.fillStyle = '#000000';
        ctx.fillRect(mx, my, 2, 1);
    }
    if (eyes) {
        for (const [dx, dy] of face.eyes) {
            const [x, y] = [headX + dx, headY + dy];
            if (eyes === 'hearts') {
                heart(ctx, x - 2, y - 2 - (Math.floor(time * 5) % 2), { big: false });
            } else if (eyes === 'wide') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x, y - 1, 2, 2);
                ctx.fillStyle = '#000000';
                ctx.fillRect(x + 1, y, 1, 1);
            } else {
                ctx.fillStyle = '#000000';
                ctx.fillRect(x, y, 2, 1);
            }
        }
    }
    if (mouth === 'open' || mouth === 'o') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(mx, my - 1, 2, mouth === 'open' ? 3 : 2);
        ctx.fillStyle = rgb([6, 0, 1]);
        if (mouth === 'open') ctx.fillRect(mx, my + 1, 2, 1);
    }
}

/** Somebody in the first row: shoulders, back of the head, and arms if they have to do something. (x, y): between the shoulders. */
export function drawFromBehind(ctx, { x, hair, shirt, hat, braids }, y, arms, { side, together }) {
    const cloth = rgb(shirt);
    const skin = rgb([5, 3, 1]);
    const box = (colour, dx, dy, w, h) => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x + dx - 1, y + dy - 1, w + 2, h + 2);
        ctx.fillStyle = colour;
        ctx.fillRect(x + dx, y + dy, w, h);
    };
    if (arms) {
        const up = {
            clap: together ? [[-2, -16], [1, -16]] : [[-8, -13], [7, -13]],
            up: [[-13, -16], [12, -16]],
            mug: side > 0 ? [[-10, 6], [11, -14]] : [[-12, -14], [9, 6]],
            head: [[-6, -8], [5, -8]]
        }[arms];
        up.forEach(([dx, dy], i) => {
            limb(ctx, x + (i ? 8 : -9), y + 3, x + dx, y + dy, cloth);
            ctx.fillStyle = skin;
            ctx.fillRect(x + dx, y + dy, 2, 3);
            if (arms !== 'mug' || dy > 0) return;
            box(rgb([7, 6, 1]), dx - 1, dy - 7, 5, 6);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x + dx - 2, y + dy - 8, 7, 2);
        });
    }
    box(cloth, -10, 1, 20, 24);
    box(cloth, -8, 0, 16, 3);
    ctx.fillStyle = rgb(shirt.map((v) => Math.max(0, v - 1)));
    ctx.fillRect(x - 10, y + 6, 20, 19);
    box(skin, -3, -3, 6, 4);
    box(rgb(hair), -5, -11, 10, 9);
    if (braids) {
        box(rgb(hair), -7, -4, 3, 10);
        box(rgb(hair), 4, -4, 3, 10);
        ctx.fillStyle = rgb([6, 0, 1]);
        ctx.fillRect(x - 7, y + 5, 3, 2);
        ctx.fillRect(x + 4, y + 5, 3, 2);
    }
    if (hat) {
        box(rgb(hat), -8, -10, 16, 2);
        box(rgb(hat), -5, -14, 10, 4);
        ctx.fillStyle = rgb([7, 7, 7]);
        ctx.fillRect(x + 5, y - 18, 1, 5);
    }
}

/** The tent with the stage: roof, posts, bunting, the wall at the back, the boards. */
const tent = paintedWide(200, (ctx, from, to) => {
    const box = boxOn(ctx);
    box([1, 0, 1], from, 24, to - from, 148);
    canvasRoof(box, from, to);
    [97, 219, ...(from < 0 ? POSTS : [])].forEach((x) => post(box, x, 24, 174));
    bunting(box, from, to);
    // the wall behind the contestant: dark boards, so that everybody stands out from it
    box([1, 0, 0], 102, 98, 117, 76);
    for (let x = 102; x < 219; x += 13) {
        box((x / 13) % 2 < 1 ? [2, 1, 0] : [3, 1, 0], x, 100, 12, 72);
        box([1, 0, 0], x + 12, 100, 1, 72);
    }
    box([4, 2, 0], 102, 98, 117, 2);
    stageFloor(box, FLOOR, from, to);
});

const morning = morningTent(FLOOR);

/** Table cloth on the left, front of the bandstand on the right. */
const panels = paintedWide(FLOOR - TABLE, (ctx, from, to) => {
    const box = boxOn(ctx);
    tableCloth(box, from, 0, LEFT - from, FLOOR - TABLE - HEM);
    box([1, 0, 0], from, FLOOR - TABLE - HEM, LEFT - from, HEM);
    tableCloth(box, RIGHT, 0, to - RIGHT, FLOOR - TABLE);
});
