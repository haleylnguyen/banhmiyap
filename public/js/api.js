// Data layer. The browser talks straight to Supabase; the database rules (supabase/migrations)
// decide what each person may read or change, and the XP maths runs in the database.
import { todayLocal } from './ui.js';

let sb = null;
let impl = null;

const cfg = window.BMY_CONFIG || {};

export function isConfigured() { return !!impl; }

export async function init() {
  let mock = cfg.mock === true || new URLSearchParams(location.search).has('mock');
  try { mock = mock || sessionStorage.getItem('bmy.mock') === '1'; } catch { /* storage may be blocked */ }
  if (mock && cfg.allowMock !== false) {
    try { sessionStorage.setItem('bmy.mock', '1'); } catch { /* ignore */ }
    document.documentElement.dataset.mock = '1';
    impl = await import('./mock.js').then((m) => m.createMock());
    return;
  }
  if (!cfg.supabaseUrl || !cfg.supabaseKey || cfg.supabaseUrl.includes('YOUR-PROJECT')) return;
  sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  impl = real;
}

function unwrap({ data, error }) {
  if (error) {
    const e = new Error(error.message || 'Request failed');
    e.code = error.code;
    throw e;
  }
  return data;
}

const real = {
  // ---- auth
  async session() { return unwrap(await sb.auth.getSession()).session; },
  onAuth(cb) { sb.auth.onAuthStateChange((_ev, session) => cb(session)); },
  async signInGoogle() {
    unwrap(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } }));
  },
  async signIn(email, password) { return unwrap(await sb.auth.signInWithPassword({ email, password })); },
  async signUp(email, password, meta) {
    return unwrap(await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: location.origin + '/' } }));
  },
  async signOut() { await sb.auth.signOut(); },

  // ---- content
  async settings() { return unwrap(await sb.from('settings').select('data').eq('id', 1).single()).data; },
  async characters() { return unwrap(await sb.from('characters').select('*').order('position')); },
  async course() {
    const [units, lessons] = await Promise.all([
      sb.from('units').select('*').order('position').then(unwrap),
      sb.from('lessons').select('id, unit_id, code, position, title_en, title_vi, intro_en, intro_vi, xp, published').order('position').then(unwrap),
    ]);
    return units.map((u) => ({ ...u, lessons: lessons.filter((l) => l.unit_id === u.id) }));
  },
  async lesson(id) {
    const [lesson, exercises, cards] = await Promise.all([
      sb.from('lessons').select('*').eq('id', id).maybeSingle().then(unwrap),
      sb.from('exercises').select('*').eq('lesson_id', id).order('position').then(unwrap),
      sb.from('culture_cards').select('*').eq('lesson_id', id).order('position').then(unwrap),
    ]);
    if (!lesson) return null;
    return { ...lesson, exercises, card: cards[0] || null };
  },
  async cultureCards() { return unwrap(await sb.from('culture_cards').select('*').order('position')); },
  async badges() { return unwrap(await sb.from('badges').select('*').order('threshold')); },
  async placement() { return unwrap(await sb.from('placement_questions').select('*').order('level').order('position')); },
  async supportersWall() { return unwrap(await sb.rpc('supporters_wall')); },
  async sendMail(kind, message, contact, page, lang) {
    return unwrap(await sb.rpc('send_mail', { p_kind: kind, p_message: message, p_contact: contact || null, p_page: page || null, p_lang: lang || null }));
  },

  // ---- learner
  async profile() {
    const s = await real.session();
    if (!s) return null;
    return unwrap(await sb.from('profiles').select('*').eq('id', s.user.id).maybeSingle());
  },
  async updateProfile(patch) {
    const s = await real.session();
    return unwrap(await sb.from('profiles').update(patch).eq('id', s.user.id).select().single());
  },
  async progress() { return unwrap(await sb.from('lesson_progress').select('*')); },
  async myBadges() { return unwrap(await sb.from('user_badges').select('badge_id, earned_at')); },
  async myWeek() { return unwrap(await sb.rpc('my_week', { p_today: todayLocal() })); },
  async leaderboard() { return unwrap(await sb.rpc('leaderboard')); },
  async completeLesson(id, correct, total, day) {
    return unwrap(await sb.rpc('complete_lesson', { p_lesson: id, p_correct: correct, p_total: total, p_today: day || todayLocal() }));
  },
  async deleteAccount() { unwrap(await sb.rpc('delete_my_account')); await sb.auth.signOut(); },

  // ---- admin
  async adminStats() { return unwrap(await sb.rpc('admin_stats')); },
  async adminMailbox(status) { return unwrap(await sb.rpc('admin_mailbox', { p_status: status || null })); },
  async adminMailUpdate(id, patch) { unwrap(await sb.from('mailbox').update(patch).eq('id', id)); },
  async adminMailDelete(id) { unwrap(await sb.from('mailbox').delete().eq('id', id)); },
  async adminUsers(q) { return unwrap(await sb.rpc('admin_list_users', { p_search: q || '' })); },
  async adminCreateUser(login, password, name, role) { return unwrap(await sb.rpc('admin_create_user', { p_login: login, p_password: password, p_name: name, p_role: role })); },
  async adminAddSupport(id, delta) { return unwrap(await sb.rpc('admin_add_support', { p_user: id, p_delta: delta })); },
  async adminSetUser(id, role, banned) { unwrap(await sb.rpc('admin_set_user', { p_user: id, p_role: role, p_banned: banned })); },
  async allExercises() { return unwrap(await sb.from('exercises').select('id, lesson_id, kind, data')); },
  async save(table, row, key = 'id') {
    if (row[key]) {
      const { [key]: id, ...rest } = row;
      return unwrap(await sb.from(table).update(rest).eq(key, id).select().single());
    }
    const { [key]: _drop, ...rest } = row;
    return unwrap(await sb.from(table).insert(rest).select().single());
  },
  async insert(table, row) { return unwrap(await sb.from(table).insert(row).select().single()); },
  async remove(table, id, key = 'id') { unwrap(await sb.from(table).delete().eq(key, id)); },
  async saveSettings(data) { unwrap(await sb.from('settings').update({ data }).eq('id', 1)); },
};

// Everything the screens use goes through these wrappers.
export const api = new Proxy({}, {
  get(_t, name) {
    return (...args) => {
      if (!impl) throw new Error('not_configured');
      return impl[name](...args);
    };
  },
});
