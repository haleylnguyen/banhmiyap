// Bánh Mì Yap — app shell, routing and learner screens. Every label is bilingual (English + Vietnamese).
import { api, init, isConfigured } from './api.js';
import { h, clear, put, toast, todayLocal, confirmBox, ring, shuffle, busy, session as ss, loginName, USER_DOMAIN, passwordField } from './ui.js';
import { t, b, bie, trb, tr, getLang, setLang } from './i18n.js';
import { runLesson, runPlacement } from './player.js';
import { REGIONS, rtext, spokenLines, voiceFor, clipUrl, play, stop } from './audio.js';
import { FILLINGS, SUPPORTER_FILLINGS, fillingName, finishedUnits, banhMiPic, stageFor, STAGES, mascotImg, burst, levelPhoto, rarePhoto, MASCOT, bmLine, BM_RARE_LINE } from './banhmi.js';

const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
// A0 is the Starter level ("Làm quen") for people who have never heard Vietnamese.
const lvName = (lv) => (lv === 'A0' ? b('starter') : lv);
const lvEn = (lv) => (lv === 'A0' ? 'Starter' : lv), lvVi = (lv) => (lv === 'A0' ? 'Làm quen' : lv);
const LESSONS_PER_LEVEL = { A0: 6, A1: 10, A2: 12, B1: 12, B2: 12, C1: 12, C2: 12 };
const AVATARS = ['🥖', '🍜', '☕', '🌶️', '🥢', '🐉', '🪷', '🛵', '🏮', '🍵', '🥥', '🐃'];
const SUPPORTER_AVATARS = ['👑', '🧑‍🍳', '🌟', '🦄'];

const state = {
  session: null, profile: null, settings: {}, characters: [], course: null,
  progress: new Map(), myBadges: [], allBadges: [], week: [], player: null,
};
const app = document.getElementById('app');

// ---------------------------------------------------------------- helpers
const signedIn = () => !!(state.session && state.profile);
const isAdmin = () => signedIn() && state.profile.role === 'admin' && !state.profile.banned;
const vi = () => getLang() === 'vi';
function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } }
function read(k) { try { return localStorage.getItem(k); } catch { return null; } }
function region() { return state.profile ? state.profile.region : (read('bmy.region') || 'north'); }
function chosenRegion() { return REGIONS.includes(read('bmy.region')) ? read('bmy.region') : null; }

/** Visitors choose their accent before a trial lesson or the placement test. Skipping picks one at random (and says so). */
function askAccent() {
  return new Promise((resolve) => {
    let picked = null;
    const finish = () => {
      overlay.remove();
      const random = !picked;
      const r = picked || REGIONS[Math.floor(Math.random() * REGIONS.length)];
      store('bmy.region', r);
      resolve({ region: r, random });
    };
    const btns = REGIONS.map((r) => {
      const btn = h('button.accent', { type: 'button', role: 'radio', 'aria-checked': 'false', onclick: async () => {
        picked = r;
        btns.forEach((x) => { x.classList.toggle('selected', x === btn); x.setAttribute('aria-checked', String(x === btn)); });
        const url = await clipUrl(voiceFor(state.characters, 'lan', r), 'Xin chào.');
        if (url) play(url, btn);
      } }, h('span.accent-name', b(r)), h('span.accent-city', t(r + '_city')));
      return btn;
    });
    const overlay = h('div.modal-overlay', { onclick: (e) => { if (e.target === overlay) finish(); } },
      h('div.modal.accent-modal', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'accent-title' },
        h('h2#accent-title', '🗣️ ', bie('Which accent would you like to learn?', 'Bạn muốn học giọng miền nào?')),
        h('p', bie('Every lesson will speak this accent and use the words people there say every day. Tap one to hear a little "Xin chào".',
          'Cả bài học sẽ nói đúng giọng và dùng đúng những từ người miền đó nói hằng ngày. Bấm vào để nghe thử một câu "Xin chào" nhé.')),
        h('div.accent-picker', { role: 'radiogroup' }, btns),
        h('p.muted', bie('Not sure? Skip it and I\'ll pick one for you. You can change it anytime later.', 'Chưa biết chọn sao? Cứ bỏ qua, mình chọn giúp bạn. Sau này đổi lại lúc nào cũng được.')),
        h('div.row.end',
          h('button.btn.ghost', { type: 'button', onclick: () => { picked = null; finish(); } }, bie('Pick one for me', 'Chọn giúp mình')),
          h('button.btn', { type: 'button', onclick: finish }, bie('Let\'s start', 'Bắt đầu thôi')))));
    document.body.appendChild(overlay);
    btns[0].focus();
  });
}
let randomAccent = false;
async function ensureAccent() {
  if (signedIn() || chosenRegion()) return;
  const res = await askAccent();
  randomAccent = res.random;
}
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

async function loadCourse(force = false) {
  if (!state.course || force) state.course = await api.course();
  return state.course;
}
async function loadLearner() {
  if (!signedIn()) return;
  const [progress, myBadges, allBadges, week] = await Promise.all([api.progress(), api.myBadges(), api.badges(), api.myWeek()]);
  state.progress = new Map(progress.map((p) => [p.lesson_id, p]));
  state.myBadges = myBadges; state.allBadges = allBadges; state.week = week;
}
function allLessons() { return (state.course || []).flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u }))); }
function todayXp() { const d = state.week.find((w) => w.local_date === todayLocal()); return d ? d.xp : 0; }
function paypalUrl() {
  const u = (state.settings.paypal_url || '').trim();
  return /^https:\/\/(www\.)?(paypal\.me|paypal\.com)\//i.test(u) ? u : '';
}

// ---------------------------------------------------------------- shell
function navItems() {
  const items = [
    ['#/learn', '📚', b('learn')], ['#/culture', '🏮', b('culture')], ['#/game/accent', '🎧', bie('Accents', 'Đoán giọng')],
    ['#/leaderboard', '🏆', b('leaderboard')], ['#/profile', state.profile ? state.profile.avatar : '🙂', b('profile')],
  ];
  if (isAdmin()) items.push(['#/admin', '🛠️', b('admin')]);
  return items;
}
function langToggle() {
  return h('button.chip.lang-toggle', { title: 'English first / Tiếng Việt trước', onclick: () => {
    setLang(vi() ? 'en' : 'vi');
    if (signedIn()) api.updateProfile({ ui_lang: getLang() }).catch(() => {});
    route();
  } }, vi() ? 'VI → EN' : 'EN → VI');
}
function supportChip() { return h('a.chip.support-chip', { href: '#/support' }, '💛 ', bie('Support', 'Ủng hộ')); }
function logo(small = false) {
  return h('a.brand' + (small ? '.small' : ''), { href: signedIn() ? '#/learn' : '#/' },
    h('img', { src: 'img/logo-mark.webp', alt: '', width: small ? 60 : 73, height: small ? 36 : 44 }),
    h('span', 'Bánh Mì ', h('b', 'Yap')));
}

