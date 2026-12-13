/* Ma pile à lire — tout est stocké dans le navigateur (localStorage). */

const STORE_KEY = 'pile-a-lire-v1';
const STATUS_LABEL = { todo: 'À commencer', reading: 'En cours', done: 'Terminé' };
const PASTELS = ['#e9d8c8', '#dfe4d5', '#e8d3d0', '#d7e0e3', '#ebe0c7', '#e2d6e3', '#d9e3d9', '#f0dccf'];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- Données ---------------- */

function defaultState() {
  return {
    categories: [
      { id: uid(), name: 'Romans' },
      { id: uid(), name: 'Essais' },
      { id: uid(), name: 'BD & mangas' },
      { id: uid(), name: 'Divers' },
    ],
    books: [],
    prefs: { sort: 'perso', filter: 'all', view: 'shelf', v2: true },
  };
}

let state;
try { state = JSON.parse(localStorage.getItem(STORE_KEY)) || defaultState(); }
catch { state = defaultState(); }
state.prefs = { sort: 'perso', filter: 'all', view: 'shelf', ...state.prefs };
if (!state.prefs.v2) { state.prefs.view = 'shelf'; state.prefs.v2 = true; }

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch { toast('Mémoire pleine : exporte une sauvegarde'); }
}

/* ---------------- Rendu ---------------- */

