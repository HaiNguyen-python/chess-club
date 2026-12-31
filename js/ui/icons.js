// Line icons for the interface (24 x 24, 1.8 px strokes, drawn for this site).
// The screens are still written with emoji for speed; iconize() swaps each emoji for a crisp icon
// after every render, so the whole club has one calm, professional icon style on every device.
import { CBURNETT } from './cburnett.js';

const P = {
  star: '<path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1 6L12 17l-5.35 2.85 1-6L3.3 9.6l6-.9z" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2.5 2.5 0 0 0 3 4M16 6h3a2.5 2.5 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4v3h-4z"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  crown: '<path d="M3.5 8l4 4 4.5-6 4.5 6 4-4-1.8 10H5.3z"/><path d="M5.5 21h13"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8"/><path d="M9 2.5v3.5M15 2.5v3.5M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5V16c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16.5 6.5l2.5 2.5M14 9l2 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  repeat: '<path d="M17 2.5l3 3-3 3"/><path d="M4 11V9.5a4 4 0 0 1 4-4h12M7 21.5l-3-3 3-3"/><path d="M20 13v1.5a4 4 0 0 1-4 4H4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5L5.5 3h4l2.5 5M15.5 10.5L18.5 3h-4L12 8"/><path d="M12 12.6l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" fill="currentColor" stroke="none"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16.2 9.5"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  signal: '<path d="M5 20v-3M10 20v-7M15 20v-11M20 20V4"/>',
  sparkles: '<path d="M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6zM18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM5.5 15l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>',
  mute: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  volume: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  shield: '<path d="M12 2.8l7.5 3v5.6c0 4.6-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5.2-7.5-9.8V5.8z"/><path d="M8.8 12.2l2.3 2.3 4.2-4.4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  book: '<path d="M3 5.5C5.5 4 8.5 4 12 6v14c-3.5-2-6.5-2-9-.5zM21 5.5C18.5 4 15.5 4 12 6v14c3.5-2 6.5-2 9-.5z"/>',
  dots: '<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>',
  alert: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.3v.2"/>',
  hand: '<path d="M7 11l3.5-3.5a2 2 0 0 1 2.8 0L15 9.2M3 11.5l4-4 4 1.5M21 11.5l-4-4-3 1"/><path d="M7 11l4.5 4.5a1.6 1.6 0 0 0 2.3-2.3M10 14l2 2a1.6 1.6 0 0 0 2.3-2.3l-.5-.5M17 13.5l-1.7 1.7"/>',
  frown: '<circle cx="12" cy="12" r="9"/><path d="M8.5 16c1.8-1.7 5.2-1.7 7 0"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
  diamond: '<path d="M6.5 3.5h11l4 5.5L12 21 2.5 9z"/><path d="M2.5 9h19M9 3.5L12 21l3-17.5"/>',
  seat: '<path d="M7 3.5v9h10v-9M5.5 12.5h13v3h-13zM7 15.5V21M17 15.5V21"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 3.9-6.2 8-6.2s7.2 2.2 8 6.2"/>',
  tag: '<path d="M3 12.5V4a1 1 0 0 1 1-1h8.5l8.5 8.5-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  ticket: '<path d="M3 7.5V5h18v2.5a2.5 2.5 0 0 0 0 5V15H3v-2.5a2.5 2.5 0 0 0 0-5z" transform="translate(0 2)"/><path d="M14 7v12" stroke-dasharray="2 2"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20.5h14v-8M12 8.5v12M12 8.5C10.5 4 7 4.2 7 6.4 7 8 9.5 8.5 12 8.5zM12 8.5c1.5-4.5 5-4.3 5-2.1 0 1.6-2.5 2.1-5 2.1z"/>',
  home: '<path d="M3.5 11L12 3.8l8.5 7.2"/><path d="M5.5 9.5V20.5h5v-6h3v6h5v-11"/>',
  ball: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 10.6v2.8"/>',
  undo: '<path d="M8.5 4.5L4 9l4.5 4.5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H9"/>',
  flip: '<path d="M20.5 12a8.5 8.5 0 0 1-14.6 5.9M3.5 12a8.5 8.5 0 0 1 14.6-5.9"/><path d="M18.5 2.5v4h-4M5.5 21.5v-4h4"/>',
  stone: '<ellipse cx="12" cy="13" rx="8.5" ry="6.5"/><path d="M8 10.5c1.2-1.2 3-1.6 4.6-1.2"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.2c1.8 1.9 5.2 1.9 7 0"/><circle cx="9" cy="9.8" r=".9" fill="currentColor"/><circle cx="15" cy="9.8" r=".9" fill="currentColor"/>',
  flag: '<path d="M5 21V4M5 4.5c4-2 7 2 14 0v9c-7 2-10-2-14 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.8 16a4.8 4.8 0 0 1 6.4 0"/><circle cx="12" cy="19.3" r="1" fill="currentColor"/>',
  muscle: '<path d="M5 18c2-6 2-10 5-12l2 2-2 2c2 0 3 1 3.5 2.5C16 11 19 12 19 15c0 3-3 4.5-7 4.5S5 19 5 18z"/>',
  dot: '<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>',
  halfdot: '<circle cx="12" cy="12" r="7"/><path d="M12 5a7 7 0 0 1 0 14z" fill="currentColor"/>',
  ring: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  ear: '<path d="M7 9.2a5 5 0 0 1 10 0c0 3-2.4 3.7-3.1 5.7-.6 1.8-.7 4.6-3.3 4.6a2.6 2.6 0 0 1-2.6-2.6"/><path d="M9.9 9.5a2.1 2.1 0 0 1 4.2.4c0 1.3-1.4 1.5-1.9 2.5"/>',
  eyeoff: '<path d="M3.5 3.5l17 17"/><path d="M10.4 5.7c.5-.1 1-.2 1.6-.2 6.4 0 10 6.5 10 6.5a17 17 0 0 1-2.9 3.6M6.4 7.4A16.5 16.5 0 0 0 2 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  music: '<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>',
  grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
  link: '<path d="M10 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
  flame: '<path d="M12 21c-3.6 0-6-2.5-6-5.8 0-2.6 1.7-4.1 2.9-5.8.9-1.3 1.4-2.7 1.3-4.4 2.9 1.3 4.3 3.6 4.2 6 .9-.3 1.5-1 1.8-1.9C17.5 10.8 18 12.9 18 15.2c0 3.3-2.4 5.8-6 5.8z"/>',
};

