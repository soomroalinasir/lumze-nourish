// Insights — simple summaries computed from the user's own stored records
import { getState, recipeById } from '../store.js';
import { icon, illo } from '../icons.js';
import { esc, today, addDays, startOfWeek, fmtDate, money, pluralize } from '../util.js';
import { columnChart, areaChart, donutChart, hBars, chartCard, bindTableToggles, SERIES } from '../charts.js';
import { navigate, emptyState } from '../ui.js';

let range = 8;

export function render(root) {
  const s = getState();
  const cur = s.settings.currency;
  const t = today();
  const thisWeek = startOfWeek(t, s.settings.weekStart);
  const weeks = Array.from({ length: range }, (_, i) => addDays(thisWeek, (i - range + 1) * 7));
  const end = addDays(thisWeek, 6);
  const start = weeks[0];
  const labels = weeks.map((w) => (w === thisWeek ? 'This wk' : fmtDate(w)));
  const wIdx = (date) => {
    if (date < start || date > end) return -1;
    return Math.floor((new Date(date) - new Date(start)) / (7 * 86400000));
  };
  const perWeek = (rows, f = () => 1) => {
    const out = weeks.map(() => 0);
    rows.forEach((r) => { const i = wIdx(r.date); if (i >= 0) out[i] += Number(f(r)) || 0; });
    return out.map((v) => Math.round(v * 100) / 100);
  };
  const meals = s.meals.filter((m) => m.date >= start && m.date <= end);
  const pastMeals = meals.filter((m) => m.date <= t);
  const act = (type) => s.activity.filter((a) => a.eventType === type && a.date >= start && a.date <= end);
  const planned = perWeek(meals);
  const completed = perWeek(meals.filter((m) => m.status === 'done'));
  const spend = perWeek(act('grocery_spend'), (a) => a.value);
  const used = perWeek(act('pantry_used'));
  const wasted = perWeek(act('pantry_discarded'));
  const prepDone = perWeek(act('prep_task_done'));

  const totPlanned = meals.length;
  const totDone = meals.filter((m) => m.status === 'done').length;
  const pastDone = pastMeals.filter((m) => m.status === 'done').length;
  const totSpend = spend.reduce((a, b) => a + b, 0);
  const spendWeeks = spend.filter((v) => v > 0).length;
  const totUsed = used.reduce((a, b) => a + b, 0);
  const totWaste = wasted.reduce((a, b) => a + b, 0);
  const totPrep = prepDone.reduce((a, b) => a + b, 0);

  const typeItems = s.settings.mealTypes.map((ty, i) => ({ label: `${ty.emoji} ${ty.name}`, value: meals.filter((m) => m.mealType === ty.id).length, color: SERIES[i % SERIES.length] })).filter((x) => x.value > 0);
  const counts = {};
  meals.forEach((m) => { if (m.recipeId && recipeById(m.recipeId)) counts[m.recipeId] = (counts[m.recipeId] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => ({ label: recipeById(id).title, emoji: recipeById(id).emoji, value: n }));

  const hasAny = totPlanned || totSpend || totUsed || totWaste || totPrep;
  const rangeLabel = `${fmtDate(start)} – ${fmtDate(end)}`;
  const tile = (ic, cls, value, label, sub) => `<div class="kpi ${cls}"><span class="kpi-ic">${icon(ic, 20)}</span><span class="kpi-val">${value}</span><span class="kpi-label">${label}</span>${sub ? `<span class="kpi-sub">${sub}</span>` : ''}</div>`;
  const noData = (txt) => `<div class="chart-empty">${icon('info', 18)}<p>${txt}</p></div>`;

  root.innerHTML = `
  <header class="page-head">
    <div><h1 class="h1">Insights</h1><p class="page-sub">A gentle look back at your own records — no scores, no streaks.</p></div>
    <div class="seg" role="radiogroup" aria-label="Time range">${[4, 8, 12].map((n) => `<button role="radio" aria-checked="${range === n}" class="${range === n ? 'on' : ''}" data-range="${n}">${n} weeks</button>`).join('')}</div>
  </header>
  <p class="muted small range-note">${icon('calendar', 14)} Showing ${rangeLabel}. Every number below is counted from records you entered on this device.</p>
  ${!hasAny ? emptyState(illo.chart, 'Not enough to show yet', 'Plan a few meals, tick some off, and record grocery costs — your charts will appear here as you go.', `<button class="btn btn-primary" data-go="#/planner">${icon('calendar', 18)}<span>Open planner</span></button>`) : `
  <section class="kpis" aria-label="Summary">
    ${tile('calendar', 'k-rose', totPlanned, 'Meals planned', `${(totPlanned / range).toFixed(1)} per week`)}
    ${tile('check', 'k-sky', totDone, 'Meals done', pastMeals.length ? `${Math.round((pastDone / pastMeals.length) * 100)}% of meals up to today` : '')}
    ${tile('bag', 'k-honey', money(totSpend, cur), 'Grocery spend recorded', spendWeeks ? `about ${money(totSpend / spendWeeks, cur)} a week` : 'add costs to list items')}
    ${tile('checklist', 'k-plum', totPrep, 'Prep steps done', '')}
    ${tile('jar', 'k-sage', totUsed, 'Pantry items used', totWaste ? `${totWaste} discarded` : 'none discarded')}
  </section>

  <div class="chart-grid">
    ${chartCard({ id: 'cMeals', cls: 'span-2', title: 'Meals planned vs. done, by week', subtitle: 'Each pair of columns is one week. The left column is what you planned; the right is what you ticked off as eaten.', legend: [{ name: 'Planned' }, { name: 'Done' }], table: { cols: ['Week of', 'Planned', 'Done'], rows: weeks.map((w, i) => [fmtDate(w), planned[i], completed[i]]) } })}
    ${chartCard({ id: 'cTypes', title: 'Meals by type', subtitle: 'How your planned meals split across the day. Hover or tap a slice for details.', table: { cols: ['Meal type', 'Meals', 'Share'], rows: typeItems.map((x) => [x.label, x.value, `${Math.round((x.value / (totPlanned || 1)) * 100)}%`]) } })}
    ${chartCard({ id: 'cTop', title: 'Most-planned recipes', subtitle: 'Saved recipes you put on the plan most often in this period. Bar length = times planned.', table: { cols: ['Recipe', 'Times planned'], rows: top.map((x) => [x.label, x.value]) } })}
    ${chartCard({ id: 'cSpend', cls: 'span-2', title: `Grocery spending recorded, by week (${cur})`, subtitle: 'Sum of estimated costs on list items you ticked off. The dotted line is your weekly average.', table: { cols: ['Week of', `Spend (${cur})`], rows: weeks.map((w, i) => [fmtDate(w), spend[i].toFixed(2)]) } })}
    ${chartCard({ id: 'cPantry', title: 'Pantry items: used vs. discarded', subtitle: 'Each column is one week. Discards are recorded only when you choose “Discarded”.', legend: [{ name: 'Used', color: 'var(--s2)' }, { name: 'Discarded', color: 'var(--s3)' }], table: { cols: ['Week of', 'Used', 'Discarded'], rows: weeks.map((w, i) => [fmtDate(w), used[i], wasted[i]]) } })}
    ${chartCard({ id: 'cPrep', title: 'Meal-prep steps completed', subtitle: 'Steps you ticked off in prep sessions, per week. Hover to see each week.', table: { cols: ['Week of', 'Steps done'], rows: weeks.map((w, i) => [fmtDate(w), prepDone[i]]) } })}
  </div>
  <p class="muted tiny">${icon('info', 14)} Insights describe your own planning activity. They aren’t health, diet or nutrition measures.</p>`}`;

  if (hasAny) {
    const q = (id) => root.querySelector(`#${id}`);
    if (totPlanned) columnChart(q('cMeals'), { categories: labels, series: [{ name: 'Planned', values: planned }, { name: 'Done', values: completed }], yLabel: 'Meals', highlight: weeks.length - 1, height: 260 });
    else q('cMeals').innerHTML = noData('No meals planned in this period yet.');
    if (typeItems.length) donutChart(q('cTypes'), { items: typeItems, centerLabel: 'Meals planned', size: 210 });
    else q('cTypes').innerHTML = noData('Meal types appear once you plan meals.');
    if (top.length) hBars(q('cTop'), { items: top, color: 'var(--s1)', unit: 'times' });
    else q('cTop').innerHTML = noData('Link planned meals to saved recipes to see which ones you lean on.');
    if (totSpend) columnChart(q('cSpend'), { categories: labels, series: [{ name: 'Spend', values: spend, color: 'var(--s3)' }], yLabel: `Spend (${cur})`, fmt: (v) => money(v, cur), avg: spendWeeks ? totSpend / spendWeeks : null, highlight: weeks.length - 1, height: 250 });
    else q('cSpend').innerHTML = noData('Add an estimated cost to grocery items, then tick them off — spending will show here.');
    if (totUsed || totWaste) columnChart(q('cPantry'), { categories: labels, series: [{ name: 'Used', values: used, color: 'var(--s2)' }, { name: 'Discarded', values: wasted, color: 'var(--s3)' }], stacked: true, yLabel: 'Items', height: 230 });
    else q('cPantry').innerHTML = noData('Use “Used” or “Discarded” on pantry items to see patterns here.');
    if (totPrep) areaChart(q('cPrep'), { categories: labels, values: prepDone, name: 'Steps done', color: 'var(--s4)', yLabel: 'Steps', height: 230 });
    else q('cPrep').innerHTML = noData('Tick off steps in a prep session to see them here.');
    bindTableToggles(root);
  }

  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.range) { range = Number(b.dataset.range); navigate('#/insights'); }
    if (b.dataset.go) navigate(b.dataset.go);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

export const _p = pluralize;
export const _e = esc;
