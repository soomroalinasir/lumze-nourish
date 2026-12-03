// Meal decision helper — organizational prompts, not nutrition advice
import { getState, update, mealTypeById } from '../store.js';
import { icon, illo } from '../icons.js';
import { esc, normName, today, addDays, artFor } from '../util.js';
import { IDEAS } from '../sample.js';
import { mealDialog } from '../dialogs.js';
import { navigate, toast } from '../ui.js';
import { useSoonItems } from '../domain.js';

const ui = { time: 20, energy: 'low', type: '', usePantry: true, seed: 1, surprise: null, dismissed: new Set() };

function candidates() {
  const s = getState();
  const pantryNames = new Set(s.pantry.map((p) => normName(p.name)));
  const soon = new Set(useSoonItems().map((p) => normName(p.name)));
  const recent = s.meals.filter((m) => m.status === 'done' && m.date >= addDays(today(), -2) && m.date <= today() && ['dinner', 'lunch'].includes(m.mealType) && m.label !== 'Eat out');
  const typeId = ui.type;
  const out = [];
  for (const r of s.recipes) {
    const mins = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
    const names = r.ingredients.map((g) => normName(g.name));
    const have = names.filter((n) => pantryNames.has(n)).length;
    const noCook = (r.tags || []).includes('no-cook') || !Number(r.cookTime);
    out.push({
      kind: 'recipe', id: r.id, title: r.title, emoji: r.emoji || '🍽️', minutes: mins || 15, favorite: !!r.favorite, noCook,
      match: names.length ? have / names.length : 0, have, total: names.length, usesSoon: names.some((n) => soon.has(n)),
      types: guessTypes(r), image: r.image,
    });
  }
  for (const i of IDEAS) {
    const keys = i.keys.map(normName);
    const have = keys.filter((k) => pantryNames.has(k)).length;
    out.push({ kind: 'idea', id: `idea:${i.title}`, title: i.title, emoji: i.emoji, minutes: i.minutes, energy: i.energy, noCook: i.noCook, types: i.types, match: have / keys.length, have, total: keys.length, usesSoon: keys.some((k) => soon.has(k)) });
  }
  for (const m of recent) {
    out.push({ kind: 'leftover', id: `left:${m.id}`, title: `Leftovers: ${m.title}`, emoji: '🥡', minutes: 5, energy: 'low', noCook: false, types: ['lunch', 'dinner'], match: 1, have: 0, total: 0, from: m });
  }
  return out.filter((c) => !ui.dismissed.has(c.id))
    .filter((c) => (ui.time ? c.minutes <= ui.time : true))
    .filter((c) => (typeId ? c.types.includes(typeId) : true))
    .filter((c) => (ui.energy === 'low' ? c.minutes <= 20 || c.noCook : ui.energy === 'medium' ? c.minutes <= 45 : true));
}

function guessTypes(r) {
  const c = (r.category || '').toLowerCase();
  if (c.includes('breakfast')) return ['breakfast', 'snack'];
  if (c.includes('snack') || c.includes('dessert')) return ['snack'];
  return ['lunch', 'dinner'];
}

function score(c) {
  let sc = 0;
  if (ui.usePantry) sc += c.match * 3 + (c.usesSoon ? 2 : 0);
  if (c.kind === 'recipe') sc += 1.2 + (c.favorite ? 1.5 : 0);
  if (c.kind === 'leftover') sc += 2.5;
  if (ui.energy === 'low') sc += (c.noCook ? 1.5 : 0) + (20 - Math.min(20, c.minutes)) / 10;
  // gentle variety
  let h = 0; for (const ch of c.id + ui.seed) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return sc + (h % 1000) / 450;
}

function reasons(c) {
  const out = [];
  if (c.kind === 'leftover') out.push('Already cooked');
  if (c.minutes) out.push(`${c.minutes} min`);
  if (c.noCook) out.push('No cooking');
  if (c.favorite) out.push('A favourite');
  if (ui.usePantry && c.total && c.have) out.push(`${c.have}/${c.total} ingredients at home`);
  if (ui.usePantry && c.usesSoon) out.push('Uses something to use soon');
  return out;
}

