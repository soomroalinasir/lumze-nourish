// Recipe library — list, detail, editor, print
import { getState, update, recipeById, activeList } from '../store.js';
import { icon, illo } from '../icons.js';
import { esc, uid, today, parseQty, fmtQty, parseIngredientLine, artFor, by, pluralize } from '../util.js';
import { openDialog, field, input, select, textarea, formData, showErr, toast, emptyState, navigate, readImage, popMenu, isNative, copyText } from '../ui.js';
import { mealDialog, confirmDelete } from '../dialogs.js';
import { guessCategory, mergeIntoList } from '../domain.js';

const EMOJIS = ['🍲', '🥗', '🍝', '🍛', '🥘', '🍜', '🌯', '🥪', '🍳', '🥞', '🫐', '🍋', '🍅', '🥑', '🥕', '🍗', '🐟', '🍣', '🥦', '🍄', '🧀', '🍞', '🍕', '🌮', '🍰', '🍪', '🍎', '🥜', '🥤', '🍵'];
const ui = { q: '', fav: false, cat: '', tag: '', time: '' };

export function render(root, route) {
  if (route.params[0]) return renderDetail(root, route.params[0]);
  if (route.query.new) {
    history.replaceState(null, '', '#/recipes');
    setTimeout(() => recipeForm());
  }
  const s = getState();
  const all = s.recipes;
  const tags = [...new Set(all.flatMap((r) => r.tags || []))].sort();
  const cats = [...new Set([...s.settings.recipeCategories, ...all.map((r) => r.category).filter(Boolean)])];

  root.innerHTML = `
  <header class="page-head">
    <div><h1 class="h1">Recipe Library</h1><p class="page-sub">Your go-to meals in one calm place. Only a name is required.</p></div>
    <div class="head-actions"><button class="btn btn-primary" data-act="new">${icon('plus', 18)}<span>New recipe</span></button></div>
  </header>
  ${all.length ? `
  <div class="filters">
    <label class="search"><span class="sr-only">Search recipes</span>${icon('search', 18)}<input class="input" type="search" id="rq" data-fk="rq" placeholder="Search by name or ingredient…" value="${esc(ui.q)}"></label>
    <div class="filter-row">
      <button class="chip ${ui.fav ? 'on' : ''}" data-act="fav" aria-pressed="${ui.fav}">${icon('heart', 16)}<span>Favorites</span></button>
      <label class="chip-select"><span class="sr-only">Category</span><select id="rcat" data-fk="rcat"><option value="">All categories</option>${cats.map((c) => `<option ${ui.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="chip-select"><span class="sr-only">Tag</span><select id="rtag" data-fk="rtag"><option value="">All tags</option>${tags.map((c) => `<option ${ui.tag === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="chip-select"><span class="sr-only">Total time</span><select id="rtime" data-fk="rtime">${[['', 'Any time'], ['15', '15 min or less'], ['30', '30 min or less'], ['60', '1 hour or less']].map(([v, l]) => `<option value="${v}" ${ui.time === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
  </div>
  <p class="result-count muted small" aria-live="polite" id="rcount"></p>
  <div class="recipe-grid" id="rgrid"></div>`
    : emptyState(illo.book, 'Start your recipe library', 'Add a favourite meal — even “toast with eggs” counts. You can add ingredients later to build grocery lists automatically.', `<button class="btn btn-primary" data-act="new">${icon('plus', 18)}<span>Add your first recipe</span></button>`)}`;

  const grid = root.querySelector('#rgrid');
  const draw = () => {
    if (!grid) return;
    const q = ui.q.trim().toLowerCase();
    const list = all.filter((r) => {
      if (ui.fav && !r.favorite) return false;
      if (ui.cat && r.category !== ui.cat) return false;
      if (ui.tag && !(r.tags || []).includes(ui.tag)) return false;
      if (ui.time && (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0) > Number(ui.time)) return false;
      if (q) {
        const hay = `${r.title} ${(r.tags || []).join(' ')} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
        return q.split(/\s+/).every((w) => hay.includes(w));
      }
      return true;
    }).sort((a, b) => (b.favorite - a.favorite) || a.title.localeCompare(b.title));
    root.querySelector('#rcount').textContent = `${pluralize(list.length, 'recipe')}${list.length !== all.length ? ` of ${all.length}` : ''}`;
    grid.innerHTML = list.length ? list.map(card).join('') : `<div class="empty small-empty"><p>No recipes match. Try a different word or clear the filters.</p><button class="btn btn-soft" data-act="clear">Clear filters</button></div>`;
  };
  draw();

  const onInput = (e) => {
    if (e.target.id === 'rq') { ui.q = e.target.value; draw(); }
  };
  const onChange = (e) => {
    if (e.target.id === 'rcat') ui.cat = e.target.value;
    if (e.target.id === 'rtag') ui.tag = e.target.value;
    if (e.target.id === 'rtime') ui.time = e.target.value;
    draw();
  };
  const onClick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'new') return recipeForm();
    if (b.dataset.act === 'fav') { ui.fav = !ui.fav; b.classList.toggle('on', ui.fav); b.setAttribute('aria-pressed', ui.fav); return draw(); }
    if (b.dataset.act === 'clear') { Object.assign(ui, { q: '', fav: false, cat: '', tag: '', time: '' }); return navigate('#/recipes'); }
    if (b.dataset.heart) { e.preventDefault(); return update((st) => { const r = st.recipes.find((x) => x.id === b.dataset.heart); r.favorite = !r.favorite; }); }
  };
  root.addEventListener('input', onInput);
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  return () => { root.removeEventListener('input', onInput); root.removeEventListener('change', onChange); root.removeEventListener('click', onClick); };
}

