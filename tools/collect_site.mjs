/**
 * What a visitor needs to play and to read, and nothing else:
 *
 *   node tools/collect_site.mjs _site
 *
 * The files are copied as they are. GitHub Pages gets this folder (.github/workflows/pages.yml), and so can any other
 * static host. The browser tests open it as well, one folder below the root, because that is where Pages puts it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = ['index.html', 'manifest.webmanifest', 'assets', 'css', 'data', 'guide', 'js'];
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

export function collect(target, root = ROOT) {
    const files = siteFiles(root);
    for (const file of files) {
        const to = path.join(target, file);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(path.join(root, file), to);
    }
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
