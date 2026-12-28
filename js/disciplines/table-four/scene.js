import { STAGE, view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { lipOf } from '../../shared/athlete/drinks/vessels.js';
import { drawPeeper } from '../../shared/tent/tableLife.js';
import { drawCompany, drawSpeech, drawVessels } from './company.js';
import { guestBy } from './guests.js';
import { ENDS, ME, drawTable, drawThings, drawn, standing } from './table.js';
import { DOES } from './Toast.js';

const SLIDES = 0.24;            // s for a full glass from the other end of the table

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

/** Who says what: only ever one of them, and gold only if it is meant for you. */
function drawTalk(ctx, run, at) {
    const { phase, toast, age } = run;
    const over = (id, text, gold = false, pops = 0) => {
        const { head } = at.get(id) ?? {};
        if (head) drawSpeech(ctx, text, head.x + 7, head.y - (guestBy(id)?.crown ?? 11) - 1, gold, pops);
    };
    if (phase === 'TOAST' && toast) {
        const { does, feint, plan } = toast;
        if (does === DOES.LURK && run.shamed) over('me', run.answered ?? 'PROST?');
        else if (does === DOES.LURK && feint) over(feint.who, feint.says);
        else if (does === DOES.CALL || (does === DOES.WRONG && toast.age > 0.75)) over(does === DOES.CALL ? plan.guest.id : run.friend, plan.guest.word, does === DOES.CALL, does === DOES.CALL && toast.age < 0.08 ? 3 : 0);
        else if (does === DOES.WRONG) over('me', run.answered);
        else if (does === DOES.CLINK) over('me', plan.guest.word, true);
    } else if (phase === 'DOWN' && run.last?.says && age < 0.95) over(run.last.guest.id, run.last.says);
}

/** The whole picture, from the band to the tablecloth. */
export function drawScene(ctx, run) {
    const { tent, time, thump } = run;
    const hops = thump && time - thump < 0.16 ? 3 - Math.floor((time - thump) / 0.055) : 0;
    tent.drawBack(ctx);
    const { at, hands } = drawCompany(ctx, run);
    drawTable(ctx);
    drawThings(ctx, drawn(time), { hops, full: run.pretzels, strokes: run.strokes });
    drawVessels(ctx, run, hops);
    drawServed(ctx, run);
    hands.forEach((draw) => draw());
    drawClink(ctx, run, at);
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