export function render(root) {
  const s = getState();
  const types = s.settings.mealTypes;
  const list = candidates().map((c) => ({ c, sc: score(c) })).sort((a, b) => b.sc - a.sc).slice(0, 6).map((x) => x.c);
  const surprise = ui.surprise && list.find((x) => x.id === ui.surprise) || (ui.surprise ? candidates().find((x) => x.id === ui.surprise) : null);

  root.innerHTML = `
  <header class="page-head">
    <div><h1 class="h1">Meal Ideas</h1><p class="page-sub">Not sure what to eat? Tell us how you’re doing and we’ll narrow it down.</p></div>
  </header>
  <section class="card ideas-panel" aria-label="What fits right now">
    <div class="q-block"><h2 class="q-label">${icon('clock', 18)} How much time?</h2>
      <div class="chip-row" role="radiogroup">${[[10, '10 min'], [20, '20 min'], [45, '45 min'], [0, 'Any']].map(([v, l]) => `<button role="radio" aria-checked="${ui.time === v}" class="chip ${ui.time === v ? 'on' : ''}" data-time="${v}">${l}</button>`).join('')}</div></div>
    <div class="q-block"><h2 class="q-label">${icon('bolt', 18)} Energy level</h2>
      <div class="chip-row energy" role="radiogroup">${[['low', '😴 Low'], ['medium', '🙂 Medium'], ['high', '⚡ High']].map(([v, l]) => `<button role="radio" aria-checked="${ui.energy === v}" class="chip ${ui.energy === v ? 'on' : ''}" data-energy="${v}">${l}</button>`).join('')}</div></div>
    <div class="q-block"><h2 class="q-label">${icon('bowl', 18)} Which meal?</h2>
      <div class="chip-row" role="radiogroup"><button role="radio" aria-checked="${!ui.type}" class="chip ${!ui.type ? 'on' : ''}" data-type="">Any</button>${types.map((t) => `<button role="radio" aria-checked="${ui.type === t.id}" class="chip ${ui.type === t.id ? 'on' : ''}" data-type="${t.id}">${t.emoji} ${esc(t.name)}</button>`).join('')}</div></div>
    <label class="switch-line"><input type="checkbox" id="usePantry" ${ui.usePantry ? 'checked' : ''} role="switch"><span class="switch" aria-hidden="true"></span><span><b>Prefer what I have at home</b><small>Uses your pantry list${s.pantry.length ? '' : ' (it’s empty right now)'}.</small></span></label>
    <div class="row-gap ideas-actions">
      <button class="btn btn-primary btn-lg" data-act="surprise">${icon('shuffle', 20)}<span>Surprise me</span></button>
      <button class="btn btn-soft" data-act="refresh">${icon('refresh', 18)}<span>Show different ideas</span></button>
    </div>
  </section>

  ${surprise ? `<section class="surprise card" aria-live="polite">
      <div class="surprise-art" style="--a:${artFor(surprise.title)[0]};--b:${artFor(surprise.title)[1]}"><span>${surprise.emoji}</span></div>
      <div><p class="eyebrow">How about…</p><h2 class="h2">${esc(surprise.title)}</h2>
        <p class="reasons">${reasons(surprise).map((r) => `<span class="tag">${esc(r)}</span>`).join('')}</p>
        <div class="row-gap">${actions(surprise)}</div></div>
    </section>` : ''}

  <h2 class="h3 section-title">${list.length ? 'Ideas that fit' : ''}</h2>
  ${list.length ? `<div class="idea-grid">${list.map(ideaCard).join('')}</div>`
    : `<div class="empty">${illo.bulb}<h3>Nothing fits those choices</h3><p>Try “Any” time, a different meal, or add a few recipes. Cereal counts as dinner too.</p><button class="btn btn-soft" data-act="reset">Reset choices</button></div>`}
  <p class="muted tiny">${icon('info', 14)} Ideas come from your saved recipes and Nourish’s built-in sample ideas (marked “Idea”). They’re prompts to help you decide, not nutritional or medical advice.</p>`;

  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.time !== undefined) ui.time = Number(b.dataset.time);
    else if (b.dataset.energy) ui.energy = b.dataset.energy;
    else if (b.dataset.type !== undefined) ui.type = b.dataset.type;
    else if (b.dataset.act === 'refresh') { ui.seed++; ui.surprise = null; }
    else if (b.dataset.act === 'reset') Object.assign(ui, { time: 0, energy: 'high', type: '' });
    else if (b.dataset.act === 'surprise') {
      const pool = candidates();
      if (!pool.length) return toast('Nothing fits right now — try widening your choices.');
      let pick; do { pick = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && pick.id === ui.surprise);
      ui.surprise = pick.id;
    } else if (b.dataset.dismiss) { ui.dismissed.add(b.dataset.dismiss); if (ui.surprise === b.dataset.dismiss) ui.surprise = null; }
    else if (b.dataset.plan) return planIt(b.dataset.plan);
    else if (b.dataset.open) return navigate(`#/recipes/${b.dataset.open}`);
    else return;
    navigate('#/ideas');
  };
  const onChange = (e) => { if (e.target.id === 'usePantry') { ui.usePantry = e.target.checked; navigate('#/ideas'); } };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  return () => { root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); };
}

function actions(c) {
  return `<button class="btn btn-primary btn-sm" data-plan="${esc(c.id)}">${icon('calendar', 16)}<span>Add to plan</span></button>
    ${c.kind === 'recipe' ? `<button class="btn btn-soft btn-sm" data-open="${c.id}">${icon('book', 16)}<span>Recipe</span></button>` : ''}
    <button class="btn btn-ghost btn-sm" data-dismiss="${esc(c.id)}" aria-label="Not this one: ${esc(c.title)}">${icon('x', 16)}<span>Not this</span></button>`;
}

function ideaCard(c) {
  const [a, b] = artFor(c.title);
  return `<article class="idea-card">
    <div class="idea-art" style="--a:${a};--b:${b}">${c.image ? `<img src="${c.image}" alt="">` : `<span>${c.emoji}</span>`}
      <span class="idea-kind kind-${c.kind}">${c.kind === 'recipe' ? 'Your recipe' : c.kind === 'leftover' ? 'Leftovers' : 'Idea'}</span></div>
    <div class="idea-body"><h3 class="h4">${esc(c.title)}</h3>
      <p class="reasons">${reasons(c).map((r) => `<span class="tag">${esc(r)}</span>`).join('')}</p>
      <div class="row-gap">${actions(c)}</div></div>
  </article>`;
}

function planIt(id) {
  const c = candidates().find((x) => x.id === id) || { title: id.replace(/^idea:|^left:/, ''), kind: 'idea' };
  const h = new Date().getHours();
  const mt = ui.type || (h < 10 ? 'breakfast' : h < 15 ? 'lunch' : 'dinner');
  if (c.kind === 'recipe') return mealDialog({ recipeId: c.id, title: c.title, mealType: mt });
  return mealDialog({ title: c.title, mealType: mealTypeById(mt).id }).then((r) => {
    if (r === 'save' && c.kind === 'leftover') update((st) => { const m = st.meals[st.meals.length - 1]; if (m && !m.label) m.label = 'Leftovers'; });
  });
}
