import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { angel, bubble, clink, halo, heart, ironLiver, note, sparks } from '../../shared/trickArt.js';

// The pictures of the tricks, drawn over the chugger (whose face is at x 151..166,
// y 106..118). `age` is the seconds since the current effect began.

/** The turbo gullet: the beer goes down the drain, as a whirlpool above the neck. */
function drain(ctx, run) {
    const fill = run.displayLiquid / run.maxLiquid;
    const surface = 42 + Math.floor(40 * (1 - fill));
    if (!run.running || run.flowRate < 1 || surface > 74) return;

    const depth = Math.min(24, 78 - surface);
    for (let arm = 0; arm < 2; arm++) {
        for (let i = 0; i < 16; i++) {
            const up = i / 16; // from the neck up to the surface
            const y = 77 - up * depth;
            const wall = 36 - 31 * ((y - 42) / 40); // half width of the funnel here
            const radius = Math.min(wall - 3, 2 + up * 22);
            const angle = run.time * 14 - up * 6 + arm * Math.PI;
            ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : rgb([4, 2, 0]);
            ctx.fillRect(Math.round(159 + Math.cos(angle) * radius), Math.round(y + Math.sin(angle) * radius * 0.25), 2, 2);
        }
    }

    if (run.swallowTimer > 0) speedLines(ctx, run.time, 3); // the throat is busy
}

function speedLines(ctx, time, count) {
    ctx.fillStyle = '#FFFFFF';
    for (let k = 0; k < count; k++) {
        const y = 108 + ((Math.floor(time * 60) + k * 7) % 24);
        ctx.fillRect(142 - (k % 3) * 4, y, 1, 6);
        ctx.fillRect(173 + (k % 3) * 4, y + 3, 1, 6);
    }
}

function slurp(ctx, run, age) {
    speedLines(ctx, run.time, 6);
    const stretch = Math.floor(age * 12) % 2;
    bubble(ctx, 'SLUUURP!', 88 - stretch, 100, 52 + stretch * 2, rgb([2, 6, 7]));
}

/** The fire brigade: blue lights left and right of the stage. */
function siren(ctx, run, age) {
    const left = Math.floor(age * 5) % 2 === 0;
    ctx.fillStyle = left ? 'rgba(0, 90, 255, 0.16)' : 'rgba(255, 30, 0, 0.12)';
    ctx.fillRect(0, 24, 320, 156);

    [[107, left], [205, !left]].forEach(([x, lit]) => { // on the two posts
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 1, 86, 10, 12);
        ctx.fillStyle = lit ? rgb([2, 5, 7]) : rgb([0, 1, 4]);
        ctx.fillRect(x, 87, 8, 7);
        ctx.fillStyle = rgb([4, 4, 5]);
        ctx.fillRect(x, 94, 8, 3);
        if (!lit) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 2, 88, 2, 3);
        ctx.fillStyle = rgb([3, 6, 7]);
        ctx.fillRect(x - 6, 90, 4, 1);
        ctx.fillRect(x + 10, 90, 4, 1);
        ctx.fillRect(x + 3, 80, 2, 4);
    });
    bubble(ctx, 'NEE-NAW!', 84, 128 + (left ? 0 : 1), 52, rgb([2, 4, 7]));
}

/**
 * The lucky devil's guardian angel: waits beside the funnel, mug in hand, until the
 * first mistake; then it swoops in, takes the hit and flies off.
 */
function guardian(ctx, run, age) {
    const home = { x: 118, y: 90 + Math.round(Math.sin(run.time * 3) * 2) };
    if (!run.played.lucky) {
        angel(ctx, home.x, home.y, Math.floor(run.time * 3) % 2 === 1);
        return;
    }
    if (run.effect !== 'angel') return;

    const flap = Math.floor(run.time * 14) % 2 === 1;
    if (age < 0.2) {
        const p = age / 0.2;
        angel(ctx, Math.round(home.x + (138 - home.x) * p), Math.round(home.y + (72 - home.y) * p), flap);
    } else if (age < 0.8) { // in between: large, and in the way of the mistake
        angel(ctx, 138, 72 + Math.round(Math.sin(age * 20)), flap, 2);
    } else {
        const p = (age - 0.8) / 0.4;
        angel(ctx, Math.round(148 - p * 40), Math.round(76 - p * p * 56), flap);
    }
    halo(ctx, 158, 100 + Math.round(Math.sin(run.time * 8)));
    sparks(ctx, 158, 110, age - 0.2);
}

