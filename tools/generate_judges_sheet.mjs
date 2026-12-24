/**
 * Generates an authentic Atari ST 16-color (I8 + tRNS) pixel-art judges spritesheet
 * (3 judges x 3 moods = 9 frames of 48x64 -> 144x192px) + matching Aseprite JSON.
 *
 * Rows: 0 = idle, 1 = cheer, 2 = disappointed
 * Cols: 0 = clara, 1 = dieter, 2 = svetlana
 *
 * Usage: node tools/generate_judges_sheet.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 48;
const H = 64;
const COLS = 3;
const ROWS = 3;
const SHEET_W = W * COLS; // 144
const SHEET_H = H * ROWS; // 192

// Strict 16-color Atari ST 9-bit palette (Index 0 = transparent via tRNS)
const C = {
    TRANSPARENT: 0,
    INK: 1,        // [0,0,0] #000000
    WHITE: 2,      // [7,7,7] #FFFFFF
    SKIN: 3,       // [7,5,3] #FFB66D
    SKIN_DARK: 4,  // [6,4,2] #DB9249
    RED: 5,        // [6,0,1] #DB0024
    RED_DARK: 6,   // [4,0,0] #920000
    GINGER: 7,     // [7,2,0] #FF4900
    GREEN: 8,      // [0,4,1] #009224
    GREEN_DARK: 9, // [0,2,0] #004900
    BLUE: 10,      // [3,5,7] #6DB6FF
    NAVY: 11,      // [1,2,4] #244992
    GOLD: 12,      // [7,6,1] #FFDB24
    GOLD_DARK: 13, // [5,4,0] #B69200
    BROWN: 14,     // [4,2,0] #924900
    GREY: 15       // [5,5,5] #B6B6B6
};

const PALETTE = [
    [0, 0, 0],       // 0: transparent
    [0, 0, 0],       // 1: ink
    [255, 255, 255], // 2: white
    [255, 182, 109], // 3: skin light
    [219, 146, 73],  // 4: skin shadow
    [219, 0, 36],    // 5: crimson red
    [146, 0, 0],     // 6: deep crimson
    [255, 73, 0],    // 7: ginger / copper red
    [0, 146, 36],    // 8: emerald green
    [0, 73, 0],      // 9: deep green
    [109, 182, 255], // 10: sky blue
    [36, 73, 146],   // 11: navy velvet
    [255, 219, 36],  // 12: blonde / gold
    [182, 146, 0],   // 13: dark gold / brass
    [146, 73, 0],    // 14: brown leather / wood
    [182, 182, 182]  // 15: grey beard / pewter
];

function createCell() {
    return new Uint8Array(W * H);
}

function px(buf, x, y, col) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    buf[iy * W + ix] = col;
}

function fillRect(buf, x, y, w, h, col) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
            px(buf, x0 + dx, y0 + dy, col);
        }
    }
}

function fillEllipse(buf, cx, cy, rx, ry, col) {
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
            const nx = (x - cx) / rx;
            const ny = (y - cy) / ry;
            if (nx * nx + ny * ny <= 1.0) {
                px(buf, x, y, col);
            }
        }
    }
}

function drawCapsule(buf, x0, y0, x1, y1, radius, col) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        fillEllipse(buf, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius, radius, col);
    }
}

function drawLine(buf, x0, y0, x1, y1, col) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        px(buf, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, col);
    }
}

function drawCheckeredCapsule(buf, x0, y0, x1, y1, radius) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        for (let dy = -Math.ceil(radius); dy <= Math.ceil(radius); dy++) {
            for (let dx = -Math.ceil(radius); dx <= Math.ceil(radius); dx++) {
                if (dx * dx + dy * dy <= radius * radius) {
                    const ix = Math.round(cx + dx);
                    const iy = Math.round(cy + dy);
                    const check = (Math.floor(ix / 2) + Math.floor(iy / 2)) % 2 === 0;
                    px(buf, ix, iy, check ? C.WHITE : C.BLUE);
                }
            }
        }
    }
}

function autoOutline(buf) {
    const out = new Uint8Array(buf);
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            if (buf[y * W + x] !== C.TRANSPARENT) continue;
            const n =
                (x > 0 && buf[y * W + (x - 1)] !== C.TRANSPARENT) ||
                (x < W - 1 && buf[y * W + (x + 1)] !== C.TRANSPARENT) ||
                (y > 0 && buf[(y - 1) * W + x] !== C.TRANSPARENT) ||
                (y < H - 1 && buf[(y + 1) * W + x] !== C.TRANSPARENT);
            if (n) out[y * W + x] = C.INK;
        }
    }
    return out;
}

function drawSkinArm(buf, sx, sy, ex, ey, hx, hy) {
    drawCapsule(buf, sx, sy + 0.5, ex, ey + 0.5, 2.2, C.SKIN_DARK);
    drawCapsule(buf, sx, sy, ex, ey, 2.0, C.SKIN);
    drawCapsule(buf, ex, ey + 0.5, hx, hy + 0.5, 2.0, C.SKIN_DARK);
    drawCapsule(buf, ex, ey, hx, hy, 1.8, C.SKIN);
    fillEllipse(buf, hx, hy, 2.3, 2.0, C.SKIN);
    px(buf, hx, hy + 1, C.SKIN_DARK);
}

/**
 * Female Dirndl torso with puffed white sleeves, clean sweetheart Ausschnitt,
 * seamless neck connection (no chin outline gap!), sculpted bodice & golden lacing.
 * bustScale = 0 (sporty Clara), bustScale = 1 (fuller hourglass Svetlana).
 */
