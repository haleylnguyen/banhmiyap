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
export function toast(msg, kind = 'info') {
  let box = document.getElementById('toast');
  if (!box) { box = h('div#toast', { role: 'status', 'aria-live': 'polite' }); document.body.appendChild(box); }
  box.className = 'toast show ' + kind;
  box.textContent = '';
  box.append(msg instanceof Node ? msg : document.createTextNode(String(msg)));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = 'toast'; }, 3200);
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
