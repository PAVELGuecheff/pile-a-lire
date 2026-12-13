/* Décor de la bibliothèque : plantes et petits objets, dessinés en SVG. */

const LEAF_GREENS = ['#7f9a7c', '#9bb294', '#6f8a6e', '#adc2a3', '#8aa486'];

// une feuille en forme de cœur, posée sur sa base (x, y) et orientée de r degrés
const leaf = (x, y, r, s, c) =>
  `<path d="M0 0C-5-3-7.5-10 0-15.5C7.5-10 5-3 0 0Z" fill="${c}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;

const DECOR = {
  /* Pothos en pot, posé sur le haut du meuble */
  pothos() {
    const leaves = [
      [60, 58, -10, 1.6, 0], [52, 58, -40, 1.5, 1], [68, 58, 30, 1.5, 2], [45, 60, -70, 1.4, 3],
      [75, 60, 65, 1.4, 1], [58, 56, 12, 1.3, 3], [64, 57, -25, 1.2, 4], [38, 62, -95, 1.2, 0],
      [82, 62, 95, 1.2, 2], [56, 57, -60, 1.1, 2], [70, 58, 50, 1.0, 0],
    ].map(([x, y, r, s, c]) => leaf(x, y, r, s, LEAF_GREENS[c])).join('');
    return `<svg class="d-pothos" viewBox="0 0 120 100" width="120" height="100" aria-hidden="true">
      ${leaves}
      <path d="M36 64h48l-5 34H41z" fill="#d6a184"/>
      <rect x="33" y="59" width="54" height="9" rx="2.5" fill="#e3b296"/>
      <path d="M41 98h38" stroke="#c48f74" stroke-width="2"/>
    </svg>`;
  },

  /* Tiges qui retombent le long du côté du meuble */
  ivy() {
    const vine = (d, pts, flip) => `<path d="${d}" fill="none" stroke="#7f9a7c" stroke-width="1.6" stroke-linecap="round"/>`
      + pts.map(([x, y], i) => leaf(x, y, (i % 2 ? 140 : 215) + (flip ? 10 : 0), 0.95 + (i % 3) * 0.12, LEAF_GREENS[i % LEAF_GREENS.length])).join('');
    return `<svg class="d-ivy" viewBox="0 0 70 250" width="70" height="250" aria-hidden="true">
      ${vine('M60 2C40 6 20 14 16 40S22 80 14 110 20 160 12 200 16 232 13 246',
        [[46, 7], [30, 14], [19, 30], [16, 50], [20, 70], [17, 92], [15, 114], [18, 136], [17, 158], [14, 180], [14, 202], [15, 224], [13, 244]])}
      ${vine('M56 4C44 14 34 24 34 48S38 84 32 112 36 140 34 160',
        [[44, 16], [36, 34], [35, 56], [36, 78], [33, 100], [34, 122], [34, 144], [34, 160]], true)}
    </svg>`;
  },

  /* Petite pile de livres couchés + bougie, sur le haut du meuble */
  topRight() {
    return `<svg class="d-topright" viewBox="0 0 110 70" width="110" height="70" aria-hidden="true">
      <rect x="2" y="56" width="74" height="13" rx="2" fill="#b4a5bf"/>
      <rect x="2" y="59" width="74" height="2" fill="rgba(255,248,235,.45)"/>
      <rect x="8" y="44" width="64" height="12" rx="2" fill="#d8c29c"/>
      <rect x="5" y="33" width="68" height="11" rx="2" fill="#a7b59d"/>
      <rect x="5" y="36" width="68" height="2" fill="rgba(255,248,235,.45)"/>
      ${DECOR.candleShape(84, 22, 18, 47)}
    </svg>`;
  },

  candleShape(x, y, w, h) {
    return `<g>
      <circle cx="${x + w / 2}" cy="${y - 6}" r="11" fill="#f6d9a8" opacity=".35" class="glow"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#f4ebde"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="rgba(150,120,90,.18)"/>
      <ellipse cx="${x + w / 2}" cy="${y + 1.5}" rx="${w / 2 - 1}" ry="2" fill="#eadfce"/>
      <path d="M${x + w / 2} ${y + 1}v-4" stroke="#5d4b3e" stroke-width="1.2"/>
      <path class="flame" d="M${x + w / 2} ${y - 12}c3 4 3.5 7 0 9.5c-3.5-2.5-3-5.5 0-9.5z" fill="#f0b77b"/>
    </g>`;
  },

  /* Objets posés entre les livres */
  succulent() {
    const l = [-70, -45, -20, 0, 20, 45, 70].map((r, i) =>
      `<ellipse cx="0" cy="-9" rx="4.2" ry="10" fill="${['#9db7a3', '#b3c9b1', '#8aa794'][i % 3]}" transform="translate(23 33) rotate(${r})"/>`).join('');
    return `<svg viewBox="0 0 46 60" width="46" height="60" aria-hidden="true">${l}
      <path d="M8 31h30l-3.5 28h-23z" fill="#ece2d4"/><rect x="7" y="29" width="32" height="5" rx="2" fill="#f4ece1"/>
      <path d="M10 44h26" stroke="#d9c3a6" stroke-width="2"/></svg>`;
  },

  candle() {
    return `<svg viewBox="0 0 30 74" width="30" height="74" aria-hidden="true">${DECOR.candleShape(6, 22, 18, 52)}</svg>`;
  },

  stack() {
    return `<svg viewBox="0 0 78 50" width="78" height="50" aria-hidden="true">
      <rect x="2" y="37" width="74" height="13" rx="2" fill="#c9a48c"/><rect x="2" y="40" width="74" height="2" fill="rgba(255,248,235,.45)"/>
      <rect x="6" y="25" width="66" height="12" rx="2" fill="#9fb2bf"/>
      <rect x="3" y="14" width="70" height="11" rx="2" fill="#e0b6a6"/><rect x="3" y="17" width="70" height="2" fill="rgba(255,248,235,.45)"/>
      <circle cx="38" cy="9" r="5" fill="#cfc4b5"/><ellipse cx="38" cy="13.5" rx="6" ry="1.2" fill="rgba(0,0,0,.08)"/>
    </svg>`;
  },

  vase() {
    const stem = (d, pts) => `<path d="${d}" fill="none" stroke="#8c9c86" stroke-width="1.3"/>`
      + pts.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3.4" fill="${i % 2 ? '#a9bcae' : '#9bb0a2'}"/>`).join('');
    return `<svg viewBox="0 0 54 116" width="54" height="116" aria-hidden="true">
      ${stem('M27 78C25 50 18 30 10 6', [[11, 10], [15, 22], [18, 34], [21, 46], [23, 58]])}
      ${stem('M28 78C30 54 36 36 44 16', [[42, 20], [38, 32], [35, 44], [32, 56]])}
      ${stem('M27 78C27 60 28 40 27 26', [[27, 28], [28, 40], [27, 52], [28, 64]])}
      <path d="M17 76c-6 8-7 20-2 30 3 6 21 6 24 0 5-10 4-22-2-30z" fill="#d7c6b4"/>
      <ellipse cx="27" cy="76" rx="10" ry="2.6" fill="#e6d8c8"/>
    </svg>`;
  },

  frame() {
    return `<svg viewBox="0 0 60 74" width="60" height="74" aria-hidden="true" style="transform:rotate(-5deg);transform-origin:bottom">
      <rect x="3" y="2" width="54" height="70" rx="2" fill="#cdb08c"/>
      <rect x="9" y="8" width="42" height="58" fill="#f3ebe0"/>
      <circle cx="38" cy="24" r="6" fill="#ecc3a8"/>
      <path d="M9 52c8-10 14-12 22-4s12 2 20-6v24H9z" fill="#b5c4ac"/>
      <path d="M9 58c10-6 18-4 26 0s12 2 16 0v8H9z" fill="#9fb39a"/>
    </svg>`;
  },

  cactus() {
    return `<svg viewBox="0 0 44 78" width="44" height="78" aria-hidden="true">
      <rect x="16" y="10" width="12" height="46" rx="6" fill="#8fa794"/>
      <path d="M16 36h-5a4 4 0 0 1-4-4v-8a3 3 0 0 1 6 0v6h3" fill="#8fa794"/>
      <path d="M28 30h5v-9a3 3 0 0 1 6 0v11a4 4 0 0 1-4 4h-7" fill="#8fa794"/>
      <path d="M22 14v38" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/>
      <circle cx="22" cy="9" r="3" fill="#e9b5a5"/>
      <path d="M8 54h28l-4 24H12z" fill="#d6a184"/><rect x="6" y="51" width="32" height="6" rx="2" fill="#e3b296"/>
    </svg>`;
  },

  /* Grande plante au pied du meuble (grand écran) */
  floorPlant() {
    const big = (x, y, r, s, c) => leaf(x, y, r, s, c);
    const leaves = [
      [70, 210, -8, 4.2, 0], [62, 175, -35, 3.8, 1], [80, 150, 25, 4.0, 2], [56, 120, -20, 3.6, 3],
      [84, 100, 30, 3.4, 0], [66, 80, -5, 3.6, 4], [74, 60, 15, 3.0, 1], [48, 160, -60, 3.2, 2],
      [92, 185, 55, 3.2, 3], [60, 45, -25, 2.6, 2],
    ].map(([x, y, r, s, c]) => big(x, y, r, s, LEAF_GREENS[c])).join('');
    return `<svg class="d-floor" viewBox="0 0 140 320" width="140" height="320" aria-hidden="true">
      <path d="M70 250C68 200 72 150 66 60" stroke="#7d6a55" stroke-width="3" fill="none"/>
      <path d="M70 240C76 200 84 170 82 140" stroke="#7d6a55" stroke-width="2" fill="none"/>
      ${leaves}
      <path d="M30 246h80l-8 72H38z" fill="#dcc6a5"/>
      <path d="M33 262h74M35 278h70M36 294h68M37 308h66" stroke="#c9ae88" stroke-width="2"/>
      <rect x="27" y="240" width="86" height="10" rx="3" fill="#e5d2b5"/>
    </svg>`;
  },
};

const INLINE_DECOR = ['succulent', 'stack', 'candle', 'vase', 'frame', 'cactus'];

function decorSlot(kind) {
  return `<div class="slot decor-slot" aria-hidden="true">${DECOR[kind]()}</div>`;
}
