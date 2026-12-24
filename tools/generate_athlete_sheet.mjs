/**
 * Generates an authentic Atari ST 8-bit indexed (I8) PNG spritesheet
 * and matching Aseprite Hash JSON for the 12-frame Bavarian Athlete.
 *
 * Usage: node tools/generate_athlete_sheet.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CELL = 48;
const COLS = 4;
const ROWS = 3;
const SHEET_W = CELL * COLS; // 192
const SHEET_H = CELL * ROWS; // 144

// Atari ST 9-bit RGB -> 8-bit Palette (Index 0 = transparent via tRNS)
const C = {
    TRANSPARENT: 0,
    OUTLINE: 1,   // [0,0,0] #000000 (outlines & boots)
    WHITE: 2,     // [7,7,7] #FFFFFF (shirt white, foam)
    BLUE: 3,      // [3,5,7] #6DB6FF (shirt check)
    SKIN: 4,      // [7,5,3] #FFB66D (skin light)
    SKIN_DARK: 5, // [6,4,2] #DB9249 (skin shadow)
    WOOD: 6,      // [4,2,0] #924900 (lederhosen & mallet)
    WOOD_DARK: 7, // [2,1,0] #492400 (lederhosen shadow, hair, suspenders)
    HAT: 8,       // [0,4,1] #009224 (green alpine hat)
    HAT_DARK: 9,  // [0,2,0] #004900 (hat brim & band)
    SOCK: 10,     // [5,5,5] #B6B6B6 (socks, feather, mug glass)
    BEER: 11,     // [7,6,1] #FFDB24 (beer gold, brass buckle)
    AMBER: 12     // [7,3,0] #FF6D00 (mallet highlight, beer shade)
};

const PALETTE = [
    [0, 0, 0],       // 0: transparent
    [0, 0, 0],       // 1: outline / boots
    [255, 255, 255], // 2: white
    [109, 182, 255], // 3: light blue check
    [255, 182, 109], // 4: skin light
    [219, 146, 73],  // 5: skin shadow
    [146, 73, 0],    // 6: brown / wood
    [73, 36, 0],     // 7: dark brown
    [0, 146, 36],    // 8: green
    [0, 73, 0],      // 9: dark green
    [182, 182, 182], // 10: grey
    [255, 219, 36],  // 11: beer gold
    [255, 109, 0]    // 12: amber
];

// --- Minimal Indexed Buffer Drawing Helpers ---
function createCell() {
    return new Uint8Array(CELL * CELL);
}

function px(buf, x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= CELL || iy < 0 || iy >= CELL) return;
    buf[iy * CELL + ix] = color;
}

function fillRect(buf, x, y, w, h, color) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
            px(buf, x0 + dx, y0 + dy, color);
        }
    }
}

function drawThickLine(buf, x0, y0, x1, y1, thickness, color) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const r = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                if (thickness === 2 && (dx > 0 || dy > 0)) continue;
                px(buf, cx + dx, cy + dy, color);
            }
        }
    }
}

function autoOutline(buf) {
    const out = new Uint8Array(buf);
    for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
            if (buf[y * CELL + x] !== C.TRANSPARENT) continue;
            const hasNeighbor =
                (x > 0 && buf[y * CELL + (x - 1)] !== C.TRANSPARENT) ||
                (x < CELL - 1 && buf[y * CELL + (x + 1)] !== C.TRANSPARENT) ||
                (y > 0 && buf[(y - 1) * CELL + x] !== C.TRANSPARENT) ||
                (y < CELL - 1 && buf[(y + 1) * CELL + x] !== C.TRANSPARENT);
            if (hasNeighbor) {
                out[y * CELL + x] = C.OUTLINE;
            }
        }
    }
    return out;
}

// --- Bavarian Character Parts ---
function drawLeg(buf, hipX, hipY, kneeX, kneeY, footX, footY) {
    // Lederhosen thigh
    drawThickLine(buf, hipX, hipY, kneeX, kneeY, 3, C.WOOD);
    px(buf, hipX - 1, hipY + 1, C.WOOD_DARK);
    px(buf, kneeX - 1, kneeY - 1, C.WOOD_DARK);

    // Knee (bare skin) + Bavarian Loferl sock
    const ankleX = footX;
    const ankleY = footY - 2;
    drawThickLine(buf, kneeX, kneeY, ankleX, ankleY, 3, C.SOCK);
    fillRect(buf, kneeX - 1, kneeY - 1, 2, 2, C.SKIN);

    // Boot (sole sits flush on footY, max Y = 47)
    fillRect(buf, footX - 2, footY - 2, 5, 3, C.OUTLINE);
    px(buf, footX + 3, footY - 1, C.OUTLINE);
    px(buf, footX + 3, footY, C.OUTLINE);
}

function drawArm(buf, sx, sy, ex, ey, hx, hy) {
    // Short checkered shirt sleeve
    drawThickLine(buf, sx, sy, ex, ey, 3, C.WHITE);
    px(buf, sx, sy, C.BLUE);
    px(buf, ex, ey, C.BLUE);

    // Forearm + hand
    drawThickLine(buf, ex, ey, hx, hy, 2, C.SKIN);
    fillRect(buf, hx - 1, hy - 1, 3, 3, C.SKIN);
    px(buf, hx - 1, hy + 1, C.SKIN_DARK);
}

function drawMallet(buf, hx, hy, angleRad, handleLen = 13) {
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);

    // Wooden handle extending slightly behind the hand
    const xStart = hx - cos * 3;
    const yStart = hy - sin * 3;
    const xEnd = hx + cos * handleLen;
    const yEnd = hy + sin * handleLen;
    drawThickLine(buf, xStart, yStart, xEnd, yEnd, 2, C.WOOD_DARK);
    drawThickLine(buf, hx, hy, xEnd, yEnd, 1, C.WOOD);

    // Chunky wooden mallet head rotated perpendicular to handle
    const halfLen = 3.5; // along handle
    const halfThick = 4.6; // perpendicular width
    const r = 6;
    for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
            const u = dx * cos + dy * sin;
            const v = -dx * sin + dy * cos;
            if (Math.abs(u) <= halfLen && Math.abs(v) <= halfThick) {
                // Trim exact sharp corners for rounded barrel head
                if (Math.abs(u) > halfLen - 0.8 && Math.abs(v) > halfThick - 0.8) continue;
                let col = C.WOOD;
                if (Math.abs(v) > halfThick - 1.1 || Math.abs(u) > halfLen - 1.0) col = C.WOOD_DARK;
                else if (v < -1.0) col = C.AMBER;
                px(buf, xEnd + dx, yEnd + dy, col);
            }
        }
    }
}

function drawBeerMug(buf, cx, cy, foamBounce = 0) {
    // Glass handle on left side
    px(buf, cx - 4, cy + 2, C.SOCK);
    px(buf, cx - 5, cy + 3, C.SOCK);
    px(buf, cx - 5, cy + 4, C.SOCK);
    px(buf, cx - 4, cy + 5, C.SOCK);

    // Golden beer body + amber highlight
    fillRect(buf, cx - 3, cy, 6, 8, C.BEER);
    fillRect(buf, cx + 1, cy + 1, 1, 5, C.AMBER);
    fillRect(buf, cx - 2, cy + 1, 1, 5, C.WHITE);
    fillRect(buf, cx - 3, cy + 7, 6, 1, C.SOCK);

    // Foam crown
    fillRect(buf, cx - 3, cy - 2 - foamBounce, 6, 3, C.WHITE);
    px(buf, cx - 2, cy - 3 - foamBounce, C.WHITE);
    px(buf, cx + 1, cy - 3 - foamBounce, C.WHITE);
    px(buf, cx + 3, cy - 1, C.WHITE);

    if (foamBounce > 0) {
        px(buf, cx + 5, cy - 3, C.WHITE);
        px(buf, cx + 4, cy + 1, C.WHITE);
    }
}

function drawBodyAndHead(buf, cx, oy, leanX = 0, hatTilt = 0) {
    const tx = cx - 4;
    const ty = 23 + oy;

    // Checkered shirt torso (blue/white)
    for (let dy = 0; dy < 9; dy++) {
        for (let dx = 0; dx < 9; dx++) {
            const isBlue = ((dx + dy) % 2 === 0);
            px(buf, tx + dx, ty + dy, isBlue ? C.BLUE : C.WHITE);
        }
    }

    // Lederhosen suspenders & chest bar
    fillRect(buf, tx + 2, ty, 1, 9, C.WOOD_DARK);
    fillRect(buf, tx + 6, ty, 1, 9, C.WOOD_DARK);
    fillRect(buf, tx + 2, ty + 3, 5, 1, C.WOOD_DARK);
    px(buf, tx + 4, ty + 3, C.BEER);

    // Lederhosen shorts
    fillRect(buf, tx, ty + 8, 9, 6, C.WOOD);
    fillRect(buf, tx, ty + 9, 2, 5, C.WOOD_DARK);
    fillRect(buf, tx, ty + 8, 9, 1, C.WOOD_DARK);
    px(buf, tx + 4, ty + 8, C.BEER);

    // Neck
    const hx = cx + leanX;
    const hy = 18 + oy;
    fillRect(buf, hx - 1, hy + 3, 3, 2, C.SKIN_DARK);

    // Head
    fillRect(buf, hx - 3, hy - 3, 7, 7, C.SKIN);
    fillRect(buf, hx - 3, hy - 1, 2, 4, C.SKIN_DARK);
    // Hair
    fillRect(buf, hx - 4, hy - 4, 3, 3, C.WOOD_DARK);
    px(buf, hx - 4, hy - 1, C.WOOD_DARK);
    // Nose, eye, grin
    px(buf, hx + 4, hy, C.SKIN);
    px(buf, hx + 3, hy + 1, C.SKIN_DARK);
    px(buf, hx + 2, hy - 1, C.OUTLINE);
    px(buf, hx + 2, hy + 2, C.WOOD_DARK);
    px(buf, hx + 3, hy + 2, C.WOOD_DARK);

    // Green Alpine Hat (Seppelhut) + Gamsbart feather
    const hty = hy - 5 + hatTilt;
    fillRect(buf, hx - 6, hty, 13, 2, C.HAT_DARK);
    fillRect(buf, hx - 4, hty - 4, 8, 4, C.HAT);
    fillRect(buf, hx - 3, hty - 5, 5, 1, C.HAT);
    fillRect(buf, hx - 4, hty - 1, 8, 1, C.HAT_DARK);
    // Feather
    drawThickLine(buf, hx - 3, hty - 2, hx - 6, hty - 7, 1, C.SOCK);
    px(buf, hx - 5, hty - 6, C.WHITE);
    px(buf, hx - 7, hty - 6, C.SOCK);
}

// --- 12 Distinct Poses (Feet aligned to Y = 47) ---
function buildFrames() {
    const frames = [];

    const add = (name, duration, drawFn) => {
        const cell = createCell();
        drawFn(cell);
        frames.push({ name, duration, pixels: autoOutline(cell) });
    };

    // Row 0: 4-frame Run Cycle
    add('bavarian_run_0.png', 100, (b) => {
        drawLeg(b, 22, 36, 17, 41, 13, 45); // back
        drawLeg(b, 25, 36, 29, 41, 32, 47); // front planted
        drawBodyAndHead(b, 24, 1, 1);
        drawArm(b, 21, 25, 19, 29, 21, 30);
        drawMallet(b, 26, 29, -0.05, 13);
        drawArm(b, 27, 25, 29, 28, 26, 29);
    });

    add('bavarian_run_1.png', 100, (b) => {
        drawLeg(b, 22, 34, 18, 39, 15, 43); // airborne back
        drawLeg(b, 25, 34, 28, 39, 25, 46); // airborne front
        drawBodyAndHead(b, 24, -1, 1);
        drawArm(b, 21, 23, 19, 27, 21, 28);
        drawMallet(b, 26, 27, -0.10, 13);
        drawArm(b, 27, 23, 29, 26, 26, 27);
    });

    add('bavarian_run_2.png', 100, (b) => {
        drawLeg(b, 24, 36, 19, 41, 15, 46); // opposite back
        drawLeg(b, 22, 36, 28, 41, 31, 47); // opposite front
        drawBodyAndHead(b, 24, 1, 1);
        drawArm(b, 21, 25, 20, 29, 22, 30);
        drawMallet(b, 26, 29, -0.02, 13);
        drawArm(b, 27, 25, 29, 28, 26, 29);
    });

    add('bavarian_run_3.png', 100, (b) => {
        drawLeg(b, 23, 35, 21, 40, 20, 46); // passing
        drawLeg(b, 24, 35, 27, 40, 27, 47);
        drawBodyAndHead(b, 24, 0, 1);
        drawArm(b, 21, 24, 19, 28, 22, 29);
        drawMallet(b, 26, 28, 0.05, 13);
        drawArm(b, 27, 24, 29, 27, 26, 28);
    });

    // Row 1: Climb (no stairs baked in!), Idle, Windup
    add('bavarian_climb_0.png', 140, (b) => {
        drawLeg(b, 21, 35, 19, 41, 19, 47); // planted
        drawLeg(b, 25, 34, 31, 35, 30, 41); // lifting knee
        drawBodyAndHead(b, 23, 0, 1);
        drawArm(b, 20, 24, 19, 28, 22, 28);
        drawMallet(b, 27, 26, -0.55, 14);
        drawArm(b, 26, 24, 28, 26, 27, 26);
    });

    add('bavarian_climb_1.png', 140, (b) => {
        drawLeg(b, 21, 34, 18, 40, 17, 45); // trailing
        drawLeg(b, 25, 34, 29, 39, 27, 47); // driving
        drawBodyAndHead(b, 24, -1, 1);
        drawArm(b, 21, 23, 20, 27, 23, 27);
        drawMallet(b, 27, 25, -0.45, 14);
        drawArm(b, 27, 23, 29, 25, 27, 25);
    });

    add('bavarian_idle_0.png', 250, (b) => {
        drawLeg(b, 21, 36, 21, 41, 20, 47);
        drawLeg(b, 25, 36, 26, 41, 27, 47);
        drawBodyAndHead(b, 24, 0, 0);
        drawArm(b, 20, 24, 17, 29, 19, 32); // hand on hip
        drawMallet(b, 29, 25, -1.35, 14);   // resting upright on shoulder
        drawArm(b, 27, 24, 30, 26, 29, 25);
    });

    add('bavarian_windup_0.png', 160, (b) => {
        drawLeg(b, 21, 36, 16, 41, 15, 47);
        drawLeg(b, 25, 36, 30, 41, 32, 47);
        drawBodyAndHead(b, 24, 1, -2);
        drawMallet(b, 19, 20, -2.45, 13);   // swung back overhead
        drawArm(b, 21, 25, 18, 22, 19, 20);
        drawArm(b, 26, 24, 24, 20, 20, 20);
    });

    // Row 2: Strike, Miss, Triumph (2 frames)
    add('bavarian_strike_0.png', 120, (b) => {
        drawLeg(b, 21, 37, 15, 42, 12, 47);
        drawLeg(b, 27, 37, 31, 41, 32, 47);
        drawBodyAndHead(b, 25, 2, 3);
        drawArm(b, 22, 26, 26, 28, 30, 28);
        drawMallet(b, 30, 28, 0.18, 12);    // smashed forward at tap height
        drawArm(b, 28, 26, 31, 28, 30, 28);
        // Tiny swing swoosh lines
        drawThickLine(b, 36, 19, 41, 22, 1, C.WHITE);
        drawThickLine(b, 34, 22, 38, 24, 1, C.BEER);
    });

    add('bavarian_miss_0.png', 200, (b) => {
        drawLeg(b, 21, 36, 18, 41, 17, 47);
        drawLeg(b, 25, 36, 28, 41, 27, 46);
        drawBodyAndHead(b, 24, 1, -2, -1);  // tilted hat recoil
        drawArm(b, 20, 25, 18, 28, 21, 30);
        drawMallet(b, 27, 29, 0.85, 12);    // drooped mallet
        drawArm(b, 27, 25, 29, 28, 27, 29);
        // Comic stun mark
        px(b, 31, 8, C.BEER);
        px(b, 33, 6, C.AMBER);
        px(b, 33, 10, C.BEER);
    });

    add('bavarian_triumph_0.png', 220, (b) => {
        drawLeg(b, 21, 36, 20, 41, 19, 47);
        drawLeg(b, 25, 36, 26, 41, 28, 47);
        drawBodyAndHead(b, 24, 0, 0);
        drawArm(b, 20, 24, 17, 29, 19, 32); // hand on hip
        drawBeerMug(b, 36, 9, 0);
        drawArm(b, 28, 24, 32, 20, 34, 15); // raising mug
    });

    add('bavarian_triumph_1.png', 220, (b) => {
        drawLeg(b, 21, 35, 20, 41, 19, 47);
        drawLeg(b, 25, 35, 26, 41, 28, 47);
        drawBodyAndHead(b, 24, -1, 0);      // cheer bounce
        drawArm(b, 20, 23, 17, 28, 19, 31);
        drawBeerMug(b, 36, 8, 1);           // higher + extra foam puff
        drawArm(b, 28, 23, 32, 19, 34, 14);
    });

    return frames;
}

// --- Zero-Dependency Indexed PNG (I8 + tRNS) Encoder ---
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) {
        c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const body = Buffer.concat([typeBuf, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
}

function encodeIndexedPng(width, height, indexedPixels, palette) {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth: 8-bit indexed (I8)
    ihdr[9] = 3; // color type: indexed-color
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const plte = Buffer.alloc(palette.length * 3);
    palette.forEach(([r, g, b], idx) => {
        plte[idx * 3] = r;
        plte[idx * 3 + 1] = g;
        plte[idx * 3 + 2] = b;
    });

    // Index 0 fully transparent, indices 1..12 opaque
    const trns = Buffer.from([0]);

    const raw = Buffer.alloc((width + 1) * height);
    for (let y = 0; y < height; y++) {
        raw[y * (width + 1)] = 0; // filter byte: None
        for (let x = 0; x < width; x++) {
            raw[y * (width + 1) + 1 + x] = indexedPixels[y * width + x];
        }
    }

    const idat = zlib.deflateSync(raw);
    return Buffer.concat([
        signature,
        pngChunk('IHDR', ihdr),
        pngChunk('PLTE', plte),
        pngChunk('tRNS', trns),
        pngChunk('IDAT', idat),
        pngChunk('IEND', Buffer.alloc(0))
    ]);
}

// --- Build Sheet & Write PNG + JSON ---
const frames = buildFrames();
const sheet = new Uint8Array(SHEET_W * SHEET_H);
const jsonFrames = {};

frames.forEach((f, idx) => {
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    const ox = col * CELL;
    const oy = row * CELL;

    for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
            sheet[(oy + y) * SHEET_W + (ox + x)] = f.pixels[y * CELL + x];
        }
    }

    jsonFrames[f.name] = {
        frame: { x: ox, y: oy, w: CELL, h: CELL },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
        sourceSize: { w: CELL, h: CELL },
        duration: f.duration
    };
});

const json = {
    frames: jsonFrames,
    meta: {
        app: 'https://www.aseprite.org/',
        version: '1.3',
        image: 'bavarian_athlete_spritesheet.png',
        format: 'I8',
        size: { w: SHEET_W, h: SHEET_H },
        scale: '1',
        frameTags: [
            { name: 'run',     from: 0,  to: 3,  direction: 'forward' },
            { name: 'climb',   from: 4,  to: 5,  direction: 'forward' },
            { name: 'idle',    from: 6,  to: 6,  direction: 'forward' },
            { name: 'windup',  from: 7,  to: 7,  direction: 'forward' },
            { name: 'strike',  from: 8,  to: 8,  direction: 'forward' },
            { name: 'miss',    from: 9,  to: 9,  direction: 'forward' },
            { name: 'triumph', from: 10, to: 11, direction: 'forward' }
        ]
    }
};

const outDir = path.resolve('assets/gfx/sprites');
fs.mkdirSync(outDir, { recursive: true });

const pngPath = path.join(outDir, 'bavarian_athlete_spritesheet.png');
const jsonPath = path.join(outDir, 'bavarian_athlete_spritesheet.json');

fs.writeFileSync(pngPath, encodeIndexedPng(SHEET_W, SHEET_H, sheet, PALETTE));
fs.writeFileSync(jsonPath, JSON.stringify(json, null, 2) + '\n', 'utf8');

console.log(`Generated ${pngPath} (${SHEET_W}x${SHEET_H}, I8 indexed, ${PALETTE.length} colors)`);
console.log(`Generated ${jsonPath} (${frames.length} frames, ${json.meta.frameTags.length} tags)`);
