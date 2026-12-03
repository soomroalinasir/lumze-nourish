// Lumze Nourish — shared record editors (meal, pantry item, grocery item)
import { getState, update, logActivity, unlogActivity, recipeById } from './store.js';
import { openDialog, field, input, select, textarea, formData, showErr, toast, confirmDialog } from './ui.js';
import { uid, today, esc, parseQty, fmtDate, by } from './util.js';
import { guessCategory } from './domain.js';

/* ---------- Meal editor ---------- */
export async function mealDialog({ meal = null, date = today(), mealType = null, recipeId = null, title = '' } = {}) {
  const s = getState();
  const isNew = !meal;
  const m = meal || {
    date, mealType: mealType || s.settings.mealTypes[2]?.id || s.settings.mealTypes[0].id,
    title: title || (recipeId ? recipeById(recipeId)?.title : '') || '', recipeId, servings: recipeId ? recipeById(recipeId)?.servings || 2 : 2, notes: '', label: '', status: 'planned',
  };
  const recipes = [...s.recipes].sort(by((r) => r.title.toLowerCase()));
  const labels = s.settings.mealLabels;
  const body = `
    ${field('What are you eating?', `<input class="input input-lg" name="title" value="${esc(m.title)}" list="recipeOptions" placeholder="e.g. Pasta night, leftovers, toast…" required autocomplete="off" autofocus>
      <datalist id="recipeOptions">${recipes.map((r) => `<option value="${esc(r.title)}">`).join('')}</datalist>`, { hint: 'Type anything — a recipe is optional. Pick a saved recipe to link its ingredients.' })}
    <div class="linked-recipe" ${m.recipeId ? '' : 'hidden'}>🔗 Linked to saved recipe</div>
    <div class="grid-2">
      ${field('Day', input('date', m.date, 'type="date" required'))}
      ${field('Meal', select('mealType', s.settings.mealTypes.map((t) => [t.id, `${t.emoji} ${t.name}`]), m.mealType))}
    </div>
    <div class="grid-2">
      ${field('Servings', `<div class="stepper"><button type="button" class="icon-btn" data-step="-1" aria-label="Fewer servings">−</button><input class="input" name="servings" type="number" min="0.5" step="0.5" value="${esc(m.servings)}" inputmode="decimal"><button type="button" class="icon-btn" data-step="1" aria-label="More servings">+</button></div>`)}
      ${field('Label <small>(optional)</small>', `<input class="input" name="label" value="${esc(m.label || '')}" list="labelOptions" placeholder="e.g. Leftovers"><datalist id="labelOptions">${labels.map((l) => `<option value="${esc(l)}">`).join('')}</datalist>`)}
    </div>
    <div class="chip-row" aria-label="Quick labels">${labels.map((l) => `<button type="button" class="chip chip-sm ${m.label === l ? 'on' : ''}" data-label="${esc(l)}">${esc(l)}</button>`).join('')}</div>
    ${field('Notes <small>(optional)</small>', textarea('notes', m.notes, 'rows="2" placeholder="Anything to remember?"'))}
    ${!isNew ? `<label class="check-line"><input type="checkbox" name="done" ${m.status === 'done' ? 'checked' : ''}><span>Mark as eaten / done</span></label>` : ''}`;

  const actions = [];
  if (!isNew) {
    actions.push({ label: 'Delete', kind: 'danger-ghost', icon: 'trash', value: 'delete' });
    actions.push({ label: 'Duplicate', kind: 'ghost', icon: 'copy', value: 'dup' });
  } else actions.push({ label: 'Cancel', kind: 'ghost' });
  actions.push({
    label: isNew ? 'Add meal' : 'Save', kind: 'primary', value: 'save',
    onClick: (dlg) => {
      const f = formData(dlg);
      if (!f.title.trim()) return showErr(dlg, 'Please give the meal a name — anything works.'), false;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return showErr(dlg, 'Please choose a day.'), false;
      const servings = parseQty(f.servings);
      if (!servings || servings <= 0) return showErr(dlg, 'Servings should be a number above zero.'), false;
      const linked = getState().recipes.find((r) => r.title.trim().toLowerCase() === f.title.trim().toLowerCase());
      update((st) => {
        const rec = isNew ? { id: uid('ml'), createdAt: new Date().toISOString(), status: 'planned' } : st.meals.find((x) => x.id === meal.id);
        Object.assign(rec, { date: f.date, mealType: f.mealType, title: f.title.trim(), servings, label: f.label.trim(), notes: f.notes.trim(), recipeId: linked ? linked.id : null, updatedAt: new Date().toISOString() });
        if (!isNew) setMealDone(st, rec, !!f.done);
        if (isNew) st.meals.push(rec);
      });
      toast(isNew ? `Added to ${fmtDate(f.date, { weekday: true })}` : 'Meal updated', { kind: 'success' });
    },
  });

  const res = await openDialog({
    title: isNew ? 'Add a meal' : 'Edit meal', size: 'md', body, actions,
    onOpen: (dlg) => {
      const t = dlg.querySelector('[name=title]');
      const flag = dlg.querySelector('.linked-recipe');
      const sv = dlg.querySelector('[name=servings]');
      t.addEventListener('input', () => {
        const r = getState().recipes.find((x) => x.title.toLowerCase() === t.value.trim().toLowerCase());
        flag.hidden = !r;
        if (r && isNew) sv.value = r.servings || sv.value;
      });
      dlg.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
        sv.value = Math.max(0.5, (parseQty(sv.value) || 0) + Number(b.dataset.step));
      }));
      const lab = dlg.querySelector('[name=label]');
      dlg.querySelectorAll('[data-label]').forEach((b) => b.addEventListener('click', () => {
        const on = lab.value !== b.dataset.label;
        lab.value = on ? b.dataset.label : '';
        dlg.querySelectorAll('[data-label]').forEach((x) => x.classList.toggle('on', on && x === b));
      }));
    },
  });
  if (res === 'delete') await deleteMeal(meal);
  if (res === 'dup') {
    update((st) => st.meals.push({ ...meal, id: uid('ml'), status: 'planned', sample: false, createdAt: new Date().toISOString() }));
    toast('Meal duplicated — edit it to move it somewhere else', { kind: 'success' });
  }
  return res;
}