/** Page frame: sidebar on wide screens, bottom tab bar on phones. */
function frame(content, { bare = false, wide = false } = {}) {
  clear(app);
  if (bare || !signedIn()) {
    put(app, h('header.topbar', logo(), h('div.row', langToggle(),
      ...(signedIn() ? [h('a.btn.small', { href: '#/learn' }, b('learn'))]
        : [h('a.btn.small.secondary', { href: '#/signup' }, b('sign_up')), h('a.btn.small.ghost', { href: '#/login' }, b('sign_in'))])), giftStrip()),
    h('main.page' + (wide ? '.wide' : ''), content), footer());
    return;
  }
  const cur = '#/' + (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
  const mk = () => navItems().map(([href, icon, label]) => {
    const active = href.startsWith(cur) && cur.length > 2;
    return h('a.nav-link' + (active ? '.active' : ''), { href, 'aria-current': active ? 'page' : null }, h('span.nav-icon', icon), h('span.nav-label', label));
  });
  put(app, 
    h('aside.sidebar', logo(), h('nav', mk()), h('div.sidebar-foot', supportChip(), langToggle(),
      h('a.muted.small-link', { href: '#/mailbox' }, '📮 ', bie('Mailbox', 'Hộp thư góp ý')),
      h('a.muted.small-link', { href: '#/about' }, bie('About', 'Giới thiệu')))),
    h('header.mobilebar', logo(true), h('div.row', streakChip(), langToggle()), giftStrip()),
    h('main.page.with-nav', h('div.deskbar', giftStrip()), announcement(), content, footer()),
    h('nav.tabbar', mk()));
}
/** The thank-you + gift bar shown at the top of every page (except the Support page itself and lessons). */
function giftStrip() {
  // Visitors who haven't signed in see only the header, without the gift strip.
  if (!signedIn() || location.hash.startsWith('#/support')) return null;
  return h('div.gift-strip',
    h('span.gift-thanks', bie('Thank you for being here!', 'Cảm ơn bạn đã ghé!')),
    h('a.btn.small.secondary.gift-btn', { href: '#/support' }, '🥖 ', bie('Gift me a bánh mì', 'Tặng mình một ổ bánh mì')),
    h('a.gift-link', { href: '#/support' }, bie('My little thank-yous to you', 'Quà cảm ơn mình gửi bạn')));
}
function footer() {
  return h('footer.site-foot', h('p', h('a', { href: '#/about' }, bie('About', 'Giới thiệu')), ' · ', h('a', { href: '#/mailbox' }, '📮 ', bie('Mailbox', 'Hộp thư góp ý')), ' · ', h('a', { href: '#/support' }, '💛 ', bie('Support', 'Ủng hộ')), ' · ', h('a', { href: 'privacy.html' }, bie('Privacy', 'Quyền riêng tư'))), h('p.muted', b('footer')));
}
function announcement() {
  const en = state.settings.announcement_en, v = state.settings.announcement_vi;
  return en || v ? h('div.announce', '📣 ', bie(en || v, v || en)) : null;
}
function streakChip() { return state.profile ? h('span.chip.streak', { title: t('streak') }, '🔥 ' + (state.profile.streak || 0)) : null; }
function loading() { return h('div.loading', h('div.spinner'), h('p', b('loading'))); }

// ---------------------------------------------------------------- home (visitors)
// The landing page greets visitors in each region's own words; Lan reads each one in that region's voice.
// Keep in step with LANDING_LINES in scripts/voices/generate.py, which records these three clips.
const WELCOME = {
  north: ['Chào bạn nhé! Vui quá vì bạn đã ghé tiệm bánh mì của mình. Mời bạn xem thực đơn hôm nay nhé!', 'Hi there! I\'m so glad you stopped by my bánh mì shop. Please take a look at today\'s menu!'],
  central: ['Chào bạn nghe! Mừng chi lạ khi bạn ghé tiệm bánh mì của mình. Mời bạn coi thực đơn bữa ni nghe!', 'Hi there! I\'m so happy you came by my bánh mì shop. Come have a look at today\'s menu!'],
  south: ['Chào bạn nha! Vui dữ lắm khi bạn ghé tiệm bánh mì của mình. Mời bạn coi thực đơn bữa nay nha!', 'Hey there! I\'m super happy you stopped by my bánh mì shop. Come check out today\'s menu!'],
};
function welcomeCards() {
  return h('div.welcome-cards', REGIONS.map((r) => {
    const [vi, en] = WELCOME[r];
    const said = h('div.welcome-said', { hidden: true }, h('p.welcome-text', { lang: 'vi' }, vi), h('p.welcome-en', en));
    const card = h('button.welcome-card', { type: 'button', 'aria-expanded': 'false', onclick: async () => {
      said.hidden = false;
      card.setAttribute('aria-expanded', 'true');
      const voice = voiceFor(state.characters, 'lan', r);
      const url = (await clipUrl(voice, vi)) || (await clipUrl(voice, 'Xin chào.'));
      if (url) play(url, card);
    } }, h('span.welcome-region', '🔊 ', b(r), h('small', ` · ${t(r + '_city')}`)),
      h('span.welcome-hint', bie('Tap to hear my hello in this accent', 'Bấm để nghe lời chào giọng miền này')), said);
    return card;
  }));
}

/** The landing page's little menu: the two trial lessons, one for each taste. */
function trialMenu() {
  const ticket = h('div.hero-ticket.ticket', h('b', bie("Today's menu", 'Thực đơn hôm nay')));
  loadCourse().then(() => {
    const ls = allLessons();
    const pick = (id) => ls.find((l) => l.id === id);
    const items = [['beginner', '🌱', pick(state.settings.demo_beginner_lesson_id)], ['advanced', '🌶️', pick(state.settings.demo_advanced_lesson_id)]]
      .filter(([, , l]) => l)
      .map(([k, icon, l]) => h('a.menu-item', { href: `#/demo/${k}` }, h('span.menu-icon', icon), h('span', trb(l, 'title'), h('small', ` ${lvEn(String(l.code || '').slice(0, 2))}`))));
    put(ticket, ...items, h('small.menu-pick', bie('Pick one to suit your taste! 😋', 'Chọn một món tùy khẩu vị của bạn nha! 😋')));
  }).catch(() => {});
  return ticket;
}

function homeView() {
  if (signedIn()) return go('#/learn');
  const placed = read('bmy.placedLevel');
  frame(h('div.home',
    h('section.hero',
      h('div.hero-text',
        h('p.kicker', 'Bánh Mì Yap · ', bie('a cozy little corner for learning to speak Vietnamese', 'góc nhỏ để học nói tiếng Việt')),
        h('h1', b('tagline')),
        h('p.sub', b('sub')),
        h('h3', bie('Welcome to my little bánh mì shop! 🥖', 'Chào mừng bạn đến tiệm bánh mì nhỏ của mình! 🥖')),
        welcomeCards(),
        h('div.demo-buttons',
          h('a.demo-btn', { href: '#/demo/beginner' }, h('span.big', '🌱 ', b('try_new')), h('span', b('try_new_sub'))),
          h('a.demo-btn.adv', { href: '#/demo/advanced' }, h('span.big', '🌶️ ', b('try_adv')), h('span', b('try_adv_sub')))),
        h('a.placement-link', { href: '#/placement' }, '🧭 ', b('placement_cta'), placed ? h('span.tag', lvName(placed)) : null),
        h('a.placement-link', { href: '#/sounds' }, '🔤 ', bie('Peek at the sounds & tones chart', 'Xem bảng chữ cái & thanh điệu')),
        h('p.signin-line', h('a.btn.secondary', { href: '#/signup' }, b('sign_up')), ' ', h('a.btn.ghost', { href: '#/login' }, b('sign_in'))),
        h('p.web-note', '🌐 ', bie('Bánh Mì Yap is a website, so you can open it on your computer or your phone, with nothing to install.', 'Bánh Mì Yap là một website, bạn mở trên máy tính hay điện thoại đều được, không cần cài gì cả.'))),
      h('div.hero-art',
        h('img', { src: 'img/logo.webp', alt: 'Bánh Mì Yap — Learn a little. Yap a lot.', width: 1200, height: 800 }),
        trialMenu())),
    h('section.features',
      [['🗣️', 'feat_regions'], ['🏮', 'feat_culture'], ['🔥', 'feat_game'], ['💚', 'feat_free']].map(([i, k]) =>
        h('a.feature', { href: '#/signup' }, h('span.f-icon', i), h('h3', b(k)), h('p', b(k + '_sub')))))), { wide: true });
}

// ---------------------------------------------------------------- auth
// Accounts: learners sign in with an email OR a made-up username (see loginName in ui.js).
const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Turn what was typed in "Email or username" into the login Supabase uses; null if it cannot be used. */
function loginEmail(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v.includes('@')) return EMAIL_RE.test(v) && !v.endsWith('@' + USER_DOMAIN) ? v : null;
  return USERNAME_RE.test(v) ? `${v}@${USER_DOMAIN}` : null;
}

/** Friendly, bilingual text for the sign-in / sign-up errors people actually hit. */
function authError(ex, isUp) {
  const code = ex && ex.code, msg = String((ex && ex.message) || '');
  if (code === 'user_already_exists' || code === 'email_exists' || /already (been )?registered|already exists/i.test(msg))
    return h('span', bie('Looks like you already have an account with this email or username.', 'Hình như bạn đã có tài khoản với email hoặc tên đăng nhập này rồi đó.'), ' ',
      h('a', { href: '#/login' }, bie('Sign in instead', 'Đăng nhập nhé')));
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg))
    return bie('Hmm, that email/username and password don\'t match. Could you check them again?', 'Hmm, email/tên đăng nhập và mật khẩu chưa khớp. Bạn kiểm tra lại giúp mình nhé?');
  if (code === 'weak_password' || /password should be/i.test(msg))
    return bie('Your password needs at least 8 characters.', 'Mật khẩu cần ít nhất 8 ký tự nha.');
  if (code === 'email_address_invalid' || /email address .* is invalid/i.test(msg))
    return bie('This email doesn\'t look right — check it, or use a username instead.', 'Email này có vẻ chưa đúng — kiểm tra lại, hoặc dùng tên đăng nhập nhé.');
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || /rate limit/i.test(msg))
    return bie('That\'s a lot of tries! Take a little breather and try again in a minute.', 'Bạn thử nhiều lần quá rồi! Nghỉ xíu rồi một phút nữa thử lại nhé.');
  return msg || t('error');
}

function authView(mode) {
  if (signedIn()) return go('#/learn');
  const isUp = mode === 'signup';
  const err = h('p.error', { role: 'alert' });
  const name = h('input', { type: 'text', autocomplete: 'name', maxLength: 40, required: true });
  const who = h('input', { type: 'text', autocomplete: 'username', inputmode: 'email', autocapitalize: 'none', spellcheck: false, maxLength: 120, required: true });
  const pw = passwordField({ autocomplete: isUp ? 'new-password' : 'current-password' });
  const pw2 = isUp ? passwordField({ autocomplete: 'new-password' }) : null;
  const fail = (node, focus) => { clear(err); put(err, node); if (focus) focus.focus(); };
  const submit = h('button.btn.big.full', { type: 'submit' }, isUp ? b('sign_up') : b('sign_in'));
  const form = h('form.auth-form', { onsubmit: async (e) => {
    e.preventDefault();
    clear(err);
    const login = loginEmail(who.value);
    if (!login) return fail(who.value.includes('@')
      ? bie('This email doesn\'t look right.', 'Email này có vẻ chưa đúng.')
      : bie('Usernames are 3–30 letters or numbers (also . _ -), no spaces.', 'Tên đăng nhập gồm 3–30 chữ cái hoặc số (có thể dùng . _ -), không có dấu cách.'), who);
    if (isUp && pw.input.value !== pw2.input.value) return fail(bie('The two passwords don\'t match yet. Could you type them again?', 'Hai mật khẩu chưa giống nhau. Bạn nhập lại giúp mình nhé.'), pw2.input);
    pw.hide(); if (pw2) pw2.hide(); // hide the password again before sending
    if (isUp) await ensureAccent();
    busy(submit, true);
    try {
      if (isUp) {
        const res = await api.signUp(login, pw.input.value, { display_name: name.value.trim(), region: region(), ui_lang: getLang(), level: read('bmy.placedLevel') || 'A0' });
        if (res && !res.session) put(err, bie('Check your email to confirm your account.', 'Kiểm tra email để xác nhận tài khoản.'));
        else if (randomAccent) toast(bie('I picked an accent for you at random. You can change it anytime in Profile → Settings.', 'Mình đã chọn ngẫu nhiên một giọng miền cho bạn. Bạn đổi lại lúc nào cũng được trong Hồ sơ → Cài đặt nhé.'), 'info', 8000);
      } else await api.signIn(login, pw.input.value);
    } catch (ex) { fail(authError(ex, isUp)); } finally { busy(submit, false); }
  } },
  isUp ? h('label', b('name'), name) : null,
  h('label', b('login_id'), who),
  h('label', b('password'), pw.wrap),
  isUp ? h('label', b('password_again'), pw2.wrap) : null,
  isUp ? h('p.hint', b('pw_hint')) : null,
  isUp ? accentChoiceLine() : null,
  err, submit);
  // Left (top on phones): the real bánh mì, a greeting and three reasons to sign up. Right: the form.
  const art = h('aside.auth-art',
    mascotImg('greet', 1, 300),
    h('h2', isUp ? bie('Create your free account and start speaking Vietnamese!', 'Tạo tài khoản miễn phí và bắt đầu nói tiếng Việt nhé!') : bie('Welcome back! Your bánh mì missed you.', 'Chào mừng bạn quay lại! Ổ bánh mì nhớ bạn lắm.')),
    h('ul.auth-perks',
      h('li', h('span.auth-perk-icon', '🔥'), bie('Save your progress and daily streak', 'Lưu tiến độ và chuỗi ngày học')),
      h('li', h('span.auth-perk-icon', '🏆'), bie('Join the weekly leaderboard', 'Lên bảng xếp hạng mỗi tuần')),
      h('li', h('span.auth-perk-icon', '🥖'), bie('Collect fillings for your bánh mì', 'Sưu tầm nhân cho ổ bánh mì của bạn'))));
  frame(h('div.auth-layout', art, h('div.auth-card.card',
    h('h1', isUp ? b('sign_up') : b('sign_in')),
    h('button.btn.big.full.google', { onclick: async (e) => {
      const btn = e.currentTarget;
      if (isUp) { await ensureAccent(); store('bmy.newSignup', '1'); }
      busy(btn, true);
      try { await api.signInGoogle(); } catch (ex) { err.textContent = ex.message; busy(btn, false); }
    } },
      h('span.g', 'G'), b('with_google')),
    h('p.auth-note', '💛 ', bie('It\'s free! I only use your name and your email or username to save your progress.', 'Miễn phí nha! Mình chỉ dùng tên và email hoặc tên đăng nhập để lưu tiến độ học của bạn.'), ' ', h('a', { href: 'privacy.html' }, bie('Privacy', 'Quyền riêng tư'))),
    h('div.or', h('span', b('or'))),
    form,
    isUp ? null : h('div.forgot', h('span.forgot-icon', '🔑'), h('div', h('a', { href: '#/mailbox/other' }, bie('Forgot your password?', 'Quên mật khẩu?')),
      h('span.muted', bie('No worries! Send me a note with your username and a way to reach you, and I\'ll set up a temporary password for you.', 'Đừng lo nhé! Nhắn mình tên đăng nhập và cách liên lạc với bạn, mình sẽ đặt giúp bạn một mật khẩu tạm.')))),
    h('p.switch', isUp ? b('have_account') : b('no_account'), ' ', h('a', { href: isUp ? '#/login' : '#/signup' }, isUp ? b('sign_in') : b('sign_up'))))), { wide: true });
  // Focus the first field on wide screens only: on phones it would scroll past the greeting.
  if (window.matchMedia('(min-width: 860px)').matches) (isUp ? name : who).focus();
}

