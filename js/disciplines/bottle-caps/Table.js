/**
 * The long table of the regulars and everything that slides on it, without a picture or a sound.
 *
 * Metres: `x` runs across it, from -HALF to HALF, `z` along it, from 0, where they flick, to LONG,
 * where it ends and a Mass waits below the edge. Every cap stays where it stops and is in the way of
 * the next one. What it has been worth once stays written down, whoever pushes it around later.
 */
export const LONG = 1.5;
export const HALF = 0.5;
export const CAP = 0.021;           // radius: a little less than it looks, so that twenty of them leave a way through
export const START = 0.05;          // z of a cap before it is flicked

export const FRICTION = 1.15;              // m/s², on wood
const WET = 2.2;                    // times that, in a puddle
const BOUNCE = 0.72;                // of the speed is left when two caps meet
const STEP = 1 / 240;               // s
const STILL = 0.012;                // m/s: slower than that is not moving

/** Beer mats with chalk numbers. Anywhere else on the table is worth a single point. */
export const MATS = [
    { x: -0.21, z: 0.72, r: 0.12, points: 3 }, { x: 0.2, z: 0.66, r: 0.12, points: 3 },
    { x: 0.08, z: 0.98, r: 0.1, points: 5 }, { x: -0.32, z: 1.1, r: 0.1, points: 5 },
    { x: 0.31, z: 1.24, r: 0.085, points: 8 }, { x: -0.17, z: 1.32, r: 0.08, points: 8 }
];
/** The Mass below the edge: whoever is too fast flies over it. */
export const MUG = { x: 0.02, r: 0.075, fastest: 0.75, points: 10 };
export const WOOD = 1;
export const MOST = MUG.points;

/** What comes onto the table before the second round, the third and so on: the same for everybody. */
export const THINGS = [
    { id: 'puddle', from: 1, x: 0.14, z: 0.42, r: 0.1, long: 0.6 }, // `long`: how much of the radius it is along the table
    { id: 'radish', from: 2, x: -0.25, z: 0.93, r: 0.05, bounce: 0.55 },
    { id: 'arm', from: 2, x: 0.5, z: 0.9, to: 0.35, r: 0.04, bounce: 0.2 },   // from the edge to the hand
    { id: 'teeth', from: 3, x: 0.02, z: 1.4, r: 0.05, bounce: 0.6, open: 1.1, shut: 0.6 },
    { id: 'hen', from: 4, x: 0, z: 1.12, r: 0.055, bounce: 0.5, reach: 0.4, lap: 9, up: 1 }
];
const BITE = 0.55;                  // s that the teeth keep a cap
const SPITS = 0.9;                  // m/s

/** Speed that takes a cap so far on dry wood. */
export const speedFor = (metres) => Math.sqrt(2 * FRICTION * Math.max(0, metres));

/** What a cap is worth that lies at (x, z). */
export function pointsAt(x, z) {
    return MATS.reduce((best, mat) => (Math.hypot(x - mat.x, z - mat.z) <= mat.r ? Math.max(best, mat.points) : best), WOOD);
}

export default class Table {
    constructor() {
        // { owner, x, z, vx, vz, points, gone: null | 'mug' | 'floor', bitten, air, held, share }: `air`: s that it
        // still flies over everything, `held`: something else moves it, `share`: points that belong to an angel
        this.caps = [];
        this.things = [];   // those that are on it: { ...one of THINGS, x, z, solid }
        this.time = 0;
        this.thinks = false; // it is only somebody's idea of a table
        this.events = [];   // what has happened since the last take(): { what, cap, thing?, hard? }
    }

    /** Before round `round` (0 to 4): something new may be put down. Returns what. */
    setRound(round) {
        const before = this.things.length;
        this.things.push(...THINGS.filter(({ from }) => from === round).map((thing) => ({ ...thing, solid: true, since: this.time, hitAt: -Infinity })));
        for (const thing of this.things.slice(before)) this.makeRoom(thing);
        return this.things.slice(before);
    }

    /** Whoever puts something down pushes aside what lies there. */
    makeRoom(thing) {
        if (thing.id === 'puddle') return;
        for (const cap of this.lying) {
            const near = this.nearest(thing, cap);
            const gap = CAP + thing.r + 0.004;
            const [dx, dz] = [cap.x - near.x, cap.z - near.z];
            const far = Math.hypot(dx, dz);
            if (far >= gap) continue;
            cap.x = near.x + (far ? dx / far : 1) * gap;
            cap.z = near.z + (far ? dz / far : 0) * gap;
        }
    }