function drawDirndlTorso(buf, cx, oy, bodiceCol, bodiceDark, trimCol, apronCol, furCollar = false, bustScale = 0) {
    const sleeveX = 12 + bustScale * 1.5;

    // Upper chest & seamless neck connecting behind chin at y=25
    fillEllipse(buf, cx, 36 + oy, 11.0 + bustScale, 5.0, C.SKIN);
    fillRect(buf, cx - 3, 25 + oy, 7, 11, C.SKIN);
    fillRect(buf, cx - 3, 26 + oy, 1, 8, C.SKIN_DARK);
    fillRect(buf, cx - 2, 28 + oy, 5, 1, C.SKIN_DARK); // soft natural under-chin shadow

    // Puffed white Dirndl sleeves
    fillEllipse(buf, cx - sleeveX, 40 + oy, 4.6, 4.9, C.WHITE);
    fillEllipse(buf, cx + sleeveX, 40 + oy, 4.6, 4.9, C.WHITE);
    fillEllipse(buf, cx - sleeveX, 42 + oy, 3.0, 1.9, C.GREY);
    fillEllipse(buf, cx + sleeveX, 42 + oy, 3.0, 1.9, C.GREY);

    // Crisp scalloped white blouse trim ONLY on outer shoulders
    fillEllipse(buf, cx - 8.5 - bustScale * 0.5, 39 + oy, 3.6, 3.0, C.WHITE);
    fillEllipse(buf, cx + 8.5 + bustScale * 0.5, 39 + oy, 3.6, 3.0, C.WHITE);

    // Smooth skin zone for the classic Dirndl Ausschnitt
    fillEllipse(buf, cx, 42 + oy, 8.2 + bustScale * 1.4, 5.8 + bustScale * 0.6, C.SKIN);

    const bx = 4.2 + bustScale * 0.9;
    const brx = 4.4 + bustScale * 1.0;
    const bry = 3.8 + bustScale * 1.0;
    fillEllipse(buf, cx - bx, 43 + bustScale * 0.5 + oy, brx, bry, C.SKIN);
    fillEllipse(buf, cx + bx, 43 + bustScale * 0.5 + oy, brx, bry, C.SKIN);

    // Subtle shaded contour between curves
    const grooveStart = 41;
    const grooveEnd = 44 + bustScale * 2;
    for (let y = grooveStart; y <= grooveEnd; y++) {
        px(buf, cx, y + oy, C.SKIN_DARK);
    }
    if (bustScale > 0) {
        px(buf, cx - 1, grooveEnd + oy, C.SKIN_DARK);
        px(buf, cx + 1, grooveEnd + oy, C.SKIN_DARK);
        px(buf, cx - 2, grooveStart + oy, C.SKIN_DARK);
        px(buf, cx + 2, grooveStart + oy, C.SKIN_DARK);
        px(buf, cx - 5, 42 + oy, C.WHITE);
        px(buf, cx + 5, 42 + oy, C.WHITE);
    }

    // Fitted sculpted Dirndl bodice
    const dipEnd = 44 + bustScale * 2;
    for (let y = 40; y <= 57; y++) {
        let halfW;
        if (y <= 48) {
            const base = 9.5 + bustScale * 1.4;
            const swell = 1.5 + bustScale * 2.1;
            halfW = base + Math.sin(((y - 40) / 8) * Math.PI) * swell;
        } else if (y <= 53) {
            const peak = 10.2 + bustScale * 2.8;
            halfW = peak - ((y - 48) / 5) * (2.6 + bustScale * 2.9);
        } else {
            halfW = 7.5 - ((y - 53) / 4) * 0.2;
        }

        const hw = Math.round(halfW);
        if (y <= dipEnd) {
            const dip = Math.max(0, Math.round((dipEnd - y) * (1.05 + bustScale * 0.35)));
            const leftW = Math.max(1, hw - dip);
            fillRect(buf, cx - hw, y + oy, leftW, 1, bodiceCol);
            fillRect(buf, cx + dip + 1, y + oy, leftW, 1, bodiceCol);
            px(buf, cx - dip - 1, y + oy, trimCol);
            px(buf, cx + dip + 1, y + oy, trimCol);
            if (y === dipEnd) {
                fillRect(buf, cx - 2, y + oy, 5, 1, trimCol);
            }
        } else {
            fillRect(buf, cx - hw, y + oy, hw * 2 + 1, 1, bodiceCol);
        }

        fillRect(buf, cx - hw, y + oy, 2, 1, bodiceDark);
        fillRect(buf, cx + hw - 1, y + oy, 2, 1, bodiceDark);

        if (bustScale > 0 && y === 50) {
            fillRect(buf, cx - 9, y + oy, 6, 1, bodiceDark);
            fillRect(buf, cx + 4, y + oy, 6, 1, bodiceDark);
        }
        if (bustScale > 0 && y === 51) {
            fillRect(buf, cx - 8, y + oy, 4, 1, bodiceDark);
            fillRect(buf, cx + 5, y + oy, 4, 1, bodiceDark);
        }
        if (bustScale > 0 && y === 46) {
            fillRect(buf, cx - 8, y + oy, 2, 1, C.WHITE);
            fillRect(buf, cx + 7, y + oy, 2, 1, C.WHITE);
        }
    }

    // Golden criss-cross Mieder lacing
    for (let y = dipEnd + 1; y <= 55; y += 2) {
        drawLine(buf, cx - 2, y + oy, cx + 2, y + 1 + oy, C.GOLD);
        drawLine(buf, cx + 2, y + oy, cx - 2, y + 1 + oy, C.GOLD);
        px(buf, cx - 3, y + oy, C.GOLD_DARK);
        px(buf, cx + 3, y + oy, C.GOLD_DARK);
    }

    // Fluffy white fur trim strictly along outer shoulders (Svetlana)
    if (furCollar) {
        fillEllipse(buf, cx - 13, 35 + oy, 3.8, 2.5, C.WHITE);
        fillEllipse(buf, cx + 13, 35 + oy, 3.8, 2.5, C.WHITE);
        px(buf, cx - 12, 36 + oy, C.GREY);
        px(buf, cx + 12, 36 + oy, C.GREY);
    }

    // Waist apron & satin ribbon + tiny delicate lace hem
    fillRect(buf, cx - 9, 57 + oy, 19, 7, bodiceDark);
    fillRect(buf, cx - 7, 58 + oy, 15, 6, apronCol);
    for (let x = cx - 7; x <= cx + 7; x += 2) {
        px(buf, x, 62 + oy, C.WHITE);
    }
    fillRect(buf, cx - 8, 56 + oy, 17, 2, C.GOLD);
    fillRect(buf, cx - 1, 56 + oy, 3, 3, C.GOLD);
    px(buf, cx - 2, 59 + oy, C.GOLD_DARK);
    px(buf, cx + 2, 59 + oy, C.GOLD_DARK);
}