/** On the sign-up page: which accent the new account will learn, with a way to change it. */
function accentChoiceLine() {
  const line = h('p.accent-choice');
  const paint = () => {
    const r = chosenRegion();
    put(clear(line), '🗣️ ', r
      ? bie(`You'll learn the ${{ north: 'Northern', central: 'Central', south: 'Southern' }[r]} accent (${t(r + '_city')}).`, `Bạn sẽ học giọng miền ${{ north: 'Bắc', central: 'Trung', south: 'Nam' }[r]} (${t(r + '_city')}).`)
      : bie('You\'ll choose your accent in a moment.', 'Lát nữa bạn sẽ chọn giọng miền nhé.'),
      ' ', h('a', { href: '#', onclick: async (e) => { e.preventDefault(); await askAccent(); randomAccent = false; paint(); } }, r ? bie('Change', 'Đổi') : bie('Choose now', 'Chọn ngay')));
  };
  paint();
  return line;
}

async function claimPending() {
  // A new Google account starts with the default accent: give it the one the visitor chose before signing up.
  if (read('bmy.newSignup')) {
    store('bmy.newSignup', null);
    const r = chosenRegion();
    if (r && state.profile && state.profile.region !== r && !state.progress.size) {
      try { state.profile = await api.updateProfile({ region: r }); } catch { /* ignore */ }
    }
  }
  let pending = null;
  try { pending = JSON.parse(read('bmy.pendingDemo') || 'null'); } catch { /* ignore */ }
  store('bmy.pendingDemo', null);
  if (pending && Date.now() - pending.at < 3 * 24 * 3600 * 1000) {
    try {
      await api.completeLesson(pending.lessonId, pending.correct, pending.total, todayLocal());
      toast(b('demo_saved'), 'ok');
    } catch { /* already credited or the lesson changed */ }
  }
  const placed = read('bmy.placedLevel');
  if (placed && state.profile && state.profile.level !== placed && !state.progress.size) {
    try { state.profile = await api.updateProfile({ level: placed }); } catch { /* ignore */ }
  }
  store('bmy.placedLevel', null);
  state.profile = await api.profile();
}

// ---------------------------------------------------------------- learn path
async function learnView() {
  if (!signedIn()) return go('#/');
  frame(loading());
  await Promise.all([loadCourse(), loadLearner()]);
  const p = state.profile;
  const level = ss.get('bmy.level') || p.level || 'A0';
  const lessons = allLessons();
  const nextLesson = lessons.find((l) => l.unit.level === level && !state.progress.has(l.id)) || lessons.find((l) => !state.progress.has(l.id));
  const done = finishedUnits(state.course, new Set(state.progress.keys())).length;

  const head = h('section.learn-head',
    h('div.greet', h('h1', bie(`Hi ${p.display_name}!`, `Chào ${p.display_name}!`)),
      nextLesson ? h('a.btn.big.next-btn', { href: `#/lesson/${nextLesson.id}` }, '▶ ', h('span', b('next_up'), h('span.next-title', `${nextLesson.code} · ${tr(nextLesson, 'title')}`))) : null,
      !state.progress.size ? h('a.placement-link', { href: '#/placement' }, '🧭 ', b('placement_cta')) : null),
    h('div.stats-strip',
      h('div.mini-stat', h('span.v', '🔥 ' + p.streak), h('span.l', b('streak')),
        p.streak_freezes ? h('span.freeze', { title: 'Streak freezes / Vé nghỉ' }, '❄️×' + p.streak_freezes) : null),
      h('div.mini-stat', h('span.v', '⭐ ' + p.xp), h('span.l', b('xp'))),
      h('div.mini-stat.goal', ring(todayXp(), p.daily_goal, 46), h('span.l', b('today'), ` ${Math.min(todayXp(), p.daily_goal)}/${p.daily_goal} XP`)),
      h('a.mini-stat', { href: '#/profile', title: 'Fillings collected / Nhân đã sưu tầm' }, h('span.v', `🥖 ${done}/${FILLINGS.length}`), h('span.l', bie('Fillings', 'Nhân bánh')))),
    stageCard(p, done));

  const tabs = h('div.level-tabs', { role: 'tablist' }, LEVELS.map((lv) =>
    h('button.level-tab' + (lv === level ? '.active' : ''), { role: 'tab', 'aria-selected': String(lv === level), onclick: () => {
      ss.set('bmy.level', lv);
      if (p.level !== lv) api.updateProfile({ level: lv }).then((np) => { state.profile = np; }).catch(() => {});
      learnView();
    } }, lvName(lv))));

  const units = state.course.filter((u) => u.level === level);
  const count = units.reduce((s, u) => s + u.lessons.length, 0);
  const starterNote = level === 'A0'
    ? h('p.notice', '🌱 ', bie('New to Vietnamese? You\'re in the right place: start here, one sound at a time. ', 'Mới làm quen tiếng Việt? Bạn đến đúng chỗ rồi: bắt đầu từ đây, từng âm một nhé. '),
      h('a', { href: '#/sounds' }, '🔤 ', bie('Sounds & tones chart', 'Bảng chữ cái & thanh điệu')))
    : (level === 'A1' && !state.progress.size ? h('p.notice', '🌱 ', bie('Never heard Vietnamese before? ', 'Chưa từng nghe tiếng Việt? '),
      h('a', { href: '#', onclick: (e) => { e.preventDefault(); ss.set('bmy.level', 'A0'); learnView(); } }, bie('Start with the Starter lessons', 'Bắt đầu với các bài Làm quen nhé'))) : null);
  const list = h('div.units', units.map((u) => h('section.unit',
    h('header.unit-head', h('span.unit-emoji', u.emoji), h('div', h('p.kicker', u.code), h('h2', trb(u, 'title')), h('p.muted', trb(u, 'description')))),
    h('ol.lesson-list', u.lessons.map((l) => {
      const pr = state.progress.get(l.id);
      const isNext = nextLesson && l.id === nextLesson.id;
      return h('li', h('a.lesson-row' + (pr ? '.done' : '') + (isNext ? '.next' : ''), { href: `#/lesson/${l.id}` },
        h('span.dot', pr ? (pr.perfect ? '💯' : '✓') : isNext ? '▶' : ''),
        h('span.l-text', h('span.l-code', l.code), h('span.l-title', trb(l, 'title'))),
        h('span.l-meta', pr ? b('review') : `⏱ ${u.level === 'A0' ? '10–15' : '20–30'}′ · ⭐ ${l.xp}`)));
    })))));
  const goalDone = todayXp() >= p.daily_goal;
  frame([head, goalDone ? h('p.notice.good', '✅ ', bie('You reached today\'s goal! 🎉 See you tomorrow — or keep going if you\'re having fun.', 'Bạn đạt mục tiêu hôm nay rồi! 🎉 Hẹn bạn ngày mai nha — hoặc học tiếp nếu đang vui.')) : null,
    tabs, starterNote, list, count < LESSONS_PER_LEVEL[level] ? h('p.coming-soon', '🥖 ', b('coming_soon')) : null]);
}

/** "Next: day 7 — a full bánh mì" (bilingual) */
function stageLine(streak) {
  const st = stageFor(streak);
  return st.next ? bie(`Day ${st.next.day} unlocks: ${st.next.en}`, `Mốc tiếp theo ngày ${st.next.day}: ${st.next.vi}`) : bie('You\'ve reached the top stage — keep it warm!', 'Mốc cao nhất rồi — giữ lửa nhé!');
}
/** Today's bánh mì: the photo grows more special with the daily streak (days 1, 3, 7, 14, 30). */
function stageCard(p, done) {
  const st = stageFor(p.streak);
  return h('a.stage-card', { href: '#/profile' },
    banhMiPic(done, 120, p.supporter_count || 0, st.n),
    h('div',
      h('p.kicker', bie("Today's bánh mì", 'Ổ bánh mì hôm nay')),
      h('h3', bie(st.en, st.vi)),
      h('p.bm-desc', bie(bmLine(done).en, bmLine(done).vi)),
      h('p.stage-next', stageLine(p.streak)),
      h('div.stage-dots', { 'aria-hidden': 'true' }, STAGES.map((s2) => h('span' + (s2.n <= st.n ? '.on' : ''))))));
}

// ---------------------------------------------------------------- lesson
function supportNudge() {
  return h('a.support-nudge', { href: '#/support' }, '🥖 ', bie('Enjoying Bánh Mì Yap? Gift me a bánh mì — it would make my day!', 'Bạn thấy Bánh Mì Yap hay? Tặng mình một ổ bánh mì nhé — mình sẽ vui cả ngày!'));
}
async function lessonView(id, demoKind) {
  if (demoKind) await ensureAccent();
  frame(loading(), { bare: true });
  let lessonId = id;
  if (demoKind) lessonId = demoKind === 'advanced' ? state.settings.demo_advanced_lesson_id : state.settings.demo_beginner_lesson_id;
  if (!demoKind && !signedIn()) return go('#/login');
  const lesson = lessonId ? await api.lesson(lessonId) : null;
  if (!lesson) { frame(h('p.error', b('error'))); return; }
  clear(app);
  const holder = h('div.player-wrap');
  put(app, holder);
  await loadCourse();
  const lessons = allLessons();
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  const nextL = !demoKind && idx >= 0 ? lessons.slice(idx + 1).find((l) => !state.progress.has(l.id)) : null;
  state.player = runLesson(holder, {
    lesson, characters: state.characters, region: region(), randomAccent: !signedIn() && randomAccent, demo: !!demoKind || !signedIn(),
    saveKey: signedIn() && !demoKind && state.profile ? `bmy.resume.${state.profile.id}.${lesson.id}` : null,
    stage: stageFor(state.profile ? state.profile.streak : 0).n,
    supportNudge: supportNudge(),
    onExit: (to) => { state.player = null; go(to === 'signup' ? '#/signup' : signedIn() ? '#/learn' : '#/'); },
    onNext: nextL ? () => { state.player = null; go(`#/lesson/${nextL.id}`); } : null,
    onFinish: async (correct, total) => {
      if (!signedIn()) {
        store('bmy.pendingDemo', JSON.stringify({ lessonId: lesson.id, correct, total, at: Date.now() }));
        return null;
      }
      const res = await api.completeLesson(lesson.id, correct, total, todayLocal());
      state.profile = await api.profile();
      await loadLearner();
      if (res.freeze_earned) toast(bie('❄️ You earned a streak freeze!', '❄️ Bạn nhận được 1 vé nghỉ!'), 'ok');
      if (res.freezes_used) toast(bie('❄️ A streak freeze saved your streak.', '❄️ Vé nghỉ đã giữ chuỗi ngày cho bạn.'), 'ok');
      return res;
    },
  });
}

