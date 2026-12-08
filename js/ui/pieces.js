// Original SVG art for the pieces (drawn for this site). Each piece fits a 100 x 100 box.
// v1.3: classic tournament-style (Staunton-like) chess pieces in ivory and ebony, lacquered
// wooden xiangqi discs, ink caro marks and glass Connect Four discs.
// The friendly faces are still available as an option ("cute" style) for young players.
import { GLYPH } from '../games/xiangqi.js';

/** Gradients and filters every board SVG includes once. */
export const DEFS = `
<defs>
  <linearGradient id="gW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset=".38" stop-color="#f4ead3"/><stop offset=".75" stop-color="#d9c49b"/><stop offset="1" stop-color="#b59b6c"/></linearGradient>
  <linearGradient id="gB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d6a72"/><stop offset=".3" stop-color="#3b3940"/><stop offset=".7" stop-color="#1d1c21"/><stop offset="1" stop-color="#0c0b0e"/></linearGradient>
  <linearGradient id="gWtop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="gBtop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="gWood" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f6e2b8"/><stop offset=".55" stop-color="#dcb67a"/><stop offset="1" stop-color="#a87741"/></radialGradient>
  <radialGradient id="gWoodFace" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fbedd0"/><stop offset="1" stop-color="#e6c690"/></radialGradient>
  <radialGradient id="gRed" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8f8a"/><stop offset=".5" stop-color="#d8283c"/><stop offset="1" stop-color="#7d0d1d"/></radialGradient>
  <radialGradient id="gYel" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#f2b929"/><stop offset="1" stop-color="#9c6a00"/></radialGradient>
  <radialGradient id="gBig" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#d9f5e2"/><stop offset=".45" stop-color="#5fae84"/><stop offset="1" stop-color="#1f5b3e"/></radialGradient>
  <radialGradient id="gStoneB" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#6b6b70"/><stop offset=".45" stop-color="#26262b"/><stop offset="1" stop-color="#050507"/></radialGradient>
  <radialGradient id="gStoneW" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ece8df"/><stop offset="1" stop-color="#b9b2a4"/></radialGradient>
  <linearGradient id="gPaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e3bf"/><stop offset=".5" stop-color="#ead5a8"/><stop offset="1" stop-color="#dcc28e"/></linearGradient>
  <linearGradient id="gCaro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf8f1"/><stop offset="1" stop-color="#efe8da"/></linearGradient>
  <radialGradient id="gMat" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#8a5a33"/><stop offset=".7" stop-color="#6a4022"/><stop offset="1" stop-color="#4a2a14"/></radialGradient>
  <linearGradient id="gFrame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b3a22"/><stop offset=".5" stop-color="#3f2715"/><stop offset="1" stop-color="#2a190c"/></linearGradient>
  <linearGradient id="gC4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4f8f"/><stop offset="1" stop-color="#16305f"/></linearGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="1.5" dy="3.5" stdDeviation="2.2" flood-color="#000" flood-opacity=".45"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".012 .22" numOctaves="3" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.18" result="a"/>
    <feComposite in="a" in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="speck" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 -.12" result="a"/>
    <feComposite in="a" in2="SourceGraphic" operator="in"/>
  </filter>
</defs>`;

// ---------- Chess: classic pieces drawn from a mirrored right-hand profile ----------
// A profile is a start point and a list of segments on the right half (x >= 50), top to bottom.
// ['L', x, y] is a line, ['C', x1, y1, x2, y2, x, y] a curve. The left half is the mirror image.
function sym([sx, sy], segs) {
  const m = (x) => +(100 - x).toFixed(2);
  let d = `M${sx} ${sy}`;
  const pts = [[sx, sy]];
  for (const s of segs) {
    d += s[0] === 'L' ? ` L${s[1]} ${s[2]}` : ` C${s.slice(1).join(' ')}`;
    pts.push(s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]);
  }
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i], [px, py] = pts[i];
    d += s[0] === 'L' ? ` L${m(px)} ${py}` : ` C${m(s[3])} ${s[4]} ${m(s[1])} ${s[2]} ${m(px)} ${py}`;
  }
  return d + ' Z';
}

// The shared stepped base, from the body's foot (y 70) down to the floor (y 90).
const BASE_SEGS = [['L', 64, 70], ['L', 67, 71.5], ['L', 67, 74], ['L', 63.5, 75.5],
  ['C', 70, 76.5, 75, 79, 76, 83], ['L', 76, 88], ['C', 76, 89.5, 75, 90, 73, 90], ['L', 50, 90]];