function toast(ctx, run, age) {
    clink(ctx, 114, 118, age, 2);
    if (age > 0.22) {
        const name = String(run.player.name ?? '').slice(0, 10);
        ctx.font = '7px monospace';
        bubble(ctx, `PROST, ${name}!`, 76, 96, 72, rgb([7, 5, 0]));
    }
}

function sigh(ctx, age) {
    const beat = Math.floor(age * 6) % 2;
    heart(ctx, 108, 114 - beat * 2, { size: 3 }); // her heart is about to jump out
    bubble(ctx, '*SWOON*', 92, 96, 48, rgb([7, 2, 4]));
}

function clang(ctx, age) {
    const drop = Math.round(Math.max(0, 1 - age / 0.12) * 18);
    ironLiver(ctx, 86, 113 - drop, { shine: (age - 0.3) / 0.6, size: 2 });
    sparks(ctx, 114, 126, age - 0.12);
    if (age > 0.12) bubble(ctx, 'CLANG!', 92, 94, 44, rgb([4, 4, 5]));
}

function yodel(ctx, run, age) {
    // notes pour out of the singer on both sides and float away
    [[136, 0, -1], [178, 0.14, 1], [132, 0.3, -1], [184, 0.45, 1], [140, 0.62, -1], [176, 0.8, 1]]
        .forEach(([x, start, side], i) => {
            const t = age - start;
            if (t < 0 || t > 0.8) return;
            note(ctx, Math.round(x + side * t * 26 + Math.sin(t * 11 + i) * 3), Math.round(116 - t * 42),
                rgb(i % 3 === 2 ? [2, 6, 7] : (i % 3 === 1 ? [7, 3, 6] : [7, 6, 1])));
        });
}

export function drawTrickEffects(ctx, run) {
    const age = run.effectDuration - run.effectTimer;

    if (run.perk === 'turbo') drain(ctx, run);
    if (run.perk === 'lucky') guardian(ctx, run, age);
    run.hearts.forEach((h) => {
        const t = run.time - h.born;
        if (t < 0 || (t > 1.1 && Math.floor(t * 20) % 2 === 0)) return; // flickers out
        heart(ctx, Math.round(h.x + Math.sin(t * 6) * 3), Math.round(132 - t * 36), { big: t < 0.7 });
    });

    if (run.effect === 'fart') {
        const jitter = Math.floor(run.time * 30) % 2;
        bubble(ctx, 'PFFFRT!', 86 + jitter, 128 - jitter, 46, rgb([3, 5, 1]));
    } else if (run.effect === 'yodel') {
        yodel(ctx, run, age);
    } else if (run.effect === 'siren') {
        siren(ctx, run, age);
    } else if (run.effect === 'toast') {
        toast(ctx, run, age);
    } else if (run.effect === 'sigh') {
        sigh(ctx, age);
    } else if (run.effect === 'clang') {
        clang(ctx, age);
    } else if (run.effect === 'slurp') {
        slurp(ctx, run, age);
    }

    if (run.napTimer > 0) {
        ctx.fillStyle = '#FFFFFF';
        [[174, 'bold 7px monospace'], [182, 'bold 8px monospace'], [191, 'bold 12px monospace']]
            .forEach(([x, font], i) => {
                ctx.font = font;
                drawText(ctx, 'Z', x, 112 - i * 10 - (Math.floor(run.time * 4 + i) % 2) * 2);
            });
    }
}
