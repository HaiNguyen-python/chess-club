// Artwork for the lobby: the hero scene and a small scene on each game card.
// Everything is drawn in SVG with the same pieces as the boards, so it stays sharp and light.
import { DEFS, chessPiece, xiangqiPiece, caroMark, disc } from './pieces.js';

const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;

/** A soft spotlight on a dark stage, shared by the scenes. */
function stage(w, h, glow) {
  return `<radialGradient id="st-${glow}" cx=".5" cy=".15" r=".9"><stop offset="0" stop-color="${glow}" stop-opacity=".55"/><stop offset=".55" stop-color="${glow}" stop-opacity=".08"/><stop offset="1" stop-color="#0a0e1a" stop-opacity="0"/></radialGradient>
    <rect width="${w}" height="${h}" fill="#0f1527"/><rect width="${w}" height="${h}" fill="url(#st-${glow})"/>`;
}

/** Board squares seen at an angle, for the chess scenes. */
function perspectiveBoard(x0, y0, w, rows, cols, light, dark, tilt = 0.42) {
  const out = [];
  const cw = w / cols, ch = cw * tilt;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = 1 + r * 0.06; // nearer rows are a little wider
      const k2 = 1 + (r + 1) * 0.06;
      const cx = x0 + w / 2;
      const xa = cx + (c * cw - w / 2) * k, xb = cx + ((c + 1) * cw - w / 2) * k;
      const xc = cx + ((c + 1) * cw - w / 2) * k2, xd = cx + (c * cw - w / 2) * k2;
      const ya = y0 + r * ch * (1 + r * 0.03), yb = y0 + (r + 1) * ch * (1 + (r + 1) * 0.03);
      out.push(`<path d="M${xa.toFixed(1)} ${ya.toFixed(1)} L${xb.toFixed(1)} ${ya.toFixed(1)} L${xc.toFixed(1)} ${yb.toFixed(1)} L${xd.toFixed(1)} ${yb.toFixed(1)} Z" fill="${(r + c) % 2 ? dark : light}"/>`);
    }
  }
  return out.join('');
}

/** The big scene at the top of the lobby. */
export function heroArt() {
  return `<svg viewBox="0 70 520 250" class="hero-svg">${DEFS}
    <defs><radialGradient id="heroGlow" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#e8cf96" stop-opacity=".35"/><stop offset=".6" stop-color="#c9a45c" stop-opacity=".06"/><stop offset="1" stop-color="#0a0e1a" stop-opacity="0"/></radialGradient>
      <linearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#0b1020" stop-opacity="0"/><stop offset="1" stop-color="#0b1020" stop-opacity=".95"/></linearGradient></defs>
    <ellipse cx="260" cy="200" rx="250" ry="170" fill="url(#heroGlow)"/>
    <g opacity=".95">${perspectiveBoard(70, 205, 380, 5, 8, '#e6cfa3', '#8c5a34')}</g>
    <rect x="0" y="200" width="520" height="160" fill="url(#heroFade)"/>
    <ellipse cx="185" cy="262" rx="44" ry="9" fill="#000" opacity=".35"/>
    <ellipse cx="275" cy="250" rx="52" ry="10" fill="#000" opacity=".35"/>
    <ellipse cx="362" cy="266" rx="40" ry="8" fill="#000" opacity=".35"/>
    ${at(130, 155, 1.1, chessPiece('n'))}
    ${at(205, 95, 1.55, chessPiece('K'))}
    ${at(315, 170, 0.95, chessPiece('p'))}
    ${at(380, 190, 0.8, chessPiece('P'))}
  </svg>`;
}

