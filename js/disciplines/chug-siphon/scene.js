import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { painted } from '../../render/painted.js';
import { drawCrate, levelled } from '../../shared/athlete/footing.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { getLook } from '../../shared/athlete/looks.js';

// What is on stage in the tent: scaffold, funnel and hose, the chugger.

const HOSE_POINTS = buildHosePoints();

function buildHosePoints() {
    const pts = [];
    const pushLine = (x0, y0, x1, y1) => {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            pts.push({
                x: Math.round(x0 + (x1 - x0) * t),
                y: Math.round(y0 + (y1 - y0) * t)
            });
        }
    };
    // Starts slightly inside the funnel clamp collar (y = 82) for a seamless joint
    pushLine(160, 82, 160, 89);
    pushLine(160, 89, 170, 91);
    pushLine(170, 91, 176, 96);
    pushLine(176, 96, 176, 112);
    pushLine(176, 112, 172, 116);
    pushLine(172, 116, 162, 116);
    return pts;
}

/** Two maypoles and a beam carry the funnel. */
const scaffold = painted(320, 200, (ctx) => {
    for (const x of [107, 206]) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 1, 36, 9, 136);
        for (let y = 36; y < 172; y++) {
            for (let dx = 0; dx < 7; dx++) {
                const white = Math.floor((y + dx * 2) / 9) % 2 === 0;
                const shade = dx > 4 ? 1 : 0;
                ctx.fillStyle = rgb(white ? [6 - shade, 6 - shade, 7 - shade] : [1, 3 - shade, 6 - shade]);
                ctx.fillRect(x + dx, y, 1, 1);
            }
        }
        // a wreath of fir with ribbons where the beam sits
        ctx.fillStyle = rgb([0, 2, 1]);
        ctx.fillRect(x - 3, 47, 13, 7);
        ctx.fillStyle = rgb([1, 4, 1]);
        for (let i = 0; i < 12; i += 2) ctx.fillRect(x - 3 + i, 47 + (i % 4), 2, 3);
        ctx.fillStyle = rgb([6, 0, 1]);
        ctx.fillRect(x - 2, 53, 2, 8);
        ctx.fillRect(x + 7, 53, 2, 6);
        ctx.fillStyle = rgb([3, 1, 0]);
        ctx.fillRect(x - 2, 166, 11, 6);
        ctx.fillStyle = rgb([5, 3, 1]);
        ctx.fillRect(x - 2, 166, 11, 1);
    }
    ctx.fillStyle = '#000000';
    ctx.fillRect(103, 33, 114, 8);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(104, 34, 112, 6);
    ctx.fillStyle = rgb([6, 4, 1]);
    ctx.fillRect(104, 34, 112, 1);
    ctx.fillStyle = rgb([4, 2, 0]);
    for (let i = 0; i < 8; i++) {
        ctx.fillRect(114 + i, 47 - i, 2, 2);
        ctx.fillRect(204 - i, 47 - i, 2, 2);
    }
    ctx.font = '6px monospace'; // the authorities insist
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([7, 6, 4]);
    drawText(ctx, 'MAX. 1.5 L  -  COWS: 60 L', 160, 40);
});

export function drawScaffold(ctx) {
    ctx.drawImage(scaffold(), 0, 0);
}