function drawBrightEyes(buf, cx, ey, irisCol, browCol, mood = 'idle', glasses = false) {
    if (mood === 'disappointed') {
        drawLine(buf, cx - 6, ey - 3, cx - 2, ey - 2, browCol);
        drawLine(buf, cx + 2, ey - 2, cx + 6, ey - 3, browCol);
    } else if (mood === 'cheer') {
        fillRect(buf, cx - 6, ey - 3, 4, 1, browCol);
        fillRect(buf, cx + 2, ey - 3, 4, 1, browCol);
    } else {
        fillRect(buf, cx - 6, ey - 2, 4, 1, browCol);
        fillRect(buf, cx + 2, ey - 2, 4, 1, browCol);
    }

    fillRect(buf, cx - 5, ey, 4, 2, C.WHITE);
    fillRect(buf, cx + 1, ey, 4, 2, C.WHITE);
    fillRect(buf, cx - 6, ey - 1, 5, 1, C.INK);
    fillRect(buf, cx + 1, ey - 1, 5, 1, C.INK);

    fillRect(buf, cx - 4, ey, 2, 2, irisCol);
    fillRect(buf, cx + 2, ey, 2, 2, irisCol);
    px(buf, cx - 3, ey, C.INK);
    px(buf, cx + 3, ey, C.INK);
    px(buf, cx - 4, ey, C.WHITE);
    px(buf, cx + 2, ey, C.WHITE);

    if (glasses) {
        px(buf, cx - 6, ey, C.INK);
        px(buf, cx - 6, ey + 1, C.INK);
        px(buf, cx, ey, C.INK);
        px(buf, cx + 6, ey, C.INK);
        px(buf, cx + 6, ey + 1, C.INK);
        fillRect(buf, cx - 5, ey + 2, 4, 1, C.GREY);
        fillRect(buf, cx + 1, ey + 2, 4, 1, C.GREY);
    }
}