    get lying() { return this.caps.filter(({ gone }) => !gone); }
    get moving() { return this.caps.some((cap) => !cap.gone && (cap.vx || cap.vz || cap.bitten || cap.held || cap.air)); }

    /** `angle` in radians, 0 straight ahead, above 0 to positive x; `metres` it would slide on dry wood. */
    flick(owner, angle, metres, x = 0) {
        const speed = speedFor(metres);
        const cap = { owner, x, z: START, vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, points: 0, gone: null, bitten: 0, air: 0, held: false, share: 0 };
        this.caps.push(cap);
        return cap;
    }

    /** Somebody blows from behind: faster by `push` m/s, but nobody blows a cap around a corner. */
    blow(cap, push) {
        const speed = Math.hypot(cap.vx, cap.vz);
        if (cap.gone || speed < STILL) return false;
        cap.vx *= 1 + push / speed;
        cap.vz *= 1 + push / speed;
        return true;
    }

    take() {
        const { events } = this;
        this.events = [];
        return events;
    }

    update(dt) {
        for (let left = dt; left > 1e-9; left -= STEP) this.step(Math.min(STEP, left));
        if (!this.moving) this.write();
    }

    /** Everything lies still: what is there is chalked up, if it is more than before. */
    write() {
        for (const cap of this.lying) this.chalk(cap, pointsAt(cap.x, cap.z));
    }

    chalk(cap, points) { cap.points = Math.max(cap.points, WOOD, points - cap.share); }

    /** The same table once more, for whoever wants to know what would happen. */
    clone() {
        return Object.assign(new Table(), { thinks: true, time: this.time, caps: this.caps.map((cap) => ({ ...cap })), things: this.things.map((thing) => ({ ...thing })) });
    }

    /**
     * What becomes of a cap if nobody blows; change(cap, table) may do something to it first. Everybody on this
     * table is on their own, so what comes true here comes true there.
     * @returns {object} the cap, when everything lies still
     */
    forecast(cap, change = null) {
        const table = this.clone();
        const same = table.caps[this.caps.indexOf(cap)];
        change?.(same, table);
        for (let t = 0; t < 5 && table.moving && !same.gone; t += 0.05) table.update(0.05);
        if (!same.gone) table.chalk(same, pointsAt(same.x, same.z));
        return same;
    }

    /** Is there room for a cap at (x, z)? `cap` itself is not in its own way. */
    isFree(x, z, cap = null) {
        if (Math.abs(x) > HALF - CAP || z > LONG - CAP || z < 0) return false;
        if (this.lying.some((other) => other !== cap && Math.hypot(other.x - x, other.z - z) < CAP * 2 + 0.003)) return false;
        return this.things.every((thing) => {
            if (thing.id === 'puddle' || thing.id === 'hen') return true;
            const near = this.nearest(thing, { x });
            return Math.hypot(near.x - x, near.z - z) > CAP + thing.r;
        });
    }

    step(dt) {
        this.time += dt;
        for (const thing of this.things) this.move(thing);
        const { lying } = this;
        for (const cap of lying) {
            if (cap.held) continue;
            if (cap.bitten) { this.chew(cap, dt); continue; }
            if (cap.air > 0) { // it still comes to rest where the chalk line said, but over everybody's heads
                cap.air = Math.max(0, cap.air - dt);
                if (!cap.air) this.events.push({ what: 'lands', cap });
            }
            const speed = Math.hypot(cap.vx, cap.vz);
            if (!speed) continue;
            const slower = speed - FRICTION * (!cap.air && this.wet(cap) ? WET : 1) * dt;
            const keeps = slower < STILL ? 0 : slower / speed;
            cap.vx *= keeps;
            cap.vz *= keeps;
            cap.x += cap.vx * dt;
            cap.z += cap.vz * dt;
        }
        lying.forEach((cap, i) => {
            for (let n = i + 1; n < lying.length; n++) {
                const other = lying[n];
                if (!this.thinks || cap.vx || cap.vz || other.vx || other.vz) this.meet(cap, other); // a thought does not look at what lies still
            }
            for (const thing of this.things) this.bump(cap, thing);
            this.edge(cap);
        });
    }

    move(thing) {
        const age = this.time - thing.since;
        if (thing.id === 'teeth') {
            const was = thing.solid;
            thing.solid = age % (thing.open + thing.shut) >= thing.open;
            if (thing.solid && !was) this.events.push({ what: 'clack', thing });
        } else if (thing.id === 'hen') { // over and back, with a stop at either end; a kick sends her into the air
            const lap = (age / thing.lap) % 1;
            const way = lap < 0.4 ? lap / 0.4 : lap < 0.5 ? 1 : lap < 0.9 ? 1 - (lap - 0.5) / 0.4 : 0;
            thing.x = (way * 2 - 1) * thing.reach;
            thing.walks = way > 0 && way < 1 ? (lap < 0.5 ? 1 : -1) : 0;
            thing.solid = !thing.away && this.time - thing.hitAt > thing.up; // `away`: she has something else to do
        }
    }