export function setMealDone(st, meal, done) {
  const was = meal.status === 'done';
  meal.status = done ? 'done' : 'planned';
  if (done && !was) logActivity(st, 'meal_completed', meal.id, null, meal.date);
  if (!done && was) unlogActivity(st, 'meal_completed', meal.id);
}

export function toggleMealDone(id) {
  let done = false;
  update((st) => {
    const m = st.meals.find((x) => x.id === id);
    if (!m) return;
    setMealDone(st, m, m.status !== 'done');
    done = m.status === 'done';
  });
  if (done) toast('Nice — marked as done', { kind: 'success', timeout: 2200 });
}

export async function deleteMeal(meal) {
  const backup = { ...meal };
  update((st) => {
    st.meals = st.meals.filter((x) => x.id !== meal.id);
    st.activity = st.activity.filter((a) => a.relatedRecordId !== meal.id);
  });
  toast(`Removed “${meal.title}”`, {
    action: { label: 'Undo', onClick: () => update((st) => { st.meals.push(backup); if (backup.status === 'done') logActivity(st, 'meal_completed', backup.id, null, backup.date); }) },
  });
}

/* ---------- Pantry item editor ---------- */
export async function pantryDialog(item = null, preset = {}) {
  const s = getState();
  const isNew = !item;
  const p = item || { name: '', quantity: 1, unit: '', location: s.settings.locations[0], expiryDate: '', category: '', lowStockThreshold: '', notes: '', ...preset };
  const body = `
    ${field('Item', input('name', p.name, 'class="input input-lg" required placeholder="e.g. Eggs" autocomplete="off" autofocus'))}
    <div class="grid-3">
      ${field('Quantity', input('quantity', p.quantity ?? '', 'inputmode="decimal" placeholder="1"'))}
      ${field('Unit', select('unit', s.settings.units.map((u) => [u, u || '—']), p.unit))}
      ${field('Stored in', select('location', s.settings.locations, p.location))}
    </div>
    <div class="grid-2">
      ${field('Use-by / best-before <small>(optional)</small>', input('expiryDate', p.expiryDate || '', 'type="date"'), { hint: 'Reminders use only the date you enter.' })}
      ${field('Remind me when at or below <small>(optional)</small>', input('lowStockThreshold', p.lowStockThreshold ?? '', 'inputmode="decimal" placeholder="e.g. 2"'))}
    </div>
    ${field('Category <small>(optional)</small>', select('category', [['', 'Choose…'], ...s.settings.groceryCategories], p.category))}
    ${field('Notes <small>(optional)</small>', textarea('notes', p.notes || '', 'rows="2"'))}`;
  let saved = false;
  await openDialog({
    title: isNew ? 'Add pantry item' : 'Edit pantry item', body,
    actions: [
      { label: 'Cancel', kind: 'ghost' },
      {
        label: isNew ? 'Add item' : 'Save', kind: 'primary',
        onClick: (dlg) => {
          const f = formData(dlg);
          if (!f.name.trim()) return showErr(dlg, 'Please enter an item name.'), false;
          if (f.quantity !== '' && parseQty(f.quantity) === null) return showErr(dlg, 'Quantity should be a number (e.g. 2 or 1/2).'), false;
          if (f.lowStockThreshold !== '' && parseQty(f.lowStockThreshold) === null) return showErr(dlg, 'The reminder amount should be a number.'), false;
          update((st) => {
            const rec = isNew ? { id: uid('pt'), createdAt: today() } : st.pantry.find((x) => x.id === item.id);
            Object.assign(rec, {
              name: f.name.trim(), quantity: f.quantity === '' ? '' : parseQty(f.quantity), unit: f.unit, location: f.location,
              expiryDate: f.expiryDate, category: f.category || guessCategory(f.name), lowStockThreshold: f.lowStockThreshold === '' ? '' : parseQty(f.lowStockThreshold), notes: f.notes.trim(),
            });
            if (isNew) st.pantry.push(rec);
          });
          saved = true;
          toast(isNew ? `${f.name.trim()} added to pantry` : 'Pantry item updated', { kind: 'success' });
        },
      },
    ],
  });
  return saved;
}

