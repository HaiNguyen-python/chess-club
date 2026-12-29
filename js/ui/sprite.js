// Pictures the boards reuse, kept once in the page. A board is redrawn on every tap, so its pieces only
// point here (<use href="#ar-wK">): nothing is loaded or decoded again and nothing flickers.
const PIECES = ['K', 'Q', 'R', 'B', 'N', 'P'];
let done = false;

export function installSprite() {
  if (done) return;
  done = true;
  const piece = (side, p) => `<image id="ar-${side}${p}" href="art/${side}${p}.webp" x="0" y="0" width="100" height="100"/>`;
  const dark = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) dark.push(`M${20 + c * 100} ${20 + r * 100}h100v100h-100z`);
  // Cut lines between the slabs: a dark groove with a thin light edge.
  const cut = [];
  for (let k = 1; k < 8; k++) cut.push(`M20 ${20 + k * 100}H820M${20 + k * 100} 20V820`);
  const box = document.createElement('div');
  box.className = 'sprite';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg width="0" height="0" focusable="false"><defs>
    ${['w', 'b'].map((s) => PIECES.map((p) => piece(s, p)).join('')).join('')}
    <clipPath id="ar-dark"><path d="${dark.join('')}"/></clipPath>
    <g id="ar-stone"><rect x="20" y="20" width="800" height="800" fill="#cfc6b4"/>
      <image href="art/stone-light.webp" x="20" y="20" width="800" height="800" preserveAspectRatio="none" opacity=".62"/>
      <g clip-path="url(#ar-dark)"><rect x="20" y="20" width="800" height="800" fill="#4d5a68"/>
        <image href="art/stone-dark.webp" x="20" y="20" width="800" height="800" preserveAspectRatio="none" opacity=".5"/></g>
      <path d="${cut.join('')}" stroke="#14171b" stroke-width="2.4" opacity=".55"/>
      <path d="${cut.join('')}" stroke="#fff" stroke-width="1" opacity=".16" transform="translate(1.6 1.6)"/></g>
    <image id="ar-paper" href="art/paper.webp" x="0" y="0" width="868" height="968" preserveAspectRatio="xMidYMid slice"/>
    <image id="ar-slab" href="art/stone-dark.webp" x="0" y="0" width="900" height="900" preserveAspectRatio="none"/>
  </defs></svg>`;
  document.body.append(box);
}
