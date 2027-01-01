/**
 * Prints the festival booklet: A5, one page of the booklet on each sheet.
 *
 *   node tools/print_guide.mjs [bierfest-games-booklet.pdf]
 *
 * For a real one: print it as a brochure on A4, on both sides, fold it in the middle, and find somebody with a long
 * stapler. The number of pages can be divided by four for exactly that.
 *
 * Fails if something does not fit on its page any more. Then a sentence has to go, not a size of type.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { serve } from '../tests/e2e/serve.mjs';

const BIGGER = 6; // a PDF reader makes small pictures bigger with soft edges, so they are made bigger here

/** The booklet as it would be printed: { page, sheets: how many, tight: [what does not fit] }. */
export async function typeset(browser, base) {
    const page = await browser.newPage({ viewport: { width: 560, height: 794 } });
    await page.emulateMedia({ media: 'print' });
    await page.goto(`${base}/guide/index.html`);
    const { sheets, tight } = await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode()));
        const pages = [...document.querySelectorAll('.page')];
        const crowded = pages.flatMap((sheet, i) => {
            const box = sheet.getBoundingClientRect();
            const [bottom, ad] = [box.bottom - parseFloat(getComputedStyle(sheet).paddingBottom) + 1, sheet.querySelector(':scope > .ad')];
            const floor = ad && getComputedStyle(ad).position === 'absolute' ? Math.min(bottom, ad.getBoundingClientRect().top - 8) : bottom;
            return [...sheet.children].filter((one) => getComputedStyle(one).position !== 'absolute').map((one) => one.getBoundingClientRect()).some((one) => one.bottom > floor || one.right > box.right + 1)
                ? [`page ${i + 1}: ${sheet.querySelector('h1, h2, h3').textContent} (${Math.round(Math.max(...[...sheet.children].filter((one) => !one.matches('.ad')).map((one) => one.getBoundingClientRect().bottom)) - floor)} px too long)`] : [];
        });
        return { sheets: pages.length, tight: crowded };
    });
    return { page, sheets, tight };
}

async function print(target) {
    const { base, close } = await serve();
    const browser = await chromium.launch();
    try {
        const { page, sheets, tight } = await typeset(browser, base);
        if (tight.length) throw new Error(`Too much on\n  ${tight.join('\n  ')}`);
        await page.evaluate(async (times) => {
            for (const source of document.querySelectorAll('picture source')) source.parentElement.querySelector('img').src = source.srcset; // paper keeps still
            for (const source of document.querySelectorAll('picture source')) source.remove();
            await Promise.all([...document.images].map((image) => image.decode()));
            for (const image of document.images) {
                const canvas = document.createElement('canvas');
                [canvas.width, canvas.height] = [image.naturalWidth * times, image.naturalHeight * times];
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
                image.src = canvas.toDataURL('image/png');
                await image.decode();
            }
        }, BIGGER);
        await page.pdf({ path: target, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
        console.log(`${sheets} pages in ${target}`);
    } finally {
        await browser.close();
        close();
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await print(path.resolve(process.argv[2] ?? 'bierfest-games-booklet.pdf')).catch((e) => {
        console.error(e.message);
        process.exit(1);
    });
}