// ---------------------------------------------------------------- placement test
async function placementView() {
  await ensureAccent();
  frame(loading(), { bare: true });
  const qs = await api.placement();
  const byLevel = {};
  for (const q of qs) (byLevel[q.level] = byLevel[q.level] || []).push(q);
  clear(app);
  const holder = h('div.player-wrap');
  put(app, holder);
  state.player = runPlacement(holder, {
    byLevel, characters: state.characters, region: region(), randomAccent: !signedIn() && randomAccent,
    onExit: () => { state.player = null; go(signedIn() ? '#/learn' : '#/'); },
    onDone: async (level) => {
      state.player = null;
      ss.set('bmy.level', level);
      if (signedIn()) {
        try { state.profile = await api.updateProfile({ level }); } catch { /* ignore */ }
        go('#/learn');
      } else {
        store('bmy.placedLevel', level);
        go('#/signup');
      }
    },
  });
}

// ---------------------------------------------------------------- sounds & tones chart
/** Every letter and tone with an example word; tap one to hear Lan say it in your accent. */
async function soundsView() {
  frame(loading(), { bare: !signedIn() });
  let chart = null;
  try { chart = await (await fetch('sounds.json', { cache: 'no-cache' })).json(); } catch { /* shown below */ }
  if (!chart) { frame(h('p.error', b('error')), { bare: !signedIn() }); return; }
  const r = region();
  const pick = (v) => (v && typeof v === 'object' ? v[r] || v.north : v);
  const card = (it, big) => {
    const btn = h('button.sound-card' + (big ? '.big' : ''), { type: 'button', onclick: async () => {
      const url = await clipUrl(voiceFor(state.characters, 'lan', r), it.word);
      if (url) play(url, btn);
    } },
      h('span.sound-sign', { lang: 'vi' }, it.sign),
      it.name_vi ? h('span.sound-name', it.name_vi) : null,
      h('span.sound-word', { lang: 'vi' }, '🔊 ', it.word), h('span.sound-en', it.en),
      h('span.sound-hint', bie(pick(it.hint_en), pick(it.hint_vi))));
    return btn;
  };
  frame([
    h('h1', '🔤 ', bie('Sounds & tones', 'Bảng chữ cái & thanh điệu')),
    h('p.lead', bie('Tap any card to hear Lan say the example word in your accent. Come back whenever a sound feels tricky. 💛',
      'Bấm vào thẻ bất kỳ để nghe Lan đọc từ ví dụ bằng giọng miền của bạn. Lúc nào thấy âm nào khó thì quay lại đây nha. 💛')),
    accentNow(r),
    h('h2', bie('The six tones', 'Sáu thanh điệu')), h('div.sound-grid.tones', chart.tones.map((x) => card(x, true))),
    h('h2', bie('Vowels', 'Nguyên âm')), h('div.sound-grid', chart.vowels.map((x) => card(x))),
    h('h2', bie('Consonants', 'Phụ âm')), h('div.sound-grid', chart.consonants.map((x) => card(x))),
    signedIn() ? null : h('p.center', h('a.btn.secondary', { href: '#/demo/beginner' }, '🌱 ', bie('Try the first Starter lesson', 'Học thử bài Làm quen đầu tiên'))),
  ], { bare: !signedIn() });
}
function accentNow(r) {
  return h('p.muted', '🗣️ ', bie(`Accent: ${{ north: 'Northern', central: 'Central', south: 'Southern' }[r]} (${t(r + '_city')})`, `Giọng: miền ${{ north: 'Bắc', central: 'Trung', south: 'Nam' }[r]} (${t(r + '_city')})`),
    signedIn() ? h('span', ' · ', h('a', { href: '#/profile' }, bie('change in Settings', 'đổi trong Cài đặt'))) : null);
}