    wet({ x, z }) {
        const puddle = this.things.find(({ id }) => id === 'puddle');
        return Boolean(puddle) && Math.hypot(x - puddle.x, (z - puddle.z) / puddle.long) < puddle.r;
    }

    /** Two caps, equally heavy. */
    meet(a, b) {
        if (a.gone || b.gone || a.bitten || b.bitten || a.air || b.air || a.held || b.held) return;
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const far = Math.hypot(dx, dz) || 1e-6;
        if (far >= CAP * 2) return;
        const [nx, nz] = [dx / far, dz / far];
        const deep = (CAP * 2 - far) / 2;
        a.x -= nx * deep; a.z -= nz * deep;
        b.x += nx * deep; b.z += nz * deep;
        const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (closing <= 0) return;
        const push = (closing * (1 + BOUNCE)) / 2;
        a.vx -= nx * push; a.vz -= nz * push;
        b.vx += nx * push; b.vz += nz * push;
        if (closing > 0.06) this.events.push({ what: 'click', cap: a, other: b, hard: closing });
    }

    /** The point of a thing that is closest to a cap: an arm is a line. */
    nearest(thing, { x }) {
        return { x: thing.id === 'arm' ? Math.max(thing.to, Math.min(thing.x, x)) : thing.x, z: thing.z };
    }

    bump(cap, thing) {
        if (thing.id === 'puddle' || cap.gone || cap.bitten || cap.air || cap.held) return;
        const at = this.nearest(thing, cap);
        const [dx, dz] = [cap.x - at.x, cap.z - at.z];
        const far = Math.hypot(dx, dz) || 1e-6;
        if (far >= CAP + thing.r) return;
        if (thing.id === 'teeth' && !thing.solid) {
            cap.inside = true; // between the jaws: quick now
            return;
        }
        if (!thing.solid) return;
        if (cap.inside && thing.id === 'teeth') {
            cap.inside = false;
            cap.bitten = BITE;
            cap.vx = cap.vz = 0;
            [cap.x, cap.z] = [thing.x, thing.z];
            this.events.push({ what: 'bite', cap, thing });
            return;
        }
        const [nx, nz] = [dx / far, dz / far];
        cap.x = at.x + nx * (CAP + thing.r);
        cap.z = at.z + nz * (CAP + thing.r);
        const closing = -(cap.vx * nx + cap.vz * nz);
        if (closing <= 0) return;
        cap.vx += nx * closing * (1 + thing.bounce);
        cap.vz += nz * closing * (1 + thing.bounce);
        if (thing.id === 'arm') { cap.vx *= 0.5; cap.vz *= 0.5; } // a sleeve is soft
        if (closing > 0.05 || thing.id === 'hen') {
            thing.hitAt = this.time;
            this.events.push({ what: 'bump', cap, thing, hard: closing });
        }
    }

    chew(cap, dt) {
        cap.bitten = Math.max(0, cap.bitten - dt);
        if (cap.bitten) return;
        const teeth = this.things.find(({ id }) => id === 'teeth');
        const aside = Math.sin(this.time * 13) * 0.6; // nobody knows where to
        cap.z = teeth.z - teeth.r - CAP - 0.002;
        cap.vx = Math.sin(aside) * SPITS;
        cap.vz = -Math.cos(aside) * SPITS;
        this.events.push({ what: 'spit', cap, thing: teeth });
    }

    /** Over the edge: into the Mass, or among the people. */
    edge(cap) {
        if (cap.gone || cap.held) return;
        if (cap.z <= LONG && cap.z >= 0 && Math.abs(cap.x) <= HALF) return;
        const speed = Math.hypot(cap.vx, cap.vz);
        const hit = cap.z > LONG && Math.abs(cap.x - MUG.x) <= MUG.r;
        cap.gone = hit && speed <= MUG.fastest ? 'mug' : 'floor';
        if (cap.gone === 'mug') this.chalk(cap, MUG.points);
        cap.leaves = { x: cap.x, z: cap.z, vx: cap.vx, vz: cap.vz, at: this.time, over: hit && cap.gone === 'floor' };
        cap.vx = cap.vz = 0;
        this.events.push({ what: cap.gone, cap });
    }
}