export function icon(name, cls = '') {
  const inner = P[name];
  if (!inner) return '';
  return `<svg class="ico${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}
/** A small chess piece from the standard set, as an inline icon (used for bots and chess glyphs). */
export function pieceIcon(p, cls = '') {
  return `<svg class="ico piece-ico${cls ? ` ${cls}` : ''}" viewBox="0 0 45 45" aria-hidden="true" focusable="false">${CBURNETT[p]}</svg>`;
}

// Emoji (and a few symbols) in the screens, and the icon that replaces each one.
const MAP = {
  '⭐': ['star', 'gold'], '🏆': ['trophy'], '⚡': ['bolt'], '👑': ['crown', 'gold'], '🤖': ['cpu'], '💡': ['bulb'], '👀': ['eye'],
  '🌏': ['globe'], '🌍': ['globe'], '🌐': ['globe'], '🔑': ['key'], '🎯': ['target'], '🔁': ['repeat'], '⚙️': ['settings'], '⚙': ['settings'],
  '🏅': ['medal'], '✅': ['check', 'ok'], '👉': ['arrow'], '📶': ['wifi'], '🎉': ['sparkles', 'gold'], '✨': ['sparkles'],
  '🥇': ['medal', 'gold'], '🥈': ['medal', 'silver'], '🥉': ['medal', 'bronze'], '💎': ['diamond', 'diamond'],
  '🔇': ['mute'], '🔊': ['volume'], '🛡️': ['shield'], '🛡': ['shield'], '🎲': ['dice'], '📖': ['book'], '💭': ['dots'],
  '⚠️': ['alert', 'warn'], '⚠': ['alert', 'warn'], '🤝': ['hand'], '😕': ['frown'], '🪑': ['seat'], '🎪': ['users'], '👥': ['users'],
  '👫': ['users'], '💸': ['tag'], '🎟️': ['ticket'], '🎟': ['ticket'], '🎁': ['gift'], '🏠': ['home'], '🎱': ['ball'],
  '↩️': ['undo'], '↩': ['undo'], '🔄': ['flip'], '🪨': ['stone'], '▶': ['play'], '▶️': ['play'], '🙂': ['smile'], '🏳️': ['flag'],
  '💪': ['muscle'], '✕': ['x'], '●': ['dot'], '◐': ['halfdot'], '◎': ['ring'], '🔒': ['lock'], '➕': ['plus'],
  '👂': ['ear'], '🙈': ['eyeoff'], '🎵': ['music'], '🎤': ['mic'],
  '🔢': ['grid'], '🔗': ['link'], '🔈': ['volume'], '🔥': ['flame', 'gold'],
};
const PIECES = { '♔': 'K', '♕': 'Q', '♖': 'R', '♗': 'B', '♘': 'N', '♙': 'P', '♚': 'k', '♛': 'q', '♜': 'r', '♝': 'b', '♞': 'n', '♟': 'p' };
const keys = [...Object.keys(MAP), ...Object.keys(PIECES)].sort((a, b) => b.length - a.length)
  .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const RE = new RegExp(`(${keys.join('|')})️?`, 'g');
// Places where an emoji is the content itself: avatars, emoji reactions, Bingo numbers and so on.
const SKIP = '.ava, .ava-pick, .ava-grid, .react, .reaction-pop, .bubble, .no-ico, svg, script, style, textarea, input, select, option, [data-noicon]';

function swap(node) {
  const text = node.nodeValue;
  RE.lastIndex = 0;
  if (!RE.test(text)) return;
  const parent = node.parentElement;
  if (!parent || parent.closest(SKIP)) return;
  RE.lastIndex = 0;
  const html = text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(RE, (m, k) => {
    if (PIECES[k]) return pieceIcon(PIECES[k]);
    const [name, tone] = MAP[k];
    return icon(name, tone ? `t-${tone}` : '');
  });
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  node.replaceWith(tpl.content);
}
/** Swap emoji for icons inside root now and whenever its content changes. */
export function iconize(root) {
  const walk = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(swap);
  };
  walk(root);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') { if (m.target.isConnected) swap(m.target); continue; }
      m.addedNodes.forEach((n) => { if (n.nodeType === 3) swap(n); else if (n.nodeType === 1) walk(n); });
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