// ---------------------------------------------------------------- culture
// Real photos for culture stamps live in img/stamps/<slug>.webp. List a slug here once its photo is added,
// so the page never asks for a picture that isn't there yet (until then the stamp shows its emoji).
const STAMP_PHOTOS = new Set([]);
const stampSlug = (place) => String(place || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stampPhoto = (c) => (STAMP_PHOTOS.has(stampSlug(c.stamp)) ? `img/stamps/${stampSlug(c.stamp)}.webp` : null);

async function cultureView() {
  frame(loading());
  const [cards] = await Promise.all([api.cultureCards(), loadCourse(), loadLearner()]);
  const lessons = allLessons();
  const byLesson = new Map(lessons.map((l) => [l.id, l]));
  // Cards come in a mixed order that stays the same for each learner, so every stamp is a little surprise.
  const seed = (state.profile && state.profile.id) || 'guest';
  const mix = (id) => { let x = 2166136261; for (const ch of seed + id) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
  let mixed = cards.filter((c) => byLesson.has(c.lesson_id)).sort((a, c2) => mix(a.id || a.lesson_id) - mix(c2.id || c2.lesson_id));
  const unlocked = (c) => state.progress.has(c.lesson_id);
  const LV = LEVELS;
  const myLevel = (state.profile && state.profile.level) || 'A0';
  const mine = Math.max(0, LV.indexOf(myLevel));
  const levelOf = (c) => byLesson.get(c.lesson_id).unit.level || String(byLesson.get(c.lesson_id).code || '').slice(0, 2);
  const fit = (c) => { const d = LV.indexOf(levelOf(c)) - mine; return d <= 0 ? 'fit' : d === 1 ? 'stretch' : 'later'; };
  const FIT = {
    fit: ['✅', 'A good fit for you', 'Rất hợp với bạn'],
    stretch: ['🌶️', 'A little more challenging', 'Thử thách hơn một chút'],
    later: ['📚', 'Learn a few more lessons first', 'Học thêm vài bài trước nhé'],
  };
  // Cards that suit the learner's level come first (still mixed within each group).
  const rank = { fit: 0, stretch: 1, later: 2 };
  mixed = mixed.sort((a, c2) => rank[fit(a)] - rank[fit(c2)]);
  const got = mixed.filter(unlocked).length;
  const easyTop = LV[mine], stretchLv = LV[mine + 1], laterLv = LV.slice(mine + 2);
  const guide = h('div.culture-guide',
    h('p', '🧭 ', mine <= 1
      ? bie(`You're at ${lvEn(myLevel)}, so ${lvEn(myLevel)} cards are a great fit for you right now.`, `Bạn đang ở cấp ${lvVi(myLevel)}, nên các thẻ ${lvVi(myLevel)} rất hợp với bạn lúc này.`)
      : bie(`You're at ${myLevel}. Cards from Starter to ${easyTop} are a great fit for you right now.`, `Bạn đang ở cấp ${myLevel}. Các thẻ từ Làm quen đến ${easyTop} rất hợp với bạn lúc này.`)),
    stretchLv ? h('p', '🌶️ ', bie(`${lvEn(stretchLv)} cards are a little more challenging, perfect when you feel like stretching a bit.`, `Thẻ ${lvVi(stretchLv)} sẽ thử thách hơn một chút, hợp lúc bạn muốn thử sức thêm.`)) : null,
    laterLv.length ? h('p', '📚 ', bie(`${laterLv.join(', ')} cards open up more easily after a few more lessons, but you're welcome to peek and try them anytime.`, `Thẻ ${laterLv.join(', ')} sẽ dễ mở hơn khi bạn học thêm vài bài nữa, nhưng bạn cứ thoải mái học thử bất cứ lúc nào nhé.`)) : null);
  const passport = h('section.passport.card',
    h('h2', '🛂 ', bie('Culture passport', 'Hộ chiếu văn hoá')),
    h('p.muted', bie('Every lesson hides a culture card and a stamp from somewhere in Vietnam. Which one will you get? Finish a lesson to find out! 🎁',
      'Mỗi bài học đều giấu một thẻ văn hoá và một con dấu của một nơi nào đó ở Việt Nam. Bạn sẽ nhận được con dấu nào nhỉ? Học xong bài là biết liền! 🎁'), ` ${got}/${mixed.length}`),
    got ? h('div.stamps', mixed.filter((c) => c.stamp && unlocked(c)).map((c, i) =>
      h('div.stamp.got' + (stampPhoto(c) ? '.photo' : ''), { style: { '--tilt': `${((i * 37) % 13) - 6}deg` }, title: c.stamp },
        stampPhoto(c) ? h('img.stamp-img', { src: stampPhoto(c), alt: c.stamp, loading: 'lazy' }) : h('span.stamp-emoji', c.emoji), h('span.stamp-place', c.stamp)))) : null,
    h('p.stamps-left', '🎁 ', bie(`${mixed.length - got} stamps are still hidden, waiting for you.`, `Còn ${mixed.length - got} con dấu đang trốn, chờ bạn tìm ra đó.`)));
  frame([h('h1', '🏮 ', b('culture')), passport, guide,
    h('div.culture-grid', mixed.map((c) => {
      const l = byLesson.get(c.lesson_id);
      if (unlocked(c)) return h('article.culture-card', stampPhoto(c) ? h('img.card-photo', { src: stampPhoto(c), alt: c.stamp, loading: 'lazy' }) : h('div.emoji', c.emoji), h('p.kicker', l.code, c.stamp ? ' · 🛂 ' + c.stamp : ''), h('h2', trb(c, 'title')), h('p', trb(c, 'body')));
      const [icon, en, vi] = FIT[fit(c)];
      return h('article.culture-card.locked.mystery.' + fit(c),
        h('div.emoji', '🎁'),
        h('p.kicker', lvName(levelOf(c)), ' · ', trb(l, 'title')),
        h('h2', bie('A mystery card', 'Một thẻ bí ẩn')),
        h('p.fit-tag', icon, ' ', bie(en, vi)),
        h('p.muted', b('culture_locked')),
        h('a.btn.small.ghost', { href: `#/lesson/${c.lesson_id}` }, b('start')));
    }))]);
}

// ---------------------------------------------------------------- accent game
async function accentGameView() {
  frame(loading(), { bare: !signedIn() });
  const exercises = await api.allExercises();
  const items = [];
  for (const ex of exercises) for (const line of spokenLines(ex)) {
    const texts = REGIONS.map((r) => rtext(line.value, r));
    if (new Set(texts).size === 1 && !items.some((x) => x.text === texts[0])) items.push({ text: texts[0], speaker: line.speaker || 'lan' });
  }
  const title = h('h1', '🎧 ', bie('Guess the accent', 'Đoán giọng miền'));
  const intro = h('p.muted', bie('Listen to a line and guess where the speaker is from. After each round, compare all three accents.',
    'Nghe một câu và đoán người nói đến từ miền nào. Sau mỗi câu, bạn được nghe cả ba giọng để so sánh.'));
  const playable = [];
  for (const it of shuffle(items)) {
    const urls = await Promise.all(REGIONS.map((r) => clipUrl(voiceFor(state.characters, it.speaker, r), it.text)));
    if (urls.every(Boolean)) playable.push({ ...it, urls });
    if (playable.length >= 10) break;
  }
  if (playable.length < 3) {
    frame([title, intro, h('p.notice', bie('The voices are still being recorded. Please come back soon!', 'Giọng đọc đang được tạo. Bạn quay lại sau nhé!'))], { bare: !signedIn() });
    return;
  }
  let round = 0, score = 0;
  const best = Number(read('bmy.accentBest') || 0);
  const box = h('div.game-box');
  frame([title, intro, box], { bare: !signedIn() });
  const nextRound = () => {
    stop();
    clear(box);
    if (round >= playable.length) {
      const nb = Math.max(best, score);
      store('bmy.accentBest', String(nb));
      put(box, h('div.results', h('h2', `${score}/${playable.length}`), h('p', bie('Your best: ', 'Kỷ lục của bạn: '), String(nb)),
        h('button.btn.big.secondary', { onclick: () => accentGameView() }, bie('Play again', 'Chơi lại'))));
      return;
    }
    const it = playable[round];
    const answer = Math.floor(Math.random() * 3);
    const playBtn = h('button.play-btn.big', { 'aria-label': t('play'), onclick: () => play(it.urls[answer], playBtn) }, '🔊');
    const fb = h('div.game-feedback');
    put(box, h('p.kicker', `${round + 1}/${playable.length}`), h('div.listen-box', playBtn), h('p.vi.center', { lang: 'vi' }, it.text),
      h('div.choices.three', REGIONS.map((r, i) => h('button.choice', { onclick: (e) => {
        box.querySelectorAll('.choice').forEach((x, j) => { x.disabled = true; if (j === answer) x.classList.add('right'); });
        if (i === answer) score++; else e.currentTarget.classList.add('wrong');
        put(fb, h('p', i === answer ? bie('Nice ear!', 'Tai thính quá!') : h('span', b('wrong'), ' ', b(REGIONS[answer]))),
          h('div.compare', REGIONS.map((rr, k) => { const c = h('button.chip', { onclick: () => play(it.urls[k], c) }, '▶ ', b(rr)); return c; })),
          h('button.btn', { onclick: () => { round++; nextRound(); } }, b('continue')));
      } }, h('span.accent-name', b(r)), h('span.accent-city', t(r + '_city'))))),
      fb);
    play(it.urls[answer], playBtn);
  };
  nextRound();
}

// ---------------------------------------------------------------- leaderboard
async function leaderboardView() {
  frame(loading());
  const rows = await api.leaderboard();
  frame([h('h1', '🏆 ', b('leaderboard')), h('p.muted', b('this_week')),
    rows.length ? h('ol.leaderboard', rows.map((r) => h('li' + (r.is_me ? '.me' : ''),
      h('span.rank', r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : String(r.rank)), h('span.avatar', r.avatar),
      h('span.name', r.display_name, r.supporter ? h('span.flair', { title: 'Supporter / Người ủng hộ' }, ' ✨') : null, r.is_me ? h('span.muted', ` (${t('you')})`) : null),
      h('span.score', `${r.week_xp} XP`))))
      : h('p.notice', b('lb_empty'))]);
}

// ---------------------------------------------------------------- about & support
// A tiny, safe Markdown for the About page: ## / ### headings, **bold**, *italic*, --- dividers and
// line breaks. It builds DOM nodes, never HTML, so admin text can't inject markup.
function inlineMd(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] !== undefined ? h('strong', m[1]) : h('em', m[2]));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
/**
 * Pairs the English and Vietnamese texts block by block, then splits them into parts: a new part
 * starts at every --- and at every heading after the first block of a part. Each part becomes its
 * own card so the page reads in short pieces instead of one long wall of text.
 */
function aboutParts(en, viText) {
  const split = (x) => String(x || '').trim().split(/\n\s*\n/).map((b2) => b2.trim());
  const A = split(en), B = split(viText);
  const [P, S, pl, sl] = vi() ? [B, A, 'vi', 'en'] : [A, B, 'en', 'vi'];
  const parts = [];
  let cur = null;
  for (let i = 0; i < Math.max(P.length, S.length); i++) {
    const main = P[i] || S[i] || '';
    const sec = P[i] && S[i] && S[i] !== P[i] ? S[i] : '';
    if (!main) continue;
    if (/^-{3,}$/.test(main)) { cur = null; continue; }
    const hm = /^(#{1,3})\s+(.*)$/.exec(main);
    if (!cur || (hm && cur.items.length)) { cur = { title: null, items: [] }; parts.push(cur); }
    if (hm && !cur.title && !cur.items.length) { cur.title = { main: hm[2], sec: sec.replace(/^#{1,3}\s+/, '') }; continue; }
    cur.items.push({ main, sec, lang: P[i] ? pl : sl, secLang: sl });
  }
  return parts;
}
function aboutBlock(text, cls, lang) {
  const quote = /^\*\*[^*][\s\S]*\*\*$/.test(text) && !text.includes('\n');
  const tag = quote ? 'blockquote.about-quote' : 'p';
  return h(tag + (cls || ''), { lang }, text.split('\n').flatMap((ln, i) => (i ? [h('br'), ...inlineMd(ln)] : inlineMd(ln))));
}

function aboutView() {
  const s = state.settings;
  const empty = !String(s.about_en || '').trim() && !String(s.about_vi || '').trim();
  const tEn = s.about_title_en || 'About me', tVi = s.about_title_vi || 'Về mình';
  const parts = empty ? [] : aboutParts(s.about_en, s.about_vi);
  let both = read('bmy.aboutBoth') === '1';
  const otherLang = vi() ? bie('Show English too', 'Hiện cả tiếng Anh') : bie('Show Vietnamese too', 'Hiện cả tiếng Việt');
  const cards = parts.map((pt, i) => h('section.about-part' + (i === 0 ? '.first' : ''), { id: 'about-part-' + i },
    pt.title ? h('header.about-part-head', h('span.about-num', String(i + 1)),
      h('div', h('h2', inlineMd(pt.title.main)), pt.title.sec ? h('p.about-sub.about-sub-h', inlineMd(pt.title.sec)) : null)) : null,
    pt.items.map((it, k) => h('div.about-pair' + (i === parts.length - 1 && k === pt.items.length - 1 ? '.about-sign' : ''), aboutBlock(it.main, '', it.lang), it.sec ? aboutBlock(it.sec, '.about-sub', it.secLang) : null))));
  const page = h('article.about' + (both ? '.show-both' : ''),
    h('header.about-hero',
      mascotImg('greet', 1, 150),
      h('div',
        h('p.kicker', bie('About me', 'Về mình')),
        h('h1', tEn === tVi ? tEn : bie(tEn, tVi), s.about_emoji ? h('span.about-emoji', ' ' + s.about_emoji) : null))),
    parts.length > 1 ? h('nav.about-nav', { 'aria-label': 'About / Về mình' },
      parts.map((pt, i) => h('button.chip', { type: 'button', onclick: () => document.getElementById('about-part-' + i).scrollIntoView({ behavior: 'smooth', block: 'start' }) },
        h('span.about-num.small', String(i + 1)), pt.title ? pt.title.main.replace(/\*/g, '').replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '').split(/[,!.]/)[0].trim() : bie('Hello', 'Xin chào'))),
      h('label.check.about-both', h('input', { type: 'checkbox', checked: both, onchange: (e) => {
        both = e.target.checked; store('bmy.aboutBoth', both ? '1' : '0'); page.classList.toggle('show-both', both);
      } }), otherLang)) : null,
    empty ? h('div.about-part', h('p.muted', bie('This page is being written — check back soon!', 'Trang này đang được viết — bạn quay lại sau nhé!'))) : cards);
  frame(page, { bare: !signedIn() });
}

async function supportView() {
  frame(loading(), { bare: !signedIn() });
  const [wall, badges] = await Promise.all([api.supportersWall().catch(() => []), api.badges().catch(() => [])]);
  const tiers = badges.filter((bd) => bd.rule === 'supporter').sort((a, c) => a.threshold - c.threshold);
  const mine = state.profile ? state.profile.supporter_count || 0 : 0;
  const nextTier = tiers.find((tt) => tt.threshold > mine);
  const url = paypalUrl();
  const email = state.session && loginName(state.session.user.email);
  const remember = h('div.remember', '📝 ', bie('If you like, add your Bánh Mì Yap email or username to the PayPal note, so I know whose account to send a little thank-you to. 💛',
    'Nếu bạn muốn, ghi email hoặc tên đăng nhập Bánh Mì Yap vào lời nhắn PayPal, để mình biết gửi chút quà cảm ơn vào tài khoản của ai nhé. 💛'), email ? h('code', email) : null);
  frame(h('div.support',
    h('section.support-hero.card',
      h('div.support-art', banhMiPic(4, 280, Math.max(1, Math.min(3, mine || 2)), 4)),
      h('div',
        h('h1', bie('Gift me a bánh mì 🥖', 'Tặng mình một ổ bánh mì 🥖')),
        h('p.lead', bie('I make Bánh Mì Yap all by myself, because I want everyone to be able to learn Vietnamese for free. If a lesson ever made you smile, or helped you say something new, you can send me a little bánh mì as a gift. Each one warms my heart and gives me the energy to bake more lessons for you. 💛',
          'Mình tự tay làm Bánh Mì Yap một mình, vì mình muốn ai cũng được học tiếng Việt miễn phí. Nếu có bài học nào làm bạn mỉm cười, hay giúp bạn nói được một câu mới, bạn có thể gửi tặng mình một ổ bánh mì nhỏ. Mỗi ổ bánh mì đều sưởi ấm lòng mình và tiếp thêm sức để mình nướng thêm bài học mới cho bạn. 💛')),
        url ? h('a.btn.big.paypal', { href: url, target: '_blank', rel: 'noopener' }, '💛 ', bie('Send a gift via PayPal', 'Gửi quà qua PayPal'))
          : h('p.notice', bie('The PayPal link is coming soon.', 'Link PayPal sắp có.')),
        h('p.hint', bie('Thank you for loving bánh mì — and Vietnamese — with me. 🥖', 'Cảm ơn bạn đã yêu bánh mì — và tiếng Việt — cùng mình. 🥖')),
        remember)),
    h('section.card.gift-terms',
      h('h2', '💛 ', bie('A gift, not a purchase', 'Là quà tặng, không phải mua bán')),
      h('ul.gift-points',
        h('li', bie('It\'s a voluntary gift, from you to me, Haley — one person, not a company or a charity.', 'Đây là món quà tự nguyện bạn gửi đến mình — Haley, một cá nhân, không phải công ty hay tổ chức từ thiện.')),
        h('li', h('strong', bie('It\'s not a payment.', 'Đây không phải là khoản thanh toán.')), ' ',
          bie('A gift doesn\'t buy any lesson, feature or service — everything you need to learn on Bánh Mì Yap is free for everyone, whether you send one or not.',
            'Món quà không mua bài học, tính năng hay dịch vụ nào cả — mọi thứ để học trên Bánh Mì Yap đều miễn phí cho tất cả mọi người, dù bạn có tặng hay không.')),
        h('li', bie('Only send a gift if you truly want to, and only what feels comfortable for you. Gifts aren\'t tax-deductible.', 'Bạn chỉ tặng khi thật sự muốn, và chỉ với số tiền bạn thấy thoải mái thôi nhé. Món quà này không được khấu trừ thuế.')),
        h('li', bie('In the PayPal note, you can write “Gift for Bánh Mì Yap”.', 'Trong lời nhắn PayPal, bạn có thể ghi “Quà tặng Bánh Mì Yap”.')))),
    h('section.card',
      h('h2', '🎁 ', bie('My little thank-yous to you (just for fun)', 'Quà cảm ơn nho nhỏ mình gửi bạn (cho vui thôi)')),
      h('p.muted', bie('These are little extras I add by hand to say thank you — just for fun, not something you buy. Bánh Mì Yap is still growing, so these surprises may change along the way too, hopefully into something even sweeter. 🌱',
        'Đây là những món nho nhỏ mình tự tay thêm vào để nói lời cảm ơn — chỉ cho vui thôi, không phải thứ bạn mua. Bánh Mì Yap vẫn đang lớn lên từng ngày, nên những bất ngờ nhỏ này cũng có thể thay đổi theo, mong là ngày càng dễ thương hơn nữa. 🌱')),
      h('ul.perks',
        h('li', '🏅 ', bie('Thank-you badges that level up with each gift:', 'Huy hiệu cảm ơn, lên cấp theo mỗi lần bạn tặng:'),
          h('div.tier-row', tiers.map((tt) => h('div.badge' + (mine >= tt.threshold ? '.earned' : ''), h('span.emoji', tt.emoji), trb(tt, 'name'), h('small', `×${tt.threshold}`))))),
        h('li', '✨ ', bie('A rare topping for your bánh mì each time — salted egg, pork floss, cheese… and a golden glow.', 'Mỗi lần tặng, ổ bánh mì của bạn có thêm một loại nhân hiếm — trứng muối, chà bông, phô mai… và ánh vàng óng.'),
          h('div.rare-row', SUPPORTER_FILLINGS.map((f, i) => h('span.rare' + (i < mine ? '.got' : ''), { title: fillingName(f) }, h('span.sw', { style: { background: f.color } }), fillingName(f))))),
        h('li', '💛 ', bie('Your name on the thank-you wall below (you can turn this off in your profile).', 'Tên bạn trên bức tường cảm ơn bên dưới (có thể tắt trong hồ sơ).')),
        h('li', '✨ ', bie('A sparkle next to your name on the leaderboard.', 'Dấu ✨ cạnh tên bạn trên bảng xếp hạng.')),
        h('li', SUPPORTER_AVATARS.join(' '), ' ', bie('A few special avatars.', 'Vài avatar đặc biệt.'))),
      signedIn() ? h('p.notice.good', bie(`You've gifted ${mine} bánh mì so far.`, `Bạn đã tặng ${mine} ổ bánh mì.`), nextTier ? h('span', ' ', bie(`Next up: ${nextTier.emoji} ${nextTier.name_en} at ${nextTier.threshold} gifts.`, `Tiếp theo: ${nextTier.emoji} ${nextTier.name_vi} ở mốc ${nextTier.threshold}.`)) : ' 🏆') : null),
    h('section.card',
      h('h2', '🥖 ', bie('How to send me a bánh mì', 'Cách tặng mình một ổ bánh mì')),
      h('ol.steps',
        h('li', bie('Tap the PayPal button and send your little gift — it would make my day! 💛', 'Bấm nút PayPal và gửi món quà nhỏ của bạn — mình sẽ vui cả ngày luôn đó! 💛')),
        h('li', h('strong', bie('Add your Bánh Mì Yap email or username to the PayPal note', 'Ghi email hoặc tên đăng nhập tài khoản Bánh Mì Yap vào lời nhắn PayPal')), email ? h('code', email) : null,
          h('span.muted', ' — ', bie('optional; it just tells me which account to thank.', 'không bắt buộc; chỉ để mình biết gửi lời cảm ơn cho tài khoản nào.'))),
        h('li', bie('Then it\'s my turn! I, Haley, read every gift and every note myself, and each one makes me so, so happy. When I can, I\'ll add your special thank-you surprises (a badge, a rare topping and more) to your Bánh Mì Yap account, usually within a few days. They\'re little extras inside the website, not money back. Thank you for brightening my day! 💛', 'Tới lượt mình nè! Mình — Haley — sẽ tự tay đọc từng món quà và từng lời nhắn của bạn, và mình sẽ vui lắm lắm đó. Khi có thể, mình sẽ tặng mấy món quà cảm ơn đặc biệt (huy hiệu, nhân bánh mì hiếm…) vào tài khoản Bánh Mì Yap của bạn, thường trong vài ngày. Đây là những món nho nhỏ trong website, không phải tiền gửi lại đâu nha. Cảm ơn bạn đã làm ngày của mình thêm rạng rỡ! 💛')))),
    h('section.card',
      h('h2', '🧱 ', bie('Thank-you wall', 'Bức tường cảm ơn')),
      wall.length ? h('div.wall', wall.map((w) => h('div.wall-item', h('span.avatar', w.avatar), h('span', w.display_name), h('span.count', '🥖×' + w.supporter_count))))
        : h('p.muted', bie('The wall is waiting for its very first name. 💛', 'Bức tường đang chờ cái tên đầu tiên đó. 💛')))), { bare: !signedIn() });
}

// ---------------------------------------------------------------- share your bánh mì
// The learner writes a name (theirs, or anything they like) on their bánh mì and saves the picture to show off.
const loadImg = (src) => new Promise((resolve) => {
  const im = new Image();
  im.onload = () => resolve(im);
  im.onerror = () => { if (src !== MASCOT) loadImg(MASCOT).then(resolve); else resolve(null); };
  im.src = src;
});
function roundRect(ctx, x, y, w, hgt, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hgt, r); ctx.arcTo(x + w, y + hgt, x, y + hgt, r); ctx.arcTo(x, y + hgt, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function wrapLines(ctx, text, maxW, maxLines) {
  const words = text.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const rest = lines.splice(maxLines - 1).join(' '); lines.push(rest); }
  return lines;
}
function fitFont(ctx, text, weight, family, max, maxW) {
  let size = max;
  do { ctx.font = `${weight} ${size}px ${family}`; size -= 2; } while (ctx.measureText(text).width > maxW && size > 18);
}
async function drawShareCard(canvas, { label, fillings, rare, stage, streak, level, lang }) {
  const W = 1080, H = 1350, ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  try { await document.fonts.load('800 60px "Baloo 2"'); await document.fonts.load('600 30px "Be Vietnam Pro"'); } catch { /* fonts may be blocked */ }
  const vi = lang === 'vi';
  // warm bakery background
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fffaf1'); g.addColorStop(1, '#fff0e7');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 640, 60, W / 2, 640, 560); glow.addColorStop(0, 'rgba(249,217,130,.55)'); glow.addColorStop(1, 'rgba(249,217,130,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#f3c3b9'; ctx.lineWidth = 6; roundRect(ctx, 30, 30, W - 60, H - 60, 44); ctx.stroke();
  // logo
  const logo = await loadImg('img/logo.webp');
  if (logo) { const lw = 300; ctx.drawImage(logo, (W - lw) / 2, 70, lw, lw * logo.height / logo.width); }
  // the bánh mì
  const bread = await loadImg(levelPhoto(fillings));
  if (bread) {
    const bw = 860, bh = bw * bread.height / bread.width;
    ctx.save(); ctx.shadowColor = 'rgba(89,59,43,.22)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 22;
    ctx.drawImage(bread, (W - bw) / 2, 660 - bh / 2, bw, bh); ctx.restore();
  }
  // rare toppings (a thank-you from Haley)
  const tops = await Promise.all(SUPPORTER_FILLINGS.slice(0, rare).map((f) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = rarePhoto(f.key); })));
  const ok = tops.filter(Boolean);
  ok.forEach((im, i) => { const s = 120, gap = 10, total = ok.length * (s + gap) - gap; ctx.drawImage(im, (W - total) / 2 + i * (s + gap), 840, s, s); });
  // name tag (kraft paper label)
  const text = label.trim() || (vi ? 'Ổ bánh mì của tôi' : 'My bánh mì');
  ctx.save(); ctx.translate(W / 2, 1010); ctx.rotate(-0.035);
  fitFont(ctx, text, 800, '"Baloo 2", system-ui, sans-serif', 84, 760);
  const tw = Math.min(820, ctx.measureText(text).width + 120);
  ctx.shadowColor = 'rgba(89,59,43,.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#e9c89e'; roundRect(ctx, -tw / 2, -70, tw, 140, 22); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(89,59,43,.35)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; roundRect(ctx, -tw / 2 + 14, -56, tw - 28, 112, 14); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#593b2b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4);
  ctx.restore();
  // stats + stage
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#36504e';
  ctx.font = '600 40px "Be Vietnam Pro", system-ui, sans-serif';
  const days = streak > 0 ? (vi ? `${streak} ngày liên tiếp` : `${streak}-day streak`) : (vi ? 'Mới bắt đầu' : 'Just getting started');
  const fil = vi ? `${fillings}/${FILLINGS.length} loại nhân` : `${fillings}/${FILLINGS.length} fillings`;
  ctx.fillText(`${days}  ·  ${fil}  ·  ${level}`, W / 2, 1140);
  ctx.fillStyle = '#66736c'; ctx.font = 'italic 400 31px "Be Vietnam Pro", system-ui, sans-serif';
  const line = bmLine(fillings)[vi ? 'vi' : 'en'];
  wrapLines(ctx, line, 900, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, 1196 + i * 40));
  ctx.fillStyle = '#3f6f6a';
  fitFont(ctx, vi ? 'Mình đang học nói tiếng Việt với Bánh Mì Yap · banhmiyap.pages.dev' : 'Learning to speak Vietnamese with Bánh Mì Yap · banhmiyap.pages.dev', 600, '"Be Vietnam Pro", system-ui, sans-serif', 30, 940);
  ctx.fillText(vi ? 'Mình đang học nói tiếng Việt với Bánh Mì Yap · banhmiyap.pages.dev' : 'Learning to speak Vietnamese with Bánh Mì Yap · banhmiyap.pages.dev', W / 2, 1288);
}
function shareCard(p, fillings, rare, stage) {
  const canvas = h('canvas.share-canvas', { width: 1080, height: 1350, role: 'img', 'aria-label': 'Your bánh mì picture / Ảnh ổ bánh mì của bạn' });
  const input = h('input', { type: 'text', maxLength: 28, value: p.display_name || '', placeholder: getLang() === 'vi' ? 'Tên bạn, hay gì cũng được' : 'Your name, or anything you like' });
  const draw = () => drawShareCard(canvas, { label: input.value, fillings, rare, stage, streak: p.streak || 0, level: p.level || 'A1', lang: getLang() });
  let tmr; input.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(draw, 200); });
  const fileName = () => `banh-mi-${(input.value.trim() || 'yap').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'yap'}.png`;
  const toBlob = () => new Promise((res) => canvas.toBlob(res, 'image/png'));
  const download = h('button.btn', { type: 'button', onclick: async () => {
    const blob = await toBlob(); if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = h('a', { href: url, download: fileName() }); document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(bie('Saved! Now go show it off 🥖', 'Đã lưu! Khoe liền đi nè 🥖'), 'ok');
  } }, '⬇️ ', bie('Download picture', 'Tải ảnh về'));
  const canShare = !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
  const share = canShare ? h('button.btn.secondary', { type: 'button', onclick: async () => {
    const blob = await toBlob(); if (!blob) return;
    try { await navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })], text: getLang() === 'vi' ? 'Ổ bánh mì của mình trên Bánh Mì Yap 🥖' : 'My bánh mì on Bánh Mì Yap 🥖' }); } catch { /* cancelled */ }
  } }, '📤 ', bie('Share', 'Chia sẻ')) : null;
  setTimeout(draw, 0);
  return h('div.share-bm',
    h('h3', '📸 ', bie('Show off your bánh mì', 'Khoe ổ bánh mì của bạn')),
    h('p.share-note', bie('Look how tasty your bánh mì is getting! 🥰 Write your name on it — or anything you like — then save the picture and show off this delicious bánh mì to everyone. Who knows, your friends might want to learn Vietnamese with you!',
      'Ổ bánh mì của bạn ngon dữ chưa nè! 🥰 Ghi tên bạn lên — hay ghi gì cũng được — rồi tải ảnh về và khoe ổ bánh mì ngon lành này với mọi người nha. Biết đâu bạn bè cũng muốn học tiếng Việt cùng bạn đó!')),
    h('label.field', h('span.f-label', bie('Words on your bánh mì', 'Chữ trên ổ bánh mì')), input),
    h('div.share-preview', canvas),
    h('div.row.share-actions', download, share));
}

