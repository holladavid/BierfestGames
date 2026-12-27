import { CAP, FRICTION, HALF, LONG, MATS, MUG, WOOD, pointsAt, speedFor } from './Table.js';
import { TRICKS } from './tricks.js';

// When a trick is worth it, and what exactly it will do: asked by BottleCapsRun, without a picture or a
// sound. Every answer is a plan for acts.js, or null. A table can be asked what would happen
// (Table.forecast), so nobody wastes theirs; but the evening is short, so less and less has to come of it.

/** What has to come of it, in points, in each round. */
const WORTH = [5, 4, 3, 2, 1];

const between = (a, b, p) => a + (b - a) * p;

/** It lies next to a mat: how far does the mat have to move? */
function pulledMat(table, cap, round) {
    const { reach, most } = TRICKS.regular;
    const now = pointsAt(cap.x, cap.z);
    const choices = MATS.map((mat, i) => {
        const far = Math.hypot(cap.x - mat.x, cap.z - mat.z);
        const way = far - mat.r * 0.55; // not only just
        return { mat: i, points: mat.points, gap: far - mat.r, dx: ((cap.x - mat.x) / far) * way, dz: ((cap.z - mat.z) / far) * way };
    }).filter(({ points, gap }) => gap > 0 && gap <= reach && points <= most && points - now >= Math.min(WORTH[round], 4));
    const best = choices.sort((a, b) => b.points - a.points || a.gap - b.gap)[0];
    return best ? { ...best, hold: {} } : null; // `hold`: where the stick is, for the picture
}

/** Somewhere on a mat, as close to its middle as there is room. */
function placeOn(table, mat, cap) {
    for (let r = 0; r <= mat.r - CAP * 0.5; r += 0.012) {
        for (let i = 0; i < 12; i++) {
            const [x, z] = [mat.x + Math.cos(i * 0.524) * r, mat.z - Math.sin(i * 0.524) * r];
            if (table.isFree(x, z, cap)) return { x, z };
        }
    }
    return null;
}

/** It lies anywhere, and there is somebody who would carry it to the end of the world, or at least to a mat. */
function carried(table, cap, round) {
    const now = pointsAt(cap.x, cap.z);
    const mats = MATS.filter(({ points }) => TRICKS.charmer.points.includes(points) && points - now >= Math.min(WORTH[round], 2)).map((mat) => ({ mat, place: placeOn(table, mat, cap) })).filter(({ place }) => place);
    const far = ({ place }) => Math.hypot(place.x - cap.x, place.z - cap.z);
    const best = mats.sort((a, b) => far(a) - far(b))[0];
    return best ? { from: { x: cap.x, z: cap.z }, to: best.place, far: far(best), points: best.mat.points } : null;
}

/** It has stopped too early: is there a mat further on, more or less down the wind? Two blows, and the second one decides. */
function tailwind(table, cap, round, random) {
    const { shortest, longest, aside, off } = TRICKS.fart;
    const now = pointsAt(cap.x, cap.z);
    const wind = Math.atan2(cap.x, cap.z);
    let best = null;
    for (const mat of MATS) {
        const [dx, dz] = [mat.x - cap.x, mat.z - cap.z];
        const far = Math.hypot(dx, dz);
        const angle = Math.atan2(dx, dz);
        if (far < shortest || far > longest || Math.abs(angle - wind) > aside || mat.points <= now) continue;
        const first = far * 0.4;
        const there = table.forecast(cap, (each) => blow(each, angle, far));
        if (there.gone || pointsAt(there.x, there.z) - now < WORTH[round]) continue;
        if (!best || mat.points > best.points || (mat.points === best.points && far < best.far)) best = { angle, far, first, points: mat.points };
    }
    if (!best) return null;
    const misses = (random() * 2 - 1) * off;
    return { ...best, second: best.far - best.first + misses };
}
export function blow(cap, angle, metres) {
    const speed = speedFor(metres);
    cap.vx = Math.sin(angle) * speed;
    cap.vz = Math.cos(angle) * speed;
}

/** The first mistake does not count, and towards the end a poor one is a mistake as well. */
function missed(table, cap, round) {
    if (cap.gone === 'floor') return { from: { x: cap.leaves.x, z: cap.leaves.z }, fell: true };
    if (cap.gone || round < TRICKS.lucky.from || pointsAt(cap.x, cap.z) > WOOD) return null;
    return { from: { x: cap.x, z: cap.z }, fell: false };
}

