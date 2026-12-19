// "Your bánh mì": every finished topic adds one filling, and the streak decides how special it looks.
// Pictures are real photos only (no drawings).
import { getLang } from './i18n.js';

export const FILLINGS = [
  { key: 'pate', en: 'Pâté', vi: 'Pa-tê', color: '#8a4b2a' },
  { key: 'chalua', en: 'Pork roll', vi: 'Chả lụa', color: '#e9c9a8' },
  { key: 'xaxiu', en: 'Char siu', vi: 'Xá xíu', color: '#c0392b' },
  { key: 'dochua', en: 'Pickled carrot & daikon', vi: 'Đồ chua', color: '#f39c3d' },
  { key: 'dualeo', en: 'Cucumber', vi: 'Dưa leo', color: '#7fb069' },
  { key: 'ngo', en: 'Cilantro', vi: 'Ngò', color: '#2f8f5b' },
  { key: 'ot', en: 'Chilli', vi: 'Ớt', color: '#e0301e' },
  { key: 'hanhphi', en: 'Fried shallots', vi: 'Hành phi', color: '#b5762e' },
  { key: 'trung', en: 'Fried egg', vi: 'Trứng ốp la', color: '#f7c948' },
  { key: 'thitnuong', en: 'Grilled pork', vi: 'Thịt nướng', color: '#6b3a1f' },
  { key: 'bo', en: 'Butter', vi: 'Bơ', color: '#f8e6a0' },
  { key: 'xiDau', en: 'Soy sauce', vi: 'Xì dầu', color: '#3b2314' },
];

// Rare fillings: one more for every time someone supports the app.
export const SUPPORTER_FILLINGS = [
  { key: 'trungmuoi', en: 'Salted egg', vi: 'Trứng muối', color: '#f2a92b' },
  { key: 'chabong', en: 'Pork floss', vi: 'Chà bông', color: '#d9a066' },
  { key: 'phomai', en: 'Cheese', vi: 'Phô mai', color: '#ffd84d' },
  { key: 'botoi', en: 'Garlic butter', vi: 'Bơ tỏi', color: '#f6e7a6' },
  { key: 'xiumai', en: 'Meatballs', vi: 'Xíu mại', color: '#b5523b' },
  { key: 'gaxe', en: 'Shredded chicken', vi: 'Gà xé', color: '#e8c48c' },
  { key: 'camoi', en: 'Sardines', vi: 'Cá mòi', color: '#9c5a3c' },
  { key: 'chaca', en: 'Fish cake', vi: 'Chả cá', color: '#e6b07a' },
  { key: 'heoquay', en: 'Crispy pork', vi: 'Heo quay', color: '#c7722d' },
  { key: 'kimchi', en: 'Kimchi (fusion!)', vi: 'Kim chi (fusion!)', color: '#e2512f' },
];

export function fillingName(f) { return getLang() === 'vi' ? f.vi : f.en; }

/** Units (in course order) whose published lessons are all finished. */
export function finishedUnits(course, progressSet) {
  return course.filter((u) => u.lessons.length && u.lessons.every((l) => progressSet.has(l.id)));
}

/**
 * The learner's bánh mì: the real-photo logo with a fill meter for the fillings collected
 * (`count` of FILLINGS) and a golden glow plus ✨ when they have rare supporter fillings.
 */