// ---------------------------------------------------------------- mailbox
const MAIL_KINDS = [
  ['idea', '💡', 'An idea', 'Một ý tưởng'],
  ['lesson', '📚', 'A lesson wish or fix', 'Góp ý bài học'],
  ['language', '🗣️', 'Vietnamese that sounds off', 'Tiếng Việt nghe chưa đúng'],
  ['bug', '🐞', 'Something broke', 'Có gì đó bị lỗi'],
  ['hello', '💛', 'Just saying hi', 'Chỉ muốn nhắn vài lời'],
  ['other', '🥖', 'Something else', 'Chuyện khác'],
];
/** The bánh mì mailbox: anyone can send a note to help make the bánh mì (the app) tastier. */
function mailboxView(kind0, about) {
  let kind = MAIL_KINDS.some((k) => k[0] === kind0) ? kind0 : 'idea';
  const page = about || state.lastPage || '';
  const err = h('p.error', { role: 'alert' });
  const msg = h('textarea#mail-message', { rows: 6, maxLength: 2000, required: true, placeholder: vi() ? 'Bạn muốn kể gì cũng được nè, tiếng Anh hay tiếng Việt đều được, viết sao cho thoải mái nhất. Mình rất mong được đọc thư của bạn! 💛' : 'Tell me anything you like, in English or Vietnamese, whichever feels easier. I\'d love to hear from you! 💛' });
  const count = h('span.mail-count', '0 / 2000');
  msg.addEventListener('input', () => { count.textContent = `${msg.value.length} / 2000`; });
  const contact = h('input#mail-contact', { type: 'text', autocomplete: 'email', maxLength: 200, placeholder: vi() ? 'Email, Zalo hay Facebook của bạn…' : 'Your email, Zalo or Facebook…' });
  const chips = h('div.mail-kinds', { role: 'radiogroup', 'aria-label': 'What is it about? / Về chuyện gì?' }, MAIL_KINDS.map(([k, icon, en, v]) => {
    const btn = h('button.mail-kind' + (k === kind ? '.selected' : ''), { type: 'button', role: 'radio', 'aria-checked': String(k === kind), onclick: () => {
      kind = k;
      chips.querySelectorAll('.mail-kind').forEach((x) => { x.classList.remove('selected'); x.setAttribute('aria-checked', 'false'); });
      btn.classList.add('selected'); btn.setAttribute('aria-checked', 'true');
    } }, h('span.mail-kind-icon', icon), bie(en, v));
    return btn;
  }));
  const send = h('button.btn.big.secondary', { type: 'submit' }, '📮 ', bie('Send to Haley', 'Gửi cho Haley'));
  const box = h('div.mail-box');
  const form = h('form.mail-form.card', { onsubmit: async (e) => {
    e.preventDefault();
    clear(err);
    if (msg.value.trim().length < 2) { put(err, bie('Could you write a few more words? I\'d love to understand what you mean.', 'Bạn viết thêm vài chữ nữa nhé, để mình hiểu ý bạn hơn.')); msg.focus(); return; }
    busy(send, true);
    try {
      await api.sendMail(kind, msg.value, contact.value.trim(), page, getLang());
      put(clear(box), mailThanks());
      window.scrollTo(0, 0);
    } catch (ex) { err.textContent = ex.message || t('error'); } finally { busy(send, false); }
  } },
  h('h2', bie('What is it about?', 'Bạn muốn nhắn về chuyện gì?')),
  chips,
  h('label.field', { for: 'mail-message' }, h('span', bie('Your note', 'Lời nhắn của bạn')), msg, count),
  h('label.field', { for: 'mail-contact' }, h('span', bie('Want me to write back? (optional)', 'Muốn mình trả lời không? (không bắt buộc)')), contact,
    h('small.hint', signedIn() ? bie('Leave your email or another way to reach you, and I\'ll write back. Since you\'re signed in, I\'ll also see your account name next to your note.', 'Để lại email hoặc cách liên lạc khác, mình sẽ trả lời bạn nhé. Vì bạn đang đăng nhập nên mình cũng sẽ thấy tên tài khoản của bạn bên cạnh lời nhắn.')
      : bie('Leave your email or another way to reach you, and I\'ll write back. You don\'t need an account, and you can leave this blank if you\'d rather stay anonymous.', 'Để lại email hoặc cách liên lạc khác, mình sẽ trả lời bạn nhé. Không cần tài khoản đâu, và nếu muốn giấu tên thì bạn cứ để trống ô này.'))),
  err, send);
  put(box, form);
  frame(h('div.mailbox',
    h('header.mail-hero',
      mascotImg('greet', 1, 140),
      h('div',
        h('p.kicker', '📮 ', bie('The bánh mì mailbox', 'Hộp thư bánh mì')),
        h('h1', bie('Help me make the bánh mì tastier', 'Giúp mình làm ổ bánh mì ngon hơn nhé')),
        h('p.sub', bie('Ideas, lesson wishes, a word that sounds off, a bug, or just a hello — send me anything. I read every note myself.',
          'Ý tưởng, bài học bạn muốn có, một chữ nghe chưa đúng, một lỗi nhỏ hay chỉ là lời chào — gửi gì cũng được. Mình tự đọc từng lá thư.')))),
    box), { bare: !signedIn() });
}
function mailThanks() {
  const hero = mascotImg('celebrate', 1, 180);
  return h('div.mail-thanks.card',
    burst(hero, 12),
    h('h2', bie('Got it — thank you!', 'Nhận được rồi — cảm ơn bạn nhiều!')),
    h('p', bie('Every note helps make the bánh mì a little tastier. 💛', 'Mỗi lá thư giúp ổ bánh mì ngon hơn một chút. 💛')),
    h('div.row', { style: { justifyContent: 'center' } },
      h('button.btn.ghost', { onclick: () => mailboxView() }, bie('Send another', 'Gửi thêm')),
      h('a.btn', { href: signedIn() ? '#/learn' : '#/' }, bie('Back to learning', 'Quay lại học'))));
}