/** It lies still, or it has gone: what does somebody with this trick do about it? */
export function afterStop(id, { table, cap, round, random = Math.random }) {
    if (id === 'lucky') return missed(table, cap, round);
    if (cap.gone) return null;
    if (id === 'turbo') return tooFar(table, cap, round);
    if (id === 'regular') return pulledMat(table, cap, round);
    if (id === 'charmer') return carried(table, cap, round);
    if (id === 'fart') return tailwind(table, cap, round, random);
    return null;
}

/** Back towards the mouth: that is the only way it knows. */
function breathed(table, cap, from) {
    const far = Math.hypot(from.x, from.z);
    let best = null;
    for (let d = CAP * 2; d <= Math.min(far, TRICKS.turbo.back); d += 0.015) {
        const p = 1 - d / far;
        const place = { x: from.x * p, z: from.z * p };
        if (!table.isFree(place.x, place.z, cap)) continue;
        const points = pointsAt(place.x, place.z);
        if (!best || points > best.points) best = { to: place, points };
    }
    return best && { from, ...best };
}
/** It has gone too far. */
function tooFar(table, cap, round) {
    const plan = breathed(table, cap, { x: cap.x, z: cap.z });
    return plan && plan.points - pointsAt(cap.x, cap.z) >= WORTH[round] ? plan : null;
}
/** It is on its way over the edge, and nobody will be glad about it. */
function leaving(table, cap) {
    const soon = 0.05;
    const [x, z] = [cap.x + cap.vx * soon, cap.z + cap.vz * soon];
    if (Math.abs(x) <= HALF && z <= LONG) return null;
    const speed = Math.hypot(cap.vx, cap.vz);
    if (z > LONG && Math.abs(x - MUG.x) <= MUG.r && speed <= MUG.fastest) return null;
    if (table.forecast(cap).gone !== 'floor') return null;
    return breathed(table, cap, { x: Math.max(-HALF, Math.min(HALF, x)), z: Math.min(LONG, z) });
}

/** There is something in the way: is it any good on the other side? */
function hopped(table, cap, round) {
    const { air: [shortest, longest], ahead } = TRICKS.yodel;
    const speed = Math.hypot(cap.vx, cap.vz);
    if (speed < 0.25) return null;
    const near = (x, z, r) => { // seconds until they touch
        const [dx, dz] = [x - cap.x, z - cap.z];
        const along = (dx * cap.vx + dz * cap.vz) / speed;
        const beside = Math.abs(dx * cap.vz - dz * cap.vx) / speed;
        if (along <= 0 || beside >= r + CAP) return Infinity;
        return (along - Math.sqrt((r + CAP) ** 2 - beside ** 2)) / speed;
    };
    const comes = Math.min(
        ...table.lying.filter((other) => other !== cap).map(({ x, z }) => near(x, z, CAP)),
        ...table.things.filter(({ id, solid }) => id !== 'puddle' && (solid || id === 'teeth')).map((thing) => { const at = table.nearest(thing, cap); return near(at.x, at.z, thing.r); }), Infinity
    );
    if (comes > ahead || table.time < (cap.asked ?? 0)) return null;
    cap.asked = table.time + ahead; // thinking takes time, and the answer will be the same
    const without = table.forecast(cap);
    let best = null;
    for (let i = 0; i <= 8; i++) {
        const air = between(shortest, longest, i / 8);
        const down = Math.max(0, air - (FRICTION * air * air) / (2 * speed)); // s of its speed now
        if (!table.isFree(cap.x + cap.vx * down, cap.z + cap.vz * down, cap)) continue; // not on somebody's head
        const there = table.forecast(cap, (each) => { each.air = air; });
        if (there.points - without.points >= Math.max(1, WORTH[round] - 1) && (!best || there.points > best.points)) best = { air, points: there.points };
    }
    return best;
}

/** It slides: does something have to be done right now? */
export function whileSliding(id, { table, cap, round }) {
    if (cap.gone || cap.bitten || cap.air || cap.held) return null;
    if (id === 'turbo') return leaving(table, cap);
    if (id === 'yodel') return hopped(table, cap, round);
    return null;
}

/** Does the hand of a sleeper have to do this one? */
export const napsIn = (round) => TRICKS.sleeper.rounds.includes(round);
