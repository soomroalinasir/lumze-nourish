// Meal planner — weekly (default) and daily views
import { getState, update, mealTypeById } from '../store.js';
import { icon } from '../icons.js';
import { esc, today, addDays, startOfWeek, weekDays, fmtRange, fmtDate, dayName, uid, diffDays, pluralize } from '../util.js';
import { mealsOn } from '../domain.js';
import { mealDialog, toggleMealDone, deleteMeal } from '../dialogs.js';
import { openDialog, popMenu, toast, field, input, select, formData, showErr, navigate, confirmDialog } from '../ui.js';

let anchor = null;
let mode = 'week';

export function render(root, route) {
  const s = getState();
  if (route.query.view === 'day' || route.query.view === 'week') {
    mode = route.query.view;
    history.replaceState(null, '', '#/planner');
  }
  if (route.query.date) { anchor = route.query.date; history.replaceState(null, '', '#/planner'); }
  if (!anchor) anchor = today();
  const t = today();
  const ws = startOfWeek(anchor, s.settings.weekStart);
  const days = mode === 'week' ? weekDays(ws) : [anchor];
  const label = mode === 'week' ? fmtRange(days[0], days[6]) : `${dayName(anchor)}, ${fmtDate(anchor, { year: true })}`;
  const weekMeals = days.flatMap((d) => mealsOn(d));
  const doneCount = weekMeals.filter((m) => m.status === 'done').length;

  root.innerHTML = `
  <header class="page-head">
    <div>
      <h1 class="h1">Meal Planner</h1>
      <p class="page-sub">Plan loosely. Move, swap or skip anything — plans are allowed to change.</p>
    </div>
    <div class="head-actions">
      <button class="btn btn-primary" data-act="add">${icon('plus', 18)}<span>Add meal</span></button>
      <button class="btn btn-soft" data-act="more" aria-haspopup="menu">${icon('more', 18)}<span>More</span></button>
    </div>
  </header>

  <div class="toolbar planner-bar">
    <div class="date-nav">
      <button class="icon-btn" data-act="prev" aria-label="Previous ${mode}">${icon('chevL')}</button>
      <button class="btn btn-ghost btn-sm" data-act="today">Today</button>
      <button class="icon-btn" data-act="next" aria-label="Next ${mode}">${icon('chevR')}</button>
      <h2 class="range-label" aria-live="polite">${label}</h2>
    </div>
    <div class="seg" role="radiogroup" aria-label="Planner view">
      <button role="radio" aria-checked="${mode === 'week'}" class="${mode === 'week' ? 'on' : ''}" data-mode="week">${icon('grid', 16)}<span>Week</span></button>
      <button role="radio" aria-checked="${mode === 'day'}" class="${mode === 'day' ? 'on' : ''}" data-mode="day">${icon('list', 16)}<span>Day</span></button>
    </div>
  </div>
  ${weekMeals.length ? `<p class="plan-summary">${icon('check', 16)} ${doneCount} of ${pluralize(weekMeals.length, 'meal')} done ${mode === 'week' ? 'this week' : 'today'}</p>` : ''}

  ${mode === 'week' ? `<div class="week-grid">${days.map((d) => dayCard(d, t)).join('')}</div>` : dayView(anchor, t)}
  <p class="muted tiny planner-tip">${icon('info', 14)} Tip: on a computer you can drag a meal onto another day. On any device, use the ⋯ menu on a meal to move it.</p>`;

  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.act;
    if (b.dataset.mode) { mode = b.dataset.mode; return rerender(); }
    if (a === 'prev') { anchor = addDays(anchor, mode === 'week' ? -7 : -1); return rerender(); }
    if (a === 'next') { anchor = addDays(anchor, mode === 'week' ? 7 : 1); return rerender(); }
    if (a === 'today') { anchor = today(); return rerender(); }
    if (a === 'add') return mealDialog({ date: mode === 'day' ? anchor : (days.includes(t) ? t : days[0]) });
    if (a === 'more') return moreMenu(b, days);
    if (b.dataset.add) return mealDialog({ date: b.dataset.date, mealType: b.dataset.add });
    if (b.dataset.done) return toggleMealDone(b.dataset.done);
    if (b.dataset.openday) { mode = 'day'; anchor = b.dataset.openday; return rerender(); }
    if (b.dataset.menu) return mealMenu(b, b.dataset.menu);
    if (b.dataset.edit) return mealDialog({ meal: getState().meals.find((m) => m.id === b.dataset.edit) });
  };
  root.addEventListener('click', onClick);

  // Drag & drop (pointer: fine devices)
  let dragId = null;
  const onDragStart = (e) => {
    const c = e.target.closest('[data-drag]');
    if (!c) return;
    dragId = c.dataset.drag;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragId);
    c.classList.add('dragging');
  };
  const onDragOver = (e) => {
    const z = e.target.closest('[data-drop]');
    if (!z || !dragId) return;
    e.preventDefault();
    root.querySelectorAll('.drop-on').forEach((x) => x !== z && x.classList.remove('drop-on'));
    z.classList.add('drop-on');
  };
  const onDrop = (e) => {
    const z = e.target.closest('[data-drop]');
    if (!z || !dragId) return;
    e.preventDefault();
    const [date, type] = z.dataset.drop.split('|');
    const id = dragId;
    dragId = null;
    update((st) => { const m = st.meals.find((x) => x.id === id); if (m) { m.date = date; m.mealType = type; } });
    toast(`Moved to ${fmtDate(date, { weekday: true })} · ${mealTypeById(type).name}`, { kind: 'success' });
  };
  const onDragEnd = () => { dragId = null; root.querySelectorAll('.drop-on,.dragging').forEach((x) => x.classList.remove('drop-on', 'dragging')); };
  root.addEventListener('dragstart', onDragStart);
  root.addEventListener('dragover', onDragOver);
  root.addEventListener('drop', onDrop);
  root.addEventListener('dragend', onDragEnd);
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('dragstart', onDragStart);
    root.removeEventListener('dragover', onDragOver);
    root.removeEventListener('drop', onDrop);
    root.removeEventListener('dragend', onDragEnd);
  };
}

