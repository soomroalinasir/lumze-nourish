// Grocery lists — multiple lists, grouping, generation from plan, shopping mode
import { getState, update, activeList, logActivity, unlogActivity, mealTypeById } from '../store.js';
import { icon, illo } from '../icons.js';
import { esc, uid, today, addDays, startOfWeek, fmtDate, money, parseQty, fmtQty, normName, convert, pluralize, by } from '../util.js';
import { openDialog, field, input, select, formData, showErr, toast, emptyState, navigate, popMenu, confirmDialog } from '../ui.js';
import { groceryItemDialog, confirmDelete } from '../dialogs.js';
import { draftFromMeals, guessCategory, locationFor, mergeIntoList, round2 } from '../domain.js';
import { meter } from '../charts.js';

let shopping = false;
/** Called by the shell when the user navigates to another section. */
export function onLeave() { shopping = false; }

export function setPurchased(st, item, on) {
  if (!!item.purchased === on) return;
  item.purchased = on;
  if (on && item.estimatedCost !== '' && item.estimatedCost !== null && Number(item.estimatedCost) > 0) logActivity(st, 'grocery_spend', item.id, Number(item.estimatedCost));
  if (!on) unlogActivity(st, 'grocery_spend', item.id);
}

export function render(root, route) {
  const s = getState();
  if (route.query.generate) {
    const { from, to } = route.query;
    history.replaceState(null, '', '#/grocery');
    setTimeout(() => generateDialog(from, to));
  }
  const list = activeList();
  const cur = s.settings.currency;
  const items = list.items;
  const left = items.filter((i) => !i.purchased);
  const got = items.filter((i) => i.purchased);
  const est = items.reduce((a, i) => a + (Number(i.estimatedCost) || 0), 0);
  const spent = got.reduce((a, i) => a + (Number(i.estimatedCost) || 0), 0);
  const order = s.settings.groceryCategories;
  const groups = {};
  for (const it of items) (groups[it.category || 'Other'] ||= []).push(it);
  const groupKeys = Object.keys(groups).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));

  if (shopping) return renderShopping(root, list, groups, groupKeys);

  root.innerHTML = `
  <header class="page-head">
    <div><h1 class="h1">Grocery List</h1><p class="page-sub">Build it from your plan, tweak it, then tick things off as you shop.</p></div>
    <div class="head-actions">
      <button class="btn btn-primary" data-act="gen">${icon('sparkles', 18)}<span>Build from plan</span></button>
      <button class="btn btn-soft" data-act="shop" ${items.length ? '' : 'disabled'}>${icon('cart', 18)}<span>Shopping mode</span></button>
    </div>
  </header>

  <div class="list-tabs" role="tablist" aria-label="Your lists">
    ${s.groceryLists.map((l) => `<button role="tab" aria-selected="${l.id === list.id}" class="list-tab ${l.id === list.id ? 'on' : ''}" data-list="${l.id}">${esc(l.name)}<span class="count">${l.items.filter((i) => !i.purchased).length}</span></button>`).join('')}
    <button class="list-tab add" data-act="newlist">${icon('plus', 16)}<span>New list</span></button>
    <button class="icon-btn" data-act="listmenu" aria-label="List options" aria-haspopup="menu">${icon('more', 20)}</button>
  </div>

  <form class="quick-add" id="qaForm" autocomplete="off">
    <label class="sr-only" for="qaIn">Add an item</label>
    <input class="input input-lg" id="qaIn" data-fk="qaIn" placeholder="Add an item… e.g. “2 lemons” or “milk”" enterkeyhint="done">
    <button class="btn btn-primary" type="submit">${icon('plus', 18)}<span>Add</span></button>
    <button class="btn btn-ghost" type="button" data-act="detail" title="Add with details">${icon('edit', 18)}<span class="hide-sm">Details</span></button>
  </form>

  ${items.length ? `
  <section class="card list-summary">
    <div class="ls-nums">
      <div class="stat"><b>${got.length}<small>/${items.length}</small></b><span>in the basket</span></div>
      <div class="stat"><b>${money(est, cur)}</b><span>estimated total</span></div>
      <div class="stat"><b>${money(spent, cur)}</b><span>ticked off so far</span></div>
    </div>
    ${meter([{ label: 'In basket', value: got.length, color: 'var(--sage)' }, { label: 'Still to get', value: left.length, color: 'var(--ring-track)' }])}
  </section>
  <div class="groups">${groupKeys.map((k) => `
    <section class="group card">
      <h2 class="group-title">${esc(k)} <span class="muted">${groups[k].filter((i) => !i.purchased).length}/${groups[k].length}</span></h2>
      <ul class="g-items">${groups[k].sort((a, b) => a.purchased - b.purchased).map((it) => row(it, cur)).join('')}</ul>
    </section>`).join('')}
  </div>
  ${got.length ? `<div class="after-shop card">
    <p><b>${pluralize(got.length, 'item')} ticked off.</b> Ticking doesn’t change your pantry — you choose what to add.</p>
    <div class="row-gap">
      <button class="btn btn-sage" data-act="topantry" ${got.some((i) => !i.addedToPantry) ? '' : 'disabled'}>${icon('jar', 18)}<span>Add purchased to pantry</span></button>
      <button class="btn btn-ghost" data-act="clearbought">${icon('trash', 18)}<span>Clear ticked items</span></button>
    </div></div>` : ''}`
    : emptyState(illo.basket, 'This list is empty', 'Type an item above, or build a list from the meals you’ve planned — we’ll skip what’s already in your pantry.', `<button class="btn btn-primary" data-act="gen">${icon('sparkles', 18)}<span>Build from plan</span></button>`)}`;

  const onSubmit = (e) => {
    e.preventDefault();
    const v = root.querySelector('#qaIn').value.trim();
    if (!v) return;
    const m = v.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*([a-zA-Z]{1,5})?\s+(.+)$/);
    let name = v, quantity = '', unit = '';
    if (m) {
      quantity = parseQty(m[1]);
      const u = (m[2] || '').toLowerCase();
      if (u && s.settings.units.includes(u)) { unit = u; name = m[3]; } else name = `${m[2] ? `${m[2]} ` : ''}${m[3]}`;
    }
    name = name.charAt(0).toUpperCase() + name.slice(1);
    update((st) => { const l = st.groceryLists.find((x) => x.id === list.id); l.items.push({ id: uid('gi'), name, quantity, unit, category: guessCategory(name), estimatedCost: '', notes: '', purchased: false }); });
    requestAnimationFrame(() => document.querySelector('#qaIn')?.focus());
  };
  const onChange = (e) => {
    const id = e.target.dataset.buy;
    if (!id) return;
    update((st) => { const l = st.groceryLists.find((x) => x.id === list.id); setPurchased(st, l.items.find((x) => x.id === id), e.target.checked); });
  };
  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.list) return update((st) => { st.activeListId = b.dataset.list; });
    if (b.dataset.edit) return groceryItemDialog(list.id, list.items.find((x) => x.id === b.dataset.edit));
    if (b.dataset.del) {
      const it = list.items.find((x) => x.id === b.dataset.del);
      update((st) => { const l = st.groceryLists.find((x) => x.id === list.id); l.items = l.items.filter((x) => x.id !== it.id); });
      return toast(`Removed ${it.name}`, { action: { label: 'Undo', onClick: () => update((st) => st.groceryLists.find((x) => x.id === list.id).items.push(it)) } });
    }
    const a = b.dataset.act;
    if (a === 'gen') return generateDialog();
    if (a === 'shop') { shopping = true; return navigate('#/grocery'); }
    if (a === 'detail') return groceryItemDialog(list.id);
    if (a === 'newlist') return listNameDialog();
    if (a === 'listmenu') return listMenu(b, list);
    if (a === 'topantry') return toPantryDialog(list);
    if (a === 'clearbought') {
      return confirmDialog({ title: 'Clear ticked items?', message: `Removes ${pluralize(got.length, 'ticked item')} from “${esc(list.name)}”. Your spending record stays in Insights.`, confirmLabel: 'Clear' })
        .then((ok) => ok && update((st) => { const l = st.groceryLists.find((x) => x.id === list.id); l.items = l.items.filter((x) => !x.purchased); }));
    }
  };
  root.querySelector('#qaForm').addEventListener('submit', onSubmit);
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('change', onChange); root.removeEventListener('click', onClick); };
}

