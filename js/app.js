// Lumze Nourish — app shell, router and navigation
import { loadState, getState, subscribe, update, getStorageMode } from './store.js';
import { icon, brandMark } from './icons.js';
import { toast, dialogOpen, closeTopDialog, isNative, $, openDialog, chime } from './ui.js';
import { registerPlugin } from '../vendor/capacitor-core.js';
import { esc } from './util.js';
import { loadSampleData } from './views/settings.js';
import { runningTimers, fmtClock, tickTimers } from './views/prep.js';

import * as today from './views/today.js';
import * as planner from './views/planner.js';
import * as recipes from './views/recipes.js';
import * as grocery from './views/grocery.js';
import * as pantry from './views/pantry.js';
import * as prep from './views/prep.js';
import * as ideas from './views/ideas.js';
import * as insights from './views/insights.js';
import * as settings from './views/settings.js';

export const ROUTES = [
  { key: 'today', label: 'Today', icon: 'home', view: today, primary: true },
  { key: 'planner', label: 'Planner', icon: 'calendar', view: planner, primary: true },
  { key: 'recipes', label: 'Recipes', icon: 'book', view: recipes, primary: true },
  { key: 'grocery', label: 'Grocery', icon: 'basket', view: grocery, primary: true },
  { key: 'pantry', label: 'Pantry', short: 'Pantry', icon: 'jar', view: pantry },
  { key: 'prep', label: 'Meal Prep', short: 'Prep', icon: 'checklist', view: prep },
  { key: 'ideas', label: 'Meal Ideas', short: 'Ideas', icon: 'spark', view: ideas },
  { key: 'insights', label: 'Insights', short: 'Insights', icon: 'chart', view: insights },
  { key: 'settings', label: 'Settings & Data', short: 'Settings', icon: 'settings', view: settings },
];

let current = { key: null, params: [], query: {} };
const main = () => $('#main');

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '') || 'today';
  const [path, qs = ''] = raw.split('?');
  const [key, ...params] = path.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(qs));
  return { key: ROUTES.find((r) => r.key === key) ? key : 'today', params, query };
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}
window.addEventListener('ln:rerender', () => render());

function renderNav() {
  const k = current.key;
  $('#sideNav').innerHTML = ROUTES.map((r) => `
    <a href="#/${r.key}" class="nav-link ${r.key === k ? 'active' : ''}" ${r.key === k ? 'aria-current="page"' : ''}>
      ${icon(r.icon, 22)}<span>${r.label}</span>
    </a>`).join('');
  const prim = ROUTES.filter((r) => r.primary);
  const moreActive = !prim.find((r) => r.key === k);
  $('#bottomNav').innerHTML = prim.map((r) => `
    <a href="#/${r.key}" class="bn-link ${r.key === k ? 'active' : ''}" ${r.key === k ? 'aria-current="page"' : ''}>
      <span class="bn-ic">${icon(r.icon, 22)}</span><span class="bn-label">${r.label}</span>
    </a>`).join('') + `
    <button class="bn-link ${moreActive ? 'active' : ''}" id="moreBtn" aria-haspopup="dialog">
      <span class="bn-ic">${icon('grid', 22)}</span><span class="bn-label">${moreActive ? ROUTES.find((r) => r.key === k)?.short : 'More'}</span>
    </button>`;
  $('#moreBtn').onclick = openMore;
  const s = getState();
  $('#sideFoot').innerHTML = `<p class="side-note">${icon('leaf', 16)}<span>Saved on this device${s.settings.userName ? ` for ${esc(s.settings.userName)}` : ''}.</span></p>`;
}

function openMore() {
  const items = ROUTES.filter((r) => !r.primary);
  openDialog({
    title: 'More',
    size: 'sm',
    className: 'sheet',
    body: `<div class="more-grid">${items.map((r) => `<a href="#/${r.key}" class="more-tile ${r.key === current.key ? 'active' : ''}">${icon(r.icon, 26)}<span>${r.label}</span></a>`).join('')}</div>`,
    onOpen: (dlg) => dlg.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => dlg.close())),
  });
}

function renderTopbar() {
  const timers = runningTimers();
  const el = $('#topbarRight');
  el.innerHTML = timers.length
    ? `<a class="timer-chip" href="#/prep/${timers[0].session.id}" aria-label="Timer running: ${esc(timers[0].task.text)}">${icon('timer', 18)}<span data-timer-chip>${fmtClock(timers[0].remaining)}</span></a>`
    : `<a class="icon-btn" href="#/settings" aria-label="Settings">${icon('settings', 22)}</a>`;
}

