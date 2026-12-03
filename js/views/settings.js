// Settings & data management
import { getState, update, replaceState, exportBackup, validateBackup, emptyState as freshState, estimateSize, getStorageMode, flush } from '../store.js';
import { icon, brandMark } from '../icons.js';
import { esc, uid, toCSV, downloadName, fmtDate, pluralize } from '../util.js';
import { buildSample } from '../sample.js';
import { toast, confirmDialog, saveFile, navigate, isNative } from '../ui.js';

export const APP_VERSION = '1.0.0';

export function loadSampleData() {
  update((st) => {
    const smp = buildSample(st.settings);
    st.recipes.push(...smp.recipes);
    st.meals.push(...smp.meals);
    st.activity.push(...smp.activity);
    st.pantry.push(...smp.pantry);
    st.groceryLists.push(...smp.groceryLists);
    st.prepSessions.push(...smp.prepSessions);
    st.templates.push(...smp.templates);
    st.activeListId = smp.groceryLists[0].id;
  });
}
const hasSample = () => {
  const s = getState();
  return ['recipes', 'meals', 'pantry', 'groceryLists', 'prepSessions', 'templates', 'activity'].some((k) => s[k].some((x) => x.sample));
};
function clearSampleData() {
  update((st) => {
    const sampleRecipeIds = new Set(st.recipes.filter((r) => r.sample).map((r) => r.id));
    for (const k of ['recipes', 'meals', 'pantry', 'groceryLists', 'prepSessions', 'templates', 'activity']) st[k] = st[k].filter((x) => !x.sample);
    st.groceryLists.forEach((l) => { l.items = l.items.filter((i) => !i.sample); });
    st.meals.forEach((m) => { if (sampleRecipeIds.has(m.recipeId)) m.recipeId = null; });
    if (!st.groceryLists.length) st.groceryLists.push({ id: uid('gl'), name: 'Weekly shop', createdAt: new Date().toISOString().slice(0, 10), items: [] });
    if (!st.groceryLists.find((l) => l.id === st.activeListId)) st.activeListId = st.groceryLists[0].id;
  });
}

const LISTS = [
  ['mealLabels', 'Meal labels', 'Quick labels you can put on a planned meal.'],
  ['groceryCategories', 'Grocery aisles / sections', 'Your list is grouped in this order — match it to your shop.'],
  ['recipeCategories', 'Recipe categories', ''],
  ['locations', 'Storage places', 'Where pantry items live.'],
  ['units', 'Units', 'Used in recipes, grocery and pantry forms.'],
];

