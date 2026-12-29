import { drawn } from '../../render/phases.js';
import { STAGE, view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { lipOf } from '../../shared/athlete/drinks/vessels.js';
import { drawPeeper } from '../../shared/tent/tableLife.js';
import { drawCompany, drawSpeech, drawVessels } from './company.js';
import { guestBy } from './guests.js';
import { ENDS, ME, drawTable, drawThings, standing } from './table.js';
import { DOES } from './Toast.js';
import { drawTrick, trickTalk } from './trickViews.js';

const SLIDES = 0.24;            // s for a full glass from the other end of the table
/** The top of the tuba on the stage, between Mr Tanaka and grandpa. */
const BELL = { x: 268, y: 80 };
const HINTS = 1.1;              // s that a guest says what belongs to it
/** What it looks like once it is on somebody's shirt. */
export const TONES = { lage: [6, 6, 5], tumbler: [7, 6, 1], kantsi: [5, 0, 2], shot: [6, 6, 4], masu: [5, 6, 6] };

/** What is in it comes over the table, like in a saloon. A horn has to fly. */
function drawServed(ctx, { toast, phase, last }) {
    if (phase === 'DOWN' && last) {
        if (last.guest.vessel !== 'kantsi') standing(ctx, last.guest.vessel, ME + 14, { level: 0 });
        return;
    }
    if (phase !== 'TOAST' || !toast || ![DOES.CALL, DOES.WRONG].includes(toast.does)) return;
    const { guest } = toast.plan;
    const p = toast.does === DOES.CALL ? Math.min(1, toast.age / SLIDES) : 1;
    const from = guest.seat + (guest.seat < ME ? 14 : -14);
    const to = ME + (guest.seat < ME ? -20 : 20);
    const x = Math.round(from + (to - from) * p * (2 - p));
    const flies = guest.vessel === 'kantsi' ? Math.round(Math.sin(p * Math.PI) * 14) : 0;
    standing(ctx, guest.vessel, x, { up: flies });
    if (p < 1) for (let i = 1; i < 4; i++) box(ctx, '#FFFFFF', x - Math.sign(to - from) * (8 + i * 5), 141 - (i % 2) * 5, 4, 1);
}

/** Glass on glass: stars where they meet, and what has jumped over the rim. */
function drawClink(ctx, { toast, phase }, at) {
    if (phase !== 'TOAST' || toast?.does !== DOES.CLINK || toast.age < 0.13) return;
    const p = Math.min(1, (toast.age - 0.13) / 0.2);
    for (const [n, id] of ['me', toast.plan.guest.id].entries()) {
        const hand = at.get(id)?.right;
        if (!hand) continue;
        const { x, y } = lipOf(toast.plan.guest.vessel, hand.x, hand.y);
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + n;
            box(ctx, i % 2 ? [7, 7, 3] : '#FFFFFF', Math.round(x + 4 + Math.cos(angle) * (5 + p * 9)), Math.round(y - 3 + Math.sin(angle) * (4 + p * 7)), 2, 2);
        }
    }
}

/** Wine on its way to somebody's shirt. */
function drawSplash(ctx, { toast, phase }, at) {
    if (phase !== 'TOAST' || toast?.result?.what !== 'missed') return;
    const since = toast.clock - toast.result.clock;
    const mouth = at.get('me')?.mouth;
    if (since > 0.4 || !mouth) return;
    const tone = TONES[toast.plan.guest.vessel];
    for (let i = 0; i < 9; i++) {
        const [vx, vy] = [((i * 29) % 15) - 7, -20 - (i % 3) * 14];
        box(ctx, i % 4 ? tone : '#FFFFFF', mouth.x + Math.round(vx * since * 9), mouth.y + Math.round(vy * since + 170 * since * since), 2, 2);
    }
}

/** From eye to eye: for half a second the tent is empty. */
function drawGaze(ctx, { last, phase, age, time }, at) {
    if (phase !== 'DOWN' || !last.met || age > 0.5) return;
    const [from, to] = [at.get('me').head, at.get(last.guest.id).head];
    for (let x = from.x + 17; x < to.x - 3; x += 5) {
        const p = (x - from.x) / (to.x - from.x);
        box(ctx, (Math.floor(time * 14) + ((x / 5) | 0)) % 2 ? '#FFFFFF' : [7, 6, 1], x, Math.round(from.y + 5 + (to.y - from.y) * p), 2, 2);
    }
}

