/**
 * The repository as a static host would serve it, for the browser tests; or another folder (`root`), and below a
 * `prefix` such as `/bierfest-games`, where GitHub Pages puts it.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = {
    '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.txt': 'text/plain'
};

export async function serve({ root = ROOT, prefix = '' } = {}) {
    const server = http.createServer((req, res) => {
        const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        const inside = url.startsWith(`${prefix}/`) ? url.slice(prefix.length) : null;
        const file = path.join(root, inside === '/' ? 'index.html' : inside ?? '');
        if (inside === null || !file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
            res.writeHead(404).end();
            return;
        }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return { base: `http://127.0.0.1:${server.address().port}${prefix}`, close: () => server.close() };
}
