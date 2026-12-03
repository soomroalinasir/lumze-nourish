// Meal prep sessions — checklists with persistent timers
import { getState, update, logActivity, unlogActivity, recipeById, mealTypeById } from '../store.js';
import { icon, illo } from '../icons.js';
import { esc, uid, today, addDays, fmtDate, relDay, pluralize, debounce } from '../util.js';
import { openDialog, field, input, select, formData, showErr, toast, emptyState, navigate, popMenu, textarea } from '../ui.js';
import { confirmDelete } from '../dialogs.js';
import { ring } from '../charts.js';

/* ---------- timers (shared with app shell) ---------- */
export const fmtClock = (sec) => {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
export function runningTimers() {
  const s = getState();
  if (!s) return [];
  const now = Date.now();
  const out = [];
  for (const session of s.prepSessions) for (const task of session.tasks) {
    if (task.timerEndsAt) out.push({ session, task, remaining: (task.timerEndsAt - now) / 1000 });
  }
  return out.sort((a, b) => a.remaining - b.remaining);
}
/** Called every second by the shell. Returns tasks whose timers just finished. */
export function tickTimers() {
  const due = runningTimers().filter((t) => t.remaining <= 0);
  if (!due.length) return [];
  update((st) => {
    for (const d of due) {
      const task = st.prepSessions.find((p) => p.id === d.session.id)?.tasks.find((x) => x.id === d.task.id);
      if (task) { task.timerEndsAt = null; task.timerRemaining = 0; task.timerDone = true; }
    }
  });
  return due.map((d) => d.task);
}
function timerAction(sessionId, taskId, action) {
  update((st) => {
    const t = st.prepSessions.find((p) => p.id === sessionId).tasks.find((x) => x.id === taskId);
    const now = Date.now();
    if (action === 'start') {
      const secs = t.timerRemaining > 0 ? t.timerRemaining : (Number(t.timerMinutes) || 0) * 60;
      t.timerEndsAt = now + secs * 1000; t.timerRemaining = null; t.timerDone = false;
    } else if (action === 'pause') {
      t.timerRemaining = Math.max(0, Math.ceil((t.timerEndsAt - now) / 1000)); t.timerEndsAt = null;
    } else if (action === 'reset') {
      t.timerEndsAt = null; t.timerRemaining = null; t.timerDone = false;
    }
  });
}

export function render(root, route) {
  if (route.params[0]) return renderSession(root, route.params[0]);
  if (route.query.new) {
    const q = { ...route.query };
    history.replaceState(null, '', '#/prep');
    setTimeout(() => newSession({ mealId: q.meal, recipeId: q.recipe }));
  }
  const s = getState();
  const active = s.prepSessions.filter((p) => p.status !== 'done').sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const done = s.prepSessions.filter((p) => p.status === 'done');
  const card = (p) => {
    const d = p.tasks.filter((x) => x.done).length;
    const run = p.tasks.some((x) => x.timerEndsAt);
    return `<a class="card prep-card ${p.status === 'done' ? 'is-done' : ''}" href="#/prep/${p.id}">
      ${ring({ value: d, max: p.tasks.length || 1, size: 72, stroke: 8, color: 'var(--s5)', label: `${p.title} progress` })}
      <div class="prep-card-body">
        <h3 class="h3">${esc(p.title)}</h3>
        <p class="muted small">${d} of ${pluralize(p.tasks.length, 'step')} done${p.date ? ` · ${relDay(p.date)}` : ''}</p>
        ${run ? `<span class="pill pill-run">${icon('timer', 14)} Timer running</span>` : ''}
        ${p.recipeId && recipeById(p.recipeId) ? `<span class="tag">${esc(recipeById(p.recipeId).title)}</span>` : ''}
      </div>
      ${icon('chevR', 20, 'chev')}
    </a>`;
  };
  root.innerHTML = `
  <header class="page-head">
    <div><h1 class="h1">Meal Prep</h1><p class="page-sub">Break cooking into small steps. Do them in any order — progress is saved automatically.</p></div>
    <div class="head-actions"><button class="btn btn-primary" data-act="new">${icon('plus', 18)}<span>New session</span></button></div>
  </header>
  ${active.length ? `<div class="prep-grid">${active.map(card).join('')}</div>` : emptyState(illo.checklist, 'No prep sessions yet', 'Start one from a recipe or a planned meal — steps are created for you.', `<button class="btn btn-primary" data-act="new">${icon('plus', 18)}<span>New session</span></button>`)}
  ${done.length ? `<details class="done-sessions"><summary>Finished sessions (${done.length})</summary><div class="prep-grid">${done.map(card).join('')}</div></details>` : ''}`;
  const onClick = (e) => { if (e.target.closest('[data-act=new]')) newSession(); };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

function renderSession(root, id) {
  const p = getState().prepSessions.find((x) => x.id === id);
  if (!p) { root.innerHTML = emptyState(illo.checklist, 'Session not found', 'It may have been deleted.', `<a class="btn btn-soft" href="#/prep">Back to Meal Prep</a>`); return; }
  const doneN = p.tasks.filter((x) => x.done).length;
  const meal = p.mealId && getState().meals.find((m) => m.id === p.mealId);
  const recipe = p.recipeId && recipeById(p.recipeId);
  const all = p.tasks.length && doneN === p.tasks.length;
  root.innerHTML = `
  <nav class="crumbs"><a href="#/prep">${icon('chevL', 16)} Meal Prep</a></nav>
  <section class="card session-head">
    ${ring({ value: doneN, max: p.tasks.length || 1, size: 104, stroke: 11, color: 'var(--s5)', label: 'Session progress', sub: `${doneN}/${p.tasks.length}` })}
    <div class="sh-text">
      <h1 class="h2">${esc(p.title)}</h1>
      <p class="muted">${p.date ? `${relDay(p.date)} · ` : ''}${meal ? `For ${esc(meal.title)} (${fmtDate(meal.date, { weekday: true })} ${esc(mealTypeById(meal.mealType).name.toLowerCase())})` : recipe ? `From <a href="#/recipes/${recipe.id}">${esc(recipe.title)}</a>` : 'Standalone session'}</p>
      ${all ? `<p class="cheer">${icon('sparkles', 18)} Every step done. Lovely.</p>` : `<p class="small muted">Tick steps in any order. Leaving this screen keeps your progress and timers.</p>`}
    </div>
    <div class="sh-actions">
      <button class="btn ${all ? 'btn-primary' : 'btn-soft'}" data-act="finish">${icon('check', 18)}<span>${p.status === 'done' ? 'Reopen' : 'Finish session'}</span></button>
      <button class="icon-btn" data-act="menu" aria-label="Session options" aria-haspopup="menu">${icon('more', 20)}</button>
    </div>
  </section>

  <ul class="task-list">
    ${p.tasks.map((t, i) => {
      const running = !!t.timerEndsAt;
      const remaining = running ? (t.timerEndsAt - Date.now()) / 1000 : t.timerRemaining > 0 ? t.timerRemaining : (Number(t.timerMinutes) || 0) * 60;
      return `<li class="task ${t.done ? 'done' : ''} ${running ? 'running' : ''}">
        <label class="task-check"><input type="checkbox" data-task="${t.id}" ${t.done ? 'checked' : ''} data-fk="t-${t.id}"><span class="big-box" aria-hidden="true">${icon('check', 22)}</span><span class="sr-only">Step ${i + 1}</span></label>
        <button class="task-text" data-edit="${t.id}"><span class="task-n">Step ${i + 1}</span>${esc(t.text)}</button>
        ${t.timerMinutes ? `<div class="timer ${running ? 'on' : ''} ${t.timerDone ? 'fin' : ''}" role="timer" aria-live="off">
            <span class="timer-face">${running ? `<span class="pulse" aria-hidden="true"></span>` : icon('timer', 16)}<b data-countdown="${t.id}">${t.timerDone ? 'Done' : fmtClock(remaining)}</b></span>
            ${running ? `<button class="icon-btn xs" data-timer="pause" data-t="${t.id}" aria-label="Pause timer">${icon('pause', 16)}</button>`
              : `<button class="icon-btn xs" data-timer="start" data-t="${t.id}" aria-label="${t.timerRemaining > 0 ? 'Resume' : 'Start'} ${t.timerMinutes} minute timer">${icon('play', 16)}</button>`}
            ${running || t.timerRemaining !== null && t.timerRemaining !== undefined ? `<button class="icon-btn xs" data-timer="reset" data-t="${t.id}" aria-label="Reset timer">${icon('reset', 16)}</button>` : ''}
          </div>` : ''}
        <button class="icon-btn xs" data-rm="${t.id}" aria-label="Remove step ${i + 1}">${icon('x', 16)}</button>
      </li>`;
    }).join('')}
  </ul>
  <form class="add-task card" id="addTask" autocomplete="off">
    <label class="field grow"><span class="field-label">Add a step</span><input class="input" name="text" data-fk="addtask" placeholder="e.g. Chop onions"></label>
    <label class="field w-sm"><span class="field-label">Timer (min)</span><input class="input" name="min" type="number" min="0" max="600" inputmode="numeric" placeholder="—"></label>
    <button class="btn btn-primary" type="submit">${icon('plus', 18)}<span>Add</span></button>
  </form>
  <section class="card">
    <label class="field"><span class="field-label">Notes</span><textarea class="input" id="pnotes" rows="3" placeholder="Anything to remember for next time…">${esc(p.notes || '')}</textarea></label>
    <p class="muted tiny" id="saved-note" aria-live="polite"></p>
  </section>`;

  const saveNotes = debounce((v) => { update((st) => { st.prepSessions.find((x) => x.id === id).notes = v; }, { silent: true }); const n = root.querySelector('#saved-note'); if (n) n.textContent = 'Saved'; }, 500);
  const onInput = (e) => { if (e.target.id === 'pnotes') saveNotes(e.target.value); };
  const onChange = (e) => {
    const tid = e.target.dataset.task;
    if (!tid) return;
    update((st) => {
      const t = st.prepSessions.find((x) => x.id === id).tasks.find((x) => x.id === tid);
      t.done = e.target.checked;
      if (t.done) logActivity(st, 'prep_task_done', t.id, 1); else unlogActivity(st, 'prep_task_done', t.id);
    });
  };
  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.timer) return timerAction(id, b.dataset.t, b.dataset.timer);
    if (b.dataset.rm) return update((st) => { const s2 = st.prepSessions.find((x) => x.id === id); s2.tasks = s2.tasks.filter((x) => x.id !== b.dataset.rm); });
    if (b.dataset.edit) return editTask(id, b.dataset.edit);
    if (b.dataset.act === 'finish') {
      update((st) => { const s2 = st.prepSessions.find((x) => x.id === id); s2.status = s2.status === 'done' ? 'active' : 'done'; });
      if (p.status !== 'done') { toast('Session finished — nicely done', { kind: 'success' }); navigate('#/prep'); }
      return;
    }
    if (b.dataset.act === 'menu') {
      popMenu(b, [
        { label: 'Rename / change date', icon: 'edit', onClick: () => editSession(p) },
        { label: 'Untick all steps', icon: 'refresh', onClick: () => update((st) => st.prepSessions.find((x) => x.id === id).tasks.forEach((t) => { if (t.done) unlogActivity(st, 'prep_task_done', t.id); t.done = false; })) },
        { label: 'Duplicate session', icon: 'copy', onClick: () => { const nid = uid('ps'); update((st) => st.prepSessions.push({ ...structuredClone(p), id: nid, title: `${p.title} (again)`, status: 'active', sample: false, date: today(), tasks: p.tasks.map((t) => ({ id: uid('tk'), text: t.text, done: false, timerMinutes: t.timerMinutes })) })); navigate(`#/prep/${nid}`); } },
        '-',
        { label: 'Delete session', icon: 'trash', danger: true, onClick: () => confirmDelete(`“${p.title}”`, () => { update((st) => { st.prepSessions = st.prepSessions.filter((x) => x.id !== id); }); navigate('#/prep'); }) },
      ]);
    }
  };
  root.querySelector('#addTask').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = formData(e.target);
    if (!f.text.trim()) return e.target.querySelector('[name=text]').focus();
    update((st) => st.prepSessions.find((x) => x.id === id).tasks.push({ id: uid('tk'), text: f.text.trim(), done: false, timerMinutes: parseInt(f.min, 10) || null }));
    requestAnimationFrame(() => document.querySelector('[data-fk=addtask]')?.focus());
  });
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('input', onInput); root.removeEventListener('change', onChange); root.removeEventListener('click', onClick); };
}

