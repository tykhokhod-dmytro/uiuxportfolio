// Screenshots and short clips of live pages for case studies, using the installed Chrome.
//
//   node tools/capture.mjs tools/shots/<name>.json
//
// The JSON is a list of shots:
//   { "url": "http://localhost:4321/...", "out": "src/assets/projects/x/hero.png",
//     "width": 1440, "height": 900, "scale": 2,          viewport and device pixel ratio
//     "selector": "#leaderboard",                          element to capture (else the viewport)
//     "fullPage": false, "scrollTo": "#scoring",          optional
//     "scrollOffset": 100,                                 px left above scrollTo (sticky headers)
//     "scrollThrough": true,                              load lazy content first (full-page shots)
//     "click": ["#lb-body .lb-row"],                       clicked in order before capture
//     "clickWait": 300,                                   ms between clicks (screen transitions)
//     "wait": 1500,                                        ms to wait after load and clicks
//     "reducedMotion": true,                               emulate prefers-reduced-motion
//     "record": 8000 }                                     record a clip of this many ms (out: .mp4)
import { mkdirSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const shots = JSON.parse(await readFile(process.argv[2], 'utf8'));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });

try {
    for (const shot of shots) {
        const page = await browser.newPage();
        await page.setViewport({ width: shot.width ?? 1440, height: shot.height ?? 900, deviceScaleFactor: shot.scale ?? 2 });
        if (shot.reducedMotion) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        await page.goto(shot.url, { waitUntil: 'networkidle0' });
        await page.evaluate(() => document.fonts.ready);

        for (const selector of shot.click ?? []) {
            await page.click(selector);
            await new Promise((r) => setTimeout(r, shot.clickWait ?? 300));
        }
        if (shot.scrollThrough) {
            // Walk down the page so lazy images and iframes load before a full-page capture.
            await page.evaluate(async () => {
                for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
                    window.scrollTo(0, y);
                    await new Promise((r) => setTimeout(r, 120));
                }
                window.scrollTo(0, 0);
            });
        }
        if (shot.scrollTo) {
            await page.evaluate((s, offset) => {
                document.querySelector(s)?.scrollIntoView({ block: 'start' });
                window.scrollBy(0, -offset);
            }, shot.scrollTo, shot.scrollOffset ?? 0);
        }
        await new Promise((r) => setTimeout(r, shot.wait ?? 800));
        mkdirSync(dirname(shot.out), { recursive: true });

        if (shot.record) {
            const raw = shot.out.replace(/\.\w+$/, '.raw.webm');
            const recorder = await page.screencast({ path: raw });
            await new Promise((r) => setTimeout(r, shot.record));
            await recorder.stop();
            // H.264 MP4 plays everywhere; no audio track; small file.
            execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-an', '-c:v', 'libx264', '-preset', 'slow',
                '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', shot.out]);
            rmSync(raw);
        } else {
            const target = shot.selector ? await page.$(shot.selector) : page;
            if (!target) throw new Error(`No element for ${shot.selector} on ${shot.url}`);
            const png = await target.screenshot({ fullPage: Boolean(shot.fullPage) && !shot.selector });
            // Stored as lossless-ish WebP: Astro resizes it further for the page.
            // WebP stops at 16383px; very long pages can be saved as .png instead.
            if (shot.out.endsWith('.png')) await sharp(png).png().toFile(shot.out);
            else await sharp(png).webp({ quality: 92 }).toFile(shot.out);
        }
        console.log('saved', shot.out);
        await page.close();
    }
} finally {
    await browser.close();
}
