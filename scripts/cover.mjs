// Draws docs/cover.png, the image that Jellyfin shows for the plugin: a search field and the name.
// Font and colors are taken from the Glassly theme.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const FONT = 'https://cdn.jsdelivr.net/gh/Paspke/glassly@main/assets/fonts/Figtree.ttf';

const response = await fetch(FONT, { signal: AbortSignal.timeout(20000) });
if (!response.ok) throw new Error(`${response.status} ${FONT}`);
const font = Buffer.from(await response.arrayBuffer()).toString('base64');

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await tab.setContent(`<style>
    @font-face { font-family: Figtree; src: url(data:font/ttf;base64,${font}); font-weight: 300 900; }
    :root { --gradient: linear-gradient(100deg, #62e6ff, #6f7bff 42%, #a45cf6 72%, #ff7ab8); }
    body { margin: 0; height: 720px; box-sizing: border-box; padding: 0 90px; display: flex; flex-direction: column; justify-content: center; font-family: Figtree; color: #e8eaff; text-align: center;
        background: radial-gradient(900px 500px at 15% 0, #20306b, transparent), radial-gradient(900px 560px at 95% 20%, #43205f, transparent), #11142a; }
    .field { display: flex; align-items: center; gap: 28px; height: 150px; padding: 0 52px; border: 5px solid transparent; border-radius: 80px;
        background: linear-gradient(#171b38, #171b38) padding-box, var(--gradient) border-box; }
    .caret { width: 5px; height: 72px; border-radius: 3px; background: #62e6ff; }
    h1 { margin: 56px 0 0; font-size: 143px; line-height: 1.25; font-weight: 800; letter-spacing: -4px; white-space: nowrap; color: transparent; background: var(--gradient); background-clip: text; }
    </style>
    <div class="field"><svg width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><div class="caret"></div></div>
    <h1>Recent Searches</h1>`);
await tab.evaluate(() => document.fonts.ready);
const width = await tab.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return r.getBoundingClientRect().width; });
if (width > 1100) throw new Error(`The name is too wide: ${width}`);
await tab.screenshot({ path: fileURLToPath(new URL('../docs/cover.png', import.meta.url)) });
await browser.close();
