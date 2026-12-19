// Admin: everything about the course, characters, game rules and users is configured here.
import { api } from './api.js';
import { h, clear, put, toast, confirmBox, busy, session as ss, loginName, passwordField } from './ui.js';
import { getLang, tr } from './i18n.js';
import { REGIONS, rtext, spokenLines, voiceFor, clipKey, availableKeys } from './audio.js';

const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const KINDS = {
  learn: 'Câu mới / New phrase', meaning: 'Chọn nghĩa / Meaning', listen: 'Nghe – chọn / Listen',
  dialogue: 'Hội thoại mẫu / Dialogue', comprehension: 'Hiểu bài / Comprehension', speak: 'Nói theo / Speak',
  build: 'Ghép câu / Build', pick_vi: 'Chọn câu Việt / Pick Vietnamese', roleplay: 'Nhập vai / Role-play', culture_quiz: 'Câu hỏi văn hoá / Culture quiz',
};
const PLACEMENT_KINDS = ['meaning', 'pick_vi', 'listen', 'comprehension'];
const PARTS = [[1, 'Phần 1 · Từ & câu mới'], [2, 'Phần 2 · Hội thoại'], [3, 'Phần 3 · Luyện nói'], [4, 'Phần 4 · Luyện tập'], [5, 'Phần 5 · Nhập vai & văn hoá']];
// VieNeu-TTS v3 Turbo preset voices, by region and gender.
const VIENEU = {
  north: { f: ['Trúc Ly', 'Ngọc Huyền', 'Ngọc Linh', 'Mai Anh', 'Đoan Trang', 'Quỳnh Anh'], m: ['Phạm Tuyên', 'Xuân Vĩnh', 'Thanh Bình', 'Minh Đức', 'Thiện Minh', 'Hải Đăng', 'Quốc Tuấn', 'Thiền Tâm Đức'] },
  central: { f: ['Ngọc Trân'], m: ['Quang Sơn'] },
  south: { f: ['Thùy Dung', 'Kim Thanh', 'Mỹ Duyên', 'Thục Đoan'], m: ['Minh Triết', 'Adam', 'Thái Sơn', 'Đức Trí'] },
};
const RNAME = { north: 'Bắc', central: 'Trung', south: 'Nam' };
const vi = () => getLang() === 'vi';
const L = (en, v) => (vi() ? v : en);

let ctx;

export async function adminView(c) {
  ctx = c;
  const tab = c.parts[1] || 'overview';
  const tabs = [['overview', L('Overview', 'Tổng quan')], ['content', L('Lessons', 'Bài học')], ['placement', L('Placement test', 'Kiểm tra đầu vào')], ['characters', L('Characters & voices', 'Nhân vật & giọng')],
    ['voices', L('Voice status', 'Tình trạng giọng')], ['badges', L('Badges', 'Huy hiệu')], ['mailbox', '📮 ' + L('Mailbox', 'Hộp thư')], ['settings', L('Settings', 'Cài đặt')], ['users', L('Users', 'Người dùng')]];
  const nav = h('nav.admin-tabs', tabs.map(([k, label]) => h('a' + (k === tab || (tab === 'lesson' && k === 'content') ? '.active' : ''), { href: `#/admin/${k}` }, label)));
  const body = h('div.admin-body', h('p', '…'));
  c.frame([h('h1', '🛠️ ' + L('Admin', 'Quản trị')), nav, body]);
  try {
    const view = { overview, content, lesson: lessonEditor, placement, characters, voices, badges, mailbox, settings, users }[tab] || overview;
    put(clear(body), ...[].concat(await view(c.parts[2])).filter((x) => x != null && x !== false));
  } catch (e) {
    put(clear(body), h('p.error', e.message));
  }
}

// ---------------------------------------------------------------- shared inputs
function field(label, input, hint) { return h('label.field', h('span.f-label', label), input, hint ? h('small.hint', hint) : null); }
function text(value, attrs = {}) { return h('input', { type: 'text', value: value ?? '', ...attrs }); }
function area(value, rows = 3) { return h('textarea', { rows }, value ?? ''); }
function num(value, attrs = {}) { return h('input', { type: 'number', value: value ?? 0, ...attrs }); }
function check(value) { return h('input', { type: 'checkbox', checked: !!value }); }
function select(options, value) { return h('select', options.map(([v, l]) => h('option', { value: v, selected: String(v) === String(value) }, l))); }

/** A phrase note: the same text for every region, or one per region (an empty region shows no note). */
function noteInput(value) {
  const per = value && typeof value === 'object';
  const ins = REGIONS.map((r) => area(per ? (value[r] || '') : (value || ''), 2));
  const box = h('div.region-input', REGIONS.map((r, i) => h('div.ri', h('span.ri-tag', RNAME[r]), ins[i])));
  box.read = () => {
    const [n, c, s] = ins.map((x) => x.value.trim());
    return n === c && c === s ? n : { north: n, central: c, south: s };
  };
  return box;
}

/** Three inputs (Bắc / Trung / Nam) → string when all the same, else {north, central, south}. */
function regionInput(value) {
  const ins = REGIONS.map((r) => text(rtext(value, r), { placeholder: r === 'north' ? 'Bắc' : `${RNAME[r]} (${L('empty = same as North', 'để trống = như Bắc')})`, lang: 'vi' }));
  if (value && typeof value === 'object') ins.forEach((x, i) => { if (!value[REGIONS[i]]) x.value = ''; });
  const box = h('div.region-input', REGIONS.map((r, i) => h('div.ri', h('span.ri-tag', RNAME[r]), ins[i])));
  box.read = () => {
    const [n, c, s] = ins.map((x) => x.value.trim());
    if (!n) return '';
    const cc = c || n, ss = s || n;
    return cc === n && ss === n ? n : { north: n, central: cc, south: ss };
  };
  return box;
}
function speakerSelect(value) {
  return select(ctx.state.characters.map((c) => [c.key, `${c.emoji} ${c.name} (${c.gender === 'f' ? L('female', 'nữ') : L('male', 'nam')})`]), value || 'lan');
}
/** Option list editor. kind: 'region' (VI options), 'plain' (EN strings), 'pair' ({en, vi}). */
function optionsEditor(options, answer, kind) {
  const rows = h('div.opt-rows');
  const name = 'ans' + Math.random().toString(36).slice(2);
  const addRow = (o, isAnswer) => {
    const radio = h('input', { type: 'radio', name, checked: isAnswer, 'aria-label': L('Correct answer', 'Đáp án đúng') });
    let input;
    if (kind === 'region') input = regionInput(o);
    else if (kind === 'pair') { const en = text(o && o.en, { placeholder: 'English' }), v = text(o && o.vi, { placeholder: 'Tiếng Việt' }); input = h('div.pair', en, v); input.read = () => ({ en: en.value.trim(), vi: v.value.trim() }); }
    else { const x = text(o, { placeholder: 'English' }); input = x; input.read = () => x.value.trim(); }
    const row = h('div.opt-row', h('label.radio', radio, '✓'), input, h('button.icon-btn', { type: 'button', 'aria-label': L('Remove', 'Xoá'), onclick: () => row.remove() }, '🗑'));
    row.radio = radio; row.input = input;
    put(rows, row);
  };
  (options || []).forEach((o, i) => addRow(o, i === answer));
  if (!options || !options.length) { addRow(null, true); addRow(null, false); addRow(null, false); }
  const box = h('div.options-editor', rows, h('button.btn.small.ghost', { type: 'button', onclick: () => addRow(null, false) }, '+ ' + L('Add option', 'Thêm lựa chọn')));
  box.read = () => {
    const list = Array.from(rows.children);
    const opts = list.map((r) => r.input.read());
    const ans = list.findIndex((r) => r.radio.checked);
    return { options: opts, answer: Math.max(0, ans) };
  };
  return box;
}

