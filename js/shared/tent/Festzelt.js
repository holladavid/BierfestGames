/**
 * The tent every contest takes place in, seen from the front of the stage: guests at their
 * table on the left, the brass band on the right, the crowd far behind and the first row in
 * front. The middle belongs to the event.
 *
 * An event tells the tent three things, and everybody in it goes along:
 *   heat          0..1 how exciting it is right now
 *   pulse()       something was done well: they clap, bob and chant on it
 *   react(act)    something happened, see ACTS
 */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { painted } from '../../render/painted.js';
import { drawMiniFlag } from '../Flags.js';
import { heart } from '../trickArt.js';
import BrassBand from './BrassBand.js';
import { drawGuest, swayOffset } from './SchunkelCrowd.js';
import { TentHum } from './tentSounds.js';

const FLOOR = 172;     // the boards of the stage
const TABLE = 113;     // top of the table and of the bandstand
const LEFT = 98;       // where the guests end
const RIGHT = 222;     // where the band begins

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
    'jolt'    // one bump goes through all benches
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
    { row: 'front', x: 3, seat: 114, look: 'vroni' },
    { row: 'front', x: 22, seat: 114, look: 'sepp' },
    { row: 'front', x: 42, seat: 114, look: 'resi' },
    { row: 'front', x: 62, seat: 114, look: 'alois' },
    { row: 'front', x: 81, seat: 114, look: 'xaver' }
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

const FAR = Array.from({ length: 62 }, (_, i) => ({
    x: ((i * 53) % 326) - 3, y: 74 + ((i * 7) % 5) * 5, phase: i * 1.7, mug: i % 5 === 0,
    tone: [[2, 1, 1], [3, 2, 1], [2, 1, 2], [1, 1, 2]][i % 4]
})).sort((a, b) => a.y - b.y);

const BULBS = Array.from({ length: 21 }, (_, i) => {
    const x = 4 + i * 15.6;
    return { x: Math.round(x), y: Math.round(47 + 7 * Math.sin(((x % 104) / 104) * Math.PI)), group: i % 3 };
});

/** Where eyes and mouth are in the heads of schunkelSprites.js. */
const FACES = {
    hat: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    short: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    bun: { eyes: [[3, 6], [5, 6]], mouth: [4, 8] },
    bald: { eyes: [[3, 5], [5, 5]], mouth: [4, 8] },
    braids: { eyes: [[3, 5], [6, 5]], mouth: [4, 7] }
};

