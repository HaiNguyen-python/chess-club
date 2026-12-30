// Lô tô screens: setup (#/loto), a game against three computer friends (#/loto/solo) and online rooms
// (#/loto/<CODE>) where one caller and any number of players play together.
import { ticketFor, drawOrder, fullRows, missing, callLine } from './games/loto.js';

const BOT_NAMES = [
  { avatar: '🐣', vi: 'Gà Con', en: 'Little Chick' },
  { avatar: '🐶', vi: 'Cún Vui', en: 'Happy Puppy' },
  { avatar: '🤖', vi: 'Rô-bốt Bi', en: 'Robo Bee' },
];
const SPEED_LABELS = [[7, 'Chậm', 'Slow'], [5, 'Vừa', 'Normal'], [3.5, 'Nhanh', 'Fast']];

export function createLoto(ctx) {
  const { app, header, footer, t, esc, sound, confetti, avatarHtml, nickname, account, flag, isCountry, go, ACTIONS, setLeave, store } = ctx;
  const opts = {
    get speed() { return Number(store.get('gc.lotoSpeed', '5')); },
    get auto() { return store.get('gc.lotoAuto', '0') === '1'; },
    get voice() { return store.get('gc.lotoVoice', '1') === '1'; },
    get max() { return Number(store.get('gc.lotoMax', '99')) === 90 ? 90 : 99; },
    get tickets() { return Number(store.get('gc.lotoTickets', '1')); },
  };

  // ---------- The caller's voice ----------
  let viVoice;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    if (viVoice === undefined || viVoice === null) {
      const vs = speechSynthesis.getVoices();
      viVoice = vs.find((v) => /^en/i.test(v.lang)) || null;
    }
    return viVoice;
  }
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { viVoice = undefined; pickVoice(); };
  function say(n, line) {
    if (!opts.voice || !('speechSynthesis' in window) || sound.muted) return;
    try {
      speechSynthesis.cancel();
      const v = pickVoice();
      const u = new SpeechSynthesisUtterance(line.speakEn || `Number ${n}`);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
      u.rate = 0.95; u.pitch = 1.1;
      speechSynthesis.speak(u);
    } catch { /* no voice */ }
  }

  // ---------- Setup ----------
  function setupScreen() {
    const signed = account.signedIn();
    const pill = (key, value, label, on) => `<button class="pill${on ? ' on' : ''}" data-act="loto-opt" data-key="${key}" data-value="${value}">${label}</button>`;
    app.innerHTML = `${header()}
    <main class="loto-setup">
      <section class="loto-hero">
        <div class="lanterns" aria-hidden="true"><span>🏮</span><span>🏮</span></div>
        <h1>🎱 ${t('Lô tô', 'Bingo')}</h1>
        <p>${t('Trò chơi hội chợ Tết của Việt Nam: nghe gọi số, dò vé, đủ 5 số một hàng là hô "KINH!" nhé!', 'The New Year fair game from Vietnam: listen to the caller, mark your ticket, and shout "BINGO!" when a row of 5 is full!')}</p>
        <button class="btn small ghost" data-act="howto" data-game="loto">📖 ${t('Cách chơi', 'How to play')}</button>
      </section>
      <section class="loto-modes">
        <div class="cmp-card">
          <h3>🤖 ${t('Chơi với máy', 'Play the computer')}</h3>
          <p>${t('Thi với Gà Con, Cún Vui và Rô-bốt Bi. Ai kinh trước?', 'Race Little Chick, Happy Puppy and Robo Bee. Who wins first?')}</p>
          <h4>${t('Số vé', 'Tickets')}</h4><div class="pills">${pill('lotoTickets', '1', t('1 vé', '1 ticket'), opts.tickets === 1)}${pill('lotoTickets', '2', t('2 vé', '2 tickets'), opts.tickets === 2)}</div>
          <h4>${t('Bộ số', 'Numbers')}</h4><div class="pills">${pill('lotoMax', '99', '1 – 99', opts.max === 99)}${pill('lotoMax', '90', t('1 – 90 (bộ giấy cổ điển)', '1 – 90 (classic paper set)'), opts.max === 90)}</div>
          <h4>${t('Tốc độ gọi số', 'Calling speed')}</h4><div class="pills">${SPEED_LABELS.map(([s, vi, en]) => pill('lotoSpeed', s, t(vi, en), opts.speed === s)).join('')}</div>
          <h4>${t('Trợ giúp', 'Help')}</h4><div class="pills">${pill('lotoAuto', opts.auto ? '0' : '1', `${opts.auto ? '✅' : '⬜'} ${t('Tự đánh dấu số', 'Auto-mark numbers')}`, opts.auto)}${pill('lotoVoice', opts.voice ? '0' : '1', `${opts.voice ? '✅' : '⬜'} ${t('Đọc số thành tiếng', 'Read numbers aloud')}`, opts.voice)}</div>
          <button class="btn big primary" data-act="loto-solo">▶ ${t('Bắt đầu!', 'Start!')}</button>
        </div>
        <div class="cmp-card">
          <h3>🎉 ${t('Phòng lô tô với bạn bè', 'Bingo room with friends')}</h3>
          <p>${t('Bạn là người gọi số. Mời cả lớp, cả nhà vào chơi cùng lúc: bao nhiêu người cũng được!', 'You are the caller. Invite the whole class or family: any number of players!')}</p>
          ${signed ? `<button class="btn big sun" data-act="loto-new">🎤 ${t('Mở phòng và gọi số', 'Open a room and call')}</button>` : `<button class="btn primary" data-act="signin">🔑 ${t('Đăng nhập để mở phòng', 'Sign in to open a room')}</button>`}
          <form class="join-form" data-form="loto-join">
            <input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" aria-label="${t('Mã phòng', 'Room code')}">
            <button class="btn">${t('Vào phòng', 'Join')}</button>
          </form>
        </div>
      </section>
    </main>${footer()}`;
    const form = app.querySelector('[data-form="loto-join"]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const { cleanCode, validCode } = await import('./net/room.js');
      const code = cleanCode(form.code.value);
      if (validCode(code)) go(`#/loto/${code}`);
      else { sound.wrong(); form.code.classList.add('shake'); setTimeout(() => form.code.classList.remove('shake'), 500); }
    });
  }
  ACTIONS['loto-opt'] = (el) => { sound.pick(); store.set(`gc.${el.dataset.key}`, el.dataset.value); if (location.hash.startsWith('#/loto') && !L) setupScreen(); else if (L) drawGame(); };
  ACTIONS['loto-solo'] = () => { sound.pop(); go('#/loto/solo'); };
  ACTIONS['loto-new'] = async () => { const { newCode } = await import('./net/room.js'); sound.pop(); go(`#/loto/${newCode()}`); };

  // ---------- A game (solo or online) ----------
  // L = { mode: 'solo'|'online', seed, order, idx, status, tickets: [grid], marks: Set, players, winners, room? }
  let L = null;

  function startSolo() {
    const seed = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
    const me = ctx.profile();
    L = {
      mode: 'solo', seed, max: opts.max, order: drawOrder(seed, opts.max), idx: 0, status: 'playing', marks: new Set(), winners: [], speed: opts.speed,
      tickets: Array.from({ length: opts.tickets }, (_, k) => ticketFor(`${seed}|me${k}`, opts.max)),
      bots: BOT_NAMES.map((b, k) => ({ ...b, ticket: ticketFor(`${seed}|bot${k}`, opts.max), claimAt: -1 })),
      me: { avatar: me.avatar, name: nickname(me), country: me.country },
    };
    drawGame();
    tickSolo(true);
    setLeave(() => { stopSolo(); L = null; });
  }
  let soloTimer = null;
  function stopSolo() { clearTimeout(soloTimer); soloTimer = null; try { speechSynthesis.cancel(); } catch { /* ignore */ } }
  function tickSolo(first) {
    stopSolo();
    if (!L || L.mode !== 'solo' || L.status !== 'playing') return;
    soloTimer = setTimeout(() => {
      if (!L || L.status !== 'playing') return;
      if (L.idx >= L.max) { L.status = 'over'; drawGame(); return; }
      L.idx++;
      onCall();
      // Computer friends notice a full row and shout a moment later.
      const called = new Set(L.order.slice(0, L.idx));
      for (const b of L.bots) if (b.claimAt < 0 && fullRows(b.ticket, called).length) b.claimAt = L.idx;
      const ready = L.bots.filter((b) => b.claimAt >= 0);
      if (ready.length) {
        setTimeout(() => {
          if (!L || L.status !== 'playing') return;
          L.status = 'over';
          L.winners = ready.map((b) => b.vi);
          drawGame();
          sound.lose();
          showWin(false, ready.map((b) => `${b.avatar} ${t(b.vi, b.en)}`).join(', '));
        }, 1600);
      }
      tickSolo();
    }, first ? 1200 : L.speed * 1000);
  }

  function onCall() {
    const n = currentNumber();
    if (!n) return;
    const line = callLine(n, Math.random, maxNow());
    sound.pop();
    say(n, line);
    if (opts.auto) for (const tk of myTickets()) for (const row of tk) if (row.includes(n)) L.marks.add(n);
    L.line = line; L.lineFor = n;
    drawGame();
    const ball = app.querySelector('.loto-ball');
    if (ball) { ball.classList.remove('roll'); void ball.offsetWidth; ball.classList.add('roll'); }
  }
  const maxNow = () => (L.mode === 'solo' ? L.max : L.room.state.max);
  const calledList = () => (L.mode === 'solo' ? L.order.slice(0, L.idx) : L.room.calls());
  const currentNumber = () => { const c = calledList(); return c[c.length - 1]; };

  function myTickets() { return L.mode === 'solo' ? L.tickets : (L.room.ticket() ? [L.room.ticket()] : []); }
  function canKinh() {
    const called = new Set(calledList());
    return myTickets().some((tk) => tk.some((row) => row.filter(Boolean).every((n) => L.marks.has(n) && called.has(n))));
  }

  function drawGame() {
    if (!L) return;
    const called = calledList();
    const set = new Set(called);
    const cur = called[called.length - 1];
    const status = L.mode === 'solo' ? L.status : L.room.state.status;
    const isCaller = L.mode === 'solo' || L.room.isHost;
    const tickets = myTickets();
    const line = cur ? (L.line && L.lineFor === cur ? L.line : (L.line = callLine(cur, Math.random, maxNow()), L.lineFor = cur, L.line)) : null;
    const ticketHtml = tickets.map((tk, k) => {
      const miss = missing(tk, [...L.marks].filter((n) => set.has(n)));
      return `<div class="ticket tk${k}">${tk.map((row, r) => `<div class="tk-row${miss[r] === 0 ? ' full' : miss[r] === 1 ? ' wait' : ''}">
        ${row.map((n) => (n ? `<button class="tk-cell${L.marks.has(n) ? ' on' : ''}${set.has(n) && !L.marks.has(n) ? ' ready' : ''}" data-act="loto-mark" data-n="${n}" aria-pressed="${L.marks.has(n)}">${n}</button>` : '<span class="tk-cell blank"></span>')).join('')}
        ${miss[r] === 1 ? `<span class="tk-flag">${t('Chờ!', 'Waiting!')}</span>` : ''}</div>`).join('')}</div>`;
    }).join('');
    const players = L.mode === 'solo'
      ? [{ avatar: L.me.avatar, name: L.me.name, country: L.me.country, wait: Math.min(...tickets.map((tk) => Math.min(...missing(tk, called)))), me: true },
        ...L.bots.map((b) => ({ avatar: b.avatar, name: t(b.vi, b.en), wait: Math.min(...missing(b.ticket, called)) }))]
      : L.room.members.map((m) => {
        const tk = L.room.ticketOf(m.key);
        return { avatar: m.avatar, name: nickname({ avatar: m.avatar, adj: m.adj }) + (m.me ? t(' (bạn)', ' (you)') : ''), country: m.country, host: m.host, me: m.me, wait: tk ? Math.min(...missing(tk, called)) : null, won: L.room.state.winners.includes(m.key) };
      });
    const waitText = (w) => (w === null ? '' : w === 0 ? `🎉 ${t('KINH', 'BINGO')}` : w === 1 ? `🔥 ${t('chờ 1', '1 left')}` : `${t('còn', '')} ${w}${t('', ' left')}`);
    const roomBar = L.mode === 'online' ? `<section class="loto-roombar">
        <span>🎪 ${t('Phòng', 'Room')} <b class="code">${L.room.code}</b></span>
        <button class="btn small" data-act="copy-link" data-link="${esc(`${location.origin}${location.pathname}#/loto/${L.room.code}`)}">🔗 ${t('Sao chép link', 'Copy link')}</button>
        <span class="small">👥 ${L.room.members.length} ${t('người chơi', 'players')}</span>
        ${L.room.isHost ? `<span class="host-tag">🎤 ${t('Bạn là người gọi số', 'You are the caller')}</span>` : ''}</section>` : '';
    const ctrl = isCaller ? `<div class="caller-ctrl">
        ${status === 'lobby' || status === 'over' ? `<button class="btn primary" data-act="loto-start">▶ ${status === 'over' ? t('Ván mới', 'New round') : t('Bắt đầu gọi số', 'Start calling')}</button>` : ''}
        ${status === 'playing' ? `<button class="btn" data-act="loto-pause">⏸ ${t('Tạm dừng', 'Pause')}</button>` : ''}
        ${status === 'paused' ? `<button class="btn primary" data-act="loto-resume">▶ ${t('Gọi tiếp', 'Resume')}</button>` : ''}
        <span class="pills">${SPEED_LABELS.map(([s, vi, en]) => `<button class="pill${(L.mode === 'solo' ? L.speed : L.room.state.speed) === s ? ' on' : ''}" data-act="loto-speed" data-s="${s}">${t(vi, en)}</button>`).join('')}</span>
        ${L.mode === 'online' && (status === 'lobby' || status === 'over') ? `<span class="pills">${[99, 90].map((m) => `<button class="pill${maxNow() === m ? ' on' : ''}" data-act="loto-max" data-m="${m}">1 – ${m}</button>`).join('')}</span>` : ''}
      </div>` : `<p class="small">🎤 ${t('Người gọi số điều khiển ván chơi.', 'The caller runs the game.')}</p>`;
    const boardOpen = !!app.querySelector('.board90[open]'); // keep it open: the screen is drawn again at every number
    app.innerHTML = `${header(`<button class="icon-btn" data-act="howto" data-game="loto" aria-label="${t('Cách chơi', 'How to play')}">📖</button>`)}
    <main class="loto-game">
      ${roomBar}
      <section class="caller-box">
        <div class="loto-ball${cur ? '' : ' empty'}" aria-live="polite">${cur || '?'}</div>
        <div class="caller-text">
          <p class="call-line">${line ? esc(t(line.vi, line.en)) : status === 'lobby' ? t('Chờ người gọi số bắt đầu…', 'Waiting for the caller to start…') : t('Sẵn sàng chưa nào?', 'Ready?')}</p>
          <div class="recent">${called.slice(-7, -1).reverse().map((n) => `<span class="mini-ball">${n}</span>`).join('')}</div>
          <p class="small">${called.length}/${maxNow()} ${t('số đã gọi', 'numbers called')}</p>
          ${ctrl}
        </div>
      </section>
      <section class="ticket-area">
        ${tickets.length ? ticketHtml : `<p class="center small">${t('Vé của bạn sẽ hiện khi ván bắt đầu.', 'Your ticket appears when the round starts.')}</p>`}
        <button class="kinh-btn${canKinh() ? ' ready' : ''}" data-act="loto-kinh" ${canKinh() && (status === 'playing' || status === 'over') ? '' : 'disabled'}>${t('KINH!', 'BINGO!')}</button>
        <div class="loto-opts pills"><button class="pill${opts.auto ? ' on' : ''}" data-act="loto-opt" data-key="lotoAuto" data-value="${opts.auto ? '0' : '1'}">${opts.auto ? '✅' : '⬜'} ${t('Tự đánh dấu', 'Auto-mark')}</button>
          <button class="pill${opts.voice ? ' on' : ''}" data-act="loto-opt" data-key="lotoVoice" data-value="${opts.voice ? '0' : '1'}">${opts.voice ? '🔊' : '🔈'} ${t('Đọc số', 'Voice')}</button></div>
      </section>
      <section class="loto-players">
        <h2>👥 ${t('Người chơi', 'Players')}</h2>
        <div class="lp-list">${players.slice(0, 60).map((p) => `<span class="lp${p.me ? ' me' : ''}${p.won ? ' won' : ''}${p.wait === 1 ? ' hot' : ''}">${avatarHtml(p.avatar)}${p.country && isCountry(p.country) ? flag(p.country) : ''}<b>${esc(p.name)}</b>${p.host ? ' 🎤' : ''}<small>${waitText(p.wait)}</small></span>`).join('')}
          ${players.length > 60 ? `<span class="lp">+${players.length - 60}</span>` : ''}</div>
        ${L.mode === 'online' ? `<div class="reactions">${['👍', '😮', '😂', '🎉', '🤔', '❤️', '👏', '😅'].map((e) => `<button class="react" data-act="loto-react" data-emoji="${e}">${e}</button>`).join('')}</div>` : ''}
      </section>
      <details class="board90"${boardOpen ? ' open' : ''}><summary>🔢 ${t('Bảng số đã gọi', 'Numbers called')}</summary>
        <div class="b90">${Array.from({ length: maxNow() }, (_, i) => `<span class="${set.has(i + 1) ? 'on' : ''}${cur === i + 1 ? ' cur' : ''}">${i + 1}</span>`).join('')}</div></details>
      <p class="center"><a href="#/loto">← ${t('Về trang Lô tô', 'Back to Bingo')}</a></p>
    </main>`;
  }

  ACTIONS['loto-mark'] = (el) => {
    if (!L) return;
    const n = Number(el.dataset.n);
    const called = new Set(calledList());
    if (L.marks.has(n)) { L.marks.delete(n); sound.pick(); drawGame(); return; }
    if (!called.has(n)) { sound.wrong(); el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); return; }
    L.marks.add(n); sound.pick(); drawGame();
    if (canKinh()) sound.check();
  };
  ACTIONS['loto-kinh'] = () => {
    if (!L || !canKinh()) return;
    if (L.mode === 'solo') {
      if (L.status !== 'playing' && !(L.status === 'over' && L.winners.length)) return;
      const tie = L.status === 'over';
      L.status = 'over';
      stopSolo();
      L.winners.push('me');
      drawGame();
      sound.win(); confetti(160);
      showWin(true, tie ? t('Cùng kinh với bạn máy!', 'You tied with a computer friend!') : '');
    } else {
      L.room.claim();
      L.claimed = true;
      sound.pop();
    }
  };
  ACTIONS['loto-start'] = () => {
    if (!L) return;
    if (L.mode === 'solo') { closeWin(); startSolo(); return; }
    closeWin(); L.marks = new Set(); L.room.start();
  };
  ACTIONS['loto-pause'] = () => { if (!L) return; if (L.mode === 'solo') { L.status = 'paused'; stopSolo(); drawGame(); } else L.room.pause(true); };
  ACTIONS['loto-resume'] = () => { if (!L) return; if (L.mode === 'solo') { L.status = 'playing'; drawGame(); tickSolo(); } else L.room.pause(false); };
  ACTIONS['loto-speed'] = (el) => {
    const sp = Number(el.dataset.s);
    sound.pick();
    if (!L) return;
    if (L.mode === 'solo') { L.speed = sp; store.set('gc.lotoSpeed', String(sp)); drawGame(); if (L.status === 'playing') tickSolo(); }
    else L.room.setSpeed(sp);
  };
  ACTIONS['loto-max'] = (el) => { if (L && L.mode === 'online') { sound.pick(); L.marks = new Set(); L.room.setMax(Number(el.dataset.m)); } };
  ACTIONS['loto-react'] = (el) => {
    if (!L || L.mode !== 'online') return;
    const now = Date.now();
    if (now - (L.lastReact || 0) < 1200) return;
    L.lastReact = now;
    L.room.react(el.dataset.emoji);
  };

  function showWin(won, extra) {
    closeWin();
    const el = document.createElement('div');
    el.className = 'result';
    el.innerHTML = `<div class="result-card loto-win" role="dialog" aria-modal="true"><div class="result-big">${won ? '🎊' : '🎈'}</div>
      <h2>${won ? `${t('KINH!', 'BINGO!')} 🎉` : t('Ván này có người kinh rồi!', 'Someone got BINGO!')}</h2><p>${esc(extra || (won ? t('Bạn đã dò đủ một hàng. Giỏi quá!', 'You filled a whole row. Great job!') : ''))}</p>
      <div class="result-btns">${L.mode === 'solo' || L.room.isHost ? `<button class="btn big primary" data-act="loto-start">🎱 ${t('Chơi ván mới', 'New round')}</button>` : `<p class="small">🎤 ${t('Người gọi số sẽ mở ván mới.', 'The caller starts the next round.')}</p>`}<button class="btn" data-act="close-result">👀 ${t('Xem vé', 'See my ticket')}</button></div></div>`;
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));
  }
  function closeWin() { document.querySelectorAll('.result').forEach((e) => e.remove()); }

  // ---------- Online ----------
  async function onlineScreen(codeArg) {
    const { cleanCode, validCode } = await import('./net/room.js');
    const code = cleanCode(codeArg);
    if (!validCode(code)) return go('#/loto');
    if (!account.signedIn()) {
      app.innerHTML = `${header()}<main class="room-page"><section class="card center"><div class="big-emoji">🎱</div><h1>${t('Phòng lô tô', 'Bingo room')} <span class="code">${code}</span></h1>
        <p>${t('Đăng nhập tài khoản HaiEduTech để vào phòng. Bạn nhỏ hãy nhờ bố mẹ hoặc thầy cô giúp nhé.', 'Sign in with HaiEduTech to join. Kids: ask a parent or teacher to help.')}</p>
        <button class="btn big primary" data-act="signin">🔑 ${t('Đăng nhập', 'Sign in')}</button><p><a href="#/loto/solo">${t('Hoặc chơi với máy', 'Or play the computer')}</a></p></section></main>`;
      return;
    }
    app.innerHTML = `${header()}<main class="room-page"><section class="card center"><div class="spinner" aria-hidden="true"></div><p>${t('Đang vào phòng lô tô', 'Joining the Bingo room')} <b class="code">${code}</b>…</p></section></main>`;
    const token = {};
    const me = ctx.profile();
    L = { mode: 'online', marks: new Set(), token, round: 0 };
    let room;
    try {
      const { joinLoto } = await import('./net/lotoRoom.js');
      room = await joinLoto(code, me, (kind, detail) => { if (L && L.token === token) onRoom(kind, detail); });
    } catch {
      if (!L || L.token !== token) return;
      L = null;
      app.innerHTML = `${header()}<main class="room-page"><section class="card center"><div class="big-emoji">😕</div><h1>${t('Chưa vào được phòng', 'Could not join the room')}</h1>
        <button class="btn big primary" data-act="retry-room">🔁 ${t('Thử lại', 'Try again')}</button></section></main>`;
      return;
    }
    if (!L || L.token !== token) { room.leave(); return; }
    L.room = room;
    setLeave(() => { try { speechSynthesis.cancel(); } catch { /* ignore */ } room.leave(); L = null; closeWin(); });
    drawGame();
  }
  function onRoom(kind, detail) {
    if (!L || !L.room) return;
    if (kind === 'react') return ctx.showFloat(detail.emoji);
    if (kind === 'kind') return go(`#/room/${L.room.code}`); // this code belongs to a board game room
    const st = L.room.state;
    if (st.round !== L.round) { L.round = st.round; L.marks = new Set(); L.lastIdx = 0; L.shownOver = false; closeWin(); }
    if (kind === 'state' && st.idx !== L.lastIdx && st.status !== 'lobby') {
      L.lastIdx = st.idx;
      onCall();
    } else drawGame();
    if (st.status === 'over' && !L.shownOver && st.round > 0) {
      L.shownOver = true;
      const winners = L.room.members.filter((m) => st.winners.includes(m.key));
      const meWon = st.winners.includes(L.room.key);
      setTimeout(() => {
        if (meWon) { sound.win(); confetti(160); } else sound.pop();
        showWin(meWon, winners.length ? winners.map((m) => `${m.avatar} ${nickname({ avatar: m.avatar, adj: m.adj })}`).join(', ') + ` ${t('KINH!', 'BINGO!')}` : t('Đã gọi hết các số.', 'All the numbers were called.'));
      }, 300);
    }
  }

  return {
    redraw() { if (L && (L.mode === 'solo' || L.room)) drawGame(); else if (!L) setupScreen(); },
    route(arg) {
      if (arg === 'solo') return startSolo();
      if (arg) return onlineScreen(arg);
      L = null;
      return setupScreen();
    },
  };
}
