// Original SVG art for the pieces (drawn for this site). Each piece fits a 100 x 100 box.
// v1.3: classic tournament-style (Staunton-like) chess pieces in ivory and ebony, lacquered
// wooden xiangqi discs, ink caro marks and glass Connect Four discs.
// The friendly faces are still available as an option ("cute" style) for young players.
import { GLYPH } from '../games/xiangqi.js';
import { CBURNETT } from './cburnett.js';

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
  <radialGradient id="gEmber" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffe0a3"/><stop offset=".3" stop-color="#ff8a2b"/><stop offset=".7" stop-color="#d93a0c"/><stop offset="1" stop-color="#6e1604"/></radialGradient>
  <radialGradient id="gIce" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#a5e9ff"/><stop offset=".7" stop-color="#2d9fd4"/><stop offset="1" stop-color="#0b4a70"/></radialGradient>
  <radialGradient id="gYel" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#f2b929"/><stop offset="1" stop-color="#9c6a00"/></radialGradient>
  <radialGradient id="gBig" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#d9f5e2"/><stop offset=".45" stop-color="#5fae84"/><stop offset="1" stop-color="#1f5b3e"/></radialGradient>
  <radialGradient id="gStoneB" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#6b6b70"/><stop offset=".45" stop-color="#26262b"/><stop offset="1" stop-color="#050507"/></radialGradient>
  <radialGradient id="gStoneW" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ece8df"/><stop offset="1" stop-color="#b9b2a4"/></radialGradient>
  <linearGradient id="gPaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e3bf"/><stop offset=".5" stop-color="#ead5a8"/><stop offset="1" stop-color="#dcc28e"/></linearGradient>
  <linearGradient id="gCaro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf8f1"/><stop offset="1" stop-color="#efe8da"/></linearGradient>
  <radialGradient id="gMat" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#8a5a33"/><stop offset=".7" stop-color="#6a4022"/><stop offset="1" stop-color="#4a2a14"/></radialGradient>
  <linearGradient id="gFrame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b3a22"/><stop offset=".5" stop-color="#3f2715"/><stop offset="1" stop-color="#2a190c"/></linearGradient>
  <linearGradient id="gC4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4f8f"/><stop offset="1" stop-color="#16305f"/></linearGradient>
  <linearGradient id="hW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#e9e4d8"/><stop offset="1" stop-color="#9c9586"/></linearGradient>
  <linearGradient id="hWc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f86e8"/><stop offset="1" stop-color="#1a3778"/></linearGradient>
  <linearGradient id="hWs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2c8"/><stop offset="1" stop-color="#c79b75"/></linearGradient>
  <linearGradient id="hB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6c707c"/><stop offset=".4" stop-color="#2a2c33"/><stop offset="1" stop-color="#0a0b0e"/></linearGradient>
  <linearGradient id="hBc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9304a"/><stop offset="1" stop-color="#5c0a17"/></linearGradient>
  <linearGradient id="hBs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4d57"/><stop offset="1" stop-color="#16171b"/></linearGradient>
  <radialGradient id="hOrbW" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#8fd3ff"/><stop offset="1" stop-color="#1e6fd9"/></radialGradient>
  <radialGradient id="hOrbB" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff2c4"/><stop offset=".4" stop-color="#ff5a3c"/><stop offset="1" stop-color="#8a0d18"/></radialGradient>
  <filter id="pcShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.4" flood-color="#000" flood-opacity=".28"/></filter>
  <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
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

/** Which chess set to draw: 'standard' (tournament pieces, the default), 'classic' (3D wood) or 'heroes'. */
let pieceStyle = 'standard';
export const setPieceStyle = (st) => { pieceStyle = ['arena', 'classic', 'heroes'].includes(st) ? st : 'standard'; };
export const getPieceStyle = () => pieceStyle;