async function saveRow(table, row, key, msg) {
  try { const r = await api.save(table, row, key); toast(msg || L('Saved.', 'Đã lưu.'), 'ok'); return r; } catch (e) { toast(e.message, 'bad'); throw e; }
}

// ---------------------------------------------------------------- overview
async function overview() {
  const s = await api.adminStats();
  return [s.mail_new ? h('a.notice.mail-alert', { href: '#/admin/mailbox/new' }, '📮 ', L(`${s.mail_new} new note(s) in the mailbox`, `${s.mail_new} thư mới trong hộp thư`)) : null,
    h('div.stat-row', [['learners', L('Accounts', 'Tài khoản')], ['active_7d', L('Active in 7 days', 'Học trong 7 ngày')], ['lessons_done_7d', L('Lessons in 7 days', 'Lượt học 7 ngày')], ['xp_7d', 'XP 7 ' + L('days', 'ngày')], ['supporters', L('Supporters', 'Người ủng hộ')], ['gifts', L('Bánh mì gifted', 'Bánh mì được tặng')], ['mail_new', L('Unread notes', 'Thư chưa đọc')]]
    .map(([k, l]) => h('div.stat', h('span.num', String(s[k] ?? 0)), h('span.lbl', l)))),
  h('p.muted', L('Tip: new admins are made in Users. Content changes are live immediately; new sentences get their voices at the next voice run (see Voice status).',
    'Mẹo: cấp quyền admin ở mục Người dùng. Sửa nội dung có hiệu lực ngay; câu mới sẽ có giọng đọc sau lượt tạo giọng tiếp theo (xem Tình trạng giọng).'))];
}