export function drawFunnelAndHose(ctx, run) {
    const fillRatio = Math.max(0, Math.min(1, run.displayLiquid / run.maxLiquid));
    const fShakeX = run.funnelShake > 0 ? Math.floor((Math.random() - 0.5) * 4) : 0;

    const topY = 42;
    const botY = 82;
    const h = botY - topY;
    const baseLiqDy = Math.floor(h * (1 - fillRatio));
    const waveAmp = 0.6 + run.waveEnergy * 3.4;

    // 1. Curved clear siphon hose drawn FIRST so it enters cleanly INSIDE the clamp collar!
    const pts = HOSE_POINTS;
    const innerColor = run.flowRate > 2 ? rgb([7, 6, 1]) : rgb([4, 4, 5]);

    ctx.fillStyle = '#000000';
    pts.forEach(p => ctx.fillRect(p.x - 3, p.y - 3, 6, 6));
    ctx.fillStyle = innerColor;
    pts.forEach(p => ctx.fillRect(p.x - 2, p.y - 2, 4, 4));
    ctx.fillStyle = rgb([7, 7, 6]);
    pts.forEach((p, idx) => {
        if (idx % 2 === 0) ctx.fillRect(p.x - 1, p.y - 2, 1, 1);
    });

    // Golden gulp slugs OR big white air bubbles!
    run.hosePulses.forEach(pulse => {
        const idx = Math.min(pts.length - 1, Math.floor(pulse.t * (pts.length - 1)));
        const p = pts[idx];
        if (pulse.isAir) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
            ctx.fillStyle = rgb([3, 6, 7]);
            ctx.fillRect(p.x - 1, p.y - 2, 2, 2);
        } else {
            ctx.fillStyle = rgb([7, 6, 1]);
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
            ctx.fillStyle = rgb([7, 7, 7]);
            ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        }
    });

    // 2. Column-rendered glass funnel with REAL sloshing multi-harmonic beer waves!
    for (let dx = -36; dx <= 36; dx++) {
        const absDx = Math.abs(dx);
        const maxDy = absDx <= 5
            ? h
            : Math.max(0, Math.floor((h * (36 - absDx)) / 31));
        const x = 160 + fShakeX + dx;

        // Empty dark glass interior
        ctx.fillStyle = rgb([1, 2, 3]);
        ctx.fillRect(x, topY, 1, maxDy + 1);

        if (fillRatio > 0.01) {
            // Multi-harmonic sloshing wave reacting to every gulp & bubble!
            const w1 = Math.sin(dx * 0.22 + run.wavePhase) * waveAmp;
            const w2 = Math.cos(dx * 0.37 - run.wavePhase * 0.7) * (waveAmp * 0.45);
            const surfDy = Math.max(0, Math.round(baseLiqDy + w1 + w2));

            if (surfDy <= maxDy) {
                const colH = maxDy - surfDy + 1;
                // Golden beer fill (amber depth toward right side)
                const isShade = dx > 12 - Math.floor((baseLiqDy / h) * 8);
                ctx.fillStyle = isShade ? rgb([6, 4, 0]) : rgb([7, 6, 1]);
                ctx.fillRect(x, topY + surfDy, 1, colH);

                // Thick frothy white foam riding the wave crests!
                const foamH = Math.min(colH, 3 + (Math.sin(dx * 0.45 + run.wavePhase) > 0.2 ? 1 : 0));
                ctx.fillStyle = rgb([7, 7, 7]);
                ctx.fillRect(x, topY + surfDy, 1, foamH);
                if (colH > foamH) {
                    ctx.fillStyle = rgb([7, 6, 4]);
                    ctx.fillRect(x, topY + surfDy + foamH, 1, 1);
                }
            }
        }

        // Crisp diagonal glass wall outline along funnel taper
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, topY + maxDy + 1, 1, 2);
        if (absDx === 36) {
            ctx.fillRect(x, topY, 1, maxDy + 2);
        }
    }

    // Specular diagonal glass shine on left side
    for (let dy = 2; dy < h; dy++) {
        const halfW = Math.floor(36 * (1 - dy / h) + 5 * (dy / h));
        if (halfW > 5) {
            ctx.fillStyle = rgb([7, 7, 6]);
            ctx.fillRect(160 + fShakeX - halfW + 2, topY + dy, 2, 1);
        }
    }

    // Top funnel rim
    ctx.fillStyle = '#000000';
    ctx.fillRect(121 + fShakeX, topY - 2, 78, 4);
    ctx.fillStyle = rgb([5, 5, 5]);
    ctx.fillRect(122 + fShakeX, topY - 1, 76, 2);

    // Animated carbonation bubbles rising through the beer
    if (fillRatio > 0.05) {
        ctx.fillStyle = rgb([7, 7, 5]);
        const topLiqY = topY + baseLiqDy + 5;
        run.bubbles.forEach(b => {
            const by = Math.floor(botY - b.y * Math.max(4, botY - topLiqY));
            const t = (by - topY) / h;
            const halfW = Math.max(2, Math.floor(32 * (1 - t) + 3 * t));
            const bx = Math.floor(160 + fShakeX + Math.max(-halfW + 1, Math.min(halfW - 1, b.x * (1 - t * 0.8))));
            if (by > topLiqY && by < botY) {
                const sz = run.bubbleWarnTimer > 0 ? 2 : 1;
                ctx.fillRect(bx, by, sz, sz);
            }
        });
    }

    // 3. Seamless tapered glass neck + brass clamp collar into hose!
    const cx = 160 + fShakeX;
    // Upper steel glass neck ring
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 7, 79, 14, 4);
    ctx.fillStyle = rgb([5, 5, 5]);
    ctx.fillRect(cx - 6, 80, 12, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 5, 80, 3, 2);

    // Golden brass hose clamp + tiny screw tab on right
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 6, 83, 12, 4);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(cx - 5, 84, 10, 2);
    ctx.fillStyle = rgb([7, 7, 5]);
    ctx.fillRect(cx - 4, 84, 3, 1);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(cx + 6, 84, 2, 2); // clamp screw head

    // Lower dark rubber sleeve gripping the curved clear hose seamlessly
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 5, 87, 10, 3);
    ctx.fillStyle = rgb([2, 2, 2]);
    ctx.fillRect(cx - 4, 87, 8, 2);
    ctx.fillStyle = rgb([4, 4, 5]);
    ctx.fillRect(cx - 3, 87, 2, 2);
}