function pastel(str) {
  let h = 0;
  for (const c of str || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PASTELS[h % PASTELS.length];
}

function coverHTML(b) {
  const ph = `<div class="placeholder" style="background:${pastel(b.title)}"><div class="t">${esc(b.title)}</div><div class="a">${esc(b.author)}</div></div>`;
  if (!b.cover) return ph;
  // si l'image ne charge pas, on remplace par la couverture « pastel »
  return `<img src="${esc(b.cover)}" alt="" onerror="this.outerHTML=this.nextElementSibling.innerHTML"><template>${ph}</template>`;
}

function sortedBooks(list) {
  const s = state.prefs.sort;
  const cmp = (a, b) => (a || '').localeCompare(b || '', 'fr', { sensitivity: 'base' });
  const authorKey = a => (a || '').split(' ').pop();
  return [...list].sort((a, b) =>
    s === 'title' ? cmp(a.title, b.title) :
    s === 'author' ? cmp(authorKey(a.author), authorKey(b.author)) || cmp(a.title, b.title) :
    s === 'recent' ? b.addedAt - a.addedAt :
    a.order - b.order);
}

const SPINE_COLORS = ['#c9a48c', '#a7b59d', '#d8c29c', '#b4a5bf', '#9fb2bf', '#e0b6a6', '#c4b494', '#8fa08b', '#d3c7b6', '#b8978a', '#a9bfb6', '#e2cba5'];
let justAdded = null; // livre qui vient d'être rangé : petite animation

function hashOf(str) {
  let h = 0;
  for (const c of str || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

function render() {
  const { filter, view, sort } = state.prefs;
  $$('#filters .chip').forEach(c => c.classList.toggle('active', c.dataset.filter === filter));
  $$('#view-toggle button').forEach(c => c.classList.toggle('active', c.dataset.view === view));
  $('#sort').value = sort;
  $('#group-toggle').classList.toggle('active', state.prefs.group === 'none');

  const n = st => state.books.filter(b => b.status === st).length;
  const total = state.books.length;
  $('#stats').textContent = total
    ? `${total} livre${total > 1 ? 's' : ''} · ${n('todo')} à commencer · ${n('reading')} en cours · ${n('done')} terminé${n('done') > 1 ? 's' : ''}`
    : 'Ta bibliothèque n’attend plus que ses livres.';
  const lent = state.books.filter(b => b.lent).length;
  if (lent) $('#stats').textContent += ` · ${lent} prêté${lent > 1 ? 's' : ''}`;

  const visible = state.books.filter(b => filter === 'all' || b.status === filter);
  const knownCats = new Set(state.categories.map(c => c.id));
  const cats = [...state.categories];
  if (visible.some(b => !knownCats.has(b.categoryId))) cats.push({ id: null, name: 'Sans étagère' });

  // Une seule grande bibliothèque, sans les genres
  if (state.prefs.group === 'none') {
    const books = sortedBooks(visible);
    let body;
    if (view === 'pile') {
      body = books.length ? pileHTML(books) : `<p class="empty-shelf">Rien ici pour l'instant.</p>`;
    } else {
      const items = books.map(view === 'grid' ? coverOnShelfHTML : spineHTML);
      if (filter === 'all') items.push(`<div class="slot"><button class="add-slot" data-add-to="" aria-label="Ajouter un livre">+</button></div>`);
      body = `<div class="case case-full ${view === 'grid' ? 'case-covers' : 'case-spines'}"><div class="case-inner">${items.join('')}</div></div>`;
    }
    $('#shelves').innerHTML = `<section class="shelf">
      <div class="shelf-head"><h2>Ma bibliothèque</h2><span class="count">${books.length || ''}</span></div>
      ${body}</section>`;
    justAdded = null;
    return;
  }

  $('#shelves').innerHTML = cats.map(cat => {
    const books = sortedBooks(visible.filter(b => cat.id ? b.categoryId === cat.id : !knownCats.has(b.categoryId)));
    if (!books.length && filter !== 'all') return '';
    let body;
    if (view === 'pile') {
      body = books.length ? pileHTML(books) : `<p class="empty-shelf">Rien ici pour l'instant.</p>`;
    } else {
      const items = books.map(view === 'grid' ? coverOnShelfHTML : spineHTML);
      if (cat.id) items.push(`<div class="slot"><button class="add-slot" data-add-to="${cat.id}" aria-label="Ajouter un livre sur ${esc(cat.name)}">+</button></div>`);
      body = `<div class="case ${view === 'grid' ? 'case-covers' : 'case-spines'}"><div class="case-inner">${items.join('')}</div></div>`;
    }
    return `<section class="shelf">
      <div class="shelf-head"><h2>${esc(cat.name)}</h2><span class="count">${books.length || ''}</span></div>
      ${body}</section>`;
  }).join('') || `<div class="empty">Aucun livre « ${STATUS_LABEL[filter].toLowerCase()} ».</div>`;
  justAdded = null;
}

/* Un livre debout, tranche visible */
function spineHTML(b) {
  const h = hashOf(b.id + b.title);
  const wf = 26 + (h % 15) + Math.min(8, Math.floor((b.title || '').length / 6)); // largeur
  const hf = (0.76 + ((h >> 4) % 19) / 100).toFixed(2);                          // hauteur relative
  const color = SPINE_COLORS[(h >> 8) % SPINE_COLORS.length];
  const lentNote = b.lent ? ` · prêté${b.lentTo ? ' à ' + esc(b.lentTo) : ''}` : '';
  return `<div class="slot"><button class="vol st-${b.status} ${b.lent ? 'is-lent' : ''} ${b.id === justAdded ? 'just-added' : ''}" data-id="${b.id}"
      style="--wf:${wf};--hf:${hf};--c:${color}" title="${esc(b.title)}${b.author ? ' — ' + esc(b.author) : ''}${lentNote}">
    ${b.lent ? `<span class="lent-card">${esc(b.lentTo || 'prêté')}</span>` : ''}
    ${b.status === 'reading' ? '<span class="ribbon"></span>' : ''}
    <span class="vol-body">
      <span class="bands"></span>
      ${b.format === 'kindle' ? '<span class="kindle-mark" title="Kindle"></span>' : ''}
      <span class="label">${esc(b.title)}</span>
      ${b.status === 'done' ? '<span class="done-mark"></span>' : ''}
    </span>
  </button></div>`;
}

/* Un livre de face, posé sur l'étagère */
function coverOnShelfHTML(b) {
  return `<div class="slot"><button class="face st-${b.status} ${b.lent ? 'is-lent' : ''} ${b.id === justAdded ? 'just-added' : ''}" data-id="${b.id}" title="${esc(b.title)}">
    ${b.status === 'reading' ? '<span class="ribbon"></span>' : ''}
    <span class="cover">${coverHTML(b)}<span class="badge ${b.status}"></span>${b.format === 'kindle' ? '<span class="kindle-tag">Kindle</span>' : ''}${b.lent ? `<span class="lent-tag">Prêté${b.lentTo ? ' à ' + esc(b.lentTo) : ''}</span>` : ''}</span>
  </button></div>`;
}

function pileHTML(books) {
  // la pile se lit du bas vers le haut : le premier livre est en bas
  return `<div class="pile">${books.map(b => {
    let h = 0; for (const c of b.id) h = (h * 17 + c.charCodeAt(0)) >>> 0;
    const width = 62 + (h % 30);           // largeur variable : effet « pile »
    const height = 30 + (h % 4) * 4;
    const shift = (h % 7) - 3;
    return `<button class="spine ${b.status === 'done' ? 'is-done' : ''} ${b.lent ? 'is-lent' : ''}" data-id="${b.id}"
      style="width:${width}%;height:${height}px;background:${pastel(b.title)};transform:translateX(${shift * 3}px)">
      <span class="t">${esc(b.title)}</span>
      <span class="row"><span class="a">${b.lent ? '↗ ' + esc(b.lentTo || 'prêté') : esc(b.author)}</span><span class="dot ${b.status}"></span></span>
    </button>`;
  }).join('')}</div>`;
}

/* ---------------- Recherche de livres ---------------- */

function cleanIsbn(raw) {
  let s = String(raw || '').toUpperCase().replace(/[^0-9X]/g, '');
  if (s.length === 10) { // ISBN-10 -> ISBN-13
    const core = '978' + s.slice(0, 9);
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += +core[i] * (i % 2 ? 3 : 1);
    s = core + ((10 - (sum % 10)) % 10);
  }
  return /^97[89]\d{10}$/.test(s) ? s : null;
}

function withTimeout(url, ms = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

// BnF : « Saint-Exupéry, Antoine de (1900-1944). Auteur du texte » -> « Antoine de Saint-Exupéry »
function bnfAuthor(raw) {
  if (!raw) return '';
  let s = raw.replace(/\(.*?\)/g, '').replace(/\.\s*(Auteur|Illustrateur|Traducteur|Dessinateur|Scénariste|Éditeur).*$/i, '').trim();
  s = s.replace(/[.\s]+$/, '');
  const [last, first] = s.split(',').map(x => x && x.trim());
  return first ? `${first} ${last}` : last;
}
function bnfTitle(raw) {
  return (raw || '').split(' / ')[0].replace(/\s*\[.*?\]\s*/g, ' ').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
}

async function bnfSearch(cql, max = 1, timeout = 9000) {
  const url = 'https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=dublincore'
    + `&maximumRecords=${max}&query=${encodeURIComponent(cql)}`;
  const res = await withTimeout(url, timeout);
  const xml = new DOMParser().parseFromString(await res.text(), 'application/xml');
  const DC = 'http://purl.org/dc/elements/1.1/';
  return [...xml.getElementsByTagNameNS('http://www.loc.gov/zing/srw/', 'record')].map(rec => {
    const get = tag => [...rec.getElementsByTagNameNS(DC, tag)].map(e => e.textContent);
    const ark = (rec.getElementsByTagNameNS('http://www.loc.gov/zing/srw/', 'recordIdentifier')[0] || {}).textContent;
    const isbnLine = get('identifier').find(x => x.startsWith('ISBN'));
    return {
      title: bnfTitle(get('title')[0]),
      author: bnfAuthor(get('creator')[0]),
      isbn: isbnLine ? cleanIsbn(isbnLine.slice(5)) : null,
      covers: ark ? [`https://catalogue.bnf.fr/couverture?&appName=NE&idArk=${ark}&couverture=1`] : [],
    };
  }).filter(r => r.title);
}

async function googleSearch(q, max = 1) {
  const res = await withTimeout(`https://www.googleapis.com/books/v1/volumes?maxResults=${max}&q=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.items || []).map(({ volumeInfo: v }) => {
    const ids = v.industryIdentifiers || [];
    const isbn = cleanIsbn((ids.find(i => i.type === 'ISBN_13') || ids.find(i => i.type === 'ISBN_10') || {}).identifier);
    const img = v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail);
    return {
      title: v.title + (v.subtitle && v.title.length < 25 ? ` : ${v.subtitle}` : ''),
      author: (v.authors || []).join(', '),
      isbn,
      covers: img ? [img.replace('http://', 'https://').replace('&edge=curl', '').replace('zoom=1', 'zoom=2')] : [],
    };
  });
}

async function openLibraryIsbn(isbn) {
  const res = await withTimeout(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  const d = (await res.json())[`ISBN:${isbn}`];
  return d ? { title: d.title, author: cleanAuthors((d.authors || []).map(a => a.name)), isbn,
    covers: d.cover && d.cover.large ? [d.cover.large.replace('http://', 'https://')] : [] } : null;
}

// garde les noms écrits en alphabet latin quand il y en a (ex. « 川口俊和, Toshikazu Kawaguchi »)
function cleanAuthors(names) {
  const list = [...new Set((names || []).map(n => n && n.trim()).filter(Boolean))];
  const latin = list.filter(n => /^[\p{Script=Latin}\s.'’\-]+$/u.test(n));
  return (latin.length ? latin : list).slice(0, 3).join(', ');
}

async function openLibrarySearch(q, max = 8) {
  const res = await withTimeout(`https://openlibrary.org/search.json?limit=${max}&fields=title,subtitle,author_name,isbn,cover_i&q=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.docs || []).map(d => {
    const isbn = (d.isbn || []).map(cleanIsbn).find(Boolean) || null;
    return {
      title: d.title,
      author: cleanAuthors(d.author_name),
      isbn,
      covers: d.cover_i ? [`https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`] : [],
    };
  }).filter(r => r.title)
    // les éditions en alphabet latin d'abord (anglais, français…)
    .sort((a, b) => isLatin(b.title) - isLatin(a.title));
}
const isLatin = t => /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u.test(t || '');

const olCover = isbn => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;

// essaie les couvertures une à une, garde la première qui existe vraiment
function firstWorkingImage(urls) {
  return new Promise(resolve => {
    const list = [...new Set(urls.filter(Boolean))];
    const next = () => {
      const url = list.shift();
      if (!url) return resolve(null);
      const img = new Image();
      const t = setTimeout(() => { img.src = ''; next(); }, 7000);
      img.onload = () => { clearTimeout(t); img.naturalWidth > 40 && img.naturalHeight > 40 ? resolve(url) : next(); };
      img.onerror = () => { clearTimeout(t); next(); };
      img.src = url;
    };
    next();
  });
}

async function lookupIsbn(isbn) {
  const settle = p => p.then(r => r, () => null);
  const [bnf, google, ol] = await Promise.all([
    settle(bnfSearch(`bib.isbn adj "${isbn}"`, 1, 6000)).then(r => r && r[0]),
    settle(googleSearch(`isbn:${isbn}`)).then(r => r && r[0]),
    settle(openLibraryIsbn(isbn)),
  ]);
  const info = bnf || google || ol;
  if (!info) return null;
  const cover = await firstWorkingImage([
    ...(bnf ? bnf.covers : []), ...(google ? google.covers : []), ...(ol ? ol.covers : []), olCover(isbn),
  ]);
  return {
    title: info.title || (google && google.title) || (ol && ol.title),
    author: info.author || (google && google.author) || (ol && ol.author) || '',
    isbn, cover,
  };
}

/* ---------------- Dialogues ---------------- */

function openDialog(id) { const d = $(id); if (!d.open) d.showModal(); }
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
});
// fermer en touchant le fond
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- Ajout ---------- */

let scanner = null;
let scanBusy = false;

function switchTab(tab) {
  state.prefs.addTab = tab; save();
  $$('#add-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $$('#dlg-add [data-panel]').forEach(p => p.hidden = p.dataset.panel !== tab);
  if (tab === 'scan') startScanner(); else stopScanner();
  const focus = { search: '#search-input', manual: '#manual-form [name=title]' }[tab];
  if (focus && matchMedia('(pointer:fine)').matches) $(focus).focus();
}

$('#btn-add').onclick = () => {
  openDialog('#dlg-add');
  $('#scan-msg').textContent = '';
  $('#manual-msg').textContent = '';
  switchTab(state.prefs.addTab || 'scan');
};
$('#add-tabs').onclick = e => { const b = e.target.closest('button'); if (b) switchTab(b.dataset.tab); };
$('#dlg-add').addEventListener('close', stopScanner);

async function startScanner() {
  const box = $('#scanner');
  if (scanner) return;
  if (!window.Html5Qrcode) {
    box.innerHTML = `<div class="scan-off">Le scanner n'a pas pu se charger.<br>Tape l'ISBN juste en dessous.</div>`;
    return;
  }
  box.innerHTML = '';
  try {
    const F = window.Html5QrcodeSupportedFormats;
    scanner = new Html5Qrcode('scanner', {
      formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.QR_CODE],
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false,
    });
    await scanner.start(
      { facingMode: 'environment' },
      { fps: 12, qrbox: (w, h) => ({ width: Math.floor(w * 0.8), height: Math.floor(h * 0.45) }) },
      onScan, () => {});
  } catch (err) {
    scanner = null;
    box.innerHTML = `<div class="scan-off">Pas d'accès à la caméra.<br>Autorise-la dans le navigateur, ou tape l'ISBN ci-dessous.</div>`;
  }
}

async function stopScanner() {
  if (!scanner) return;
  const s = scanner; scanner = null;
  try { await s.stop(); s.clear(); } catch {}
}

async function onScan(text) {
  if (scanBusy) return;
  const isbn = cleanIsbn(text);
  if (!isbn) { $('#scan-msg').textContent = 'Ce code ne ressemble pas à un ISBN de livre…'; return; }
  scanBusy = true;
  if (navigator.vibrate) navigator.vibrate(40);
  await findByIsbn(isbn);
  scanBusy = false;
}

async function findByIsbn(isbn) {
  const msg = $('#scan-msg');
  if (state.books.some(b => b.isbn === isbn)) { msg.textContent = 'Ce livre est déjà dans ta pile 🙂'; return; }
  msg.textContent = 'Je cherche ce livre…';
  const book = await lookupIsbn(isbn);
  if (!book) {
    msg.textContent = 'Introuvable. Tu peux l’ajouter à la main avec une photo.';
    $('#manual-form [name=isbn]').value = isbn;
    return;
  }
  msg.textContent = '';
  await stopScanner();
  $('#dlg-add').close();
  openBook({ ...book, isNew: true });
}

$('#isbn-form').onsubmit = e => {
  e.preventDefault();
  const isbn = cleanIsbn($('#isbn-input').value);
  if (!isbn) { $('#scan-msg').textContent = 'ISBN invalide (13 chiffres, commence par 978 ou 979).'; return; }
  $('#isbn-input').value = '';
  findByIsbn(isbn);
};

$('#search-form').onsubmit = async e => {
  e.preventDefault();
  const q = $('#search-input').value.trim();
  if (!q) return;
  const msg = $('#search-msg'), ul = $('#search-results');
  msg.textContent = 'Recherche…'; ul.innerHTML = '';
  const words = q.replace(/"/g, '');
  const settle = p => p.then(r => r || [], () => []);
  const [g, o, b] = await Promise.all([
    settle(googleSearch(words, 12)),
    settle(openLibrarySearch(words, 8)),
    settle(bnfSearch(`bib.title all "${words}" or bib.author all "${words}"`, 8)),
  ]);
  // fusion sans doublons (même ISBN)
  const seen = new Set();
  const results = [...g, ...o, ...b].filter(r => {
    const k = r.isbn || r.title.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
  results.forEach(r => { if (r.isbn) r.covers.push(olCover(r.isbn)); });
  msg.innerHTML = (results.length ? '' : 'Rien trouvé… ')
    + `<a href="#" id="to-manual">${results.length ? 'Pas dans la liste ? ' : ''}L’écrire moi-même →</a>`;
  $('#to-manual').onclick = ev => {
    ev.preventDefault();
    $('#manual-form [name=title]').value = q;
    switchTab('manual');
  };
  ul.innerHTML = results.map((r, i) => `<li data-i="${i}">
      <div class="mini">${r.covers[0] ? `<img src="${esc(r.covers[0])}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
      <div><div class="t">${esc(r.title)}</div><div class="a">${esc(r.author)}</div></div></li>`).join('');
  ul.onclick = async ev => {
    const li = ev.target.closest('li'); if (!li) return;
    const r = results[+li.dataset.i];
    msg.textContent = 'Un instant…';
    const cover = await firstWorkingImage(r.covers);
    msg.textContent = '';
    $('#dlg-add').close();
    openBook({ title: r.title, author: r.author, isbn: r.isbn, cover, isNew: true });
  };
};

/* Photo -> petite image JPEG (pour ne pas remplir la mémoire) */
function resizeImage(file, maxH = 480) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxH / img.height);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

let manualPhoto = null;
$('#manual-photo').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  manualPhoto = await resizeImage(f);
  $('#manual-preview').innerHTML = `<img src="${manualPhoto}" alt="">`;
};
let manualFormat = 'paper';
$('#manual-format').onclick = e => {
  const b = e.target.closest('[data-format]'); if (!b) return;
  manualFormat = b.dataset.format;
  $$('#manual-format button').forEach(x => x.classList.toggle('active', x === b));
};

// cherche une couverture à partir du titre (et de l'auteur s'il est donné)
async function findCover(title, author, isbn) {
  const settle = p => p.then(r => r || [], () => []);
  const q = `intitle:${title}` + (author ? ` inauthor:${author}` : '');
  const cql = `bib.title all "${title.replace(/"/g, '')}"` + (author ? ` and bib.author all "${author.replace(/"/g, '')}"` : '');
  const olq = title + (author ? ' ' + author : '');
  const [g, o, b] = await Promise.all([settle(googleSearch(q, 3)), settle(openLibrarySearch(olq, 3)), settle(bnfSearch(cql, 3, 6000))]);
  const urls = [];
  if (isbn) urls.push(olCover(isbn));
  [...g, ...o, ...b].forEach(r => { urls.push(...r.covers); if (r.isbn) urls.push(olCover(r.isbn)); });
  return firstWorkingImage(urls.slice(0, 8));
}

$('#manual-form').onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const f = new FormData(form);
  const book = {
    title: f.get('title').trim(), author: f.get('author').trim(), isbn: cleanIsbn(f.get('isbn')),
    cover: manualPhoto, format: manualFormat, isNew: true,
  };
  if (!book.title) return;
  if (!book.cover) {
    $('#manual-submit').disabled = true;
    $('#manual-msg').textContent = 'Je cherche la couverture…';
    book.cover = await findCover(book.title, book.author, book.isbn);
    $('#manual-submit').disabled = false;
    $('#manual-msg').textContent = '';
  }
  form.reset(); manualPhoto = null;
  $('#manual-preview').innerHTML = '<span>📷<br>Photo ou capture<br>de la couverture</span>';
  form.querySelector('details').open = false;
  $('#dlg-add').close();
  openBook(book);
};

/* ---------- Fiche livre ---------- */

let editing = null; // brouillon du livre affiché

function openBook(book) {
  const lastCat = state.prefs.lastCategory;
  editing = {
    status: 'todo',
    format: 'paper',
    categoryId: state.categories.some(c => c.id === lastCat) ? lastCat : (state.categories[0] || {}).id,
    ...book,
  };
  const form = $('#book-form');
  form.elements.title.value = editing.title || '';
  form.elements.author.value = editing.author || '';
  $('#book-lent').checked = !!editing.lent;
  $('#book-lent-to').value = editing.lentTo || '';
  $('#book-lent-to').hidden = !editing.lent;
  $('#book-dlg-title').textContent = editing.isNew ? 'Nouveau livre' : 'Le livre';
  $('#book-save').textContent = editing.isNew ? 'Ajouter à ma pile' : 'Enregistrer';
  $('#book-delete').hidden = !!editing.isNew;
  $('#book-move').hidden = !!editing.isNew || state.prefs.sort !== 'perso';
  renderBookForm();
  openDialog('#dlg-book');
}

function renderBookForm() {
  $('#book-cover').innerHTML = `<div class="cover">${coverHTML({ ...editing, title: $("#book-form").elements.title.value || editing.title })}</div>`;
  $$('#book-status button').forEach(b => b.classList.toggle('active', b.dataset.status === editing.status));
  $$('#book-format button').forEach(b => b.classList.toggle('active', b.dataset.format === (editing.format || 'paper')));
  $('#book-cats').innerHTML = state.categories.map(c =>
    `<button type="button" class="chip ${c.id === editing.categoryId ? 'active' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`).join('')
    || '<span class="hint">Crée d’abord une étagère dans le menu ⋯</span>';
}

$('#book-status').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  editing.status = b.dataset.status; renderBookForm();
};
$('#book-format').onclick = e => {
  const b = e.target.closest('[data-format]'); if (!b) return;
  editing.format = b.dataset.format; renderBookForm();
};
$('#book-lent').onchange = e => {
  const on = e.target.checked;
  $('#book-lent-to').hidden = !on;
  if (on) $('#book-lent-to').focus();
};
$('#book-cats').onclick = e => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  editing.categoryId = b.dataset.cat; renderBookForm();
};
$('#book-photo').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  editing.cover = await resizeImage(f);
  e.target.value = '';
  renderBookForm();
};

$('#book-form').onsubmit = e => {
  e.preventDefault();
  const form = e.target;
  const data = {
    title: form.elements.title.value.trim(), author: form.elements.author.value.trim(),
    status: editing.status, categoryId: editing.categoryId, cover: editing.cover || null,
    format: editing.format || 'paper',
    lent: $('#book-lent').checked,
    lentTo: $('#book-lent').checked ? $('#book-lent-to').value.trim() : '',
  };
  if (editing.isNew) {
    const maxOrder = Math.max(0, ...state.books.map(b => b.order || 0));
    const id = uid();
    state.books.push({ id, isbn: editing.isbn || null, addedAt: Date.now(), order: maxOrder + 1, ...data });
    justAdded = id;
    state.prefs.lastCategory = data.categoryId;
    toast('Rangé dans ta bibliothèque ✨');
  } else {
    Object.assign(state.books.find(b => b.id === editing.id), data);
  }
  save(); render();
  $('#dlg-book').close();
};

$('#book-delete').onclick = () => {
  if (!confirm(`Retirer « ${editing.title} » de ta pile ?`)) return;
  state.books = state.books.filter(b => b.id !== editing.id);
  save(); render();
  $('#dlg-book').close();
  toast('Livre retiré');
};

$('#book-move').onclick = e => {
  const btn = e.target.closest('[data-move]'); if (!btn) return;
  const shelf = sortedBooks(state.prefs.group === 'none' ? state.books : state.books.filter(b => b.categoryId === editing.categoryId));
  const i = shelf.findIndex(b => b.id === editing.id);
  const j = i + +btn.dataset.move;
  if (i < 0 || j < 0 || j >= shelf.length) return;
  const a = shelf[i], b = shelf[j];
  [a.order, b.order] = [b.order, a.order];
  if (a.order === b.order) a.order += +btn.dataset.move * 0.5;
  save(); render();
  toast(btn.dataset.move < 0 ? 'Déplacé avant' : 'Déplacé après');
};

$('#shelves').onclick = e => {
  const slot = e.target.closest('[data-add-to]');
  if (slot) { if (slot.dataset.addTo) state.prefs.lastCategory = slot.dataset.addTo; $('#btn-add').click(); return; }
  const el = e.target.closest('[data-id]'); if (!el) return;
  const b = state.books.find(x => x.id === el.dataset.id);
  if (b) openBook({ ...b });
};

/* ---------- Filtres, tri, vue ---------- */

$('#filters').onclick = e => { const b = e.target.closest('[data-filter]'); if (b) { state.prefs.filter = b.dataset.filter; save(); render(); } };
$('#view-toggle').onclick = e => { const b = e.target.closest('[data-view]'); if (b) { state.prefs.view = b.dataset.view; save(); render(); } };
$('#group-toggle').onclick = () => {
  state.prefs.group = state.prefs.group === 'none' ? 'cats' : 'none';
  save(); render();
};
$('#sort').onchange = e => { state.prefs.sort = e.target.value; save(); render(); };

/* ---------- Étagères ---------- */

function renderCats() {
  const last = state.categories.length - 1;
  $('#cat-list').innerHTML = state.categories.map((c, i) => {
    const n = state.books.filter(b => b.categoryId === c.id).length;
    return `<li data-id="${c.id}">
      <input value="${esc(c.name)}" aria-label="Nom de l'étagère">
      <span class="n">${n} livre${n > 1 ? 's' : ''}</span>
      <button class="icon-btn" data-act="up" ${i === 0 ? 'disabled' : ''} aria-label="Monter">↑</button>
      <button class="icon-btn" data-act="down" ${i === last ? 'disabled' : ''} aria-label="Descendre">↓</button>
      <button class="icon-btn" data-act="del" aria-label="Supprimer">✕</button>
    </li>`;
  }).join('');
}

$('#btn-menu').onclick = () => { renderCats(); openDialog('#dlg-menu'); };

$('#cat-list').addEventListener('change', e => {
  const li = e.target.closest('li');
  const cat = state.categories.find(c => c.id === li.dataset.id);
  const name = e.target.value.trim();
  if (name) { cat.name = name; save(); render(); } else e.target.value = cat.name;
});
$('#cat-list').onclick = e => {
  const btn = e.target.closest('[data-act]'); if (!btn) return;
  const id = btn.closest('li').dataset.id;
  const i = state.categories.findIndex(c => c.id === id);
  const cats = state.categories;
  if (btn.dataset.act === 'up' && i > 0) [cats[i - 1], cats[i]] = [cats[i], cats[i - 1]];
  if (btn.dataset.act === 'down' && i < cats.length - 1) [cats[i + 1], cats[i]] = [cats[i], cats[i + 1]];
  if (btn.dataset.act === 'del') {
    const n = state.books.filter(b => b.categoryId === id).length;
    if (n && !confirm(`Cette étagère contient ${n} livre(s). Ils iront dans « Sans étagère ». Continuer ?`)) return;
    cats.splice(i, 1);
  }
  save(); renderCats(); render();
};
$('#cat-form').onsubmit = e => {
  e.preventDefault();
  const name = $('#cat-input').value.trim(); if (!name) return;
  state.categories.push({ id: uid(), name });
  $('#cat-input').value = '';
  save(); renderCats(); render();
};

/* ---------- Sauvegarde ---------- */

$('#btn-export').onclick = () => {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pile-a-lire-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('#import-file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.books) || !Array.isArray(data.categories)) throw 0;
    if (!confirm(`Remplacer ta pile actuelle par cette sauvegarde (${data.books.length} livres) ?`)) return;
    state = { ...defaultState(), ...data, prefs: { ...defaultState().prefs, ...data.prefs } };
    save(); renderCats(); render();
    toast('Sauvegarde restaurée');
  } catch { toast('Fichier illisible'); }
  e.target.value = '';
};

render();