// ---------------------------------------------------------------- mailbox
const MAIL_LABELS = { idea: '💡 Idea / Ý tưởng', lesson: '📚 Lesson / Bài học', language: '🗣️ Language / Tiếng Việt', bug: '🐞 Bug / Lỗi', hello: '💛 Hello / Lời nhắn', other: '🥖 Other / Khác' };
const mailStatus = () => [['new', L('New', 'Mới')], ['read', L('Read', 'Đã đọc')], ['done', L('Done', 'Đã xử lý')]];
const looksLikeEmail = (x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x || '');
async function mailbox(filter) {
  const status = ['new', 'read', 'done'].includes(filter) ? filter : null;
  const list = await api.adminMailbox(status);
  const filters = h('div.row', [[null, L('All', 'Tất cả')], ...mailStatus()].map(([k, label]) =>
    h('a.chip' + ((k || null) === status ? '.active' : ''), { href: `#/admin/mailbox${k ? '/' + k : ''}` }, label)));
  const card = (m) => {
    const st = select(mailStatus(), m.status);
    const note = area(m.admin_note, 2);
    note.placeholder = L('Private note (only admins see it)', 'Ghi chú riêng (chỉ admin thấy)');
    const reply = m.contact && looksLikeEmail(m.contact) ? m.contact : (m.email && loginName(m.email) === m.email ? m.email : '');
    const el = h('article.card.mail-item' + (m.status === 'new' ? '.unread' : ''),
      h('div.mail-meta',
        h('span.ex-kind', MAIL_LABELS[m.kind] || m.kind),
        h('span.muted', new Date(m.created_at).toLocaleString(vi() ? 'vi-VN' : 'en-GB')),
        h('span', m.display_name ? `${m.display_name}${m.email ? ' · ' + loginName(m.email) : ''}` : L('Visitor (not signed in)', 'Khách (chưa đăng nhập)')),
        m.contact ? h('span', '✉️ ', m.contact) : null,
        m.page ? h('span.muted', '📍 ', m.page) : null),
      h('p.mail-text', { lang: m.ui_lang || null }, m.message),
      h('div.grid2', field(L('Status', 'Trạng thái'), st), field(L('Note', 'Ghi chú'), note)),
      h('div.row',
        h('button.btn.small', { onclick: async () => {
          try { await api.adminMailUpdate(m.id, { status: st.value, admin_note: note.value.trim() || null }); toast(L('Saved.', 'Đã lưu.'), 'ok'); el.classList.toggle('unread', st.value === 'new'); } catch (e) { toast(e.message, 'bad'); }
        } }, L('Save', 'Lưu')),
        reply ? h('a.btn.small.ghost', { href: `mailto:${encodeURIComponent(reply)}?subject=${encodeURIComponent('Bánh Mì Yap — thank you for your note')}` }, '✉️ ', L('Reply by email', 'Trả lời qua email')) : null,
        h('button.btn.small.ghost.danger', { onclick: async () => {
          if (await confirmBox(L('Delete this note?', 'Xoá lá thư này?'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) { await api.adminMailDelete(m.id); el.remove(); }
        } }, L('Delete', 'Xoá'))));
    return el;
  };
  return [h('p.muted', L('Notes from the mailbox page. Visitors and learners can send them; only admins can read them. Notes are deleted when their sender deletes their account.',
    'Thư gửi từ trang Hộp thư. Khách và người học đều gửi được; chỉ admin đọc được. Thư bị xoá khi người gửi xoá tài khoản.')),
  filters,
  list.length ? h('div.mail-list', list.map(card)) : h('p.notice', L('No notes here yet.', 'Chưa có thư nào ở đây.'))];
}

// ---------------------------------------------------------------- course tree
async function content() {
  const course = await ctx.reload();
  const level = ss.get('bmy.adminLevel') || 'A1';
  const tabs = h('div.level-tabs', LEVELS.map((lv) => h('button.level-tab' + (lv === level ? '.active' : ''), { onclick: () => { ss.set('bmy.adminLevel', lv); adminView(ctx); } }, lv)));
  const units = course.filter((u) => u.level === level);
  const unitCard = (u) => {
    const f = { code: text(u.code), emoji: text(u.emoji, { maxLength: 8 }), title_en: text(u.title_en), title_vi: text(u.title_vi), description_en: area(u.description_en, 2), description_vi: area(u.description_vi, 2), position: num(u.position), published: check(u.published), level: select(LEVELS.map((x) => [x, x]), u.level || level) };
    return h('section.card.unit-admin',
      h('div.grid2', field(L('Code', 'Mã'), f.code), field(L('Level', 'Cấp'), f.level), field('Emoji', f.emoji), field(L('Order', 'Thứ tự'), f.position),
        field('Title (EN)', f.title_en), field('Tiêu đề (VI)', f.title_vi), field('Description (EN)', f.description_en), field('Mô tả (VI)', f.description_vi)),
      h('label.check', f.published, L('Published', 'Hiển thị cho người học')),
      h('div.row',
        h('button.btn.small', { onclick: async () => {
          await saveRow('units', { id: u.id, code: f.code.value, level: f.level.value, emoji: f.emoji.value || '🥖', title_en: f.title_en.value, title_vi: f.title_vi.value, description_en: f.description_en.value, description_vi: f.description_vi.value, position: Number(f.position.value), published: f.published.checked });
          adminView(ctx);
        } }, L('Save topic', 'Lưu chủ đề')),
        u.id ? h('button.btn.small.ghost.danger', { onclick: async () => {
          if (await confirmBox(L('Delete this topic and all its lessons?', 'Xoá chủ đề này và mọi bài trong đó?'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) { await api.remove('units', u.id); adminView(ctx); }
        } }, L('Delete', 'Xoá')) : null),
      u.id ? h('div.lesson-admin-list',
        h('h3', L('Lessons', 'Bài học')),
        h('ul', u.lessons.map((l) => h('li', h('a', { href: `#/admin/lesson/${l.id}` }, `${l.code || ''} · ${tr(l, 'title')}`), l.published ? '' : h('span.tag', L('hidden', 'ẩn'))))),
        h('button.btn.small.ghost', { onclick: async () => {
          const l = await saveRow('lessons', { unit_id: u.id, code: `${u.code}.${u.lessons.length + 1}`, position: u.lessons.length, title_en: 'New lesson', title_vi: 'Bài mới', published: false });
          location.hash = `#/admin/lesson/${l.id}`;
        } }, '+ ' + L('Add lesson', 'Thêm bài'))) : null);
  };
  return [tabs, ...units.map(unitCard),
    h('h2', L('New topic in ', 'Chủ đề mới ở cấp ') + level), unitCard({ level, code: `${level}-${units.length + 1}`, emoji: '🥖', position: units.length, published: false, lessons: [] })];
}

// ---------------------------------------------------------------- lesson editor
async function lessonEditor(id) {
  const lesson = await api.lesson(id);
  if (!lesson) return h('p.error', 'Not found');
  const f = { code: text(lesson.code), title_en: text(lesson.title_en), title_vi: text(lesson.title_vi), intro_en: area(lesson.intro_en, 2), intro_vi: area(lesson.intro_vi, 2), xp: num(lesson.xp, { min: 1, max: 100 }), position: num(lesson.position), published: check(lesson.published) };
  const card = lesson.card || {};
  const cf = { emoji: text(card.emoji || '🏮', { maxLength: 8 }), stamp: text(card.stamp), title_en: text(card.title_en), title_vi: text(card.title_vi), body_en: area(card.body_en, 4), body_vi: area(card.body_vi, 4), published: check(card.id ? card.published : true) };
  const exList = h('ol.ex-list');
  const renderList = () => {
    clear(exList);
    lesson.exercises.sort((a, b) => a.position - b.position).forEach((ex, i) => {
      put(exList, h('li.ex-item',
        h('span.ex-kind', KINDS[ex.kind] || ex.kind), h('span.ex-sum', exSummary(ex)),
        h('span.ex-actions',
          h('button.icon-btn', { title: '↑', disabled: i === 0, onclick: () => move(i, -1) }, '↑'),
          h('button.icon-btn', { title: '↓', disabled: i === lesson.exercises.length - 1, onclick: () => move(i, 1) }, '↓'),
          h('button.btn.small.ghost', { onclick: () => openExercise(ex) }, L('Edit', 'Sửa')),
          h('button.icon-btn', { 'aria-label': L('Delete', 'Xoá'), onclick: async () => {
            if (await confirmBox(L('Delete this exercise?', 'Xoá câu này?'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) {
              await api.remove('exercises', ex.id); lesson.exercises = lesson.exercises.filter((x) => x !== ex); renderList();
            }
          } }, '🗑'))));
    });
  };
  const move = async (i, dir) => {
    const a = lesson.exercises[i], b = lesson.exercises[i + dir];
    [a.position, b.position] = [i + dir, i];
    await Promise.all([api.save('exercises', { id: a.id, position: a.position }), api.save('exercises', { id: b.id, position: b.position })]);
    renderList();
  };
  const editorBox = h('div');
  const openExercise = (ex) => { put(clear(editorBox), exerciseEditor(ex, lesson, async (saved) => {
    if (!saved || !saved.id) { clear(editorBox); return; }
    const i = lesson.exercises.findIndex((x) => x.id === saved.id);
    if (i >= 0) lesson.exercises[i] = saved; else lesson.exercises.push(saved);
    clear(editorBox); renderList();
  })); editorBox.scrollIntoView({ behavior: 'smooth' }); };
  renderList();
  const newKind = select(Object.entries(KINDS), 'learn');
  return [
    h('p', h('a', { href: '#/admin/content' }, '← ' + L('All lessons', 'Tất cả bài học')), ' · ', h('a', { href: `#/lesson/${lesson.id}` }, '▶ ' + L('Play this lesson', 'Học thử bài này'))),
    h('section.card',
      h('h2', L('Lesson', 'Bài học')),
      h('div.grid2', field(L('Code', 'Mã'), f.code), field('XP', f.xp), field('Title (EN)', f.title_en), field('Tiêu đề (VI)', f.title_vi),
        field('Intro (EN)', f.intro_en), field('Giới thiệu (VI)', f.intro_vi), field(L('Order in topic', 'Thứ tự trong chủ đề'), f.position)),
      h('label.check', f.published, L('Published', 'Hiển thị cho người học')),
      h('div.row',
        h('button.btn', { onclick: () => saveRow('lessons', { id: lesson.id, code: f.code.value, title_en: f.title_en.value, title_vi: f.title_vi.value, intro_en: f.intro_en.value, intro_vi: f.intro_vi.value, xp: Number(f.xp.value), position: Number(f.position.value), published: f.published.checked }) }, L('Save lesson', 'Lưu bài')),
        h('button.btn.ghost.danger', { onclick: async () => {
          if (await confirmBox(L('Delete this lesson?', 'Xoá bài này?'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) { await api.remove('lessons', lesson.id); location.hash = '#/admin/content'; }
        } }, L('Delete lesson', 'Xoá bài')))),
    h('section.card',
      h('h2', L('Exercises', 'Các câu trong bài')),
      exList,
      h('div.row', newKind, h('button.btn.small', { onclick: () => openExercise({ lesson_id: lesson.id, kind: newKind.value, position: lesson.exercises.length, data: {} }) }, '+ ' + L('Add', 'Thêm'))),
      editorBox),
    h('section.card',
      h('h2', '🏮 ' + L('Culture card', 'Thẻ văn hoá')),
      h('div.grid2', field('Emoji', cf.emoji), field(L('Passport stamp (place)', 'Con dấu hộ chiếu (địa danh)'), cf.stamp),
        field('Title (EN)', cf.title_en), field('Tiêu đề (VI)', cf.title_vi), field('Text (EN)', cf.body_en), field('Nội dung (VI)', cf.body_vi)),
      h('label.check', cf.published, L('Published', 'Hiển thị')),
      h('button.btn', { onclick: async () => {
        const row = { id: card.id, lesson_id: lesson.id, emoji: cf.emoji.value || '🏮', stamp: cf.stamp.value.trim(), title_en: cf.title_en.value, title_vi: cf.title_vi.value, body_en: cf.body_en.value, body_vi: cf.body_vi.value, published: cf.published.checked };
        const saved = await saveRow('culture_cards', row);
        card.id = saved.id;
      } }, L('Save card', 'Lưu thẻ'))),
  ];
}

function exSummary(ex) {
  const d = ex.data || {};
  const pick = (v) => rtext(v, 'north');
  switch (ex.kind) {
    case 'learn': case 'meaning': case 'build': return pick(d.vi) + (d.en ? ' — ' + d.en : '');
    case 'pick_vi': return d.en || '';
    case 'listen': return (d.options || []).map(pick).join(' / ');
    case 'culture_quiz': return d.q_en || d.q_vi || '';
    case 'roleplay': return (d.scenario_vi || d.scenario_en || '') + ` (${(d.turns || []).length})`;
    case 'dialogue': return (d.title_vi || d.title_en || '') + ` (${(d.lines || []).length} ${L('lines', 'câu')})`;
    case 'speak': return pick(d.vi);
    case 'comprehension': return d.q_vi || d.q_en || '';
    default: return '';
  }
}

function exerciseEditor(ex, lesson, onSaved, opts = {}) {
  const d = structuredClone(ex.data || {});
  const k = ex.kind;
  const parts = [];
  const read = {};
  if (!opts.placement) { const pt = select(PARTS, d.part || 1); parts.push(field(L('Part of the lesson', 'Thuộc phần'), pt)); read.part = () => Number(pt.value); }
  if (['learn', 'meaning', 'build', 'speak'].includes(k)) { const r = regionInput(d.vi); parts.push(field(L('Vietnamese (by region)', 'Tiếng Việt (theo miền)'), r)); read.vi = () => r.read(); }
  if (k === 'comprehension') {
    const r = regionInput(d.vi);
    parts.push(field(L('Line to listen to (optional — dialogue questions can leave it empty)', 'Câu để nghe (không bắt buộc — câu hỏi về hội thoại có thể để trống)'), r));
    read.vi = () => r.read() || undefined;
    const qe = text(d.q_en), qv = text(d.q_vi), o = optionsEditor(d.options, d.answer, 'pair');
    parts.push(field('Question (EN)', qe), field('Câu hỏi (VI)', qv), field(L('Options', 'Lựa chọn'), o));
    Object.assign(read, { q_en: () => qe.value.trim(), q_vi: () => qv.value.trim(), _opts: () => o.read() });
  }
  if (k === 'speak') { const e = text(d.en); parts.push(field(L('English meaning', 'Nghĩa tiếng Anh'), e)); read.en = () => e.value.trim(); }
  if (k === 'dialogue') {
    const te = text(d.title_en), tv = text(d.title_vi);
    const json = area(JSON.stringify(d.lines || [{ speaker: 'lan', vi: '', en: '' }, { speaker: 'minh', vi: '', en: '' }], null, 2), 14);
    json.classList.add('mono');
    parts.push(field('Title (EN)', te), field('Tiêu đề (VI)', tv), field(L('Lines (JSON)', 'Các câu thoại (JSON)'), json,
      L('Each line: {"speaker": character key, "vi": text or {"north","central","south"}, "en": translation}.', 'Mỗi câu: {"speaker": mã nhân vật, "vi": câu nói hoặc {"north","central","south"}, "en": bản dịch}.')));
    Object.assign(read, { title_en: () => te.value.trim(), title_vi: () => tv.value.trim(), lines: () => JSON.parse(json.value) });
  }
  if (['learn', 'pick_vi', 'build'].includes(k)) { const e = text(d.en); parts.push(field(k === 'learn' ? L('English meaning', 'Nghĩa tiếng Anh') : L('English prompt', 'Đề bài tiếng Anh'), e)); read.en = () => e.value.trim(); }
  if (['learn', 'build'].includes(k)) {
    const lit = text(d.lit);
    parts.push(field(L('Word for word (idioms only)', 'Nghĩa đen từng chữ (chỉ cho thành ngữ)'), lit,
      L('Fill this in for idioms and sayings: then the English above is what it really means.', 'Chỉ điền cho thành ngữ, tục ngữ: khi đó phần tiếng Anh ở trên là nghĩa thật sự.')));
    read.lit = () => lit.value.trim() || undefined;
  }
  if (k === 'learn') {
    const ne = noteInput(d.note_en), nv = noteInput(d.note_vi);
    parts.push(field('Note (EN)', ne, L('One note for everyone, or a different note per region (leave a region empty for no note there).', 'Một ghi chú chung, hoặc ghi chú riêng cho từng miền (để trống miền nào thì miền đó không có ghi chú).')),
      field('Ghi chú (VI)', nv));
    read.note_en = () => ne.read(); read.note_vi = () => nv.read();
  }
  if (['learn', 'meaning', 'pick_vi', 'listen', 'build', 'speak', 'comprehension'].includes(k)) { const sp = speakerSelect(d.speaker); parts.push(field(L('Speaker (voice)', 'Nhân vật đọc'), sp)); read.speaker = () => sp.value; }
  if (k === 'meaning') { const o = optionsEditor(d.options, d.answer, 'plain'); parts.push(field(L('English options', 'Lựa chọn tiếng Anh'), o)); read._opts = () => o.read(); }
  if (k === 'pick_vi' || k === 'listen') { const o = optionsEditor(d.options, d.answer, 'region'); parts.push(field(L('Vietnamese options', 'Lựa chọn tiếng Việt'), o)); read._opts = () => o.read(); }
  if (k === 'build') {
    const x = text((d.extra || []).join(', '));
    parts.push(field(L('Extra (wrong) words, comma-separated', 'Từ gây nhiễu, cách nhau bởi dấu phẩy'), x));
    read.extra = () => x.value.split(',').map((w) => w.trim()).filter(Boolean);
  }
  if (k === 'culture_quiz') {
    const qe = text(d.q_en), qv = text(d.q_vi), o = optionsEditor(d.options, d.answer, 'pair'), ee = area(d.explain_en, 2), ev = area(d.explain_vi, 2);
    parts.push(field('Question (EN)', qe), field('Câu hỏi (VI)', qv), field(L('Options', 'Lựa chọn'), o), field('Explanation (EN)', ee), field('Giải thích (VI)', ev));
    Object.assign(read, { q_en: () => qe.value.trim(), q_vi: () => qv.value.trim(), explain_en: () => ee.value.trim(), explain_vi: () => ev.value.trim(), _opts: () => o.read() });
  }
  if (k === 'roleplay') {
    const json = area(JSON.stringify({ scenario_en: d.scenario_en || '', scenario_vi: d.scenario_vi || '', me: d.me || 'lan', turns: d.turns || [{ npc: { speaker: 'mai', vi: '' }, options: [{ vi: '', en: '', face: 2, why_en: '', why_vi: '' }, { vi: '', en: '', face: 0, why_en: '', why_vi: '' }, { vi: '', en: '', face: -2, why_en: '', why_vi: '' }] }] }, null, 2), 18);
    json.classList.add('mono');
    parts.push(field(L('Role-play (JSON)', 'Nhập vai (JSON)'), json,
      L('Each turn: what the character says (npc), then reply options. face: 2 = best, 0 = okay, negative = loses face. "vi" can be {"north","central","south"}.',
        'Mỗi lượt: nhân vật nói (npc), rồi các câu đáp. face: 2 = tốt nhất, 0 = tạm được, số âm = mất thể diện. "vi" có thể ghi theo {"north","central","south"}.')));
    read._json = () => JSON.parse(json.value);
  }
  const err = h('p.error');
  return h('div.card.ex-editor',
    h('h3', (ex.id ? L('Edit: ', 'Sửa: ') : L('New: ', 'Thêm: ')) + KINDS[k]),
    ...parts, err,
    h('div.row',
      h('button.btn', { onclick: async () => {
        err.textContent = '';
        let data = {};
        try {
          if (read._json) data = read._json();
          for (const [key, fn] of Object.entries(read)) if (!key.startsWith('_')) data[key] = fn();
          if (read._opts) Object.assign(data, read._opts());
          if (['meaning', 'pick_vi', 'listen', 'comprehension', 'culture_quiz'].includes(k) && (!data.options || data.options.length < 2)) throw new Error(L('Add at least two options.', 'Cần ít nhất hai lựa chọn.'));
          if (k === 'dialogue' && (!Array.isArray(data.lines) || !data.lines.length)) throw new Error(L('Add at least one line.', 'Cần ít nhất một câu thoại.'));
          if (data.vi === undefined) delete data.vi;
          if (k === 'roleplay' && (!Array.isArray(data.turns) || !data.turns.length)) throw new Error(L('Add at least one turn.', 'Cần ít nhất một lượt.'));
          if ('vi' in read && k !== 'comprehension' && !data.vi) throw new Error(L('Vietnamese text is required.', 'Cần nhập câu tiếng Việt.'));
        } catch (e) { err.textContent = e.message; return; }
        const saved = opts.placement
          ? await saveRow('placement_questions', { id: ex.id, level: ex.level, kind: k, position: ex.position ?? 0, data })
          : await saveRow('exercises', { id: ex.id, lesson_id: lesson.id, kind: k, position: ex.position ?? lesson.exercises.length, data });
        onSaved(saved);
      } }, L('Save exercise', 'Lưu câu')),
      h('button.btn.ghost', { onclick: () => onSaved(ex.id ? ex : { id: null }) }, L('Close', 'Đóng'))));
}

// ---------------------------------------------------------------- placement test
async function placement() {
  const all = await api.placement();
  const box = h('div');
  const editorBox = h('div');
  const render = () => {
    clear(box);
    for (const lv of LEVELS.filter((l) => l !== 'A0')) { // Starter has no placement questions
      const qs = all.filter((q) => q.level === lv).sort((a, c) => a.position - c.position);
      const kindSel = select(PLACEMENT_KINDS.map((k) => [k, KINDS[k]]), 'meaning');
      put(box, h('section.card', h('h2', lv, h('small.muted', ` · ${qs.length} ` + L('questions (4 recommended; 3 right = pass)', 'câu (nên có 4; đúng 3 câu là qua cấp)'))),
        h('ol.ex-list', qs.map((q) => h('li.ex-item', h('span.ex-kind', KINDS[q.kind]), h('span.ex-sum', exSummary(q)), h('span.ex-actions',
          h('button.btn.small.ghost', { onclick: () => open(q) }, L('Edit', 'Sửa')),
          h('button.icon-btn', { 'aria-label': L('Delete', 'Xoá'), onclick: async () => {
            if (await confirmBox(L('Delete this question?', 'Xoá câu hỏi này?'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) { await api.remove('placement_questions', q.id); all.splice(all.indexOf(q), 1); render(); }
          } }, '🗑'))))),
        h('div.row', kindSel, h('button.btn.small', { onclick: () => open({ level: lv, kind: kindSel.value, position: qs.length, data: {} }) }, '+ ' + L('Add question', 'Thêm câu hỏi')))));
    }
  };
  const open = (q) => {
    put(clear(editorBox), exerciseEditor(q, { exercises: [] }, (saved) => {
      if (saved && saved.id) { const i = all.findIndex((x) => x.id === saved.id); if (i >= 0) all[i] = saved; else all.push(saved); }
      clear(editorBox); render();
    }, { placement: true }));
    editorBox.scrollIntoView({ behavior: 'smooth' });
  };
  render();
  return [h('p.muted', L('About 10 minutes. The test goes up level by level and stops at the first level with 2 or more mistakes — that is where the learner starts.',
    'Khoảng 10 phút. Bài đi lên từng cấp và dừng ở cấp đầu tiên có từ 2 câu sai — người học bắt đầu ở cấp đó.')), h('p', h('a', { href: '#/placement' }, '▶ ' + L('Try the test', 'Làm thử'))), editorBox, box];
}

// ---------------------------------------------------------------- characters
async function characters() {
  const list = await api.characters();
  const row = (c) => {
    const f = { key: text(c.key, { disabled: !!c._saved, pattern: '[a-z0-9-]+' }), name: text(c.name), emoji: text(c.emoji, { maxLength: 8 }), gender: select([['f', L('Female', 'Nữ')], ['m', L('Male', 'Nam')]], c.gender || 'f'), role_en: text(c.role_en), role_vi: text(c.role_vi) };
    const voiceSel = {};
    const voicesBox = h('div.grid3');
    const fillVoices = () => {
      clear(voicesBox);
      for (const r of REGIONS) {
        const opts = VIENEU[r][f.gender.value];
        const cur = (c.voices || {})[r];
        voiceSel[r] = select(opts.map((v) => [v, v]), opts.includes(cur) ? cur : opts[0]);
        put(voicesBox, field(L('Voice – ', 'Giọng ') + RNAME[r], voiceSel[r]));
      }
    };
    f.gender.addEventListener('change', fillVoices);
    fillVoices();
    return h('section.card',
      h('div.grid3', field(L('Key (no spaces)', 'Mã (không dấu cách)'), f.key), field(L('Name', 'Tên'), f.name), field('Emoji', f.emoji), field(L('Gender', 'Giới tính'), f.gender), field('Role (EN)', f.role_en), field('Vai (VI)', f.role_vi)),
      voicesBox,
      h('div.row',
        h('button.btn.small', { onclick: async () => {
          const data = { key: f.key.value.trim(), name: f.name.value.trim(), emoji: f.emoji.value || '🙂', gender: f.gender.value, role_en: f.role_en.value, role_vi: f.role_vi.value, voices: Object.fromEntries(REGIONS.map((r) => [r, voiceSel[r].value])) };
          if (c._saved) await saveRow('characters', data, 'key'); else await api.insert('characters', { ...data, position: list.length }).then(() => toast(L('Saved.', 'Đã lưu.'), 'ok'), (e) => toast(e.message, 'bad'));
          ctx.state.characters = await api.characters();
          adminView(ctx);
        } }, L('Save', 'Lưu')),
        c._saved ? h('button.btn.small.ghost.danger', { onclick: async () => {
          if (await confirmBox(L('Delete this character? Lines that use it will fall back to the first character.', 'Xoá nhân vật này? Các câu dùng nhân vật này sẽ chuyển sang nhân vật đầu tiên.'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) {
            await api.remove('characters', c.key, 'key'); ctx.state.characters = await api.characters(); adminView(ctx);
          }
        } }, L('Delete', 'Xoá')) : null));
  };
  return [h('p.muted', L('Each character keeps one voice per region. Women use women\'s voices and men use men\'s. Changing a voice means those lines are recorded again at the next voice run. VieNeu-TTS has only one female and one male voice for the Centre.',
    'Mỗi nhân vật giữ một giọng cho mỗi miền; nhân vật nữ dùng giọng nữ, nam dùng giọng nam. Đổi giọng thì các câu của nhân vật đó sẽ được thu lại ở lượt tạo giọng tiếp theo. VieNeu-TTS chỉ có 1 giọng nữ và 1 giọng nam miền Trung.')),
  ...list.map((c) => row({ ...c, _saved: true })), h('h2', L('New character', 'Nhân vật mới')), row({ gender: 'f', voices: {} })];
}

// ---------------------------------------------------------------- voices status
async function voices() {
  const [exercises, have] = await Promise.all([api.allExercises(), availableKeys()]);
  const chars = ctx.state.characters;
  const need = new Map();
  for (const ex of exercises) for (const line of spokenLines(ex)) for (const r of REGIONS) {
    const voice = voiceFor(chars, line.speaker, r), txt = rtext(line.value, r);
    if (!voice || !txt) continue;
    const key = await clipKey(voice, txt);
    if (!need.has(key)) need.set(key, { r, voice, txt });
  }
  const missing = [...need.entries()].filter(([key]) => !have.has(key));
  const per = Object.fromEntries(REGIONS.map((r) => [r, [...need.values()].filter((x) => x.r === r).length]));
  const repo = (window.BMY_CONFIG || {}).repoUrl;
  return [
    h('div.stat-row', h('div.stat', h('span.num', String(need.size)), h('span.lbl', L('Clips needed', 'Số câu cần giọng'))),
      h('div.stat', h('span.num', String(need.size - missing.length)), h('span.lbl', L('Recorded', 'Đã có giọng'))),
      h('div.stat', h('span.num', String(missing.length)), h('span.lbl', L('Waiting', 'Đang chờ')))),
    h('p.muted', REGIONS.map((r) => `${RNAME[r]}: ${per[r]}`).join(' · ')),
    h('p', L('Voices are recorded by the free "Generate voices" job on GitHub. It runs every night and can be started by hand.',
      'Giọng đọc được thu bằng tác vụ miễn phí "Generate voices" trên GitHub. Tác vụ chạy mỗi đêm và có thể bấm chạy ngay.')),
    repo ? h('a.btn', { href: `${repo}/actions/workflows/voices.yml`, target: '_blank', rel: 'noopener' }, L('Open the voice job on GitHub', 'Mở tác vụ tạo giọng trên GitHub')) : null,
    missing.length ? h('details', h('summary', L('Lines waiting for a voice', 'Các câu đang chờ giọng') + ` (${missing.length})`),
      h('ul.mono-list', missing.slice(0, 200).map(([, x]) => h('li', `[${RNAME[x.r]} · ${x.voice}] ${x.txt}`)))) : h('p.notice', '✅ ' + L('Every line has a voice.', 'Tất cả các câu đã có giọng đọc.')),
  ];
}

// ---------------------------------------------------------------- badges
async function badges() {
  const list = await api.badges();
  const RULES = [['lessons', L('Lessons finished ≥', 'Số bài đã học ≥')], ['streak', L('Streak ≥ (days)', 'Chuỗi ngày ≥')], ['xp', L('Total XP ≥', 'Tổng XP ≥')], ['perfect', L('Perfect lessons ≥', 'Số bài không sai ≥')]];
  const row = (b) => {
    const f = { code: text(b.code), emoji: text(b.emoji, { maxLength: 8 }), name_en: text(b.name_en), name_vi: text(b.name_vi), description_en: text(b.description_en), description_vi: text(b.description_vi), rule: select(RULES, b.rule || 'lessons'), threshold: num(b.threshold || 1, { min: 1 }), active: check(b.id ? b.active : true) };
    return h('section.card', h('div.grid3', field(L('Code', 'Mã'), f.code), field('Emoji', f.emoji), field(L('Rule', 'Điều kiện'), f.rule), field(L('Threshold', 'Ngưỡng'), f.threshold),
      field('Name (EN)', f.name_en), field('Tên (VI)', f.name_vi), field('Description (EN)', f.description_en), field('Mô tả (VI)', f.description_vi)),
    h('label.check', f.active, L('Active', 'Đang dùng')),
    h('div.row', h('button.btn.small', { onclick: async () => {
      await saveRow('badges', { id: b.id, code: f.code.value.trim(), emoji: f.emoji.value || '🏅', name_en: f.name_en.value, name_vi: f.name_vi.value, description_en: f.description_en.value, description_vi: f.description_vi.value, rule: f.rule.value, threshold: Number(f.threshold.value), active: f.active.checked });
      adminView(ctx);
    } }, L('Save', 'Lưu')),
    b.id ? h('button.btn.small.ghost.danger', { onclick: async () => { if (await confirmBox(L('Delete this badge?', 'Xoá huy hiệu này?'), L('Delete', 'Xoá'), L('Cancel', 'Huỷ'), true)) { await api.remove('badges', b.id); adminView(ctx); } } }, L('Delete', 'Xoá')) : null));
  };
  return [...list.map(row), h('h2', L('New badge', 'Huy hiệu mới')), row({})];
}

// ---------------------------------------------------------------- settings
async function settings() {
  const [data, course] = await Promise.all([api.settings(), ctx.reload()]);
  const lessons = course.flatMap((u) => u.lessons.map((l) => [l.id, `${l.code} · ${tr(l, 'title')}`]));
  const f = {
    beginner: select(lessons, data.demo_beginner_lesson_id), advanced: select(lessons, data.demo_advanced_lesson_id),
    bonus: num(data.xp_perfect_bonus ?? 5, { min: 0, max: 50 }), repeat: num(data.repeat_xp_percent ?? 50, { min: 0, max: 100 }),
    ann_en: area(data.announcement_en, 2), ann_vi: area(data.announcement_vi, 2),
    paypal: text(data.paypal_url, { placeholder: 'https://paypal.me/your-name' }),
    about_emoji: text(data.about_emoji || '👋', { maxLength: 8 }), about_title_en: text(data.about_title_en || 'About me'), about_title_vi: text(data.about_title_vi || 'Về mình'),
    about_en: area(data.about_en, 16), about_vi: area(data.about_vi, 16),
  };
  return h('section.card',
    field(L('Demo lesson for beginners', 'Bài học thử cho người mới'), f.beginner),
    field(L('Demo lesson for advanced learners', 'Bài học thử cho người đã giỏi'), f.advanced),
    field(L('Bonus XP for a lesson with no mistakes', 'XP thưởng khi không sai câu nào'), f.bonus),
    field(L('XP for repeating a lesson (% of normal)', 'XP khi học lại một bài (% so với lần đầu)'), f.repeat),
    field(L('Announcement (EN) — shown at the top for everyone', 'Thông báo (EN) — hiện ở đầu trang'), f.ann_en),
    field(L('Announcement (VI)', 'Thông báo (VI)'), f.ann_vi),
    h('h2', '💛 ' + L('Support page', 'Trang ủng hộ')),
    field(L('PayPal.me link', 'Link PayPal.me'), f.paypal, L('Must start with https://paypal.me/ or https://www.paypal.com/', 'Phải bắt đầu bằng https://paypal.me/ hoặc https://www.paypal.com/')),
    h('h2', '👋 ' + L('About me page', 'Trang giới thiệu')),
    h('div.grid3', field('Emoji', f.about_emoji), field('Title (EN)', f.about_title_en), field('Tiêu đề (VI)', f.about_title_vi)),
    h('p.hint', L('Blank line = new block. # / ## / ### = headings, **bold**, *italic*, --- = divider. Keep the same blocks in the same order in both languages: the page shows each English block with its Vietnamese one.', 'Dòng trống = khối mới. # / ## / ### = tiêu đề, **đậm**, *nghiêng*, --- = đường kẻ. Giữ cùng số khối, cùng thứ tự ở hai ngôn ngữ: trang ghép từng khối tiếng Anh với khối tiếng Việt tương ứng.')),
    field(L('About me (EN)', 'Giới thiệu (EN)'), f.about_en),
    field(L('About me (VI)', 'Giới thiệu (VI)'), f.about_vi),
    h('button.btn', { onclick: async () => {
      const paypal = f.paypal.value.trim();
      if (paypal && !/^https:\/\/(www\.)?(paypal\.me|paypal\.com)\//i.test(paypal)) { toast(L('The PayPal link must start with https://paypal.me/', 'Link PayPal phải bắt đầu bằng https://paypal.me/'), 'bad'); return; }
      const next = { ...data, demo_beginner_lesson_id: f.beginner.value, demo_advanced_lesson_id: f.advanced.value, xp_perfect_bonus: Number(f.bonus.value), repeat_xp_percent: Number(f.repeat.value), announcement_en: f.ann_en.value.trim(), announcement_vi: f.ann_vi.value.trim(),
        paypal_url: paypal, about_emoji: f.about_emoji.value || '👋', about_title_en: f.about_title_en.value.trim(), about_title_vi: f.about_title_vi.value.trim(), about_en: f.about_en.value.trim(), about_vi: f.about_vi.value.trim() };
      try { await api.saveSettings(next); ctx.state.settings = next; toast(L('Saved.', 'Đã lưu.'), 'ok'); } catch (e) { toast(e.message, 'bad'); }
    } }, L('Save settings', 'Lưu cài đặt')));
}

// ---------------------------------------------------------------- users
async function users() {
  const q = h('input', { type: 'search', placeholder: L('Search name, email or username', 'Tìm tên, email hoặc tên đăng nhập') });
  const table = h('div.table-wrap');
  const resetBox = h('div.reset-box');
  const load = async () => {
    const rows = await api.adminUsers(q.value.trim());
    put(clear(table), h('table.users',
      h('thead', h('tr', [L('Name', 'Tên'), L('Email / username', 'Email / tên đăng nhập'), L('Role', 'Vai trò'), L('Blocked', 'Khoá'), 'XP', L('Lessons', 'Bài'), L('Last active', 'Lần học cuối'), L('Gifts 🥖', 'Bánh mì 🥖'), L('Password', 'Mật khẩu'), '', ''].map((x) => h('th', x)))),
      h('tbody', rows.map((u) => {
        const role = select([['learner', L('Learner', 'Học viên')], ['admin', 'Admin']], u.role);
        const banned = check(u.banned);
        const count = h('span.count', String(u.supporter_count || 0));
        const gift = (delta) => async () => {
          try { count.textContent = String(await api.adminAddSupport(u.id, delta)); toast(L('Saved — rewards updated.', 'Đã lưu — quà đã cập nhật.'), 'ok'); } catch (e) { toast(e.message, 'bad'); }
        };
        return h('tr', h('td', u.display_name), h('td', loginName(u.email)), h('td', role), h('td', banned), h('td', String(u.xp)), h('td', String(u.lessons)), h('td', u.last_active_date || '—'),
          h('td.gifts', h('button.icon-btn', { title: '−1', onclick: gift(-1) }, '−'), count, h('button.btn.small', { title: L('Record a gift', 'Ghi nhận một lần ủng hộ'), onclick: gift(1) }, '+1')),
          h('td.pw', u.password_login
            ? [u.must_change_password ? h('span.tag', { title: L('Has a temporary password', 'Đang dùng mật khẩu tạm') }, L('Temporary', 'Tạm')) : null,
               h('button.btn.small.ghost', { onclick: () => resetForm(u, resetBox, load) }, '🔑 ', L('Reset', 'Đặt lại'))]
            : h('span.muted', { title: L('Signs in with Google', 'Đăng nhập bằng Google') }, 'Google')),
          h('td', h('button.btn.small.ghost', { onclick: () => editForm(u, resetBox, load) }, '✏️ ', L('Edit', 'Sửa'))),
          h('td', h('button.btn.small', { onclick: async () => {
            try { await api.adminSetUser(u.id, role.value, banned.checked); toast(L('Saved.', 'Đã lưu.'), 'ok'); } catch (e) { toast(e.message, 'bad'); }
          } }, L('Save', 'Lưu'))));
      }))));
  };
  q.addEventListener('input', () => { clearTimeout(q._t); q._t = setTimeout(load, 300); });
  await load();
  return [addUserForm(load), q, resetBox, table];
}

// Admins decide everything about a learner: XP up or down, streak, freezes, level, accent, name, gifts.
function editForm(u, box, reload) {
  const xpDelta = num(0, { step: 10 });
  const quick = (d) => h('button.btn.small.ghost', { type: 'button', onclick: () => { xpDelta.value = String(Number(xpDelta.value || 0) + d); } }, (d > 0 ? '+' : '−') + Math.abs(d));
  const streak = num(u.streak ?? 0, { min: 0 });
  const best = num(u.best_streak ?? u.streak ?? 0, { min: 0 });
  const freezes = select([[0, '0'], [1, '1'], [2, '2']], u.streak_freezes ?? 0);
  const level = select(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => [l, l === 'A0' ? 'Starter (A0)' : l]), u.level || 'A0');
  const region = select(REGIONS.map((r) => [r, RNAME[r]]), u.region || 'north');
  const gifts = num(u.supporter_count ?? 0, { min: 0 });
  const name = text(u.display_name, { maxLength: 40 });
  const err = h('p.error', { role: 'alert' });
  put(clear(box), h('section.card.edit-learner',
    h('h3', '✏️ ', L(`Edit ${u.display_name}`, `Sửa thông tin ${u.display_name}`), ' ', h('code', loginName(u.email))),
    h('p.muted', L('You decide: every change is saved as soon as you press Save. Added or removed XP also counts in this week\'s leaderboard, and any badge the new numbers reach is given right away.',
      'Bạn toàn quyền quyết định: bấm Lưu là thay đổi có hiệu lực ngay. XP cộng hoặc trừ cũng tính vào bảng xếp hạng tuần này, và huy hiệu nào đạt mốc mới sẽ được tặng ngay.')),
    h('div.grid3',
      field(L(`XP to add or take away (now ${u.xp})`, `XP cộng thêm hoặc trừ bớt (hiện có ${u.xp})`), h('div', xpDelta, h('div.row', quick(-50), quick(-10), quick(10), quick(50), quick(100)))),
      field(L('Streak (days)', 'Chuỗi ngày'), streak),
      field(L('Best streak', 'Chuỗi dài nhất'), best)),
    h('div.grid3',
      field(L('Streak freezes', 'Vé nghỉ'), freezes),
      field(L('Level', 'Cấp độ'), level),
      field(L('Accent', 'Giọng miền'), region)),
    h('div.grid3', field(L('Display name', 'Tên hiển thị'), name), field(L('Gifts 🥖', 'Bánh mì 🥖'), gifts)),
    err,
    h('div.row',
      h('button.btn', { onclick: async () => {
        clear(err);
        try {
          await api.adminEditLearner(u.id, {
            xp_delta: Number(xpDelta.value || 0), streak: Number(streak.value), best_streak: Number(best.value), freezes: Number(freezes.value),
            level: level.value, region: region.value, supporter_count: Number(gifts.value), display_name: name.value.trim(),
          });
          toast(L('Saved.', 'Đã lưu.'), 'ok');
          clear(box);
          await reload();
        } catch (e) { err.textContent = e.message; }
      } }, L('Save', 'Lưu')),
      h('button.btn.ghost', { onclick: () => clear(box) }, L('Cancel', 'Huỷ')))));
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// A readable temporary password, e.g. "banhmi-k7p2qx".
function tempPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789', n = new Uint32Array(6);
  crypto.getRandomValues(n);
  return 'banhmi-' + [...n].map((x) => abc[x % abc.length]).join('');
}

// Set a temporary password for someone who forgot theirs. Admins can never see a password, only replace it.
function resetForm(u, box, reload) {
  const pw = passwordField({ autocomplete: 'new-password' });
  pw.input.value = tempPassword();
  pw.input.type = 'text';
  const btn = h('button.btn', { type: 'submit' }, '🔑 ', L('Set temporary password', 'Đặt mật khẩu tạm'));
  const form = h('form.card.reset-form', { onsubmit: async (e) => {
    e.preventDefault();
    const value = pw.input.value;
    busy(btn, true);
    try {
      await api.adminResetPassword(u.id, value);
      const copy = h('button.btn.small.ghost', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(value); toast(L('Copied.', 'Đã sao chép.'), 'ok'); } catch { /* not allowed */ } } }, L('Copy', 'Sao chép'));
      put(clear(box), h('div.card.reset-done',
        h('h3', '✅ ', L(`Temporary password set for ${u.display_name}`, `Đã đặt mật khẩu tạm cho ${u.display_name}`)),
        h('p', L('Sign-in name:', 'Tên đăng nhập:'), ' ', h('code', loginName(u.email))),
        h('p', L('Temporary password:', 'Mật khẩu tạm:'), ' ', h('code', value), ' ', copy),
        h('p.muted', L('Send these to them privately. They have been signed out everywhere and will have to choose a new password when they sign in.',
          'Gửi riêng cho họ nhé. Họ đã bị đăng xuất khỏi mọi thiết bị và sẽ phải chọn mật khẩu mới khi đăng nhập.')),
        h('button.btn.small', { type: 'button', onclick: () => clear(box) }, L('Done', 'Xong'))));
      await reload();
    } catch (ex) { toast(ex.message, 'bad'); } finally { busy(btn, false); }
  } },
  h('h3', '🔑 ', L(`Reset the password for ${u.display_name}`, `Đặt lại mật khẩu cho ${u.display_name}`), ' ', h('code', loginName(u.email))),
  h('p.muted', L('Passwords are stored as one-way hashes, so nobody — admins included — can see the old one. Set a temporary password instead; they must change it at their next sign-in. Before you do, make sure the request really comes from them (for example, ask something only they would know about their account).',
    'Mật khẩu được lưu dạng mã hoá một chiều nên không ai — kể cả admin — xem được mật khẩu cũ. Bạn đặt một mật khẩu tạm; họ phải đổi ở lần đăng nhập tới. Trước khi đặt, hãy chắc chắn đúng là chính họ yêu cầu (ví dụ hỏi điều chỉ họ biết về tài khoản của mình).')),
  field(L('Temporary password', 'Mật khẩu tạm'), pw.wrap, L('At least 8 characters.', 'Ít nhất 8 ký tự.')),
  h('div.row', btn, h('button.btn.ghost', { type: 'button', onclick: () => clear(box) }, L('Cancel', 'Huỷ'))));
  put(clear(box), form);
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  pw.input.focus();
}

// Add a learner (or another admin) by hand: name, email or username, a starting password and a role.
function addUserForm(reload) {
  const name = h('input', { type: 'text', maxLength: 40, required: true, autocomplete: 'off' });
  const who = h('input', { type: 'text', maxLength: 120, required: true, autocomplete: 'off', autocapitalize: 'none', spellcheck: false });
  const pw = passwordField({ autocomplete: 'new-password' });
  const role = select([['learner', L('Learner', 'Học viên')], ['admin', 'Admin']], 'learner');
  const btn = h('button.btn', { type: 'submit' }, '➕ ', L('Add user', 'Thêm người dùng'));
  const form = h('form.card.add-user', { onsubmit: async (e) => {
    e.preventDefault();
    pw.hide();
    busy(btn, true);
    const login = who.value.trim();
    try {
      await api.adminCreateUser(login, pw.input.value, name.value.trim(), role.value);
      toast(L(`Added. They sign in with “${login}” and the password you set.`, `Đã thêm. Họ đăng nhập bằng “${login}” và mật khẩu bạn đặt.`), 'ok');
      form.reset();
      await reload();
    } catch (ex) {
      toast(ex.code === '23505' || /already registered/i.test(ex.message || '')
        ? L('An account with this email/username is already registered.', 'Tài khoản với email/tên đăng nhập này đã được đăng ký rồi.')
        : ex.message, 'bad');
    } finally { busy(btn, false); }
  } },
  h('h2', '➕ ', L('Add a user', 'Thêm người dùng')),
  h('div.add-user-grid',
    field(L('Name', 'Tên'), name),
    field(L('Email or username', 'Email hoặc tên đăng nhập'), who, L('A username needs no real email: 3–30 letters or numbers (also . _ -).', 'Tên đăng nhập không cần email thật: 3–30 chữ cái hoặc số (có thể dùng . _ -).')),
    field(L('Password', 'Mật khẩu'), pw.wrap, L('At least 8 characters. Share it with them privately.', 'Ít nhất 8 ký tự. Gửi riêng cho họ nhé.')),
    field(L('Role', 'Vai trò'), role)),
  btn);
  return form;
}
