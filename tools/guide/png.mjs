/**
 * Just enough PNG for pixel art: a palette if 256 colours will do, transparency for what is empty, and several pictures
 * in one file (APNG) for what moves. The same pixels always give the same bytes, so that a picture that has not changed
 * does not turn up in a commit.
 */
import zlib from 'node:zlib';

const CRC = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
const crc = (bytes) => { let c = 0xffffffff; for (const byte of bytes) c = CRC[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };

function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    return Buffer.concat([u32(data.length), body, u32(crc(body))]);
}

/** Every line without a filter: with so few colours that is the smallest. */
function pack(rows, bytesPerRow) {
    const raw = Buffer.alloc(rows.length * (bytesPerRow + 1));
    rows.forEach((row, y) => Buffer.from(row).copy(raw, y * (bytesPerRow + 1) + 1));
    return zlib.deflateSync(raw, { level: 9, memLevel: 9 });
}

/**
 * @param {object} picture w, h; frames: RGBA of each (Uint8Array); ms: how long each of them stays
 * @returns {Buffer} the file
 */
export function encode({ w, h, frames, ms = 83 }) {
    const colours = new Map();
    for (const rgba of frames) for (let i = 0; i < rgba.length; i += 4) {
        const key = rgba[i + 3] < 128 ? -1 : (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
        if (!colours.has(key)) colours.set(key, colours.size);
    }
    const keys = [...colours.keys()].sort((a, b) => a - b); // what is empty comes first
    const flat = keys.length <= 256;
    const slot = new Map(keys.map((key, i) => [key, i]));
    const lines = (rgba) => Array.from({ length: h }, (_, y) => {
        const from = y * w * 4;
        if (!flat) return rgba.subarray(from, from + w * 4);
        return Uint8Array.from({ length: w }, (__, x) => {
            const i = from + x * 4;
            return slot.get(rgba[i + 3] < 128 ? -1 : (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
        });
    });
    const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', Buffer.concat([u32(w), u32(h), Buffer.from([8, flat ? 3 : 6, 0, 0, 0])]))];
    if (frames.length > 1) parts.push(chunk('acTL', Buffer.concat([u32(frames.length), u32(0)])));
    if (flat) {
        parts.push(chunk('PLTE', Buffer.from(keys.flatMap((key) => (key < 0 ? [0, 0, 0] : [key >> 16, (key >> 8) & 255, key & 255])))));
        if (keys[0] === -1) parts.push(chunk('tRNS', Buffer.from([0])));
    }
    let n = 0;
    frames.forEach((rgba, i) => {
        const data = pack(lines(rgba), flat ? w : w * 4);
        if (frames.length > 1) parts.push(chunk('fcTL', Buffer.concat([u32(n++), u32(w), u32(h), u32(0), u32(0), u16(ms), u16(1000), Buffer.from([0, 0])])));
        parts.push(i ? chunk('fdAT', Buffer.concat([u32(n++), data])) : chunk('IDAT', data));
    });
    parts.push(chunk('IEND', Buffer.alloc(0)));
    return Buffer.concat(parts);
}
