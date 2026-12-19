// Small DOM helpers shared by every screen.

/** h('div.card#id', {onclick, class, ...attrs}, ...children) — children may be strings, nodes, arrays, null. */
export function h(tag, attrs, ...children) {
  const m = /^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i.exec(tag) || [];
  const el = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) {
    if (part[0] === '.') el.classList.add(part.slice(1)); else el.id = part.slice(1);
  }
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    children.unshift(attrs);
    attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk.startsWith('--') ? sk : sk.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), sv);
    else if (k === 'html') el.innerHTML = v; // only ever used with trusted, static markup
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

// Supabase needs an email, so a username account is stored as <username>@banhmiyap.pages.dev (never mailed).
export const USER_DOMAIN = 'banhmiyap.pages.dev';
/** What to show for an account: the username for username accounts, otherwise the email. */
export function loginName(email) {
  const e = String(email || '');
  return e.endsWith('@' + USER_DOMAIN) ? e.slice(0, -(USER_DOMAIN.length + 1)) : e;
}

const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a10.8 10.8 0 0 0 5.4-1.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
/** A password input with an eye button that shows / hides what was typed. Returns { input, wrap, hide }. */
export function passwordField(attrs) {
  const input = h('input', { type: 'password', minLength: 8, required: true, ...attrs });
  const SHOW = 'Show password · Hiện mật khẩu', HIDE = 'Hide password · Ẩn mật khẩu';
  const btn = h('button.pw-toggle', { type: 'button', html: EYE, 'aria-pressed': 'false', 'aria-label': SHOW, title: SHOW });
  const set = (on) => {
    input.type = on ? 'text' : 'password';
    btn.innerHTML = on ? EYE_OFF : EYE; // static, trusted SVG markup
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? HIDE : SHOW);
    btn.title = on ? HIDE : SHOW;
  };
  btn.addEventListener('click', (e) => { e.preventDefault(); set(input.type === 'password'); input.focus(); });
  return { input, wrap: h('div.pw-wrap', input, btn), hide: () => set(false) };
}

/** Like el.append(...), but skips null / undefined / false (native append would print the word "null"). */
export function put(el, ...kids) { append(el, kids); return el; }

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let toastTimer;
export function toast(msg, kind = 'info', ms = 3200) {
  let box = document.getElementById('toast');
  if (!box) { box = h('div#toast', { role: 'status', 'aria-live': 'polite' }); document.body.appendChild(box); }
  box.className = 'toast show ' + kind;
  box.textContent = '';
  box.append(msg instanceof Node ? msg : document.createTextNode(String(msg)));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = 'toast'; }, ms);
}

export function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Modal dialog that resolves to true/false. */
export function confirmBox(message, okLabel, cancelLabel, danger = false) {
  return new Promise((resolve) => {
    const close = (v) => { overlay.remove(); resolve(v); };
    const overlay = h('div.modal-overlay', { onclick: (e) => { if (e.target === overlay) close(false); } },
      h('div.modal', { role: 'dialog', 'aria-modal': 'true' },
        h('p', message),
        h('div.row.end',
          h('button.btn.ghost', { onclick: () => close(false) }, cancelLabel),
          h('button.btn' + (danger ? '.danger' : ''), { onclick: () => close(true) }, okLabel))));
    document.body.appendChild(overlay);
    overlay.querySelector('.btn:last-child').focus();
  });
}

/** Simple progress ring (SVG) for the daily goal. */
export function ring(value, max, size = 44) {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('class', 'ring');
  svg.setAttribute('aria-hidden', 'true');
  const bg = document.createElementNS(ns, 'circle');
  const fg = document.createElementNS(ns, 'circle');
  for (const el of [bg, fg]) {
    el.setAttribute('cx', size / 2); el.setAttribute('cy', size / 2); el.setAttribute('r', r);
    el.setAttribute('fill', 'none'); el.setAttribute('stroke-width', 5);
  }
  bg.setAttribute('class', 'ring-bg');
  fg.setAttribute('class', 'ring-fg');
  fg.setAttribute('stroke-dasharray', `${c * pct} ${c}`);
  fg.setAttribute('stroke-linecap', 'round');
  fg.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
  svg.append(bg, fg);
  return svg;
}

/** sessionStorage that never throws (some embedded browsers block storage). */
export const session = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

/** Show a button as busy (loading) and stop double submits. */
export function busy(btn, on) {
  if (!btn) return;
  btn.disabled = !!on;
  if (on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
}
