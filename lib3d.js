/* Vue « Bibliothèque » en 3D : un vrai meuble en perspective.
   Les livres sont de petits volumes (tranche, couverture, pages) rangés rayon par rayon ;
   on fait pivoter le meuble du doigt (ou à la souris) pour voir les couvertures. */

const LIB3D = { ry: -12, rx: 2, mounted: false, dragged: false };

function svgSize(svg) {
  const w = +(svg.match(/width="(\d+)"/) || [])[1] || 40;
  const h = +(svg.match(/height="(\d+)"/) || [])[1] || 60;
  return { w, h };
}

/* Range les éléments rayon par rayon, de gauche à droite, comme sur un vrai meuble */
function packRows(items, inner, gap) {
  const rows = [[]];
  let x = 0;
  for (const it of items) {
    if (x > 0 && x + it.w > inner) { rows.push([]); x = 0; }
    it.x = x;
    rows[rows.length - 1].push(it);
    x += it.w + gap;
  }
  return rows;
}

function lib3dHTML(books, { covers = false, withAdd = true } = {}) {
  const W = Math.max(280, $('#shelves').clientWidth);
  const wide = W >= 700;
  const ws = wide ? 1.18 : 1;
  const frame = 14, top = 20, plank = 14, pad = 10;
  const row = covers ? (wide ? 230 : 160) : (wide ? 236 : 184);
  const room = row - plank - 22;                       // hauteur utile d'un rayon
  const depth = covers ? Math.round(room * .42) : Math.round(room * .72);
  const caseW = Math.min(W - (wide ? 40 : 18), 900);
  const inner = caseW - 2 * frame - 2 * pad;
  const gap = covers ? (wide ? 14 : 9) : 2;

  const items = [];
  books.forEach((b, i) => {
    const h = hashOf(b.id + b.title);
    const hf = .8 + ((h >> 4) % 17) / 100;
    if (covers) {
      const bh = Math.round(room * (.9 + ((h >> 4) % 9) / 100));
      items.push({ kind: 'book', b, w: Math.round(bh * .66), h: bh, d: Math.round((20 + (h % 12)) * ws), i });
    } else {
      const wf = 26 + (h % 15) + Math.min(8, Math.floor((b.title || '').length / 6));
      const bh = Math.round(room * hf);
      items.push({ kind: 'book', b, w: Math.round(wf * ws), h: bh, d: Math.min(depth - 8, Math.round(bh * .68)), i });
    }
    if ((i + 1) % 7 === 0) {
      const svg = DECOR[INLINE_DECOR[((i + 1) / 7 - 1) % INLINE_DECOR.length]]();
      const s = svgSize(svg);
      items.push({ kind: 'decor', svg, w: s.w + 12, h: s.h });
    }
  });
  if (books.length < 7) { const svg = DECOR.succulent(); items.push({ kind: 'decor', svg, w: svgSize(svg).w + 12 }); }
  if (withAdd) items.push({ kind: 'add', w: Math.round((covers ? 52 : 34) * ws), h: Math.round(room * .62) });

  const rows = packRows(items, inner, gap);
  while (rows.length < 4) rows.push([]);
  const caseH = top + rows.length * row + frame;

  const first = !LIB3D.mounted;
  let n = 0;
  const rowsHTML = rows.map((r, ri) => {
    const y = top + ri * row;                           // haut du rayon
    const base = y + row - plank;                       // dessus de la planche
    const things = r.map(it => {
      const left = frame + pad + it.x;
      if (it.kind === 'decor') {
        return `<div class="l3-decor" style="left:${left + 6}px;top:${base}px" aria-hidden="true">${it.svg}</div>`;
      }
      if (it.kind === 'add') {
        return `<button class="l3-add" data-add-to="" aria-label="Ajouter un livre" style="left:${left}px;top:${base - it.h}px;width:${it.w}px;height:${it.h}px">+</button>`;
      }
      const delay = first ? Math.min(n++ * 35, 1400) : 0;
      return book3dHTML(it, left, base, covers, delay);
    }).join('');
    return `<div class="l3-plank" style="top:${base}px"><i class="pl-top"></i><i class="pl-front"></i><i class="pl-under"></i></div>${things}`;
  }).join('');

  LIB3D.mounted = true;
  return `<div class="lib3d ${covers ? 'l3-covers' : ''} ${first ? 'l3-intro' : ''}"
      style="--depth:${depth}px;--frame:${frame}px;--top:${top}px;--plank:${plank}px;--ry:${LIB3D.ry}deg;--rx:${LIB3D.rx}deg;height:${caseH + 40}px">
    <div class="l3-stage">
      <div class="l3-case" style="width:${caseW}px;height:${caseH}px">
        <div class="l3-back"></div>
        <div class="l3-wall l3-left"></div><div class="l3-wall l3-right"></div>
        <div class="l3-ceil"></div>
        <div class="l3-crown l3-crown-l" aria-hidden="true">${DECOR.topRight()}</div>
        <div class="l3-crown l3-crown-r" aria-hidden="true">${DECOR.pothos()}</div>
        <div class="l3-ivy" aria-hidden="true">${DECOR.ivy()}</div>
        ${rowsHTML}
        <div class="l3-frame"></div>
        <div class="l3-side-out l3-out-l"></div><div class="l3-side-out l3-out-r"></div>
        <div class="l3-top-out"></div>
      </div>
    </div>
    <div class="l3-hint">Fais glisser pour tourner la bibliothèque</div>
  </div>`;
}