// --- JUDGE 0: CLARA (Sporty copper-redhead, Edelweiss headband, Emerald Dirndl) ---
function drawClara(buf, mood) {
    const cx = 24;
    const oy = mood === 'cheer' ? -1 : 0;

    fillEllipse(buf, cx, 16 + oy, 8.8, 6.2, C.RED_DARK);

    drawDirndlTorso(buf, cx, oy, C.GREEN, C.GREEN_DARK, C.RED, C.RED, false, 0);
    // Gold choker necklace high on neck
    fillRect(buf, cx - 3, 32 + oy, 7, 1, C.GOLD_DARK);
    px(buf, cx, 33 + oy, C.GOLD);

    if (mood === 'cheer') {
        drawSkinArm(buf, cx - 13, 41 + oy, cx - 17, 46 + oy, cx - 16, 33 + oy);
        drawSkinArm(buf, cx + 13, 41 + oy, cx + 17, 46 + oy, cx + 16, 35 + oy);
        fillRect(buf, cx - 20, 24 + oy, 7, 9, C.BROWN);
        fillRect(buf, cx - 19, 25 + oy, 5, 7, C.WHITE);
        fillRect(buf, cx - 18, 23 + oy, 3, 2, C.GREY);
        fillEllipse(buf, cx - 16, 33 + oy, 2.2, 1.9, C.SKIN);
    } else if (mood === 'disappointed') {
        drawSkinArm(buf, cx - 13, 41, cx - 16, 46, cx - 9, 28);
        drawSkinArm(buf, cx + 13, 41, cx + 16, 46, cx + 9, 28);
    } else {
        drawSkinArm(buf, cx - 13, 42, cx - 17, 50, cx - 11, 56);
        drawSkinArm(buf, cx + 13, 42, cx + 17, 51, cx + 12, 57);
        fillRect(buf, cx - 16, 48, 8, 10, C.BROWN);
        fillRect(buf, cx - 15, 49, 6, 8, C.WHITE);
        fillRect(buf, cx - 14, 51, 4, 1, C.GREY);
        fillRect(buf, cx - 14, 53, 4, 1, C.GREY);
        fillEllipse(buf, cx - 11, 56, 2.1, 1.8, C.SKIN);
        drawLine(buf, cx + 11, 57, cx + 15, 49, C.GOLD);
        px(buf, cx + 15, 48, C.SKIN_DARK);
        fillEllipse(buf, cx + 12, 57, 2.1, 1.8, C.SKIN);
    }

    // Copper-red bun & crimson hair tie
    fillEllipse(buf, cx, 9 + oy, 4.6, 3.6, C.GINGER);
    fillEllipse(buf, cx - 1, 8 + oy, 2.5, 1.6, C.GOLD);
    fillRect(buf, cx - 3, 12 + oy, 7, 1, C.RED);

    // Clean smooth oval face (no stray dark cheek dot!)
    fillEllipse(buf, cx, 19 + oy, 7.6, 8.0, C.SKIN);
    fillEllipse(buf, cx - 5, 14 + oy, 4.5, 2.5, C.GINGER);
    fillEllipse(buf, cx + 5, 14 + oy, 4.5, 2.5, C.GINGER);
    fillEllipse(buf, cx - 8, 18 + oy, 1.8, 3.2, C.GINGER);
    fillEllipse(buf, cx + 8, 18 + oy, 1.8, 3.2, C.GINGER);

    // Sporty white headband + tiny Edelweiss accent pin
    fillRect(buf, cx - 7, 14 + oy, 15, 1, C.WHITE);
    px(buf, cx - 1, 14 + oy, C.RED);
    px(buf, cx, 14 + oy, C.RED);
    px(buf, cx + 1, 14 + oy, C.RED);
    px(buf, cx + 6, 13 + oy, C.WHITE);
    px(buf, cx + 5, 14 + oy, C.WHITE);
    px(buf, cx + 6, 14 + oy, C.GOLD);
    px(buf, cx + 7, 14 + oy, C.WHITE);

    drawBrightEyes(buf, cx, 19 + oy, C.GREEN, C.RED_DARK, mood, true);

    px(buf, cx, 22 + oy, C.SKIN_DARK);
    px(buf, cx - 5, 23 + oy, C.RED);
    px(buf, cx + 4, 23 + oy, C.RED);
    if (mood === 'cheer') {
        fillRect(buf, cx - 2, 24 + oy, 4, 2, C.RED);
        fillRect(buf, cx - 1, 24 + oy, 2, 1, C.WHITE);
    } else if (mood === 'disappointed') {
        fillRect(buf, cx - 2, 25 + oy, 4, 1, C.RED_DARK);
    } else {
        fillRect(buf, cx - 2, 24 + oy, 4, 1, C.RED);
    }
}

