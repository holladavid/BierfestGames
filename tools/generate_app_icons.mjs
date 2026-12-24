/**
 * Generates crisp Atari ST pixel-art beer mug app icons for iOS, Android,
 * Windows tiles, and browser favicons (zero dependencies, RGB PNG).
 *
 * Usage: node tools/generate_app_icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const GRID_SIZE = 16;

// 16x16 crisp Atari ST pixel beer mug icon (full-bleed safe colors, no alpha for iOS!)
const ICON_GRID = [
    '................',
    '...kkk..kkkk....',
    '..kwwwkkwwwwk...',
    '.kwwwwwwwwwwwk..',
    '.kwcwwcwwcwwck..',
    '..kgggggggaak...',
    '..kgwgggggaakkk.',
    '..kgwgggggaaksk.',
    '..kgwgggggaaksk.',
    '..kgwgggggaaksk.',
    '..kgwgggggaakkk.',
    '..kgggggggaak...',
    '..ksssssssssk...',
    '...kkkkkkkkk....',
    '................',
    '................'
];

const COLORS = {
    '.': [0, 36, 73],     // Bavarian night blue (#002449)
    'k': [0, 0, 0],       // Crisp ink outline
    'w': [255, 255, 255], // White foam crown & shine
    'c': [255, 219, 146], // Cream foam shadow
    'g': [255, 219, 36],  // Golden beer
    'a': [255, 146, 0],   // Amber beer shade
    's': [182, 182, 182]  // Glass handle & base rim
};

const BG = [0, 36, 73];       // #002449
const BORDER = [0, 73, 182];  // #0049B6 Bavarian royal blue accent frame
const GOLD = [255, 219, 36];  // #FFDB24 corner glint

function renderIconRgb(size, scale, addFrame = true) {
    const rgb = new Uint8Array(size * size * 3);
    const artSize = GRID_SIZE * scale;
    const offsetX = Math.floor((size - artSize) / 2);
    const offsetY = Math.floor((size - artSize) / 2) + (addFrame ? Math.floor(scale * 0.5) : 0);

    const setPx = (x, y, col) => {
        if (x < 0 || x >= size || y < 0 || y >= size) return;
        const idx = (y * size + x) * 3;
        rgb[idx] = col[0];
        rgb[idx + 1] = col[1];
        rgb[idx + 2] = col[2];
    };

    // Base fill
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            setPx(x, y, BG);
        }
    }

    // Crisp retro Atari frame + gold corner rivets on larger icons
    if (addFrame) {
        const pad = Math.max(2, Math.floor(size * 0.04));
        const thick = Math.max(2, Math.floor(size * 0.03));
        for (let y = pad; y < size - pad; y++) {
            for (let x = pad; x < size - pad; x++) {
                const onEdge =
                    x < pad + thick || x >= size - pad - thick ||
                    y < pad + thick || y >= size - pad - thick;
                if (onEdge) setPx(x, y, BORDER);
            }
        }
        // Corner gold pixels
        const cs = thick;
        for (let dy = 0; dy < cs; dy++) {
            for (let dx = 0; dx < cs; dx++) {
                setPx(pad + dx, pad + dy, GOLD);
                setPx(size - pad - 1 - dx, pad + dy, GOLD);
                setPx(pad + dx, size - pad - 1 - dy, GOLD);
                setPx(size - pad - 1 - dx, size - pad - 1 - dy, GOLD);
            }
        }
    }

    // Blit pixel mug (nearest-neighbor exact integer blocks)
    for (let gy = 0; gy < GRID_SIZE; gy++) {
        const row = ICON_GRID[gy];
        for (let gx = 0; gx < GRID_SIZE; gx++) {
            const ch = row[gx];
            if (ch === '.') continue;
            const col = COLORS[ch] || BG;
            for (let sy = 0; sy < scale; sy++) {
                for (let sx = 0; sx < scale; sx++) {
                    setPx(offsetX + gx * scale + sx, offsetY + gy * scale + sy, col);
                }
            }
        }
    }

    return rgb;
}

// --- Zero-Dependency RGB PNG Encoder ---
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

function encodeRgbPng(width, height, rgb) {
    const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // 8-bit
    ihdr[9] = 2; // RGB (no alpha for iOS icons)

    const stride = width * 3;
    const raw = Buffer.alloc((stride + 1) * height);
    for (let y = 0; y < height; y++) {
        raw[y * (stride + 1)] = 0;
        Buffer.from(rgb.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
    }

    return Buffer.concat([
        sig,
        pngChunk('IHDR', ihdr),
        pngChunk('IDAT', zlib.deflateSync(raw)),
        pngChunk('IEND', Buffer.alloc(0))
    ]);
}

const outDir = path.resolve('assets/icons');
fs.mkdirSync(outDir, { recursive: true });

const targets = [
    { file: 'favicon-32.png',       size: 32,  scale: 2,  frame: false },
    { file: 'apple-touch-icon.png', size: 180, scale: 9,  frame: true  },
    { file: 'icon-192.png',         size: 192, scale: 10, frame: true  },
    { file: 'icon-512.png',         size: 512, scale: 26, frame: true  }
];

targets.forEach(t => {
    const rgb = renderIconRgb(t.size, t.scale, t.frame);
    const outPath = path.join(outDir, t.file);
    fs.writeFileSync(outPath, encodeRgbPng(t.size, t.scale ? t.size : t.size, rgb));
    console.log(`Generated ${outPath} (${t.size}x${t.size})`);
});