const STAND = 158;      // under the hose
const ASIDE = 138;      // there is more room for a ritual
const WALK = 0.35;      // s

/** The hose is as long as it is: small ones find a crate below it, and long ones have to bend the knees. */
export function drawChugger(ctx, run) {
    const look = getLook(run.player?.look);
    drawCrate(ctx, STAND, 172, levelled(look).crate);
    if (run.warmUp?.acting) return run.warmUp.drawFigure(ctx, ASIDE, 172);
    const walked = run.tookHold === null ? 1 : Math.min(1, (run.time - run.tookHold) / WALK);
    if (walked < 1) {
        const step = Math.floor(run.time * 9) % 2;
        const rises = Math.max(0, (walked - 0.4) / 0.6);
        return drawFrontFigure(ctx, look, Math.round(ASIDE + (STAND - ASIDE) * walked), 172, { time: run.time, bob: step, feet: step ? [3, 0] : [0, 3], level: 'mouth', rises });
    }
    const choking = run.chokeTimer > 0;
    const done = run.finishedFor !== null;
    const burpSwell = done && run.finishedFor < 0.35;
    const burpBlast = done && run.finishedFor >= 0.35 && run.finishedFor < 1.55;
    const swallowing = run.isSwallowLocked();
    const asleep = run.napTimer > 0;
    const mood = choking ? 'choking' : burpSwell ? 'burpSwell' : burpBlast ? 'burpBlast' : done ? 'done'
        : asleep ? 'asleep' : 'normal';

    // Progressive beer belly grows smoothly as you drink 0% -> 100%!
    let belly = Math.floor(run.getDrunkProgress() * 4.2); // 0 -> +4px each side!
    if (burpSwell) {
        belly = 6; // Maximum comedic tension before burp!
    } else if (burpBlast) {
        const p = (run.finishedFor - 0.35) / 1.2;
        belly = Math.max(1, Math.round(6 - p * 5)); // Deflates visibly!
    } else if (done) {
        belly = 1; // Satisfied post-burp belly
    }

    // The hat pops high & wobbles during MEGA BURP and CHOKE!
    let lift = 0;
    let tilt = 0;
    if (choking) {
        lift = -7 + Math.floor(Math.sin(run.time * 30) * 2);
    } else if (burpSwell) {
        lift = -1;
        tilt = Math.round(Math.sin(run.time * 40) * 1);
    } else if (burpBlast) {
        const p = Math.min(1, (run.finishedFor - 0.35) / 1.2);
        lift = -Math.round(Math.sin(p * Math.PI) * 16);
        tilt = Math.round(Math.sin(p * Math.PI * 2) * 3);
    }

    const swallow = run.swallowTimer > 0 ? run.getSwallowProgress() : -1;
    const hop = run.effect === 'fart' && run.effectTimer > 0.55 ? -3 : 0; // the recoil
    return drawFrontFigure(ctx, look, STAND, 172, {
        level: 'mouth',
        mood,
        arms: 'hold',
        belly,
        lift,
        tilt,
        swallowing,
        time: run.time,
        bob: asleep ? 1 + (Math.floor(run.time * 2) % 2) : Math.round(run.throatBob * 1.5) + hop,
        puff: choking ? 0 : (burpSwell ? 3 : (swallowing ? 2 : (run.throatBob > 0.3 ? 1 : 0))),
        gulp: swallow >= 0 ? { at: swallow, hold: swallow >= run.holdRatio } : null,
        sweat: mood === 'normal' && run.getDrunkProgress() >= 0.35 && Math.floor(run.time * 8) % 2 === 0
    });
}

export function drawBurpBubble(ctx) {
    const x = 168 + Math.floor((Math.random() - 0.5) * 2);
    const y = 86 + Math.floor((Math.random() - 0.5) * 2);
    ctx.fillStyle = rgb([5, 7, 3]);
    ctx.fillRect(x, y, 54, 17);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 2, y + 2, 50, 13);
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(x + 2, y + 2, 50, 13);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 1, y + 14, 4, 4); // tail towards the mouth
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, 'BUUURRP!', x + 27, y + 11);
    ctx.textAlign = 'left';
}