// --- JUDGE 1: DIETER (Rustic Bavarian Urgestein with TRUE shaggy Rauschebart — NO FFP mask!) ---
function drawDieter(buf, mood) {
    const cx = 24;
    const oy = mood === 'cheer' ? -1 : 0;

    // 1. Broad shoulders & checkered shirt torso
    for (let y = 36; y <= 63; y++) {
        const hw = y < 42 ? Math.round(11 + (y - 36) * 0.85) : 15;
        for (let x = cx - hw; x <= cx + hw; x++) {
            const check = (Math.floor((x - cx + 20) / 2) + Math.floor(y / 2)) % 2 === 0;
            px(buf, x, y + oy, check ? C.WHITE : C.BLUE);
        }
    }

    // 2. Forest-green Trachtenjanker vest panels with gold buttons
    fillRect(buf, cx - 12, 35 + oy, 8, 29, C.GREEN_DARK);
    fillRect(buf, cx + 5, 35 + oy, 8, 29, C.GREEN_DARK);
    fillRect(buf, cx - 11, 36 + oy, 6, 28, C.GREEN);
    fillRect(buf, cx + 6, 36 + oy, 6, 28, C.GREEN);
    for (let y = 41; y <= 59; y += 6) {
        px(buf, cx - 6, y + oy, C.GOLD);
        px(buf, cx + 6, y + oy, C.GOLD);
    }

    // 3. Leather Hosenträger suspenders + golden H-bar emblem
    fillRect(buf, cx - 6, 35 + oy, 3, 29, C.BROWN);
    fillRect(buf, cx + 4, 35 + oy, 3, 29, C.BROWN);
    fillRect(buf, cx - 6, 47 + oy, 13, 3, C.BROWN);
    fillRect(buf, cx - 1, 47 + oy, 3, 3, C.GOLD);

    // 4. Broad weathered face & ears
    fillEllipse(buf, cx, 23 + oy, 8.2, 8.4, C.SKIN);
    fillEllipse(buf, cx - 8, 22 + oy, 1.8, 2.4, C.SKIN_DARK);
    fillEllipse(buf, cx + 8, 22 + oy, 1.8, 2.4, C.SKIN_DARK);

    // 5. TRUE SHAGGY BAVARIAN "RAUSCHEBART" (sideburns + tufted cascading strands — zero mask look!)
    // Sideburns linking hat hair smoothly down into beard
    fillRect(buf, cx - 8, 17 + oy, 2, 10, C.GREY);
    fillRect(buf, cx + 7, 17 + oy, 2, 10, C.GREY);
    px(buf, cx - 7, 18 + oy, C.WHITE);
    px(buf, cx + 7, 18 + oy, C.WHITE);

    // Irregular hanging vertical beard tufts (length varies across width!)
    // Index -8 .. +8 relative to cx
    const tuftDepth = [
        4, 6, 8, 9, 10, 12, 11, 13, 14, 13, 11, 12, 10, 9, 8, 6, 4
    ];
    for (let i = 0; i < tuftDepth.length; i++) {
        const dx = i - 8;
        const x = cx + dx;
        const startY = Math.abs(dx) >= 6 ? 24 : 26;
        const endY = 26 + tuftDepth[i];

        for (let y = startY; y <= endY; y++) {
            // Salt-and-pepper vertical beard strand texture!
            let col = C.GREY;
            if ((Math.abs(dx) % 3 === 1 && y < endY - 1) || (dx === 0 && y > 30 && y < endY - 1)) {
                col = C.WHITE;
            }
            if (y === endY && Math.abs(dx) % 2 === 0) {
                col = C.NAVY; // subtle deep whisker tip shadow
            }
            // Soft shadow right under cheeks / outer jaw
            if (y === startY && Math.abs(dx) <= 4) {
                col = C.NAVY;
            }
            px(buf, x, y + oy, col);
        }
    }

    // Mouth tucked cleanly right beneath the mustache!
    if (mood === 'cheer') {
        fillRect(buf, cx - 2, 27 + oy, 5, 3, C.RED_DARK);
        fillRect(buf, cx - 1, 27 + oy, 3, 1, C.WHITE);
    } else if (mood === 'disappointed') {
        fillRect(buf, cx - 2, 28 + oy, 5, 1, C.INK);
    } else {
        fillRect(buf, cx - 2, 28 + oy, 4, 1, C.RED_DARK);
    }

    // Glorious curled Handlebar Mustache (sweeping outward & curling up at tips!)
    fillRect(buf, cx - 5, 25 + oy, 5, 2, C.WHITE);
    fillRect(buf, cx + 1, 25 + oy, 5, 2, C.WHITE);
    fillRect(buf, cx - 4, 26 + oy, 4, 1, C.GREY);
    fillRect(buf, cx + 1, 26 + oy, 4, 1, C.GREY);
    // Outward curling tips
    px(buf, cx - 6, 25 + oy, C.WHITE);
    px(buf, cx - 7, 24 + oy, C.WHITE);
    px(buf, cx - 7, 23 + oy, C.GREY);
    px(buf, cx + 6, 25 + oy, C.WHITE);
    px(buf, cx + 7, 24 + oy, C.WHITE);
    px(buf, cx + 7, 23 + oy, C.GREY);
    px(buf, cx, 25 + oy, C.GREY); // center parting

    // Jolly rosy beer-nose & cheeks
    fillEllipse(buf, cx, 22.5 + oy, 2.2, 1.8, C.RED);
    px(buf, cx - 1, 21.5 + oy, C.SKIN); // nose shine
    px(buf, cx - 5, 22 + oy, C.RED);
    px(buf, cx + 5, 22 + oy, C.RED);

    // Expressive eyes & bushy grey eyebrows
    if (mood === 'cheer') {
        drawLine(buf, cx - 5, 20 + oy, cx - 3, 19 + oy, C.INK);
        drawLine(buf, cx + 3, 19 + oy, cx + 5, 20 + oy, C.INK);
        fillRect(buf, cx - 6, 17 + oy, 4, 2, C.GREY);
        fillRect(buf, cx + 2, 17 + oy, 4, 2, C.GREY);
        px(buf, cx - 5, 17 + oy, C.WHITE);
        px(buf, cx + 3, 17 + oy, C.WHITE);
    } else if (mood === 'disappointed') {
        fillRect(buf, cx - 5, 20 + oy, 2, 2, C.INK);
        fillRect(buf, cx + 3, 20 + oy, 2, 2, C.INK);
        drawLine(buf, cx - 6, 18 + oy, cx - 2, 19 + oy, C.GREY);
        drawLine(buf, cx + 6, 18 + oy, cx + 2, 19 + oy, C.GREY);
    } else {
        fillRect(buf, cx - 5, 19 + oy, 2, 2, C.INK);
        fillRect(buf, cx + 3, 19 + oy, 2, 2, C.INK);
        px(buf, cx - 5, 19 + oy, C.WHITE);
        px(buf, cx + 3, 19 + oy, C.WHITE);
        fillRect(buf, cx - 6, 17 + oy, 4, 2, C.GREY);
        fillRect(buf, cx + 2, 17 + oy, 4, 2, C.GREY);
        px(buf, cx - 5, 17 + oy, C.WHITE);
        px(buf, cx + 3, 17 + oy, C.WHITE);
    }

    // 6. Green Bavarian Seppelhut + compact white Gamsbart feather
    fillEllipse(buf, cx, 15 + oy, 11.0, 2.5, C.GREEN_DARK);
    fillRect(buf, cx - 7, 10 + oy, 14, 5, C.GREEN);
    fillEllipse(buf, cx, 10 + oy, 6.6, 2.2, C.GREEN);
    fillRect(buf, cx - 7, 13 + oy, 14, 2, C.GREEN_DARK);
    drawLine(buf, cx - 6, 12 + oy, cx - 9, 5 + oy, C.WHITE);
    drawLine(buf, cx - 5, 11 + oy, cx - 8, 6 + oy, C.WHITE);
    px(buf, cx - 10, 5 + oy, C.GREY);

    // 7. BOTH arms in checkered shirt sleeves + stoneware Maßkrug!
    const drawStein = (mx, my, full = true) => {
        fillRect(buf, mx, my, 9, 12, C.GREY);
        fillRect(buf, mx + 1, my + 1, 2, 10, C.WHITE);
        fillRect(buf, mx + 7, my + 1, 2, 10, C.NAVY);
        fillRect(buf, mx + 9, my + 2, 2, 1, C.GREY);
        fillRect(buf, mx + 10, my + 2, 1, 7, C.GREY);
        fillRect(buf, mx + 9, my + 8, 2, 1, C.GREY);
        fillRect(buf, mx, my + 4, 9, 2, C.BLUE);
        if (full) {
            fillEllipse(buf, mx + 4.5, my - 1, 4.8, 2.6, C.WHITE);
            px(buf, mx + 2, my - 2, C.WHITE);
            px(buf, mx + 6, my + 1, C.GOLD);
        } else {
            fillRect(buf, mx - 1, my - 1, 11, 2, C.GREY);
        }
    };

    if (mood === 'cheer') {
        drawCheckeredCapsule(buf, cx - 14, 41 + oy, cx - 18, 47 + oy, 3.0);
        drawCapsule(buf, cx - 18, 47 + oy, cx - 17, 37 + oy, 2.2, C.SKIN);
        fillEllipse(buf, cx - 17, 36 + oy, 2.5, 2.3, C.SKIN);

        drawCheckeredCapsule(buf, cx + 14, 41 + oy, cx + 18, 47 + oy, 3.0);
        drawStein(cx + 11, 28 + oy, true);
        drawCapsule(buf, cx + 18, 47 + oy, cx + 17, 37 + oy, 2.1, C.SKIN);
        fillEllipse(buf, cx + 17, 36 + oy, 2.2, 2.0, C.SKIN);
    } else if (mood === 'disappointed') {
        drawCheckeredCapsule(buf, cx - 14, 42, cx - 18, 52, 3.0);
        fillEllipse(buf, cx - 14, 58, 2.8, 2.2, C.SKIN);
        drawCheckeredCapsule(buf, cx + 14, 42, cx + 17, 52, 3.0);
        drawStein(cx + 10, 50, false);
        fillEllipse(buf, cx + 16, 55, 2.3, 2.2, C.SKIN);
    } else {
        drawCheckeredCapsule(buf, cx - 14, 42, cx - 18, 52, 3.0);
        fillEllipse(buf, cx - 14, 58, 2.8, 2.2, C.SKIN);
        drawCheckeredCapsule(buf, cx + 14, 42, cx + 18, 51, 3.0);
        drawStein(cx + 10, 44, true);
        fillEllipse(buf, cx + 17, 51, 2.3, 2.2, C.SKIN);
    }
}

