#!/usr/bin/env python3
"""Records every spoken line of Bánh Mì Yap with VieNeu-TTS (free, Apache-2.0) and saves the
clips as public/audio/<key>.mp3, plus public/audio/manifest.json listing what exists.

Same rules as public/js/audio.js:
  key = first 16 hex chars of SHA-1("v1|" + voice + "|" + NFC(text).strip())
  voice = the character's VieNeu voice for that region (characters.voices.north/central/south)

Where the lines come from:
  * the live database with SUPABASE_SECRET_KEY (GitHub secret): every lesson, drafts included;
  * else the live database with the public key in public/config.js: published lessons;
  * else content/course.json (the starter course).

Usage:
  python scripts/voices/generate.py --plan            # count missing clips, change nothing
  python scripts/voices/generate.py --max 1500        # record up to 1500 missing clips
  python scripts/voices/generate.py --max 1500 --prune  # also delete clips nothing uses any more
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / "public" / "audio"
MANIFEST = AUDIO / "manifest.json"
REGIONS = ("north", "central", "south")


def rtext(value, region):
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    return value.get(region) or value.get("north") or value.get("south") or value.get("central") or ""


def best_option(options):
    best = 0
    for i, o in enumerate(options):
        if (o.get("face") or 0) > (options[best].get("face") or 0):
            best = i
    return best


def spoken_lines(kind, d):
    """(value, speaker) pairs spoken aloud in one exercise — mirrors spokenLines() in audio.js."""
    d = d or {}
    if kind in ("learn", "meaning", "build", "speak", "comprehension"):
        return [(d["vi"], d.get("speaker"))] if d.get("vi") is not None else []
    if kind == "dialogue":
        return [(l.get("vi"), l.get("speaker")) for l in d.get("lines") or []]
    if kind in ("pick_vi", "listen"):
        opts, ans = d.get("options") or [], d.get("answer", 0)
        return [(opts[ans], d.get("speaker"))] if 0 <= ans < len(opts) else []
    if kind == "roleplay":
        out = []
        for turn in d.get("turns") or []:
            if turn.get("npc", {}).get("vi") is not None:
                out.append((turn["npc"]["vi"], turn["npc"].get("speaker")))
            if turn.get("options"):
                out.append((turn["options"][best_option(turn["options"])]["vi"], d.get("me")))
        return out
    return []


def clip_key(voice, text):
    raw = "v1|" + voice + "|" + unicodedata.normalize("NFC", str(text)).strip()
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:16]


def fetch(url, key, path):
    headers = {"apikey": key, "Accept": "application/json"}
    if key.startswith("eyJ"):  # legacy JWT-style service_role key
        headers["Authorization"] = "Bearer " + key
    req = urllib.request.Request(url.rstrip("/") + "/rest/v1/" + path, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def clean_key(raw):
    """Return the usable key from what was pasted into the GitHub secret, or "" if it is unusable.

    People sometimes paste the key twice, or with a label or a line break around it. Keep the one
    piece that looks like a Supabase key; never print the key itself."""
    raw = raw.strip()
    if not raw:
        return ""
    if not raw.isascii():
        print("::warning::SUPABASE_SECRET_KEY contains dots or other special characters, so it is probably the hidden "
              "(masked) copy; ignoring it.")
        return ""
    parts = raw.split()
    keys = [p for p in parts if p.startswith("sb_secret_") or p.startswith("eyJ")]
    if keys:
        if len(parts) > 1:
            print(f"Note: the secret had {len(parts)} pieces; using the one that looks like a Supabase secret key.")
        return keys[0]
    if len(parts) == 1:
        return parts[0]
    print(f"::warning::SUPABASE_SECRET_KEY has {len(parts)} pieces and none starts with sb_secret_; ignoring it.")
    return ""


def public_config():
    """The project URL and publishable key from public/config.js (both are public by design)."""
    try:
        text = (ROOT / "public" / "config.js").read_text(encoding="utf-8")
    except OSError:
        return "", ""
    url = re.search(r"supabaseUrl:\s*'([^']+)'", text)
    key = re.search(r"supabaseKey:\s*'([^']+)'", text)
    url, key = (url.group(1) if url else ""), (key.group(1) if key else "")
    if "YOUR-" in url or "YOUR-" in key:
        return "", ""
    return url, key


def fetch_all(url, key, path, page=1000):
    """Supabase returns at most 1,000 rows per request, so read the table page by page."""
    rows, offset = [], 0
    while True:
        chunk = fetch(url, key, f"{path}&order=id&limit={page}&offset={offset}")
        rows += chunk
        if len(chunk) < page:
            return rows
        offset += page


def read_db(url, key):
    chars = fetch(url, key, "characters?select=key,voices,position&order=position")
    rows = fetch_all(url, key, "exercises?select=kind,data") + fetch_all(url, key, "placement_questions?select=kind,data")
    print(f"Read {len(rows)} exercises and placement questions", flush=True)
    return chars, [(r["kind"], r["data"]) for r in rows]


def load_source():
    """Returns (characters, rows, from_db, sees_drafts).

    The secret key sees every lesson, drafts included. Without it (or if Supabase refuses it) the
    public key from config.js is used: it sees the published lessons, which is all learners hear."""
    pub_url, pub_key = public_config()
    url = (os.environ.get("SUPABASE_URL") or "").strip() or pub_url
    secret = clean_key(os.environ.get("SUPABASE_SECRET_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or "")
    if url and secret:
        try:
            chars, rows = read_db(url, secret)
            print(f"Source: database, all lessons ({len(rows)} exercises and placement questions)")
            return chars, rows, True, True
        except urllib.error.HTTPError as e:
            if e.code not in (401, 403):
                raise
            print(f"::warning::Supabase refused SUPABASE_SECRET_KEY ({e.code}); using the public key instead "
                  "(published lessons only). To include drafts, copy the secret key again with the copy button in "
                  "Supabase -> Project Settings -> API Keys and update the GitHub secret.")
    if pub_url and pub_key:
        chars, rows = read_db(pub_url, pub_key)
        print(f"Source: database, published lessons ({len(rows)} exercises and placement questions)")
        return chars, rows, True, False
    course = json.loads((ROOT / "content" / "course.json").read_text(encoding="utf-8"))
    rows = [(e["kind"], e["data"]) for u in course["units"] for l in u["lessons"] for e in l["exercises"]]
    rows += [(q["kind"], q["data"]) for qs in (course.get("placement") or {}).values() for q in qs]
    print(f"Source: content/course.json ({len(rows)} exercises and placement questions)")
    return course["characters"], rows, False, False


# Lines outside the lessons that still need a voice: the landing page's welcome in each region's own words
# (keep in step with WELCOME in public/js/app.js). Lan reads them.
LANDING_LINES = [("speak", {"speaker": "lan", "vi": {
    "north": "Chào bạn nhé! Vui quá vì bạn đã ghé tiệm bánh mì của mình. Mời bạn xem thực đơn hôm nay nhé!",
    "central": "Chào bạn nghe! Mừng chi lạ khi bạn ghé tiệm bánh mì của mình. Mời bạn coi thực đơn bữa ni nghe!",
    "south": "Chào bạn nha! Vui dữ lắm khi bạn ghé tiệm bánh mì của mình. Mời bạn coi thực đơn bữa nay nha!",
}})]


# A short silence before every clip, so speakers and headphones that wake up late do not swallow the first sound.
LEAD_MS = 250


def pad_old_clips():
    """Clips recorded before LEAD_MS existed start right away: give them the same lead-in once (the manifest remembers)."""
    try:
        done = json.loads(MANIFEST.read_text(encoding="utf-8")).get("lead_ms") == LEAD_MS
    except (OSError, ValueError):
        done = False
    old = sorted(AUDIO.glob("*.mp3"))
    if done or not old:
        return
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg is needed to make MP3 files.")
    print(f"Adding a {LEAD_MS} ms lead-in to {len(old)} older clips…", flush=True)
    for i, p in enumerate(old, 1):
        tmp = p.with_suffix(".tmp.mp3")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(p), "-af", f"adelay={LEAD_MS}:all=1",
                        "-ac", "1", "-ar", "24000", "-b:a", "48k", str(tmp)], check=True)
        tmp.replace(p)
        if i % 500 == 0:
            print(f"  … {i} clips", flush=True)
    keys = sorted(p.stem for p in AUDIO.glob("*.mp3"))
    MANIFEST.write_text(json.dumps({"v": 2, "lead_ms": LEAD_MS, "keys": keys}, separators=(",", ":")), encoding="utf-8")


def sound_chart_lines():
    """The example words of the sounds & tones chart (public/sounds.json), read by Lan in each region's voice."""
    try:
        chart = json.loads((ROOT / "public" / "sounds.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    return [("speak", {"speaker": "lan", "vi": item["word"]}) for group in chart.values() for item in group]


def needed_clips(chars, rows):
    by_key = {c["key"]: c for c in chars}
    first = chars[0] if chars else None
    need = {}
    for kind, d in rows:
        for value, speaker in spoken_lines(kind, d):
            ch = by_key.get(speaker) or first
            if not ch:
                continue
            for region in REGIONS:
                voice = (ch.get("voices") or {}).get(region)
                text = rtext(value, region).strip()
                if voice and text:
                    need.setdefault(clip_key(voice, text), (voice, text))
    return need


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", action="store_true", help="only count missing clips")
    ap.add_argument("--max", type=int, default=1500, help="record at most this many clips in one run")
    ap.add_argument("--prune", action="store_true", help="delete clips that no line uses any more")
    args = ap.parse_args()

    chars, rows, from_db, sees_drafts = load_source()
    need = needed_clips(chars, rows + LANDING_LINES + sound_chart_lines())
    AUDIO.mkdir(parents=True, exist_ok=True)
    have = {p.stem for p in AUDIO.glob("*.mp3")}
    missing = [(k, v) for k, v in need.items() if k not in have]
    print(f"Clips needed: {len(need)} · recorded: {len(need) - len(missing)} · missing: {len(missing)}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"missing={len(missing)}\n")
    if args.plan:
        return

    pad_old_clips()

    made = 0
    if missing:
        if not shutil.which("ffmpeg"):
            sys.exit("ffmpeg is needed to make MP3 files.")
        from vieneu import Vieneu  # installed only when there is something to record

        tts = Vieneu()
        known = {name for _label, name in tts.list_preset_voices()}
        tmp = Path(tempfile.mkdtemp())
        for key, (voice, text) in missing[: args.max]:
            if known and voice not in known:
                print(f"  ! unknown VieNeu voice '{voice}' — skipped: {text}")
                continue
            wav = tmp / f"{key}.wav"
            try:
                audio = tts.infer(text, voice=voice)
                tts.save(audio, str(wav))
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", f"adelay={LEAD_MS}:all=1",
                                "-ac", "1", "-ar", "24000", "-b:a", "48k", str(AUDIO / f"{key}.mp3")], check=True)
                made += 1
                if made % 25 == 0:
                    print(f"  … {made} clips recorded")
            except Exception as e:  # keep going: one odd sentence must not stop the whole run
                print(f"  ! failed ({voice}): {text} — {e}")
            finally:
                wav.unlink(missing_ok=True)
        print(f"Recorded {made} new clips.")

    if args.prune and from_db and sees_drafts:  # the public key cannot see drafts, so never prune with it
        removed = 0
        for p in AUDIO.glob("*.mp3"):
            if p.stem not in need:
                p.unlink()
                removed += 1
        print(f"Removed {removed} clips that are no longer used.")

    keys = sorted(p.stem for p in AUDIO.glob("*.mp3"))
    MANIFEST.write_text(json.dumps({"v": 2, "lead_ms": LEAD_MS, "keys": keys}, separators=(",", ":")), encoding="utf-8")
    print(f"Manifest: {len(keys)} clips.")


if __name__ == "__main__":
    main()
