// Voices: every clip is a VieNeu-TTS recording made ahead of time (scripts/voices/generate.py)
// and served from /audio/<key>.mp3. The key depends only on the voice and the text, so the
// browser and the generator agree without talking to each other:
//   key = first 16 hex chars of SHA-1("v1|" + voiceName + "|" + text.normalize('NFC').trim())

export const REGIONS = ['north', 'central', 'south'];

/** Region text: a plain string, or {north, central, south} (missing regions fall back to north). */
export function rtext(value, region) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  return value[region] || value.north || value.south || value.central || '';
}

/** Which Vietnamese lines of an exercise are spoken aloud, and by whom (same rules as generate.py). */
export function spokenLines(ex) {
  const d = ex.data || {};
  const best = (opts) => opts.reduce((b, o, i) => ((o.face ?? 0) > (opts[b].face ?? 0) ? i : b), 0);
  switch (ex.kind) {
    case 'learn': case 'meaning': case 'build': case 'speak': case 'comprehension':
      return d.vi !== undefined ? [{ value: d.vi, speaker: d.speaker }] : [];
    case 'dialogue': return (d.lines || []).map((l) => ({ value: l.vi, speaker: l.speaker }));
    case 'pick_vi': case 'listen':
      return Array.isArray(d.options) && d.options[d.answer] !== undefined ? [{ value: d.options[d.answer], speaker: d.speaker }] : [];
    case 'roleplay':
      return (d.turns || []).flatMap((turn) => [
        turn.npc && turn.npc.vi !== undefined ? { value: turn.npc.vi, speaker: turn.npc.speaker } : null,
        turn.options && turn.options.length ? { value: turn.options[best(turn.options)].vi, speaker: d.me } : null,
      ].filter(Boolean));
    default: return [];
  }
}
export function bestOption(opts) { return opts.reduce((b, o, i) => ((o.face ?? 0) > (opts[b].face ?? 0) ? i : b), 0); }

export function voiceFor(characters, speaker, region) {
  const c = characters.find((x) => x.key === speaker) || characters[0];
  return c ? (c.voices || {})[region] || '' : '';
}

async function sha1hex(s) {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}
export async function clipKey(voice, text) {
  return (await sha1hex('v1|' + voice + '|' + String(text).normalize('NFC').trim())).slice(0, 16);
}

let manifest = null;
async function loadManifest() {
  if (manifest) return manifest;
  try {
    const r = await fetch('audio/manifest.json', { cache: 'no-cache' });
    manifest = new Set(r.ok ? (await r.json()).keys || [] : []);
  } catch { manifest = new Set(); }
  return manifest;
}
export async function availableKeys() { return loadManifest(); }

/** Returns the clip URL, or null when that line has not been recorded yet. */
export async function clipUrl(voice, text) {
  if (!voice || !text) return null;
  const [m, key] = await Promise.all([loadManifest(), clipKey(voice, text)]);
  return m.has(key) ? `audio/${key}.mp3` : null;
}

let current = null;
export function play(url, button) {
  if (!url) return;
  if (current) { current.pause(); current = null; }
  const a = new Audio(url);
  current = a;
  if (button) {
    button.classList.add('playing');
    const off = () => button.classList.remove('playing');
    a.addEventListener('ended', off); a.addEventListener('pause', off); a.addEventListener('error', off);
  }
  a.play().catch(() => { if (button) button.classList.remove('playing'); });
  return a;
}
export function stop() { if (current) { current.pause(); current = null; } }
