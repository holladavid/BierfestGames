import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';

// What is on stage in front of the pub: scaffold, funnel and hose, the chugger.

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

export function drawScaffold(ctx) {
    // Wooden funnel scaffold + braces
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(108, 36, 6, 136);
    ctx.fillRect(206, 36, 6, 136);
    ctx.fillRect(104, 34, 112, 6);
    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(113, 36, 1, 136);
    ctx.fillRect(211, 36, 1, 136);
    for (let i = 0; i < 8; i++) {
        ctx.fillStyle = rgb([4, 2, 0]);
        ctx.fillRect(114 + i, 47 - i, 2, 2);
        ctx.fillRect(204 - i, 47 - i, 2, 2);
    }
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

export function drawChugger(ctx, run) {
    const cx = 158;
    const choking = run.chokeTimer > 0;
    const done = run.finishedFor !== null;
    const burpSwell = done && run.finishedFor < 0.35;
    const burpBlast = done && run.finishedFor >= 0.35 && run.finishedFor < 1.55;
    const isSwallowing = run.isSwallowLocked();

    const bob = Math.round(run.throatBob * 1.5);

    // Progressive beer belly grows smoothly as you drink 0% -> 100%!
    const drunkBelly = Math.floor(run.getDrunkProgress() * 4.2); // 0 -> +4px each side!
    let bellyExtra = drunkBelly;
    if (burpSwell) {
        bellyExtra = 6; // Maximum comedic tension before burp!
    } else if (burpBlast) {
        const p = (run.finishedFor - 0.35) / 1.2;
        bellyExtra = Math.max(1, Math.round(6 - p * 5)); // Deflates visibly!
    } else if (done) {
        bellyExtra = 1; // Satisfied post-burp belly
    }

    // Ground shadow widens subtly with beer belly
    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(cx - 14 - Math.floor(bellyExtra / 2), 171, 30 + bellyExtra, 3);
    ctx.fillRect(cx - 10, 170, 22, 1);

    // Leather boots
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 12, 166, 9, 6);
    ctx.fillRect(cx - 13, 168, 2, 4);
    ctx.fillRect(cx + 4, 166, 10, 6);
    ctx.fillRect(cx + 13, 168, 2, 4);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(cx - 10, 167, 5, 2);
    ctx.fillRect(cx + 6, 167, 5, 2);

    // Loferl socks & bare knees
    const drawLeg = (lx) => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(lx - 1, 149, 7, 17);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(lx, 149, 5, 5);
        ctx.fillStyle = rgb([6, 4, 2]);
        ctx.fillRect(lx + 4, 149, 1, 5);
        ctx.fillStyle = rgb([5, 5, 5]);
        ctx.fillRect(lx, 154, 5, 12);
        ctx.fillStyle = rgb([4, 4, 4]);
        ctx.fillRect(lx, 156, 5, 1);
        ctx.fillRect(lx, 159, 5, 1);
        ctx.fillRect(lx, 162, 5, 1);
        ctx.fillStyle = rgb([6, 6, 6]);
        ctx.fillRect(lx + 1, 154, 1, 12);
    };
    drawLeg(cx - 9);
    drawLeg(cx + 5);

    // Lederhosen shorts (waist swells smoothly with the beer belly!)
    const waistExtra = Math.round(bellyExtra * 0.85);
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 12 - waistExtra, 138, 25 + waistExtra * 2, 13);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(cx - 11 - waistExtra, 139, 23 + waistExtra * 2, 11);
    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(cx - 11 - waistExtra, 139, 3, 11);
    ctx.fillRect(cx - 11 - waistExtra, 139, 23 + waistExtra * 2, 2);
    ctx.fillRect(cx - 6, 142, 12, 1);
    ctx.fillRect(cx - 1, 147, 3, 4);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(cx - 1, 139, 3, 2);
    ctx.fillRect(cx - 5, 141, 1, 1);
    ctx.fillRect(cx + 5, 141, 1, 1);

    // 2x2 checkered shirt torso — curves rounder outward around the bottom as belly fills!
    const ty = 124 + bob;
    for (let dy = 0; dy < 14; dy++) {
        // Top stays tailored at shoulders; lower half swells roundly like a real beer belly!
        const bellyCurve = dy < 4 ? 0 : Math.round(Math.sin(((dy - 3) / 11) * Math.PI * 0.72) * bellyExtra);
        const rowHalfW = 11 + bellyCurve;
        const rowX = cx - rowHalfW;
        const rowW = rowHalfW * 2 + 1;

        ctx.fillStyle = '#000000';
        ctx.fillRect(rowX - 1, ty + dy, rowW + 2, 1);
        for (let dx = 0; dx < rowW; dx++) {
            const check = (Math.floor((dx - bellyCurve) / 2) + Math.floor(dy / 2)) % 2 === 0;
            ctx.fillStyle = check ? rgb([7, 7, 7]) : rgb([3, 5, 7]);
            ctx.fillRect(rowX + dx, ty + dy, 1, 1);
        }
    }
    // Top & bottom shirt outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 12, ty - 1, 25, 1);
    ctx.fillRect(cx - 12 - waistExtra, ty + 14, 25 + waistExtra * 2, 1);

    // Subtle belly overhang shade when nicely full!
    if (bellyExtra >= 3) {
        ctx.fillStyle = rgb([2, 1, 0]);
        ctx.fillRect(cx - 8, 139, 17, 1);
    }

    // Stretched Hosenträger suspenders curving outward slightly over belly
    const strapShift = bellyExtra >= 3 ? 1 : 0;
    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(cx - 7 - strapShift, ty, 3, 14);
    ctx.fillRect(cx + 5 + strapShift, ty, 3, 14);
    ctx.fillRect(cx - 7 - strapShift, ty + 5, 15 + strapShift * 2, 3);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(cx - 1, ty + 5, 3, 3);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(cx, ty + 6, 1, 1);

    // Neck + travelling gulp lump!
    const swProg = run.swallowTimer > 0 ? run.getSwallowProgress() : -1;
    const gulpY = swProg >= 0
        ? Math.round(118 + swProg * 6) + bob
        : 121 + bob;
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 4, 118 + bob, 9, 7);
    ctx.fillStyle = rgb([6, 4, 2]);
    ctx.fillRect(cx - 3, 118 + bob, 7, 6);
    ctx.fillStyle = swProg >= 0 && swProg >= run.holdRatio ? rgb([0, 7, 2]) : rgb([7, 5, 3]);
    ctx.fillRect(cx - 2, gulpY, 5, 2);

    // Arms per state (shift outward smoothly with bellyExtra!)
    const tx = cx - 11 - bellyExtra;
    const tw = 23 + bellyExtra * 2;
    if (choking) {
        const wave = Math.floor(Math.sin(run.time * 35) * 4);
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 21, ty - 4 + wave, 11, 7);
        ctx.fillRect(cx + 11, ty - 4 - wave, 11, 7);
        ctx.fillStyle = rgb([7, 7, 7]);
        ctx.fillRect(cx - 15, ty - 2 + wave, 5, 4);
        ctx.fillRect(cx + 11, ty - 2 - wave, 5, 4);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(cx - 20, ty - 3 + wave, 5, 5);
        ctx.fillRect(cx + 16, ty - 3 - wave, 5, 5);
    } else if (burpSwell) {
        // Hands clutching the swollen belly!
        ctx.fillStyle = '#000000';
        ctx.fillRect(tx - 5, ty + 2, 6, 8);
        ctx.fillRect(tx + tw - 1, ty + 2, 6, 8);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(tx - 2, ty + 9, 7, 4);
        ctx.fillRect(tx + tw - 5, ty + 9, 7, 4);
    } else if (done) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 19, ty - 14, 7, 17);
        ctx.fillRect(cx + 13, ty - 14, 7, 17);
        ctx.fillStyle = rgb([7, 7, 7]);
        ctx.fillRect(cx - 17, ty - 1, 5, 4);
        ctx.fillRect(cx + 13, ty - 1, 5, 4);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(cx - 18, ty - 13, 5, 12);
        ctx.fillRect(cx + 14, ty - 13, 5, 12);
        ctx.fillRect(cx - 19, ty - 15, 6, 4);
        ctx.fillRect(cx + 14, ty - 15, 6, 4);
    } else {
        // Left hand rests outward on his swelling hip
        const leftOff = Math.floor(bellyExtra * 0.6);
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 17 - leftOff, ty + 1, 6, 7);
        ctx.fillRect(cx - 18 - leftOff, ty + 6, 6, 10);
        ctx.fillStyle = rgb([7, 7, 7]);
        ctx.fillRect(cx - 16 - leftOff, ty + 2, 5, 5);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(cx - 17 - leftOff, ty + 7, 4, 5);
        ctx.fillRect(cx - 15 - leftOff, ty + 12, 4, 3);

        // Right arm reaches cleanly to grip the curved hose at (176, 111)
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx + 12, ty, 6, 7);
        ctx.fillRect(cx + 15, 112 + bob, 6, ty - (112 + bob) + 5);
        ctx.fillStyle = rgb([7, 7, 7]);
        ctx.fillRect(cx + 12, ty + 1, 5, 5);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(cx + 16, 113 + bob, 4, ty - (113 + bob) + 4);
    }

    // Front-facing head with cheek-puff & burp expressions!
    const hx = cx - 7;
    const hy = 106 + bob - (burpBlast ? 2 : 0);
    const puff = choking ? 0 : (burpSwell ? 3 : (isSwallowing ? 2 : (run.throatBob > 0.3 ? 1 : 0)));

    ctx.fillStyle = '#000000';
    ctx.fillRect(hx - 1 - puff, hy, 17 + puff * 2, 12);
    ctx.fillRect(hx + 1, hy - 1, 13, 14);
    ctx.fillRect(hx - 3, hy + 4, 3, 4);
    ctx.fillRect(hx + 15, hy + 4, 3, 4);

    const skinCol = choking
        ? rgb([7, 2, 2])
        : (burpSwell ? rgb([7, 4, 3]) : (isSwallowing ? rgb([7, 4, 2]) : rgb([7, 5, 3])));
    ctx.fillStyle = skinCol;
    ctx.fillRect(hx - puff, hy + 1, 15 + puff * 2, 10);
    ctx.fillRect(hx + 2, hy, 11, 12);
    ctx.fillRect(hx - 2, hy + 5, 2, 2);
    ctx.fillRect(hx + 15, hy + 5, 2, 2);

    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(hx, hy, 2, 5);
    ctx.fillRect(hx + 13, hy, 2, 5);
    ctx.fillRect(hx + 2, hy, 11, 1);

    // Green Seppelhut (pops high & wobbles during MEGA BURP and CHOKE!)
    let hatLift = 0;
    let hatTiltX = 0;
    if (choking) {
        hatLift = -7 + Math.floor(Math.sin(run.time * 30) * 2);
    } else if (burpSwell) {
        hatLift = -1;
        hatTiltX = Math.round(Math.sin(run.time * 40) * 1);
    } else if (burpBlast) {
        const p = Math.min(1, (run.finishedFor - 0.35) / 1.2);
        hatLift = -Math.round(Math.sin(p * Math.PI) * 16);
        hatTiltX = Math.round(Math.sin(p * Math.PI * 2) * 3);
    }

    ctx.fillStyle = '#000000';
    ctx.fillRect(hx - 2 + hatTiltX, hy - 3 + hatLift, 19, 4);
    ctx.fillRect(hx + 2 + hatTiltX, hy - 8 + hatLift, 11, 5);
    ctx.fillStyle = rgb([0, 2, 0]);
    ctx.fillRect(hx - 1 + hatTiltX, hy - 2 + hatLift, 17, 2);
    ctx.fillStyle = rgb([0, 4, 1]);
    ctx.fillRect(hx + 3 + hatTiltX, hy - 7 + hatLift, 9, 4);
    ctx.fillRect(hx + 4 + hatTiltX, hy - 8 + hatLift, 7, 1);
    ctx.fillStyle = rgb([7, 7, 7]);
    ctx.fillRect(hx + 1 + hatTiltX, hy - 10 + hatLift, 2, 4);
    ctx.fillRect(hx + hatTiltX, hy - 11 + hatLift, 1, 2);

    if (choking) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 3, hy + 4, 3, 1);
        ctx.fillRect(hx + 4, hy + 3, 1, 3);
        ctx.fillRect(hx + 9, hy + 4, 3, 1);
        ctx.fillRect(hx + 10, hy + 3, 1, 3);
        ctx.fillRect(hx + 5, hy + 8, 6, 3);
        ctx.fillStyle = rgb([7, 6, 1]);
        ctx.fillRect(hx + 8, hy + 8, 4, 2);
    } else if (burpSwell) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(hx + 3, hy + 3, 3, 3);
        ctx.fillRect(hx + 9, hy + 3, 3, 3);
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 4, hy + 4, 1, 1);
        ctx.fillRect(hx + 10, hy + 4, 1, 1);
        ctx.fillRect(hx + 5, hy + 8, 5, 1);
    } else if (burpBlast) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 3, hy + 4, 3, 1);
        ctx.fillRect(hx + 9, hy + 4, 3, 1);
        ctx.fillRect(hx + 4, hy + 6, 8, 6);
        ctx.fillStyle = rgb([6, 0, 1]);
        ctx.fillRect(hx + 5, hy + 8, 6, 3);
        ctx.fillStyle = rgb([5, 7, 3]);
        ctx.fillRect(hx + 9, hy + 7, 4, 3);
    } else if (done) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 4, hy + 4, 2, 2);
        ctx.fillRect(hx + 9, hy + 4, 2, 2);
        ctx.fillStyle = rgb([7, 2, 2]);
        ctx.fillRect(hx + 2, hy + 6, 2, 2);
        ctx.fillRect(hx + 11, hy + 6, 2, 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 4, hy + 8, 7, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(hx + 5, hy + 8, 5, 1);
    } else {
        ctx.fillStyle = rgb([2, 1, 0]);
        ctx.fillRect(hx + 3, hy + 2, 3, 1);
        ctx.fillRect(hx + 9, hy + 2, 3, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(hx + 3, hy + 4, 3, 2);
        ctx.fillRect(hx + 9, hy + 4, 3, 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 5, hy + 4, 1, 2);
        ctx.fillRect(hx + 11, hy + 4, 1, 2);

        ctx.fillStyle = rgb([6, 4, 2]);
        ctx.fillRect(hx + 7, hy + 6, 2, 2);
        ctx.fillStyle = rgb([7, 2, 2]);
        ctx.fillRect(hx + 1 - puff, hy + 7, 2 + puff, 2);
        ctx.fillRect(hx + 12, hy + 7, 2 + puff, 2);

        ctx.fillStyle = '#000000';
        ctx.fillRect(hx + 8, hy + 8, 6, 4);
        ctx.fillStyle = rgb([6, 4, 2]);
        ctx.fillRect(hx + 8, hy + 9, 4, 2);
        ctx.fillStyle = rgb([7, 6, 1]);
        ctx.fillRect(hx + 12, hy + 9, 2, 2);

        ctx.fillStyle = '#000000';
        ctx.fillRect(173, 108 + bob, 6, 6);
        ctx.fillStyle = rgb([7, 5, 3]);
        ctx.fillRect(174, 109 + bob, 4, 4);

        if (run.getDrunkProgress() >= 0.35 && Math.floor(run.time * 8) % 2 === 0) {
            ctx.fillStyle = rgb([3, 6, 7]);
            ctx.fillRect(hx - 4, hy + 1, 2, 2);
        }
    }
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
