// Lumze Nourish — UI primitives: dialogs, toasts, form fields, file save/share
import { esc } from './util.js';
import { icon } from './icons.js';
import { Capacitor, registerPlugin } from '../vendor/capacitor-core.js';

export const isNative = () => {
  try { return Capacitor.isNativePlatform(); } catch { return false; }
};
const Filesystem = registerPlugin('Filesystem');
const Share = registerPlugin('Share');

/** Navigate to a hash route (re-renders even when already there). */
export function navigate(hash) {
  if (location.hash === hash) window.dispatchEvent(new Event('ln:rerender'));
  else location.hash = hash;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- toasts ---------- */
export function toast(message, { kind = 'info', action = null, timeout = 3800 } = {}) {
  const region = $('#toasts');
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  const ic = kind === 'success' ? 'check' : kind === 'error' ? 'alert' : 'info';
  el.innerHTML = `<span class="toast-ic">${icon(ic, 18)}</span><span class="toast-msg">${esc(message)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.className = 'toast-btn';
    b.textContent = action.label;
    b.onclick = () => { action.onClick(); close(); };
    el.appendChild(b);
  }
  const x = document.createElement('button');
  x.className = 'toast-x';
  x.setAttribute('aria-label', 'Dismiss message');
  x.innerHTML = icon('x', 16);
  x.onclick = () => close();
  el.appendChild(x);
  region.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  let t = setTimeout(close, action ? timeout + 2500 : timeout);
  function close() {
    clearTimeout(t);
    el.classList.remove('in');
    setTimeout(() => el.remove(), 250);
  }
  return close;
}

/* ---------- dialogs ---------- */
const openDialogs = [];
export const dialogOpen = () => openDialogs.length > 0;
export function closeTopDialog() {
  const d = openDialogs[openDialogs.length - 1];
  if (d) d.close('cancel');
  return !!d;
}

/**
 * openDialog({ title, body, actions, size, onOpen, subtitle })
 * actions: [{ label, kind: 'primary'|'ghost'|'danger', value, onClick(dlg) -> false to keep open, icon }]
 * Resolves with the action value (or 'cancel').
 */
export function openDialog({ title, subtitle = '', body = '', actions = [], size = 'md', onOpen, className = '' }) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = `dlg dlg-${size} ${className}`;
    const titleId = `dt-${Math.random().toString(36).slice(2, 7)}`;
    dlg.setAttribute('aria-labelledby', titleId);
    dlg.innerHTML = `
      <form method="dialog" class="dlg-inner" novalidate>
        <header class="dlg-head">
          <div><h2 id="${titleId}" class="dlg-title">${esc(title)}</h2>${subtitle ? `<p class="dlg-sub">${subtitle}</p>` : ''}</div>
          <button type="button" class="icon-btn dlg-x" aria-label="Close">${icon('x')}</button>
        </header>
        <div class="dlg-body">${body}</div>
        ${actions.length ? `<footer class="dlg-foot">${actions.map((a, i) => `<button type="${a.kind === 'primary' ? 'submit' : 'button'}" class="btn btn-${a.kind || 'ghost'}" data-ai="${i}">${a.icon ? icon(a.icon, 18) : ''}<span>${esc(a.label)}</span></button>`).join('')}</footer>` : ''}
      </form>`;
    document.body.appendChild(dlg);
    openDialogs.push(dlg);
    const form = dlg.querySelector('form');
    let result = 'cancel';
    const finish = () => {
      const i = openDialogs.indexOf(dlg);
      if (i >= 0) openDialogs.splice(i, 1);
      dlg.remove();
      resolve(result);
    };
    dlg.addEventListener('close', finish);
    dlg.querySelector('.dlg-x').onclick = () => dlg.close('cancel');
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close('cancel'); });
    const run = async (a) => {
      if (a.onClick) {
        const r = await a.onClick(dlg);
        if (r === false) return;
      }
      result = a.value ?? a.label;
      dlg.close(result);
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const primary = actions.find((a) => a.kind === 'primary');
      if (primary) run(primary);
    });
    dlg.querySelectorAll('[data-ai]').forEach((b) => {
      const a = actions[+b.dataset.ai];
      if (a.kind !== 'primary') b.addEventListener('click', () => run(a));
    });
    dlg.showModal();
    if (onOpen) onOpen(dlg);
    const first = dlg.querySelector('[autofocus]') || dlg.querySelector('.dlg-body input:not([type=checkbox]):not([type=hidden]), .dlg-body select, .dlg-body textarea');
    if (first && window.matchMedia('(pointer: fine)').matches) first.focus();
  });
}

export async function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, requireText = null }) {
  let ok = false;
  await openDialog({
    title,
    size: 'sm',
    body: `<p class="lead-sm">${message}</p>${requireText ? `<label class="field"><span class="field-label">Type <strong>${esc(requireText)}</strong> to confirm</span><input class="input" name="confirmText" autocomplete="off"></label><p class="field-err" hidden></p>` : ''}`,
    actions: [
      { label: 'Cancel', kind: 'ghost' },
      {
        label: confirmLabel, kind: danger ? 'danger' : 'primary',
        onClick: (dlg) => {
          if (requireText) {
            const v = dlg.querySelector('[name=confirmText]').value.trim();
            if (v.toUpperCase() !== requireText.toUpperCase()) {
              const e = dlg.querySelector('.field-err'); e.hidden = false; e.textContent = `Please type ${requireText} exactly.`;
              return false;
            }
          }
          ok = true;
        },
      },
    ],
  });
  return ok;
}

/* ---------- form helpers ---------- */
export const field = (label, control, { hint = '', cls = '' } = {}) =>
  `<label class="field ${cls}"><span class="field-label">${label}</span>${control}${hint ? `<span class="field-hint">${hint}</span>` : ''}</label>`;
export const input = (name, value = '', attrs = '') =>
  `<input class="input" name="${name}" value="${esc(value)}" ${attrs}>`;
export const textarea = (name, value = '', attrs = '') =>
  `<textarea class="input" name="${name}" ${attrs}>${esc(value)}</textarea>`;
export const select = (name, options, value, attrs = '') =>
  `<select class="input" name="${name}" ${attrs}>${options.map((o) => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('')}</select>`;
export const formData = (root) => {
  const out = {};
  root.querySelectorAll('[name]').forEach((el) => {
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value;
  });
  return out;
};
export function showErr(dlg, msg) {
  let e = dlg.querySelector('.form-err');
  if (!e) {
    e = document.createElement('p');
    e.className = 'form-err';
    e.setAttribute('role', 'alert');
    dlg.querySelector('.dlg-body').prepend(e);
  }
  e.innerHTML = `${icon('alert', 16)} ${esc(msg)}`;
  e.scrollIntoView({ block: 'nearest' });
}

export const emptyState = (art, title, text, actionsHtml = '') =>
  `<div class="empty">${art}<h3>${esc(title)}</h3><p>${text}</p>${actionsHtml ? `<div class="empty-actions">${actionsHtml}</div>` : ''}</div>`;

/* ---------- popover menus ---------- */
export function popMenu(anchor, items) {
  document.querySelectorAll('.pop').forEach((p) => p.remove());
  const m = document.createElement('div');
  m.className = 'pop';
  m.setAttribute('role', 'menu');
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button role="menuitem" class="pop-item ${it.danger ? 'danger' : ''}" data-i="${i}">${icon(it.icon || 'info', 18)}<span>${esc(it.label)}</span></button>`).join('');
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  const w = m.offsetWidth, h = m.offsetHeight;
  let left = Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w));
  let top = r.bottom + 6;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  m.style.left = `${left}px`;
  m.style.top = `${top}px`;
  const close = () => { m.remove(); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', onKey, true); };
  const outside = (e) => { if (!m.contains(e.target) && e.target !== anchor) close(); };
  const onKey = (e) => { if (e.key === 'Escape') { close(); anchor.focus(); } };
  setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', onKey, true); });
  m.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { close(); items[+b.dataset.i].onClick(); }));
  m.querySelector('button')?.focus();
}

