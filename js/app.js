// Game Club (chess.haiedutech.com): the app shell. Screens: lobby, setup, play (computer / same device),
// live room (friends on their own devices) and settings. Everything is drawn from the state here.
import { GAMES, CATALOG, SIDES } from './games/index.js';
import { t, getLang, setLang, onLang, REASONS } from './i18n.js';
import { AVATARS, ADJ_COUNT, loadProfile, saveProfile, nickname, addResult, stats } from './profile.js';
import { createBoard } from './ui/boards.js';
import { chessPiece, xiangqiPiece, setPieceStyle, getPieceStyle, arenaFile, checkerPiece } from './ui/pieces.js';
import { captureFx, checkFx, mateFx, landFx, crownFx, castleFx, lineFx, sparkFx, SLIDE } from './ui/battle.js';
import { installSprite } from './ui/sprite.js';
import { DEFS } from './ui/pieces.js';
import { iconize } from './ui/icons.js';
import { sound } from './ui/sound.js';
import { confetti, calm } from './ui/fx.js';
import { HOWTO } from './howto.js';
import { account } from './account.js';
import { api } from './net/api.js';
import { COUNTRIES, countryName, flag, isCountry } from './countries.js';
import { tierOf, challengeFor, LEVEL_STARS } from './rank.js';
import { createLoto } from './loto-ui.js';

installSprite();
const app = document.getElementById('app');
iconize(document.body);
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

let profile = loadProfile();
// What the server knows about the signed-in player (ratings, stars this week...); null when signed out.
let me = null;
const myRating = (game) => (me && me.ratings && me.ratings[game] ? me.ratings[game].rating : 1000);
const myRatings = () => Object.fromEntries(['chess', 'xiangqi', 'caro', 'connect4', 'oanquan', 'checkers'].map((g) => [g, myRating(g)]));
async function loadMe() {
  if (!account.signedIn()) { me = null; return; }
  try {
    me = await api('me');
    if (me.profile) {
      // The account's profile wins, so every device shows the same animal and flag.
      profile = { ...profile, avatar: AVATARS.includes(me.profile.avatar) ? me.profile.avatar : profile.avatar, adj: me.profile.adj, country: me.profile.country || profile.country, tag: me.profile.tag };
      saveProfile(profile);
    } else {
      const r = await api('profile', { avatar: profile.avatar, adj: profile.adj, country: profile.country || null });
      me.profile = r.profile;
      profile.tag = r.profile.tag; saveProfile(profile);
    }
  } catch { /* offline or not deployed yet: the site still works */ }
}
let profileTimer = null;
function syncProfile() {
  clearTimeout(profileTimer);
  if (!account.signedIn()) return;
  profileTimer = setTimeout(() => {
    api('profile', { avatar: profile.avatar, adj: profile.adj, country: profile.country || null })
      .then((r) => { if (me) me.profile = r.profile; }).catch(() => {});
    import('./net/club.js').then((c) => c.updateOnlineCountry(profile.country)).catch(() => {});
  }, 800);
}
const nameWithTag = (p) => `${esc(nickname(p))}${p.tag ? `<small class="tag">#${esc(p.tag)}</small>` : ''}`;
function tierBadge(rating) {
  const x = tierOf(rating);
  return `<span class="tier tier-${x.cls}" title="${t(x.vi, x.en)}">${x.icon} ${t(x.vi, x.en)}</span>`;
}
const info = (id) => CATALOG.find((c) => c.id === id);
const gameName = (id) => { const c = info(id); return c ? t(c.vi, c.en) : id; };
const sideName = (id, side) => { const s = SIDES[id][side]; return t(s.vi, s.en); };

// The computer players, one per level.
const BOTS = [
  { avatar: '♟', vi: 'Tốt Nhỏ', en: 'Pawn', lvVi: 'Mới tập', lvEn: 'Beginner' },
  { avatar: '♞', vi: 'Mã Nhanh', en: 'Knight', lvVi: 'Dễ', lvEn: 'Easy' },
  { avatar: '♜', vi: 'Xe Vững', en: 'Rook', lvVi: 'Vừa', lvEn: 'Medium' },
  { avatar: '♛', vi: 'Hậu Bậc Thầy', en: 'Queen', lvVi: 'Khó', lvEn: 'Hard' },
];

// ---------- The computer player runs in a worker ----------
let worker = null, jobId = 0;
const jobs = new Map();
function think(gameId, options, moves, level) {
  if (!worker) {
    worker = new Worker(new URL('./ai/worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { const f = jobs.get(e.data.id); jobs.delete(e.data.id); if (f) f(e.data.move); };
  }
  const id = ++jobId;
  return new Promise((resolve) => { jobs.set(id, resolve); worker.postMessage({ id, game: gameId, options, moves, level }); });
}

// ---------- Small helpers ----------
function lastMove(gameId, s) {
  const h = s.history[s.history.length - 1];
  if (h === undefined) return null;
  if (gameId === 'oanquan') return { cell: h.m.c };
  return gameId === 'chess' || gameId === 'xiangqi' || gameId === 'checkers' ? { from: h.u.m.from, to: h.u.m.to } : h;
}
function checkSquare(gameId, s) {
  const game = GAMES[gameId];
  if (!game.inCheck || !game.inCheck(s)) return -1;
  return s.board.indexOf(s.turn === 0 ? 'K' : 'k');
}
function moveLabels(gameId, s) {
  if (gameId === 'chess' || gameId === 'xiangqi' || gameId === 'oanquan' || gameId === 'checkers') return s.history.map((h) => h.note);
  if (gameId === 'caro') return s.history.map((i) => 'ABCDEFGHJKLMNOPQRST'[i % s.size] + (s.size - Math.floor(i / s.size)));
  return s.history.map((i) => t('Cột ', 'Col ') + ((i % 7) + 1));
}
function capturedAt(gameId, s) {
  const h = s.history[s.history.length - 1];
  if (h && gameId === 'checkers') return h.u.caps.length > 0;
  return h && (gameId === 'chess' || gameId === 'xiangqi') ? !!h.u.captured : false;
}
// v3.0: the painted ember and ice set on a stone board by default; other looks stay in Settings.
const theme = () => store.get('gc.theme4', 'arena');
const cute = () => store.get('gc.cute2', '0') === '1';
const pieceSet = () => store.get('gc.pieces3', 'arena');
/** The painting of a game, used on its card, its setup page and behind its board. */
const artOf = (id) => `art/${id}.webp`;
/** The same painting as a CSS picture (a full address, so it works from any style sheet). */
const pic = (name) => `url(${new URL(artOf(name), document.baseURI).href})`;
setPieceStyle(pieceSet());

const BOT_ART = { '♟': 'art/bot0.webp', '♞': 'art/bot1.webp', '♜': 'art/bot2.webp', '♛': 'art/bot3.webp' };
function avatarHtml(a, cls = '') {
  if (BOT_ART[a]) return `<span class="ava bot-ava-c ${cls}" aria-hidden="true"><img src="${BOT_ART[a]}" width="360" height="360" alt=""></span>`;
  return `<span class="ava ${cls}" aria-hidden="true">${esc(AVATARS.includes(a) || ['🐣', '🐶', '🤖'].includes(a) ? a : '🦊')}</span>`;
}

// ---------- Router ----------
let leaveScreen = null;
function route() {
  if (leaveScreen) { const f = leaveScreen; leaveScreen = null; f(); }
  closeResult();
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  const h = location.hash.replace(/^#\/?/, '');
  const [page, arg] = h.split('/');
  window.scrollTo(0, 0);
  if (page === 'play' && GAMES[arg]) return setupScreen(arg);
  if (page === 'room') return roomScreen(arg);
  if (page === 'rank') return rankScreen(arg);
  if (page === 'quick' && GAMES[arg]) return quickScreen(arg);
  if (page === 'loto') return loto.route(arg);
  return lobby();
}
addEventListener('hashchange', route);
onLang(() => { document.title = t('Câu lạc bộ Cờ · HaiEduTech', 'Game Club · HaiEduTech'); refresh(); });
// Redraw the current screen without leaving it (a game in progress or a live room stays as it is).
function refresh() {
  if (location.hash.startsWith('#/loto')) return loto.redraw();
  if (R && R.room) {
    if (R.room.state.status === 'lobby') return roomLobby();
    playScreen({ online: R.room, reactions: R.reactions, onTap: tapRoom });
    return drawRoomGame();
  }
  if (G && document.querySelector('.play')) return playScreen();
  route();
}
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

// Clicks on [data-act] anywhere call ACTIONS[name](element).
const ACTIONS = {};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  sound.unlock();
  const f = ACTIONS[el.dataset.act];
  if (f) { e.preventDefault(); f(el); }
});

// ---------- Header shared by all screens ----------
function header(extra = '') {
  return `<header class="topbar">
    <a class="brand" href="#/" aria-label="${t('Về trang chính', 'Home')}"><img class="brand-logo hai-logo" src="icons/logo-64.png" width="38" height="38" alt="HaiEduTech"><span class="brand-text">${t('Câu lạc bộ Cờ', 'Game Club')}<small>HaiEduTech</small></span></a>
    <nav class="top-nav" aria-label="${t('Trò chơi', 'Games')}">${['chess', 'xiangqi', 'caro', 'checkers'].map((g) => `<a href="#/play/${g}">${gameName(g)}</a>`).join('')}<a href="#/loto">${gameName('loto')}</a></nav>
    <div class="top-actions">${extra}
      <a class="icon-btn" href="#/rank" aria-label="${t('Bảng xếp hạng', 'Leaderboard')}" title="${t('Bảng xếp hạng', 'Leaderboard')}">🏆</a>
      <button class="icon-btn" data-act="sound" aria-label="${t('Âm thanh', 'Sound')}">${sound.muted ? '🔇' : '🔊'}</button>
      <button class="me-chip" data-act="settings" aria-label="${t('Cài đặt và hồ sơ', 'Settings and profile')}">${avatarHtml(profile.avatar)}<span class="me-name">${esc(nickname(profile))}</span>${flag(profile.country)}<span aria-hidden="true">⚙️</span></button>
    </div></header>`;
}
ACTIONS.sound = (el) => { sound.setMuted(!sound.muted); el.textContent = sound.muted ? '🔇' : '🔊'; if (!sound.muted) sound.pop(); document.dispatchEvent(new CustomEvent('gc:sound')); };

// ---------- Lobby ----------
// Game groups for the filter tabs above the cards.
const GROUPS = [
  ['all', 'Tất cả', 'All', null],
  ['think', 'Trí tuệ', 'Strategy', ['chess', 'xiangqi', 'checkers', 'oanquan']],
  ['quick', 'Ván nhanh', 'Quick games', ['caro', 'connect4', 'loto']],
  ['folk', 'Dân gian Việt Nam', 'Vietnamese folk', ['oanquan', 'loto', 'xiangqi']],
  ['family', 'Cả nhà cùng chơi', 'Family fun', ['loto', 'connect4', 'ludo', 'caro']],
];
let lobbyGroup = 'all';
function gameCards() {
  const pick = GROUPS.find((g) => g[0] === lobbyGroup)[3];
  const list = CATALOG.filter((c) => !pick || pick.includes(c.id));
  return list.map((c, k) => {
    const st = c.soon ? null : stats(c.id);
    const href = c.id === 'loto' ? '#/loto' : `#/play/${c.id}`;
    // The first card is large with two beside it; the last row always fills the width.
    const rest = (list.length - 3) % 3, fromEnd = list.length - 1 - k;
    const span = k > 2 && rest && fromEnd < rest ? ` w${6 / rest}` : '';
    const facts = c.soon ? t('Sắp ra mắt', 'Coming soon') : [`${t('Tuổi', 'Age')} ${c.age}`, st && st.w ? `${st.w} ${t('trận thắng', st.w === 1 ? 'win' : 'wins')}` : ''].filter(Boolean).join(' · ');
    return `<${c.soon ? 'div' : `a href="${href}"`} class="gcard g-${c.id}${c.soon ? ' soon' : ''}${k === 0 ? ' lead' : ''}${span}${fromEnd === 0 && k % 2 ? ' last-odd' : ''}">
      <img src="${artOf(c.id)}" width="880" height="495" alt="" ${k > 2 ? 'loading="lazy"' : ''} decoding="async">
      <span class="gcard-text"><b>${t(c.vi, c.en)}</b><span>${t(c.tagVi, c.tagEn)}</span><small>${facts}</small></span>
    </${c.soon ? 'div' : 'a'}>`;
  }).join('');
}
ACTIONS.group = (el) => {
  lobbyGroup = el.dataset.g;
  document.querySelectorAll('.tabs [data-g]').forEach((b) => { b.classList.toggle('on', b === el); b.setAttribute('aria-selected', b === el); });
  $('.games').innerHTML = gameCards();
  sound.pop();
};
function lobby() {
  app.innerHTML = `${header()}
  <main class="lobby">
    <section class="arena-hero">
      <img class="arena-pic" src="art/hero.webp" width="1376" height="768" alt="" fetchpriority="high">
      <canvas class="arena-embers" id="heroFx" aria-hidden="true"></canvas>
      <div class="arena-text">
        <h1>${t('Đến lượt bạn.', 'Your move.')}</h1>
        <p>${t('Cờ vua, cờ tướng, caro và bốn trò nữa. Đấu với máy, với bạn ngồi cạnh, hoặc với người chơi ở nơi khác.', 'Chess, xiangqi, gomoku and four more. Take on the computer, the friend next to you, or a rival on the other side of the world.')}</p>
        <div class="hero-btns">
          <a class="btn big primary" href="#/play/chess">${t('Chơi cờ vua', 'Play chess')}</a>
          <a class="btn big" href="#/quick/chess">${t('Ghép trận nhanh', 'Quick match')}</a>
          <button class="btn big" data-act="new-room">${t('Mời bạn bè', 'Invite a friend')}</button>
        </div>
        <p class="arena-foot"><span id="heroOnline"></span>${t('Miễn phí, không quảng cáo, không cần đăng ký để chơi với máy.', 'Free, no ads. No sign-up to play the computer.')}</p>
      </div>
    </section>
    ${resumeCard()}
    <div class="games-head">
      <h2 class="section-title">${t('Chọn bàn đấu', 'Choose your board')}</h2>
      <div class="tabs" role="tablist">${GROUPS.map(([k, vi, en]) => `<button class="tab${k === lobbyGroup ? ' on' : ''}" role="tab" aria-selected="${k === lobbyGroup}" data-act="group" data-g="${k}">${t(vi, en)}</button>`).join('')}</div>
    </div>
    <section class="games">${gameCards()}</section>
    <section class="showpiece">
      <div class="show-board theme-arena"><div class="demo-board" id="demoBoard"></div></div>
      <div class="show-text">
        <h2>${t('Ăn quân phải đã tay', 'Every capture lands')}</h2>
        <p>${t('Quân bị ăn vỡ thành từng mảnh. Sét đánh vào vua khi bị chiếu. Chiếu hết thì cả bàn cờ rung chuyển.', 'Taken pieces break apart. Lightning finds the king in check. And when it is checkmate, the whole board feels it.')}</p>
        <p class="demo-line"><span id="demoMove"></span></p>
        <button class="btn" data-act="settings">${t('Đổi quân và bàn cờ', 'Change pieces and board')}</button>
      </div>
    </section>
    ${competeBand()}
    <section class="join-box" style="--pic:${pic('room')}">
      <div><h2>${t('Có mã phòng?', 'Got a room code?')}</h2><p>${t('Nhập mã bạn của bạn gửi để vào chơi hoặc xem.', 'Type the code your friend sent to play or watch.')}</p></div>
      <form class="join-form" data-form="join">
        <input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" aria-label="${t('Mã phòng', 'Room code')}">
        <button class="btn primary">${t('Vào phòng', 'Join')}</button>
      </form>
    </section>
    <section class="safe-note">
      <p>${t('An toàn cho trẻ em: không có ô chat, không tên thật. Mỗi người chơi là một con vật vui nhộn và chỉ gửi biểu tượng cảm xúc.', 'Safe for kids: no chat and no real names. Every player is a friendly animal and can only send emoji.')}</p>
    </section>
  </main>${footer()}`;
  drawOnline();
  startDemo();
  heroEmbers();
  $('[data-form="join"]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { cleanCode, validCode } = await import('./net/room.js');
    const code = cleanCode(e.target.code.value);
    if (validCode(code)) go(`#/room/${code}`);
    else { sound.wrong(); e.target.code.classList.add('shake'); setTimeout(() => e.target.code.classList.remove('shake'), 500); }
  });
}

