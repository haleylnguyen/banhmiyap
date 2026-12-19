// "Your bánh mì": every finished topic adds one filling, and the streak decides how special it looks.
// Pictures are real photos only (no drawings).
import { getLang } from './i18n.js';

// Order = the order they are added to the bread (each finished topic adds the next one), so the photo for
// "n fillings" always shows exactly the first n of them.
export const FILLINGS = [
  { key: 'dochua', en: 'Pickled carrot & daikon', vi: 'Đồ chua', color: '#f39c3d' },
  { key: 'dualeo', en: 'Cucumber', vi: 'Dưa leo', color: '#7fb069' },
  { key: 'ngo', en: 'Cilantro', vi: 'Ngò', color: '#2f8f5b' },
  { key: 'ot', en: 'Chili', vi: 'Ớt', color: '#e0301e' },
  { key: 'pate', en: 'Pâté', vi: 'Pa-tê', color: '#8a4b2a' },
  { key: 'chalua', en: 'Pork roll', vi: 'Chả lụa', color: '#e9c9a8' },
  { key: 'xaxiu', en: 'Char siu', vi: 'Xá xíu', color: '#c0392b' },
  { key: 'thitnuong', en: 'Grilled pork', vi: 'Thịt nướng', color: '#6b3a1f' },
  { key: 'hanhphi', en: 'Fried shallots', vi: 'Hành phi', color: '#b5762e' },
  { key: 'bo', en: 'Butter', vi: 'Bơ', color: '#f8e6a0' },
  { key: 'xiDau', en: 'Soy sauce', vi: 'Xì dầu', color: '#3b2314' },
  { key: 'trung', en: 'Fried egg', vi: 'Trứng ốp la', color: '#f7c948' },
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

/** A sweet line about the bánh mì as it is now (index = number of fillings). */
export const BM_LINES = [
  { en: 'Here\'s your warm bánh mì, fresh from the oven! Thank you for loving Vietnamese bánh mì and being here with me 💛', vi: 'Ổ bánh mì nóng hổi mới ra lò của bạn đây rồi nè! Cảm ơn bạn đã thương bánh mì Việt Nam và ở đây với mình 💛' },
  { en: 'A little pickled carrot and daikon — sweet, tangy and crunchy, just like your first steps 🥕', vi: 'Thêm chút đồ chua chua ngọt giòn giòn, y như những bước đầu tiên của bạn 🥕' },
  { en: 'Cool, fresh cucumber joins in. Your bánh mì is getting crunchier, and so is your Vietnamese 🥒', vi: 'Dưa leo mát rượi vào rồi nè. Ổ bánh mì giòn hơn, tiếng Việt của bạn cũng vậy đó 🥒' },
  { en: 'A sprig of cilantro for a fresh, fragrant touch. It smells so good already 🌿', vi: 'Thêm nhánh ngò thơm thơm nè. Mới ngửi thôi là thấy ngon rồi 🌿' },
  { en: 'A slice of chili for a little kick — you\'re getting bolder every day 🌶️', vi: 'Một lát ớt cay cay cho thêm hăng hái — bạn mỗi ngày một dạn dĩ hơn rồi đó 🌶️' },
  { en: 'Smooth, rich pâté — now it\'s starting to taste like the real thing 😋', vi: 'Pa-tê béo ngậy đây rồi — giờ mới thấy đúng vị bánh mì nè 😋' },
  { en: 'Silky slices of pork roll, tucked in with care. Look how far you\'ve come 💛', vi: 'Vài lát chả lụa mềm mịn, xếp vào thật khéo. Nhìn xem bạn đã đi xa cỡ nào rồi 💛' },
  { en: 'Sweet, glossy char siu — a little treat for all your hard work 🥰', vi: 'Xá xíu ngọt ngọt bóng bẩy — món quà nhỏ cho bao công sức của bạn 🥰' },
  { en: 'Smoky grilled pork, right off the charcoal. Can you smell it? 🔥', vi: 'Thịt nướng thơm lừng vừa rời bếp than. Ngửi thấy chưa nè? 🔥' },
  { en: 'A sprinkle of crispy fried shallots — little things make it special ✨', vi: 'Rắc chút hành phi giòn rụm — những điều nhỏ xíu làm nên sự đặc biệt ✨' },
  { en: 'A swipe of creamy butter. Everything is coming together so nicely 🧈', vi: 'Quệt thêm lớp bơ béo thơm. Mọi thứ hòa quyện ngon lành quá trời 🧈' },
  { en: 'A few drops of soy sauce — the little secret that makes it taste like home 🥢', vi: 'Vài giọt xì dầu — bí quyết nhỏ cho đúng vị quê nhà 🥢' },
  { en: 'A sunny fried egg on top — your bánh mì is complete! I\'m so proud of you 🥚💛', vi: 'Thêm trứng ốp la vàng ươm — ổ bánh mì đầy đủ rồi nè! Mình tự hào về bạn lắm 🥚💛' },
];
export const BM_RARE_LINE = { en: 'And a rare topping from me, to say thank you ✨', vi: 'Kèm thêm nhân hiếm mình tặng để cảm ơn bạn ✨' };
export function bmLine(count) { return BM_LINES[Math.max(0, Math.min(FILLINGS.length, count || 0))]; }

/** Real photos: one per number of fillings (0 = plain loaf … 12 = everything) and one cut-out per rare topping. */
export function levelPhoto(n) { return `img/banhmi/level-${Math.max(0, Math.min(FILLINGS.length, n || 0))}.webp`; }
export function rarePhoto(key) { return `img/banhmi/rare-${key}.webp`; }

/**
 * The learner's bánh mì: the real photo for the fillings collected (`count` of FILLINGS), the rare
 * supporter toppings (a thank-you from Haley, `rareN`), a fill meter, and a frame that gets fancier with the streak (`stage`).
 */
export function banhMiPic(count, width = 260, rareN = 0, stage = 1) {
  const got = Math.max(0, Math.min(FILLINGS.length, count));
  const rare = Math.max(0, Math.min(SUPPORTER_FILLINGS.length, rareN));
  const pct = Math.round((got / FILLINGS.length) * 100);
  const fig = document.createElement('figure');
  fig.className = 'banhmi-photo stage-' + stage + (rare ? ' golden' : '');
  fig.style.width = width + 'px';
  const img = document.createElement('img');
  img.src = levelPhoto(got);
  img.onerror = () => { img.onerror = null; img.src = MASCOT; };
  img.alt = `Bánh mì — ${got}/${FILLINGS.length}`;
  img.width = width; img.height = Math.round(width * 3 / 5);
  img.loading = 'lazy';
  fig.append(img);
  if (rare) {
    const row = document.createElement('div');
    row.className = 'bm-rare';
    for (const f of SUPPORTER_FILLINGS.slice(0, rare)) {
      const t = document.createElement('img');
      t.src = rarePhoto(f.key); t.alt = ''; t.title = fillingName(f); t.loading = 'lazy';
      t.onerror = () => t.remove();
      row.append(t);
    }
    fig.append(row);
  }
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

/** The mascot is the logo photo. */
export const MASCOT = 'img/logo-mark.webp';
export function stagePhoto() { return MASCOT; }

/** The daily streak decides how the bánh mì is served (the frame around the photo), not what is inside. */
export const STAGES = [
  { n: 1, day: 0, en: 'Fresh from the oven', vi: 'Mới ra lò' },
  { n: 2, day: 3, en: 'Warm and crispy', vi: 'Nóng giòn' },
  { n: 3, day: 7, en: 'With a bakery sticker', vi: 'Có tem tiệm bánh' },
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
