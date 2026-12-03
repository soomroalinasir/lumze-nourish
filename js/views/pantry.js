// Pantry tracker
import { getState, update, logActivity } from '../store.js';
import { icon, illo } from '../icons.js';
import { esc, fmtDate, parseQty, fmtQty, pluralize, by, today, uid } from '../util.js';
import { openDialog, field, input, formData, showErr, toast, emptyState, navigate, popMenu } from '../ui.js';
import { pantryDialog, confirmDelete } from '../dialogs.js';
import { pantryStatus } from '../domain.js';
import { statusIcon } from './today.js';

const ui = { view: 'all', loc: '', q: '' };
const LOC_ICON = { Fridge: '🧊', Freezer: '❄️', Cupboard: '🗄️', Counter: '🧺' };

export function render(root, route) {
  const s = getState();
  if (route.query.view) { ui.view = route.query.view; history.replaceState(null, '', '#/pantry'); }
  const all = s.pantry;
  const withSt = all.map((p) => ({ p, st: pantryStatus(p) }));
  const soonN = withSt.filter((x) => x.st.some((y) => y.kind === 'soon' || y.kind === 'past')).length;
  const lowN = withSt.filter((x) => x.st.some((y) => y.kind === 'low')).length;
  const locs = [...new Set([...s.settings.locations, ...all.map((p) => p.location).filter(Boolean)])];

  root.innerHTML = `
  <header class="page-head">
    <div><h1 class="h1">Pantry</h1><p class="page-sub">What you already have at home — so you buy less and use more.</p></div>
    <div class="head-actions"><button class="btn btn-primary" data-act="add">${icon('plus', 18)}<span>Add item</span></button></div>
  </header>
  ${all.length ? `
  <div class="loc-tiles">
    ${locs.map((l) => { const n = all.filter((p) => p.location === l).length; return `<button class="loc-tile ${ui.loc === l ? 'on' : ''}" data-loc="${esc(l)}" aria-pressed="${ui.loc === l}"><span class="loc-emoji" aria-hidden="true">${LOC_ICON[l] || '📦'}</span><b>${n}</b><span>${esc(l)}</span></button>`; }).join('')}
  </div>
  <div class="toolbar">
    <div class="seg" role="tablist" aria-label="Pantry view">
      <button role="tab" aria-selected="${ui.view === 'all'}" class="${ui.view === 'all' ? 'on' : ''}" data-view="all">All <span class="count">${all.length}</span></button>
      <button role="tab" aria-selected="${ui.view === 'soon'}" class="${ui.view === 'soon' ? 'on' : ''}" data-view="soon">${icon('clock', 15)} Use soon <span class="count">${soonN}</span></button>
      <button role="tab" aria-selected="${ui.view === 'low'}" class="${ui.view === 'low' ? 'on' : ''}" data-view="low">${icon('battery', 15)} Running low <span class="count">${lowN}</span></button>
    </div>
    <label class="search"><span class="sr-only">Search pantry</span>${icon('search', 18)}<input class="input" type="search" id="pq" data-fk="pq" placeholder="Search pantry…" value="${esc(ui.q)}"></label>
  </div>
  <div id="plist"></div>
  <p class="muted tiny">${icon('info', 14)} “Use soon” reminders are based only on the dates you enter. Always check food yourself — Nourish can’t tell whether food is safe to eat.</p>`
    : emptyState(illo.jar, 'Your pantry is empty', 'Add a few things you have at home. You’ll get gentle reminders to use them, and grocery lists will skip them.', `<button class="btn btn-primary" data-act="add">${icon('plus', 18)}<span>Add first item</span></button>`)}`;

  const drawList = () => {
    const el = root.querySelector('#plist');
    if (!el) return;
    const q = ui.q.trim().toLowerCase();
    let rows = withSt.filter(({ p, st }) => {
      if (ui.loc && p.location !== ui.loc) return false;
      if (ui.view === 'soon' && !st.some((y) => y.kind === 'soon' || y.kind === 'past')) return false;
      if (ui.view === 'low' && !st.some((y) => y.kind === 'low')) return false;
      if (q && !`${p.name} ${p.category} ${p.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
    rows = ui.view === 'soon' ? rows.sort(by((x) => x.p.expiryDate || '9999')) : rows.sort(by((x) => `${x.st.length ? 0 : 1}${x.p.name.toLowerCase()}`));
    el.innerHTML = rows.length ? `<ul class="pantry-list">${rows.map(({ p, st }) => `
      <li class="p-item ${st.length ? `has-${st[0].kind}` : ''}">
        <button class="p-main" data-edit="${p.id}" data-fk="p-${p.id}">
          <span class="p-name">${esc(p.name)}</span>
          <span class="p-meta">${LOC_ICON[p.location] || '📦'} ${esc(p.location || '')}${p.category ? ` · ${esc(p.category)}` : ''}${p.expiryDate ? ` · date ${fmtDate(p.expiryDate)}` : ''}</span>
        </button>
        <span class="p-qty">${p.quantity !== '' && p.quantity != null ? `${fmtQty(parseQty(p.quantity), p.unit)} <small>${esc(p.unit || '')}</small>` : ''}</span>
        <span class="p-pills">${st.map((x) => `<span class="pill pill-${x.kind}">${statusIcon(x.kind)}${esc(x.label)}</span>`).join('')}</span>
        <span class="p-actions">
          <button class="btn btn-soft btn-sm" data-use="${p.id}">${icon('check', 16)}<span>Used</span></button>
          <button class="icon-btn" data-menu="${p.id}" aria-label="More for ${esc(p.name)}" aria-haspopup="menu">${icon('more', 18)}</button>
        </span>
      </li>`).join('')}</ul>`
      : `<div class="empty small-empty"><p>${ui.view === 'soon' ? 'Nothing is close to the dates you entered. 🌿' : ui.view === 'low' ? 'Nothing is running low.' : 'No items match.'}</p></div>`;
  };
  drawList();

  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'add') return pantryDialog(null, ui.loc ? { location: ui.loc } : {});
    if (b.dataset.view) { ui.view = b.dataset.view; return navigate('#/pantry'); }
    if (b.dataset.loc !== undefined) { ui.loc = ui.loc === b.dataset.loc ? '' : b.dataset.loc; return navigate('#/pantry'); }
    const item = (id) => getState().pantry.find((p) => p.id === id);
    if (b.dataset.edit) return pantryDialog(item(b.dataset.edit));
    if (b.dataset.use) return useDialog(item(b.dataset.use));
    if (b.dataset.menu) {
      const p = item(b.dataset.menu);
      popMenu(b, [
        { label: 'Edit', icon: 'edit', onClick: () => pantryDialog(p) },
        { label: 'Used some / all', icon: 'check', onClick: () => useDialog(p) },
        { label: 'Add to grocery list', icon: 'basket', onClick: () => { update((st) => { const l = st.groceryLists.find((x) => x.id === st.activeListId) || st.groceryLists[0]; l.items.push({ id: uid('gi'), name: p.name, quantity: '', unit: p.unit || '', category: p.category || 'Other', estimatedCost: '', notes: '', purchased: false }); }); toast(`${p.name} added to your list`, { kind: 'success' }); } },
        { label: 'Discarded (didn’t get used)', icon: 'leaf', onClick: () => discard(p) },
        '-',
        { label: 'Delete record', icon: 'trash', danger: true, onClick: () => confirmDelete(`“${p.name}”`, () => update((st) => { st.pantry = st.pantry.filter((x) => x.id !== p.id); })) },
      ]);
    }
  };
  const onInput = (e) => { if (e.target.id === 'pq') { ui.q = e.target.value; drawList(); } };
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  return () => { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); };
}

async function useDialog(p) {
  const q = parseQty(p.quantity);
  await openDialog({
    title: `Used ${p.name}`, size: 'sm',
    body: q !== null && q > 0 ? `
      <p class="muted">You have <b>${fmtQty(q, p.unit)} ${esc(p.unit || '')}</b>.</p>
      ${field('How much did you use?', input('amt', q <= 1 ? q : 1, 'inputmode="decimal" autofocus'), { hint: 'Using it all removes it from the pantry.' })}
      <div class="chip-row"><button type="button" class="chip chip-sm" data-amt="${q}">All of it</button>${q > 1 ? `<button type="button" class="chip chip-sm" data-amt="1">1</button>` : ''}${q >= 2 ? `<button type="button" class="chip chip-sm" data-amt="${q / 2}">Half</button>` : ''}</div>`
      : '<p>Mark this item as used up and remove it from your pantry?</p>',
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Save', kind: 'primary',
      onClick: (dlg) => {
        let amt = q;
        if (q !== null && q > 0) {
          amt = parseQty(formData(dlg).amt);
          if (amt === null || amt <= 0) return showErr(dlg, 'Please enter how much you used.'), false;
        }
        const rest = q !== null ? Math.max(0, Math.round((q - amt) * 100) / 100) : 0;
        update((st) => {
          logActivity(st, 'pantry_used', p.id, 1);
          if (rest <= 0) st.pantry = st.pantry.filter((x) => x.id !== p.id);
          else st.pantry.find((x) => x.id === p.id).quantity = rest;
        });
        toast(rest <= 0 ? `${p.name} used up and removed` : `${fmtQty(rest, p.unit)} ${p.unit || ''} ${p.name} left`, { kind: 'success' });
      },
    }],
    onOpen: (dlg) => dlg.querySelectorAll('[data-amt]').forEach((b) => b.addEventListener('click', () => { dlg.querySelector('[name=amt]').value = b.dataset.amt; })),
  });
}

function discard(p) {
  update((st) => { logActivity(st, 'pantry_discarded', p.id, 1); st.pantry = st.pantry.filter((x) => x.id !== p.id); });
  toast(`${p.name} recorded as discarded. No judgement — it helps you see patterns.`, {
    action: { label: 'Undo', onClick: () => update((st) => { st.pantry.push(p); st.activity = st.activity.filter((a) => !(a.eventType === 'pantry_discarded' && a.relatedRecordId === p.id)); }) },
  });
}

export const _today = today;