const PATHS = {
  p: [sym([50, 31.5], [['L', 57, 32.5], ['C', 60.5, 33, 61, 36, 57.5, 37], ['C', 57.5, 47, 60, 58, 64, 70], ...BASE_SEGS]),
    '<circle cx="50" cy="21.5" r="10.5"/>'],
  r: [sym([50, 12], [['L', 54, 12], ['L', 54, 18.5], ['L', 58.5, 18.5], ['L', 58.5, 12], ['L', 66.5, 12],
    ['L', 66.5, 26], ['C', 66.5, 28, 65, 29, 62, 30], ['C', 61, 44, 61.5, 57, 64.5, 70], ...BASE_SEGS])],
  b: [sym([50, 14], [['C', 59, 19, 63, 28, 61.5, 36], ['C', 61, 40, 58.5, 42.5, 55.5, 44], ['L', 60.5, 45.5], ['L', 60.5, 48.5],
    ['L', 56, 50], ['C', 56.5, 57, 59.5, 64, 64, 70], ...BASE_SEGS]), '<circle cx="50" cy="9.5" r="4.2"/>'],
  q: [sym([50, 14], [['L', 53.5, 26], ['L', 59.5, 14.5], ['L', 62, 28], ['L', 70.5, 18], ['L', 66, 36],
    ['C', 64.5, 40, 61, 42, 58, 43], ['L', 62, 45], ['L', 62, 48.5], ['L', 57, 50], ['C', 57, 57, 60, 64, 64.5, 70], ...BASE_SEGS]),
    '<circle cx="50" cy="10" r="4.4"/><circle cx="59.8" cy="12.3" r="3.3"/><circle cx="40.2" cy="12.3" r="3.3"/><circle cx="71" cy="16" r="3.3"/><circle cx="29" cy="16" r="3.3"/>'],
  k: [sym([50, 21], [['L', 55, 21], ['C', 63, 21, 69, 26, 67.5, 33], ['C', 66.5, 38, 62, 41.5, 58, 43], ['L', 62, 45], ['L', 62, 48.5],
    ['L', 57, 50], ['C', 57, 57, 60, 64, 64.5, 70], ...BASE_SEGS]),
    '<path d="M47 3.5 H53 V8 H57.5 V13.5 H53 V21.5 H47 V13.5 H42.5 V8 H47 Z"/>'],
  n: [`M64.5 70 C62 59 63 51 67 44 C71.5 36 72 25 64 17 C59.5 12.5 53.5 11 49 11.5 L46.5 5.5 L42.5 12.5
      C35 15 28 22 24.5 31 C22.5 36 23 40 26.5 41.5 C29.5 42.8 33 41.5 36 39.5 L38.5 41.5 C41.5 42 44.5 41 46.5 39.5
      C46 48 40 54 37 60 C35.5 63.5 35.5 67 36 70 Z`, sym([50, 70], BASE_SEGS)],
};
// Decorations: collar bands and the bishop's mitre cut, drawn as fine lines over the body.
const DETAIL = {
  p: 'M43.5 37 H56.5',
  r: 'M37.5 30 H62.5 M36 65 H64',
  b: 'M44.5 45.5 H55.5 M44 49.5 H56 M53.5 23 L46.5 33',
  q: 'M42 43 H58 M43 49.5 H57 M35.5 65 H64.5',
  k: 'M42 43 H58 M43 49.5 H57 M35.5 65 H64.5',
  n: 'M50 13 C58 16 64.5 24 66 34 M31 30.5 L35 29',
};

const STYLE = [
  { fill: 'url(#gW)', stroke: '#3d2c14', line: '#7a5a2c', top: 'url(#gWtop)', eye: '#3d2c14' },
  { fill: 'url(#gB)', stroke: '#000', line: '#a8a3ad', top: 'url(#gBtop)', eye: '#e9e4d8' },
];

