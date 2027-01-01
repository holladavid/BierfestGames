/**
 * What GitHub Pages gets (tools/collect_site.mjs): everything that is needed to play and the festival booklet (its own test is guide.test.mjs), nothing else, and no address that
 * only works at the root of a server, because there the game lives one folder further down.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SITE, siteFiles } from '../tools/collect_site.mjs';

const files = siteFiles();
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const has = new Set(files);
const from = (file, target) => path.posix.normalize(path.posix.join(path.posix.dirname(file), target));

test('nothing travels along that nobody needs to play', () => {
    assert.ok(files.length > 300);
    assert.deepEqual(files.filter((file) => !SITE.some((part) => file === part || file.startsWith(`${part}/`))), []);
    assert.deepEqual(files.filter((file) => !/\.(html|js|css|json|png|webmanifest|woff2)$/.test(file)), ['guide/fonts/OFL.txt']);
});

test('every module that is imported is there, spelled the way it is spelled', () => {
    let imports = 0;
    for (const file of files.filter((name) => name.endsWith('.js'))) {
        for (const [, target] of read(file).matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) {
            assert.match(target, /^\.\.?\//, `${file} imports ${target}`);
            assert.ok(has.has(from(file, target)), `${file} imports ${target}`);
            imports++;
        }
    }
    assert.ok(imports > 800, `${imports} imports`);
});

test('every address is a relative one, and leads somewhere', () => {
    const check = (file, target, base = file) => {
        assert.doesNotMatch(target, /^(\/|https?:)/, `${file}: ${target}`);
        assert.ok(has.has(from(base, target)), `${file}: ${target}`);
    };
    for (const [, target] of read('index.html').matchAll(/(?:href|src|content)="([^"]+\.(?:css|js|png|webmanifest))"/g)) check('index.html', target);
    const manifest = JSON.parse(read('manifest.webmanifest'));
    for (const target of [manifest.start_url, ...manifest.icons.map(({ src }) => src)]) check('manifest.webmanifest', target);
    assert.equal(manifest.scope, './');
    let data = 0;
    for (const file of files.filter((name) => /\.(js|json)$/.test(name))) {
        for (const [, target] of read(file).matchAll(/['"](\.?\/?(?:data|assets)\/[^'"]+)['"]/g)) { // as seen from index.html
            check(file, target, 'index.html');
            data++;
        }
    }
    assert.ok(data > 20, `${data} addresses`);
});
