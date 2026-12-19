// The lesson player (and the placement test, which reuses its question screens).
// Lesson: intro → parts 1–5 → part 6 (retry mistakes) → culture card → results.
import { h, clear, shuffle, confirmBox, ring } from './ui.js';
import { t, b, bie, trb, getLang } from './i18n.js';
import { rtext, voiceFor, clipUrl, play, stop, bestOption } from './audio.js';
import { mascotImg, burst, countUp, stageFor } from './banhmi.js';

// The mascot reacts to every answer: a happy hop when right, a gentle tilt when not.
const encourage = () => { const i = Math.floor(Math.random() * 3); return bie(['Almost — you\'ve got this.', 'Good try! One more look.', 'No worries, this one is tricky.'][i], ['Gần đúng rồi — cố lên nhé.', 'Thử tốt lắm! Xem lại chút nha.', 'Không sao, câu này khó mà.'][i]); };

export const UNGRADED = new Set(['learn', 'dialogue', 'speak']);
const norm = (s) => String(s).normalize('NFC').toLowerCase().replace(/[.,!?…;:"“”'()]/g, ' ').replace(/\s+/g, ' ').trim();
const praise = () => { const i = Math.floor(Math.random() * 4); return bie(['Nice!', 'Spot on!', 'Great job!', 'Exactly!'][i], ['Giỏi quá!', 'Chuẩn rồi!', 'Tuyệt vời!', 'Đúng rồi!'][i]); };
const both = (en, vi) => bie(en || vi || '', vi || en || '');

/** Shared screen machinery: a stage, a footer with one main button (Enter presses it), speaker lines. */
function makeShell(root, onClose) {
  const bar = h('div.progress-fill');
  const top = h('div.player-top',
    h('button.icon-btn', { 'aria-label': t('close'), onclick: onClose }, '✕'),
    h('div.progress', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, bar));
  const stage = h('div.stage');
  const foot = h('div.player-foot');
  clear(root).append(h('div.player', top, stage, foot));
  const ui = { stage, foot, mainAction: null, cleanups: [] };
  ui.progress = (frac) => { bar.style.width = `${Math.round(frac * 100)}%`; top.querySelector('.progress').setAttribute('aria-valuenow', Math.round(frac * 100)); };
  ui.footer = (label, action, { disabled = false, state = '' } = {}, extra = null) => {
    ui.mainAction = disabled ? null : action;
    clear(foot);
    foot.className = 'player-foot ' + state;
    const btn = h('button.btn.big', { disabled, onclick: () => action() }, label);
    const mood = state === 'ok' ? 'happy' : state === 'bad' ? 'support' : null;
    foot.append(mood && extra ? h('div.fb-row', mascotImg(mood, ui.stageN || 1, 66), extra) : (extra || h('div')), btn);
    return btn;
  };
  const onKey = (e) => {
    if (e.key === 'Enter' && ui.mainAction && !e.target.closest('input,textarea,select,button')) { e.preventDefault(); ui.mainAction(); }
  };
  document.addEventListener('keydown', onKey);
  ui.reset = () => { stop(); ui.cleanups.forEach((f) => f()); ui.cleanups = []; clear(stage); stage.className = 'stage'; };
  ui.destroy = () => { ui.reset(); document.removeEventListener('keydown', onKey); };
  return ui;
}

function makeScreens(ui, { characters, region }) {
  const { stage } = ui;
  const vi = () => getLang() === 'vi';

  function speakerLine(value, speakerKey, { big = false, autoplay = true, showText = true, asMe = false, en = null } = {}) {
    const text = rtext(value, region);
    const ch = characters.find((c) => c.key === speakerKey) || characters[0] || { name: '', emoji: '🙂' };
    const voice = voiceFor(characters, ch.key, region);
    const btn = h('button.play-btn' + (big ? '.big' : ''), { 'aria-label': t('play'), disabled: true, title: t('audio_soon') }, big ? '🔊' : '▶');
    const ready = clipUrl(voice, text).then((url) => {
      if (!url) return null;
      btn.disabled = false;
      btn.title = t('listen_again');
      btn.onclick = () => play(url, btn);
      if (autoplay) play(url, btn);
      return url;
    });
    const el = h('div.speaker-line' + (big ? '.big' : ''),
      h('div.speaker', h('span.avatar', asMe ? '🫵' : ch.emoji), h('span.speaker-name', asMe ? (vi() ? 'Bạn' : 'You') : ch.name)),
      h('div.bubble', btn, showText ? h('span.line-text', h('span.vi', { lang: 'vi' }, text), en ? h('span.en', en) : null) : null));
    el.ready = ready;
    el.btn = btn;
    return el;
  }
  async function playLine(value, speakerKey) {
    const url = await clipUrl(voiceFor(characters, speakerKey, region), rtext(value, region));
    if (url) play(url);
  }

  function feedback(ok, answer, explain, next) {
    const msg = ok
      ? h('div.feedback.ok', h('strong', praise()), explain ? h('p', explain) : null)
      : h('div.feedback.bad', h('strong', b('wrong')), answer ? h('div.answer', answer) : null, explain ? h('p', explain) : h('p', encourage()));
    ui.footer(b('continue'), next, { state: ok ? 'ok' : 'bad' }, msg);
    ui.foot.querySelector('.btn').focus();
  }

  /** Multiple choice. render(option) → node. Calls done(ok) after Check. */
  function choices(options, render, answerIndex, done) {
    let chosen = null;
    const order = shuffle(options.map((_o, i) => i));
    const list = h('div.choices', { role: 'radiogroup' });
    const check = () => {
      if (chosen === null) return;
      list.querySelectorAll('.choice').forEach((x, n) => {
        x.disabled = true;
        if (order[n] === answerIndex) x.classList.add('right');
        else if (order[n] === chosen) x.classList.add('wrong');
      });
      done(chosen === answerIndex);
    };
    order.forEach((i, n) => {
      const btn = h('button.choice', { role: 'radio', 'aria-checked': 'false', onclick: () => {
        chosen = i;
        list.querySelectorAll('.choice').forEach((x) => { x.classList.remove('selected'); x.setAttribute('aria-checked', 'false'); });
        btn.classList.add('selected'); btn.setAttribute('aria-checked', 'true');
        ui.footer(b('check'), check);
      } }, h('span.key', String(n + 1)), render(options[i]));
      list.append(btn);
    });
    ui.footer(b('check'), check, { disabled: true });
    const keyPick = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= order.length && !list.querySelector('.choice:disabled') && !e.target.closest('input,textarea')) list.children[n - 1].click();
    };
    document.addEventListener('keydown', keyPick);
    ui.cleanups.push(() => document.removeEventListener('keydown', keyPick));
    return list;
  }
  const kicker = (key, icon = '') => h('p.kicker', icon ? icon + ' ' : '', b(key));
  const viText = (v) => h('span.vi', { lang: 'vi' }, rtext(v, region));
  const pairText = (o) => both(o.en, o.vi);

  // Each screen calls result(ok) when done: ok is true/false for graded screens, null otherwise.
  return {
    learn(d, result) {
      stage.append(kicker('new_phrase'), speakerLine(d.vi, d.speaker, { big: true }), h('p.meaning', d.en),
        (d.note_en || d.note_vi) ? h('div.note', '💡 ', both(d.note_en, d.note_vi)) : null);
      ui.footer(b('continue'), () => result(null));
    },
    meaning(d, result) {
      stage.append(kicker('choose_meaning'), speakerLine(d.vi, d.speaker),
        choices(d.options, (o) => h('span', o), d.answer, (ok) => feedback(ok, h('span', d.options[d.answer]), null, () => result(ok))));
    },
    pick_vi(d, result) {
      stage.append(kicker('choose_vi'), h('h2.prompt', d.en),
        choices(d.options, viText, d.answer, (ok) => { playLine(d.options[d.answer], d.speaker); feedback(ok, viText(d.options[d.answer]), null, () => result(ok)); }));
    },
    listen(d, result) {
      stage.append(kicker('what_heard'), h('div.listen-box', speakerLine(d.options[d.answer], d.speaker, { big: true, showText: false })),
        choices(d.options, viText, d.answer, (ok) => feedback(ok, viText(d.options[d.answer]), null, () => result(ok))));
    },
    build(d, result) {
      const target = rtext(d.vi, region);
      const words = target.split(/\s+/).map((w) => w.replace(/[.,!?…;:"“”]/g, '')).filter(Boolean);
      const extra = (d.extra || []).map((w) => rtext(w, region));
      const bank = h('div.tiles.bank');
      const line = h('div.tiles.answer', { 'aria-label': t('tap_words') });
      const check = () => {
        const ok = norm(Array.from(line.children).map((x) => x.textContent).join(' ')) === norm(target);
        tiles.forEach((x) => { x.disabled = true; });
        line.classList.add(ok ? 'right' : 'wrong');
        playLine(d.vi, d.speaker);
        feedback(ok, h('span.vi', { lang: 'vi' }, target), null, () => result(ok));
      };
      const tiles = shuffle([...words, ...extra]).map((w) => {
        const tile = h('button.tile', { lang: 'vi', onclick: () => {
          if (tile.disabled) return;
          (tile.parentElement === bank ? line : bank).append(tile);
          ui.footer(b('check'), check, { disabled: line.children.length === 0 });
        } }, w);
        bank.append(tile);
        return tile;
      });
      stage.append(kicker('build_sentence'), h('h2.prompt', d.en), line, bank, h('p.hint', b('tap_words')));
      ui.footer(b('check'), check, { disabled: true });
    },
    dialogue(d, result) {
      let showEn = true;
      const lines = (d.lines || []).map((l) => speakerLine(l.vi, l.speaker, { autoplay: false, en: l.en }));
      const box = h('div.dialogue', lines);
      const toggle = h('button.chip', { onclick: () => {
        showEn = !showEn;
        box.classList.toggle('hide-en', !showEn);
        clear(toggle).append(b(showEn ? 'hide_en' : 'show_en'));
      } }, b('hide_en'));
      let playing = false;
      const playAll = h('button.btn.small', { onclick: async () => {
        if (playing) return;
        playing = true;
        for (const el of lines) {
          const url = await el.ready;
          if (!url || !document.body.contains(el)) continue;
          el.classList.add('speaking');
          el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          await new Promise((res) => {
            const a = play(url, el.btn);
            if (!a) { res(); return; }
            a.addEventListener('ended', res); a.addEventListener('error', res); a.addEventListener('pause', res);
          });
          el.classList.remove('speaking');
        }
        playing = false;
      } }, '▶ ', b('play_all'));
      stage.append(kicker('dialogue', '💬'), h('h2.prompt', both(d.title_en, d.title_vi)), h('div.row', playAll, toggle), box);
      ui.footer(b('continue'), () => result(null));
      const timer = setTimeout(() => playAll.click(), 400);
      ui.cleanups.push(() => clearTimeout(timer));
    },
    comprehension(d, result) {
      stage.append(kicker('comprehension', '🧠'),
        d.vi ? speakerLine(d.vi, d.speaker) : null,
        h('h2.prompt', both(d.q_en, d.q_vi)),
        choices(d.options, pairText, d.answer, (ok) => feedback(ok, pairText(d.options[d.answer]), null, () => result(ok))));
    },
    speak(d, result) {
      const model = speakerLine(d.vi, d.speaker, { big: true, en: d.en });
      const mine = h('div.my-voice');
      const recBtn = h('button.btn.ghost.rec', {}, '🎙️ ', b('record'));
      let rec = null, chunks = [], url = null;
      recBtn.onclick = async () => {
        if (rec && rec.state === 'recording') { rec.stop(); return; }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          rec = new MediaRecorder(stream);
          chunks = [];
          rec.ondataavailable = (e) => chunks.push(e.data);
          rec.onstop = () => {
            stream.getTracks().forEach((track) => track.stop());
            if (url) URL.revokeObjectURL(url);
            url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
            const mineBtn = h('button.play-btn', { 'aria-label': t('my_voice'), onclick: () => play(url, mineBtn) }, '▶');
            clear(mine).append(h('div.bubble.mine', mineBtn, b('my_voice')),
              h('button.chip', { onclick: () => model.btn.click() }, '▶ ', both('Model', 'Câu mẫu')));
            clear(recBtn).append('🎙️ ', b('try_again'));
            recBtn.classList.remove('recording');
            play(url, mineBtn);
          };
          rec.start();
          recBtn.classList.add('recording');
          clear(recBtn).append('⏹ ', b('stop_rec'));
          setTimeout(() => { if (rec && rec.state === 'recording') rec.stop(); }, 8000);
        } catch {
          clear(mine).append(h('p.hint', b('mic_blocked')));
        }
      };
      ui.cleanups.push(() => { if (rec && rec.state === 'recording') rec.stop(); if (url) URL.revokeObjectURL(url); });
      stage.append(kicker('speak', '🗣️'), h('p.muted', b('speak_sub')), model, window.MediaRecorder ? recBtn : null, mine);
      ui.footer(b('continue'), () => result(null));
    },
    culture_quiz(d, result) {
      stage.append(kicker('culture_q', '🏮'), h('h2.prompt', both(d.q_en, d.q_vi)),
        choices(d.options, pairText, d.answer, (ok) => feedback(ok, pairText(d.options[d.answer]), both(d.explain_en, d.explain_vi), () => result(ok))));
    },
    roleplay(d, result) {
      const turns = d.turns || [];
      let face = 0, allBest = true, turnIndex = 0;
      const maxFace = turns.reduce((s, tn) => s + Math.max(...tn.options.map((o) => o.face ?? 0)), 0) || 1;
      const meterFill = h('div.meter-fill');
      const meterFace = h('span.meter-face', '🙂');
      const meter = h('div.face-meter', h('span.meter-label', b('face_meter')), h('div.meter', meterFill), meterFace);
      const updateMeter = () => {
        const pct = Math.max(0, Math.min(1, 0.5 + face / (2 * maxFace)));
        meterFill.style.width = `${pct * 100}%`;
        meterFill.className = 'meter-fill ' + (pct >= 0.75 ? 'good' : pct >= 0.45 ? 'mid' : 'low');
        meterFace.textContent = pct >= 0.75 ? '😊' : pct >= 0.45 ? '🙂' : '😬';
      };
      updateMeter();
      const chat = h('div.chat');
      stage.append(kicker('roleplay', '🎭'), h('p.scenario', both(d.scenario_en, d.scenario_vi)), meter, chat);
      const showTurn = () => {
        const turn = turns[turnIndex];
        const best = bestOption(turn.options);
        chat.append(h('div.chat-npc', speakerLine(turn.npc.vi, turn.npc.speaker)));
        let chosen = null;
        const order = shuffle(turn.options.map((_o, i) => i));
        let list;
        const check = () => {
          if (chosen === null) return;
          const o = turn.options[chosen];
          face += o.face ?? 0;
          if (chosen !== best) allBest = false;
          updateMeter();
          list.querySelectorAll('.choice').forEach((x, n) => {
            x.disabled = true;
            if (order[n] === best) x.classList.add('right');
            else if (order[n] === chosen) x.classList.add('wrong');
          });
          const mine = h('div.chat-me', speakerLine(turn.options[best].vi, d.me, { asMe: true, en: turn.options[best].en }));
          list.after(mine);
          setTimeout(() => mine.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
          const last = turnIndex >= turns.length - 1;
          const go = () => { if (last) result(allBest); else { turnIndex++; showTurn(); } };
          const msg = h('div.feedback.' + (chosen === best ? 'ok' : 'bad'),
            h('strong', chosen === best ? praise() : b('better_reply')),
            chosen === best ? null : h('div.answer', viText(turn.options[best].vi)), h('p', both(o.why_en, o.why_vi)));
          ui.mainAction = go;
          clear(ui.foot);
          ui.foot.className = 'player-foot ' + (chosen === best ? 'ok' : 'bad');
          ui.foot.append(h('div.fb-row', mascotImg(chosen === best ? 'happy' : 'support', ui.stageN || 1, 66), msg), h('button.btn.big', { onclick: go }, b('continue')));
          ui.foot.querySelector('.btn').focus();
        };
        list = h('div.choices.replies', order.map((i, n) => {
          const o = turn.options[i];
          const btn = h('button.choice', { onclick: () => {
            chosen = i;
            list.querySelectorAll('.choice').forEach((x) => x.classList.remove('selected'));
            btn.classList.add('selected');
            ui.footer(b('check'), check);
          } }, h('span.key', String(n + 1)), h('span', viText(o.vi), h('small.en', o.en)));
          return btn;
        }));
        chat.append(list);
        ui.footer(b('check'), check, { disabled: true });
      };
      showTurn();
    },
  };
}

/**
 * opts: { lesson, characters, region, demo, onExit(to?), onFinish(correct, total) → Promise<result|null>, onNext? }
 */
export function runLesson(root, opts) {
  const { lesson } = opts;
  const exercises = lesson.exercises || [];
  const graded = exercises.filter((e) => !UNGRADED.has(e.kind)).length;
  const queue = exercises.map((ex) => ({ ex, retry: false }));
  let pos = -1, correct = 0, part = 0, finished = false;

  const ui = makeShell(root, async () => {
    if (pos < 0 || finished || await confirmBox(b('quit_lesson'), b('leave'), b('stay'))) { ui.destroy(); opts.onExit(); }
  });
  ui.stageN = opts.stage || 1;
  const screens = makeScreens(ui, opts);

  function partIntro(n, then) {
    ui.reset();
    ui.stage.append(h('div.part-intro', h('p.part-num', String(n)), h('h2', b('part' + n)), n === 6 ? h('p.muted', b('part6_sub')) : null));
    ui.footer(b('continue'), then);
  }

  function next() {
    pos++;
    ui.progress(Math.min(1, pos / queue.length));
    if (pos >= queue.length) return lesson.card ? cultureCard() : finish();
    const item = queue[pos];
    const p = item.retry ? 6 : ((item.ex.data || {}).part || part || 1);
    if (p !== part) { part = p; return partIntro(p, show); }
    show();
  }
  function show() {
    ui.reset();
    const item = queue[pos];
    ui.stage.className = 'stage kind-' + item.ex.kind;
    const render = screens[item.ex.kind];
    if (!render) { next(); return; }
    render(item.ex.data || {}, (ok) => {
      if (ok !== null && !item.retry) {
        if (ok) correct++;
        else queue.push({ ex: item.ex, retry: true });
      }
      next();
    });
  }

  function intro() {
    ui.reset();
    const minutes = Math.max(15, Math.round(exercises.length * 0.6));
    ui.stage.append(h('div.intro',
      h('div.mascot-say', mascotImg('greet', ui.stageN || 1, 92), h('span.say-bubble', bie('Chào bạn! Ready for today\'s bánh mì?', 'Chào bạn! Sẵn sàng cho ổ bánh mì hôm nay chưa?'))),
      h('p.kicker', { style: { justifyContent: 'center' } }, lesson.code || ''),
      h('h1', trb(lesson, 'title')),
      h('p.lead', trb(lesson, 'intro')),
      h('div.intro-ticket',
        h('p.meta', `⏱ ~${minutes}–${minutes + 8} ${t('lesson_minutes')} · ⭐ ${lesson.xp} XP`),
        h('ol.parts-list', [1, 2, 3, 4, 5].map((n) => h('li', b('part' + n)))))));
    ui.footer(b('start'), next);
  }

  function cultureCard() {
    const c = lesson.card;
    ui.reset();
    ui.progress(1);
    ui.stage.append(h('div.culture-reveal',
      h('p.kicker', '🏮 ', b('culture_card')),
      h('div.culture-card.big', h('div.emoji', c.emoji), c.stamp ? h('p.stamp-line', '🛂 ' + c.stamp) : null, h('h2', trb(c, 'title')), h('p', trb(c, 'body')))));
    ui.footer(b('continue'), finish);
  }

  async function finish() {
    finished = true;
    ui.reset();
    ui.footer(b('loading'), () => {}, { disabled: true });
    let res = null;
    try { res = await opts.onFinish(correct, graded); } catch (e) {
      ui.stage.append(h('p.error', e.message || t('error')));
      ui.footer(b('back_to_path'), () => { ui.destroy(); opts.onExit(); });
      return;
    }
    const xp = res ? res.xp_gained : lesson.xp + (correct === graded ? 5 : 0);
    const xpNum = h('span.num', `+${xp}`);
    const st = res ? stageFor(res.streak) : null;
    const milestone = st && res.streak === st.day && st.day > 1;
    const hero = mascotImg('celebrate', st ? st.n : (ui.stageN || 1), 210);
    hero.classList.add('mascot');
    ui.stage.append(h('div.results',
      burst(hero, milestone ? 22 : 14),
      h('h1', b('lesson_done')),
      milestone ? h('p.notice.good', '🎉 ', bie(`${res.streak}-day streak! Your bánh mì is now: ${st.en}.`, `Chuỗi ${res.streak} ngày! Ổ bánh mì của bạn giờ là: ${st.vi}.`)) : null,
      h('div.stat-row',
        h('div.stat', h('span.num', `${correct}/${graded}`), h('span.lbl', b('you_got'))),
        h('div.stat.xp', xpNum, h('span.lbl', b('xp_gained'))),
        res ? h('div.stat', h('span.num', `🔥 ${res.streak}`), h('span.lbl', b('streak'))) : null),
      res ? h('div.goal-line', ring(res.today_xp, res.daily_goal, 56), h('span', b('daily_goal'), h('span.num-inline', ` ${Math.min(res.today_xp, res.daily_goal)}/${res.daily_goal} XP`))) : null,
      res && res.new_badges && res.new_badges.length ? h('div.new-badges', h('h3', b('new_badge')),
        res.new_badges.map((bd) => h('div.badge.earned.pop', h('span.emoji', bd.emoji), trb(bd, 'name')))) : null,
      opts.demo ? h('p.cta-note', b('demo_done_cta')) : (opts.supportNudge || null),
      h('p', h('a.small-link', { href: `#/mailbox/lesson/${encodeURIComponent('Lesson ' + (lesson.code || ''))}` }, '📮 ', bie('Something to improve in this lesson? Tell me', 'Bài này cần sửa gì? Nhắn mình nhé')))));
    countUp(xpNum, xp, { prefix: '+' });
    if (opts.demo) ui.footer(b('sign_up'), () => { ui.destroy(); opts.onExit('signup'); }, {}, h('button.btn.ghost', { onclick: () => { ui.destroy(); opts.onExit(); } }, b('close')));
    else ui.footer(opts.onNext ? b('next_lesson') : b('back_to_path'), () => { ui.destroy(); if (opts.onNext) opts.onNext(); else opts.onExit(); }, {},
      opts.onNext ? h('button.btn.ghost', { onclick: () => { ui.destroy(); opts.onExit(); } }, b('back_to_path')) : null);
  }

  intro();
  return { destroy: () => ui.destroy() };
}

/**
 * Placement test: 4 questions per level, A1 → C2. A level is passed with 3 of 4 right;
 * the first level not passed is where the learner should start.
 * opts: { byLevel: {A1: [q...], ...}, characters, region, onExit(), onDone(level) }
 */
export function runPlacement(root, opts) {
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const levels = LEVELS.filter((l) => (opts.byLevel[l] || []).length);
  const total = levels.reduce((s, l) => s + opts.byLevel[l].length, 0);
  let li = 0, qi = 0, right = 0, done = 0, placed = null;
  const ui = makeShell(root, async () => {
    if (placed || done === 0 || await confirmBox(b('quit_lesson'), b('leave'), b('stay'))) { ui.destroy(); opts.onExit(); }
  });
  const screens = makeScreens(ui, opts);

  function intro() {
    ui.reset();
    ui.stage.append(h('div.intro', h('p.kicker', '🧭'), h('h1', b('placement')), h('p.lead', b('placement_intro')),
      h('p.meta', t('level_names'))));
    ui.footer(b('start'), ask);
  }
  function ask() {
    ui.reset();
    const level = levels[li];
    const qs = opts.byLevel[level];
    ui.progress(done / total);
    const q = qs[qi];
    ui.stage.append(h('p.level-badge', level));
    screens[q.kind](q.data || {}, (ok) => {
      done++;
      if (ok) right++;
      qi++;
      const wrong = qi - right;
      const need = Math.ceil(qs.length * 0.75);
      if (wrong > qs.length - need) { result(level); return; }   // too many mistakes: start here
      if (qi >= qs.length) {                                         // level passed
        li++; qi = 0; right = 0;
        if (li >= levels.length) { result(levels[levels.length - 1]); return; }
      }
      ask();
    });
  }
  function result(level) {
    placed = level;
    ui.reset();
    ui.progress(1);
    ui.stage.append(h('div.results', h('p.kicker', '🧭 ', b('placement')), h('h2', b('placement_result')), h('div.level-big', level),
      h('p.muted', bie(...({ A1: ['Beginner', 'Mới bắt đầu'], A2: ['Elementary', 'Sơ cấp'], B1: ['Intermediate', 'Trung cấp'], B2: ['Upper-intermediate', 'Trung cao cấp'], C1: ['Advanced', 'Nâng cao'], C2: ['Mastery', 'Thành thạo'] }[level] || ['', ''])))));
    ui.footer(b('placement_start_here'), () => { ui.destroy(); opts.onDone(level); }, {},
      h('button.btn.ghost', { onclick: () => { li = 0; qi = 0; right = 0; done = 0; placed = null; ask(); } }, b('placement_retake')));
  }
  intro();
  return { destroy: () => ui.destroy() };
}