/** The painted "Ember and Ice" set: pictures kept once in the page (ui/sprite.js) and reused by reference. */
export const arenaFile = (p) => `art/${p === p.toUpperCase() ? 'w' : 'b'}${p.toUpperCase()}.webp`;
function arenaPiece(p) {
  const white = p === p.toUpperCase();
  return `<g class="pc arena ${white ? 'pc-w' : 'pc-b'}"><ellipse cx="50" cy="90" rx="27" ry="7" fill="#000" opacity=".38"/><use href="#ar-${white ? 'w' : 'b'}${p.toUpperCase()}"/></g>`;
}

/** The standard tournament set, scaled from its 45 x 45 box into the 100 x 100 piece box. */
function standardPiece(p) {
  const white = p === p.toUpperCase();
  return `<g class="pc std ${white ? 'pc-w' : 'pc-b'}" filter="url(#pcShadow)"><g transform="translate(-.5 1) scale(2.2222)">${CBURNETT[p]}</g></g>`;
}

/** A chess piece: p = 'P' / 'k' etc. (upper case white). */
export function chessPiece(p, cute = false) {
  if (pieceStyle === 'arena' && !cute) return arenaPiece(p);
  if (pieceStyle === 'standard' && !cute) return standardPiece(p);
  if (pieceStyle === 'heroes') return heroPiece(p);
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


// ---------- Heroes: chess pieces as armored figures ----------
// White: silver armor, royal blue cloth, gold trim. Black: dark steel, crimson cloth, glowing red eyes.
const HERO = [
  { metal: 'url(#hW)', cloth: 'url(#hWc)', skin: 'url(#hWs)', trim: '#d8ad4c', line: '#2a2418', hair: '#c9963c', fur: '#f3ecdc', eye: '#1b2233', eyeGlow: false, orb: 'url(#hOrbW)', wood: '#6b4a2a', shade: '#0d1220' },
  { metal: 'url(#hB)', cloth: 'url(#hBc)', skin: 'url(#hBs)', trim: '#c79a4a', line: '#000', hair: '#7d808c', fur: '#3a3b44', eye: '#ff3b3b', eyeGlow: true, orb: 'url(#hOrbB)', wood: '#3a2616', shade: '#050608' },
];
function heroEyes(c, x, y, gap, r = 1.5) {
  if (c.eyeGlow) return `<g fill="${c.eye}" filter="url(#glow)"><circle cx="${x - gap}" cy="${y}" r="${r}"/><circle cx="${x + gap}" cy="${y}" r="${r}"/></g>`;
  // White side: narrow eyes under firm brows, a calm and serious look.
  const e = r * .8;
  return `<g fill="${c.eye}" stroke="none"><ellipse cx="${x - gap}" cy="${y + .2}" rx="${e * 1.15}" ry="${e * .7}"/><ellipse cx="${x + gap}" cy="${y + .2}" rx="${e * 1.15}" ry="${e * .7}"/></g>
    <path d="M${x - gap - 2.2} ${y - 2.3} L${x - gap + 1.8} ${y - 1.2} M${x + gap + 2.2} ${y - 2.3} L${x + gap - 1.8} ${y - 1.2}" stroke="${c.eye}" stroke-width="1.1" fill="none"/>`;
}
const HERO_ART = {
  p: (c) => `
    <path d="M67 84 V22" stroke="${c.wood}" stroke-width="2.6"/><path d="M67 11 L70.5 22 H63.5 Z" fill="${c.metal}"/>
    <path d="M38 85 L40 58 Q50 52 60 58 L62 85 Z" fill="${c.cloth}"/>
    <path d="M40 71 H60" stroke="${c.trim}" stroke-width="3"/>
    <circle cx="39.5" cy="58.5" r="5" fill="${c.metal}"/><circle cx="60.5" cy="58.5" r="5" fill="${c.metal}"/>
    <circle cx="50" cy="45" r="8.5" fill="${c.skin}"/>
    <path d="M40.5 45 Q40.5 31 50 31 Q59.5 31 59.5 45 L56.5 45 V41.5 H43.5 V45 Z" fill="${c.metal}"/><path d="M48.8 40 h2.4 v8.5 h-2.4 z" fill="${c.metal}"/>
    ${heroEyes(c, 50, 45.5, 3.6, 1.3)}
    <circle cx="36" cy="71" r="9.5" fill="${c.metal}"/><circle cx="36" cy="71" r="6.5" fill="none" stroke="${c.trim}" stroke-width="1.8"/><circle cx="36" cy="71" r="2" fill="${c.trim}"/>`,
  r: (c) => `
    <path d="M30 85 L33.5 52 Q50 45 66.5 52 L70 85 Z" fill="${c.metal}"/>
    <path d="M44.5 55 H55.5 L56.5 85 H43.5 Z" fill="${c.cloth}"/>
    <ellipse cx="33" cy="53" rx="8.5" ry="6.5" fill="${c.metal}"/><ellipse cx="67" cy="53" rx="8.5" ry="6.5" fill="${c.metal}"/>
    <path d="M37.5 47 V23 H43 V28 H47.3 V23 H52.7 V28 H57 V23 H62.5 V47 Z" fill="${c.metal}"/>
    <rect x="41.5" y="34" width="17" height="4.5" rx="1" fill="${c.shade}" stroke="none"/>${heroEyes(c, 50, 36.2, 4.2, 1.3)}
    <path d="M48.4 61 H51.6 V80 L50 84 L48.4 80 Z" fill="${c.metal}"/><rect x="42.5" y="58" width="15" height="3.4" rx="1" fill="${c.trim}"/><circle cx="50" cy="55.5" r="2.4" fill="${c.trim}"/>`,
  b: (c) => `
    <path d="M31 84 V20" stroke="${c.wood}" stroke-width="2.6"/><circle cx="31" cy="16" r="5.2" fill="${c.orb}" filter="url(#glow)"/>
    <path d="M33.5 85 Q38 66 40 56 Q50 50 60 56 Q62 66 66.5 85 Z" fill="${c.metal}"/>
    <path d="M50 57 V85" stroke="${c.trim}" stroke-width="3"/><path d="M42 72 H58" stroke="${c.trim}" stroke-width="1.6" opacity=".8"/>
    <path d="M37.5 54 Q36.5 34 50 11 Q63.5 34 62.5 54 Q56 48 50 48 Q44 48 37.5 54 Z" fill="${c.cloth}"/>
    <path d="M55 22 L47 35" stroke="${c.trim}" stroke-width="2"/>
    <ellipse cx="50" cy="41.5" rx="6.8" ry="7.8" fill="${c.shade}" stroke="none"/>
    <g fill="${c.eyeGlow ? '#ff3b3b' : '#ffd56b'}" filter="url(#glow)"><circle cx="47.3" cy="41" r="1.3"/><circle cx="52.7" cy="41" r="1.3"/></g>`,
  n: (c) => `
    <path d="M71 84 V12" stroke="${c.wood}" stroke-width="2.6"/><path d="M71 13 L82 16.5 L71 20 Z" fill="${c.cloth}"/>
    <path d="M32.5 59 Q27.5 73 29.5 86 H70.5 Q72.5 73 67.5 59 Z" fill="${c.cloth}"/>
    <path d="M36 85 L38 56 Q50 50 62 56 L64 85 Z" fill="${c.metal}"/><path d="M41 66 H59 M42 74 H58" stroke="${c.trim}" stroke-width="1.8"/>
    <path d="M40.5 47 Q40.5 31 50 31 Q59.5 31 59.5 47 L59.5 50 H40.5 Z" fill="${c.metal}"/>
    <rect x="42.5" y="38.2" width="15" height="3.6" rx="1" fill="${c.shade}" stroke="none"/>${heroEyes(c, 50, 40, 3.8, 1.25)}
    <path d="M50 42 V49 M46 44 V48 M54 44 V48" stroke="${c.shade}" stroke-width="1.2"/>
    <path d="M49 31 C47.5 25 46 21 47 15.5 L48.8 11.5 L50.8 14.8 C56.5 15.5 61 19.5 61.5 25 L57 25.5 C56 23.5 54 23 52.6 24.6 C53.6 26.8 53.5 29 52 31 Z" fill="${c.trim}"/>`,
  q: (c) => `
    <path d="M69 84 V24" stroke="${c.trim}" stroke-width="2.4"/><circle cx="69" cy="19.5" r="5.4" fill="${c.orb}" filter="url(#glow)"/>
    <path d="M38.5 40 Q37.5 56 35 63 Q50 59 65 63 Q62.5 56 61.5 40 Z" fill="${c.hair}"/>
    <path d="M29.5 86 Q38 70 41 56 Q50 51 59 56 Q62 70 70.5 86 Z" fill="${c.cloth}"/>
    <path d="M42 56 Q50 52 58 56 L56 67 H44 Z" fill="${c.metal}"/><path d="M43.5 67 H56.5" stroke="${c.trim}" stroke-width="2.4"/>
    <path d="M38 79 Q50 74 62 79" stroke="${c.trim}" stroke-width="1.6" fill="none" opacity=".8"/>
    <ellipse cx="50" cy="42.5" rx="7.6" ry="8.8" fill="${c.skin}"/>${heroEyes(c, 50, 42.5, 3, 1.2)}
    <path d="M40.5 35 L42.5 24 L46.5 31 L50 18 L53.5 31 L57.5 24 L59.5 35 Z" fill="${c.trim}"/><circle cx="50" cy="29" r="1.9" fill="${c.eyeGlow ? '#ff3b3b' : '#4f86e8'}"/>`,
  k: (c) => `
    <path d="M29.5 86 Q31.5 64 38 54 H62 Q68.5 64 70.5 86 Z" fill="${c.cloth}"/>
    <path d="M38.5 86 L40 56 Q50 51 60 56 L61.5 86 Z" fill="${c.metal}"/>
    <path d="M48.3 62 H51.7 V82 L50 85.5 L48.3 82 Z" fill="${c.metal}"/><rect x="43" y="59.5" width="14" height="3.2" rx="1" fill="${c.trim}"/>
    <ellipse cx="50" cy="54.5" rx="13.5" ry="4.6" fill="${c.fur}"/>
    <ellipse cx="50" cy="42" rx="8" ry="9" fill="${c.skin}"/>${heroEyes(c, 50, 41, 3.2, 1.25)}
    <path d="M42 44 Q50 60 58 44 Q50 49.5 42 44 Z" fill="${c.hair}"/>
    <path d="M40 36 V25.5 L44 30 L47 22.5 L50 27.5 L53 22.5 L56 30 L60 25.5 V36 Z" fill="${c.trim}"/>
    <path d="M48.5 10 h3 v4 h3.5 v3 h-3.5 v5 h-3 v-5 h-3.5 v-3 h3.5 z" fill="${c.trim}"/>`,
};
function heroPiece(p) {
  const type = p.toLowerCase(), side = p === type ? 1 : 0;
  const c = HERO[side];
  const art = HERO_ART[type](c);
  const lift = type === 'p' ? ' transform="translate(5 9) scale(.9)"' : '';
  return `<g class="pc hero ${side === 0 ? 'pc-w' : 'pc-b'}" filter="url(#soft)">
    <ellipse cx="50" cy="90.5" rx="29" ry="6" fill="${side === 0 ? '#8d8473' : '#050507'}" stroke="${c.line}" stroke-width="1.4"/>
    <ellipse cx="50" cy="86.5" rx="27" ry="5.5" fill="${c.metal}" stroke="${c.line}" stroke-width="1.4"/>
    <path d="M24 86.5 Q50 93 76 86.5" fill="none" stroke="${c.trim}" stroke-width="1.4" opacity=".9"/>
    <g${lift} stroke="${c.line}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${art}</g></g>`;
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

/** Gomoku marks: a burning X and a ring of ice, matched to the stone board. */
export function caroMark(player) {
  return player === 0
    ? `<g class="caro-x" fill="none" stroke-linecap="round"><path d="M27 27 L73 73 M73 27 L27 73" stroke="#ff5a12" stroke-width="24" opacity=".22"/>
      <path d="M27 27 L73 73 M73 27 L27 73" stroke="#d8430c" stroke-width="14"/>
      <path d="M27 27 L73 73 M73 27 L27 73" stroke="#ff9a3c" stroke-width="8"/>
      <path d="M31 31 L69 69 M69 31 L31 69" stroke="#fff0c2" stroke-width="2.6"/></g>`
    : `<g class="caro-o" fill="none"><circle cx="50" cy="50" r="25" stroke="#38c6ff" stroke-width="22" opacity=".2"/>
      <circle cx="50" cy="50" r="25" stroke="#1f86b8" stroke-width="13"/>
      <circle cx="50" cy="50" r="25" stroke="#8fe3ff" stroke-width="7.5"/>
      <path d="M31 42 A21 21 0 0 1 58 30" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
}

export function disc(player) {
  const fill = player === 0 ? 'url(#gEmber)' : 'url(#gIce)';
  const ring = player === 0 ? '#6e1604' : '#0b4a70';
  return `<g class="c4-disc"><circle cx="50" cy="50" r="42" fill="${fill}" stroke="${ring}" stroke-width="2"/>
    <circle cx="50" cy="50" r="31" fill="none" stroke="${ring}" stroke-width="2" opacity=".35"/>
    <circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-width="1.2" opacity=".18"/>
    <path d="M27 36 Q36 22 54 21" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".45"/></g>`;
}

/** A checkers piece: 'r' / 'b' men, 'R' / 'B' kings, drawn in a 100x100 box as a turned wooden draught. */
export function checkerPiece(p) {
  const red = p === 'r' || p === 'R', king = p === 'R' || p === 'B';
  const fill = red ? 'url(#gEmber)' : 'url(#gStoneB)';
  const rim = red ? '#6e1604' : '#05070a';
  const ring = red ? '#ffe3b8' : '#9fc4d6';
  const crown = king
    ? `<path d="M31 56 L35 38 L43 48 L50 33 L57 48 L65 38 L69 56 Z" fill="url(#gYel)" stroke="#7a5200" stroke-width="2" stroke-linejoin="round"/>
       <rect x="31" y="55" width="38" height="6" rx="2" fill="url(#gYel)" stroke="#7a5200" stroke-width="1.6"/>
       <circle cx="35" cy="37" r="2.6" fill="#fff3c4"/><circle cx="50" cy="32" r="2.8" fill="#fff3c4"/><circle cx="65" cy="37" r="2.6" fill="#fff3c4"/>`
    : '';
  return `<g class="ck-piece ${red ? 'ck-red' : 'ck-black'}${king ? ' ck-king' : ''}">
    <ellipse cx="50" cy="58" rx="40" ry="34" fill="#000" opacity=".35"/>
    <ellipse cx="50" cy="54" rx="40" ry="34" fill="${rim}"/>
    <ellipse cx="50" cy="48" rx="40" ry="34" fill="${fill}" stroke="${rim}" stroke-width="2"/>
    <ellipse cx="50" cy="48" rx="29" ry="24" fill="none" stroke="${ring}" stroke-width="2" opacity=".45"/>
    <ellipse cx="50" cy="48" rx="20" ry="16" fill="none" stroke="${ring}" stroke-width="1.4" opacity=".3"/>
    <path d="M22 38 Q34 22 56 20" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity="${red ? '.4' : '.22'}"/>
    ${crown}</g>`;
}
