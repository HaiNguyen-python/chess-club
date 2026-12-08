// Original SVG art for the pieces (drawn for this site). Each piece fits a 100 x 100 box.
// Chess pieces can have friendly faces ("cute" style) for young players.
import { GLYPH } from '../games/xiangqi.js';

/** Gradients and filters every board SVG includes once. */
export const DEFS = `
<defs>
  <linearGradient id="gW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset=".6" stop-color="#ffe7b8"/><stop offset="1" stop-color="#f1c27d"/></linearGradient>
  <linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8c7cf0"/><stop offset=".55" stop-color="#5440c4"/><stop offset="1" stop-color="#2e2177"/></linearGradient>
  <radialGradient id="gWood" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff4d6"/><stop offset=".7" stop-color="#f3cf8e"/><stop offset="1" stop-color="#d9a55a"/></radialGradient>
  <radialGradient id="gRed" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".55" stop-color="#ef3b4f"/><stop offset="1" stop-color="#b0122d"/></radialGradient>
  <radialGradient id="gYel" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#ffd23f"/><stop offset="1" stop-color="#e0a100"/></radialGradient>
  <radialGradient id="gBig" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#ffb627"/><stop offset="1" stop-color="#c26a00"/></radialGradient>
  <linearGradient id="gPaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde8b8"/><stop offset=".5" stop-color="#f6d79a"/><stop offset="1" stop-color="#eec680"/></linearGradient>
  <linearGradient id="gCaro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7fffc"/><stop offset="1" stop-color="#e3f7f1"/></linearGradient>
  <radialGradient id="gMat" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#c8955a"/><stop offset=".7" stop-color="#a8733c"/><stop offset="1" stop-color="#8a5a2b"/></radialGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#1b1140" flood-opacity=".35"/></filter>
</defs>`;

const BODY = {
  p: `<circle cx="50" cy="32" r="15"/><path d="M38 45 Q50 52 62 45 L65 56 Q50 61 35 56 Z"/><path d="M34 58 Q50 63 66 58 L72 78 L28 78 Z"/>`,
  r: `<path d="M30 32 L30 16 L39 16 L39 23 L46 23 L46 16 L54 16 L54 23 L61 23 L61 16 L70 16 L70 32 L64 38 L67 76 L33 76 L36 38 Z"/>`,
  n: `<path d="M68 78 L32 78 C32 66 40 60 47 54 C39 57 29 59 25 52 C21 46 25 40 33 36 C40 32 42 24 47 18 L49 8 L56 16 C67 18 77 29 77 45 C77 60 71 67 68 78 Z"/>`,
  b: `<circle cx="50" cy="11" r="5.5"/><path d="M50 16 C64 26 68 42 60 55 L40 55 C32 42 36 26 50 16 Z"/><path d="M37 57 L63 57 L69 78 L31 78 Z"/>`,
  q: `<circle cx="22" cy="27" r="5"/><circle cx="38" cy="19" r="5"/><circle cx="50" cy="15" r="5.5"/><circle cx="62" cy="19" r="5"/><circle cx="78" cy="27" r="5"/><path d="M22 31 L34 54 L39 23 L50 50 L61 23 L66 54 L78 31 L71 66 L29 66 Z"/><path d="M29 66 L71 66 L75 80 L25 80 Z"/>`,
  k: `<rect x="45.5" y="4" width="9" height="22" rx="3"/><rect x="39" y="10" width="22" height="8" rx="3"/><path d="M26 40 Q50 18 74 40 L67 66 L33 66 Z"/><path d="M31 66 L69 66 L74 80 L26 80 Z"/>`,
};
const BASE = `<path d="M22 90 Q22 80 32 79 L68 79 Q78 80 78 90 Z"/>`;
// Decoration lines drawn on top of the body; LINE is filled in with the side's color.
const DETAIL = {
  p: '', r: `<path d="M36 38 L64 38" LINE/>`,
  n: `<path d="M56 16 C66 22 72 34 70 52" LINE/><circle cx="31" cy="46" r="2" DOT/>`,
  b: `<path d="M55 27 L46 40" LINE/>`, q: `<path d="M32 60 L68 60" LINE/>`, k: `<path d="M31 46 Q50 38 69 46" LINE/>`,
};
const STYLE = [
  { body: 'fill="url(#gW)" stroke="#7a4a1f"', line: 'fill="none" stroke="#b37a3e" stroke-width="3" stroke-linecap="round"', dot: 'fill="#7a4a1f" stroke="none"' },
  { body: 'fill="url(#gB)" stroke="#1a1150"', line: 'fill="none" stroke="#b6a9ff" stroke-width="3" stroke-linecap="round"', dot: 'fill="#ffffff" stroke="none"' },
];
// Where the friendly face goes on each piece.
const FACE = { p: [50, 33, 6], r: [50, 50, 7], n: [45, 30, 0], b: [50, 42, 6], q: [50, 55, 6.5], k: [50, 52, 7] };