let cleanup = null;
function render() {
  const s = getState();
  const prev = current.key;
  current = parseHash();
  const route = ROUTES.find((r) => r.key === current.key);
  document.title = `${route.label} · Lumze Nourish`;
  renderNav();
  renderTopbar();
  const m = main();
  const focusKey = document.activeElement?.dataset?.fk;
  const scroll = prev === current.key ? window.scrollY : 0;
  if (cleanup) { try { cleanup(); } catch { /* noop */ } cleanup = null; }
  if (prev && prev !== current.key) ROUTES.find((r) => r.key === prev)?.view.onLeave?.();
  m.className = `main view-${current.key}`;
  cleanup = route.view.render(m, current, s) || null;
  if (prev !== current.key) {
    window.scrollTo(0, 0);
    m.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, scroll);
    if (focusKey) m.querySelector(`[data-fk="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }
}

/* Re-render the current view whenever data changes (batched to a frame) */
let pending = false;
subscribe(() => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; render(); });
});

function applyPrefs() {
  const st = getState().settings;
  const sysReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('reduce-motion', !!st.reducedMotion || sysReduce);
  document.documentElement.classList.toggle('large-text', !!st.largeText);
}
subscribe(applyPrefs);

async function onboarding() {
  const s = getState();
  if (s.settings.onboarded) return;
  let choice = await openDialog({
    title: 'Welcome to Nourish',
    size: 'md',
    className: 'welcome',
    body: `
      <div class="welcome-hero">${brandMark(64)}<p class="lead">A calm place to plan meals, keep recipes, shop smarter and use what you already have.</p></div>
      <ul class="welcome-points">
        <li>${icon('calendar', 20)}<span><b>Flexible plans.</b> Move, skip or swap meals any time. No streaks, no pressure.</span></li>
        <li>${icon('basket', 20)}<span><b>One-tap grocery lists</b> built from your plan, skipping what is already in your pantry.</span></li>
        <li>${icon('leaf', 20)}<span><b>Private by design.</b> Your data stays on this device. Make a backup from Settings now and then.</span></li>
      </ul>
      <label class="field"><span class="field-label">What should we call you? <small>(optional)</small></span><input class="input" name="userName" maxlength="40" autocomplete="given-name"></label>`,
    actions: [
      { label: 'Start fresh', kind: 'ghost', value: 'fresh' },
      { label: 'Explore with sample data', kind: 'primary', value: 'sample', icon: 'sparkles' },
    ],
    onOpen: (dlg) => {
      dlg.addEventListener('close', () => {
        const n = dlg.querySelector('[name=userName]')?.value.trim();
        if (n) update((st) => { st.settings.userName = n; }, { silent: true });
      }, { once: true });
    },
  });
  update((st) => { st.settings.onboarded = true; });
  if (choice === 'sample') {
    loadSampleData();
    toast('Sample data loaded. You can clear it any time in Settings.', { kind: 'success' });
  }
}

/* Global 1-second ticker for prep timers */
setInterval(() => {
  const finished = tickTimers();
  if (finished.length) {
    finished.forEach((f) => toast(`Timer done: ${f.text}`, { kind: 'success', timeout: 8000 }));
    chime();
  }
  const chip = document.querySelector('[data-timer-chip]');
  const timers = runningTimers();
  if (chip && timers[0]) chip.textContent = fmtClock(timers[0].remaining);
  if (!!chip !== timers.length > 0) renderTopbar();
  document.querySelectorAll('[data-countdown]').forEach((el) => {
    const t = timers.find((x) => x.task.id === el.dataset.countdown);
    if (t) el.textContent = fmtClock(t.remaining);
  });
}, 1000);

async function boot() {
  try {
    await loadState();
  } catch (e) {
    console.error(e);
    toast('Your saved data could not be opened. Nothing has been deleted — please try reloading.', { kind: 'error', timeout: 15000 });
    return;
  }
  $('#brandMark').innerHTML = brandMark(40);
  $('#brandMarkSm').innerHTML = brandMark(30);
  applyPrefs();
  window.addEventListener('hashchange', render);
  render();
  $('#boot').classList.add('gone');
  setTimeout(() => $('#boot')?.remove(), 500);
  window.addEventListener('ln:save-error', () => toast('Changes could not be saved. Your browser storage may be full — please export a backup.', { kind: 'error', timeout: 12000 }));
  if (getStorageMode() !== 'indexeddb') toast('Using basic browser storage on this device. Please make regular backups.', { kind: 'info' });

  if (isNative()) {
    document.documentElement.classList.add('native');
    try {
      const App = registerPlugin('App');
      App.addListener('backButton', ({ canGoBack }) => {
        if (document.querySelector('.pop')) return document.querySelector('.pop').remove();
        if (dialogOpen()) return closeTopDialog();
        if (current.key !== 'today' || current.params.length) return canGoBack ? history.back() : go('#/today');
        App.exitApp();
      });
    } catch (e) { console.warn('App plugin unavailable', e); }
  } else if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW registration failed', e));
  }
  onboarding();
}

boot();