/* ---------- saving files (web download or native share sheet) ---------- */
export async function saveFile(filename, content, mime = 'application/json') {
  if (isNative()) {
    try {
      const res = await Filesystem.writeFile({ path: filename, data: content, directory: 'CACHE', encoding: 'utf8' });
      try {
        await Share.share({ title: filename, text: 'Lumze Nourish export', files: [res.uri], dialogTitle: 'Save or send your file' });
      } catch (e) {
        if (!/cancel/i.test(String(e?.message))) throw e;
      }
      try {
        await Filesystem.writeFile({ path: `LumzeNourish/${filename}`, data: content, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
        toast(`Saved a copy to Documents/LumzeNourish/${filename}`, { kind: 'success' });
      } catch { /* share sheet is the main path; Documents copy is best-effort */ }
      return true;
    } catch (e) {
      console.error(e);
      toast('Could not save the file on this device. Try again, or use “Copy to clipboard”.', { kind: 'error' });
      return false;
    }
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  toast('Copied to clipboard', { kind: 'success' });
}

/** Read an image file and downscale it to a compact JPEG data URL. */
export function readImage(file, max = 900) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose an image file.'));
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('That image could not be read.'));
      img.src = fr.result;
    };
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });
}

/* gentle chime for timers (no flashing) */
export function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.18 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.65);
    });
    navigator.vibrate?.([120, 80, 120]);
  } catch { /* audio optional */ }
}