/* ---------- Grocery item editor ---------- */
export async function groceryItemDialog(listId, item = null) {
  const s = getState();
  const isNew = !item;
  const g = item || { name: '', quantity: '', unit: '', category: '', estimatedCost: '', notes: '' };
  const body = `
    ${field('Item', input('name', g.name, 'class="input input-lg" required placeholder="e.g. Bananas" autocomplete="off" autofocus'))}
    <div class="grid-3">
      ${field('Quantity', input('quantity', g.quantity ?? '', 'inputmode="decimal"'))}
      ${field('Unit', select('unit', s.settings.units.map((u) => [u, u || '—']), g.unit))}
      ${field(`Est. cost (${esc(s.settings.currency)})`, input('estimatedCost', g.estimatedCost ?? '', 'inputmode="decimal" placeholder="0.00"'))}
    </div>
    ${field('Aisle / section', select('category', [['', 'Pick automatically'], ...s.settings.groceryCategories], g.category))}
    ${field('Notes <small>(optional)</small>', input('notes', g.notes || '', 'placeholder="Brand, size…"'))}`;
  await openDialog({
    title: isNew ? 'Add grocery item' : 'Edit grocery item', body,
    actions: [
      ...(isNew ? [{ label: 'Cancel', kind: 'ghost' }] : [{
        label: 'Remove', kind: 'danger-ghost', icon: 'trash',
        onClick: () => { update((st) => { const l = st.groceryLists.find((x) => x.id === listId); l.items = l.items.filter((x) => x.id !== item.id); }); toast(`Removed ${item.name}`); },
      }]),
      {
        label: isNew ? 'Add' : 'Save', kind: 'primary',
        onClick: (dlg) => {
          const f = formData(dlg);
          if (!f.name.trim()) return showErr(dlg, 'Please enter an item name.'), false;
          if (f.quantity !== '' && parseQty(f.quantity) === null) return showErr(dlg, 'Quantity should be a number.'), false;
          if (f.estimatedCost !== '' && !(parseFloat(f.estimatedCost) >= 0)) return showErr(dlg, 'Cost should be a positive number.'), false;
          update((st) => {
            const l = st.groceryLists.find((x) => x.id === listId);
            const rec = isNew ? { id: uid('gi'), purchased: false } : l.items.find((x) => x.id === item.id);
            Object.assign(rec, { name: f.name.trim(), quantity: f.quantity === '' ? '' : parseQty(f.quantity), unit: f.unit, category: f.category || guessCategory(f.name), estimatedCost: f.estimatedCost === '' ? '' : Math.round(parseFloat(f.estimatedCost) * 100) / 100, notes: f.notes.trim() });
            if (isNew) l.items.push(rec);
          });
        },
      },
    ],
  });
}

export async function confirmDelete(what, fn) {
  if (await confirmDialog({ title: `Delete ${what}?`, message: `This removes ${esc(what)} from this device. You can't undo this.`, confirmLabel: 'Delete', danger: true })) {
    fn();
    return true;
  }
  return false;
}