export function recipeArt(r, cls = '') {
  if (r.image) return `<img class="r-img ${cls}" src="${r.image}" alt="" loading="lazy">`;
  const [a, b] = artFor(r.title);
  return `<div class="r-art ${cls}" style="--a:${a};--b:${b}" aria-hidden="true"><span>${r.emoji || '🍽️'}</span></div>`;
}

function card(r) {
  const total = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
  return `<article class="recipe-card">
    <div class="rc-media">${recipeArt(r)}
      <button class="heart ${r.favorite ? 'on' : ''}" data-heart="${r.id}" aria-pressed="${!!r.favorite}" aria-label="${r.favorite ? 'Remove from' : 'Add to'} favorites: ${esc(r.title)}">${icon('heart', 18)}</button>
    </div>
    <div class="rc-body">
      <h3 class="rc-title"><a class="rc-link" href="#/recipes/${r.id}" data-fk="rc-${r.id}">${esc(r.title)}</a></h3>
      <p class="rc-meta">${total ? `<span>${icon('clock', 14)} ${total} min</span>` : ''}<span>${icon('users', 14)} ${r.servings || 1}</span>${r.category ? `<span>${esc(r.category)}</span>` : ''}</p>
      ${(r.tags || []).length ? `<p class="rc-tags">${r.tags.slice(0, 3).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</p>` : ''}
    </div>
  </article>`;
}

/* ---------- Detail ---------- */
const scaleState = {};
function renderDetail(root, id) {
  const r = recipeById(id);
  if (!r) {
    root.innerHTML = emptyState(illo.book, 'Recipe not found', 'It may have been deleted.', `<a class="btn btn-soft" href="#/recipes">Back to recipes</a>`);
    return;
  }
  const base = Number(r.servings) || 1;
  const sv = scaleState[id] ?? base;
  const factor = sv / base;
  const total = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
  const steps = String(r.instructions || '').split('\n').map((x) => x.trim()).filter(Boolean);
  root.innerHTML = `
  <nav class="crumbs"><a href="#/recipes">${icon('chevL', 16)} Recipes</a></nav>
  <article class="recipe-detail print-area">
    <div class="rd-hero">
      <div class="rd-media">${recipeArt(r, 'rd-art')}</div>
      <div class="rd-info">
        ${r.category ? `<p class="eyebrow">${esc(r.category)}</p>` : ''}
        <h1 class="h1">${esc(r.title)} ${r.favorite ? `<span class="fav-mark" title="Favorite">${icon('heart', 22)}</span>` : ''}</h1>
        <div class="rd-stats">
          <div class="rd-stat">${icon('clock', 20)}<span><b>${r.prepTime || 0} min</b><small>Prep</small></span></div>
          <div class="rd-stat">${icon('timer', 20)}<span><b>${r.cookTime || 0} min</b><small>Cook</small></span></div>
          <div class="rd-stat">${icon('sun', 20)}<span><b>${total} min</b><small>Total</small></span></div>
        </div>
        ${(r.tags || []).length ? `<p class="rc-tags">${r.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</p>` : ''}
        <div class="rd-actions no-print">
          <button class="btn btn-primary" data-act="plan">${icon('calendar', 18)}<span>Add to plan</span></button>
          <button class="btn btn-soft" data-act="grocery">${icon('basket', 18)}<span>Ingredients to list</span></button>
          <button class="btn btn-soft" data-act="prep">${icon('checklist', 18)}<span>Prep steps</span></button>
          <button class="btn btn-ghost" data-act="more" aria-haspopup="menu">${icon('more', 18)}<span>More</span></button>
        </div>
      </div>
    </div>
    <div class="rd-body">
      <section class="card rd-ing">
        <header class="card-head"><h2 class="h3">Ingredients</h2>
          <div class="stepper sm no-print" aria-label="Servings">
            <button class="icon-btn" data-sv="-1" aria-label="Fewer servings">${icon('minus', 16)}</button>
            <span class="sv-val" aria-live="polite"><b>${fmtQty(sv)}</b> serving${sv == 1 ? '' : 's'}</span>
            <button class="icon-btn" data-sv="1" aria-label="More servings">${icon('plus', 16)}</button>
          </div>
          <span class="print-only">${fmtQty(sv)} servings</span>
        </header>
        ${factor !== 1 ? `<p class="scale-note no-print">${icon('info', 14)} Quantities scaled ×${Math.round(factor * 100) / 100} from the original ${base}. <button class="link-btn" data-sv="reset">Reset</button></p>` : ''}
        ${r.ingredients.length ? `<ul class="ing-list">${r.ingredients.map((g, i) => {
          const q = parseQty(g.quantity);
          return `<li><label><input type="checkbox" class="no-print"><span class="ing-q">${q !== null ? `${fmtQty(q * factor, g.unit)} ${esc(g.unit || '')}` : ''}</span><span class="ing-n">${esc(g.name)}</span></label></li>`;
        }).join('')}</ul>` : '<p class="muted">No ingredients added yet. Edit the recipe to add some.</p>'}
      </section>
      <section class="card rd-steps">
        <header class="card-head"><h2 class="h3">Method</h2></header>
        ${steps.length ? `<ol class="steps">${steps.map((st) => `<li><span>${esc(st)}</span></li>`).join('')}</ol>` : '<p class="muted">No steps yet.</p>'}
        ${r.notes ? `<div class="note-box"><h3 class="h4">Notes</h3><p>${esc(r.notes)}</p></div>` : ''}
      </section>
    </div>
    <p class="print-only print-foot">Printed from Lumze Nourish</p>
  </article>`;

  const onClick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.sv) {
      scaleState[id] = b.dataset.sv === 'reset' ? base : Math.max(0.5, sv + Number(b.dataset.sv) * (sv <= 1 && b.dataset.sv === '-1' ? 0.5 : 1));
      return navigate(`#/recipes/${id}`);
    }
    const a = b.dataset.act;
    if (a === 'plan') return mealDialog({ recipeId: r.id, title: r.title });
    if (a === 'prep') return navigate(`#/prep?new=1&recipe=${r.id}`);
    if (a === 'grocery') return addIngredientsToList(r, factor);
    if (a === 'more') {
      popMenu(b, [
        { label: 'Edit recipe', icon: 'edit', onClick: () => recipeForm(r) },
        { label: r.favorite ? 'Remove favorite' : 'Mark as favorite', icon: 'heart', onClick: () => update((st) => { const x = st.recipes.find((y) => y.id === r.id); x.favorite = !x.favorite; }) },
        { label: 'Duplicate', icon: 'copy', onClick: () => duplicate(r) },
        isNative()
          ? { label: 'Copy recipe text', icon: 'share', onClick: () => copyText(recipeText(r, factor)) }
          : { label: 'Print recipe', icon: 'print', onClick: () => window.print() },
        '-',
        { label: 'Delete recipe', icon: 'trash', danger: true, onClick: () => confirmDelete(`“${r.title}”`, () => { update((st) => { st.recipes = st.recipes.filter((x) => x.id !== r.id); st.meals.forEach((m) => { if (m.recipeId === r.id) m.recipeId = null; }); }); navigate('#/recipes'); toast('Recipe deleted'); }) },
      ]);
    }
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

function recipeText(r, factor) {
  const lines = [r.title, '', 'Ingredients:'];
  r.ingredients.forEach((g) => { const q = parseQty(g.quantity); lines.push(`- ${q !== null ? `${fmtQty(q * factor, g.unit)} ${g.unit || ''} ` : ''}${g.name}`.replace(/\s+/g, ' ')); });
  lines.push('', 'Method:');
  String(r.instructions || '').split('\n').filter((x) => x.trim()).forEach((x, i) => lines.push(`${i + 1}. ${x.trim()}`));
  if (r.notes) lines.push('', `Notes: ${r.notes}`);
  return lines.join('\n');
}

function duplicate(r) {
  const id = uid('rc');
  update((st) => st.recipes.push({ ...structuredClone(r), id, title: `${r.title} (copy)`, sample: false, favorite: false, createdAt: today() }));
  toast('Recipe duplicated', { kind: 'success' });
  navigate(`#/recipes/${id}`);
}

async function addIngredientsToList(r, factor) {
  if (!r.ingredients.length) return toast('This recipe has no ingredients yet.');
  const s = getState();
  await openDialog({
    title: 'Add ingredients to list', subtitle: esc(r.title), size: 'md',
    body: `<p class="muted small">Untick anything you already have.</p>
      <ul class="pick-list">${r.ingredients.map((g, i) => {
        const q = parseQty(g.quantity);
        const have = s.pantry.find((p) => p.name.toLowerCase().trim() === g.name.toLowerCase().trim());
        return `<li><label><input type="checkbox" name="i${i}" ${have ? '' : 'checked'}><span>${q !== null ? `<b>${fmtQty(q * factor, g.unit)} ${esc(g.unit || '')}</b> ` : ''}${esc(g.name)}</span>${have ? '<span class="pill pill-ok">In pantry</span>' : ''}</label></li>`;
      }).join('')}</ul>
      ${field('Add to list', select('list', s.groceryLists.map((l) => [l.id, l.name]), s.activeListId))}`,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: 'Add to list', kind: 'primary',
      onClick: (dlg) => {
        const f = formData(dlg);
        const items = r.ingredients.filter((_, i) => f[`i${i}`]).map((g) => ({ name: g.name, quantity: parseQty(g.quantity) === null ? null : parseQty(g.quantity) * factor, unit: g.unit, category: g.category || guessCategory(g.name), from: [r.title] }));
        if (!items.length) return showErr(dlg, 'Nothing selected.'), false;
        let res;
        update((st) => { res = mergeIntoList(st.groceryLists.find((l) => l.id === f.list), items, uid); st.activeListId = f.list; });
        toast(`Added ${res.added} item${res.added === 1 ? '' : 's'}${res.merged ? `, updated ${res.merged}` : ''}`, { kind: 'success', action: { label: 'View list', onClick: () => navigate('#/grocery') } });
      },
    }],
  });
}

