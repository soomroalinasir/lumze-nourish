// Lumze Nourish — lightweight, accessible SVG/HTML charts (no dependencies)
// Mark specs: bars <= 24px, 4px rounded data-end square at baseline, 2px lines,
// >= 8px markers with 2px surface ring, 2px surface gaps, hairline solid grid.
import { esc } from './util.js';
import { icon } from './icons.js';

export const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
const SURFACE = 'var(--surface)';

/* ---------- helpers ---------- */
function niceMax(v) {
  if (v <= 0) return 4;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 4 ? 4 : f <= 5 ? 5 : 10;
  let m = nf * exp;
  if (m < 4 && Number.isInteger(v)) m = 4;
  return m;
}
const ticksFor = (max) => [0, 0.25, 0.5, 0.75, 1].map((t) => max * t);
const fmtTick = (n) => (n >= 10000 ? `${Math.round(n / 1000)}K` : Number.isInteger(n) ? n.toLocaleString() : n.toFixed(1));

/** Column with 4px rounded top, square baseline. */
function colPath(x, y, w, h, r = 4) {
  if (h <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/* Mount with resize awareness — re-renders when the container width changes */
const ro = 'ResizeObserver' in window ? new ResizeObserver((entries) => {
  for (const e of entries) {
    const el = e.target;
    const w = Math.round(e.contentRect.width);
    if (el.__chart && w && Math.abs(w - (el.__w || 0)) > 4) { el.__w = w; el.__chart(w); }
  }
}) : null;
function mount(el, render) {
  el.__chart = render;
  el.__w = el.clientWidth || 320;
  render(el.__w);
  ro?.observe(el);
}

/* Tooltip shared by all charts inside a card */
function tipFor(el) {
  let t = el.querySelector(':scope > .viz-tip');
  if (!t) {
    t = document.createElement('div');
    t.className = 'viz-tip';
    t.setAttribute('role', 'status');
    el.appendChild(t);
  }
  return t;
}
function showTip(el, html, x, y) {
  const t = tipFor(el);
  t.innerHTML = html;
  t.classList.add('on');
  const w = t.offsetWidth, h = t.offsetHeight;
  const W = el.clientWidth;
  t.style.left = `${Math.max(4, Math.min(W - w - 4, x - w / 2))}px`;
  t.style.top = `${Math.max(-6, y - h - 12)}px`;
}
const hideTip = (el) => tipFor(el).classList.remove('on');
const tipRow = (color, name, val) =>
  `<div class="tip-row"><span class="key" style="background:${color}"></span><span>${esc(name)}</span><b>${esc(val)}</b></div>`;

function bindHits(el, svgSel, onShow) {
  el.querySelectorAll(svgSel).forEach((h) => {
    const show = () => onShow(h, true);
    h.addEventListener('pointerenter', show);
    h.addEventListener('pointermove', show);
    h.addEventListener('focus', show);
    h.addEventListener('pointerleave', () => onShow(h, false));
    h.addEventListener('blur', () => onShow(h, false));
  });
}

/* ---------- Column chart (grouped or stacked) ---------- */
/**
 * columnChart(el, { categories, series:[{name, values, color?}], stacked, height, yLabel, fmt, highlight, avg })
 */
export function columnChart(el, opts) {
  const { categories, series, stacked = false, height = 250, yLabel = '', fmt = (v) => String(v), highlight = -1, avg = null } = opts;
  mount(el, (W) => {
    const H = height;
    const m = { l: 44, r: 12, t: 26, b: 38 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const n = categories.length, k = series.length;
    const totals = categories.map((_, i) => series.reduce((a, s) => a + (s.values[i] || 0), 0));
    const rawMax = stacked ? Math.max(...totals, 0) : Math.max(...series.flatMap((s) => s.values), 0);
    const max = niceMax(Math.max(rawMax, avg || 0));
    const band = pw / n;
    const barW = stacked ? Math.min(24, band * 0.56) : Math.min(24, (band * 0.72 - (k - 1) * 2) / k);
    const groupW = stacked ? barW : barW * k + (k - 1) * 2;
    const y = (v) => m.t + ph - (v / max) * ph;
    let g = '';
    // grid + y ticks
    ticksFor(max).forEach((t) => {
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/>`;
      g += `<text x="${m.l - 8}" y="${y(t) + 4}" class="tick" text-anchor="end">${fmtTick(t)}</text>`;
    });
    if (yLabel) g += `<text class="axis-label" transform="translate(12 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>`;
    const bars = k * n;
    const labelAll = bars <= 16 && barW >= 13;
    const maxIdx = totals.indexOf(Math.max(...totals));
    const step = Math.ceil(n / Math.max(1, Math.floor(pw / 46)));
    categories.forEach((c, i) => {
      const cx = m.l + band * i + band / 2;
      if (i === highlight) g += `<rect x="${m.l + band * i + 2}" y="${m.t - 6}" width="${band - 4}" height="${ph + 6}" rx="8" class="band-hl"/>`;
      let x0 = cx - groupW / 2;
      let acc = 0;
      series.forEach((s, si) => {
        const v = s.values[i] || 0;
        const color = s.color || SERIES[si];
        if (stacked) {
          const top = y(acc + v), bottom = y(acc);
          const isTop = si === k - 1 || series.slice(si + 1).every((s2) => !(s2.values[i] || 0));
          const hh = Math.max(0, bottom - top - (acc > 0 ? 2 : 0));
          if (v > 0) g += isTop ? `<path d="${colPath(x0, top, barW, hh)}" fill="${color}"/>` : `<rect x="${x0}" y="${top}" width="${barW}" height="${hh}" fill="${color}"/>`;
          acc += v;
        } else {
          const bx = x0 + si * (barW + 2);
          if (v > 0) g += `<path class="bar" d="${colPath(bx, y(v), barW, y(0) - y(v))}" fill="${color}"/>`;
          if (labelAll || (k === 1 && (i === maxIdx || i === n - 1))) {
            if (v > 0 || k === 1) g += `<text x="${bx + barW / 2}" y="${y(v) - 6}" class="cap" text-anchor="middle">${esc(fmt(v))}</text>`;
          }
        }
      });
      if (stacked && totals[i] > 0 && (labelAll || i === maxIdx || i === n - 1)) {
        g += `<text x="${cx}" y="${y(totals[i]) - 6}" class="cap" text-anchor="middle">${esc(fmt(totals[i]))}</text>`;
      }
      if ((i % step === 0 && n - 1 - i >= step) || i === n - 1) g += `<text x="${cx}" y="${H - m.b + 18}" class="tick ${i === highlight ? 'tick-strong' : ''}" text-anchor="middle">${esc(c)}</text>`;
    });
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" class="baseline"/>`;
    if (avg && avg > 0) {
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(avg)}" y2="${y(avg)}" class="avg-line"/>`;
      g += `<text x="${W - m.r}" y="${y(avg) - 5}" class="avg-label" text-anchor="end">Average ${esc(fmt(Math.round(avg * 100) / 100))}</text>`;
    }
    // hit targets (full band)
    categories.forEach((c, i) => {
      const label = `${c}: ${series.map((s) => `${s.name} ${fmt(s.values[i] || 0)}`).join(', ')}`;
      g += `<rect class="hit" data-i="${i}" x="${m.l + band * i}" y="${m.t - 10}" width="${band}" height="${ph + 10}" tabindex="0" role="img" aria-label="${esc(label)}"/>`;
    });
    el.innerHTML = `<svg class="viz" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group">${g}</svg>`;
    bindHits(el, '.hit', (h, on) => {
      h.classList.toggle('on', on);
      if (!on) return hideTip(el);
      const i = +h.dataset.i;
      const rows = series.map((s, si) => tipRow(s.color || SERIES[si], s.name, fmt(s.values[i] || 0))).join('');
      const tot = stacked && k > 1 ? `<div class="tip-total">Total <b>${esc(fmt(totals[i]))}</b></div>` : '';
      showTip(el, `<div class="tip-title">${esc(categories[i])}</div>${rows}${tot}`, m.l + band * i + band / 2, y(stacked ? totals[i] : Math.max(...series.map((s) => s.values[i] || 0))));
    });
  });
}

/* ---------- Area / line chart with crosshair ---------- */
export function areaChart(el, { categories, values, name = 'Value', color = SERIES[4], height = 230, yLabel = '', fmt = (v) => String(v) }) {
  mount(el, (W) => {
    const H = height;
    const m = { l: 44, r: 22, t: 26, b: 38 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const n = values.length;
    const max = niceMax(Math.max(...values, 0));
    const x = (i) => m.l + (n === 1 ? pw / 2 : (pw * i) / (n - 1));
    const y = (v) => m.t + ph - (v / max) * ph;
    let g = `<defs><linearGradient id="ag-${el.id || 'a'}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity=".02"/></linearGradient></defs>`;
    ticksFor(max).forEach((t) => {
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${m.l - 8}" y="${y(t) + 4}" class="tick" text-anchor="end">${fmtTick(t)}</text>`;
    });
    if (yLabel) g += `<text class="axis-label" transform="translate(12 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>`;
    const pts = values.map((v, i) => [x(i), y(v)]);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join('');
    g += `<path d="${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="url(#ag-${el.id || 'a'})"/>`;
    g += `<path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" class="baseline"/>`;
    const step = Math.ceil(n / Math.max(1, Math.floor(pw / 46)));
    categories.forEach((c, i) => { if ((i % step === 0 && n - 1 - i >= step) || i === n - 1) g += `<text x="${x(i)}" y="${H - m.b + 18}" class="tick" text-anchor="middle">${esc(c)}</text>`; });
    const last = pts[n - 1];
    const maxI = values.indexOf(Math.max(...values));
    g += `<circle cx="${last[0]}" cy="${last[1]}" r="5" fill="${color}" stroke="${SURFACE}" stroke-width="2"/>`;
    g += `<text x="${Math.min(last[0], W - m.r - 2)}" y="${last[1] - 11}" class="cap" text-anchor="end">${esc(fmt(values[n - 1]))}</text>`;
    if (maxI !== n - 1 && values[maxI] > 0) {
      g += `<circle cx="${pts[maxI][0]}" cy="${pts[maxI][1]}" r="4" fill="${color}" stroke="${SURFACE}" stroke-width="2"/><text x="${pts[maxI][0]}" y="${pts[maxI][1] - 10}" class="cap" text-anchor="middle">${esc(fmt(values[maxI]))}</text>`;
    }
    g += `<line class="xhair" x1="0" x2="0" y1="${m.t}" y2="${y(0)}"/><circle class="xdot" r="5" cx="-20" cy="-20" fill="${color}" stroke="${SURFACE}" stroke-width="2"/>`;
    const bw = n === 1 ? pw : pw / (n - 1);
    values.forEach((v, i) => {
      g += `<rect class="hit" data-i="${i}" x="${x(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ph}" tabindex="0" role="img" aria-label="${esc(`${categories[i]}: ${name} ${fmt(v)}`)}"/>`;
    });
    el.innerHTML = `<svg class="viz" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
    const xh = el.querySelector('.xhair'), xd = el.querySelector('.xdot');
    bindHits(el, '.hit', (h, on) => {
      if (!on) { xh.style.opacity = 0; xd.style.opacity = 0; return hideTip(el); }
      const i = +h.dataset.i;
      xh.setAttribute('x1', pts[i][0]); xh.setAttribute('x2', pts[i][0]); xh.style.opacity = 1;
      xd.setAttribute('cx', pts[i][0]); xd.setAttribute('cy', pts[i][1]); xd.style.opacity = 1;
      showTip(el, `<div class="tip-title">${esc(categories[i])}</div>${tipRow(color, name, fmt(values[i]))}`, pts[i][0], pts[i][1]);
    });
  });
}

/* ---------- Donut with legend ---------- */
export function donutChart(el, { items, centerLabel = 'Total', fmt = (v) => String(v), size = 200 }) {
  const total = items.reduce((a, it) => a + it.value, 0);
  mount(el, (W) => {
    const S = Math.min(size, W);
    const R = S / 2 - 4, r = R - Math.max(22, S * 0.15);
    const cx = S / 2, cy = S / 2;
    const gapA = 2 / ((R + r) / 2); // 2px surface gap at mid radius
    let a0 = -Math.PI / 2;
    let segs = '';
    items.forEach((it, i) => {
      if (!it.value) return;
      const frac = it.value / total;
      const sweep = frac * Math.PI * 2;
      const pad = items.filter((x) => x.value).length > 1 ? gapA / 2 : 0;
      const s = a0 + pad, e = a0 + sweep - pad;
      a0 += sweep;
      if (e <= s) return;
      const large = e - s > Math.PI ? 1 : 0;
      const p = (rad, ang) => `${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`;
      const d = frac >= 0.9999
        ? `M${cx},${cy - R}A${R},${R} 0 1 1 ${cx - 0.01},${cy - R}L${cx - 0.01},${cy - r}A${r},${r} 0 1 0 ${cx},${cy - r}Z`
        : `M${p(R, s)}A${R},${R} 0 ${large} 1 ${p(R, e)}L${p(r, e)}A${r},${r} 0 ${large} 0 ${p(r, s)}Z`;
      const color = it.color || SERIES[i];
      segs += `<path class="seg" data-i="${i}" d="${d}" fill="${color}" tabindex="0" role="img" aria-label="${esc(`${it.label}: ${fmt(it.value)} (${Math.round(frac * 100)}%)`)}"/>`;
    });
    const svg = `<svg class="viz donut" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${segs}
      <text x="${cx}" y="${cy + 2}" class="donut-val" text-anchor="middle">${esc(fmt(total))}</text>
      <text x="${cx}" y="${cy + 22}" class="donut-lbl" text-anchor="middle">${esc(centerLabel)}</text></svg>`;
    const legend = `<ul class="legend legend-col">${items.map((it, i) => {
      const pct = total ? Math.round((it.value / total) * 100) : 0;
      return `<li data-i="${i}"><span class="key" style="background:${it.color || SERIES[i]}"></span><span class="lg-name">${esc(it.label)}</span><span class="lg-val">${esc(fmt(it.value))}</span><span class="lg-pct">${pct}%</span></li>`;
    }).join('')}</ul>`;
    el.innerHTML = `<div class="donut-wrap ${W < 420 ? 'stack' : ''}">${svg}${legend}</div>`;
    const lis = el.querySelectorAll('.legend li');
    bindHits(el, '.seg', (h, on) => {
      const i = +h.dataset.i;
      el.querySelectorAll('.seg').forEach((s) => s.classList.toggle('dim', on && s !== h));
      lis.forEach((li) => li.classList.toggle('on', on && +li.dataset.i === i));
      if (!on) return hideTip(el);
      const it = items[i];
      const b = h.getBBox();
      const off = el.querySelector('svg').getBoundingClientRect().left - el.getBoundingClientRect().left;
      showTip(el, `<div class="tip-title">${esc(it.label)}</div>${tipRow(it.color || SERIES[i], 'Count', fmt(it.value))}<div class="tip-total">${Math.round((it.value / total) * 100)}% of ${esc(centerLabel.toLowerCase())}</div>`, off + b.x + b.width / 2, b.y + 8);
    });
    lis.forEach((li) => {
      li.addEventListener('pointerenter', () => el.querySelectorAll('.seg').forEach((s) => s.classList.toggle('dim', s.dataset.i !== li.dataset.i)));
      li.addEventListener('pointerleave', () => el.querySelectorAll('.seg').forEach((s) => s.classList.remove('dim')));
    });
  });
}

/* ---------- Horizontal bars (HTML, crisp labels) ---------- */
export function hBars(el, { items, color = SERIES[0], fmt = (v) => String(v), unit = '' }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  el.innerHTML = `<ul class="hbars">${items.map((it, i) => `
    <li class="hbar" tabindex="0" aria-label="${esc(`${it.label}: ${fmt(it.value)} ${unit}`)}">
      <span class="hbar-label">${it.emoji ? `<span class="hbar-emoji">${it.emoji}</span>` : ''}<span>${esc(it.label)}</span></span>
      <span class="hbar-track"><span class="hbar-fill" style="--w:${(it.value / max) * 100}%;background:${it.color || color};animation-delay:${i * 60}ms"></span></span>
      <span class="hbar-val">${esc(fmt(it.value))}${unit ? `<small> ${esc(unit)}</small>` : ''}</span>
    </li>`).join('')}</ul>`;
}

/* ---------- Progress ring (stat figure) ---------- */
export function ring({ value, max, size = 120, stroke = 12, color = 'var(--s1)', label = '', sub = '' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return `<div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${esc(`${label}: ${value} of ${max}`)}">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--ring-track)" stroke-width="${stroke}"/>
      <circle class="ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" style="--c:${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    <div class="ring-center"><b>${Math.round(pct * 100)}%</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>
  </div>`;
}

/* ---------- Thin segmented meter ---------- */
export function meter(parts) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return `<div class="meter" role="img" aria-label="${esc(parts.map((p) => `${p.label} ${p.value}`).join(', '))}">${parts.filter((p) => p.value > 0).map((p) => `<span style="flex:${p.value / total};background:${p.color}"></span>`).join('')}</div>`;
}

/* ---------- Chart card scaffold with "View as table" ---------- */
export function chartCard({ id, title, subtitle = '', legend = [], table = null, cls = '' }) {
  const lg = legend.length > 1
    ? `<ul class="legend">${legend.map((l, i) => `<li><span class="key" style="background:${l.color || SERIES[i]}"></span>${esc(l.name)}</li>`).join('')}</ul>`
    : '';
  const tbl = table ? `<div class="viz-table" hidden><table><thead><tr>${table.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  return `<section class="card chart-card ${cls}" aria-labelledby="${id}-t">
    <header class="chart-head">
      <div><h3 id="${id}-t" class="chart-title">${esc(title)}</h3>${subtitle ? `<p class="chart-sub">${subtitle}</p>` : ''}</div>
      ${table ? `<button class="chip chip-sm tbl-toggle" type="button" aria-pressed="false" data-target="${id}">${icon('table', 16)}<span>Table</span></button>` : ''}
    </header>
    ${lg}
    <div class="viz-box" id="${id}"></div>
    ${tbl}
  </section>`;
}

export function bindTableToggles(root) {
  root.querySelectorAll('.tbl-toggle').forEach((b) => {
    b.addEventListener('click', () => {
      const card = b.closest('.chart-card');
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on);
      b.querySelector('span').textContent = on ? 'Chart' : 'Table';
      card.querySelector('.viz-table').hidden = !on;
      card.querySelector('.viz-box').hidden = on;
      const lg = card.querySelector(':scope > .legend');
      if (lg) lg.hidden = on;
    });
  });
}
