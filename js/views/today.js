// Today dashboard
import { getState, mealTypeById, activeList, update } from '../store.js';
import { setPurchased } from './grocery.js';
import { icon, illo } from '../icons.js';
import { esc, today, greeting, fmtDate, dayName, weekDays, startOfWeek, relDay, pluralize } from '../util.js';
import { mealsOn, useSoonItems, lowStockItems, pantryStatus } from '../domain.js';
import { mealDialog, toggleMealDone, groceryItemDialog, pantryDialog } from '../dialogs.js';
import { columnChart, ring } from '../charts.js';
import { navigate, emptyState } from '../ui.js';

export function render(root) {
  const s = getState();
  const t = today();
  const meals = mealsOn(t);
  const types = s.settings.mealTypes;
  const ws = startOfWeek(t, s.settings.weekStart);
  const days = weekDays(ws);
  const wk = days.map((d) => mealsOn(d));
  const planned = wk.reduce((a, d) => a + d.length, 0);
  const done = wk.reduce((a, d) => a + d.filter((m) => m.status === 'done').length, 0);
  const list = activeList();
  const outstanding = list.items.filter((i) => !i.purchased);
  const soon = useSoonItems();
  const low = lowStockItems().filter((p) => !soon.includes(p));
  const sessions = s.prepSessions.filter((p) => p.status !== 'done');
  const name = s.settings.userName;

  const slot = (type) => {
    const ms = meals.filter((m) => m.mealType === type.id);
    const rows = ms.map((m) => `
      <li class="tmeal ${m.status === 'done' ? 'done' : ''}">
        <button class="check-btn" data-done="${m.id}" aria-pressed="${m.status === 'done'}" aria-label="${m.status === 'done' ? 'Mark as not done' : 'Mark as done'}: ${esc(m.title)}">${icon('check', 18)}</button>
        <button class="tmeal-main" data-edit="${m.id}">
          <span class="tmeal-title">${esc(m.title)}</span>
          <span class="tmeal-meta">${m.recipeId ? `${icon('book', 14)} Recipe · ` : ''}${m.servings} serving${m.servings == 1 ? '' : 's'}${m.label ? ` · ${esc(m.label)}` : ''}</span>
        </button>
      </li>`).join('');
    return `<div class="tslot">
      <div class="tslot-head"><span class="tslot-emoji" aria-hidden="true">${type.emoji}</span><span>${esc(type.name)}</span></div>
      ${rows ? `<ul class="tmeals">${rows}</ul>` : `<button class="slot-add" data-add="${type.id}">${icon('plus', 16)} Add ${esc(type.name.toLowerCase())}</button>`}
    </div>`;
  };

  const pantryRows = [...soon, ...low].slice(0, 6).map((p) => {
    const st = pantryStatus(p);
    return `<li class="mini-row"><span class="mini-main"><span class="mini-name">${esc(p.name)}</span><span class="mini-sub">${esc(p.location || '')}${p.expiryDate ? ` · date ${fmtDate(p.expiryDate)}` : ''}</span></span><span class="mini-pills">${st.map((x) => `<span class="pill pill-${x.kind}">${statusIcon(x.kind)}${esc(x.label)}</span>`).join('')}</span></li>`;
  }).join('');

  root.innerHTML = `
  <section class="hero">
    <div class="hero-text">
      <p class="eyebrow">${dayName(t)}, ${fmtDate(t, { year: true })}</p>
      <h1 class="h1">${greeting()}${name ? `, ${esc(name)}` : ''}</h1>
      <p class="hero-sub">${heroLine(meals, planned, done)}</p>
    </div>
    <div class="hero-art" aria-hidden="true">${illo.plate}</div>
  </section>

  <section class="quick" aria-label="Quick actions">
    <button class="qa qa-rose" data-qa="meal">${icon('calendar', 22)}<span>Add meal</span></button>
    <button class="qa qa-sage" data-qa="recipe">${icon('book', 22)}<span>Add recipe</span></button>
    <button class="qa qa-honey" data-qa="grocery">${icon('basket', 22)}<span>Add grocery item</span></button>
    <button class="qa qa-plum" data-qa="pantry">${icon('jar', 22)}<span>Add pantry item</span></button>
    <button class="qa qa-sky" data-qa="ideas">${icon('spark', 22)}<span>Help me choose</span></button>
  </section>

  <div class="dash">
    <section class="card dash-today" aria-labelledby="tm-h">
      <header class="card-head"><h2 id="tm-h" class="h3">Today’s meals</h2><a class="link" href="#/planner?view=day">Open day ${icon('chevR', 16)}</a></header>
      <div class="tslots">${types.map(slot).join('')}</div>
    </section>

    <section class="card dash-week" aria-labelledby="wk-h">
      <header class="card-head"><h2 id="wk-h" class="h3">This week at a glance</h2><a class="link" href="#/insights">Insights ${icon('chevR', 16)}</a></header>
      ${planned ? `
      <div class="week-sum">
        ${ring({ value: done, max: planned, size: 112, label: 'Meals done this week', sub: 'done' })}
        <div class="week-stats">
          <div class="stat"><b>${done}</b><span>meals done</span></div>
          <div class="stat"><b>${planned}</b><span>meals planned</span></div>
          <p class="muted small">Every meal counts — even cereal.</p>
        </div>
      </div>
      <ul class="legend"><li><span class="key" style="background:var(--s1)"></span>Planned</li><li><span class="key" style="background:var(--s2)"></span>Done</li></ul>
      <div class="viz-box" id="wkChart"></div>` : emptyState(illo.chart, 'Nothing planned this week yet', 'Add a meal or two and you’ll see your week fill up here.', `<a class="btn btn-soft" href="#/planner">${icon('calendar', 18)}<span>Open planner</span></a>`)}
    </section>

    <section class="card" aria-labelledby="ps-h">
      <header class="card-head"><h2 id="ps-h" class="h3">Use soon & running low</h2><a class="link" href="#/pantry?view=soon">Pantry ${icon('chevR', 16)}</a></header>
      ${pantryRows ? `<ul class="mini-list">${pantryRows}</ul><p class="muted tiny">Based only on the dates and amounts you entered.</p>`
        : emptyState(illo.jar, 'All calm in the pantry', s.pantry.length ? 'Nothing is close to the dates you entered, and nothing is running low.' : 'Add a few things you keep at home to get gentle “use soon” reminders.', `<button class="btn btn-soft" data-qa="pantry">${icon('plus', 18)}<span>Add pantry item</span></button>`)}
    </section>

    <section class="card" aria-labelledby="gl-h">
      <header class="card-head"><h2 id="gl-h" class="h3">Shopping list</h2><a class="link" href="#/grocery">${esc(list.name)} ${icon('chevR', 16)}</a></header>
      ${outstanding.length ? `
        <p class="big-count"><b>${outstanding.length}</b> ${outstanding.length === 1 ? 'item' : 'items'} still to get</p>
        <ul class="mini-checks">${outstanding.slice(0, 5).map((i) => `<li><label><input type="checkbox" data-buy="${i.id}"><span>${esc(i.name)}</span>${i.quantity !== '' && i.quantity !== null ? `<small>${esc(i.quantity)} ${esc(i.unit || '')}</small>` : ''}</label></li>`).join('')}</ul>
        ${outstanding.length > 5 ? `<a class="link" href="#/grocery">+ ${outstanding.length - 5} more</a>` : ''}`
        : emptyState(illo.basket, 'Your list is clear', 'Build one from your meal plan in a single step.', `<a class="btn btn-soft" href="#/grocery?generate=1">${icon('sparkles', 18)}<span>Build from plan</span></a>`)}
    </section>

    <section class="card" aria-labelledby="mp-h">
      <header class="card-head"><h2 id="mp-h" class="h3">Meal prep</h2><a class="link" href="#/prep">All sessions ${icon('chevR', 16)}</a></header>
      ${sessions.length ? `<ul class="prep-mini">${sessions.slice(0, 3).map((p) => {
        const d = p.tasks.filter((x) => x.done).length;
        const next = p.tasks.find((x) => !x.done);
        return `<li><a href="#/prep/${p.id}" class="prep-mini-row">
          <span class="prep-mini-title">${esc(p.title)}</span>
          <span class="bar-line"><span style="width:${p.tasks.length ? (d / p.tasks.length) * 100 : 0}%"></span></span>
          <span class="mini-sub">${d} of ${pluralize(p.tasks.length, 'step')} done${next ? ` · Next: ${esc(next.text)}` : ''}${p.date ? ` · ${relDay(p.date)}` : ''}</span></a></li>`;
      }).join('')}</ul>`
        : emptyState(illo.checklist, 'No prep sessions', 'Break cooking into small, tickable steps when you’re ready.', `<a class="btn btn-soft" href="#/prep?new=1">${icon('plus', 18)}<span>New prep session</span></a>`)}
    </section>
  </div>
  <p class="disclaimer">${icon('info', 14)} Nourish is an organizing tool. It doesn’t give medical, nutritional or food-safety advice.</p>`;

  if (planned) {
    const short = days.map((d) => (d === t ? 'Today' : dayName(d, true)));
    columnChart(root.querySelector('#wkChart'), {
      categories: short,
      series: [
        { name: 'Planned', values: wk.map((d) => d.length) },
        { name: 'Done', values: wk.map((d) => d.filter((m) => m.status === 'done').length) },
      ],
      height: 190, yLabel: 'Meals', highlight: days.indexOf(t), fmt: (v) => String(v),
    });
  }

  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  return () => { root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); };

  function onClick(e) {
    const b = e.target.closest('button,[data-qa]');
    if (!b) return;
    if (b.dataset.done) return toggleMealDone(b.dataset.done);
    if (b.dataset.edit) return mealDialog({ meal: getState().meals.find((m) => m.id === b.dataset.edit) });
    if (b.dataset.add) return mealDialog({ date: t, mealType: b.dataset.add });
    const qa = b.dataset.qa;
    if (qa === 'meal') mealDialog({ date: t, mealType: nextMealType() });
    if (qa === 'recipe') navigate('#/recipes?new=1');
    if (qa === 'grocery') groceryItemDialog(activeList().id);
    if (qa === 'pantry') pantryDialog();
    if (qa === 'ideas') navigate('#/ideas');
  }
  function onChange(e) {
    const id = e.target.dataset.buy;
    if (!id) return;
    update((st) => {
      const l = st.groceryLists.find((x) => x.id === st.activeListId) || st.groceryLists[0];
      const it = l.items.find((x) => x.id === id);
      if (it) setPurchased(st, it, e.target.checked);
    });
  }
}

function statusIcon(kind) {
  return kind === 'low' ? icon('battery', 14) : kind === 'past' ? icon('alert', 14) : icon('clock', 14);
}
export { statusIcon };

function nextMealType() {
  const h = new Date().getHours();
  const ids = getState().settings.mealTypes.map((t) => t.id);
  const want = h < 10 ? 'breakfast' : h < 15 ? 'lunch' : 'dinner';
  return ids.includes(want) ? want : ids[0];
}

function heroLine(meals, planned, done) {
  const left = meals.filter((m) => m.status !== 'done');
  if (!meals.length) return 'Nothing planned for today — that’s okay. Add one meal, or let us suggest something easy.';
  if (!left.length) return 'Everything for today is ticked off. Lovely work — rest easy.';
  const next = left[0];
  return `Next up: <b>${esc(next.title)}</b> for ${esc(mealTypeById(next.mealType).name.toLowerCase())}. ${planned ? `${done} of ${planned} meals done this week.` : ''}`;
}