/* ---------- Editor ---------- */
export async function recipeForm(recipe = null) {
  const s = getState();
  const isNew = !recipe;
  const r = recipe ? structuredClone(recipe) : { title: '', emoji: '🍲', image: null, category: '', tags: [], prepTime: '', cookTime: '', servings: 2, ingredients: [], instructions: '', notes: '', favorite: false };
  let image = r.image;
  const units = s.settings.units;
  const ingRow = (g = { quantity: '', unit: '', name: '', category: '' }) => `
    <div class="ing-row">
      <input class="input" data-k="quantity" value="${esc(g.quantity ?? '')}" placeholder="Qty" aria-label="Quantity" inputmode="decimal">
      <select class="input" data-k="unit" aria-label="Unit">${units.map((u) => `<option value="${esc(u)}" ${u === (g.unit || '') ? 'selected' : ''}>${esc(u || '—')}</option>`).join('')}${g.unit && !units.includes(g.unit) ? `<option selected>${esc(g.unit)}</option>` : ''}</select>
      <input class="input" data-k="name" value="${esc(g.name)}" placeholder="Ingredient" aria-label="Ingredient name">
      <button type="button" class="icon-btn xs" data-rm aria-label="Remove ingredient">${icon('x', 16)}</button>
    </div>`;
  const body = `
    <div class="rf-top">
      <div class="rf-media">
        <div class="rf-preview" id="rfPrev">${image ? `<img src="${image}" alt="">` : `<span class="rf-emoji">${r.emoji || '🍲'}</span>`}</div>
        <label class="btn btn-soft btn-sm file-btn">${icon('image', 16)}<span>${image ? 'Change photo' : 'Add photo'}</span><input type="file" accept="image/*" id="rfImg" hidden></label>
        <button type="button" class="link-btn" id="rfImgRm" ${image ? '' : 'hidden'}>Remove photo</button>
      </div>
      <div class="rf-fields">
        ${field('Recipe name', input('title', r.title, 'class="input input-lg" required placeholder="e.g. Cosy tomato pasta" autofocus'))}
        <div class="field"><span class="field-label">Icon <small>(used when there’s no photo)</small></span>
          <div class="emoji-pick" role="radiogroup" aria-label="Recipe icon">${EMOJIS.map((em) => `<button type="button" role="radio" aria-checked="${em === r.emoji}" class="${em === r.emoji ? 'on' : ''}" data-emoji="${em}">${em}</button>`).join('')}</div></div>
      </div>
    </div>
    <div class="grid-4">
      ${field('Prep (min)', input('prepTime', r.prepTime, 'type="number" min="0" inputmode="numeric"'))}
      ${field('Cook (min)', input('cookTime', r.cookTime, 'type="number" min="0" inputmode="numeric"'))}
      ${field('Servings', input('servings', r.servings, 'type="number" min="1" step="1" inputmode="numeric"'))}
      ${field('Category', select('category', [['', 'None'], ...s.settings.recipeCategories], r.category))}
    </div>
    ${field('Tags <small>(comma separated)</small>', input('tags', (r.tags || []).join(', '), 'placeholder="quick, no-cook, family"'))}
    <fieldset class="fs"><legend>Ingredients</legend>
      <div id="ingRows">${(r.ingredients.length ? r.ingredients : [undefined, undefined]).map((g) => ingRow(g)).join('')}</div>
      <div class="row-gap">
        <button type="button" class="btn btn-soft btn-sm" id="addIng">${icon('plus', 16)}<span>Add ingredient</span></button>
        <button type="button" class="btn btn-ghost btn-sm" id="pasteIng">${icon('list', 16)}<span>Paste a list</span></button>
      </div>
      <div id="pasteBox" hidden>
        ${field('Paste one ingredient per line', textarea('paste', '', 'rows="4" placeholder="2 cups rolled oats\n1 tbsp honey\n3 eggs"'))}
        <button type="button" class="btn btn-soft btn-sm" id="pasteGo">Add these lines</button>
      </div>
    </fieldset>
    ${field('Method <small>(one step per line)</small>', textarea('instructions', r.instructions, 'rows="6" placeholder="Boil water.\nCook pasta for 10 minutes.\nStir in sauce."'))}
    ${field('Notes <small>(optional)</small>', textarea('notes', r.notes, 'rows="2"'))}
    <label class="check-line"><input type="checkbox" name="favorite" ${r.favorite ? 'checked' : ''}><span>${icon('heart', 16)} Favorite</span></label>`;

  let savedId = null;
  await openDialog({
    title: isNew ? 'New recipe' : 'Edit recipe', size: 'lg', body,
    actions: [{ label: 'Cancel', kind: 'ghost' }, {
      label: isNew ? 'Save recipe' : 'Save changes', kind: 'primary',
      onClick: (dlg) => {
        const f = formData(dlg.querySelector('.dlg-body'));
        if (!f.title.trim()) return showErr(dlg, 'Please give your recipe a name.'), false;
        const servings = parseInt(f.servings, 10);
        if (f.servings && !(servings > 0)) return showErr(dlg, 'Servings should be 1 or more.'), false;
        const ingredients = [];
        for (const row of dlg.querySelectorAll('.ing-row')) {
          const g = Object.fromEntries([...row.querySelectorAll('[data-k]')].map((x) => [x.dataset.k, x.value.trim()]));
          if (!g.name) continue;
          if (g.quantity && parseQty(g.quantity) === null) return showErr(dlg, `“${g.quantity}” isn’t a quantity we understand (try 2, 0.5 or 1/2).`), false;
          ingredients.push({ name: g.name, quantity: g.quantity ? parseQty(g.quantity) : null, unit: g.unit, category: guessCategory(g.name) });
        }
        const emoji = dlg.querySelector('.emoji-pick .on')?.dataset.emoji || r.emoji;
        update((st) => {
          const rec = isNew ? { id: uid('rc'), createdAt: today() } : st.recipes.find((x) => x.id === recipe.id);
          Object.assign(rec, {
            title: f.title.trim(), emoji, image, category: f.category, tags: f.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
            prepTime: parseInt(f.prepTime, 10) || 0, cookTime: parseInt(f.cookTime, 10) || 0, servings: servings || 1,
            ingredients, instructions: f.instructions.trim(), notes: f.notes.trim(), favorite: !!f.favorite, updatedAt: new Date().toISOString(),
          });
          if (isNew) st.recipes.push(rec);
          savedId = rec.id;
        });
        toast(isNew ? 'Recipe saved' : 'Changes saved', { kind: 'success' });
      },
    }],
    onOpen: (dlg) => {
      const rows = dlg.querySelector('#ingRows');
      dlg.querySelector('#addIng').onclick = () => { rows.insertAdjacentHTML('beforeend', ingRow()); rows.lastElementChild.querySelector('[data-k=quantity]').focus(); };
      rows.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) b.closest('.ing-row').remove(); });
      dlg.querySelector('#pasteIng').onclick = () => { const p = dlg.querySelector('#pasteBox'); p.hidden = !p.hidden; if (!p.hidden) p.querySelector('textarea').focus(); };
      dlg.querySelector('#pasteGo').onclick = () => {
        const ta = dlg.querySelector('[name=paste]');
        const parsed = ta.value.split('\n').map(parseIngredientLine).filter(Boolean);
        rows.querySelectorAll('.ing-row').forEach((row) => { if (!row.querySelector('[data-k=name]').value.trim()) row.remove(); });
        parsed.forEach((g) => rows.insertAdjacentHTML('beforeend', ingRow(g)));
        ta.value = '';
        dlg.querySelector('#pasteBox').hidden = true;
        toast(`Added ${pluralize(parsed.length, 'ingredient')}`, { kind: 'success' });
      };
      dlg.querySelectorAll('[data-emoji]').forEach((b) => b.addEventListener('click', () => {
        dlg.querySelectorAll('[data-emoji]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
        if (!image) dlg.querySelector('#rfPrev').innerHTML = `<span class="rf-emoji">${b.dataset.emoji}</span>`;
      }));
      const fileIn = dlg.querySelector('#rfImg');
      const rm = dlg.querySelector('#rfImgRm');
      fileIn.addEventListener('change', async () => {
        try {
          image = await readImage(fileIn.files[0]);
          dlg.querySelector('#rfPrev').innerHTML = `<img src="${image}" alt="">`;
          rm.hidden = false;
        } catch (err) { showErr(dlg, err.message); }
      });
      rm.addEventListener('click', () => {
        image = null; rm.hidden = true;
        dlg.querySelector('#rfPrev').innerHTML = `<span class="rf-emoji">${dlg.querySelector('.emoji-pick .on')?.dataset.emoji || '🍲'}</span>`;
      });
    },
  });
  if (savedId && isNew) navigate(`#/recipes/${savedId}`);
  return savedId;
}
