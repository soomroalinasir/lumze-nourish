// Original Lumze line icon set (24px grid, 1.8 stroke, round caps)
const P = {
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h4.5v-5h3v5H18v-9"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r=".9" fill="currentColor"/><circle cx="12" cy="14.5" r=".9" fill="currentColor"/>',
  book: '<path d="M5 4.5h9.5A2.5 2.5 0 0 1 17 7v13H7.5A2.5 2.5 0 0 1 5 17.5z"/><path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H17"/><path d="M9 8.5h4.5"/><path d="M19 7v13"/>',
  basket: '<path d="M3.5 10h17l-1.6 8.2a2 2 0 0 1-2 1.6H7.1a2 2 0 0 1-2-1.6z"/><path d="m8 10 3-5.5M16 10l-3-5.5"/><path d="M9.5 13.5v3M14.5 13.5v3"/>',
  jar: '<path d="M7 7h10v2.2c1.3.8 2 2 2 3.6V18a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18v-5.2c0-1.6.7-2.8 2-3.6z"/><rect x="6.5" y="3.5" width="11" height="3.5" rx="1.2"/><path d="M8.5 14h7"/>',
  checklist: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="m7.5 9 1.5 1.5L12 7.5M7.5 15l1.5 1.5 3-3M14 9.2h3M14 15.2h3"/>',
  spark: '<path d="M12 3.5c.6 3.8 2.7 5.9 6.5 6.5-3.8.6-5.9 2.7-6.5 6.5-.6-3.8-2.7-5.9-6.5-6.5 3.8-.6 5.9-2.7 6.5-6.5z"/><path d="M18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.2-2.2.9-2.5 2.5-.3-1.6-1-2.3-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5z"/>',
  chart: '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6.5" rx="1"/><rect x="10.5" y="6" width="3" height="11.5" rx="1"/><rect x="15.5" y="13.5" width="3" height="4" rx="1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2"/><circle cx="12" cy="12" r="7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="M4.5 19.5h4l10-10a2.8 2.8 0 0 0-4-4l-10 10z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4.5 7h15M10 4h4M6.5 7l.9 11.2A2 2 0 0 0 9.4 20h5.2a2 2 0 0 0 2-1.8L17.5 7"/><path d="M10 11v5M14 11v5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>',
  move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  chevL: '<path d="m14.5 6-6 6 6 6"/>',
  chevR: '<path d="m9.5 6 6 6-6 6"/>',
  chevD: '<path d="m6 9.5 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="16.5" cy="8" r="2.5"/><path d="M16 13.2c2.4 0 4 1.5 4.5 4.3"/>',
  print: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7.5" rx="2"/><path d="M7 14h10v6H7z"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
  timer: '<circle cx="12" cy="13" r="7"/><path d="M12 13V9.5M9.5 3.5h5M18 6.5l1.5-1.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>',
  shuffle: '<path d="M3.5 7h3.2c2 0 3.2 1 4.3 2.7l2 3.6C14.1 15 15.3 17 17.3 17h3.2M3.5 17h3.2c1.3 0 2.2-.5 3-1.3M14 8.3c.8-.8 1.7-1.3 3.3-1.3h3.2M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 0 1-13.1 5M4.5 12A7.5 7.5 0 0 1 17.6 7"/><path d="M17.8 3.5v3.8H14M6.2 20.5v-3.8H10"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  leaf: '<path d="M5 19c0-8 5-13.5 14-14-.3 9-5.8 14-14 14z"/><path d="M5 19 13 11"/>',
  alert: '<path d="M12 4.5 20.5 19h-17z"/><path d="M12 10v4"/><circle cx="12" cy="16.6" r=".8" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor"/>',
  cart: '<path d="M3.5 4.5h2.2l2 10.5h10l1.8-7.5H7"/><circle cx="9" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>',
  bolt: '<path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12z"/>',
  battery: '<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21 11v2"/>',
  fridge: '<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 10h12M9 6.5v1.5M9 13v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  template: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9.5h16M9.5 9.5V20"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="5" cy="7" r="1" fill="currentColor"/><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="17" r="1" fill="currentColor"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  table: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 10h17M3.5 14.5h17M10 10v9"/>',
  share: '<circle cx="17" cy="6" r="2.5"/><circle cx="7" cy="12" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="m9.2 10.8 5.6-3.4M9.2 13.2l5.6 3.4"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m5 18 5-5 3.5 3.5L16 14l3.5 3.5"/>',
  bag: '<path d="M5.5 8h13l-1 12h-11z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  sparkles: '<path d="M9.5 4c.5 3 2 4.5 5 5-3 .5-4.5 2-5 5-.5-3-2-4.5-5-5 3-.5 4.5-2 5-5z"/><path d="M17 13c.3 1.8 1.2 2.7 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.3 2.7-1.2 3-3z"/>',
  bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 8.5c0-1.5 1-2 1-3.5M13 8.5c0-1.5 1-2 1-3.5"/>',
};

export function icon(name, size = 20, extra = '') {
  return `<svg class="ic ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || P.info}</svg>`;
}