function row(it, cur) {
  const q = it.quantity !== '' && it.quantity !== null && it.quantity !== undefined ? `${fmtQty(parseQty(it.quantity), it.unit)} ${esc(it.unit || '')}` : '';
  return `<li class="g-item ${it.purchased ? 'got' : ''}">
    <label class="g-check"><input type="checkbox" data-buy="${it.id}" ${it.purchased ? 'checked' : ''} data-fk="buy-${it.id}"><span class="box" aria-hidden="true">${icon('check', 16)}</span><span class="sr-only">${esc(it.name)}</span></label>
    <button class="g-main" data-edit="${it.id}" aria-label="Edit ${esc(it.name)}">
      <span class="g-name">${esc(it.name)}</span>
      ${it.notes ? `<span class="g-note">${esc(it.notes)}</span>` : ''}
    </button>
    ${q ? `<span class="g-qty">${q}</span>` : ''}
    ${it.estimatedCost !== '' && it.estimatedCost !== null && it.estimatedCost !== undefined ? `<span class="g-cost">${money(it.estimatedCost, cur)}</span>` : ''}
    ${it.addedToPantry ? `<span class="pill pill-ok" title="Added to pantry">${icon('jar', 12)}</span>` : ''}
    <button class="icon-btn xs" data-del="${it.id}" aria-label="Remove ${esc(it.name)}">${icon('x', 16)}</button>
  </li>`;
}

