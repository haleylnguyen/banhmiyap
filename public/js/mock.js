// In-browser stand-in for Supabase, used only for local previews and UI tests (?mock).
// It reads the starter course from /content/course.json, which is not part of the deployed site.
import { todayLocal, session as ss } from './ui.js';

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));

export async function createMock() {
  const course = await fetch('content/course.json').then((r) => r.json());
  const db = { units: [], lessons: [], exercises: [], cards: [], badges: [], characters: [], progress: [], xp: [], userBadges: [], profiles: [], placement: [], mail: [] };
  for (const [level, qs] of Object.entries(course.placement || {})) qs.forEach((q, i) => db.placement.push({ id: `p-${level}-${i}`, level, position: i, published: true, ...q }));
  const lessonByKey = {};
  course.characters.forEach((c, i) => db.characters.push({ ...c, position: i }));
  course.units.forEach((u, ui) => {
    const unit = { id: 'u-' + u.code, level: u.level, code: u.code, position: ui, emoji: u.emoji, title_en: u.title_en, title_vi: u.title_vi, description_en: u.description_en, description_vi: u.description_vi, published: true };
    db.units.push(unit);
    u.lessons.forEach((l, li) => {
      const lesson = { id: 'l-' + l.key, unit_id: unit.id, code: l.code, position: li, title_en: l.title_en, title_vi: l.title_vi, intro_en: l.intro_en, intro_vi: l.intro_vi, xp: l.xp, published: true };
      lessonByKey[l.key] = lesson.id;
      db.lessons.push(lesson);
      l.exercises.forEach((e, ei) => db.exercises.push({ id: `e-${l.key}-${ei}`, lesson_id: lesson.id, position: ei, kind: e.kind, data: e.data }));
      if (l.card) db.cards.push({ id: 'c-' + l.key, lesson_id: lesson.id, position: 0, published: true, ...l.card });
    });
  });
  course.badges.forEach((b) => db.badges.push({ id: 'b-' + b.code, active: true, ...b }));
  // Sample notes so the admin mailbox has something to show in the preview.
  db.mail.push(
    { id: 'mail-s1', created_at: new Date(Date.now() - 3600e3).toISOString(), kind: 'lesson', message: 'Could you add a lesson about ordering phở and bún bò? I always freeze at the stall!', contact: 'sample@example.com', page: '#/learn', ui_lang: 'en', status: 'new', admin_note: null, user_id: null, display_name: null, email: null },
    { id: 'mail-s2', created_at: new Date(Date.now() - 86400e3).toISOString(), kind: 'hello', message: 'Cảm ơn Haley nhiều nha, app dễ thương quá!', contact: null, page: '#/about', ui_lang: 'vi', status: 'read', admin_note: null, user_id: null, display_name: null, email: null });
  let settings = { paypal_url: 'https://paypal.me/example', about_emoji: (course.about || {}).emoji || '👋', about_title_en: (course.about || {}).title_en || 'About me', about_title_vi: (course.about || {}).title_vi || 'Về mình', about_en: (course.about || {}).en || '', about_vi: (course.about || {}).vi || '', demo_beginner_lesson_id: lessonByKey[course.demo_lessons.beginner], demo_advanced_lesson_id: lessonByKey[course.demo_lessons.advanced], xp_perfect_bonus: 5, repeat_xp_percent: 50, announcement_en: '', announcement_vi: '' };

  let session = JSON.parse(ss.get('bmy.mock.session') || 'null');
  const listeners = [];
  const setSession = (s) => { session = s; ss.set('bmy.mock.session', JSON.stringify(s)); listeners.forEach((cb) => cb(s)); };
  const me = () => session && db.profiles.find((p) => p.id === session.user.id);
  const ensureProfile = (email, meta = {}) => {
    let p = db.profiles.find((x) => x.email === email);
    if (!p) {
      p = { id: uid(), email, display_name: meta.display_name || email.split('@')[0], avatar: '🥖', daily_goal: 30, streak_freezes: 0, role: email.startsWith('admin') ? 'admin' : 'learner', supporter_count: email.startsWith('admin') ? 3 : 0, show_on_wall: true, region: meta.region || (email.startsWith('central') ? 'central' : email.startsWith('south') ? 'south' : 'north'), level: 'A1', ui_lang: meta.ui_lang || 'en', show_on_leaderboard: true, xp: 0, streak: 0, best_streak: 0, last_active_date: null, banned: false, created_at: new Date().toISOString() };
      db.profiles.push(p);
      // a few classmates for the leaderboard
      if (db.profiles.length === 1) {
        for (const [n, a, x] of [['Hana', '🍜', 60], ['Tom', '☕', 35], ['Linh', '🌶️', 120]]) {
          const o = { id: uid(), email: n.toLowerCase() + '@example.com', display_name: n, avatar: a, role: 'learner', show_on_leaderboard: true, show_on_wall: true, supporter_count: n === 'Linh' ? 5 : n === 'Hana' ? 1 : 0, xp: x, banned: false, created_at: new Date().toISOString() };
          db.profiles.push(o);
          db.xp.push({ user_id: o.id, amount: x, local_date: todayLocal(), created_at: new Date().toISOString() });
        }
      }
    }
    return p;
  };
  if (session) session.user.id = ensureProfile(session.user.email).id;
  const needAdmin = () => { if (!me() || me().role !== 'admin') throw new Error('Admins only.'); };
  const delay = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 60));

  return {
    async session() { return session; },
    onAuth(cb) { listeners.push(cb); },
    async signInGoogle() { const p = ensureProfile('google.user@example.com', { display_name: 'Google User' }); setSession({ user: { id: p.id, email: p.email } }); },
    async signIn(email) { const p = ensureProfile(email); setSession({ user: { id: p.id, email } }); },
    async signUp(email, _pw, meta) {
      if (db.profiles.some((x) => x.email === email)) throw Object.assign(new Error('User already registered'), { code: 'user_already_exists' });
      const p = ensureProfile(email, meta); setSession({ user: { id: p.id, email } }); return { session };
    },
    async signOut() { setSession(null); },
    async hasPassword() { return !!session && session.user.email !== 'google.user@example.com'; },
    async changePassword(current, next) {
      if (!me()) throw new Error('not signed in');
      if (current != null && current === 'wrong-password') throw Object.assign(new Error('Invalid login credentials'), { code: 'invalid_credentials' });
      if (String(next || '').length < 8) throw Object.assign(new Error('Password should be at least 8 characters.'), { code: 'weak_password' });
      me().must_change_password = false;
      return delay(null);
    },

    async settings() { return delay(settings); },
    async characters() { return delay(db.characters); },
    async course() { return delay(db.units.map((u) => ({ ...u, lessons: db.lessons.filter((l) => l.unit_id === u.id) }))); },
    async lesson(id) {
      const l = db.lessons.find((x) => x.id === id);
      if (!l) return null;
      return delay({ ...l, exercises: db.exercises.filter((e) => e.lesson_id === id).sort((a, b) => a.position - b.position), card: db.cards.find((c) => c.lesson_id === id) || null });
    },
    async cultureCards() { return delay(db.cards); },
    async badges() { return delay(db.badges); },
    async placement() { return delay(db.placement); },
    async supportersWall() { return delay(db.profiles.filter((p) => p.supporter_count > 0 && p.show_on_wall && p.role !== 'admin').sort((a, b) => b.supporter_count - a.supporter_count).map((p) => ({ display_name: p.display_name, avatar: p.avatar, supporter_count: p.supporter_count }))); },

    async profile() { return delay(me() || null); },
    async updateProfile(patch) { Object.assign(me(), patch); return delay(me()); },
    async progress() { return delay(db.progress.filter((p) => p.user_id === me()?.id)); },
    async myBadges() { return delay(db.userBadges.filter((b) => b.user_id === me()?.id)); },
    async myWeek() {
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        out.push({ local_date: ds, xp: db.xp.filter((x) => x.user_id === me()?.id && x.local_date === ds).reduce((s, x) => s + x.amount, 0) });
      }
      return delay(out);
    },
    async leaderboard() {
      const tot = {};
      db.xp.forEach((x) => { tot[x.user_id] = (tot[x.user_id] || 0) + x.amount; });
      const rows = Object.entries(tot).map(([id, week_xp]) => ({ p: db.profiles.find((p) => p.id === id), week_xp }))
        .filter((r) => r.p && r.p.role !== 'admin' && (r.p.show_on_leaderboard || r.p.id === me()?.id)).sort((a, b) => b.week_xp - a.week_xp);
      return delay(rows.map((r, i) => ({ rank: i + 1, display_name: r.p.display_name, avatar: r.p.avatar, week_xp: r.week_xp, is_me: r.p.id === me()?.id, supporter: (r.p.supporter_count || 0) > 0 })));
    },
    async completeLesson(id, correct, total, day) {
      const p = me();
      if (!p) throw new Error('Please sign in first.');
      const l = db.lessons.find((x) => x.id === id);
      const graded = db.exercises.filter((e) => e.lesson_id === id && !['learn', 'dialogue', 'speak'].includes(e.kind)).length;
      if (total !== graded || correct > total) throw new Error('Lesson result does not match the lesson.');
      const prev = db.progress.find((x) => x.user_id === p.id && x.lesson_id === id);
      const perfect = correct === total;
      let xp = prev ? Math.ceil(l.xp * settings.repeat_xp_percent / 100) : l.xp;
      if (perfect) xp += settings.xp_perfect_bonus;
      if (prev) { prev.times++; prev.best_correct = Math.max(prev.best_correct, correct); prev.perfect = prev.perfect || perfect; }
      else db.progress.push({ user_id: p.id, lesson_id: id, times: 1, best_correct: correct, total, perfect });
      const today = day || todayLocal();
      db.xp.push({ user_id: p.id, amount: xp, local_date: today, created_at: new Date().toISOString() });
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yd = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
      p.streak = p.last_active_date === today ? Math.max(1, p.streak) : p.last_active_date === yd ? p.streak + 1 : 1;
      p.best_streak = Math.max(p.best_streak, p.streak);
      p.last_active_date = today;
      p.xp += xp;
      const done = db.progress.filter((x) => x.user_id === p.id);
      const fresh = db.badges.filter((b) => !db.userBadges.some((u) => u.user_id === p.id && u.badge_id === b.id) && (
        (b.rule === 'xp' && p.xp >= b.threshold) || (b.rule === 'streak' && p.streak >= b.threshold) ||
        (b.rule === 'lessons' && done.length >= b.threshold) || (b.rule === 'perfect' && done.filter((x) => x.perfect).length >= b.threshold)));
      fresh.forEach((b) => db.userBadges.push({ user_id: p.id, badge_id: b.id, earned_at: new Date().toISOString() }));
      const todayXp = db.xp.filter((x) => x.user_id === p.id && x.local_date === today).reduce((s, x) => s + x.amount, 0);
      return delay({ xp_gained: xp, perfect, first_time: !prev, total_xp: p.xp, streak: p.streak, best_streak: p.best_streak, today_xp: todayXp, daily_goal: p.daily_goal, new_badges: fresh.map((b) => ({ code: b.code, emoji: b.emoji, name_en: b.name_en, name_vi: b.name_vi })) });
    },
    async deleteAccount() { db.profiles = db.profiles.filter((p) => p !== me()); setSession(null); },

    async sendMail(kind, message, contact, page, lang) {
      const msg = String(message || '').trim();
      if (msg.length < 2) throw new Error('Please write a little more.');
      if (msg.length > 2000) throw new Error('Please keep it under 2000 characters.');
      const id = 'mail-' + (db.mail.length + 1);
      db.mail.unshift({ id, created_at: new Date().toISOString(), kind, message: msg, contact: contact || null, page: page || null, ui_lang: lang || null,
        status: 'new', admin_note: null, user_id: me() ? me().id : null, display_name: me() ? me().display_name : null, email: me() && session ? session.user.email : null });
      return delay(id);
    },
    async adminMailbox(status) { needAdmin(); return delay(db.mail.filter((m) => !status || m.status === status).map((m) => ({ ...m }))); },
    async adminMailUpdate(id, patch) { needAdmin(); Object.assign(db.mail.find((m) => m.id === id) || {}, patch); return delay(null); },
    async adminMailDelete(id) { needAdmin(); db.mail = db.mail.filter((m) => m.id !== id); return delay(null); },
    async adminStats() { needAdmin(); return delay({ mail_new: db.mail.filter((m) => m.status === 'new').length, supporters: db.profiles.filter((p) => p.supporter_count > 0).length, gifts: db.profiles.reduce((s2, p) => s2 + (p.supporter_count || 0), 0), learners: db.profiles.length, active_7d: 2, lessons_done_7d: db.xp.length, xp_7d: db.xp.reduce((s, x) => s + x.amount, 0) }); },
    async adminUsers(q) {
      needAdmin();
      return delay(db.profiles.filter((p) => !q || p.email.includes(q) || p.display_name.includes(q))
        .map((p) => ({ id: p.id, email: p.email, display_name: p.display_name, role: p.role, xp: p.xp, streak: p.streak || 0, best_streak: p.best_streak || 0, streak_freezes: p.streak_freezes || 0, level: p.level, region: p.region, lessons: db.progress.filter((x) => x.user_id === p.id).length, supporter_count: p.supporter_count || 0, banned: p.banned, created_at: p.created_at, last_active_date: p.last_active_date, password_login: p.email !== 'google.user@example.com', must_change_password: !!p.must_change_password })));
    },
    async adminCreateUser(login, password, name, role) {
      needAdmin();
      const v = String(login || '').trim().toLowerCase();
      const email = v.includes('@') ? v : `${v}@banhmiyap.pages.dev`;
      if (!/^[a-z0-9._-]{3,30}$/.test(v) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Error('Usernames are 3–30 letters or numbers (also . _ -), no spaces.');
      if (String(password || '').length < 8) throw new Error('Password should be at least 8 characters.');
      if (db.profiles.some((x) => x.email === email)) throw Object.assign(new Error('User already registered'), { code: '23505' });
      const p = ensureProfile(email, { display_name: name }); p.role = role === 'admin' ? 'admin' : 'learner'; return p.id;
    },
    async adminEditLearner(id, c) {
      needAdmin();
      const p = db.profiles.find((x) => x.id === id);
      if (!p) throw new Error('User not found.');
      if ((c.streak ?? 0) < 0 || (c.best_streak ?? 0) < 0) throw new Error('The streak cannot be negative.');
      if (c.freezes != null && (c.freezes < 0 || c.freezes > 2)) throw new Error('Streak freezes go from 0 to 2.');
      const xp = Math.max(0, (p.xp || 0) + (c.xp_delta || 0));
      if (xp !== p.xp) db.xp.push({ user_id: id, amount: xp - (p.xp || 0), local_date: todayLocal(), created_at: new Date().toISOString() });
      p.xp = xp;
      if (c.streak != null) p.streak = c.streak;
      p.best_streak = Math.max(c.best_streak ?? p.best_streak ?? 0, p.streak || 0);
      if (c.freezes != null) p.streak_freezes = c.freezes;
      if (c.level) p.level = c.level;
      if (c.region) p.region = c.region;
      if (c.supporter_count != null) p.supporter_count = c.supporter_count;
      if (c.display_name) p.display_name = c.display_name;
      return delay(null);
    },
    async adminResetPassword(id, password) {
      needAdmin();
      const p = db.profiles.find((x) => x.id === id);
      if (!p) throw new Error('No such user.');
      if (p.email === 'google.user@example.com') throw new Error('This person signs in with Google, so there is no password to reset.');
      if (String(password || '').length < 8) throw new Error('Password should be at least 8 characters.');
      p.must_change_password = true;
      return delay(null);
    },
    async adminAddSupport(id, delta) {
      needAdmin();
      const p = db.profiles.find((x) => x.id === id);
      p.supporter_count = Math.max(0, (p.supporter_count || 0) + delta);
      db.badges.filter((b) => b.rule === 'supporter' && p.supporter_count >= b.threshold && !db.userBadges.some((u) => u.user_id === id && u.badge_id === b.id))
        .forEach((b) => db.userBadges.push({ user_id: id, badge_id: b.id, earned_at: new Date().toISOString() }));
      return p.supporter_count;
    },
    async adminSetUser(id, role, banned) { needAdmin(); Object.assign(db.profiles.find((p) => p.id === id), { role, banned }); },
    async allExercises() { return delay(db.exercises); },
    async save(table, row, key = 'id') {
      needAdmin();
      const list = db[{ units: 'units', lessons: 'lessons', exercises: 'exercises', culture_cards: 'cards', badges: 'badges', characters: 'characters', placement_questions: 'placement' }[table]];
      if (row[key]) {
        const found = list.find((x) => x[key] === row[key]);
        if (found) { Object.assign(found, row); return delay(found); }
      }
      const created = { ...row, [key]: row[key] || uid() };
      list.push(created);
      return delay(created);
    },
    async insert(table, row) { return this.save(table, row, table === 'characters' ? 'key' : 'id'); },
    async remove(table, id, key = 'id') {
      needAdmin();
      const name = { units: 'units', lessons: 'lessons', exercises: 'exercises', culture_cards: 'cards', badges: 'badges', characters: 'characters', placement_questions: 'placement' }[table];
      db[name] = db[name].filter((x) => x[key] !== id);
    },
    async saveSettings(data) { needAdmin(); settings = { ...data }; },
  };
}
