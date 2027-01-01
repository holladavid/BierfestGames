/**
 * What a visitor needs to play and to read, and nothing else:
 *
 *   node tools/collect_site.mjs _site
 *
 * The files are copied as they are, but for one line: sw.js, which keeps everything for an evening without a network, gets the
 * list of what there is. GitHub Pages gets this folder (.github/workflows/pages.yml), and so can any other
 * static host. The browser tests open it as well, one folder below the root, because that is where Pages puts it.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = ['index.html', 'manifest.webmanifest', 'assets', 'css', 'data', 'guide', 'js', 'sw.js'];
const HIDDEN = /^\./; // .DS_Store and its friends stay at home

/** Every file of the site, as a path from its root with forward slashes. */
export function siteFiles(root = ROOT) {
    const walk = (name) => {
        const full = path.join(root, name);
        if (!fs.statSync(full).isDirectory()) return [name];
        return fs.readdirSync(full).filter((entry) => !HIDDEN.test(entry)).sort().flatMap((entry) => walk(`${name}/${entry}`));
    };
    return SITE.flatMap(walk);
}

export const WORKER = 'sw.js';
const NO_LIST = 'const STOCK = null;';

/** Every file with its checksum, and an edition that changes as soon as one of them does. */
export function stockOf(files, root = ROOT) {
    const sums = Object.fromEntries(files.filter((file) => file !== WORKER).map((file) => [
        file, `sha256-${createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('base64')}`
    ]));
    const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    return { edition: `v${version} ${createHash('sha256').update(JSON.stringify(sums)).digest('hex').slice(0, 8)}`, files: sums };
}

export function collect(target, root = ROOT) {
    const files = siteFiles(root);
    for (const file of files) {
        const to = path.join(target, file);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(path.join(root, file), to);
    }
    const worker = fs.readFileSync(path.join(root, WORKER), 'utf8');
    if (worker.split(NO_LIST).length !== 2) throw new Error(`${WORKER} has no place for the list: ${NO_LIST}`);
    fs.writeFileSync(path.join(target, WORKER), worker.replace(NO_LIST, () => `const STOCK = ${JSON.stringify(stockOf(files, target), null, 1)};`));
    return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const target = process.argv[2];
    if (!target) {
        console.error('Where to? node tools/collect_site.mjs <folder>');
        process.exit(1);
    }
    fs.rmSync(target, { recursive: true, force: true });
    const files = collect(target);
    const bytes = files.reduce((sum, file) => sum + fs.statSync(path.join(target, file)).size, 0);
    console.log(`${files.length} files, ${(bytes / 1e6).toFixed(1)} MB in ${target}`);
}