// --- JUDGE 2: SVETLANA (Glamorous blonde, icy blue eyes, fuller Crimson Velvet Dirndl) ---
function drawSvetlana(buf, mood) {
    const cx = 24;
    const oy = mood === 'cheer' ? -1 : 0;

    // Soft flowing blonde back hair waves (kept clear of jaw!)
    fillEllipse(buf, cx, 16 + oy, 8.8, 6.2, C.GOLD_DARK);
    fillEllipse(buf, cx - 9, 25 + oy, 2.4, 5.8, C.GOLD_DARK);
    fillEllipse(buf, cx + 9, 25 + oy, 2.4, 5.8, C.GOLD_DARK);
    fillEllipse(buf, cx - 10, 29 + oy, 1.8, 2.2, C.GOLD);
    fillEllipse(buf, cx + 10, 29 + oy, 1.8, 2.2, C.GOLD);

    // Fuller classic hourglass crimson velvet Dirndl (bustScale = 1)
    drawDirndlTorso(buf, cx, oy, C.RED, C.RED_DARK, C.GOLD, C.NAVY, true, 1);

    // Delicate pearl necklace cleanly high around her neck
    for (let x = cx - 4; x <= cx + 4; x += 2) {
        px(buf, x, 33 + oy, C.WHITE);
    }

    if (mood === 'cheer') {
        drawSkinArm(buf, cx - 14, 41 + oy, cx - 18, 49 + oy, cx - 2, 55 + oy);
        drawSkinArm(buf, cx + 14, 41 + oy, cx + 18, 49 + oy, cx + 2, 55 + oy);
        px(buf, cx, 51 + oy, C.WHITE);
        px(buf, cx, 53 + oy, C.GOLD);
    } else if (mood === 'disappointed') {
        drawSkinArm(buf, cx - 14, 42, cx - 18, 51, cx + 4, 53);
        drawSkinArm(buf, cx + 14, 42, cx + 18, 51, cx - 4, 54);
        fillRect(buf, cx + 6, 48, 8, 9, C.NAVY);
        fillRect(buf, cx + 7, 49, 6, 7, C.WHITE);
        fillRect(buf, cx + 8, 51, 4, 1, C.GREY);
    } else {
        drawSkinArm(buf, cx - 14, 42, cx - 18, 51, cx - 11, 58);
        px(buf, cx - 10, 58, C.RED);
        drawSkinArm(buf, cx + 14, 42, cx + 18, 50, cx + 13, 55);
        fillRect(buf, cx + 9, 48, 8, 9, C.NAVY);
        fillRect(buf, cx + 10, 49, 6, 7, C.WHITE);
        drawLine(buf, cx + 11, 51, cx + 14, 51, C.GREY);
        drawLine(buf, cx + 11, 53, cx + 14, 53, C.GREY);
        fillEllipse(buf, cx + 14, 55, 2.1, 1.8, C.SKIN);
    }

    // Smooth aristocratic face (no stray dark cheek dot!)
    fillEllipse(buf, cx, 19 + oy, 7.2, 8.0, C.SKIN);
    fillEllipse(buf, cx, 12 + oy, 8.2, 4.0, C.GOLD);
    fillEllipse(buf, cx - 2, 11 + oy, 4.6, 1.8, C.WHITE);
    fillEllipse(buf, cx - 8, 19 + oy, 2.0, 5.2, C.GOLD);
    fillEllipse(buf, cx + 8, 19 + oy, 2.0, 5.2, C.GOLD);
    fillEllipse(buf, cx - 4, 14 + oy, 4.0, 2.1, C.GOLD);
    fillEllipse(buf, cx + 4, 14 + oy, 4.0, 2.1, C.GOLD);

    // Bright icy-blue eyes + subtle arched brow
    drawBrightEyes(buf, cx, 19 + oy, C.BLUE, C.GOLD_DARK, mood, false);
    if (mood === 'disappointed') {
        drawLine(buf, cx + 1, 15 + oy, cx + 6, 14 + oy, C.GOLD_DARK);
    }

    px(buf, cx, 22 + oy, C.SKIN_DARK);
    if (mood === 'cheer') {
        px(buf, cx - 5, 22 + oy, C.RED);
        px(buf, cx + 4, 22 + oy, C.RED);
        fillRect(buf, cx - 2, 24 + oy, 5, 2, C.RED);
        fillRect(buf, cx - 1, 24 + oy, 3, 1, C.WHITE);
    } else if (mood === 'disappointed') {
        fillRect(buf, cx - 2, 25 + oy, 4, 1, C.RED_DARK);
    } else {
        fillRect(buf, cx - 2, 24 + oy, 4, 1, C.RED);
    }
}