export function banhMiPic(count, width = 260, supporter = 0, stage = 1) {
  const got = Math.max(0, Math.min(FILLINGS.length, count));
  const rare = Math.max(0, Math.min(SUPPORTER_FILLINGS.length, supporter));
  const pct = Math.round((got / FILLINGS.length) * 100);
  const fig = document.createElement('figure');
  fig.className = 'banhmi-photo stage-' + stage + (rare ? ' golden' : '');
  fig.style.width = width + 'px';
  const img = document.createElement('img');
  img.src = stagePhoto(stage);
  img.onerror = () => { img.onerror = null; img.src = MASCOT; };
  img.alt = `Bánh mì — ${got}/${FILLINGS.length}`;
  img.width = width; img.height = Math.round(width * 360 / 600);
  img.loading = 'lazy';
  fig.append(img);
  if (width >= 120) {
    const meter = document.createElement('div');
    meter.className = 'bm-meter';
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-valuemin', '0'); meter.setAttribute('aria-valuemax', String(FILLINGS.length)); meter.setAttribute('aria-valuenow', String(got));
    const bar = document.createElement('span'); bar.style.width = pct + '%';
    meter.append(bar);
    fig.append(meter);
  }
  if (rare) { const s = document.createElement('span'); s.className = 'bm-sparkle'; s.textContent = '✨'; fig.append(s); }
  return fig;
}

/** The mascot photo. Real photos for each streak stage can be added to STAGE_PHOTOS later. */
export const MASCOT = 'img/logo-mark.webp';
// e.g. { 3: 'img/stages/stage-3.webp' } — a stage without its own photo uses MASCOT.
export const STAGE_PHOTOS = {};
export function stagePhoto(n) { return STAGE_PHOTOS[n] || MASCOT; }

/** The bánh mì grows more complete as the learner keeps a daily streak. */
export const STAGES = [
  { n: 1, day: 0, en: 'A simple bánh mì', vi: 'Ổ bánh mì giản dị' },
  { n: 2, day: 3, en: 'Fresh herbs and pickles', vi: 'Thêm rau thơm và đồ chua' },
  { n: 3, day: 7, en: 'A full bánh mì', vi: 'Ổ bánh mì đầy đủ nhân' },
  { n: 4, day: 14, en: 'Wrapped in bakery paper', vi: 'Gói giấy tiệm bánh' },
  { n: 5, day: 30, en: 'The celebration bánh mì', vi: 'Ổ bánh mì ăn mừng' },
];
export function stageFor(streak) {
  const s = Math.max(0, streak || 0);
  let cur = STAGES[0];
  for (const st of STAGES) if (s >= st.day) cur = st;
  const next = STAGES.find((st) => st.day > s) || null;
  return { ...cur, next };
}

/** The mascot photo with a mood: idle, greet, happy, support, celebrate. */
export function mascotImg(mood = 'idle', stage = 1, width = 76) {
  const img = document.createElement('img');
  img.className = 'mascot-img mood-' + mood;
  img.src = stagePhoto(stage);
  img.onerror = () => { img.onerror = null; img.src = MASCOT; };
  img.alt = '';
  img.width = width; img.height = Math.round(width * 360 / 600);
  img.style.width = width + 'px';
  return img;
}

/** A small burst of toasted crumbs and sparkles around `child` (for celebrations). */
export function burst(child, count = 14) {
  const wrap = document.createElement('span');
  wrap.className = 'burst';
  wrap.append(child);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const sparkle = i % 4 === 0;
    if (sparkle) { p.className = 's'; p.textContent = '✨'; }
    const ang = (i / count) * Math.PI * 2 + Math.random() * .4;
    const dist = 70 + Math.random() * 60;
    p.style.setProperty('--x', Math.round(Math.cos(ang) * dist * 1.4) + 'px');
    p.style.setProperty('--y', Math.round(Math.sin(ang) * dist) + 'px');
    p.style.setProperty('--r', Math.round(Math.random() * 360) + 'deg');
    p.style.setProperty('--d', Math.round(120 + Math.random() * 160) + 'ms');
    wrap.append(p);
  }
  return wrap;
}

/** Count a number up from 0 (respects reduced motion). */
export function countUp(el, to, { prefix = '', ms = 700 } = {}) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !to) { el.textContent = prefix + to; return; }
  const t0 = performance.now();
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = prefix + Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  el.textContent = prefix + '0';
  requestAnimationFrame(tick);
}
