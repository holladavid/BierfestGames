/**
 * Generates the app icon, a Masskrug in front of Bavarian lozenges, for iOS, Android,
 * Windows tiles, and browser favicons (zero dependencies, RGB PNG without alpha, as iOS wants it).
 *
 * Usage: node tools/generate_app_icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ART = 32; // the grid the mug is drawn on; the lozenges go on beyond it

const MUG = [
    '....kkkk..kkkk........',
    '..kkwwwwkkwwwwkk......',
    '.kwwwwwwwwwwwwwwk.....',
    '.kwwwwwwwwwwwwwwwk....',
    'kwwwwwwwwwwwwwwwwk....',
    'kwwcwwwwwcwwwwcwwk....',
    'kwcccwwwcccwwcccwk....',
    '.kkyccwccyyccyakk.....',
    '..khyycyygyygga.kkkk..',
    '..khyggggggggaakssssk.',
    '..khgllygllygaakskkssk',
    '..khgllogllogaakk..ksk',
    '..khggooggoogaak...ksk',
    '..khgggggggggaak...ksk',
    '..khgllygllygaak...ksk',
    '..khgllogllogaak...ksk',
    '..khggooggoogaakk..ksk',
    '..khgggggggggaakskkssk',
    '..khggggggggaaakssssk.',
    '..kggggggaaaaaokkkkk..',
    '..kssssssssssssk......',
    '...kkkkkkkkkkkk.......'
];

const COLORS = {
    k: [0, 0, 0],         // ink
    w: [255, 255, 255],   // foam
    c: [255, 219, 146],   // its shadow
    y: [255, 255, 109],   // beer in the light
    l: [255, 255, 182],   // the dimples of a Masskrug
    g: [255, 219, 36],    // beer
    a: [255, 146, 0],     // beer in the shade
    o: [219, 109, 0],     // below the dimples
    h: [255, 255, 255],   // light on the glass
    s: [182, 219, 219]    // glass
};
const SKY = [0, 73, 182];
const CLOUD = [36, 109, 219];

/** Lozenges as on the Bavarian flag, but blue on blue, so that the mug stands out. */
const lozenge = (x, y) => {
    const [dx, dy] = [(((x % 8) + 8) % 8) - 4, (((y % 12) + 12) % 12) - 6];
    return Math.abs(dx) / 4 + Math.abs(dy) / 6 < 1;
};

function renderIconRgb(size, scale = Math.floor(size / ART)) {
    const rgb = new Uint8Array(size * size * 3);
    const margin = Math.floor((size - ART * scale) / 2);
    const [left, top] = [Math.floor((ART - 20) / 2), Math.floor((ART - MUG.length) / 2)];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const [gx, gy] = [Math.floor((x - margin) / scale), Math.floor((y - margin) / scale)];
            const colour = COLORS[MUG[gy - top]?.[gx - left]] ?? (lozenge(gx, gy) ? CLOUD : SKY);
            rgb.set(colour, (y * size + x) * 3);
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
    { file: 'favicon-32.png', size: 32 },
    { file: 'apple-touch-icon.png', size: 180 },
    { file: 'icon-192.png', size: 192 },
    { file: 'icon-512.png', size: 512 },
    // Android cuts this one to a circle or whatever the phone likes: only the middle 80 % are safe
    { file: 'icon-maskable-512.png', size: 512, scale: 13 }
];

targets.forEach(({ file, size, scale }) => {
    const outPath = path.join(outDir, file);
    fs.writeFileSync(outPath, encodeRgbPng(size, size, renderIconRgb(size, scale)));
    console.log(`Generated ${outPath} (${size}x${size})`);
});