// ---------------------------------------------------------------- password
/** Change your password. Right after an admin reset (must_change_password) it is required and skips the current password. */
async function passwordView() {
  frame(loading());
  const forced = !!(state.profile && state.profile.must_change_password);
  if (!(await api.hasPassword().catch(() => false))) {
    return frame(h('section.card.password-card',
      h('h1', '🔑 ', bie('Password', 'Mật khẩu')),
      h('p', bie('You sign in with Google, so there\'s no Bánh Mì Yap password to change.', 'Bạn đăng nhập bằng Google nên không có mật khẩu Bánh Mì Yap nào để đổi.')),
      h('a.btn.ghost', { href: '#/profile' }, bie('Back to your profile', 'Quay lại hồ sơ'))));
  }
  const err = h('p.error', { role: 'alert' });
  const cur = forced ? null : passwordField({ autocomplete: 'current-password' });
  const pw = passwordField({ autocomplete: 'new-password' });
  const pw2 = passwordField({ autocomplete: 'new-password' });
  const submit = h('button.btn.big.full', { type: 'submit' }, '🔒 ', bie('Save new password', 'Lưu mật khẩu mới'));
  const fail = (msg, el) => { put(clear(err), msg); if (el) el.focus(); };
  const form = h('form.auth-form', { onsubmit: async (e) => {
    e.preventDefault();
    clear(err);
    if (cur && !cur.input.value) return fail(bie('Please type your current password first.', 'Bạn nhập mật khẩu hiện tại trước nhé.'), cur.input);
    if (pw.input.value.length < 8) return fail(bie('Please use at least 8 characters.', 'Mật khẩu cần ít nhất 8 ký tự.'), pw.input);
    if (pw.input.value !== pw2.input.value) return fail(bie('The two passwords don\'t match yet. Could you type them again?', 'Hai mật khẩu chưa giống nhau. Bạn nhập lại giúp mình nhé.'), pw2.input);
    if (cur && cur.input.value === pw.input.value) return fail(bie('That\'s the same as your current password. Want to pick a new one?', 'Mật khẩu mới đang giống mật khẩu cũ. Bạn chọn mật khẩu khác nhé?'), pw.input);
    [cur, pw, pw2].forEach((f) => f && f.hide());
    busy(submit, true);
    try {
      await api.changePassword(cur ? cur.input.value : null, pw.input.value);
      if (state.profile) state.profile.must_change_password = false;
      toast(bie('Your new password is saved. 🔒', 'Đã lưu mật khẩu mới. 🔒'), 'ok');
      go(forced ? '#/learn' : '#/profile');
    } catch (ex) {
      const code = ex && ex.code, msg = String((ex && ex.message) || '');
      if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) fail(bie('Hmm, your current password doesn\'t match. Could you check it again?', 'Hmm, mật khẩu hiện tại chưa đúng. Bạn kiểm tra lại giúp mình nhé?'), cur && cur.input);
      else if (code === 'same_password' || /should be different/i.test(msg)) fail(bie('That\'s the same as your current password. Want to pick a new one?', 'Mật khẩu mới đang giống mật khẩu cũ. Bạn chọn mật khẩu khác nhé?'), pw.input);
      else fail(authError(ex, true));
    } finally { busy(submit, false); }
  } },
  cur ? h('label', bie('Current password', 'Mật khẩu hiện tại'), cur.wrap) : null,
  h('label', bie('New password', 'Mật khẩu mới'), pw.wrap),
  h('label', bie('Repeat new password', 'Nhập lại mật khẩu mới'), pw2.wrap),
  h('p.hint', bie('At least 8 characters.', 'Ít nhất 8 ký tự.')),
  err, submit);
  frame(h('section.card.password-card',
    h('h1', '🔑 ', forced ? bie('Choose a new password', 'Chọn mật khẩu mới') : bie('Change your password', 'Đổi mật khẩu')),
    forced ? h('p.notice', bie('You signed in with a temporary password. Please choose your own password to continue.', 'Bạn vừa đăng nhập bằng mật khẩu tạm. Bạn chọn mật khẩu của riêng mình để tiếp tục nhé.')) : null,
    form,
    forced ? h('p.switch', h('a', { href: '#/', onclick: async (e) => { e.preventDefault(); await api.signOut(); } }, bie('Sign out', 'Đăng xuất'))) : h('p.switch', h('a', { href: '#/profile' }, bie('Cancel', 'Huỷ')))));
  (cur ? cur.input : pw.input).focus();
}