export default class Festzelt {
    constructor({ player = null, random = Math.random } = {}) {
        this.player = player;
        this.random = random;
        this.time = 0;
        this.heat = 0;
        this.act = null;
        this.actAge = 0;
        this.actFor = 0;
        this.beats = 0;        // pulses so far
        this.pulseAge = 9;
        this.musicBeat = null; // while a song plays they sway to it
        this.shouted = null;   // { text, until, right }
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
        if (this.act) {
            this.actAge += dt;
            if (this.actAge >= this.actFor) this.act = null;
        }
        if (this.shouted && this.time > this.shouted.until) this.shouted = null;
        this.band.update(dt, { notes, beat });
        const loud = { party: this.musicBeat === null ? 1 : 0.4, polite: 0.35, hush: 0.02, gasp: 0.06, groan: 0.2 }[this.act] ?? 0.12 + this.heat * 0.6;
        this.hum.setHeat(loud);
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
        ctx.drawImage(tent(), 0, 0);
        this.drawBulbs(ctx);
        this.drawFarCrowd(ctx);
        this.drawBanner(ctx);

        const { doing } = this;
        GUESTS.forEach((guest, i) => { if (guest.row === 'rear') this.drawOne(ctx, guest, i, doing); });
        ctx.fillStyle = rgb([3, 1, 0]); // their table
        ctx.fillRect(0, 98, LEFT, 2);
        GUESTS.forEach((guest, i) => { if (guest.row === 'front') this.drawOne(ctx, guest, i, doing); });

        ctx.save();
        if (doing === 'jolt') ctx.translate(0, -this.bump());
        if (doing === 'duck') ctx.translate(1 + (Math.floor(this.time * 20) % 2), 0); // leaning into the storm
        this.band.draw(ctx, { beat: this.musicBeat, swaying: this.musicBeat !== null });
        ctx.restore();
        ctx.drawImage(panels(), 0, TABLE);
        if (doing === 'swoon') this.drawFainted(ctx);
        if (this.shouted) this.drawCall(ctx);
        if (doing === 'hush') this.dim(ctx);
        else this.drawSpotlight(ctx, doing);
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
            const lit = doing !== 'hush' && (group === step || (quick && this.beats % 2));
            ctx.fillStyle = rgb(lit ? [6, 3, 0] : [3, 1, 0]);
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
            let colour = lit ? [7, 7, 4] : [6, 4, 1];
            if (green) colour = [2, 7, 1];
            ctx.fillStyle = rgb(colour);
            ctx.fillRect(x, y, 1, 1);
        }
    }

    drawFarCrowd(ctx) {
        const { doing, time } = this;
        const wild = ['party', 'pogo', 'chant'].includes(doing);
        const still = ['hush', 'gasp', 'groan'].includes(doing);
        for (const { x, y, phase, mug, tone } of FAR) {
            const hop = still ? 0 : Math.round(Math.abs(Math.sin(time * (wild ? 8 : 2.4) + phase)) * (wild ? 3 : 1));
            const top = y - hop;
            ctx.fillStyle = rgb(tone);
            ctx.fillRect(x - 2, top + 5, 9, 93 - top);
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
        const parts = drawGuest(ctx, {
            ...guest, x: guest.x + (pose.dx || 0), seat: guest.seat + (pose.dy || 0), arms: !pose.hands
        }, pose.toast || null, doing === 'sway' ? this.musicBeat : null);
        drawFace(ctx, parts, pose, this.time);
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

    dim(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 40, 0.45)';
        ctx.fillRect(0, 24, 320, 176);
    }

    // --- In front of the event -------------------------------------------------

    drawFront(ctx) {
        const { doing, time, pulseAge } = this;
        BACKS.forEach((back, i) => {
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

function drawFace(ctx, { headX, headY, head }, { eyes, mouth, green }, time) {
    const face = FACES[head];
    const [mx, my] = [headX + face.mouth[0], headY + face.mouth[1]];
    if (green) {
        ctx.fillStyle = 'rgba(90, 200, 40, 0.45)';
        ctx.fillRect(headX + 2, headY + face.eyes[0][1] - 1, 6, 4);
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

/** Somebody in the first row: shoulders, back of the head, and arms if they have to do something. */
function drawFromBehind(ctx, { x, hair, shirt, hat, braids }, y, arms, { side, together }) {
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

const boxOn = (ctx) => (colour, x, y, w, h) => {
    ctx.fillStyle = rgb(colour);
    ctx.fillRect(x, y, w, h);
};

/** Roof, posts, bunting, the wall at the back of the stage, the boards. */
const tent = painted(320, 200, (ctx) => {
    const box = boxOn(ctx);
    box([1, 0, 1], 0, 24, 320, 148);
    // canvas roof in broad stripes that meet in the middle, dithered into the dark
    for (let y = 24; y < 100; y++) {
        for (let x = 0; x < 320; x += 1) {
            const ray = Math.floor((Math.atan2(x - 160, y + 60) * 26) + 40) % 2;
            const dark = y > 66 && (x + y) % 2 === 0;
            box(dark ? [1, 0, 1] : ray ? [4, 3, 2] : [2, 2, 3], x, y, 1, 1);
        }
    }
    box([2, 1, 0], 0, 39, 320, 3); // the ridge beam
    box([4, 2, 0], 0, 39, 320, 1);
    for (const x of [97, 219]) {
        box([1, 0, 0], x - 1, 24, 6, 150);
        box([3, 1, 0], x, 24, 4, 150);
        box([4, 2, 0], x, 24, 1, 150);
    }
    // bunting in blue and white
    for (let x = 0; x < 320; x += 16) {
        const colour = (x / 16) % 2 ? [7, 7, 7] : [1, 4, 7];
        [[0, 24, 16, 4], [2, 28, 12, 3], [4, 31, 8, 3], [6, 34, 4, 2]].forEach(([dx, y, w, h]) => box(colour, x + dx, y, w, h));
    }
    for (let x = 0; x < 320; x++) { // hop garland on the beam
        const y = 41 + Math.round(Math.abs(Math.sin((x * Math.PI) / 40)) * 3);
        box(x % 3 ? [0, 3, 1] : [2, 5, 1], x, y, 1, 2 + (x % 2));
    }
    // the wall behind the contestant: dark boards, so that everybody stands out from it
    box([1, 0, 0], 102, 98, 117, 76);
    for (let x = 102; x < 219; x += 13) {
        box((x / 13) % 2 < 1 ? [2, 1, 0] : [3, 1, 0], x, 100, 12, 72);
        box([1, 0, 0], x + 12, 100, 1, 72);
    }
    box([4, 2, 0], 102, 98, 117, 2);
    // the boards of the stage
    box([4, 2, 0], 0, FLOOR, 320, 28);
    box([6, 4, 1], 0, FLOOR, 320, 2);
    for (const y of [179, 187, 195]) box([3, 1, 0], 0, y, 320, 1);
    for (let x = 12; x < 320; x += 42) box([3, 1, 0], x, 174, 1, 5);
});

/** Table cloth on the left, front of the bandstand on the right. */
const panels = painted(320, FLOOR - TABLE, (ctx) => {
    const box = boxOn(ctx);
    for (const [from, to] of [[0, LEFT], [RIGHT, 320]]) {
        const width = to - from;
        box([0, 0, 0], from, 0, width, FLOOR - TABLE);
        box([6, 4, 1], from, 1, width, 1);
        box([4, 2, 0], from, 2, width, 2);
        box([1, 2, 5], from, 5, width, FLOOR - TABLE - 7);
        for (let x = from; x < to; x++) {
            for (let y = 5; y < FLOOR - TABLE - 2; y++) {
                const [u, v] = [Math.abs((x % 12) - 6), Math.abs(((y - 5) % 14) - 7)];
                if (u * 1.25 + v < 6.3) box([4, 5, 6], x, y, 1, 1);
            }
        }
        for (let x = from; x < to; x++) box([0, 1, 3], x, 5 + (x % 2), 1, 1); // shadow of the edge
    }
});
