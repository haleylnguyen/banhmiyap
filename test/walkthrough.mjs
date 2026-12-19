// Plays a whole lesson end to end in the preview (signed in, ?mock) and screenshots each kind of screen once.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const out = process.argv[2] || '/home/claude/shots';
const width = Number(process.argv[3] || 390);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width, height: width < 600 ? 844 : 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto('http://localhost:8787/?mock#/login'); await p.waitForTimeout(800);
await p.fill('input[type=email]', 'learner@example.com'); await p.fill('input[type=password]', 'password123');
await p.click('form button[type=submit]'); await p.waitForTimeout(1200);
await p.click('a.next-btn'); await p.waitForTimeout(1000);
const seen = new Set();
let steps = 0;
while (steps++ < 200) {
  const kind = await p.evaluate(() => {
    const st = document.querySelector('.stage');
    if (!st) return 'none';
    if (st.querySelector('.results')) return 'results';
    if (st.querySelector('.part-intro')) return 'part';
    if (st.querySelector('.culture-reveal')) return 'card';
    if (st.querySelector('.intro')) return 'intro';
    return (st.className.match(/kind-(\w+)/) || [])[1] || 'unknown';
  });
  if (!seen.has(kind)) { seen.add(kind); await p.screenshot({ path: `${out}/walk-${width}-${kind}.png` }); }
  if (kind === 'results') break;
  // answer: click first choice / tiles in a fixed order, then press the main button
  if (await p.$('.choice:not(:disabled)')) { await p.click('.choice:not(:disabled)'); await p.waitForTimeout(80); }
  const tiles = await p.$$('.tiles.bank .tile:not(:disabled)');
  for (const t of tiles.slice(0, 3)) await t.click();
  const btn = await p.$('.player-foot .btn.big:not([disabled])');
  if (btn) await btn.click();
  await p.waitForTimeout(150);
  if (kind === 'roleplay' && !seen.has('roleplay-after')) { seen.add('roleplay-after'); await p.screenshot({ path: `${out}/walk-${width}-roleplay-after.png` }); }
}
console.log('steps', steps, 'kinds', [...seen].join(', '));
console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no page errors');
await b.close();