// ---------------------------------------------------------------- profile
async function profileView() {
  if (!signedIn()) return go('#/login');
  frame(loading());
  await Promise.all([loadCourse(), loadLearner()]);
  const p = state.profile;
  const done = finishedUnits(state.course, new Set(state.progress.keys())).length;
  const form = {
    display_name: h('input', { type: 'text', value: p.display_name, maxLength: 40 }),
    region: h('select', REGIONS.map((r) => h('option', { value: r, selected: p.region === r }, `${t(r)} — ${t(r + '_city')}`))),
    level: h('select', LEVELS.map((l) => h('option', { value: l, selected: p.level === l }, l === 'A0' ? 'Starter · Làm quen' : l))),
    ui_lang: h('select', h('option', { value: 'en', selected: p.ui_lang === 'en' }, 'English first / Tiếng Anh trước'), h('option', { value: 'vi', selected: p.ui_lang === 'vi' }, 'Vietnamese first / Tiếng Việt trước')),
    daily_goal: h('select', [[30, 1], [60, 2], [90, 3]].map(([g, n]) => h('option', { value: g, selected: p.daily_goal === g }, `${n} ${n > 1 ? 'lessons' : 'lesson'} / ${n} bài (${g} XP)`))),
    show_on_leaderboard: h('input', { type: 'checkbox', checked: p.show_on_leaderboard }),
    show_on_wall: h('input', { type: 'checkbox', checked: p.show_on_wall !== false }),
  };
  let avatar = p.avatar;
  const isSupporter = (p.supporter_count || 0) > 0;
  const avatars = h('div.avatar-pick', [...AVATARS, ...SUPPORTER_AVATARS].map((a) => {
    const locked = SUPPORTER_AVATARS.includes(a) && !isSupporter;
    return h('button.avatar-opt' + (a === avatar ? '.selected' : '') + (locked ? '.locked' : ''), { type: 'button', 'aria-label': a, disabled: locked, title: locked ? 'Supporters only / Dành cho người ủng hộ' : a, onclick: (e) => {
      avatar = a; avatars.querySelectorAll('.avatar-opt').forEach((x) => x.classList.remove('selected')); e.currentTarget.classList.add('selected');
    } }, a);
  }));
  const saveBtn = h('button.btn', { type: 'submit' }, b('save'));
  const earned = new Set(state.myBadges.map((bd) => bd.badge_id));
  const rare = Math.min(SUPPORTER_FILLINGS.length, p.supporter_count || 0);
  const hasPw = await api.hasPassword().catch(() => false);
  const pwCard = h('section.card', h('h2', '🔑 ', bie('Password', 'Mật khẩu')),
    hasPw ? [h('p.muted', bie('Change the password you use to sign in.', 'Đổi mật khẩu bạn dùng để đăng nhập.')), h('a.btn.ghost', { href: '#/password' }, bie('Change password', 'Đổi mật khẩu'))]
      : h('p.muted', bie('You sign in with Google, so there\'s no password to change here.', 'Bạn đăng nhập bằng Google nên không có mật khẩu để đổi ở đây.')));
  frame([
    h('section.profile-top.card',
      h('span.avatar.xl', p.avatar), h('div', h('h1', p.display_name, isSupporter ? h('span.flair', ' ✨') : null), h('p.muted', `${t('signed_in_as')} ${loginName(state.session.user.email)}`)),
      h('div.stats-strip',
        h('div.mini-stat', h('span.v', '⭐ ' + p.xp), h('span.l', b('xp'))),
        h('div.mini-stat', h('span.v', '🔥 ' + p.streak), h('span.l', b('streak'))),
        h('div.mini-stat', h('span.v', '🏅 ' + p.best_streak), h('span.l', b('best_streak'))),
        h('div.mini-stat', h('span.v', '❄️ ' + (p.streak_freezes || 0)), h('span.l', bie('Streak freezes', 'Vé nghỉ'))),
        h('div.mini-stat', h('span.v', '📗 ' + state.progress.size), h('span.l', b('lessons_done'))))),
    h('section.card.banhmi-card',
      h('h2', '🥖 ', bie('Your bánh mì', 'Ổ bánh mì của bạn')),
      h('p.muted', bie('Every topic you finish adds a new filling to your bánh mì. If you gift me a bánh mì, I add a rare one as a little thank-you. ✨', 'Mỗi chủ đề bạn học xong là ổ bánh mì có thêm một loại nhân mới. Ai tặng mình bánh mì thì mình gửi thêm nhân hiếm để cảm ơn nè. ✨')),
      h('div.bm-stage', h('span.bm-stage-ic', { 'aria-hidden': 'true' }, '🔥'), h('div', h('strong', bie(stageFor(p.streak).en, stageFor(p.streak).vi)), h('div.muted', stageLine(p.streak)))),
      h('p.bm-desc.big', bie(bmLine(done).en, bmLine(done).vi), rare ? h('span.bm-desc-rare', ' ', bie(BM_RARE_LINE.en, BM_RARE_LINE.vi)) : null),
      h('div.banhmi-wrap', banhMiPic(done, 280, rare, stageFor(p.streak).n),
        h('ul.fillings', [...FILLINGS.map((f, i) => h('li' + (i < done ? '.got' : ''), h('span.sw', { style: { background: f.color } }), fillingName(f))),
          ...SUPPORTER_FILLINGS.slice(0, rare).map((f) => h('li.got.rare', h('span.sw', { style: { background: f.color } }), '✨ ', fillingName(f)))])),
      h('div.bm-rare-link', h('a', { href: '#/support' }, '💛 ', bie('See the rare fillings', 'Xem nhân hiếm'))),
      shareCard(p, done, rare, stageFor(p.streak))),
    h('section.card', h('h2', '🏅 ', b('badges')), h('div.badge-grid', state.allBadges.map((bd) =>
      h('div.badge' + (earned.has(bd.id) ? '.earned' : ''), { title: tr(bd, 'description') }, h('span.emoji', bd.emoji), trb(bd, 'name'), h('small', tr(bd, 'description')))))),
    h('section.card', h('h2', '🧭 ', b('placement')), h('p.muted', b('placement_intro')), h('a.btn.ghost', { href: '#/placement' }, b('start'))),
    pwCard,
    h('form.card.settings-form', { onsubmit: async (e) => {
      e.preventDefault();
      busy(saveBtn, true);
      try {
        state.profile = await api.updateProfile({
          display_name: form.display_name.value.trim() || p.display_name, avatar, region: form.region.value, level: form.level.value,
          ui_lang: form.ui_lang.value, daily_goal: Number(form.daily_goal.value), show_on_leaderboard: form.show_on_leaderboard.checked, show_on_wall: form.show_on_wall.checked,
        });
        setLang(state.profile.ui_lang);
        ss.del('bmy.level');
        toast(b('settings_saved'), 'ok');
        profileView();
      } catch (ex) { toast(ex.message || t('error'), 'bad'); } finally { busy(saveBtn, false); }
    } },
    h('h2', '⚙️ ', bie('Settings', 'Cài đặt')),
    h('label', b('avatar'), avatars),
    h('label', b('name'), form.display_name),
    h('label', b('accent'), form.region, h('small.hint', bie('Every lesson speaks this accent and uses its everyday words.', 'Cả bài học sẽ nói đúng giọng và dùng đúng từ của miền này.'))),
    h('label', b('level'), form.level),
    h('label', b('ui_lang'), form.ui_lang),
    h('label', b('goal_min'), form.daily_goal),
    h('label.check', form.show_on_leaderboard, b('show_lb')),
    h('label.check', form.show_on_wall, bie('Show me on the thank-you wall', 'Cho tên bạn hiện trên bức tường cảm ơn')),
    saveBtn),
    h('section.card.danger-zone',
      h('button.btn.ghost', { onclick: async () => { await api.signOut(); } }, b('sign_out')),
      h('button.btn.danger.ghost', { onclick: async () => {
        if (await confirmBox(b('delete_confirm'), b('delete'), b('cancel'), true)) { await api.deleteAccount(); go('#/'); }
      } }, b('delete_account'))),
  ]);
}

// ---------------------------------------------------------------- router
async function route() {
  if (state.player) { state.player.destroy(); state.player = null; }
  stop();
  window.scrollTo(0, 0);
  if (!isConfigured()) { frame(h('p.notice', b('not_configured')), { bare: true }); return; }
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  if (parts[0] !== 'mailbox') state.lastPage = location.hash || '#/';
  try {
    if (state.profile && state.profile.banned && !['profile', 'about', 'support'].includes(parts[0])) { frame(h('p.notice', b('blocked'))); return; }
    // After an admin sets a temporary password, choosing a new one comes first.
    if (state.profile && state.profile.must_change_password && !['password', 'about', 'privacy'].includes(parts[0])) return go('#/password');
    switch (parts[0]) {
      case '': return homeView();
      case 'demo': return lessonView(null, parts[1] === 'advanced' ? 'advanced' : 'beginner');
      case 'placement': return placementView();
      case 'sounds': return soundsView();
      case 'login': return authView('login');
      case 'signup': return authView('signup');
      case 'learn': return learnView();
      case 'lesson': return lessonView(parts[1]);
      case 'culture': return signedIn() ? cultureView() : go('#/login');
      case 'game': return accentGameView();
      case 'leaderboard': return signedIn() ? leaderboardView() : go('#/login');
      case 'profile': return profileView();
      case 'password': return signedIn() ? passwordView() : go('#/login');
      case 'about': return aboutView();
      case 'support': return supportView();
      case 'mailbox': return mailboxView(parts[1], parts[2] ? decodeURIComponent(parts[2]) : '');
      case 'admin': {
        if (!isAdmin()) return go('#/learn');
        const { adminView } = await import('./admin.js');
        return adminView({ app, frame, state, parts, reload: () => loadCourse(true) });
      }
      default: return go(signedIn() ? '#/learn' : '#/');
    }
  } catch (e) {
    console.error(e);
    frame(h('p.error', e.message === 'not_configured' ? b('not_configured') : b('error')));
  }
}

async function onSession(session) {
  const was = state.session && state.session.user.id;
  state.session = session;
  state.profile = session ? await api.profile().catch(() => null) : null;
  if (state.profile && state.profile.ui_lang && state.profile.ui_lang !== getLang()) setLang(state.profile.ui_lang);
  if (session && !was) {
    await loadLearner().catch(() => {});
    await claimPending().catch(() => {});
    if (['', '#', '#/', '#/login', '#/signup'].includes(location.hash) || location.search.includes('code=')) {
      history.replaceState(null, '', location.pathname + '#/learn');
    }
  }
  if (!session) { state.progress = new Map(); state.course = null; }
  route();
}

(async function start() {
  await init();
  if (!isConfigured()) { route(); return; }
  try {
    [state.settings, state.characters] = await Promise.all([api.settings(), api.characters()]);
  } catch (e) { console.error(e); }
  window.addEventListener('hashchange', route);
  api.onAuth((s) => { if ((s && s.user.id) !== (state.session && state.session.user.id)) onSession(s); });
  await onSession(await api.session());
})();

export { state };