/** A chess piece: p = 'P' / 'k' etc. (upper case white). */
export function chessPiece(p, cute = false) {
  const type = p.toLowerCase(), side = p === type ? 1 : 0;
  const st = STYLE[side];
  const [body, extra = ''] = PATHS[type];
  const bodyEl = body.startsWith('M') && !body.includes('<') ? `<path d="${body}"/>` : body;
  const extraEl = extra.startsWith('M') ? `<path d="${extra}"/>` : extra;
  const eye = type === 'n' ? `<circle cx="40.5" cy="25.5" r="2.1" fill="${st.eye}" stroke="none"/>` : '';
  return `<g class="pc ${side === 0 ? 'pc-w' : 'pc-b'}" filter="url(#soft)">
    <g fill="${st.fill}" stroke="${st.stroke}" stroke-width="2.1" stroke-linejoin="round">${extraEl}${bodyEl}</g>
    <g fill="${st.top}" stroke="none" opacity=".9">${extraEl}</g>
    <path d="${DETAIL[type]}" fill="none" stroke="${st.line}" stroke-width="1.7" stroke-linecap="round"/>${eye}
    ${cute ? face(type, side) : ''}</g>`;
}

// Optional friendly faces for young players (Settings → "Smiley chess pieces").
const FACE = { p: [50, 22, 4.5], r: [50, 46, 6], n: [41, 25, 0], b: [50, 31, 5], q: [50, 33, 5.5], k: [50, 32, 6] };
function face(type, side) {
  if (type === 'n') return '';
  const [x, y, gap] = FACE[type];
  const eye = side === 0 ? '#3d2c14' : '#f4ead3';
  return `<g class="pc-face" stroke="none">
    <circle cx="${x - gap}" cy="${y}" r="2.2" fill="${eye}"/><circle cx="${x + gap}" cy="${y}" r="2.2" fill="${eye}"/>
    <path d="M${x - 3} ${y + 4.5} Q${x} ${y + 7.5} ${x + 3} ${y + 4.5}" fill="none" stroke="${eye}" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="${x - gap - 2.5}" cy="${y + 4}" r="2.2" fill="#e8798f" opacity=".45"/><circle cx="${x + gap + 2.5}" cy="${y + 4}" r="2.2" fill="#e8798f" opacity=".45"/></g>`;
}

/** A xiangqi piece: a lacquered wooden disc with the character carved in red or black. */
export function xiangqiPiece(p) {
  const red = p === p.toUpperCase();
  const col = red ? '#a3121f' : '#1b1d24';
  return `<g class="xq" filter="url(#soft)">
    <circle cx="50" cy="52" r="45" fill="#6b4320"/>
    <circle cx="50" cy="49" r="45" fill="url(#gWood)" stroke="#5a3616" stroke-width="2"/>
    <circle cx="50" cy="49" r="37" fill="url(#gWoodFace)" stroke="#8a5a2b" stroke-width="1.2" opacity=".95"/>
    <circle cx="50" cy="49" r="33.5" fill="none" stroke="${col}" stroke-width="2.2"/>
    <text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-size="40" font-weight="700" fill="${col}"
      font-family="'Noto Serif SC','KaiTi','STKaiti','Songti SC','SimSun',serif">${GLYPH[p]}</text>
    <path d="M22 32 A34 34 0 0 1 46 15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/></g>`;
}

/** Caro marks in ink: a crimson X and a navy O, like pen on squared paper. */
export function caroMark(player) {
  return player === 0
    ? `<g class="caro-x"><path d="M27 25 L74 75 M73 26 L26 74" stroke="#000" stroke-width="12" stroke-linecap="round" opacity=".12" transform="translate(1.5 2.5)"/>
      <path d="M27 25 L74 75 M73 26 L26 74" stroke="#9b1c2c" stroke-width="11" stroke-linecap="round"/>
      <path d="M29 27 L72 73" stroke="#d65a68" stroke-width="2.5" stroke-linecap="round" opacity=".55"/></g>`
    : `<g class="caro-o"><circle cx="51.5" cy="52.5" r="25" fill="none" stroke="#000" stroke-width="11" opacity=".12"/>
      <circle cx="50" cy="50" r="25" fill="none" stroke="#1d3d6e" stroke-width="10.5"/>
      <path d="M33 38 A20 20 0 0 1 52 29" fill="none" stroke="#7f9fd0" stroke-width="2.5" stroke-linecap="round" opacity=".6"/></g>`;
}

export function disc(player) {
  const fill = player === 0 ? 'url(#gRed)' : 'url(#gYel)';
  const ring = player === 0 ? '#5e0a16' : '#7a5200';
  return `<g class="c4-disc"><circle cx="50" cy="50" r="42" fill="${fill}" stroke="${ring}" stroke-width="2"/>
    <circle cx="50" cy="50" r="31" fill="none" stroke="${ring}" stroke-width="2" opacity=".35"/>
    <circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-width="1.2" opacity=".18"/>
    <path d="M27 36 Q36 22 54 21" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".45"/></g>`;
}