const rerender = () => navigate('#/planner');

function mealCard(m) {
  const fine = window.matchMedia('(pointer: fine)').matches;
  return `<div class="meal-card ${m.status === 'done' ? 'done' : ''}" ${fine ? `draggable="true" data-drag="${m.id}"` : ''}>
    <button class="check-btn sm" data-done="${m.id}" aria-pressed="${m.status === 'done'}" aria-label="${m.status === 'done' ? 'Mark as not done' : 'Mark as done'}: ${esc(m.title)}">${icon('check', 14)}</button>
    <button class="meal-main" data-edit="${m.id}" data-fk="edit-${m.id}">
      <span class="meal-title">${esc(m.title)}</span>
      <span class="meal-meta">${m.recipeId ? icon('book', 12) : ''}${m.servings}×${m.label ? ` <span class="tag">${esc(m.label)}</span>` : ''}</span>
    </button>
    <button class="icon-btn xs" data-menu="${m.id}" aria-label="More actions for ${esc(m.title)}" aria-haspopup="menu">${icon('more', 16)}</button>
  </div>`;
}

function dayCard(d, t) {
  const s = getState();
  const meals = mealsOn(d);
  const done = meals.filter((m) => m.status === 'done').length;
  return `<section class="day-col ${d === t ? 'is-today' : ''} ${d < t ? 'is-past' : ''}" aria-label="${dayName(d)} ${fmtDate(d)}">
    <header class="day-head">
      <button class="day-title" data-openday="${d}" aria-label="Open ${dayName(d)} in day view">
        <span class="day-name">${dayName(d, true)}</span><span class="day-num">${fmtDate(d).split(' ')[1]}</span>
        ${d === t ? '<span class="today-badge">Today</span>' : ''}
      </button>
      ${meals.length ? `<span class="day-prog" title="${done} of ${meals.length} done"><span style="width:${(done / meals.length) * 100}%"></span></span>` : ''}
    </header>
    <div class="slots">
      ${s.settings.mealTypes.map((ty) => {
        const ms = meals.filter((m) => m.mealType === ty.id);
        return `<div class="slot" data-drop="${d}|${ty.id}">
          <div class="slot-label"><span aria-hidden="true">${ty.emoji}</span>${esc(ty.name)}</div>
          ${ms.map(mealCard).join('')}
          <button class="slot-plus" data-add="${ty.id}" data-date="${d}" aria-label="Add ${esc(ty.name)} on ${dayName(d)}">${icon('plus', 14)}<span>Add</span></button>
        </div>`;
      }).join('')}
    </div>
  </section>`;
}