function face(type, side) {
  const [x, y, gap] = FACE[type];
  const eye = side === 0 ? '#3a2412' : '#ffffff';
  const pupil = side === 0 ? '#ffffff' : '#1d1450';
  if (type === 'n') {
    return `<g class="pc-face" stroke="none"><ellipse cx="${x}" cy="${y}" rx="3.4" ry="4.2" fill="${eye}"/><circle cx="${x + 1}" cy="${y - 1.3}" r="1.2" fill="${pupil}"/><circle cx="${x + 6}" cy="${y + 8}" r="3" fill="#ff8fb1" opacity=".55"/></g>`;
  }
  return `<g class="pc-face" stroke="none">
    <ellipse cx="${x - gap}" cy="${y}" rx="2.8" ry="3.6" fill="${eye}"/><ellipse cx="${x + gap}" cy="${y}" rx="2.8" ry="3.6" fill="${eye}"/>
    <circle cx="${x - gap + .9}" cy="${y - 1.2}" r="1" fill="${pupil}"/><circle cx="${x + gap + .9}" cy="${y - 1.2}" r="1" fill="${pupil}"/>
    <path d="M${x - 3.5} ${y + 5} Q${x} ${y + 8.5} ${x + 3.5} ${y + 5}" fill="none" stroke="${eye}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="${x - gap - 3}" cy="${y + 5}" r="2.6" fill="#ff8fb1" opacity=".55"/><circle cx="${x + gap + 3}" cy="${y + 5}" r="2.6" fill="#ff8fb1" opacity=".55"/></g>`;
}

/** A chess piece: p = 'P' / 'k' etc. (upper case white). */
export function chessPiece(p, cute = true) {
  const type = p.toLowerCase(), side = p === type ? 1 : 0;
  const cls = side === 0 ? 'pc pc-w' : 'pc pc-b';
  const st = STYLE[side];
  const detail = DETAIL[type].replace(/LINE/g, st.line).replace(/DOT/g, st.dot);
  return `<g class="${cls}" filter="url(#soft)"><g ${st.body} stroke-width="3.2" stroke-linejoin="round">${BASE}${BODY[type]}</g>${detail}${cute ? face(type, side) : ''}</g>`;
}

/** A xiangqi piece: a wooden disc with the traditional character in red or black. */
export function xiangqiPiece(p) {
  const red = p === p.toUpperCase();
  const col = red ? '#c8102e' : '#1f2a44';
  return `<g class="xq" filter="url(#soft)">
    <circle cx="50" cy="50" r="45" fill="url(#gWood)" stroke="#8b5a2b" stroke-width="3"/>
    <circle cx="50" cy="50" r="36.5" fill="none" stroke="${col}" stroke-width="3"/>
    <text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-size="44" font-weight="700" fill="${col}"
      font-family="'Noto Serif SC','KaiTi','STKaiti','Songti SC','SimSun',serif">${GLYPH[p]}</text></g>`;
}

export function caroMark(player) {
  return player === 0
    ? `<g class="caro-x"><path d="M24 24 L76 76 M76 24 L24 76" stroke="#ff3d7f" stroke-width="13" stroke-linecap="round"/><path d="M24 24 L76 76 M76 24 L24 76" stroke="#ff9ec0" stroke-width="4" stroke-linecap="round" opacity=".7" transform="translate(-2 -2)"/></g>`
    : `<g class="caro-o"><circle cx="50" cy="50" r="27" fill="none" stroke="#0fb5c9" stroke-width="13"/><circle cx="48" cy="48" r="27" fill="none" stroke="#9cf0f8" stroke-width="3.5" opacity=".7" stroke-dasharray="40 200"/></g>`;
}

export function disc(player) {
  const fill = player === 0 ? 'url(#gRed)' : 'url(#gYel)';
  const ring = player === 0 ? '#8e0b24' : '#b57d00';
  return `<g class="c4-disc"><circle cx="50" cy="50" r="42" fill="${fill}" stroke="${ring}" stroke-width="3"/><circle cx="50" cy="50" r="29" fill="none" stroke="${ring}" stroke-width="2.5" opacity=".45"/><path d="M30 34 Q38 24 52 23" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"/></g>`;
}