async function editTask(sid, tid) {
  const t = getState().prepSessions.find((x) => x.id === sid).tasks.find((x) => x.id === tid);
  await openDialog({
    title: 'Edit step', size: 'sm',
    body: `${field('Step', input('text', t.text, 'autofocus'))}${field('Timer (minutes, optional)', input('min', t.timerMinutes || '', 'type="number" min="0" max="600" inputmode="numeric"'))}`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Save', kind: 'primary',
      onClick: (dlg) => {
        const f = formData(dlg);
        if (!f.text.trim()) return showErr(dlg, 'A step needs some text.'), false;
        update((st) => { const x = st.prepSessions.find((p) => p.id === sid).tasks.find((y) => y.id === tid); x.text = f.text.trim(); x.timerMinutes = parseInt(f.min, 10) || null; if (!x.timerMinutes) { x.timerEndsAt = null; x.timerRemaining = null; } });
      },
    }],
  });
}

async function editSession(p) {
  await openDialog({
    title: 'Edit session', size: 'sm',
    body: `${field('Name', input('title', p.title))}${field('Day', input('date', p.date || '', 'type="date"'))}`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, { label: 'Save', kind: 'primary', onClick: (dlg) => { const f = formData(dlg); if (!f.title.trim()) return showErr(dlg, 'Please add a name.'), false; update((st) => Object.assign(st.prepSessions.find((x) => x.id === p.id), { title: f.title.trim(), date: f.date })); } }],
  });
}