function dayView(d, t) {
  const s = getState();
  const meals = mealsOn(d);
  return `<div class="day-view">
    ${s.settings.mealTypes.map((ty) => {
      const ms = meals.filter((m) => m.mealType === ty.id);
      return `<section class="card dv-slot" data-drop="${d}|${ty.id}">
        <header class="dv-head"><span class="dv-emoji" aria-hidden="true">${ty.emoji}</span><h3 class="h3">${esc(ty.name)}</h3>
          <button class="btn btn-soft btn-sm" data-add="${ty.id}" data-date="${d}">${icon('plus', 16)}<span>Add</span></button></header>
        ${ms.length ? `<div class="dv-meals">${ms.map(mealCard).join('')}</div>` : `<p class="muted small">Nothing planned${d < t ? '' : ' yet'}. That’s fine.</p>`}
      </section>`;
    }).join('')}
  </div>`;
}

function mealMenu(anchorEl, id) {
  const m = getState().meals.find((x) => x.id === id);
  if (!m) return;
  popMenu(anchorEl, [
    { label: 'Edit', icon: 'edit', onClick: () => mealDialog({ meal: m }) },
    { label: m.status === 'done' ? 'Mark not done' : 'Mark done', icon: 'check', onClick: () => toggleMealDone(id) },
    { label: 'Move to…', icon: 'move', onClick: () => moveDialog(m) },
    { label: 'Duplicate to…', icon: 'copy', onClick: () => moveDialog(m, true) },
    ...(m.recipeId ? [{ label: 'Open recipe', icon: 'book', onClick: () => navigate(`#/recipes/${m.recipeId}`) }] : []),
    { label: 'Start prep session', icon: 'checklist', onClick: () => navigate(`#/prep?new=1&meal=${m.id}`) },
    '-',
    { label: 'Delete', icon: 'trash', danger: true, onClick: () => deleteMeal(m) },
  ]);
}

async function moveDialog(m, copy = false) {
  const s = getState();
  await openDialog({
    title: copy ? `Duplicate “${m.title}”` : `Move “${m.title}”`, size: 'sm',
    body: `${field('To day', input('date', m.date, 'type="date"'))}${field('Meal', select('mealType', s.settings.mealTypes.map((t) => [t.id, `${t.emoji} ${t.name}`]), m.mealType))}`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: copy ? 'Duplicate' : 'Move', kind: 'primary',
      onClick: (dlg) => {
        const f = formData(dlg);
        if (!f.date) return showErr(dlg, 'Please choose a day.'), false;
        update((st) => {
          if (copy) st.meals.push({ ...m, id: uid('ml'), date: f.date, mealType: f.mealType, status: 'planned', sample: false, createdAt: new Date().toISOString() });
          else Object.assign(st.meals.find((x) => x.id === m.id), { date: f.date, mealType: f.mealType });
        });
        toast(`${copy ? 'Duplicated' : 'Moved'} to ${fmtDate(f.date, { weekday: true })}`, { kind: 'success' });
      },
    }],
  });
}

function moreMenu(b, days) {
  const s = getState();
  popMenu(b, [
    { label: 'Build grocery list from this week', icon: 'basket', onClick: () => navigate(`#/grocery?generate=1&from=${days[0]}&to=${days[days.length - 1]}`) },
    { label: 'Copy previous week here', icon: 'copy', onClick: () => copyWeek(days[0]) },
    { label: 'Copy a day…', icon: 'calendar', onClick: () => copyDay(days[0]) },
    '-',
    { label: 'Save week as template', icon: 'template', onClick: () => saveTemplate(startOfWeek(days[0], s.settings.weekStart)) },
    { label: 'Use a template…', icon: 'sparkles', onClick: () => applyTemplate(startOfWeek(days[0], s.settings.weekStart)) },
    '-',
    { label: 'Clear this week…', icon: 'trash', danger: true, onClick: () => clearWeek(startOfWeek(days[0], s.settings.weekStart)) },
  ]);
}

function cloneMeals(src, offsetDays) {
  return src.map((m) => ({ ...m, id: uid('ml'), date: addDays(m.date, offsetDays), status: 'planned', sample: false, createdAt: new Date().toISOString() }));
}

async function copyWeek(anyDay) {
  const s = getState();
  const ws = startOfWeek(anyDay, s.settings.weekStart);
  const prev = s.meals.filter((m) => m.date >= addDays(ws, -7) && m.date <= addDays(ws, -1));
  if (!prev.length) return toast('Last week has no meals to copy.', { kind: 'info' });
  if (!(await confirmDialog({ title: 'Copy previous week?', message: `This adds ${pluralize(prev.length, 'meal')} from ${fmtRange(addDays(ws, -7), addDays(ws, -1))} into this week. Existing meals stay as they are.`, confirmLabel: 'Copy meals' }))) return;
  update((st) => st.meals.push(...cloneMeals(prev, 7)));
  toast(`Copied ${pluralize(prev.length, 'meal')}`, { kind: 'success' });
}