/* Small original illustrations for empty states & hero moments */
export const illo = {
  plate: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="104" rx="58" ry="8" fill="#ead9cf"/><circle cx="80" cy="62" r="42" fill="#fff" stroke="#e8d3c8" stroke-width="3"/><circle cx="80" cy="62" r="29" fill="#fbf1ea" stroke="#efdcd1" stroke-width="2"/><path d="M68 58c4-10 20-10 24 0" fill="none" stroke="#c9a28d" stroke-width="3" stroke-linecap="round"/><circle cx="72" cy="66" r="4" fill="#a9c9ad"/><circle cx="86" cy="68" r="5" fill="#e9a8b4"/><circle cx="80" cy="74" r="3.5" fill="#efc07f"/><path d="M22 30v40M18 30v12a4 4 0 0 0 8 0V30" fill="none" stroke="#c9a28d" stroke-width="3" stroke-linecap="round"/><path d="M138 30c-6 6-6 20 0 24v18" fill="none" stroke="#c9a28d" stroke-width="3" stroke-linecap="round"/></svg>`,
  basket: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="106" rx="56" ry="7" fill="#ead9cf"/><circle cx="62" cy="48" r="14" fill="#e9a8b4"/><circle cx="84" cy="42" r="16" fill="#a9c9ad"/><path d="M84 26c2-6 8-8 12-6" stroke="#6f9a74" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="104" cy="52" r="12" fill="#efc07f"/><path d="M34 58h92l-10 42a6 6 0 0 1-6 5H50a6 6 0 0 1-6-5z" fill="#d8b49b"/><path d="M40 70h80M44 84h72" stroke="#c49a7f" stroke-width="3"/><path d="M60 58v45M80 58v45M100 58v45" stroke="#c49a7f" stroke-width="2"/></svg>`,
  jar: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="108" rx="54" ry="6" fill="#ead9cf"/><rect x="34" y="40" width="40" height="64" rx="10" fill="#fff" stroke="#e8d3c8" stroke-width="3"/><rect x="36" y="30" width="36" height="12" rx="4" fill="#e9a8b4"/><rect x="40" y="62" width="28" height="38" rx="6" fill="#efc07f" opacity=".8"/><rect x="86" y="52" width="40" height="52" rx="10" fill="#fff" stroke="#e8d3c8" stroke-width="3"/><rect x="88" y="42" width="36" height="12" rx="4" fill="#a9c9ad"/><circle cx="98" cy="86" r="6" fill="#e9a8b4"/><circle cx="112" cy="90" r="6" fill="#d9a3c0"/><circle cx="104" cy="76" r="5" fill="#e3ad8c"/></svg>`,
  book: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="108" rx="56" ry="6" fill="#ead9cf"/><path d="M80 34c-14-8-30-9-46-6v70c16-3 32-2 46 6z" fill="#fff" stroke="#e8d3c8" stroke-width="3"/><path d="M80 34c14-8 30-9 46-6v70c-16-3-32-2-46 6z" fill="#fbf1ea" stroke="#e8d3c8" stroke-width="3"/><path d="M44 46h24M44 56h20M44 66h24M92 46h24M92 56h18" stroke="#d8b49b" stroke-width="3" stroke-linecap="round"/><circle cx="104" cy="76" r="9" fill="#e9a8b4"/><path d="M104 67c0-5 4-7 7-6" stroke="#6f9a74" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  checklist: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="108" rx="50" ry="6" fill="#ead9cf"/><rect x="44" y="18" width="72" height="86" rx="12" fill="#fff" stroke="#e8d3c8" stroke-width="3"/><rect x="66" y="12" width="28" height="12" rx="5" fill="#e9a8b4"/><circle cx="60" cy="46" r="6" fill="#a9c9ad"/><path d="m57 46 2 2 4-4" stroke="#fff" stroke-width="2" fill="none"/><circle cx="60" cy="66" r="6" fill="#a9c9ad"/><path d="m57 66 2 2 4-4" stroke="#fff" stroke-width="2" fill="none"/><circle cx="60" cy="86" r="6" fill="none" stroke="#d8b49b" stroke-width="2"/><path d="M74 46h28M74 66h24M74 86h28" stroke="#d8b49b" stroke-width="3" stroke-linecap="round"/></svg>`,
  chart: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="108" rx="56" ry="6" fill="#ead9cf"/><rect x="30" y="20" width="100" height="82" rx="12" fill="#fff" stroke="#e8d3c8" stroke-width="3"/><rect x="46" y="62" width="12" height="28" rx="3" fill="#e9a8b4"/><rect x="66" y="48" width="12" height="42" rx="3" fill="#9cc5d6"/><rect x="86" y="56" width="12" height="34" rx="3" fill="#efc07f"/><rect x="106" y="38" width="12" height="52" rx="3" fill="#a9c9ad"/></svg>`,
  bulb: `<svg viewBox="0 0 160 120" class="illo" aria-hidden="true"><ellipse cx="80" cy="108" rx="44" ry="6" fill="#ead9cf"/><circle cx="80" cy="52" r="30" fill="#fbe6c8" stroke="#efc07f" stroke-width="3"/><path d="M68 82h24v12a6 6 0 0 1-6 6h-12a6 6 0 0 1-6-6z" fill="#e8d3c8"/><path d="M72 56c4-6 12-6 16 0" stroke="#d39a4a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M80 10v6M42 24l5 4M118 24l-5 4M34 54h6M120 54h6" stroke="#efc07f" stroke-width="3" stroke-linecap="round"/></svg>`,
};

/* Brand mark: a sprouting bowl inside a rounded square */
let bmN = 0;
export const brandMark = (size = 36) => { const g = `bm-g${++bmN}`; return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7a3b0"/><stop offset="1" stop-color="#c46d82"/></linearGradient></defs>
  <rect width="64" height="64" rx="18" fill="url(#${g})"/>
  <path d="M14 33h36a18 18 0 0 1-36 0z" fill="#fffaf4"/>
  <path d="M32 30c0-8 4-13 11-14-1 7-5 12-11 14z" fill="#a9c9ad"/>
  <path d="M31 30c-1-6-4-10-10-11 0 6 4 10 10 11z" fill="#d2e4d2"/>
  <path d="M22 41h20" stroke="#e7a3b0" stroke-width="2.4" stroke-linecap="round"/>
</svg>`; };