// --- Zero-Dependency 16-Color Indexed PNG (I8 + tRNS) Encoder ---
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
}

function encodeIndexedPng(width, height, pixels, palette) {
    const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // I8
    ihdr[9] = 3; // indexed

    const plte = Buffer.alloc(palette.length * 3);
    palette.forEach(([r, g, b], i) => {
        plte[i * 3] = r;
        plte[i * 3 + 1] = g;
        plte[i * 3 + 2] = b;
    });

    const trns = Buffer.from([0]);
    const raw = Buffer.alloc((width + 1) * height);
    for (let y = 0; y < height; y++) {
        raw[y * (width + 1)] = 0;
        for (let x = 0; x < width; x++) raw[y * (width + 1) + 1 + x] = pixels[y * width + x];
    }

    return Buffer.concat([
        sig,
        pngChunk('IHDR', ihdr),
        pngChunk('PLTE', plte),
        pngChunk('tRNS', trns),
        pngChunk('IDAT', zlib.deflateSync(raw)),
        pngChunk('IEND', Buffer.alloc(0))
    ]);
}

const judges = [
    { id: 'clara', fn: drawClara },
    { id: 'dieter', fn: drawDieter },
    { id: 'svetlana', fn: drawSvetlana }
];
const moods = ['idle', 'cheer', 'disappointed'];