async function copyDay(def) {
  await openDialog({
    title: 'Copy a day', size: 'sm',
    body: `${field('Copy meals from', input('from', addDays(def, -1), 'type="date"'))}${field('Into', input('to', def, 'type="date"'))}<p class="muted small">Meals are added alongside anything already planned.</p>`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Copy', kind: 'primary',
      onClick: (dlg) => {
        const f = formData(dlg);
        if (!f.from || !f.to) return showErr(dlg, 'Please choose both days.'), false;
        const src = getState().meals.filter((m) => m.date === f.from);
        if (!src.length) return showErr(dlg, `There are no meals on ${fmtDate(f.from, { weekday: true })}.`), false;
        update((st) => st.meals.push(...cloneMeals(src, diffDays(f.to, f.from))));
        toast(`Copied ${pluralize(src.length, 'meal')} to ${fmtDate(f.to, { weekday: true })}`, { kind: 'success' });
      },
    }],
  });
}

async function saveTemplate(ws) {
  const meals = getState().meals.filter((m) => m.date >= ws && m.date <= addDays(ws, 6));
  if (!meals.length) return toast('Plan a few meals first, then save the week as a template.', { kind: 'info' });
  await openDialog({
    title: 'Save as template', size: 'sm',
    body: `${field('Template name', input('name', '', 'placeholder="e.g. Easy weekdays" autofocus'))}<p class="muted small">Saves ${pluralize(meals.length, 'meal')} so you can reuse this week any time.</p>`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Save template', kind: 'primary',
      onClick: (dlg) => {
        const name = formData(dlg).name.trim();
        if (!name) return showErr(dlg, 'Please name your template.'), false;
        update((st) => st.templates.push({ id: uid('tp'), name, meals: meals.map((m) => ({ dayOffset: diffDays(m.date, ws), mealType: m.mealType, title: m.title, recipeId: m.recipeId, servings: m.servings, notes: m.notes, label: m.label })) }));
        toast(`Template “${name}” saved`, { kind: 'success' });
      },
    }],
  });
}

async function applyTemplate(ws) {
  const s = getState();
  if (!s.templates.length) return toast('No templates yet. Use “Save week as template” first.', { kind: 'info' });
  const res = await openDialog({
    title: 'Use a template', size: 'sm',
    body: `<div class="radio-list">${s.templates.map((tp, i) => `<label class="radio-card"><input type="radio" name="tpl" value="${tp.id}" ${i ? '' : 'checked'}><span><b>${esc(tp.name)}</b><small>${pluralize(tp.meals.length, 'meal')}</small></span><button type="button" class="icon-btn xs" data-del="${tp.id}" aria-label="Delete template ${esc(tp.name)}">${icon('trash', 16)}</button></label>`).join('')}</div><p class="muted small">Meals are added to the week of ${fmtDate(ws)}.</p>`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Add to this week', kind: 'primary',
      onClick: (dlg) => {
        const id = formData(dlg).tpl;
        const tp = getState().templates.find((x) => x.id === id);
        if (!tp) return showErr(dlg, 'Please choose a template.'), false;
        update((st) => st.meals.push(...tp.meals.map((m) => ({ ...m, id: uid('ml'), date: addDays(ws, m.dayOffset), status: 'planned', createdAt: new Date().toISOString() }))));
        toast(`Added ${pluralize(tp.meals.length, 'meal')} from “${tp.name}”`, { kind: 'success' });
      },
    }],
    onOpen: (dlg) => dlg.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      update((st) => { st.templates = st.templates.filter((x) => x.id !== b.dataset.del); });
      b.closest('.radio-card').remove();
      toast('Template deleted');
    })),
  });
  return res;
}

async function clearWeek(ws) {
  const meals = getState().meals.filter((m) => m.date >= ws && m.date <= addDays(ws, 6));
  if (!meals.length) return toast('This week is already empty.');
  if (!(await confirmDialog({ title: 'Clear this week?', message: `This deletes ${pluralize(meals.length, 'meal')} planned for ${fmtRange(ws, addDays(ws, 6))}.`, confirmLabel: 'Clear week', danger: true }))) return;
  const ids = new Set(meals.map((m) => m.id));
  update((st) => { st.meals = st.meals.filter((m) => !ids.has(m.id)); st.activity = st.activity.filter((a) => !ids.has(a.relatedRecordId)); });
  toast('Week cleared');
}
