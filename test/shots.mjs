// Screenshots of the main screens on a phone and a desktop, using the ?mock stand-in.
// Usage: node test/shots.mjs [outDir]   (preview server must be running: node test/serve.mjs)
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const out = process.argv[2] || '/home/claude/shots';
const base = 'http://localhost:8787';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errors = [];
async function page(vp) {
  const ctx = await browser.newContext({ viewport: vp, locale: 'en-US' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${vp.width}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${vp.width} console: ${m.text()}`); });
  return p;
}
const wait = (p, ms = 500) => p.waitForTimeout(ms);
for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['desk', { width: 1366, height: 900 }]]) {
  const p = await page(vp);
  await p.goto(base + '/?mock#/');
  await wait(p, 900);
  await p.screenshot({ path: `${out}/${name}-home.png`, fullPage: true });
  // demo lesson: intro, first card, a quick check
  await p.goto(base + '/?mock#/demo/beginner'); await wait(p, 900);
  await p.screenshot({ path: `${out}/${name}-lesson-intro.png` });
  await p.keyboard.press('Enter'); await wait(p); // part 1 intro
  await p.keyboard.press('Enter'); await wait(p); // learn card
  await p.screenshot({ path: `${out}/${name}-lesson-learn.png` });
  await p.keyboard.press('Enter'); await wait(p);
  await p.keyboard.press('Enter'); await wait(p); // second learn → meaning
  await p.screenshot({ path: `${out}/${name}-lesson-meaning.png` });
  await p.keyboard.press('1'); await wait(p, 200);
  await p.keyboard.press('Enter'); await wait(p);
  await p.screenshot({ path: `${out}/${name}-lesson-feedback.png` });
  // sign in (mock) as admin and look around
  await p.goto(base + '/?mock#/login'); await wait(p, 700);
  await p.screenshot({ path: `${out}/${name}-login.png` });
  await p.fill('input[type=email]', 'admin@example.com');
  await p.fill('input[type=password]', 'password123');
  await p.click('form button[type=submit]'); await wait(p, 1200);
  await p.screenshot({ path: `${out}/${name}-learn.png`, fullPage: true });
  for (const r of ['culture', 'profile', 'support', 'about', 'leaderboard', 'admin', 'admin/placement', 'admin/characters', 'admin/users']) {
    await p.goto(base + '/?mock#/' + r); await wait(p, 900);
    await p.screenshot({ path: `${out}/${name}-${r.replace('/', '-')}.png`, fullPage: name === 'phone' ? false : true });
  }
  await p.context().close();
}
await browser.close();
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