function book3dHTML(it, left, base, covers, delay) {
  const b = it.b;
  const h = hashOf(b.id + b.title);
  const color = b.color || SPINE_COLORS[(h >> 8) % SPINE_COLORS.length];
  const accent = b.accent ? `;--accent:${b.accent}` : '';
  const lentNote = b.lent ? ` · prêté${b.lentTo ? ' à ' + esc(b.lentTo) : ''}` : '';
  const cls = `b3 st-${b.status} ${b.lent ? 'is-lent' : ''} ${b.id === justAdded ? 'just-added' : ''}`;
  const style = `left:${left}px;top:${base - it.h}px;width:${it.w}px;height:${it.h}px;--d:${it.d}px;--c:${color}${accent};--delay:${delay}ms`;
  const title = `${esc(b.title)}${b.author ? ' — ' + esc(b.author) : ''}${lentNote}`;
  const ribbon = b.status === 'reading' ? '<span class="ribbon"></span>' : '';
  const lent = b.lent ? `<span class="lent-card">${esc(b.lentTo || 'prêté')}</span>` : '';

  const spine = `<span class="vol st-${b.status} ${b.lent ? 'is-lent' : ''}"><span class="vol-body">
      <span class="bands"></span>
      ${b.format === 'kindle' ? '<span class="kindle-mark" title="Kindle"></span>' : ''}
      <span class="label">${esc(b.title)}</span>
      ${b.status === 'done' ? '<span class="done-mark"></span>' : ''}
    </span></span>`;
  const cover = `<span class="cover">${coverHTML(b)}</span>`;

  if (covers) {
    // couverture face à nous ; la tranche à gauche, les pages à droite
    return `<button class="${cls}" data-id="${b.id}" title="${title}" style="${style}">
      <span class="f3 f3-front">${cover}<span class="badge ${b.status}"></span>${b.lent ? `<span class="lent-tag">Prêté${b.lentTo ? ' à ' + esc(b.lentTo) : ''}</span>` : ''}</span>
      <span class="f3 f3-left f3-spine"></span>
      <span class="f3 f3-right f3-pages"></span>
      <span class="f3 f3-top f3-pages-top"></span>
      ${ribbon}
    </button>`;
  }
  // tranche face à nous ; la couverture se découvre sur le côté droit
  return `<button class="${cls}" data-id="${b.id}" title="${title}" style="${style}">
    <span class="f3 f3-front">${spine}</span>
    <span class="f3 f3-right">${b.cover ? cover : `<span class="cover plain" style="background:${pastel(b.title)}"></span>`}</span>
    <span class="f3 f3-left f3-back"></span>
    <span class="f3 f3-top f3-pages-top"></span>
    ${ribbon}${lent}
  </button>`;
}

