/**
 * Generates an authentic Atari ST 8-bit indexed (I8) spritesheet
 * and matching Aseprite Hash JSON for the cheering Dirndl lady (6 frames, 32x48).
 *
 * Usage: node tools/generate_dirndl_sheet.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 32;
const H = 48;
const FRAMES = 6;
const SHEET_W = W * FRAMES; // 192
const SHEET_H = H;          // 48

// Atari ST 9-bit RGB palette (Index 0 = transparent via tRNS)
const C = {
    TRANSPARENT: 0,
    OUTLINE: 1,    // [0,0,0] #000000
    WHITE: 2,      // [7,7,7] #FFFFFF (blouse, stockings, hanky)
    SKIN: 3,       // [7,5,3] #FFB66D (skin light)
    SKIN_DARK: 4,  // [6,4,2] #DB9249 (skin shadow)
    RED: 5,        // [6,0,1] #DB0024 (Dirndl bodice & skirt)
    RED_DARK: 6,   // [4,0,0] #920000 (skirt folds, ribbon)
    APRON: 7,      // [1,4,7] #2492FF (royal-blue silk apron)
    APRON_DARK: 8, // [0,2,5] #0049B6 (apron shadow fold)
    GOLD: 9,       // [7,6,1] #FFDB24 (blonde hair, bodice lacing, bow)
    HAIR_DARK: 10, // [5,4,0] #B69200 (hair shadow)
    SHOE: 11       // [3,1,0] #6D2400 (shoe trim)
};

const PALETTE = [
    [0, 0, 0],       // 0: transparent
    [0, 0, 0],       // 1: outline / shoes
    [255, 255, 255], // 2: white
    [255, 182, 109], // 3: skin light
    [219, 146, 73],  // 4: skin shadow
    [219, 0, 36],    // 5: crimson red
    [146, 0, 0],     // 6: deep red
    [36, 146, 255],  // 7: royal blue apron
    [0, 73, 182],    // 8: apron dark fold
    [255, 219, 36],  // 9: blonde / gold
    [182, 146, 0],   // 10: hair shadow
    [109, 36, 0]     // 11: shoe trim
];

function createCell() {
    return new Uint8Array(W * H);
}

function px(buf, x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    buf[iy * W + ix] = color;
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

function drawLine(buf, x0, y0, x1, y1, color, thick = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        if (thick >= 2) {
            fillRect(buf, cx, cy, 2, 2, color);
        } else {
            px(buf, cx, cy, color);
        }
    }
}

function autoOutline(buf) {
    const out = new Uint8Array(buf);
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            if (buf[y * W + x] !== C.TRANSPARENT) continue;
            const hasNeighbor =
                (x > 0 && buf[y * W + (x - 1)] !== C.TRANSPARENT) ||
                (x < W - 1 && buf[y * W + (x + 1)] !== C.TRANSPARENT) ||
                (y > 0 && buf[(y - 1) * W + x] !== C.TRANSPARENT) ||
                (y < H - 1 && buf[(y + 1) * W + x] !== C.TRANSPARENT);
            if (hasNeighbor) out[y * W + x] = C.OUTLINE;
        }
    }
    return out;
}

function drawArm(buf, sx, sy, ex, ey, hx, hy) {
    // Puffed white Dirndl sleeve at shoulder
    fillRect(buf, sx - 1, sy - 1, 3, 3, C.WHITE);
    drawLine(buf, sx, sy, ex, ey, C.WHITE, 1);
    // Forearm + hand
    drawLine(buf, ex, ey, hx, hy, C.SKIN, 2);
    fillRect(buf, hx - 1, hy - 1, 2, 2, C.SKIN);
}

function drawBaseBody(buf, cx, oy, skirtSway = 0, braidSwing = 0) {
    // Legs (anchored on Y = 47) & white stockings
    fillRect(buf, cx - 3, 39, 2, 6, C.WHITE);
    fillRect(buf, cx + 1, 39, 2, 6, C.WHITE);
    px(buf, cx - 3, 41, C.SKIN);
    px(buf, cx + 2, 41, C.SKIN);
    // Shoes (flat on Y = 47)
    fillRect(buf, cx - 4, 45, 4, 3, C.OUTLINE);
    fillRect(buf, cx + 1, 45, 4, 3, C.OUTLINE);
    px(buf, cx - 3, 45, C.SHOE);
    px(buf, cx + 2, 45, C.SHOE);

    // Flared traditional Dirndl skirt (bell shape with royal-blue apron)
    for (let dy = 0; dy < 11; dy++) {
        const y = 29 + oy + dy;
        const halfW = 4 + Math.floor(dy * 0.36);
        const sx = cx + Math.round((dy / 10) * skirtSway);
        fillRect(buf, sx - halfW, y, halfW * 2 + 1, 1, C.RED);

        // Side skirt shadow folds
        px(buf, sx - halfW, y, C.RED_DARK);
        px(buf, sx - halfW + 1, y, C.RED_DARK);
        if (dy === 10) {
            fillRect(buf, sx - halfW, y, halfW * 2 + 1, 1, C.RED_DARK);
        }

        // Royal-blue apron covering front (shifted slightly right because facing right)
        const apHalf = Math.max(2, halfW - 2);
        const apStart = sx - apHalf + 1;
        const apWidth = apHalf * 2;
        if (dy < 10) {
            fillRect(buf, apStart, y, apWidth, 1, C.APRON);
            px(buf, apStart, y, C.APRON_DARK);
            if (dy % 3 === 1) px(buf, apStart + 2, y, C.APRON_DARK);
            if (dy === 9) fillRect(buf, apStart, y, apWidth, 1, C.WHITE); // apron lace hem
        }
    }

    // Fitted crimson Dirndl bodice (tapered waist, curved bust)
    fillRect(buf, cx - 3, 27 + oy, 7, 2, C.RED); // slim waist
    fillRect(buf, cx - 4, 22 + oy, 9, 5, C.RED); // fitted bodice
    fillRect(buf, cx - 4, 23 + oy, 2, 5, C.RED_DARK); // left shade
    px(buf, cx + 4, 24 + oy, C.RED); // subtle curve facing right
    px(buf, cx + 5, 24 + oy, C.RED);
    px(buf, cx + 5, 25 + oy, C.RED);

    // Golden lacing on bodice front & apron bow at waist
    px(buf, cx + 1, 23 + oy, C.GOLD);
    px(buf, cx + 2, 24 + oy, C.GOLD);
    px(buf, cx + 1, 25 + oy, C.GOLD);
    px(buf, cx + 2, 26 + oy, C.GOLD);
    // Waist ribbon & bow
    fillRect(buf, cx - 3, 28 + oy, 7, 1, C.GOLD);
    fillRect(buf, cx + 1, 29 + oy, 3, 1, C.GOLD);
    px(buf, cx + 1, 30 + oy, C.GOLD);
    px(buf, cx + 3, 30 + oy, C.GOLD);

    // White Dirndl blouse neckline & collar
    fillRect(buf, cx - 3, 20 + oy, 7, 2, C.WHITE);
    fillRect(buf, cx - 1, 20 + oy, 4, 2, C.SKIN); // neckline
    px(buf, cx - 2, 22 + oy, C.WHITE);
    px(buf, cx + 3, 22 + oy, C.WHITE);

    // Neck + head (facing slightly right toward the keg/athlete)
    const hy = 15 + oy;
    fillRect(buf, cx - 1, hy + 4, 3, 2, C.SKIN_DARK);
    fillRect(buf, cx - 3, hy - 3, 7, 7, C.SKIN);
    fillRect(buf, cx - 3, hy - 1, 2, 4, C.SKIN_DARK);

    // Cheerful face details (eye, rosy cheek, smile)
    px(buf, cx + 2, hy - 1, C.OUTLINE);
    px(buf, cx + 1, hy + 1, C.RED); // rosy cheek
    px(buf, cx + 4, hy, C.SKIN);    // cute nose
    px(buf, cx + 2, hy + 2, C.RED_DARK);
    px(buf, cx + 3, hy + 2, C.RED_DARK);

    // Blonde hair crown + bangs
    fillRect(buf, cx - 4, hy - 5, 8, 3, C.GOLD);
    fillRect(buf, cx - 3, hy - 6, 6, 1, C.GOLD);
    fillRect(buf, cx - 4, hy - 2, 2, 5, C.HAIR_DARK);
    fillRect(buf, cx + 1, hy - 3, 3, 1, C.GOLD);
    px(buf, cx - 2, hy - 4, C.HAIR_DARK); // braid band

    // Hanging golden side braid + red ribbon bow
    const bx = cx - 4 + braidSwing;
    drawLine(buf, cx - 4, hy + 1, bx - 1, hy + 8, C.GOLD, 2);
    px(buf, bx - 1, hy + 4, C.HAIR_DARK);
    px(buf, bx - 1, hy + 7, C.RED);
    px(buf, bx, hy + 8, C.RED);
}

function buildFrames() {
    const frames = [];
    const add = (name, duration, fn) => {
        const cell = createCell();
        fn(cell);
        frames.push({ name, duration, pixels: autoOutline(cell) });
    };

    // Frames 0-1: CHEER (waving white hanky cheering him on!)
    add('dirndl_cheer_0.png', 180, (b) => {
        drawBaseBody(b, 15, 0, 0, 0);
        // Left hand resting on hip
        drawArm(b, 11, 22, 9, 25, 11, 28);
        // Right arm raised waving hanky
        drawArm(b, 19, 22, 22, 16, 23, 11);
        fillRect(b, 23, 7, 4, 4, C.WHITE);
        px(b, 26, 6, C.WHITE);
    });

    add('dirndl_cheer_1.png', 180, (b) => {
        drawBaseBody(b, 15, -1, 1, -1); // joyful hop + skirt/braid sway
        drawArm(b, 11, 21, 9, 24, 11, 27);
        drawArm(b, 19, 21, 23, 14, 24, 9);
        fillRect(b, 24, 5, 4, 3, C.WHITE);
        px(b, 28, 6, C.WHITE);
        px(b, 27, 8, C.WHITE);
    });

    // Frames 2-3: TENSE (hands clasped eagerly during drum roll!)
    add('dirndl_tense_0.png', 220, (b) => {
        drawBaseBody(b, 15, 0, 0, 0);
        drawArm(b, 11, 22, 13, 25, 17, 23);
        drawArm(b, 19, 22, 21, 24, 18, 22);
    });

    add('dirndl_tense_1.png', 220, (b) => {
        drawBaseBody(b, 15, -1, 0, 0); // subtle excited bounce
        drawArm(b, 11, 21, 13, 24, 17, 21);
        drawArm(b, 19, 21, 21, 23, 18, 20);
    });

    // Frames 4-5: CLAP (enthusiastic fast clapping when tapping the keg!)
    add('dirndl_clap_0.png', 110, (b) => {
        drawBaseBody(b, 15, 0, 0, 0);
        // Hands open wide ready to clap
        drawArm(b, 11, 22, 14, 23, 17, 20);
        drawArm(b, 19, 22, 23, 22, 25, 19);
    });

    add('dirndl_clap_1.png', 110, (b) => {
        drawBaseBody(b, 15, -1, 1, -1);
        // Hands slapped together + crisp retro clap-spark pixels!
        drawArm(b, 11, 21, 15, 22, 20, 19);
        drawArm(b, 19, 21, 22, 22, 21, 19);
        px(b, 20, 16, C.GOLD);
        px(b, 23, 17, C.WHITE);
        px(b, 24, 20, C.GOLD);
        px(b, 18, 17, C.WHITE);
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
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
}

function encodeIndexedPng(width, height, indexedPixels, palette) {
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
        for (let x = 0; x < width; x++) {
            raw[y * (width + 1) + 1 + x] = indexedPixels[y * width + x];
        }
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

const frames = buildFrames();
const sheet = new Uint8Array(SHEET_W * SHEET_H);
const jsonFrames = {};

frames.forEach((f, idx) => {
    const ox = idx * W;
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            sheet[y * SHEET_W + (ox + x)] = f.pixels[y * W + x];
        }
    }
    jsonFrames[f.name] = {
        frame: { x: ox, y: 0, w: W, h: H },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: W, h: H },
        sourceSize: { w: W, h: H },
        duration: f.duration
    };
});

const json = {
    frames: jsonFrames,
    meta: {
        app: 'https://www.aseprite.org/',
        version: '1.3',
        image: 'dirndl_cheerleader.png',
        format: 'I8',
        size: { w: SHEET_W, h: SHEET_H },
        scale: '1',
        frameTags: [
            { name: 'cheer', from: 0, to: 1, direction: 'forward' },
            { name: 'tense', from: 2, to: 3, direction: 'forward' },
            { name: 'clap',  from: 4, to: 5, direction: 'forward' }
        ]
    }
};

const outDir = path.resolve('assets/gfx/sprites');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'dirndl_cheerleader.png'), encodeIndexedPng(SHEET_W, SHEET_H, sheet, PALETTE));
fs.writeFileSync(path.join(outDir, 'dirndl_cheerleader.json'), JSON.stringify(json, null, 2) + '\n', 'utf8');

console.log(`Generated dirndl_cheerleader.png (${SHEET_W}x${SHEET_H}, I8 indexed, ${PALETTE.length} colors) & JSON`);