/** The small scene on each game card (320 x 150). */
export function cardArt(id) {
  const W = 320, H = 150;
  const wrap = (glow, inner) => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${DEFS}<defs></defs>${stage(W, H, glow)}${inner}</svg>`;
  switch (id) {
    case 'chess':
      return wrap('#c9a45c', `${perspectiveBoard(40, 92, 240, 3, 8, '#e6cfa3', '#8c5a34', 0.3)}
        ${at(78, 40, 0.62, chessPiece('n'))}${at(128, 18, 0.85, chessPiece('Q'))}${at(196, 46, 0.58, chessPiece('b'))}`);
    case 'xiangqi': {
      const lines = [];
      for (let k = 0; k < 7; k++) lines.push(`<line x1="${40 + k * 40}" y1="60" x2="${40 + k * 40}" y2="150" stroke="#5a3a1a" stroke-width="1.5" opacity=".6"/>`);
      for (let k = 0; k < 3; k++) lines.push(`<line x1="40" y1="${70 + k * 30}" x2="280" y2="${70 + k * 30}" stroke="#5a3a1a" stroke-width="1.5" opacity=".6"/>`);
      return wrap('#b8323f', `<path d="M20 58 L300 52 L310 150 L10 150 Z" fill="url(#gPaper)" opacity=".92"/>${lines.join('')}
        ${at(56, 50, 0.6, xiangqiPiece('K'))}${at(132, 34, 0.7, xiangqiPiece('c'))}${at(212, 56, 0.58, xiangqiPiece('H'))}`);
    }
    case 'caro': {
      const lines = [];
      for (let k = 0; k <= 9; k++) lines.push(`<line x1="${20 + k * 32}" y1="6" x2="${20 + k * 32}" y2="150" stroke="#9fb0c8" stroke-width="1"/>`);
      for (let k = 0; k <= 5; k++) lines.push(`<line x1="14" y1="${10 + k * 32}" x2="306" y2="${10 + k * 32}" stroke="#9fb0c8" stroke-width="1"/>`);
      const mk = (c, r, p) => at(20 + c * 32, 10 + r * 32, 0.32, caroMark(p));
      return wrap('#2b8a7e', `<rect x="14" y="6" width="292" height="150" rx="6" fill="url(#gCaro)"/>${lines.join('')}
        ${mk(2, 0, 0)}${mk(3, 1, 0)}${mk(4, 2, 0)}${mk(5, 3, 0)}${mk(3, 0, 1)}${mk(4, 1, 1)}${mk(5, 2, 1)}${mk(6, 1, 1)}
        <line x1="100" y1="26" x2="196" y2="122" stroke="#c9a45c" stroke-width="5" stroke-linecap="round" opacity=".85"/>`);
    }
    case 'connect4': {
      const cells = [];
      const disc_ = [[1, 2, 0], [2, 2, 1], [2, 1, 0], [3, 2, 0], [3, 1, 1], [3, 0, 0], [4, 2, 1], [4, 1, 1]];
      for (const [c, r, p] of disc_) cells.push(at(38 + c * 42, 22 + r * 42, 0.4, disc(p)));
      const holes = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) holes.push(`<circle cx="${58 + c * 42}" cy="${42 + r * 42}" r="17" fill="#000"/>`);
      return wrap('#3a74b8', `<mask id="c4m"><rect width="320" height="150" fill="#fff"/>${holes.join('')}</mask>
        <rect x="30" y="14" width="256" height="150" fill="#0b1224"/>${cells.join('')}
        <rect x="30" y="14" width="256" height="150" rx="14" fill="url(#gC4)" mask="url(#c4m)"/>
        ${at(206, -26, 0.4, disc(0))}`);
    }
    case 'oanquan': {
      const peb = (x, y, n, seed) => {
        const out = [];
        for (let k = 0; k < n; k++) {
          const a = k * 2.4 + seed, r = 3 + 4.2 * Math.sqrt(k);
          const cols = ['#a7aaa8', '#cbbfa8', '#7c8580', '#b9a488', '#8f877c'];
          out.push(`<ellipse cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.85).toFixed(1)}" rx="4.6" ry="3.9" fill="${cols[(k + seed) % 5]}" stroke="#2a1a0c" stroke-width=".6"/>`);
        }
        return out.join('');
      };
      const sq = [];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
        const x = 82 + c * 33, y = 42 + r * 38;
        sq.push(`<rect x="${x}" y="${y}" width="29" height="34" rx="6" fill="#3b2311" stroke="#a37a4c" stroke-width="1" opacity=".9"/>${peb(x + 14.5, y + 17, 5, c + r)}`);
      }
      return wrap('#3f8a5a', `<path d="M82 36 H246 A46 46 0 0 1 246 120 H82 A46 46 0 0 1 82 36 Z" fill="url(#gMat)" stroke="#2a190c" stroke-width="3"/>
        <path d="M82 36 H246 A46 46 0 0 1 246 120 H82 A46 46 0 0 1 82 36 Z" fill="#000" filter="url(#grain)" opacity=".5"/>${sq.join('')}
        <ellipse cx="62" cy="78" rx="16" ry="13" fill="url(#gBig)" stroke="#123a26" stroke-width="1.5"/><ellipse cx="58" cy="73" rx="5" ry="3" fill="#fff" opacity=".45"/>
        <ellipse cx="266" cy="78" rx="16" ry="13" fill="url(#gBig)" stroke="#123a26" stroke-width="1.5"/><ellipse cx="262" cy="73" rx="5" ry="3" fill="#fff" opacity=".45"/>`);
    }
    case 'loto': {
      const nums = [[3, 21, '', 47, '', 62, '', 80, ''], ['', 15, 33, '', 56, '', 71, '', 88]];
      const cells = [];
      nums.forEach((row, r) => row.forEach((n, c) => {
        const x = 46 + c * 25, y = 70 + r * 25;
        cells.push(n === '' ? `<rect x="${x}" y="${y}" width="22" height="22" rx="3" fill="#ecdcc0"/>`
          : `<rect x="${x}" y="${y}" width="22" height="22" rx="3" fill="#fffaf0" stroke="#d9c3a0"/><text x="${x + 11}" y="${y + 15.5}" text-anchor="middle" font-size="11" font-weight="700" fill="#7d1023" font-family="'Be Vietnam Pro',sans-serif">${n}</text>`);
        if (n === 21 || n === 56) cells.push(`<circle cx="${x + 11}" cy="${y + 11}" r="9" fill="#b8323f" opacity=".85"/><text x="${x + 11}" y="${y + 15.5}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="'Be Vietnam Pro',sans-serif">${n}</text>`);
      }));
      const lantern = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><line x1="0" y1="-30" x2="0" y2="-12" stroke="#c9a45c" stroke-width="1.5"/>
        <rect x="-8" y="-13" width="16" height="5" rx="1.5" fill="#c9a45c"/><ellipse cx="0" cy="6" rx="18" ry="16" fill="#c4202f"/><ellipse cx="0" cy="6" rx="18" ry="16" fill="#ffb15c" opacity=".25"/>
        <path d="M-10 -5 Q0 6 -10 18 M10 -5 Q0 6 10 18 M0 -9 V21" stroke="#7d1023" stroke-width="1" fill="none" opacity=".6"/>
        <rect x="-6" y="20" width="12" height="4" rx="1.5" fill="#c9a45c"/><path d="M0 24 V38" stroke="#c9a45c" stroke-width="2"/></g>`;
      return wrap('#b83a5e', `${lantern(34, 32, 0.9)}${lantern(292, 28, 0.8)}
        <rect x="40" y="64" width="240" height="62" rx="6" fill="#f5ead6" stroke="#8a2743" stroke-width="2"/>${cells.join('')}
        <circle cx="236" cy="40" r="22" fill="url(#gYel)" stroke="#7a5200" stroke-width="1.5"/><text x="236" y="47" text-anchor="middle" font-size="20" font-weight="800" fill="#7d1023" font-family="'Be Vietnam Pro',sans-serif">56</text>`);
    }
    case 'checkers': {
      const sq = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) sq.push(`<rect x="${40 + c * 30}" y="${60 + r * 30}" width="30" height="30" fill="${(r + c) % 2 ? '#8c5a34' : '#e6cfa3'}"/>`);
      const man = (x, y, red) => `<ellipse cx="${x}" cy="${y + 3}" rx="12" ry="8" fill="#000" opacity=".3"/><ellipse cx="${x}" cy="${y}" rx="12" ry="9" fill="${red ? 'url(#gRed)' : 'url(#gStoneB)'}" stroke="#000" stroke-width=".8"/><ellipse cx="${x}" cy="${y - 1}" rx="7" ry="5" fill="none" stroke="#fff" stroke-width=".8" opacity=".3"/>`;
      return wrap('#7b6cd9', `${sq.join('')}${man(85, 72, true)}${man(145, 72, true)}${man(115, 102, false)}${man(175, 102, false)}${man(235, 132, false)}`);
    }
    case 'ludo': {
      const cols = ['#b8323f', '#3a74b8', '#c9952e', '#3f8a5a'];
      const q = cols.map((c, k) => `<rect x="${110 + (k % 2) * 52}" y="${22 + Math.floor(k / 2) * 52}" width="48" height="48" rx="8" fill="${c}" opacity=".85"/>`).join('');
      const die = `<g transform="translate(232 70) rotate(-14)"><rect x="-20" y="-20" width="40" height="40" rx="8" fill="#f7f3ea" stroke="#8a8170"/><circle cx="-9" cy="-9" r="3.5" fill="#1a2030"/><circle cx="0" cy="0" r="3.5" fill="#1a2030"/><circle cx="9" cy="9" r="3.5" fill="#1a2030"/></g>`;
      return wrap('#3a74b8', `${q}${die}`);
    }
    default:
      return wrap('#c9a45c', '');
  }
}