// A board on the lobby that plays a short attack by itself: it shows a capture, a check and a checkmate.
const DEMO = [[52, 36, '1. e4'], [12, 28, '1… e5'], [59, 31, '2. Qh5'], [1, 18, '2… Nc6'], [61, 34, '3. Bc4'], [14, 22, '3… g6'], [31, 45, '4. Qf3'], [18, 35, '4… Nd4'], [45, 13, '5. Qxf7#']];
function startDemo() {
  const host = $('#demoBoard');
  if (!host) return;
  const b = createBoard(host, 'chess');
  b.el.tabIndex = -1;
  let s = GAMES.chess.create({}), k = 0, seen = false, hold = 0;
  const draw = (extra = {}) => b.render({ s, cute: cute(), selected: -1, targets: [], label: '', ...extra });
  draw();
  const see = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { seen = e[0].isIntersecting; }, { threshold: 0.35 }) : null;
  if (see) see.observe(host); else seen = true;
  const timer = setInterval(() => {
    if (!host.isConnected) { clearInterval(timer); if (see) see.disconnect(); return; }
    if (!seen || document.hidden || hold-- > 0) return;
    hold = 0;
    if (k >= DEMO.length) { s = GAMES.chess.create({}); k = 0; draw(); $('#demoMove').textContent = ''; hold = 1; return; }
    const [from, to, san] = DEMO[k];
    if (!GAMES.chess.play(s, { from, to })) { k = DEMO.length; return; }
    draw({ anim: { from, to }, last: { from, to }, check: checkSquare('chess', s) });
    battle('chess', s, b);
    $('#demoMove').textContent = san;
    k++;
    if (k === DEMO.length) hold = 3;
  }, calm() ? 2600 : 1500);
}
/** Embers and frost drifting over the hero painting; stops when it is out of view. */
function heroEmbers() {
  const cv = $('#heroFx');
  if (!cv || calm()) return;
  const c = cv.getContext('2d');
  const small = innerWidth < 800, parts = [];
  let w = 0, h = 0, run = true, last = 0;
  const size = () => { w = cv.width = cv.offsetWidth; h = cv.height = cv.offsetHeight; };
  size();
  const born = (p, first) => {
    p.hot = Math.random() < 0.6;
    p.x = p.hot ? (0.45 + Math.random() * 0.32) * w : (0.7 + Math.random() * 0.3) * w;
    p.y = first ? Math.random() * h : p.hot ? h * 1.02 : -6;
    p.v = (p.hot ? -1 : 0.7) * (0.25 + Math.random() * 0.7); p.r = 0.7 + Math.random() * 1.9; p.s = Math.random() * 7;
    return p;
  };
  for (let k = 0; k < (small ? 26 : 60); k++) parts.push(born({}, true));
  const see = new IntersectionObserver((e) => { const on = e[0].isIntersecting; if (on && !run) { run = true; requestAnimationFrame(tick); } else if (!on) run = false; });
  see.observe(cv);
  function tick(now) {
    if (!cv.isConnected) { see.disconnect(); return; }
    if (!run) return;
    if (now - last > 30) { // about 30 pictures a second is plenty for a slow drift
      last = now;
      if (cv.offsetWidth !== w) size();
      c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.y += p.v * 1.6; p.s += 0.03; p.x += Math.sin(p.s) * 0.5;
        if (p.y < -8 || p.y > h + 10) born(p);
        c.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(p.s * 1.7)); c.fillStyle = p.hot ? '#ff9a3c' : '#a9e8ff';
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function resumeCard() {
  const r = readResume();
  if (!r) return '';
  const c = info(r.gameId);
  return `<section class="resume-card c-${c.color}"><img class="resume-pic" src="${artOf(r.gameId)}" width="880" height="495" alt="">
    <div><b>${t('Ván đang chơi dở', 'Unfinished game')}: ${t(c.vi, c.en)}</b><small>${r.moves.length} ${t('nước', 'moves')} · ${r.mode === 'ai' ? `${BOTS[r.level].avatar} ${t(BOTS[r.level].vi, BOTS[r.level].en)}` : t('hai người', 'two players')}</small></div>
    <button class="btn primary" data-act="resume">▶ ${t('Chơi tiếp', 'Continue')}</button><button class="btn small ghost" data-act="resume-drop" aria-label="${t('Bỏ ván này', 'Discard')}">✕</button></section>`;
}
// The competitive part of the lobby: quick match, today's challenge and the player's own standing.
function competeBand() {
  const ch = challengeFor();
  const bot = BOTS[ch.level];
  const done = me && me.challenge_done;
  const mine = account.signedIn()
    ? `<div class="cmp-card me-card">
        <div class="me-line">${avatarHtml(profile.avatar, 'big')}<div><b>${nameWithTag(profile)}</b><span>${flag(profile.country)} ${profile.country ? esc(countryName(profile.country)) : `<button class="link" data-act="settings">${t('Chọn quốc gia', 'Pick your country')}</button>`}</span></div></div>
        <div class="me-stats"><span><b>⭐ ${me ? me.week_stars : '…'}</b><small>${t('sao tuần này', 'stars this week')}</small></span>
          <span><b>#${me && me.week_stars > 0 ? me.week_rank : '–'}</b><small>${t('hạng tuần', 'weekly rank')}</small></span>
          <span>${tierBadge(Math.max(...Object.values(myRatings())))}<small>${t('hạng cao nhất', 'best rank')}</small></span></div>
        <a class="btn small" href="#/rank">🏆 ${t('Xem bảng xếp hạng', 'See the leaderboard')}</a></div>`
    : `<div class="cmp-card me-card"><h3>${t('Lên bảng xếp hạng!', 'Get on the leaderboard!')}</h3>
        <p>${t('Đăng nhập tài khoản HaiEduTech để nhận sao ⭐, có điểm xếp hạng và cờ quốc gia của bạn.', 'Sign in with HaiEduTech to collect stars ⭐, get a rating and show your country flag.')}</p>
        <div class="signin-row"><button class="btn google" data-act="google"><svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg> ${t('Tiếp tục với Google', 'Continue with Google')}</button> <button class="btn primary" data-act="signin">🔑 ${t('Tài khoản HaiEduTech', 'HaiEduTech account')}</button></div> <a class="btn small" href="#/rank">🏆 ${t('Bảng xếp hạng', 'Leaderboard')}</a></div>`;
  return `<section class="compete">
    <div class="cmp-card quick-card">
      <h3>${t('Ghép trận nhanh', 'Quick match')}</h3>
      <p>${t('Gặp một bạn bất kỳ đang chờ, chơi ván tính điểm và leo hạng!', 'Meet any player who is waiting, play a rated game and climb the ranks!')}</p>
      <div class="quick-btns">${CATALOG.filter((c) => GAMES[c.id]).map((c) => `<a class="qbtn c-${c.color}" href="#/quick/${c.id}"><img src="${artOf(c.id)}" width="880" height="495" alt="" loading="lazy">${t(c.vi, c.en)}</a>`).join('')}</div>
      <p class="online-now" id="onlineNow"></p>
    </div>
    <div class="cmp-card challenge-card c-${info(ch.game).color}">
      <img class="ch-bot" src="${BOT_ART[bot.avatar]}" width="360" height="360" alt="" loading="lazy">
      <h3>${t('Thử thách hôm nay', "Today's challenge")}</h3>
      <p>${t(`Thắng máy ${bot.vi} (${bot.lvVi}) ở ${info(ch.game).vi}`, `Beat the ${bot.en} bot (${bot.lvEn}) at ${info(ch.game).en}`)}</p>
      <p class="reward">${done ? `✅ ${t('Đã hoàn thành! Quay lại ngày mai nhé.', 'Done! Come back tomorrow.')}` : `🎁 +5 ⭐ ${t('thưởng', 'bonus')}`}</p>
      <button class="btn primary" data-act="challenge">${done ? t('Chơi lại', 'Play again') : t('Nhận thử thách!', 'Take the challenge!')}</button>
    </div>
    ${mine}
  </section>`;
}
ACTIONS.challenge = () => {
  const ch = challengeFor();
  setup.mode = 'ai'; setup.level = ch.level;
  history.replaceState(null, '', `#/play/${ch.game}`);
  startLocal(ch.game, { mode: 'ai', level: ch.level, human: 0, options: ch.game === 'caro' ? { rule: 'free' } : {} });
};
function drawOnline() {
  const el = $('#onlineNow');
  if (!el) return;
  import('./net/club.js').then(({ onlineNow }) => {
    const list = onlineNow();
    const hero = $('#heroOnline');
    if (hero) hero.innerHTML = list.length ? `<span class="live-dot"></span>${list.length} ${t('đang online', 'online now')}. ` : '';
    if (!list.length) { el.innerHTML = account.signedIn() ? '' : `🌍 ${t('Đăng nhập để chơi trực tuyến.', 'Sign in to play online.')}`; return; }
    const counts = {};
    list.forEach((c) => { if (c) counts[c] = (counts[c] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    el.innerHTML = `<span class="live-dot" aria-hidden="true"></span>${list.length} ${t('người đang online', list.length === 1 ? 'player online now' : 'players online now')} ${top.map(([c]) => flag(c)).join('')}`;
  }).catch(() => {});
}
ACTIONS['new-room'] = async () => { const { newCode } = await import('./net/room.js'); go(`#/room/${newCode()}`); };

function footer() {
  return `<footer class="foot"><a href="https://haiedutech.com" rel="noopener">HaiEduTech</a> · <a href="https://coding.haiedutech.com" rel="noopener">Adaptive Programming Lab</a> · <a href="https://space.haiedutech.com" rel="noopener">Cosmo's Space Trip</a> · <a href="privacy.html">${t('Quyền riêng tư', 'Privacy')}</a>
</footer>
  <nav class="tabbar" aria-label="${t('Điều hướng', 'Navigation')}">
    <a href="#/" class="${location.hash.length < 3 ? 'on' : ''}"><i aria-hidden="true">🏠</i>${t('Trang chủ', 'Home')}</a>
    <a href="#/quick/chess"><i aria-hidden="true">⚡</i>${t('Ghép nhanh', 'Quick')}</a>
    <a href="#/loto" class="${location.hash.startsWith('#/loto') ? 'on' : ''}"><i aria-hidden="true">🎱</i>${t('Lô tô', 'Bingo')}</a>
    <a href="#/rank" class="${location.hash.startsWith('#/rank') ? 'on' : ''}"><i aria-hidden="true">🏆</i>${t('Xếp hạng', 'Ranks')}</a>
    <button data-act="settings"><i aria-hidden="true">${profile.avatar}</i>${t('Hồ sơ', 'Me')}</button>
  </nav>`;
}
ACTIONS.lang = () => setLang(getLang() === 'vi' ? 'en' : 'vi');

// ---------- Setup ----------
const setup = { mode: store.get('gc.mode', 'ai'), level: Number(store.get('gc.level', '1')), side: store.get('gc.side', '0'), rule: store.get('gc.rule', 'free') };
function setupScreen(gameId) {
  const c = info(gameId);
  const sides = [['0', `${sideName(gameId, 0)} (${t('đi trước', 'first')})`], ['1', sideName(gameId, 1)], ['r', t('Ngẫu nhiên 🎲', 'Random 🎲')]];
  const pill = (group, value, label, on) => `<button class="pill${on ? ' on' : ''}" data-act="pick" data-group="${group}" data-value="${value}" aria-pressed="${on}">${label}</button>`;
  app.innerHTML = `${header()}
  <main class="setup c-${c.color}">
    <a class="back" href="#/">← ${t('Các trò chơi', 'All games')}</a>
    <section class="setup-card">
      <div class="setup-banner" aria-hidden="true"><img src="${artOf(gameId)}" width="880" height="495" alt=""></div>
      <div class="setup-head"><div><h1>${t(c.vi, c.en)}</h1><p>${t(c.tagVi, c.tagEn)}</p></div>
        <button class="btn small ghost" data-act="howto" data-game="${gameId}">📖 ${t('Cách chơi', 'How to play')}</button></div>
      <h2>${t('Chơi với ai?', 'Who will you play?')}</h2>
      <div class="mode-row">
        ${modeCard('ai', '🤖', t('Với máy', 'The computer'), t('Luyện tập với bạn rô-bốt', 'Practice with a robot friend'))}
        ${modeCard('local', '👫', t('Hai người, một máy', 'Two on one device'), t('Thay phiên nhau chạm', 'Take turns on this screen'))}
        ${modeCard('quick', '⚡', t('Ghép trận nhanh', 'Quick match'), t('Gặp bạn mới, tính điểm xếp hạng', 'Meet a new player, rated game'))}
        ${modeCard('online', '🌏', t('Phòng riêng với bạn bè', 'Private room'), t('Gửi mã cho bạn bè', 'Send a code to friends'))}
      </div>
      <div class="opt ${setup.mode === 'ai' ? '' : 'hidden'}">
        <h2>${t('Độ khó', 'Level')}</h2>
        <div class="bots">${BOTS.map((b, i) => `<button class="bot${setup.level === i ? ' on' : ''}" data-act="pick" data-group="level" data-value="${i}" aria-pressed="${setup.level === i}">
          <img class="bot-pic" src="${BOT_ART[b.avatar]}" width="360" height="360" alt=""><span class="bot-name">${t(b.vi, b.en)}</span><span class="bot-lv">${t(b.lvVi, b.lvEn)} · ${t('thắng', 'win')} +${LEVEL_STARS[i]}⭐</span></button>`).join('')}</div>
        <h2>${t('Bạn cầm quân', 'You play')}</h2>
        <div class="pills">${sides.map(([v, l]) => pill('side', v, l, setup.side === v)).join('')}</div>
      </div>
      ${gameId === 'caro' ? `<div class="opt"><h2>${t('Luật chơi', 'Rule')}</h2><div class="pills">
        ${pill('rule', 'free', t('5 quân là thắng', 'Any five wins'), setup.rule === 'free')}
        ${pill('rule', 'vn', t('Luật Việt Nam (chặn 2 đầu)', 'Vietnamese (blocked both ends)'), setup.rule === 'vn')}</div></div>` : ''}
      <button class="btn big primary go" data-act="start" data-game="${gameId}">${setup.mode === 'online' ? `🌏 ${t('Tạo phòng và mời bạn', 'Make a room and invite')}` : setup.mode === 'quick' ? `⚡ ${t('Tìm đối thủ', 'Find an opponent')}` : `▶ ${t('Bắt đầu chơi!', 'Start playing!')}`}</button>
    </section>
  </main>`;
}
function modeCard(mode, icon, title, sub) {
  const on = setup.mode === mode;
  return `<button class="mode${on ? ' on' : ''}" data-act="pick" data-group="mode" data-value="${mode}" aria-pressed="${on}"><span class="mode-icon" aria-hidden="true">${icon}</span><b>${title}</b><small>${sub}</small></button>`;
}
ACTIONS.pick = (el) => {
  const { group, value } = el.dataset;
  sound.pick();
  if (group === 'level') setup.level = Number(value); else setup[group] = value;
  store.set(`gc.${group}`, value);
  const id = location.hash.split('/')[2];
  if (GAMES[id]) setupScreen(id);
};
ACTIONS.start = async (el) => {
  const gameId = el.dataset.game;
  if (setup.mode === 'quick') { go(`#/quick/${gameId}`); return; }
  if (setup.mode === 'online') {
    const { newCode } = await import('./net/room.js');
    pendingRoomGame = { game: gameId, options: gameId === 'caro' ? { rule: setup.rule } : {} };
    go(`#/room/${newCode()}`);
    return;
  }
  const side = setup.side === 'r' ? (Math.random() < 0.5 ? 0 : 1) : Number(setup.side);
  startLocal(gameId, { mode: setup.mode, level: setup.level, human: side, options: gameId === 'caro' ? { rule: setup.rule } : {} });
};

// ---------- Playing on this device ----------
let G = null; // the game on this device
// An unfinished game on this device is kept, so a reload (or a tired parent closing the tab) does not lose it.
function saveResume() {
  if (!G) return;
  if (G.over || !G.moves.length) { store.set('gc.resume', ''); return; }
  store.set('gc.resume', JSON.stringify({ gameId: G.gameId, mode: G.mode, level: G.level, human: G.human, options: G.options, moves: G.moves, at: Date.now() }));
}
function readResume() {
  try {
    const r = JSON.parse(store.get('gc.resume', '') || 'null');
    if (r && GAMES[r.gameId] && Array.isArray(r.moves) && r.moves.length && Date.now() - r.at < 14 * 864e5) return r;
  } catch { /* ignore */ }
  return null;
}
ACTIONS.resume = () => {
  const r = readResume();
  if (!r) return;
  history.replaceState(null, '', `#/play/${r.gameId}`);
  startLocal(r.gameId, r, r.moves);
};
ACTIONS['resume-drop'] = () => { store.set('gc.resume', ''); route(); };

function startLocal(gameId, { mode, level, human, options }, replayMoves = null) {
  const game = GAMES[gameId];
  G = {
    gameId, game, mode, level, human, options, s: game.create(options), moves: [], selected: -1, hint: null, anim: null,
    thinking: false, token: 0, over: null, flip: mode === 'ai' && human === 1 && gameId !== 'caro' && gameId !== 'connect4', promo: null,
  };
  const me = { avatar: profile.avatar, name: nickname(profile), country: profile.country };
  const friend = { avatar: profile.avatar === '🐼' ? '🐨' : '🐼', name: t('Bạn bên cạnh', 'Friend') };
  const bot = BOTS[level];
  G.players = mode === 'ai'
    ? (human === 0 ? [me, { avatar: bot.avatar, name: t(bot.vi, bot.en), bot: true }] : [{ avatar: bot.avatar, name: t(bot.vi, bot.en), bot: true }, me])
    : [me, friend];
  if (replayMoves) {
    for (const m of replayMoves) { if (!game.play(G.s, m)) break; G.moves.push(game.encode(m)); }
    G.s.trace = null;
    const r = game.result(G.s);
    if (r) G.over = r;
  }
  else saveResume();
  playScreen();
  if (!G.over && mode === 'ai' && G.game.turn(G.s) !== human) aiTurn();
}

let board = null;
function playScreen(opts = {}) {
  const gameId = opts.online ? opts.online.state.game : G.gameId;
  const c = info(gameId);
  const online = !!opts.online;
  const fresh = !document.querySelector('.play');
  if (fresh) window.scrollTo(0, 0);
  app.innerHTML = `${header(`<button class="icon-btn" data-act="howto" data-game="${gameId}" aria-label="${t('Cách chơi', 'How to play')}">📖</button>`)}
  <main class="play c-${c.color} theme-${theme()}" data-game="${gameId}" style="--pic:${pic(gameId)}">
    <div class="table">
      <div class="pcard" id="pTop"></div>
      <div class="board-host" id="boardHost"></div>
      <div class="pcard" id="pBottom"></div>
    </div>
    <aside class="side">
      <div class="status" id="status" role="status" aria-live="polite"></div>
      <div class="controls" id="controls"></div>
      ${online ? `<div class="reactions" id="reactions">${opts.reactions.map((e) => `<button class="react" data-act="react" data-emoji="${e}" aria-label="${t('Gửi', 'Send')} ${e}">${e}</button>`).join('')}</div><div class="watchers" id="watchers"></div>` : ''}
      <details class="moves" ${innerWidth > 900 ? 'open' : ''}><summary>${t('Các nước đã đi', 'Moves')}</summary><ol id="moveList"></ol></details>
    </aside>
  </main>`;
  board = createBoard($('#boardHost'), gameId);
  board.onTap(online ? opts.onTap : tapLocal);
  if (fresh && matchMedia('(orientation: landscape) and (max-height: 560px)').matches) $('main.play').scrollIntoView();
  if (!online) { updateLocal(); leaveScreen = () => { if (G) G.token++; }; }
}

function viewFor(gameId, s, extra) {
  return {
    s, cute: cute(), check: checkSquare(gameId, s), last: lastMove(gameId, s), turn: GAMES[gameId].turn(s),
    label: `${gameName(gameId)}. ${t('Lượt của', 'Turn:')} ${sideName(gameId, GAMES[gameId].turn(s))}`,
    selected: -1, targets: [], ...extra,
  };
}
function targetsFor(gameId, s, from) {
  if (from < 0) return [];
  return GAMES[gameId].moves(s).filter((m) => m.from === from).map((m) => ({ to: m.to, capture: !!s.board[m.to] || m.flag === 'ep' || !!(m.caps && m.caps.length) }))
    .filter((x, i, a) => a.findIndex((y) => y.to === x.to) === i);
}
function canPlayLocal() {
  if (!G || G.over || G.thinking || G.animating) return false;
  return G.mode === 'local' || G.game.turn(G.s) === G.human;
}
function updateLocal() {
  if (!G || !board || !document.querySelector('.play #pTop')) return;
  const { gameId, s } = G;
  board.render(viewFor(gameId, s, {
    flip: G.flip, selected: G.selected, targets: targetsFor(gameId, s, G.selected), hint: G.hint, anim: G.anim, canPlay: canPlayLocal(),
    win: G.over && G.over.cells,
  }));
  G.anim = null;
  const turn = G.game.turn(s);
  const topSide = G.flip ? 0 : 1, bottomSide = 1 - topSide;
  $('#pTop').innerHTML = pcard(gameId, topSide, G.players[topSide], turn === topSide && !G.over, G.thinking && turn === topSide, sideExtra(gameId, s, topSide));
  $('#pBottom').innerHTML = pcard(gameId, bottomSide, G.players[bottomSide], turn === bottomSide && !G.over, G.thinking && turn === bottomSide, sideExtra(gameId, s, bottomSide));
  let msg;
  if (G.over) msg = resultLine(gameId, G.over, G.players);
  else if (G.thinking) msg = `💭 ${esc(G.players[turn].name)} ${t('đang suy nghĩ…', 'is thinking…')}`;
  else if (G.mode === 'ai') msg = checkSquare(gameId, s) >= 0 ? `⚠️ ${t('Bạn đang bị chiếu! Hãy cứu vua.', 'You are in check! Save your king.')}` : `👉 ${t('Đến lượt bạn!', 'Your turn!')}`;
  else msg = `👉 ${t('Lượt của', 'Turn:')} ${esc(G.players[turn].name)} (${sideName(gameId, turn)})`;
  $('#status').innerHTML = msg;
  const plies = s.history.length;
  $('#controls').innerHTML = `
    <button class="btn" data-act="undo" ${plies === 0 || G.thinking ? 'disabled' : ''}>↩️ ${t('Đi lại', 'Undo')}</button>
    <button class="btn" data-act="hint" ${!canPlayLocal() ? 'disabled' : ''}>💡 ${t('Gợi ý', 'Hint')}</button>
    ${gameId === 'chess' || gameId === 'xiangqi' || gameId === 'checkers' ? `<button class="btn" data-act="flip">🔄 ${t('Xoay bàn', 'Flip')}</button>` : ''}
    <button class="btn" data-act="restart">✨ ${t('Ván mới', 'New game')}</button>
    <a class="btn ghost" href="#/play/${gameId}">⚙️ ${t('Đổi cách chơi', 'Change setup')}</a>`;
  renderMoves(gameId, s);
}
function renderMoves(gameId, s) {
  const list = moveLabels(gameId, s);
  const two = gameId === 'chess' || gameId === 'xiangqi' || gameId === 'checkers';
  const ol = $('#moveList');
  if (!ol) return;
  if (two) {
    const rows = [];
    for (let i = 0; i < list.length; i += 2) rows.push(`<li><span>${esc(list[i])}</span><span>${esc(list[i + 1] || '')}</span></li>`);
    ol.innerHTML = rows.join('');
  } else ol.innerHTML = list.map((m, i) => `<li class="${i % 2 ? 'p1' : 'p0'}"><span>${esc(m)}</span></li>`).join('');
  ol.scrollTop = ol.scrollHeight;
}
/** Extra facts on a player card: points in Ô ăn quan, captured pieces in chess and xiangqi. */
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, h: 4, e: 2, a: 2, c: 4.5 };
function sideExtra(gameId, s, side) {
  if (gameId === 'oanquan') return `<span class="score-chip" title="${t('Điểm', 'Points')}">🪨 ${s.score[side]}</span>`;
  if (gameId === 'checkers') {
    // Pieces this side has jumped, from the move history.
    let n = 0;
    for (const h of s.history) if (h.u.piece && ((h.u.piece === 'r' || h.u.piece === 'R') ? 0 : 1) === side) n += h.u.caps.length;
    return n ? `<span class="score-chip ck-chip" title="${t('Quân đã ăn', 'Captured')}"><i class="ck-dot ck-dot-${side ? 'r' : 'b'}" aria-hidden="true"></i>× ${n}</span>` : '';
  }
  if (gameId !== 'chess' && gameId !== 'xiangqi') return '';
  // Pieces this side has captured, from the move history.
  const took = [];
  for (const h of s.history) {
    const cap = h.u && h.u.captured;
    if (!cap) continue;
    const capturedSide = cap === cap.toUpperCase() ? 0 : 1;
    if (capturedSide !== side) took.push(cap);
  }
  if (!took.length) return '';
  const glyph = gameId === 'chess'
    ? (p) => ({ p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' })[p.toLowerCase()]
    : (p) => ({ K: '帥', A: '仕', E: '相', H: '傌', R: '俥', C: '炮', P: '兵', k: '將', a: '士', e: '象', h: '馬', r: '車', c: '砲', p: '卒' })[p];
  took.sort((a, b) => (PIECE_VALUE[b.toLowerCase()] || 0) - (PIECE_VALUE[a.toLowerCase()] || 0));
  return `<span class="taken ${gameId}" aria-label="${t('Quân đã ăn', 'Captured')}">${took.map((p) => (gameId === 'chess' && getPieceStyle() === 'arena' ? `<img src="${arenaFile(p)}" width="240" height="240" alt="">` : `<i class="tk-${p === p.toUpperCase() ? 'w' : 'b'}">${glyph(p)}</i>`)).join('')}</span>`;
}
function pcard(gameId, side, p, active, thinking, extra = '') {
  if (!p) return `<div class="seat-empty">${t('Chỗ trống', 'Empty seat')}</div>`;
  return `<div class="pc-inner${active ? ' active' : ''}">${avatarHtml(p.avatar, 'big')}
    <div class="pc-text"><b>${p.country ? flag(p.country) + ' ' : ''}${esc(p.name)}</b><span class="chips"><span class="side-chip side-${gameId}-${side}">${sideName(gameId, side)}</span>${p.rating ? `<span class="rating-chip">${tierOf(p.rating).icon} ${p.rating}</span>` : ''}</span></div>
    ${thinking ? `<span class="bubble">💭</span>` : active ? `<span class="turn-dot" aria-label="${t('Đang đến lượt', 'Their turn')}"></span>` : ''}${extra}</div>`;
}
function resultLine(gameId, r, players) {
  const why = (REASONS[r.reason] ? t(...REASONS[r.reason]) : '') + (r.score ? ` (${r.score[0]} – ${r.score[1]})` : '');
  if (r.winner === null || r.winner === undefined) return `🤝 ${t('Hòa!', 'Draw!')} ${why}`;
  return `🏆 ${esc(players[r.winner] ? players[r.winner].name : sideName(gameId, r.winner))} ${t('thắng!', 'wins!')} ${why}`;
}

function tapLocal(i) {
  if (!canPlayLocal()) { if (G && !G.over && !G.thinking) sound.wrong(); return; }
  const move = pickMove(G.gameId, G.s, G.selected, i, (sel) => {
    // After a hint the piece is already picked up: tapping it again must not put it down.
    G.selected = sel === -1 && G.hint && i === G.selected ? i : sel; G.hint = null; updateLocal();
  });
  if (move === undefined) return;
  if (Array.isArray(move)) return choosePromotion(move, G.game.turn(G.s), (m) => playLocal(m));
  playLocal(move);
}

/**
 * Turns a tap into a move. Returns the move, an array of promotion moves, or undefined when the tap
 * only changed the selection (reported through select()).
 */
function pickMove(gameId, s, selected, i, select) {
  const game = GAMES[gameId];
  if (gameId === 'oanquan') {
    if (i >= 100) { const c = (i - 100) >> 1, d = (i - 100) & 1 ? 1 : -1; return { c, d }; }
    if (game.moves(s).some((m) => m.c === i)) { sound.pick(); select(i === selected ? -1 : i); return undefined; }
    sound.wrong(); select(-1); return undefined;
  }
  if (gameId === 'caro') { if (s.board[i] < 0) return i; sound.wrong(); return undefined; }
  if (gameId === 'connect4') {
    const col = i % 7;
    if (game.moves(s).includes(col)) return col;
    sound.wrong(); return undefined;
  }
  const legal = game.moves(s);
  if (selected >= 0) {
    const ms = legal.filter((m) => m.from === selected && m.to === i);
    if (ms.length === 1 || (ms.length > 1 && gameId === 'checkers')) return ms.sort((a, b) => (b.caps ? b.caps.length : 0) - (a.caps ? a.caps.length : 0))[0];
    if (ms.length > 1) return ms;
  }
  if (legal.some((m) => m.from === i)) { sound.pick(); select(i === selected ? -1 : i); return undefined; }
  if (selected >= 0 || s.board[i]) sound.wrong();
  select(-1);
  return undefined;
}

function choosePromotion(moves, side, done) {
  const dlg = document.createElement('dialog');
  dlg.className = 'promo';
  dlg.innerHTML = `<h2>${t('Phong cấp thành…', 'Promote to…')}</h2><div class="promo-row">${['q', 'r', 'b', 'n'].map((p) => {
    const piece = side === 0 ? p.toUpperCase() : p;
    return `<button data-p="${p}" aria-label="${p}"><svg viewBox="0 0 100 100">${DEFS}${chessPiece(piece, cute())}</svg></button>`;
  }).join('')}</div>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    dlg.close(); dlg.remove();
    done(moves.find((m) => m.promo === b.dataset.p) || moves[0]);
  });
  dlg.addEventListener('cancel', () => dlg.remove());
  dlg.showModal();
}

/** Sound and effects for the move that was just played. */
function feedback(gameId, s) {
  const captured = capturedAt(gameId, s);
  const king = checkSquare(gameId, s);
  const r = GAMES[gameId].result(s);
  const mate = !!(r && r.reason === 'checkmate');
  if (captured) setTimeout(() => sound.smash(), calm() ? 0 : SLIDE);
  else if (gameId === 'connect4') sound.drop();
  else sound.move();
  if (mate) sound.mate();
  else if (king >= 0) setTimeout(() => sound.check(), captured ? SLIDE + 180 : SLIDE);
  if (board) battle(gameId, s, board);
}
/** Which side fights with fire: black in chess (obsidian and ember), the first side everywhere else. */
const isHot = (gameId, side) => (gameId === 'chess' ? side === 1 : side === 0);
/** Draws the battle effects of the last move of `s` on board `b`. */
function battle(gameId, s, b) {
  const h = s.history[s.history.length - 1];
  if (h === undefined || gameId === 'oanquan') return;
  const mover = 1 - GAMES[gameId].turn(s), unit = b.unit();
  const r = GAMES[gameId].result(s);
  if (gameId === 'caro' || gameId === 'connect4') {
    const side = s.board[h], hot = side === 0;
    sparkFx(b, h, { hot, unit, delay: gameId === 'connect4' ? 330 : 0 });
    if (r && r.cells && r.cells.length) lineFx(b, r.cells, { hot, unit, delay: gameId === 'connect4' ? 520 : 180 });
    return;
  }
  const { from, to } = h.u.m;
  if (gameId === 'checkers') {
    const side = h.u.piece.toLowerCase() === 'r' ? 0 : 1, hot = side === 0;
    h.u.caps.forEach((c, k) => captureFx(b, c.i, { from: k ? -1 : from, art: checkerPiece(c.p), hot, victimHot: !hot, unit, delay: k * 170 }));
    if (h.u.crown) crownFx(b, to, { hot, unit }); else landFx(b, to, { hot, unit });
    return;
  }
  const hot = isHot(gameId, mover);
  const artFor = (p) => (gameId === 'xiangqi' ? xiangqiPiece(p) : getPieceStyle() === 'arena' && !cute() ? arenaFile(p) : chessPiece(p, cute()));
  const cap = h.u.captured;
  if (cap) captureFx(b, h.u.epSquare ?? to, { from, art: artFor(cap), hot, victimHot: !hot, big: 'qr'.includes(cap.toLowerCase()) || (gameId === 'xiangqi' && cap.toLowerCase() === 'c'), unit });
  else if (h.u.m.flag === 'k' || h.u.m.flag === 'q') castleFx(b, to, h.u.m.flag === 'k' ? to - 1 : to + 1, { hot, unit });
  else landFx(b, to, { hot, unit });
  if (h.u.m.promo) crownFx(b, to, { hot, unit });
  const king = checkSquare(gameId, s);
  if (king < 0) return;
  const delay = cap ? SLIDE + 200 : SLIDE;
  if (r && r.reason === 'checkmate') mateFx(b, to, king, { hot, art: artFor(s.board[king]), unit, delay });
  else checkFx(b, to, king, { hot, unit, delay });
}

function playLocal(m) {
  const { game, gameId, s } = G;
  if (!game.play(s, m)) { sound.wrong(); return; }
  G.moves.push(game.encode(m));
  saveResume();
  G.selected = -1; G.hint = null;
  const last = lastMove(gameId, s);
  if (last && typeof last === 'object') G.anim = last;
  const r = game.result(s);
  if (r) G.over = r;
  updateLocal();
  const after = () => {
    feedback(gameId, s);
    if (G.over) return finishLocal();
    if (G.mode === 'ai' && game.turn(s) !== G.human) aiTurn();
  };
  if (gameId === 'oanquan' && s.trace) {
    const g = G;
    G.animating = true;
    updateLocal();
    return animateSow(s.trace, (frame) => { if (G === g && board) board.render(viewFor(gameId, s, { flip: G.flip, frame, canPlay: false, last: null })); },
      () => { if (G !== g) return; G.animating = false; updateLocal(); after(); });
  }
  after();
}

/** Shows Ô ăn quan sowing stone by stone, then calls done(). */
function animateSow(trace, draw, done) {
  const step = calm() ? 70 : 190;
  let k = 0;
  const tick = () => {
    if (k >= trace.length) { done(); return; }
    const f = trace[k++];
    draw(f);
    if (f.kind === 'capture') sound.capture(); else if (f.kind === 'drop') sound.pick();
    setTimeout(tick, f.kind === 'capture' ? step * 3 : f.kind === 'pick' ? step * 1.6 : step);
  };
  tick();
}

async function aiTurn() {
  const token = ++G.token;
  G.thinking = true;
  updateLocal();
  const started = Date.now();
  const move = await think(G.gameId, G.options, G.moves, G.level);
  // A short pause so a quick computer move still feels like a turn.
  const wait = Math.max(0, 450 - (Date.now() - started));
  await new Promise((r) => setTimeout(r, wait));
  if (!G || token !== G.token) return;
  G.thinking = false;
  if (move === null || move === undefined) { updateLocal(); return; }
  playLocal(move);
}

function finishLocal() {
  saveResume();
  const r = G.over;
  let outcome = null;
  if (G.mode === 'ai') outcome = r.winner === null || r.winner === undefined ? 'd' : r.winner === G.human ? 'w' : 'l';
  if (outcome) addResult(G.gameId, outcome);
  const won = outcome === 'w' || (G.mode === 'local' && r.winner !== null && r.winner !== undefined);
  const g = G;
  // A win against the computer earns stars on the leaderboard (the server replays the game first).
  const reward = outcome === 'w' && account.signedIn()
    ? api('bot', { game: g.gameId, options: g.options, level: g.level, human: g.human, moves: g.moves }).catch((e) => ({ error: e.code || 'offline' }))
    : null;
  setTimeout(() => {
    if (G !== g || g.over !== r || !document.querySelector('.play')) return;
    if (won) { sound.win(); confetti(); } else if (outcome === 'l') sound.lose(); else sound.pop();
    showResult({
      gameId: G.gameId, r, players: G.players, outcome,
      buttons: `<button class="btn big primary" data-act="restart">✨ ${t('Chơi ván mới', 'Play again')}</button>
        ${G.mode === 'ai' && outcome === 'w' && G.level < 3 ? `<button class="btn big" data-act="level-up">⬆️ ${t('Thử bạn khó hơn', 'Try a harder friend')}</button>` : ''}
        <button class="btn" data-act="close-result">👀 ${t('Xem lại bàn cờ', 'Look at the board')}</button>`,
    });
    if (outcome === 'w' && !account.signedIn()) {
      setReward(`⭐ ${t('Đăng nhập để nhận sao và lên bảng xếp hạng!', 'Sign in to collect stars and join the leaderboard!')} <button class="link" data-act="signin">${t('Đăng nhập', 'Sign in')}</button>`);
    }
    if (reward) {
      setReward(`<span class="spinner small" aria-hidden="true"></span> ${t('Đang cộng sao…', 'Adding your stars…')}`);
      reward.then((x) => {
        if (x.error === 'short') return setReward(`🙂 ${t('Ván quá ngắn để tính sao.', 'That game was too short to earn stars.')}`);
        if (x.error) return setReward(`📶 ${t('Chưa cộng được sao lúc này.', 'Could not add stars right now.')}`);
        if (x.duplicate) return setReward(`⭐ ${t('Ván này đã được tính rồi.', 'This game was already counted.')}`);
        const total = (x.stars || 0) + (x.bonus || 0);
        let html = total ? `<span class="star-pop">+${total} ⭐</span>` : '';
        if (x.bonus) html += ` 🎯 ${t('Hoàn thành thử thách hôm nay!', "Today's challenge done!")}`;
        if (x.capped) html += ` <small>${t('(đã đạt giới hạn sao hôm nay khi chơi với máy)', '(daily star limit against the computer reached)')}</small>`;
        if (!total && !x.capped) html = '';
        setReward(html);
        if (me) { me.week_stars = (me.week_stars || 0) + total; if (x.bonus) me.challenge_done = true; }
      });
    }
  }, resultDelay(gameIdOf(), r));
}
const gameIdOf = () => (R && R.room ? R.room.state.game : G && G.gameId);
/** The result card waits until the last effect has been seen. */
const resultDelay = (gameId, r) => (calm() ? 500 : r.reason === 'checkmate' ? 3300 : r.cells ? 1900 : 700);
function setReward(html) { const el = document.querySelector('.result .reward'); if (el) { el.innerHTML = html; el.hidden = !html; } }

function showResult({ gameId, r, players, outcome, buttons }) {
  closeResult();
  const why = (REASONS[r.reason] ? t(...REASONS[r.reason]) : '') + (r.score ? ` (${r.score[0]} – ${r.score[1]})` : '');
  let title, shot = 'art/win.webp';
  if (r.winner === null || r.winner === undefined) { title = t('Hòa rồi!', "It's a draw!"); shot = 'art/rank.webp'; }
  else if (outcome === 'w') { title = t('Bạn thắng rồi!', 'Victory'); if (r.reason === 'checkmate') shot = 'art/mate.webp'; }
  else if (outcome === 'l') { title = t('Lần sau sẽ thắng!', 'So close. Again?'); shot = 'art/lose.webp'; }
  else { title = `${esc(players[r.winner] ? players[r.winner].name : sideName(gameId, r.winner))} ${t('thắng!', 'wins!')}`; }
  const el = document.createElement('div');
  el.className = 'result';
  el.innerHTML = `<div class="result-card" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="result-pic"><img src="${shot}" width="880" height="495" alt=""></div><h2>${title}</h2><p>${why}</p>
    <p class="reward" hidden></p>
    ${outcome === 'l' ? `<p class="tip">${t('Mẹo: dùng nút 💡 Gợi ý khi bí nước nhé.', 'Tip: use 💡 Hint when you are stuck.')}</p>` : ''}
    <div class="result-btns">${buttons}</div></div>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  const first = el.querySelector('button');
  if (first) first.focus();
}
function closeResult() { document.querySelectorAll('.result').forEach((e) => e.remove()); }
// Back to the board: draw it again, so the king that broke in the finish stands on its square.
ACTIONS['close-result'] = () => { closeResult(); if (R && R.room) drawRoomGame(); else updateLocal(); };

ACTIONS.restart = () => {
  closeResult();
  if (!G) return;
  // Swap colors against the computer each new game? Keep the same: children like a stable side.
  startLocal(G.gameId, { mode: G.mode, level: G.level, human: G.human, options: G.options });
};
ACTIONS['level-up'] = () => {
  closeResult();
  setup.level = Math.min(3, G.level + 1); store.set('gc.level', String(setup.level));
  startLocal(G.gameId, { mode: G.mode, level: setup.level, human: G.human, options: G.options });
};
ACTIONS.undo = () => {
  if (!G || G.thinking) return;
  closeResult();
  G.token++;
  const { game, s } = G;
  const back = () => { if (game.undo(s)) G.moves.pop(); };
  back();
  if (G.mode === 'ai') while (s.history.length && game.turn(s) !== G.human) back();
  G.over = null; G.selected = -1; G.hint = null;
  saveResume();
  sound.pop();
  updateLocal();
  // Undoing everything as the second player: the computer opens the game again.
  if (G.mode === 'ai' && game.turn(s) !== G.human) aiTurn();
};
ACTIONS.hint = async () => {
  if (!canPlayLocal()) return;
  const token = ++G.token;
  $('#status').innerHTML = `💡 ${t('Đang tìm nước hay…', 'Looking for a good move…')}`;
  const move = await think(G.gameId, G.options, G.moves, 2);
  if (!G || token !== G.token || move === null) return;
  G.hint = move; G.selected = typeof move === 'object' ? (move.from ?? move.c) : -1;
  sound.pop();
  updateLocal();
  $('#status').innerHTML = `💡 ${t('Thử nước được tô sáng xem!', 'Try the glowing move!')}`;
  // On a phone the button is below the board: bring the glowing squares back on the screen.
  const b = $('#boardHost').getBoundingClientRect();
  if (b.top < 56 || b.bottom > innerHeight) $('#boardHost').scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
};
ACTIONS.flip = () => { if (G) { G.flip = !G.flip; updateLocal(); } };

// ---------- How to play ----------
ACTIONS.howto = (el) => {
  const id = el.dataset.game;
  const h = HOWTO[id];
  const dlg = document.createElement('dialog');
  dlg.className = `howto c-${info(id).color}`;
  dlg.innerHTML = `<h2>${info(id).icon} ${gameName(id)}</h2>
    <p class="goal">🎯 ${t(...h.goal)}</p>
    <ol>${h.steps.map((s) => `<li>${esc(t(...s))}</li>`).join('')}</ol>
    <button class="btn primary" data-close>${t('Hiểu rồi!', 'Got it!')}</button>`;
  document.body.append(dlg);
  dlg.querySelector('[data-close]').addEventListener('click', () => { dlg.close(); dlg.remove(); });
  dlg.addEventListener('cancel', () => dlg.remove());
  dlg.showModal();
};

// ---------- Settings ----------
ACTIONS.settings = () => {
  const dlg = document.createElement('dialog');
  dlg.className = 'settings';
  const draw = () => {
    const themes = [['arena', t('Đá', 'Stone')], ['club', t('Gỗ phẳng', 'Club')], ['walnut', t('Gỗ óc chó', 'Walnut')], ['maple', t('Gỗ phong', 'Maple')], ['green', t('Thi đấu', 'Tournament')], ['slate', t('Đá xám', 'Slate')], ['candy', t('Kẹo ngọt (trẻ em)', 'Candy (kids)')]];
    dlg.innerHTML = `<div class="set-head"><h2>⚙️ ${t('Hồ sơ và cài đặt', 'Profile and settings')}</h2><button class="icon-btn" data-x aria-label="${t('Đóng', 'Close')}">✕</button></div>
      <div class="me-preview">${avatarHtml(profile.avatar, 'huge')}<b>${esc(nickname(profile))}</b></div>
      <h3>${t('Chọn con vật của bạn', 'Pick your animal')}</h3>
      <div class="ava-grid">${AVATARS.map((a) => `<button class="ava-pick${a === profile.avatar ? ' on' : ''}" data-ava="${a}" aria-pressed="${a === profile.avatar}">${a}</button>`).join('')}</div>
      <h3>${t('Biệt danh', 'Nickname')}</h3>
      <div class="pills">${Array.from({ length: ADJ_COUNT }, (_, i) => `<button class="pill${i === profile.adj ? ' on' : ''}" data-adj="${i}">${esc(nickname({ avatar: profile.avatar, adj: i }))}</button>`).join('')}</div>
      <h3>${t('Quốc gia (lá cờ trên bảng xếp hạng)', 'Country (your flag on the leaderboard)')}</h3>
      <label class="country-pick">${flag(profile.country, 'big')}<select data-opt="country" aria-label="${t('Quốc gia', 'Country')}">
        <option value="">${t('— Không hiện —', '— Do not show —')}</option>
        ${COUNTRIES.map((c) => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1], getLang())).map(([c, n]) => `<option value="${c}"${c === profile.country ? ' selected' : ''}>${esc(n)}</option>`).join('')}
      </select></label>
      <h3>${t('Bàn cờ vua', 'Chess board')}</h3>
      <div class="pills">${themes.map(([k, l]) => `<button class="pill${theme() === k ? ' on' : ''}" data-theme="${k}">${l}</button>`).join('')}</div>
      <h3>${t('Bộ quân cờ vua', 'Chess pieces')}</h3>
      <div class="pills"><button class="pill${pieceSet() === 'arena' ? ' on' : ''}" data-pieces="arena">${t('Lửa và Băng', 'Ember and Ice')}</button><button class="pill${pieceSet() === 'standard' ? ' on' : ''}" data-pieces="standard">${t('Tiêu chuẩn', 'Standard')}</button><button class="pill${pieceSet() === 'heroes' ? ' on' : ''}" data-pieces="heroes">${t('Chiến binh', 'Heroes')}</button><button class="pill${pieceSet() === 'classic' ? ' on' : ''}" data-pieces="classic">${t('Gỗ 3D', '3D wood')}</button></div>
      <label class="switch"><input type="checkbox" data-opt="cute" ${cute() ? 'checked' : ''}> ${t('Quân cờ có mặt cười', 'Smiley chess pieces')}</label>
      <label class="switch"><input type="checkbox" data-opt="calm" ${calm() ? 'checked' : ''}> ${t('Hiệu ứng nhẹ nhàng (ít chuyển động)', 'Calm effects (less motion)')}</label>
      <label class="switch"><input type="checkbox" data-opt="sound" ${sound.muted ? '' : 'checked'}> ${t('Âm thanh', 'Sound')}</label>
      <h3>${t('Tài khoản (để chơi trực tuyến)', 'Account (for online play)')}</h3>
      <p class="small">${account.signedIn() ? `✅ ${t('Đã đăng nhập tài khoản HaiEduTech.', 'Signed in with HaiEduTech.')}` : t('Chưa đăng nhập. Chơi với máy và chơi chung một máy không cần tài khoản.', 'Not signed in. Playing the computer or on one device needs no account.')}</p>
      ${account.signedIn() ? `<button class="btn" data-signout>${t('Đăng xuất', 'Sign out')}</button>` : `<div class="signin-row"><button class="btn google" data-signin="google"><svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg> ${t('Tiếp tục với Google', 'Continue with Google')}</button> <button class="btn primary" data-signin>${t('Tài khoản HaiEduTech', 'HaiEduTech account')}</button></div>`}`;
  };
  draw();
  document.body.append(dlg);
  dlg.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.x !== undefined) { dlg.close(); dlg.remove(); refresh(); return; }
    if (b.dataset.ava) { profile.avatar = b.dataset.ava; saveProfile(profile); syncProfile(); sound.pop(); }
    else if (b.dataset.adj) { profile.adj = Number(b.dataset.adj); saveProfile(profile); syncProfile(); sound.pop(); }
    else if (b.dataset.theme) { store.set('gc.theme4', b.dataset.theme); sound.pop(); }
    else if (b.dataset.pieces) { store.set('gc.pieces3', b.dataset.pieces); setPieceStyle(b.dataset.pieces); sound.pop(); }
    else if (b.dataset.lang) { setLang(b.dataset.lang); }
    else if (b.dataset.signin !== undefined) { account.signIn(b.dataset.signin); return; }
    else if (b.dataset.signout !== undefined) { await account.signOut(); }
    else return;
    draw();
  });
  dlg.addEventListener('change', (e) => {
    const o = e.target.dataset.opt;
    if (o === 'country') { profile.country = isCountry(e.target.value) ? e.target.value : null; saveProfile(profile); syncProfile(); draw(); return; }
    if (o === 'cute') store.set('gc.cute2', e.target.checked ? '1' : '0');
    if (o === 'calm') { store.set('gc.calm', e.target.checked ? '1' : '0'); document.documentElement.classList.toggle('calm', calm()); }
    if (o === 'sound') { sound.setMuted(!e.target.checked); document.dispatchEvent(new CustomEvent('gc:sound')); }
  });
  dlg.addEventListener('cancel', () => { dlg.remove(); refresh(); });
  dlg.showModal();
};

// ---------- Live rooms ----------
let pendingRoomGame = null;
let R = null; // { room, code, selected, ... }
async function roomScreen(codeArg) {
  const { cleanCode, validCode, newCode, joinRoom, REACTIONS } = await import('./net/room.js');
  const code = cleanCode(codeArg);
  if (!validCode(code)) { history.replaceState(null, '', `#/room/${newCode()}`); return route(); }
  const shell = (body) => { app.innerHTML = `${header()}<main class="room-page" style="--pic:${pic('room')}">${body}</main>`; };

  if (!account.signedIn()) {
    shell(`<section class="card center">
      <div class="big-emoji">🌏</div><h1>${t('Chơi trực tuyến với bạn bè', 'Play online with friends')}</h1>
      <p>${t('Để vào phòng chơi trực tuyến, hãy đăng nhập tài khoản HaiEduTech. Bạn nhỏ hãy nhờ bố mẹ hoặc thầy cô giúp nhé.', 'To join a live room, sign in with a HaiEduTech account. Kids: ask a parent or teacher to help.')}</p>
      <p class="small">${t('Phòng', 'Room')} <b class="code">${code}</b></p>
      <div class="signin-row"><button class="btn big google" data-act="google"><svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg> ${t('Tiếp tục với Google', 'Continue with Google')}</button> <button class="btn big primary" data-act="signin">🔑 ${t('Tài khoản HaiEduTech', 'HaiEduTech account')}</button></div>
      <p><a href="#/">${t('Hoặc chơi với máy', 'Or play the computer')}</a></p></section>`);
    return;
  }

  shell(`<section class="card center"><div class="spinner" aria-hidden="true"></div><p>${t('Đang vào phòng', 'Joining room')} <b class="code">${code}</b>…</p></section>`);
  let room;
  const myToken = {};
  R = { token: myToken, code, selected: -1, anim: null, lastV: -1, goneTimers: {}, lastReact: 0, wasStatus: '', matches: {}, finished: {}, quick: readQuick(code) };
  try {
    room = await joinRoom(code, { ...profile, ratings: myRatings() }, (kind, detail) => { if (R && R.token === myToken) onRoom(kind, detail); });
  } catch (e) {
    if (!R || R.token !== myToken) return;
    shell(`<section class="card center"><div class="big-emoji">😕</div><h1>${t('Chưa vào được phòng', 'Could not join the room')}</h1>
      <p>${t('Hãy kiểm tra mạng rồi thử lại.', 'Check the internet connection and try again.')}</p>
      <button class="btn big primary" data-act="retry-room">🔁 ${t('Thử lại', 'Try again')}</button> <a class="btn" href="#/">${t('Về trang chính', 'Home')}</a></section>`);
    return;
  }
  if (!R || R.token !== myToken) { room.leave(); return; }
  R.room = room;
  leaveScreen = () => { Object.values(R.goneTimers).forEach(clearTimeout); clearTimeout(R.quickTimer); room.leave(); R = null; closeResult(); };
  R.reactions = REACTIONS;
  // The person who made the room from the setup screen picks the game they chose there.
  if (pendingRoomGame) {
    const p = pendingRoomGame; pendingRoomGame = null;
    setTimeout(() => { if (room.isHost && room.state.status === 'lobby') room.setGame(p.game, p.options); }, 600);
  }
  drawRoom();
  if (R.quick) {
    room.sit(R.quick.seat);
    // The opponent from the queue should arrive within seconds; if not, go back to the queue.
    R.quickTimer = setTimeout(() => {
      if (R && R.room === room && room.state.status === 'lobby' && room.state.round === 0) {
        sound.wrong();
        go(`#/quick/${R.quick.game}`);
      }
    }, 25000);
    autoQuick();
  }
}
function readQuick(code) {
  try {
    const q = JSON.parse(sessionStorage.getItem('gc.quick') || 'null');
    if (q && q.code === code && Date.now() - q.at < 10 * 60 * 1000) return q;
  } catch { /* ignore */ }
  return null;
}
// In a quick-match room the host sets the game and starts as soon as both players sit.
function autoQuick() {
  if (!R || !R.quick || !R.room) return;
  const room = R.room, st = room.state, q = R.quick;
  if (room.seat < 0 && st.status === 'lobby' && !st.seats[q.seat]) room.sit(q.seat);
  if (!room.isHost || st.status !== 'lobby' || st.round > 0) return;
  if (st.game !== q.game) { room.setGame(q.game, q.game === 'caro' ? { rule: 'free' } : {}); return; }
  if (room.canStart()) { clearTimeout(R.quickTimer); room.start(); }
}

// ---------- Rated online games ----------
// Each seated, signed-in player opens the match when a round starts and reports the end; the server replays
// the moves and updates both ratings once.
function ratedStart() {
  const room = R.room, st = room.state;
  if (room.seat < 0 || !account.signedIn() || R.matches[st.round]) return;
  const round = st.round;
  R.matches[round] = api('start', { room: room.code, round, game: st.game, options: st.options, seat: room.seat })
    .then((x) => x.match).catch(() => null);
}
async function ratedFinish() {
  const room = R.room, st = room.state, r = st.result;
  const round = st.round, seat = room.seat;
  if (seat < 0 || !r || R.finished[round] || !R.matches[round]) return;
  R.finished[round] = true;
  const match = await R.matches[round];
  const none = () => { if (R && R.room.state.round === round) { R.ratingHtml = ''; setReward(''); } };
  if (!match) return none();
  const claim = r.reason === 'resign' ? { type: 'resign', by: 1 - r.winner } : r.reason === 'left' ? { type: 'left' } : { type: 'board' };
  if (claim.type === 'left' && r.winner !== seat) return none();
  const moves = st.moves.slice();
  for (let attempt = 0; attempt < 6; attempt++) {
    let x;
    try { x = await api('finish', { match, claim, moves }); } catch { x = null; }
    if (x && x.status !== 202) return showRating(x, seat, round);
    await new Promise((res) => setTimeout(res, 2500));
  }
  none();
}
function showRating(x, seat, round) {
  if (!R || R.room.state.round !== round) return;
  let html;
  if (!x.rated) html = x.why === 'pair_cap' ? `🙂 ${t('Ván này không tính điểm (hai bạn đã đấu nhiều lần hôm nay).', 'Not rated: you two already played a lot today.')}` : '';
  else {
    const d = x.change[seat], newR = x.rating[seat], stars = x.stars[seat];
    const before = newR - d;
    const up = tierOf(newR).min > tierOf(before).min;
    html = `<span class="rating-pop ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : ''}${d}</span> ${t('điểm', 'points')} → <b>${newR}</b> ${tierBadge(newR)}${stars ? ` <span class="star-pop">+${stars} ⭐</span>` : ''}`;
    if (up) { html += `<br>🎉 ${t('Lên hạng mới!', 'New rank!')}`; confetti(80); }
    if (me) {
      me.ratings = me.ratings || {};
      me.ratings[R.room.state.game] = { ...(me.ratings[R.room.state.game] || {}), rating: newR };
      me.week_stars = (me.week_stars || 0) + stars;
    }
  }
  R.ratingHtml = html;
  setReward(html);
}
ACTIONS.signin = () => account.signIn();
ACTIONS.google = () => account.signIn('google');

// ---------- Quick match ----------
async function quickScreen(gameId) {
  const c = info(gameId);
  const shell = (body) => { app.innerHTML = `${header()}<main class="room-page quick-page c-${c.color}" style="--pic:${pic(gameId)}">${body}</main>`; };
  if (!account.signedIn()) {
    shell(`<section class="card center"><div class="big-emoji">⚡</div><h1>${t('Ghép trận nhanh', 'Quick match')}</h1>
      <p>${t('Đăng nhập tài khoản HaiEduTech để gặp người chơi khác và lên bảng xếp hạng. Bạn nhỏ hãy nhờ bố mẹ hoặc thầy cô giúp nhé.', 'Sign in with HaiEduTech to meet other players and climb the leaderboard. Kids: ask a parent or teacher to help.')}</p>
      <div class="signin-row"><button class="btn big google" data-act="google"><svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg> ${t('Tiếp tục với Google', 'Continue with Google')}</button> <button class="btn big primary" data-act="signin">🔑 ${t('Tài khoản HaiEduTech', 'HaiEduTech account')}</button></div>
      <p><a href="#/play/${gameId}">${t('Hoặc chơi với máy', 'Or play the computer')}</a></p></section>`);
    return;
  }
  const rating = myRating(gameId);
  shell(`<section class="card center searching">
      <div class="radar" aria-hidden="true"><span>${c.icon}</span><i></i><i></i><i></i></div>
      <h1>${t('Đang tìm đối thủ…', 'Finding an opponent…')}</h1>
      <p>${t(c.vi, c.en)} · ${t('ván tính điểm', 'rated game')} · ${tierBadge(rating)} ${rating}</p>
      <div class="queue" id="queue"></div>
      <div class="pills center-pills">${CATALOG.filter((x) => GAMES[x.id]).map((x) => `<a class="pill${x.id === gameId ? ' on' : ''}" href="#/quick/${x.id}">${x.icon} ${t(x.vi, x.en)}</a>`).join('')}</div>
      <p class="small" id="quickHint">${t('Trong lúc chờ, bạn có thể đổi trò chơi. Nếu chưa ai vào, hãy rủ bạn bè cùng chơi nhé!', 'While you wait you can switch games. If nobody comes, invite a friend!')}</p>
      <a class="btn" href="#/">✖ ${t('Huỷ', 'Cancel')}</a>
    </section>`);
  const token = {};
  QUICK = token;
  let q = null;
  const hintTimer = setTimeout(() => {
    const el = $('#quickHint');
    if (el && QUICK === token) el.innerHTML = `🤔 ${t('Chưa có ai chờ chơi trò này. Thử ghép trò khác, chơi với máy, hoặc', 'Nobody is waiting for this game yet. Try another game, play the computer, or')} <button class="link" data-act="new-room">${t('mời bạn bè vào phòng riêng', 'invite friends to a private room')}</button>.`;
  }, 30000);
  leaveScreen = () => { QUICK = null; clearTimeout(hintTimer); if (q) q.leave(); };
  try {
    const { joinQueue } = await import('./net/club.js');
    q = await joinQueue(gameId, { ...profile, rating }, {
      onWaiting(list) {
        const el = $('#queue');
        if (!el || QUICK !== token) return;
        el.innerHTML = list.slice(0, 12).map((p) => `<span class="member">${avatarHtml(p.avatar)}${isCountry(p.c) ? flag(p.c) : ''}</span>`).join('')
          + (list.length > 12 ? `<span class="member">+${list.length - 12}</span>` : '');
      },
      onMatch({ code, seat }) {
        if (QUICK !== token) return;
        clearTimeout(hintTimer);
        try { sessionStorage.setItem('gc.quick', JSON.stringify({ code, seat, game: gameId, at: Date.now() })); } catch { /* ignore */ }
        sound.win();
        const box = $('.searching h1');
        if (box) box.textContent = t('Đã tìm thấy đối thủ! 🎉', 'Opponent found! 🎉');
        leaveScreen = null; // the queue leaves by itself after a moment
        setTimeout(() => { if (QUICK === token) { QUICK = null; go(`#/room/${code}`); } }, 900);
      },
    });
    if (QUICK !== token) q.leave();
  } catch {
    if (QUICK !== token) return;
    shell(`<section class="card center"><div class="big-emoji">😕</div><h1>${t('Chưa kết nối được', 'Could not connect')}</h1>
      <p>${t('Hãy kiểm tra mạng rồi thử lại.', 'Check the internet connection and try again.')}</p>
      <button class="btn big primary" data-act="retry-room">🔁 ${t('Thử lại', 'Try again')}</button></section>`);
  }
}
let QUICK = null;

// ---------- Leaderboards ----------
const rankView = { kind: 'week', game: 'chess' };
async function rankScreen(arg) {
  if (arg === 'rating' || arg === 'countries' || arg === 'week') rankView.kind = arg;
  const tabs = [['week', `⭐ ${t('Sao tuần này', 'Stars this week')}`], ['rating', `🏅 ${t('Điểm xếp hạng', 'Ratings')}`], ['countries', `🌍 ${t('Cúp quốc gia', 'Country cup')}`]];
  app.innerHTML = `${header()}<main class="rank-page">
    <section class="rank-head" style="--pic:${pic('rank')}">
      <h1>${t('Bảng xếp hạng', 'Leaderboard')}</h1>
      <p>${t('Thắng máy để nhận sao, thắng người chơi khác để tăng điểm. Bảng sao làm mới mỗi thứ Hai.', 'Beat the computer for stars, beat other players for rating points. Stars reset every Monday.')}</p>
      <div class="pills">${tabs.map(([k, l]) => `<button class="pill big${rankView.kind === k ? ' on' : ''}" data-act="rank-kind" data-kind="${k}">${l}</button>`).join('')}</div>
      ${rankView.kind === 'rating' ? `<div class="pills">${CATALOG.filter((x) => GAMES[x.id]).map((x) => `<button class="pill${rankView.game === x.id ? ' on' : ''}" data-act="rank-game" data-game="${x.id}">${x.icon} ${t(x.vi, x.en)}</button>`).join('')}</div>` : ''}
    </section>
    ${account.signedIn() ? '' : `<section class="card slim">🔑 ${t('Đăng nhập để có tên trên bảng xếp hạng.', 'Sign in to get your name on the board.')} <button class="btn small google" data-act="google">Google</button> <button class="btn small primary" data-act="signin">${t('Tài khoản HaiEduTech', 'HaiEduTech account')}</button></section>`}
    <section class="rank-list" id="rankList"><div class="spinner" aria-hidden="true"></div></section>
    <section class="rank-rules">
      <h2>${t('Cách nhận sao và điểm', 'How stars and points work')}</h2>
      <ul>
        <li>🤖 ${t('Thắng máy: Tốt +1⭐, Mã +2⭐, Xe +3⭐, Hậu +5⭐ (tối đa 60⭐ mỗi ngày).', 'Beat the computer: Pawn +1⭐, Knight +2⭐, Rook +3⭐, Queen +5⭐ (up to 60⭐ a day).')}</li>
        <li>🎯 ${t('Thử thách hôm nay: +5⭐ thưởng.', "Today's challenge: +5⭐ bonus.")}</li>
        <li>⚡ ${t('Thắng người chơi khác: +3⭐ (thắng người hạng cao hơn: +5⭐), hòa +1⭐, và điểm xếp hạng thay đổi theo đối thủ.', 'Beat another player: +3⭐ (beat a higher-rated player: +5⭐), draw +1⭐, and your rating changes by your opponent.')}</li>
        <li>🏅 ${t('Hạng: 🥉 Đồng → 🥈 Bạc (1100) → 🥇 Vàng (1250) → 💎 Kim cương (1400) → 👑 Huyền thoại (1600).', 'Ranks: 🥉 Bronze → 🥈 Silver (1100) → 🥇 Gold (1250) → 💎 Diamond (1400) → 👑 Legend (1600).')}</li>
        <li>🌍 ${t('Cúp quốc gia: sao của mọi người chơi cùng một nước được cộng lại.', 'Country cup: the stars of all players from a country are added up.')}</li>
      </ul>
    </section>
  </main>${footer()}`;
  const view = { ...rankView };
  let data;
  try { data = await api('board', { kind: view.kind, game: view.game }); }
  catch {
    const el = $('#rankList');
    if (el) el.innerHTML = `<p class="center">📶 ${t('Chưa tải được bảng xếp hạng. Thử lại sau nhé.', 'Could not load the leaderboard. Try again soon.')}</p>`;
    return;
  }
  const el = $('#rankList');
  if (!el || rankView.kind !== view.kind || rankView.game !== view.game) return;
  const rows = data.rows || [];
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
  if (!rows.length) { el.innerHTML = `<p class="center empty">🌱 ${t('Chưa có ai ở đây. Hãy là người đầu tiên!', 'Nobody here yet. Be the first!')}</p>`; return; }
  if (view.kind === 'countries') {
    el.innerHTML = `<ol class="board">${rows.map((r, i) => `<li class="${i < 3 ? 'top top' + i : ''}${r.country === profile.country ? ' mine' : ''}">
      <span class="pos">${medal(i)}</span>${flag(r.country, 'big')}<span class="who"><b>${esc(countryName(r.country))}</b><small>${r.players} ${t('người chơi', 'players')}</small></span><span class="val">${r.stars} ⭐</span></li>`).join('')}</ol>`;
    return;
  }
  el.innerHTML = `<ol class="board">${rows.map((r, i) => `<li class="${i < 3 ? 'top top' + i : ''}${r.me ? ' mine' : ''}">
    <span class="pos">${medal(i)}</span>${avatarHtml(r.avatar)}<span class="who"><b>${flag(r.country)} ${nameWithTag(r)}${r.me ? ` <small class="you">${t('bạn', 'you')}</small>` : ''}</b>
    <small>${view.kind === 'rating' ? `${tierBadge(r.rating)} · ${r.games} ${t('ván', 'games')}${r.streak >= 3 ? ` · 🔥${r.streak}` : ''}` : `${r.wins} ${t('trận thắng', 'wins')}`}</small></span>
    <span class="val">${view.kind === 'rating' ? r.rating : `${r.stars} ⭐`}</span></li>`).join('')}</ol>`;
}
ACTIONS['rank-kind'] = (el) => { sound.pick(); rankView.kind = el.dataset.kind; rankScreen(); };
ACTIONS['rank-game'] = (el) => { sound.pick(); rankView.game = el.dataset.game; rankScreen(); };
ACTIONS['retry-room'] = () => route();

function roomPlayers(room) {
  const ms = room.members;
  return room.state.seats.map((k) => {
    const m = ms.find((x) => x.key === k);
    if (!m) return null;
    const rating = Number(m.ratings && m.ratings[room.state.game]) || 1000;
    return { avatar: AVATARS.includes(m.avatar) ? m.avatar : '🙂', name: nickname({ avatar: m.avatar, adj: m.adj }) + (m.me ? t(' (bạn)', ' (you)') : ''), me: m.me, key: k,
      country: isCountry(m.country) ? m.country : null, rating: Math.max(100, Math.min(4000, Math.round(rating))) };
  });
}

function onRoom(kind, detail) {
  const room = R.room;
  if (!room) return;
  if (kind === 'react') return showReaction(detail);
  if (kind === 'kind') return go(`#/loto/${room.code}`); // this code belongs to a Bingo room
  if (kind === 'members') watchSeats();
  if (kind === 'members' || kind === 'state') autoQuick();
  if (kind === 'state') {
    // The host repeats the state after every move: skip redrawing when nothing visible changed.
    if (sigOf(room.state) === R.sig) return;
  }
  if (kind === 'move') {
    const s = room.position, gameId = room.state.game;
    const last = lastMove(gameId, s);
    R.selected = -1;
    if (last && typeof last === 'object') R.anim = last;
    if (board && room.state.status !== 'lobby') {
      R.sig = sigOf(room.state);
      if (gameId === 'oanquan' && s.trace) {
        const flip = room.seat === 1;
        R.animating = true;
        animateSow(s.trace, (frame) => { if (R && R.room === room && board) board.render(viewFor(gameId, s, { flip, frame, canPlay: false, last: null })); },
          () => { if (!R || R.room !== room) return; R.animating = false; drawRoom(); });
        return;
      }
      drawRoomGame();
      feedback(gameId, s);
    }
    return;
  }
  drawRoom();
}

// When a seated player disappears during a game, the host waits a little before ending it.
function watchSeats() {
  const room = R.room;
  const here = new Set(room.members.map((m) => m.key));
  room.state.seats.forEach((k, seat) => {
    const gone = k && !here.has(k) && room.state.status === 'playing';
    if (gone && !R.goneTimers[seat]) R.goneTimers[seat] = setTimeout(() => { R && R.room.playerGone(seat); if (R) delete R.goneTimers[seat]; }, 45000);
    if (!gone && R.goneTimers[seat]) { clearTimeout(R.goneTimers[seat]); delete R.goneTimers[seat]; }
  });
}

const sigOf = (st) => [st.game, JSON.stringify(st.options), st.round, st.moves.length, st.status, st.seats.join(), st.rematch.join()].join('|');
function drawRoom() {
  const room = R.room;
  const st = room.state;
  R.sig = sigOf(st);
  if (st.status === 'lobby') { board = null; closeResult(); R.wasStatus = 'lobby'; return roomLobby(); }
  if (!board || !$('.play') || $('.play').dataset.game !== st.game || R.wasStatus === 'lobby') {
    playScreen({ online: room, reactions: R.reactions, onTap: tapRoom });
  }
  const justOver = st.status === 'over' && R.wasStatus !== 'over';
  if (st.status === 'playing' && R.wasStatus !== 'playing') closeResult();
  if (st.status === 'playing') ratedStart();
  if (justOver) ratedFinish();
  R.wasStatus = st.status;
  drawRoomGame();
  if (justOver) roomResult();
}

function roomLobby() {
  const room = R.room, st = room.state;
  const players = roomPlayers(room);
  const link = `${location.origin}${location.pathname}#/room/${room.code}`;
  const seatCard = (seat) => {
    const p = players[seat];
    const mine = room.seat === seat;
    return `<div class="seat-card side-bg-${st.game}-${seat}">
      <span class="side-chip side-${st.game}-${seat}">${sideName(st.game, seat)}${seat === 0 ? ` · ${t('đi trước', 'first')}` : ''}</span>
      ${p ? `${avatarHtml(p.avatar, 'huge')}<b>${p.country ? flag(p.country) + ' ' : ''}${esc(p.name)}</b>${tierBadge(p.rating)}${mine ? `<button class="btn small ghost" data-act="stand">${t('Đứng dậy', 'Stand up')}</button>` : ''}`
        : `<span class="ava huge empty" aria-hidden="true">❔</span><button class="btn primary" data-act="sit" data-seat="${seat}">🪑 ${t('Ngồi vào đây', 'Sit here')}</button>`}
    </div>`;
  };
  const games = CATALOG.filter((c) => GAMES[c.id]);
  app.innerHTML = `${header()}<main class="room-page c-${info(st.game).color}" style="--pic:${pic('room')}">
    ${R.quick ? `<section class="card center slim">⚡ ${t('Ghép trận: đang chờ đối thủ vào phòng…', 'Quick match: waiting for your opponent to arrive…')} <span class="spinner small" aria-hidden="true"></span></section>` : ''}
    <section class="room-head">
      <div><h1>🎪 ${t('Phòng chơi', 'Game room')} <span class="code big">${room.code}</span></h1>
      <p>${t('Gửi mã hoặc đường link này cho bạn bè. Ai vào phòng cũng có thể xem; hai người ngồi vào ghế sẽ chơi.', 'Send this code or link to friends. Everyone in the room can watch; the two in the seats play.')}</p></div>
      <div class="share"><button class="btn" data-act="copy-link" data-link="${esc(link)}">🔗 ${t('Sao chép link', 'Copy link')}</button>
      ${navigator.share ? `<button class="btn" data-act="share-link" data-link="${esc(link)}">📤 ${t('Chia sẻ', 'Share')}</button>` : ''}</div>
    </section>
    <section class="room-game">
      <h2>${t('Trò chơi', 'Game')}${room.isHost ? '' : ` · <small>${t('chủ phòng 👑 chọn', 'the host 👑 picks')}</small>`}</h2>
      <div class="pills">${games.map((c) => `<button class="pill big${st.game === c.id ? ' on' : ''}" data-act="room-game" data-game="${c.id}" ${room.isHost ? '' : 'disabled'}>${c.icon} ${t(c.vi, c.en)}</button>`).join('')}</div>
      ${st.game === 'caro' ? `<div class="pills">${[['free', t('5 quân là thắng', 'Any five wins')], ['vn', t('Luật Việt Nam', 'Vietnamese rule')]].map(([r, l]) => `<button class="pill${(st.options.rule || 'free') === r ? ' on' : ''}" data-act="room-rule" data-rule="${r}" ${room.isHost ? '' : 'disabled'}>${l}</button>`).join('')}</div>` : ''}
    </section>
    <section class="seats">${seatCard(0)}<div class="vs" aria-hidden="true">VS</div>${seatCard(1)}</section>
    <div class="room-go">${room.isHost
      ? `<button class="btn big primary" data-act="room-start" ${room.canStart() ? '' : 'disabled'}>▶ ${t('Bắt đầu!', 'Start!')}</button>${room.canStart() ? '' : `<p class="small">${t('Cần đủ hai người ngồi vào ghế.', 'Two players need to sit down.')}</p>`}`
      : `<p class="small">⏳ ${t('Chờ chủ phòng 👑 bắt đầu…', 'Waiting for the host 👑 to start…')}</p>`}</div>
    <section class="members"><h2>👀 ${t('Trong phòng', 'In the room')} (${room.members.length})</h2>
      <div class="member-row">${room.members.map((m) => `<span class="member${m.me ? ' me' : ''}">${avatarHtml(m.avatar)}${isCountry(m.country) ? flag(m.country) : ''}${esc(nickname({ avatar: m.avatar, adj: m.adj }))}${m.host ? ' 👑' : ''}${m.seat >= 0 ? ' 🪑' : ''}</span>`).join('')}</div>
      <div class="reactions">${R.reactions.map((e) => `<button class="react" data-act="react" data-emoji="${e}">${e}</button>`).join('')}</div>
    </section>
    <p class="small center"><a href="#/">← ${t('Rời phòng', 'Leave the room')}</a></p>
  </main>`;
}
ACTIONS.sit = (el) => { sound.pop(); R.room.sit(Number(el.dataset.seat)); };
ACTIONS.stand = () => { sound.pop(); R.room.sit(null); };
ACTIONS['room-game'] = (el) => { sound.pick(); R.room.setGame(el.dataset.game, el.dataset.game === 'caro' ? { rule: 'free' } : {}); };
ACTIONS['room-rule'] = (el) => { sound.pick(); R.room.setGame('caro', { rule: el.dataset.rule }); };
ACTIONS['room-start'] = () => { R.room.start(); };
ACTIONS['copy-link'] = async (el) => {
  try { await navigator.clipboard.writeText(el.dataset.link); el.textContent = `✅ ${t('Đã chép!', 'Copied!')}`; sound.pop(); }
  catch { prompt(t('Sao chép link này:', 'Copy this link:'), el.dataset.link); }
};
ACTIONS['share-link'] = (el) => { navigator.share({ title: t('Vào chơi cờ với mình nhé!', 'Come play with me!'), url: el.dataset.link }).catch(() => {}); };

function drawRoomGame() {
  const room = R.room, st = room.state, gameId = st.game, s = room.position;
  const seat = room.seat;
  const players = roomPlayers(room);
  const flip = seat === 1 && (gameId === 'chess' || gameId === 'xiangqi' || gameId === 'oanquan' || gameId === 'checkers');
  const turn = GAMES[gameId].turn(s);
  const canPlay = st.status === 'playing' && seat === turn && !R.animating;
  board.render(viewFor(gameId, s, { flip, selected: R.selected, targets: canPlay ? targetsFor(gameId, s, R.selected) : [], anim: R.anim, canPlay, win: st.result && st.result.cells }));
  R.anim = null;
  const topSide = flip ? 0 : 1;
  $('#pTop').innerHTML = pcard(gameId, topSide, players[topSide], st.status === 'playing' && turn === topSide, false, sideExtra(gameId, s, topSide)) || '';
  $('#pBottom').innerHTML = pcard(gameId, 1 - topSide, players[1 - topSide], st.status === 'playing' && turn === 1 - topSide, false, sideExtra(gameId, s, 1 - topSide));
  let msg;
  if (st.status === 'over' && st.result) msg = resultLine(gameId, st.result, players);
  else if (seat < 0) msg = `👀 ${t('Bạn đang xem. Lượt của', 'You are watching. Turn:')} ${esc(players[turn] ? players[turn].name : sideName(gameId, turn))}`;
  else if (canPlay) msg = checkSquare(gameId, s) >= 0 ? `⚠️ ${t('Bạn đang bị chiếu! Hãy cứu vua.', 'You are in check! Save your king.')}` : `👉 ${t('Đến lượt bạn!', 'Your turn!')}`;
  else msg = `⏳ ${t('Chờ', 'Waiting for')} ${esc(players[turn] ? players[turn].name : sideName(gameId, turn))}…`;
  if (st.status === 'playing' && Object.keys(R.goneTimers).length) msg += `<br><small>📶 ${t('Một người chơi bị mất kết nối, đang chờ…', 'A player lost connection, waiting…')}</small>`;
  $('#status').innerHTML = msg;
  $('#controls').innerHTML = st.status === 'playing'
    ? (seat >= 0 ? `<button class="btn" data-act="room-resign">🏳️ ${t('Xin thua', 'Resign')}</button>` : '')
    : `${seat >= 0 ? `<button class="btn primary" data-act="room-rematch" ${st.rematch.includes(room.key) ? 'disabled' : ''}>🔁 ${st.rematch.includes(room.key) ? t('Chờ bạn đồng ý…', 'Waiting for your friend…') : t('Chơi lại (đổi bên)', 'Rematch (swap sides)')}</button>` : ''}
       ${room.isHost ? `<button class="btn" data-act="room-lobby">🎪 ${t('Về phòng chờ', 'Back to the room')}</button>` : ''}`;
  $('#controls').innerHTML += `<a class="btn ghost" href="#/">🚪 ${t('Rời phòng', 'Leave')}</a>`;
  const w = room.members.filter((m) => m.seat < 0);
  $('#watchers').innerHTML = w.length ? `👀 ${t('Đang xem', 'Watching')}: ${w.map((m) => avatarHtml(m.avatar)).join('')}` : '';
  renderMoves(gameId, s);
}
function tapRoom(i) {
  const room = R.room, st = room.state;
  if (R.animating) return;
  if (st.status !== 'playing' || room.seat !== GAMES[st.game].turn(room.position)) { if (st.status === 'playing' && room.seat >= 0) sound.wrong(); return; }
  const move = pickMove(st.game, room.position, R.selected, i, (sel) => { R.selected = sel; drawRoomGame(); });
  if (move === undefined) return;
  const send = (m) => { R.selected = -1; if (!room.move(GAMES[st.game].encode(m))) sound.wrong(); };
  if (Array.isArray(move)) return choosePromotion(move, room.seat, send);
  send(move);
}
function roomResult() {
  const room = R.room, st = room.state, r = st.result;
  if (!r) return;
  const seat = room.seat;
  const outcome = seat < 0 ? null : r.winner === null || r.winner === undefined ? 'd' : r.winner === seat ? 'w' : 'l';
  if (outcome) addResult(st.game, outcome);
  const round = st.round;
  R.ratingHtml = null;
  setTimeout(() => {
    if (!R || R.room !== room || room.state.round !== round || room.state.status !== 'over') return;
    if (outcome === 'w' || (seat < 0 && r.winner !== null)) { sound.win(); confetti(); } else if (outcome === 'l') sound.lose(); else sound.pop();
    showResult({ gameId: st.game, r, players: roomPlayers(room), outcome,
      buttons: `${seat >= 0 ? `<button class="btn big primary" data-act="room-rematch">🔁 ${t('Chơi lại (đổi bên)', 'Rematch (swap sides)')}</button>` : ''}
        ${R.quick ? `<a class="btn big sun" href="#/quick/${st.game}">⚡ ${t('Tìm đối thủ mới', 'Find a new opponent')}</a>` : ''}
        <button class="btn" data-act="close-result">👀 ${t('Xem bàn cờ', 'See the board')}</button>` });
    if (seat >= 0 && account.signedIn()) setReward(R.ratingHtml ?? `<span class="spinner small" aria-hidden="true"></span> ${t('Đang tính điểm…', 'Updating ratings…')}`);
  }, resultDelay(gameIdOf(), r));
}
ACTIONS['room-resign'] = () => {
  const dlg = document.createElement('dialog');
  dlg.className = 'confirm';
  dlg.innerHTML = `<p>${t('Bạn chắc chắn muốn xin thua ván này?', 'Do you really want to give up this game?')}</p><div class="result-btns"><button class="btn" data-no>${t('Chơi tiếp', 'Keep playing')}</button><button class="btn primary" data-yes>🏳️ ${t('Xin thua', 'Resign')}</button></div>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => { if (e.target.closest('[data-yes]')) R.room.resign(); if (e.target.closest('button')) { dlg.close(); dlg.remove(); } });
  dlg.addEventListener('cancel', () => dlg.remove());
  dlg.showModal();
};
ACTIONS['room-rematch'] = () => { closeResult(); sound.pop(); R.room.rematch(); };
ACTIONS['room-lobby'] = () => { closeResult(); R.room.backToLobby(); };
ACTIONS.react = (el) => {
  if (!R || !R.room) return;
  const now = Date.now();
  if (now - R.lastReact < 1200) return;
  R.lastReact = now;
  R.room.react(el.dataset.emoji);
};
function showReaction({ emoji, by }) {
  sound.pop();
  const room = R.room;
  const seat = room.state.seats.indexOf(by);
  let x = innerWidth / 2, y = innerHeight - 80;
  const flip = room.seat === 1 && (room.state.game === 'chess' || room.state.game === 'xiangqi' || room.state.game === 'oanquan' || room.state.game === 'checkers');
  const card = seat >= 0 && $('.play') ? (seat === (flip ? 0 : 1) ? $('#pTop') : $('#pBottom')) : null;
  if (card) { const b = card.getBoundingClientRect(); x = b.left + 40; y = b.top + b.height / 2; }
  const m = room.members.find((p) => p.key === by);
  const el = document.createElement('div');
  el.className = 'float-react';
  el.innerHTML = `${m ? `<small>${esc(m.avatar)}</small>` : ''}${esc(emoji)}`;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}

// ---------- Lô tô ----------
const loto = createLoto({
  app, header: (x) => header(x), footer: () => footer(), t, esc, sound, confetti, avatarHtml, nickname, account, flag, isCountry, go, ACTIONS, store,
  profile: () => profile,
  setLeave: (f) => { leaveScreen = f; },
  showFloat(emoji) {
    sound.pop();
    const el = document.createElement('div');
    el.className = 'float-react';
    el.textContent = emoji;
    el.style.left = `${20 + Math.random() * 60}vw`; el.style.top = '70vh';
    document.body.append(el);
    setTimeout(() => el.remove(), 2200);
  },
});

// ---------- Start ----------
async function boot() {
  document.documentElement.lang = getLang();
  document.documentElement.classList.toggle('calm', calm());
  document.title = t('Câu lạc bộ Cờ · HaiEduTech', 'Game Club · HaiEduTech');
  const ok = await account.start();
  if (!ok) return;
  route();
  if (account.signedIn()) {
    await loadMe();
    // Redraw the lobby (or the leaderboard) with the player's stars and flag once they arrive.
    const page = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (page === '' || page === 'rank') refresh();
    import('./net/club.js').then((c) => { c.onOnline(drawOnline); c.joinOnline(profile.country); }).catch(() => {});
  }
  account.onChange(() => { if (!account.signedIn()) me = null; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