/* ---------- Mouvement : glisser pour tourner, et la perspective suit le défilement ---------- */

function lib3dApply() {
  const el = document.querySelector('.lib3d');
  if (!el) return;
  el.style.setProperty('--ry', LIB3D.ry.toFixed(2) + 'deg');
  el.style.setProperty('--rx', LIB3D.rx.toFixed(2) + 'deg');
}

function lib3dPerspective() {
  const st = document.querySelector('.l3-stage');
  if (!st) return;
  const r = st.getBoundingClientRect();
  // l'œil reste au milieu de l'écran : on voit le dessus des planches en bas, le dessous en haut
  st.style.perspectiveOrigin = `50% ${Math.round(innerHeight * .45 - r.top)}px`;
}

let l3Raf = 0;
addEventListener('scroll', () => {
  if (l3Raf) return;
  l3Raf = requestAnimationFrame(() => { l3Raf = 0; lib3dPerspective(); });
}, { passive: true });

let l3Width = 0, l3ResizeT = 0;
addEventListener('resize', () => {
  clearTimeout(l3ResizeT);
  l3ResizeT = setTimeout(() => {
    const w = $('#shelves').clientWidth;
    if (document.querySelector('.lib3d') && w !== l3Width) render();
    lib3dPerspective();
  }, 150);
});

(function lib3dDrag() {
  const shelves = document.getElementById('shelves');
  let start = null;
  shelves.addEventListener('pointerdown', e => {
    if (!e.target.closest('.lib3d')) return;
    start = { x: e.clientX, y: e.clientY, ry: LIB3D.ry, rx: LIB3D.rx, moved: false };
    LIB3D.dragged = false;
  });
  addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.moved && Math.abs(dx) < 8) return;
    if (!start.moved && Math.abs(dy) > Math.abs(dx)) { start = null; return; } // on fait défiler la page
    start.moved = LIB3D.dragged = true;
    document.querySelector('.lib3d')?.classList.add('l3-dragging');
    LIB3D.ry = Math.max(-30, Math.min(26, start.ry + dx * .16));
    lib3dApply();
  });
  const end = () => {
    if (!start) return;
    start = null;
    document.querySelector('.lib3d')?.classList.remove('l3-dragging');
    setTimeout(() => { LIB3D.dragged = false; }, 0);
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  // un glissement n'ouvre pas le livre qu'on touchait
  shelves.addEventListener('click', e => {
    if (LIB3D.dragged) { e.stopPropagation(); e.preventDefault(); LIB3D.dragged = false; }
  }, true);
  // à la souris : le meuble suit doucement le pointeur
  shelves.addEventListener('mousemove', e => {
    if (start || !matchMedia('(hover: hover)').matches) return;
    const el = e.target.closest('.lib3d'); if (!el) return;
    const r = el.getBoundingClientRect();
    const t = (e.clientX - r.left) / r.width - .5;
    LIB3D.ry = -12 + t * 18;
    lib3dApply();
  });
})();

/* Appelé après chaque rendu */
function lib3dAfterRender() {
  const el = document.querySelector('.lib3d');
  if (!el) { LIB3D.mounted = false; return; }
  l3Width = $('#shelves').clientWidth;
  lib3dPerspective();
  if (el.classList.contains('l3-intro')) {
    // le meuble arrive en pivotant, puis les livres se rangent un à un
    el.style.setProperty('--ry', '-34deg');
    requestAnimationFrame(() => requestAnimationFrame(() => { lib3dApply(); }));
    setTimeout(() => el.classList.remove('l3-intro'), 2600);
  }
}