export function render(root) {
  const s = getState();
  const st = s.settings;
  const counts = { meals: s.meals.length, recipes: s.recipes.length, pantry: s.pantry.length, items: s.groceryLists.reduce((a, l) => a + l.items.length, 0), prep: s.prepSessions.length };
  const size = estimateSize();

  root.innerHTML = `
  <header class="page-head"><div><h1 class="h1">Settings & Data</h1><p class="page-sub">Make Nourish fit how you live. Your data stays on this device.</p></div></header>
  <div class="settings">
    <nav class="settings-toc" aria-label="Settings sections">
      <a href="#s-you">You</a><a href="#s-comfort">Comfort</a><a href="#s-custom">Customize</a><a href="#s-data">Backup & restore</a><a href="#s-sample">Sample data</a><a href="#s-reset">Reset</a><a href="#s-about">About</a>
    </nav>

    <section class="card set-sec" id="s-you"><h2 class="h3">${icon('users', 20)} You</h2>
      <div class="grid-2">
        <label class="field"><span class="field-label">Your name <small>(optional)</small></span><input class="input" data-set="userName" value="${esc(st.userName)}" maxlength="40"></label>
        <label class="field"><span class="field-label">Currency symbol</span><input class="input" data-set="currency" value="${esc(st.currency)}" maxlength="4"></label>
        <label class="field"><span class="field-label">Week starts on</span><select class="input" data-set="weekStart" data-num>${[[1, 'Monday'], [0, 'Sunday'], [6, 'Saturday']].map(([v, l]) => `<option value="${v}" ${st.weekStart === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span class="field-label">“Use soon” reminder window</span><select class="input" data-set="useSoonDays" data-num>${[1, 2, 3, 5, 7].map((v) => `<option value="${v}" ${st.useSoonDays === v ? 'selected' : ''}>${v} day${v > 1 ? 's' : ''} before the date</option>`).join('')}</select></label>
      </div>
    </section>

    <section class="card set-sec" id="s-comfort"><h2 class="h3">${icon('sun', 20)} Comfort</h2>
      <label class="switch-line"><input type="checkbox" data-set="reducedMotion" ${st.reducedMotion ? 'checked' : ''} role="switch"><span class="switch" aria-hidden="true"></span><span><b>Reduce motion</b><small>Turns off animations and transitions. Your device’s reduce-motion setting is always respected.</small></span></label>
      <label class="switch-line"><input type="checkbox" data-set="largeText" ${st.largeText ? 'checked' : ''} role="switch"><span class="switch" aria-hidden="true"></span><span><b>Larger text</b><small>Makes everything a little bigger and easier to read.</small></span></label>
    </section>

    <section class="card set-sec" id="s-custom"><h2 class="h3">${icon('edit', 20)} Customize</h2>
      <div class="tag-editor" data-list="mealTypes">
        <h3 class="h4">Meal types</h3><p class="muted small">The slots in your planner. Meal types that have meals can’t be removed.</p>
        <ul class="mt-list">${st.mealTypes.map((t, i) => `<li><input class="input emoji-in" data-mt-emoji="${i}" value="${esc(t.emoji)}" aria-label="Emoji for ${esc(t.name)}" maxlength="4"><input class="input" data-mt-name="${i}" value="${esc(t.name)}" aria-label="Meal type name">
          <button class="icon-btn xs" data-mt-up="${i}" ${i ? '' : 'disabled'} aria-label="Move ${esc(t.name)} up">${icon('chevL', 16, 'rot90')}</button>
          <button class="icon-btn xs" data-mt-rm="${i}" aria-label="Remove ${esc(t.name)}">${icon('trash', 16)}</button></li>`).join('')}</ul>
        <form class="tag-add" data-add-mt><input class="input" name="v" placeholder="Add a meal type, e.g. Supper" maxlength="24"><button class="btn btn-soft btn-sm">${icon('plus', 16)}<span>Add</span></button></form>
      </div>
      ${LISTS.map(([k, label, hint]) => `<div class="tag-editor" data-list="${k}"><h3 class="h4">${label}</h3>${hint ? `<p class="muted small">${hint}</p>` : ''}
        <div class="chips">${st[k].map((v, i) => v === '' ? '' : `<span class="chip chip-sm static">${esc(v)}<button class="chip-x" data-rm="${k}" data-i="${i}" aria-label="Remove ${esc(v)}">${icon('x', 14)}</button></span>`).join('')}</div>
        <form class="tag-add" data-add="${k}"><input class="input" name="v" placeholder="Add…" maxlength="30"><button class="btn btn-soft btn-sm">${icon('plus', 16)}<span>Add</span></button></form></div>`).join('')}
    </section>

    <section class="card set-sec" id="s-data"><h2 class="h3">${icon('download', 20)} Backup & restore</h2>
      <div class="storage-box">
        <p><b>Where your data lives:</b> in this ${isNative() ? 'app' : 'browser'} on this device only (${getStorageMode() === 'indexeddb' ? 'IndexedDB storage' : 'basic local storage'}). There’s no account and no cloud sync, so other devices won’t see it.</p>
        <p class="warn-line">${icon('alert', 16)} ${isNative() ? 'Uninstalling the app or clearing its storage' : 'Clearing browser data, private/incognito windows, or some browser clean-up tools'} can erase it. Export a backup now and then — weekly is a good rhythm.</p>
        <ul class="storage-stats"><li><b>${counts.meals}</b> meals</li><li><b>${counts.recipes}</b> recipes</li><li><b>${counts.items}</b> grocery items</li><li><b>${counts.pantry}</b> pantry items</li><li><b>${counts.prep}</b> prep sessions</li><li><b>${size > 1048576 ? `${(size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`}</b> total</li></ul>
      </div>
      <div class="row-gap">
        <button class="btn btn-primary" data-act="export">${icon('download', 18)}<span>Export full backup</span></button>
        <label class="btn btn-soft file-btn">${icon('upload', 18)}<span>Restore from backup…</span><input type="file" accept=".json,application/json" id="restoreIn" hidden></label>
        ${!isNative() && navigator.storage?.persist ? `<button class="btn btn-ghost" data-act="persist">${icon('leaf', 18)}<span>Ask browser to keep my data</span></button>` : ''}
      </div>
      <p class="muted small">Restoring replaces everything currently in Nourish with the backup. We check the file first — an invalid file never overwrites your data.</p>
      <h3 class="h4">Export to spreadsheet (CSV)</h3>
      <div class="row-gap">
        <button class="btn btn-soft btn-sm" data-csv="meals">${icon('calendar', 16)}<span>Meal plan</span></button>
        <button class="btn btn-soft btn-sm" data-csv="recipes">${icon('book', 16)}<span>Recipes</span></button>
        <button class="btn btn-soft btn-sm" data-csv="grocery">${icon('basket', 16)}<span>Grocery lists</span></button>
        <button class="btn btn-soft btn-sm" data-csv="pantry">${icon('jar', 16)}<span>Pantry</span></button>
      </div>
    </section>

    <section class="card set-sec" id="s-sample"><h2 class="h3">${icon('sparkles', 20)} Sample data</h2>
      <p class="muted">Sample recipes, meals and pantry items are marked internally so they can be removed without touching anything you’ve added yourself.</p>
      <div class="row-gap">
        <button class="btn btn-soft" data-act="loadSample">${icon('plus', 18)}<span>Load sample data</span></button>
        <button class="btn btn-ghost" data-act="clearSample" ${hasSample() ? '' : 'disabled'}>${icon('trash', 18)}<span>Clear sample data only</span></button>
      </div>
    </section>

    <section class="card set-sec danger-zone" id="s-reset"><h2 class="h3">${icon('alert', 20)} Reset workspace</h2>
      <p class="muted">Deletes all meals, recipes, lists, pantry items, prep sessions and settings on this device. Export a backup first if you might want them later.</p>
      <button class="btn btn-danger" data-act="reset">${icon('trash', 18)}<span>Reset everything…</span></button>
    </section>

    <section class="card set-sec about" id="s-about">
      <div class="about-brand">${brandMark(56)}<div><h2 class="h3">Lumze Nourish</h2><p class="muted small">Version ${APP_VERSION} · Little details, beautifully made.</p></div></div>
      <p class="small">Nourish is an organizational tool for meal planning and kitchen management. It does not provide medical, nutritional or food-safety advice and does not diagnose or treat any condition. You are responsible for checking food quality, allergens, storage guidance and dietary suitability.</p>
      <p class="small muted">No analytics, no tracking, no account. Nothing you enter leaves this device unless you export it.</p>
    </section>
  </div>`;

  const onChange = async (e) => {
    const el = e.target;
    if (el.dataset.set) {
      const k = el.dataset.set;
      const v = el.type === 'checkbox' ? el.checked : el.dataset.num !== undefined ? Number(el.value) : el.value.trim();
      if (k === 'currency' && !v) return;
      update((s2) => { s2.settings[k] = v; });
      return toast('Saved', { kind: 'success', timeout: 1400 });
    }
    if (el.dataset.mtName !== undefined || el.dataset.mtEmoji !== undefined) {
      const i = Number(el.dataset.mtName ?? el.dataset.mtEmoji);
      const v = el.value.trim();
      if (!v) return navigate('#/settings');
      update((s2) => { s2.settings.mealTypes[i][el.dataset.mtName !== undefined ? 'name' : 'emoji'] = v; });
      return;
    }
    if (el.id === 'restoreIn' && el.files[0]) return restore(el.files[0], el);
  };
  const onSubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const v = f.querySelector('[name=v]').value.trim();
    if (!v) return;
    if (f.dataset.addMt !== undefined) {
      const id = v.toLowerCase().replace(/[^a-z0-9]+/g, '-') + (getState().settings.mealTypes.some((t) => t.id === v.toLowerCase()) ? `-${uid('').slice(-4)}` : '');
      update((s2) => s2.settings.mealTypes.push({ id, name: v, emoji: '🍽️' }));
    } else {
      const k = f.dataset.add;
      if (getState().settings[k].some((x) => x.toLowerCase() === v.toLowerCase())) return toast(`“${v}” is already there.`);
      update((s2) => s2.settings[k].push(v));
    }
  };
  const onClick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rm) return update((s2) => s2.settings[b.dataset.rm].splice(Number(b.dataset.i), 1));
    if (b.dataset.mtUp) { const i = Number(b.dataset.mtUp); return update((s2) => { const a = s2.settings.mealTypes; [a[i - 1], a[i]] = [a[i], a[i - 1]]; }); }
    if (b.dataset.mtRm) {
      const i = Number(b.dataset.mtRm);
      const t = getState().settings.mealTypes[i];
      const n = getState().meals.filter((m) => m.mealType === t.id).length;
      if (getState().settings.mealTypes.length === 1) return toast('You need at least one meal type.');
      if (n) return toast(`${pluralize(n, 'meal')} use “${t.name}”. Move or delete them first.`, { kind: 'info' });
      return update((s2) => s2.settings.mealTypes.splice(i, 1));
    }
    if (b.dataset.csv) return exportCSV(b.dataset.csv);
    const a = b.dataset.act;
    if (a === 'export') {
      await flush();
      const ok = await saveFile(downloadName('lumze-nourish-backup', 'json'), exportBackup(), 'application/json');
      if (ok && !isNative()) toast('Backup downloaded. Keep it somewhere safe (e.g. cloud drive or email to yourself).', { kind: 'success', timeout: 6000 });
    }
    if (a === 'persist') {
      const ok = await navigator.storage.persist();
      toast(ok ? 'Your browser agreed to keep Nourish data unless you clear it yourself.' : 'Your browser didn’t grant this — regular backups are the safest option.', { kind: ok ? 'success' : 'info', timeout: 6000 });
    }
    if (a === 'loadSample') { loadSampleData(); toast('Sample data added', { kind: 'success' }); }
    if (a === 'clearSample' && await confirmDialog({ title: 'Clear sample data?', message: 'Removes only the sample recipes, meals, pantry items, lists and records. Anything you added stays.', confirmLabel: 'Clear sample data' })) {
      clearSampleData();
      toast('Sample data cleared — your own data is untouched.', { kind: 'success' });
    }
    if (a === 'reset' && await confirmDialog({ title: 'Reset everything?', message: 'This permanently deletes <b>all</b> your Nourish data on this device. This can’t be undone.', confirmLabel: 'Delete everything', danger: true, requireText: 'RESET' })) {
      await replaceState(freshState());
      update((s2) => { s2.settings.onboarded = true; });
      toast('Workspace reset. A fresh start.', { kind: 'success' });
      navigate('#/today');
    }
  };
  root.addEventListener('change', onChange);
  root.addEventListener('submit', onSubmit);
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('change', onChange); root.removeEventListener('submit', onSubmit); root.removeEventListener('click', onClick); };
}

async function restore(file, inputEl) {
  inputEl.value = '';
  let obj;
  try {
    if (file.size > 60 * 1024 * 1024) throw new Error('That file is too large to be a Nourish backup.');
    obj = JSON.parse(await file.text());
  } catch (e) {
    return toast(e.message.includes('large') ? e.message : 'That file couldn’t be read as a backup (it isn’t valid JSON). Your data has not been changed.', { kind: 'error', timeout: 9000 });
  }
  const err = validateBackup(obj);
  if (err) return toast(`${err} Your data has not been changed.`, { kind: 'error', timeout: 9000 });
  const d = obj.data;
  const when = obj.exportedAt ? fmtDate(obj.exportedAt.slice(0, 10), { year: true }) : 'an unknown date';
  const ok = await confirmDialog({
    title: 'Restore this backup?',
    message: `Backup from <b>${esc(when)}</b> with ${pluralize(d.meals.length, 'meal')}, ${pluralize(d.recipes.length, 'recipe')} and ${pluralize(d.pantry.length, 'pantry item')}.<br><br>This <b>replaces</b> everything currently in Nourish on this device.`,
    confirmLabel: 'Replace with backup', danger: true,
  });
  if (!ok) return;
  try {
    await replaceState({ ...d, settings: { ...d.settings, onboarded: true } });
    toast('Backup restored', { kind: 'success' });
    navigate('#/today');
  } catch (e) {
    toast('Restore failed while saving. Please try again.', { kind: 'error' });
  }
}

function exportCSV(kind) {
  const s = getState();
  const mt = (id) => s.settings.mealTypes.find((t) => t.id === id)?.name || id;
  let csv, name;
  if (kind === 'meals') {
    csv = toCSV([...s.meals].sort((a, b) => a.date.localeCompare(b.date)), [
      { label: 'Date', get: (m) => m.date }, { label: 'Meal', get: (m) => mt(m.mealType) }, { label: 'Title', get: (m) => m.title },
      { label: 'Servings', get: (m) => m.servings }, { label: 'Label', get: (m) => m.label }, { label: 'Status', get: (m) => m.status }, { label: 'Notes', get: (m) => m.notes },
    ]);
    name = 'meal-plan';
  } else if (kind === 'recipes') {
    csv = toCSV(s.recipes, [
      { label: 'Title', get: (r) => r.title }, { label: 'Category', get: (r) => r.category }, { label: 'Tags', get: (r) => r.tags },
      { label: 'Prep (min)', get: (r) => r.prepTime }, { label: 'Cook (min)', get: (r) => r.cookTime }, { label: 'Servings', get: (r) => r.servings },
      { label: 'Ingredients', get: (r) => r.ingredients.map((g) => `${g.quantity ?? ''} ${g.unit || ''} ${g.name}`.replace(/\s+/g, ' ').trim()) },
      { label: 'Method', get: (r) => (r.instructions || '').replace(/\n/g, ' | ') }, { label: 'Favorite', get: (r) => (r.favorite ? 'yes' : '') }, { label: 'Notes', get: (r) => r.notes },
    ]);
    name = 'recipes';
  } else if (kind === 'grocery') {
    csv = toCSV(s.groceryLists.flatMap((l) => l.items.map((i) => ({ ...i, list: l.name }))), [
      { label: 'List', get: (i) => i.list }, { label: 'Item', get: (i) => i.name }, { label: 'Quantity', get: (i) => i.quantity }, { label: 'Unit', get: (i) => i.unit },
      { label: 'Section', get: (i) => i.category }, { label: `Est. cost (${s.settings.currency})`, get: (i) => i.estimatedCost }, { label: 'Purchased', get: (i) => (i.purchased ? 'yes' : '') }, { label: 'Notes', get: (i) => i.notes },
    ]);
    name = 'grocery-lists';
  } else {
    csv = toCSV(s.pantry, [
      { label: 'Item', get: (p) => p.name }, { label: 'Quantity', get: (p) => p.quantity }, { label: 'Unit', get: (p) => p.unit }, { label: 'Location', get: (p) => p.location },
      { label: 'Date entered', get: (p) => p.expiryDate }, { label: 'Category', get: (p) => p.category }, { label: 'Low-stock reminder at', get: (p) => p.lowStockThreshold }, { label: 'Notes', get: (p) => p.notes },
    ]);
    name = 'pantry';
  }
  saveFile(downloadName(`lumze-nourish-${name}`, 'csv'), '﻿' + csv, 'text/csv');
}