/** Who says what. Gold only if it is meant for you, and nobody talks where somebody else is talking already. */
function drawTalk(ctx, run, at) {
    const { phase, toast, age, prompt, time } = run;
    const taken = [];
    const said = new Set();
    const over = (id, text, how = {}) => {
        const head = id === 'tuba' ? BELL : at.get(id)?.head;
        if (!head || said.has(id)) return;
        said.add(id);
        if (!text) return;
        drawSpeech(ctx, text, head.x + 7, head.y - (id === 'tuba' ? 0 : guestBy(id)?.crown ?? (how.far ? 9 : 11)) - 1, { ...how, taken });
    };
    const tricks = () => trickTalk(run).forEach(([id, text]) => over(id, text));
    if (toast?.does !== DOES.CALL && toast?.does !== DOES.CLINK) tricks(); // it is a big moment, but gold is gold
    if (phase === 'TOAST' && toast) {
        const { does, feint, plan } = toast;
        const { guest } = plan;
        if (does === DOES.LURK && run.shamed) over('me', run.answered ?? 'PROST?');
        else if (does === DOES.LURK && feint) over(feint.who, feint.says);
        else if (does === DOES.CALL) over(guest.id, guest.word, { gold: true, pops: toast.age < 0.08 ? 3 : 0 });
        else if (does === DOES.WRONG && toast.age > 0.75) over(run.friend, guest.word);
        else if (does === DOES.WRONG) {
            over('me', run.answered);
            over('opa', 'WRONG PAGE!');
        } else if (does === DOES.CLINK) over('me', toast.anything ? 'HOLLADIO!' : guest.word, { gold: true });
        else if (does === DOES.LOOK || (does === DOES.DRINK && guest.vessel !== 'shot' && toast.age < HINTS)) over(guest.id, guest.hint);
        tricks();
        if (prompt && time >= prompt.from && time < prompt.until) over(prompt.who, prompt.says, { far: true });
    } else if (phase === 'SWAY' && run.welcome && age > 0.15) over(...run.welcome);
    else if (phase === 'DOWN' && run.last?.says && age < 0.95) over(run.last.guest.id, run.last.says);
}

/** Whoever lives in the tuba has been woken by it as well. */
function drawTuba(ctx, { toast, time }) {
    if (toast?.does !== DOES.LURK || toast.feint?.who !== 'tuba') return;
    const shakes = Math.floor(time * 20) % 2;
    for (const dx of [-2, 2]) {
        box(ctx, '#000000', BELL.x + 6 + dx - 1, BELL.y + 3, 3, 3);
        box(ctx, '#FFFFFF', BELL.x + 6 + dx, BELL.y + 3 + shakes, 1, 2);
    }
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) box(ctx, i % 2 ? [7, 6, 1] : '#FFFFFF', BELL.x + 7 + side * (9 + i * 4 + shakes * 2), BELL.y + 2 - i * 2, 2, 1);
}

/** The whole picture, from the band to the tablecloth. */
export function drawScene(ctx, run) {
    const { tent, time, thump } = run;
    const hops = thump && time - thump < 0.16 ? 3 - Math.floor((time - thump) / 0.055) : 0;
    tent.drawBack(ctx);
    drawTuba(ctx, run);
    const { at, hands } = drawCompany(ctx, run);
    drawTable(ctx);
    drawThings(ctx, drawn(time), { hops, full: run.pretzels, strokes: run.strokes });
    drawVessels(ctx, run, hops);
    drawServed(ctx, run);
    hands.forEach((draw) => draw());
    drawClink(ctx, run, at);
    drawSplash(ctx, run, at);
    drawGaze(ctx, run, at);
    drawTrick(ctx, run, at);
    if (run.phase !== 'TOAST' && run.phase !== 'OVER') drawPeeper(ctx, 160, 187, time * 1.4 + 0.6, tent.doing); // has anybody dropped a pretzel?
    if (view.left < ENDS[0]) { // the first row of the tent only goes on to both sides of the table
        ctx.save();
        ctx.beginPath();
        ctx.rect(view.left, 0, ENDS[0] - view.left, STAGE.height);
        ctx.rect(ENDS[1], 0, view.right - ENDS[1], STAGE.height);
        ctx.clip();
        tent.drawFront(ctx, ENDS);
        ctx.restore();
    }
    if (run.phase !== 'OVER') drawTalk(ctx, run, at);
    return at;
}