const sheet = new Uint8Array(SHEET_W * SHEET_H);
const jsonFrames = {};

moods.forEach((mood, row) => {
    judges.forEach((judge, col) => {
        const cell = createCell();
        judge.fn(cell, mood);
        const outlined = autoOutline(cell);

        const ox = col * W;
        const oy = row * H;
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                sheet[(oy + y) * SHEET_W + (ox + x)] = outlined[y * W + x];
            }
        }

        jsonFrames[`${judge.id}_${mood}.png`] = {
            frame: { x: ox, y: oy, w: W, h: H },
            rotated: false,
            trimmed: false,
            spriteSourceSize: { x: 0, y: 0, w: W, h: H },
            sourceSize: { w: W, h: H },
            duration: 200
        };
    });
});

const json = {
    frames: jsonFrames,
    meta: {
        app: 'https://www.aseprite.org/',
        version: '1.3',
        image: 'judges_sheet.png',
        format: 'I8',
        size: { w: SHEET_W, h: SHEET_H },
        scale: '1',
        frameSize: { w: W, h: H },
        cols: COLS,
        rows: ROWS
    }
};

const outDir = path.resolve('assets/gfx/judges');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'judges_sheet.png'), encodeIndexedPng(SHEET_W, SHEET_H, sheet, PALETTE));
fs.writeFileSync(path.join(outDir, 'judges_sheet.json'), JSON.stringify(json, null, 2) + '\n', 'utf8');

console.log(`Generated refined judges_sheet.png (${SHEET_W}x${SHEET_H}, I8, 16 colors) & JSON`);