const STARTERS = ['Clear a space & get bowls out', 'Wash & chop vegetables', 'Cook a batch of grains', 'Cook the protein', 'Portion into containers', 'Label & put away', 'Quick tidy-up'];

export async function newSession({ mealId = null, recipeId = null } = {}) {
  const s = getState();
  const t = today();
  const upcoming = s.meals.filter((m) => m.date >= addDays(t, -1) && m.date <= addDays(t, 14) && m.status !== 'done').sort((a, b) => a.date.localeCompare(b.date));
  const meal = mealId && s.meals.find((m) => m.id === mealId);
  if (meal && !recipeId) recipeId = meal.recipeId;
  const r0 = recipeId && recipeById(recipeId);
  let newId = null;
  await openDialog({
    title: 'New prep session', size: 'md',
    body: `
      ${field('Session name', input('title', meal ? `Prep: ${meal.title}` : r0 ? `Prep: ${r0.title}` : '', 'placeholder="e.g. Sunday batch prep" autofocus'))}
      <div class="grid-2">
        ${field('Day', input('date', meal?.date || t, 'type="date"'))}
        ${field('For a planned meal <small>(optional)</small>', select('mealId', [['', 'None'], ...upcoming.map((m) => [m.id, `${fmtDate(m.date, { weekday: true })} · ${m.title}`])], meal?.id || ''))}
      </div>
      ${field('Use steps from a recipe <small>(optional)</small>', select('recipeId', [['', 'None'], ...s.recipes.map((r) => [r.id, r.title])], recipeId || ''))}
      <div class="field"><span class="field-label">Or start with some common steps</span>
        <div class="chip-row" id="starters">${STARTERS.map((x) => `<button type="button" class="chip chip-sm" aria-pressed="false" data-st="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Create session', kind: 'primary',
      onClick: (dlg) => {
        const f = formData(dlg);
        const r = f.recipeId && recipeById(f.recipeId);
        const m = f.mealId && getState().meals.find((x) => x.id === f.mealId);
        const title = f.title.trim() || (r ? `Prep: ${r.title}` : m ? `Prep: ${m.title}` : 'Prep session');
        const tasks = [];
        if (r) {
          String(r.instructions || '').split('\n').map((x) => x.trim()).filter(Boolean).forEach((line) => {
            const mm = line.match(/(\d+)\s*(?:–|-|to)?\s*(\d+)?\s*min/i);
            tasks.push({ id: uid('tk'), text: line, done: false, timerMinutes: mm ? parseInt(mm[2] || mm[1], 10) : null });
          });
        }
        dlg.querySelectorAll('[data-st][aria-pressed=true]').forEach((b) => tasks.push({ id: uid('tk'), text: b.dataset.st, done: false, timerMinutes: null }));
        newId = uid('ps');
        update((st) => st.prepSessions.push({ id: newId, title, date: f.date, mealId: f.mealId || null, recipeId: f.recipeId || (m?.recipeId ?? null), notes: '', status: 'active', createdAt: today(), tasks }));
      },
    }],
    onOpen: (dlg) => {
      dlg.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); }));
      dlg.querySelector('[name=mealId]').addEventListener('change', (e) => {
        const m = getState().meals.find((x) => x.id === e.target.value);
        if (m?.recipeId) dlg.querySelector('[name=recipeId]').value = m.recipeId;
        const ti = dlg.querySelector('[name=title]');
        if (m && !ti.value) ti.value = `Prep: ${m.title}`;
      });
    },
  });
  if (newId) navigate(`#/prep/${newId}`);
}

export const _unused = textarea;
