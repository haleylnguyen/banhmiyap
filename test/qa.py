"""QA pass over the preview (?mock): every page, every lesson, the demo and the placement test, on a
phone and a desktop viewport. Reports stray null/undefined/NaN text, page errors, horizontal overflow,
broken images and tiny tap targets.

Run:  node test/serve.mjs 8787 &   then   python3 test/qa.py [base_url]
"""
import asyncio
import json
import sys
from pathlib import Path

from playwright.async_api import async_playwright

ARGS = dict(a.split("=", 1) for a in sys.argv[1:] if "=" in a)
BASE = ARGS.get("base", "http://localhost:8787/")
ONLY = ARGS.get("only", "all")
USER = ARGS.get("user", "learner@example.com")  # central@… or south@… sign in with that accent (preview only)
ROOT = Path(__file__).resolve().parents[1]
COURSE = json.loads((ROOT / "content" / "course.json").read_text(encoding="utf-8"))
LESSONS = [l["key"] for u in COURSE["units"] for l in u["lessons"]]
if ARGS.get("keys"):
    LESSONS = ARGS["keys"].split(",")

CHECK = """() => {
  const txt = document.body.innerText;
  const bad = [...new Set([...(txt.match(/\\b(null|undefined|NaN)\\b|\\[object Object\\]/g) || []), ...(txt.match(/\\b[a-z]{2,}(?:_[a-z0-9]{2,})+\\b/g) || [])])];
  const W = document.documentElement.clientWidth;
  const overflow = document.documentElement.scrollWidth > W + 1;
  const wide = overflow ? [...document.querySelectorAll('body *')].filter((e) => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.right > W + 1 && getComputedStyle(e).position !== 'fixed'; })
    .slice(0, 4).map((e) => e.tagName.toLowerCase() + '.' + [...e.classList].join('.')) : [];
  const brokenImg = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src'));
  const tiny = [...document.querySelectorAll('button, a.btn, .choice, .tile, input, select')].filter((e) => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 30 || r.width < 30) && e.type !== 'checkbox' && e.type !== 'radio'; })
    .slice(0, 4).map((e) => (e.tagName.toLowerCase() + ':' + (e.textContent || e.placeholder || e.name || '').trim().slice(0, 18)));
  // text cut off inside its own box (e.g. labels clipped by a fixed height)
  const clipped = [...document.querySelectorAll('button, .btn, .chip, .tag, h1, h2, h3, p, li')].filter((e) => {
      const cs = getComputedStyle(e); return e.offsetParent && (cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 2; })
    .slice(0, 4).map((e) => e.tagName.toLowerCase() + ':' + e.textContent.trim().slice(0, 24));
  return { bad, overflow, wide, brokenImg, tiny, clipped };
}"""

issues = []


def note(where, res, errors):
    probs = {k: v for k, v in res.items() if v and k != "overflow"}
    if res.get("overflow"):
        probs["overflow"] = res.get("wide") or True
    probs.pop("wide", None)
    if errors:
        probs["errors"] = list(dict.fromkeys(errors))
        errors.clear()
    if probs:
        issues.append((where, probs))


async def check(page, where, errors):
    await page.wait_for_timeout(250)
    note(where, await page.evaluate(CHECK), errors)


async def play(page, where, errors, max_steps=700):
    """Answer every screen of a lesson / placement test until the results appear."""
    seen = set()
    for step in range(max_steps):
        kind = await page.evaluate("""() => {
          const st = document.querySelector('.stage');
          if (!st) return document.querySelector('.results') ? 'results' : 'none';
          if (st.querySelector('.results')) return 'results';
          if (st.querySelector('.part-intro')) return 'part';
          if (st.querySelector('.culture-reveal')) return 'card';
          if (st.querySelector('.intro')) return 'intro';
          return (st.className.match(/kind-(\\w+)/) || [])[1] || 'unknown';
        }""")
        key = f"{where}:{kind}"
        if kind not in seen or kind in ("roleplay", "dialogue"):
            seen.add(kind)
            await check(page, key, errors)
        if kind in ("results", "none"):
            await check(page, key, errors)
            return step, seen
        # answer: first enabled choice, a few word tiles, then the main button (plain DOM clicks: no waiting)
        await page.evaluate("""() => { const c = document.querySelector('.choice:not(:disabled)'); if (c) c.click(); }""")
        await page.wait_for_timeout(60)
        await page.evaluate("""() => { [...document.querySelectorAll('.tiles.bank .tile:not(:disabled)')].slice(0, 6).forEach((t) => t.click()); }""")
        if kind == "roleplay":
            await check(page, key + "-after", errors)
        await page.evaluate("""() => { const b = document.querySelector('.player-foot .btn.big:not([disabled])'); if (b) b.click(); }""")
        await page.wait_for_timeout(70)
    issues.append((where, {"stuck": f"no results after {max_steps} steps", "kinds": sorted(seen), "last": kind}))
    return max_steps, seen


async def run(width, height, label):
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": width, "height": height})
        page = await ctx.new_page()
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "favicon" not in m.text and "audio" not in m.text.lower() else None)

        async def visit(route, name=None):
            await page.goto(BASE + "?mock" + route)
            await page.wait_for_timeout(700)
            await check(page, f"{label} {name or route}", errors)

        if ONLY in ("all", "pages"):
          await visitor_part(page, label, errors, visit)
        await learner_part(page, label, errors, visit)
        await browser.close()