function renderShopping(root, list, groups, keys) {
  const total = list.items.length;
  const got = list.items.filter((i) => i.purchased).length;
  root.innerHTML = `
  <div class="shop-mode">
    <header class="shop-head">
      <div><p class="eyebrow">Shopping mode</p><h1 class="h2">${esc(list.name)}</h1></div>
      <button class="btn btn-soft" data-act="exit">${icon('x', 18)}<span>Done</span></button>
    </header>
    <div class="shop-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${got}" aria-label="Items collected"><span style="width:${total ? (got / total) * 100 : 0}%"></span></div>
    <p class="shop-count"><b>${got}</b> of ${total} in your basket${got === total && total ? ' — all done! 🎉' : ''}</p>
    ${keys.map((k) => `<section class="shop-group"><h2 class="shop-aisle">${esc(k)}</h2>
      ${groups[k].sort((a, b) => a.purchased - b.purchased).map((it) => `<label class="shop-item ${it.purchased ? 'got' : ''}">
        <input type="checkbox" data-buy="${it.id}" ${it.purchased ? 'checked' : ''} data-fk="sbuy-${it.id}">
        <span class="big-box" aria-hidden="true">${icon('check', 26)}</span>
        <span class="shop-name">${esc(it.name)}${it.quantity !== '' && it.quantity != null ? `<small>${fmtQty(parseQty(it.quantity), it.unit)} ${esc(it.unit || '')}</small>` : ''}</span>
      </label>`).join('')}</section>`).join('')}
  </div>`;
  const onChange = (e) => {
    const id = e.target.dataset.buy;
    if (id) update((st) => { const l = st.groceryLists.find((x) => x.id === list.id); setPurchased(st, l.items.find((x) => x.id === id), e.target.checked); });
  };
  const onClick = (e) => { if (e.target.closest('[data-act=exit]')) { shopping = false; navigate('#/grocery'); } };
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('change', onChange); root.removeEventListener('click', onClick); };
}

async function listNameDialog(list = null) {
  await openDialog({
    title: list ? 'Rename list' : 'New list', size: 'sm',
    body: field('List name', input('name', list?.name || '', 'placeholder="e.g. Farmers market" autofocus')),
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: list ? 'Rename' : 'Create list', kind: 'primary',
      onClick: (dlg) => {
        const name = formData(dlg).name.trim();
        if (!name) return showErr(dlg, 'Please name the list.'), false;
        update((st) => {
          if (list) st.groceryLists.find((l) => l.id === list.id).name = name;
          else { const id = uid('gl'); st.groceryLists.push({ id, name, createdAt: today(), items: [] }); st.activeListId = id; }
        });
      },
    }],
  });
}