async def visitor_part(page, label, errors, visit):
        # Visitor
        for r in ["#/", "#/about", "#/support", "#/mailbox", "#/mailbox/lesson/Lesson%20A1-1.1", "#/login", "#/signup", "#/game/accent", "#/sounds"]:
            await visit(r)
        await page.goto(BASE + "privacy.html"); await check(page, f"{label} privacy", errors)
        # The first trial lesson asks for an accent: check the pop-up, then skip it (an accent is picked at random).
        await page.goto(BASE + "?mock#/"); await page.wait_for_timeout(600)
        await page.evaluate("localStorage.removeItem('bmy.region')")
        await page.goto(BASE + "?mock#/demo/beginner"); await page.wait_for_timeout(700)
        await check(page, f"{label} accent pop-up", errors)
        await page.click(".accent-modal .btn.ghost"); await page.wait_for_timeout(300)
        for which in ("beginner", "advanced"):
            await page.goto(BASE + "?mock#/demo/" + which); await page.wait_for_timeout(700)
            await play(page, f"{label} demo/{which}", errors)
        await page.goto(BASE + "?mock#/placement"); await page.wait_for_timeout(700)
        await play(page, f"{label} placement", errors)

        # Sign-up form: mismatch, bad username, username account, duplicate
        await page.goto(BASE + "?mock#/signup"); await page.wait_for_timeout(600)
        async def signup(name, who, p1, p2):
            await page.fill("input[autocomplete=name]", name); await page.fill("input[autocomplete=username]", who)
            pws = await page.query_selector_all("input[autocomplete=new-password]")
            await pws[0].fill(p1); await pws[1].fill(p2)
            await page.click("form button[type=submit]"); await page.wait_for_timeout(700)
            return (await page.inner_text("p.error")) if await page.query_selector("p.error") else ""
        e1 = await signup("Test", "testuser", "password123", "password124")
        e2 = await signup("Test", "a b", "password123", "password123")
        # eye buttons: two on sign-up
        eyes = len(await page.query_selector_all(".pw-toggle"))
        e3 = await signup("Test", "testuser", "password123", "password123")
        landed = page.url.split("#")[-1]
        await page.goto(BASE + "?mock#/profile"); await page.wait_for_timeout(600)
        await page.click("button.btn.ghost:has-text('Sign out')"); await page.wait_for_timeout(600)
        await page.goto(BASE + "?mock#/signup"); await page.wait_for_timeout(600)
        e4 = await signup("Test", "TestUser", "password123", "password123")
        await check(page, f"{label} signup duplicate", errors)
        print(label, "signup checks:", json.dumps({"mismatch": e1, "bad_username": e2, "eyes": eyes, "ok_landed": landed, "dup": e4}, ensure_ascii=False), flush=True)

async def learner_part(page, label, errors, visit):
        # Learner
        await page.goto(BASE + "?mock#/login"); await page.wait_for_timeout(600)
        await page.fill("input[autocomplete=username]", USER); await page.fill("input[autocomplete=current-password]", "password123")
        await page.click("form button[type=submit]"); await page.wait_for_timeout(1000)
        if ONLY in ("all", "pages"):
            for r in ["#/learn", "#/culture", "#/leaderboard", "#/profile", "#/game/accent"]:
                await visit(r)
        if ONLY == "pages":
            await admin_part(page, label, errors, visit)
            return
        for key in (LESSONS if label == "phone" else LESSONS[:1] + LESSONS[-1:]):
            await page.goto("about:blank")  # a fresh load, so a finished lesson's screen never lingers
            await page.goto(BASE + f"?mock#/lesson/l-{key}"); await page.wait_for_timeout(600)
            steps, kinds = await play(page, f"{label} lesson {key}", errors)
            print(label, key, steps, "steps", flush=True)
        for r in ["#/learn", "#/profile", "#/culture"]:
            await visit(r, r + " (after lessons)")
        if ONLY == "lessons":
            return
        # Vietnamese interface
        await page.evaluate("localStorage.setItem('bmy.lang','vi')")
        for r in ["#/learn", "#/about", "#/support", "#/profile"]:
            await visit(r, r + " (vi)")
        await page.evaluate("localStorage.setItem('bmy.lang','en')")

        await admin_part(page, label, errors, visit)


async def admin_part(page, label, errors, visit):
        # Admin
        await page.goto(BASE + "?mock#/profile"); await page.wait_for_timeout(600)
        await page.click("button.btn.ghost:has-text('Sign out')"); await page.wait_for_timeout(600)
        await page.goto(BASE + "?mock#/login"); await page.wait_for_timeout(600)
        await page.fill("input[autocomplete=username]", "admin@example.com"); await page.fill("input[autocomplete=current-password]", "password123")
        await page.click("form button[type=submit]"); await page.wait_for_timeout(1000)
        for t in ["overview", "content", "lesson/l-greetings", "placement", "characters", "voices", "badges", "mailbox", "settings", "users"]:
            await visit("#/admin/" + t)


async def main():
    await run(390, 844, "phone")
    if ONLY != "lessons":
        await run(1280, 860, "desktop")
    if not issues:
        print("QA: no issues found")
    for where, probs in issues:
        print(where, json.dumps(probs, ensure_ascii=False))
    print(f"\n{len(issues)} screens with issues")


asyncio.run(main())