function listMenu(b, list) {
  const s = getState();
  popMenu(b, [
    { label: 'Rename list', icon: 'edit', onClick: () => listNameDialog(list) },
    { label: 'Duplicate list (unticked)', icon: 'copy', onClick: () => update((st) => { const id = uid('gl'); st.groceryLists.push({ id, name: `${list.name} (copy)`, createdAt: today(), items: list.items.map((i) => ({ ...i, id: uid('gi'), purchased: false, addedToPantry: false })) }); st.activeListId = id; }) },
    { label: 'Untick everything', icon: 'refresh', onClick: () => update((st) => { const l = st.groceryLists.find((x) => x.id === list.id); l.items.forEach((i) => setPurchased(st, i, false)); }) },
    '-',
    {
      label: 'Delete list', icon: 'trash', danger: true,
      onClick: () => {
        if (s.groceryLists.length === 1) return toast('You need at least one list. Clear its items instead.');
        confirmDelete(`the list “${list.name}”`, () => update((st) => { st.groceryLists = st.groceryLists.filter((l) => l.id !== list.id); st.activeListId = st.groceryLists[0].id; }));
      },
    },
  ]);
}

/* ---------- Build from plan ---------- */
export async function generateDialog(from = null, to = null) {
  const s = getState();
  const t = today();
  from = from || t;
  to = to || addDays(startOfWeek(t, s.settings.weekStart), 6);
  const mealRows = (a, b) => {
    const ms = s.meals.filter((m) => m.date >= a && m.date <= b).sort(by((m) => `${m.date}${s.settings.mealTypes.findIndex((x) => x.id === m.mealType)}`));
    if (!ms.length) return '<p class="muted small">No meals planned in these dates.</p>';
    return `<ul class="pick-list">${ms.map((m) => {
      const ok = !!(m.recipeId && s.recipes.find((r) => r.id === m.recipeId)?.ingredients.length);
      return `<li><label class="${ok ? '' : 'dim'}"><input type="checkbox" name="m_${m.id}" ${ok && m.status !== 'done' ? 'checked' : ''} ${ok ? '' : 'disabled'}><span><b>${esc(m.title)}</b><small>${fmtDate(m.date, { weekday: true })} · ${esc(mealTypeById(m.mealType).name)} · ${m.servings} serving${m.servings == 1 ? '' : 's'}${ok ? '' : ' · no recipe ingredients'}</small></span></label></li>`;
    }).join('')}</ul>`;
  };
  let picked = null, pantryAware = true;
  await openDialog({
    title: 'Build a list from your plan', subtitle: 'Step 1 of 2 — choose meals', size: 'md',
    body: `<div class="grid-2">${field('From', input('from', from, 'type="date"'))}${field('To', input('to', to, 'type="date"'))}</div>
      <div id="genMeals">${mealRows(from, to)}</div>
      <label class="switch-line"><input type="checkbox" name="pantryAware" checked role="switch"><span class="switch" aria-hidden="true"></span><span><b>Skip what’s in my pantry</b><small>Items you already have are unticked in the next step (you can still add them).</small></span></label>`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Review items', kind: 'primary', icon: 'chevR',
      onClick: (dlg) => {
        const f = formData(dlg);
        picked = Object.keys(f).filter((k) => k.startsWith('m_') && f[k]).map((k) => k.slice(2));
        pantryAware = f.pantryAware;
        if (!picked.length) return showErr(dlg, 'Pick at least one meal that has a recipe with ingredients. Meals without recipes can be added by hand.'), false;
      },
    }],
    onOpen: (dlg) => {
      const upd = () => {
        const f = formData(dlg);
        if (f.from && f.to) dlg.querySelector('#genMeals').innerHTML = mealRows(f.from, f.to);
      };
      dlg.querySelector('[name=from]').addEventListener('change', upd);
      dlg.querySelector('[name=to]').addEventListener('change', upd);
    },
  });
  if (!picked) return;
  const draft = draftFromMeals(picked, { pantryAware });
  if (!draft.length) return toast('Those recipes have no ingredients to add.');
  const cats = s.settings.groceryCategories;
  await openDialog({
    title: 'Review your list', subtitle: `Step 2 of 2 — ${pluralize(draft.length, 'item')} from ${pluralize(picked.length, 'meal')}. Edit anything before adding.`, size: 'lg',
    body: `<div class="review">
      <div class="review-head" aria-hidden="true"><span></span><span>Item</span><span>Qty</span><span>Unit</span><span>Aisle</span></div>
      ${draft.map((d, i) => `<div class="review-row ${d.include ? '' : 'off'}">
        <input type="checkbox" name="inc${i}" ${d.include ? 'checked' : ''} aria-label="Include ${esc(d.name)}">
        <div class="rv-name"><input class="input" name="name${i}" value="${esc(d.name)}" aria-label="Item name">${d.pantryNote ? `<small class="rv-note">${icon('jar', 12)} ${esc(d.pantryNote)}</small>` : `<small class="rv-from">For ${esc(d.from.join(', '))}</small>`}</div>
        <input class="input" name="qty${i}" value="${d.quantity === null ? '' : esc(fmtQty(d.quantity, d.unit))}" aria-label="Quantity" inputmode="decimal">
        <input class="input" name="unit${i}" value="${esc(d.unit)}" aria-label="Unit">
        <select class="input" name="cat${i}" aria-label="Aisle">${cats.map((c) => `<option ${c === d.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      </div>`).join('')}
    </div>
    ${field('Add to list', select('list', [...s.groceryLists.map((l) => [l.id, l.name]), ['__new', '+ New list']], s.activeListId))}`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Add to list', kind: 'primary', icon: 'check',
      onClick: (dlg) => {
        const f = formData(dlg);
        const items = [];
        for (let i = 0; i < draft.length; i++) {
          if (!f[`inc${i}`]) continue;
          const q = f[`qty${i}`].trim();
          if (q && parseQty(q) === null) return showErr(dlg, `Quantity for “${f[`name${i}`]}” isn’t a number.`), false;
          items.push({ name: f[`name${i}`].trim() || draft[i].name, quantity: q ? parseQty(q) : null, unit: f[`unit${i}`].trim(), category: f[`cat${i}`], from: draft[i].from });
        }
        if (!items.length) return showErr(dlg, 'Nothing is ticked — tick the items you want to add.'), false;
        let res;
        update((st) => {
          let listId = f.list;
          if (listId === '__new') { listId = uid('gl'); st.groceryLists.push({ id: listId, name: `Plan: ${fmtDate(today())}`, createdAt: today(), items: [] }); }
          res = mergeIntoList(st.groceryLists.find((l) => l.id === listId), items, uid);
          st.activeListId = listId;
        });
        toast(`Added ${pluralize(res.added, 'item')}${res.merged ? ` and combined ${res.merged} with existing items` : ''}`, { kind: 'success' });
        navigate('#/grocery');
      },
    }],
    onOpen: (dlg) => dlg.querySelectorAll('.review-row input[type=checkbox]').forEach((c) => c.addEventListener('change', () => c.closest('.review-row').classList.toggle('off', !c.checked))),
  });
}

/* ---------- Purchased -> pantry (explicit, optional) ---------- */
async function toPantryDialog(list) {
  const s = getState();
  const items = list.items.filter((i) => i.purchased && !i.addedToPantry);
  if (!items.length) return;
  await openDialog({
    title: 'Add purchased items to pantry', subtitle: 'Choose what to add and where it lives. Nothing changes until you confirm.', size: 'md',
    body: `<ul class="pick-list">${items.map((it, i) => `<li class="pp-row"><label><input type="checkbox" name="a${i}" checked><span><b>${esc(it.name)}</b><small>${it.quantity !== '' && it.quantity != null ? `${fmtQty(parseQty(it.quantity), it.unit)} ${esc(it.unit || '')}` : 'quantity: 1'}</small></span></label>
      ${select(`loc${i}`, s.settings.locations, locationFor(it.category), `aria-label="Storage for ${esc(it.name)}" class="input input-sm"`)}</li>`).join('')}</ul>`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Add to pantry', kind: 'primary', icon: 'jar',
      onClick: (dlg) => {
        const f = formData(dlg);
        let n = 0;
        update((st) => {
          const l = st.groceryLists.find((x) => x.id === list.id);
          items.forEach((it, i) => {
            if (!f[`a${i}`]) return;
            const q = parseQty(it.quantity) ?? 1;
            const ex = st.pantry.find((p) => normName(p.name) === normName(it.name) && convert(1, it.unit, p.unit) !== null);
            if (ex && parseQty(ex.quantity) !== null) ex.quantity = round2(parseQty(ex.quantity) + convert(q, it.unit, ex.unit));
            else st.pantry.push({ id: uid('pt'), name: it.name, quantity: q, unit: it.unit || '', location: f[`loc${i}`], expiryDate: '', category: it.category, lowStockThreshold: '', notes: '', createdAt: today() });
            l.items.find((x) => x.id === it.id).addedToPantry = true;
            n++;
          });
        });
        toast(`Added ${pluralize(n, 'item')} to your pantry`, { kind: 'success', action: { label: 'View pantry', onClick: () => navigate('#/pantry') } });
      },
    }],
  });
}
