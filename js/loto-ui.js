// Lô tô screens: setup (#/loto), a game against three computer friends (#/loto/solo) and online rooms
// (#/loto/<CODE>) where one caller and any number of players play together.
//
// Every player holds a paper sheet like the ones sold in Vietnam for Tết: three tickets one above the other,
// nine columns, five numbers in a row, the empty squares in the colour of the paper.
// In a room the caller alone sees the numbers and reads them aloud (the caller can let everyone see them instead).
import { sheetFor, drawOrder, fullRows, missing, callLine, rng } from './games/loto.js';
import { music } from './ui/music.js';

const BOT_NAMES = [
  { avatar: '🐣', vi: 'Gà Con', en: 'Little Chick' },
  { avatar: '🐶', vi: 'Cún Vui', en: 'Happy Puppy' },
  { avatar: '🤖', vi: 'Rô-bốt Bi', en: 'Robo Bee' },
];
// Seconds between two numbers. 0 (rooms only): the caller draws each number by hand.
const SPEED_LABELS = [[7, 'Chậm', 'Slow'], [5, 'Vừa', 'Normal'], [3.5, 'Nhanh', 'Fast']];
// The colours of the paper, and the New Year wishes printed between the tickets.
const PAPERS = ['yellow', 'red', 'green', 'blue', 'pink', 'orange', 'purple'];
const WISHES = ['Mã đáo thành công', 'Phúc lộc đầy nhà', 'An khang thịnh vượng', 'Vạn sự như ý', 'Tấn tài tấn lộc', 'Năm mới bình an', 'Cả nhà sum vầy', 'Học hành tấn tới'];
const DENY_WAIT_MS = 15000; // the same wait as in js/net/lotoRoom.js

export function createLoto(ctx) {
  const { app, header, footer, t, esc, sound, confetti, avatarHtml, nickname, account, flag, isCountry, go, ACTIONS, setLeave, store } = ctx;
  const opts = {
    get speed() { return Number(store.get('gc.lotoSpeed', '5')); },
    get auto() { return store.get('gc.lotoAuto', '0') === '1'; },
    get voice() { return store.get('gc.lotoVoice', '1') === '1'; },
    // In a room the caller reads the numbers aloud, so the device stays quiet unless the caller asks for it.
    get callerVoice() { return store.get('gc.lotoCallerVoice', '0') === '1'; },
    get max() { return Number(store.get('gc.lotoMax', '99')) === 90 ? 90 : 99; },
    get tickets() { return Number(store.get('gc.lotoTickets', '1')); },
    get music() { return store.get('gc.lotoMusic', '1') === '1'; },
    // A player in a room: off at first, or thirty phones would play thirty tunes in one classroom.
    get musicGuest() { return store.get('gc.lotoMusicGuest', '0') === '1'; },
  };

  // ---------- The caller's voice ----------
  let enVoice;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    if (enVoice === undefined || enVoice === null) {
      const vs = speechSynthesis.getVoices();
      enVoice = vs.find((v) => /^en/i.test(v.lang)) || null;
    }
    return enVoice;
  }
  if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { enVoice = undefined; pickVoice(); };
  function say(n, line) {
    if (!('speechSynthesis' in window) || sound.muted) return;
    try {
      speechSynthesis.cancel();
      const v = pickVoice();
      const u = new SpeechSynthesisUtterance(line.speakEn || `Number ${n}`);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
      u.rate = 0.95; u.pitch = 1.1;
      u.onstart = () => music.duck(true);
      u.onend = u.onerror = () => music.duck(false);
      speechSynthesis.speak(u);
    } catch { /* no voice */ }
  }

  // ---------- Setup ----------
  function setupScreen() {
    music.stop();
    const signed = account.signedIn();
    const pill = (key, value, label, on) => `<button class="pill${on ? ' on' : ''}" data-act="loto-opt" data-key="${key}" data-value="${value}">${label}</button>`;
    app.innerHTML = `${header()}
    <main class="loto-setup">
      <section class="loto-hero">
        <div class="lanterns" aria-hidden="true"><span>🏮</span><span>🏮</span></div>
        <h1>🎱 ${t('Lô tô', 'Bingo')}</h1>
        <p>${t('Trò chơi hội chợ Tết của Việt Nam: nghe gọi số, dò trên tờ lô tô, đủ 5 số một hàng là hô "KINH!" nhé!', 'Lô tô, the New Year fair game from Vietnam: listen to the caller, mark your paper sheet, and shout "BINGO!" when a row of 5 is full!')}</p>
        <button class="btn small ghost" data-act="howto" data-game="loto">📖 ${t('Cách chơi', 'How to play')}</button>
      </section>
      <section class="loto-modes">
        <div class="cmp-card">
          <h3>🤖 ${t('Chơi với máy', 'Play the computer')}</h3>
          <p>${t('Thi với Gà Con, Cún Vui và Rô-bốt Bi. Ai kinh trước?', 'Race Little Chick, Happy Puppy and Robo Bee. Who wins first?')}</p>
          <h4>${t('Số tờ', 'Sheets')}</h4><div class="pills">${pill('lotoTickets', '1', t('1 tờ', '1 sheet'), opts.tickets === 1)}${pill('lotoTickets', '2', t('2 tờ', '2 sheets'), opts.tickets === 2)}</div>
          <h4>${t('Bộ số', 'Numbers')}</h4><div class="pills">${pill('lotoMax', '99', '1 – 99', opts.max === 99)}${pill('lotoMax', '90', t('1 – 90 (bộ giấy cổ điển)', '1 – 90 (classic paper set)'), opts.max === 90)}</div>
          <h4>${t('Tốc độ gọi số', 'Calling speed')}</h4><div class="pills">${SPEED_LABELS.map(([s, vi, en]) => pill('lotoSpeed', s, t(vi, en), opts.speed === s)).join('')}</div>
          <h4>${t('Trợ giúp', 'Help')}</h4><div class="pills">${pill('lotoAuto', opts.auto ? '0' : '1', `${opts.auto ? '✅' : '⬜'} ${t('Tự đánh dấu số', 'Auto-mark numbers')}`, opts.auto)}${pill('lotoVoice', opts.voice ? '0' : '1', `${opts.voice ? '✅' : '⬜'} ${t('Đọc số thành tiếng', 'Read numbers aloud')}`, opts.voice)}${pill('lotoMusic', opts.music ? '0' : '1', `${opts.music ? '✅' : '⬜'} ${t('Nhạc hội chợ', 'Fair music')}`, opts.music)}</div>
          <button class="btn big primary" data-act="loto-solo">▶ ${t('Bắt đầu!', 'Start!')}</button>
        </div>
        <div class="cmp-card">
          <h3>🎉 ${t('Phòng lô tô với bạn bè', 'Bingo room with friends')}</h3>
          <p>${t('Bạn là nhà cái: chỉ màn hình của bạn hiện số, bạn đọc to cho cả lớp, cả nhà dò. Bao nhiêu người chơi cũng được!', 'You are the caller: only your screen shows each number, and you read it aloud while the class or the family mark their sheets. Any number of players!')}</p>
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
  // L = { mode: 'solo'|'online', seed, order, idx, status, tickets: [sheet], marks: Set, players, winners, room? }
  let L = null;

  function startSolo() {
    const seed = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
    const me = ctx.profile();
    L = {
      mode: 'solo', seed, max: opts.max, order: drawOrder(seed, opts.max), idx: 0, status: 'playing', marks: new Set(), winners: [], speed: opts.speed,
      tickets: Array.from({ length: opts.tickets }, (_, k) => sheetFor(`${seed}|me${k}`, opts.max)),
      bots: BOT_NAMES.map((b, k) => ({ ...b, ticket: sheetFor(`${seed}|bot${k}`, opts.max), claimAt: -1 })),
      me: { avatar: me.avatar, name: nickname(me), country: me.country },
    };
    drawGame();
    tickSolo(true);
    setLeave(() => { stopSolo(); music.stop(); L = null; });
  }
  let soloTimer = null;
  function stopSolo() { clearTimeout(soloTimer); soloTimer = null; try { speechSynthesis.cancel(); } catch { /* ignore */ } }
  function tickSolo(first) {
    stopSolo();
    if (!L || L.mode !== 'solo' || L.status !== 'playing') return;
    const round = L;
    soloTimer = setTimeout(() => {
      if (L !== round || L.status !== 'playing') return;
      if (L.idx >= L.max) { L.status = 'over'; drawGame(); return; }
      L.idx++;
      onCall();
      // Computer friends notice a full row and shout a moment later.
      const called = new Set(L.order.slice(0, L.idx));
      for (const b of L.bots) if (b.claimAt < 0 && fullRows(b.ticket, called).length) b.claimAt = L.idx;
      const ready = L.bots.filter((b) => b.claimAt >= 0);
      if (ready.length) {
        const game = L; // a new round may have started by the time the computer friend shouts
        setTimeout(() => {
          if (L !== game || L.status !== 'playing') return;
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

  /** True on the screen of a player who must listen: a room where only the caller sees the numbers. */
  const listening = () => !!L && L.mode === 'online' && L.room.state.secret && !L.room.isHost;

  function onCall() {
    const n = currentNumber();
    if (!n) return;
    if (listening()) { sound.pick(); drawGame(); return; } // a soft tick: a number was drawn, now listen to the caller
    const line = callLine(n, Math.random, maxNow());
    sound.pop();
    const speak = L.mode === 'solo' ? opts.voice : L.room.state.secret ? (L.room.isHost && opts.callerVoice) : opts.voice;
    if (speak) say(n, line);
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
  /** The marks that count on this screen: a listener's own marks, otherwise only marks on numbers really called. */
  function goodMarks() {
    if (listening()) return L.marks;
    const called = new Set(calledList());
    return new Set([...L.marks].filter((n) => called.has(n)));
  }
  function canKinh() {
    const good = goodMarks();
    return myTickets().some((tk) => tk.some((row) => row.filter(Boolean).every((n) => good.has(n))));
  }
  /** Seconds a player still waits after a wrong "Kinh!". */
  const denyLeft = () => Math.max(0, Math.ceil((((L && L.denyUntil) || 0) - Date.now()) / 1000));

  // ---------- The paper sheet ----------
  function paperOf(key, k) {
    if (L.mode === 'solo') return PAPERS[k % PAPERS.length];
    return PAPERS[Math.floor(rng(`paper|${key}`)() * PAPERS.length)];
  }
  function sheetHtml(sheet, k, paper, seedText) {
    const good = goodMarks();
    const hints = !listening();
    const set = new Set(calledList());
    const miss = missing(sheet, good);
    const r = rng(`wish|${seedText}`);
    const first = Math.floor(r() * WISHES.length);
    const wishes = [WISHES[first], WISHES[(first + 1 + Math.floor(r() * (WISHES.length - 1))) % WISHES.length]];
    const no = 1 + Math.floor(r() * 97);
    const rowHtml = (row, i) => `<div class="ls-row${miss[i] === 0 ? ' full' : miss[i] === 1 ? ' wait' : ''}">
        ${row.map((n) => (n ? `<button class="ls-cell${L.marks.has(n) ? ' on' : ''}${hints && set.has(n) && !L.marks.has(n) ? ' ready' : ''}" data-act="loto-mark" data-n="${n}" aria-pressed="${L.marks.has(n)}">${n}</button>` : '<span class="ls-cell blank"></span>')).join('')}
        ${miss[i] === 1 ? `<span class="ls-flag">${t('Chờ!', 'Waiting!')}</span>` : miss[i] === 0 ? `<span class="ls-flag full">${t('Kinh!', 'Bingo!')}</span>` : ''}</div>`;
    const block = (b) => `<div class="ls-block">${sheet.slice(b * 3, b * 3 + 3).map((row, i) => rowHtml(row, b * 3 + i)).join('')}</div>`;
    const band = (i) => `<div class="ls-band"><span class="ls-no">${String(no + i).padStart(2, '0')}</span><i lang="vi">${wishes[i % wishes.length]}</i><span class="ls-dots" aria-hidden="true">◆ ◆ ◆</span></div>`;
    // Three tickets with a wish between them; a room run by a caller on the older version has one ticket.
    const blocks = Array.from({ length: Math.ceil(sheet.length / 3) }, (_, b) => (b ? band(b - 1) : '') + block(b)).join('');
    return `<div class="loto-sheet paper-${paper} sheet${k}" role="group" aria-label="${t('Tờ lô tô của bạn', 'Your Bingo sheet')}">
      <div class="ls-head"><span aria-hidden="true">◆</span> GAME CLUB <span aria-hidden="true">◆</span></div>
      ${blocks}
      <div class="ls-foot"><span lang="vi">LÔ TÔ</span> · HAIEDUTECH GAME CLUB</div>
    </div>`;
  }

  function drawGame() {
    if (!L) return;
    const called = calledList();
    const set = new Set(called);
    const cur = called[called.length - 1];
    const online = L.mode === 'online';
    const st = online ? L.room.state : null;
    const status = online ? st.status : L.status;
    const isCaller = !online || L.room.isHost;
    const listen = listening();
    const tickets = myTickets();
    const line = cur && !listen ? (L.line && L.lineFor === cur ? L.line : (L.line = callLine(cur, Math.random, maxNow()), L.lineFor = cur, L.line)) : null;
    const ticketHtml = tickets.map((tk, k) => sheetHtml(tk, k, paperOf(online ? L.room.key : `me${k}`, k), online ? `${st.seed}|${L.room.key}` : `${L.seed}|me${k}`)).join('');
    const players = !online
      ? [{ avatar: L.me.avatar, name: L.me.name, country: L.me.country, wait: Math.min(...tickets.map((tk) => Math.min(...missing(tk, called)))), me: true },
        ...L.bots.map((b) => ({ avatar: b.avatar, name: t(b.vi, b.en), wait: Math.min(...missing(b.ticket, called)) }))]
      : L.room.members.map((m) => {
        const tk = L.room.ticketOf(m.key);
        // A listener is not told how close anyone is: that would give the numbers away.
        return { avatar: m.avatar, name: nickname({ avatar: m.avatar, adj: m.adj }) + (m.me ? t(' (bạn)', ' (you)') : ''), country: m.country, host: m.host, me: m.me, wait: tk && !listen ? Math.min(...missing(tk, called)) : null, won: st.winners.includes(m.key) };
      });
    const waitText = (w) => (w === null ? '' : w === 0 ? `🎉 ${t('KINH', 'BINGO')}` : w === 1 ? `🔥 ${t('chờ 1', '1 left')}` : `${t('còn', '')} ${w}${t('', ' left')}`);
    const roomBar = online ? `<section class="loto-roombar">
        <span>🎪 ${t('Phòng', 'Room')} <b class="code">${L.room.code}</b></span>
        <button class="btn small" data-act="copy-link" data-link="${esc(`${location.origin}${location.pathname}#/loto/${L.room.code}`)}">🔗 ${t('Sao chép link', 'Copy link')}</button>
        <span class="small">👥 ${L.room.members.length} ${t('người chơi', L.room.members.length === 1 ? 'player' : 'players')}</span>
        ${L.room.isHost ? `<span class="host-tag">🎤 ${t('Bạn là nhà cái', 'You are the caller')}</span>` : ''}</section>` : '';
    const speedNow = online ? st.speed : L.speed;
    const between = status === 'lobby' || status === 'over';
    const byHand = online && !(speedNow > 0);
    const ctrl = isCaller ? `<div class="caller-ctrl">
        ${between ? `<button class="btn primary" data-act="loto-start">▶ ${status === 'over' ? t('Ván mới', 'New round') : t('Bắt đầu gọi số', 'Start calling')}</button>` : ''}
        ${status === 'playing' && byHand ? `<button class="btn primary next-btn" data-act="loto-next" ${called.length >= maxNow() ? 'disabled' : ''}>🎱 ${cur ? t('Bốc số tiếp', 'Next number') : t('Bốc số đầu tiên', 'Draw the first number')}</button>` : ''}
        ${status === 'playing' && !byHand ? `<button class="btn" data-act="loto-pause">⏸ ${t('Tạm dừng', 'Pause')}</button>` : ''}
        ${status === 'paused' ? `<button class="btn primary" data-act="loto-resume">▶ ${t('Gọi tiếp', 'Resume')}</button>` : ''}
        <span class="pills" role="group" aria-label="${t('Tốc độ gọi số', 'Calling speed')}">${online ? `<button class="pill${byHand ? ' on' : ''}" data-act="loto-speed" data-s="0">${t('Tự bốc', 'By hand')}</button>` : ''}${SPEED_LABELS.map(([s, vi, en]) => `<button class="pill${speedNow === s ? ' on' : ''}" data-act="loto-speed" data-s="${s}">${t(vi, en)}</button>`).join('')}</span>
        ${online && between ? `<span class="pills">${[99, 90].map((m) => `<button class="pill${maxNow() === m ? ' on' : ''}" data-act="loto-max" data-m="${m}">1 – ${m}</button>`).join('')}</span>
        <span class="pills" role="group" aria-label="${t('Ai thấy số', 'Who sees the numbers')}"><button class="pill${st.secret ? ' on' : ''}" data-act="loto-secret" data-on="1">🙈 ${t('Chỉ nhà cái thấy số', 'Only I see the numbers')}</button><button class="pill${st.secret ? '' : ' on'}" data-act="loto-secret" data-on="0">👀 ${t('Mọi người cùng thấy', 'Everyone sees them')}</button></span>` : ''}
      </div>${online && st.secret ? `<p class="small caller-note">🙈 ${t('Chỉ màn hình của bạn hiện số. Đọc to từng số cho mọi người dò nhé!', 'Only your screen shows the numbers. Read each one aloud for everyone!')}</p>` : ''}` : `<p class="small">🎤 ${t('Nhà cái điều khiển ván chơi.', 'The caller runs the game.')}</p>`;
    const boardOpen = !!app.querySelector('.board90[open]'); // keep it open: the screen is drawn again at every number
    const callerBox = listen
      ? `<section class="caller-box listen">
        <div class="loto-ball ear" aria-hidden="true">👂</div>
        <div class="caller-text">
          <p class="call-line">${status === 'lobby' ? t('Chờ nhà cái bắt đầu…', 'Waiting for the caller to start…') : status === 'over' ? t('Ván đã xong.', 'This round is over.') : t('Nghe nhà cái đọc số rồi chạm vào số đó trên tờ của bạn.', 'Listen to the caller, then tap that number on your sheet.')}</p>
          <p class="small" aria-live="polite">${called.length} ${t('số đã được gọi', called.length === 1 ? 'number called so far' : 'numbers called so far')}</p>
          <p class="small">🎤 ${t('Nhà cái điều khiển ván chơi.', 'The caller runs the game.')}</p>
        </div>
      </section>`
      : `<section class="caller-box">
        <div class="loto-ball${cur ? '' : ' empty'}" aria-live="polite">${cur || '?'}</div>
        <div class="caller-text">
          <p class="call-line">${line ? esc(t(line.vi, line.en)) : status === 'lobby' ? (isCaller ? t('Mời mọi người vào phòng rồi bấm bắt đầu.', 'Invite everyone, then press start.') : t('Chờ nhà cái bắt đầu…', 'Waiting for the caller to start…')) : t('Sẵn sàng chưa nào?', 'Ready?')}</p>
          <div class="recent">${called.slice(-7, -1).reverse().map((n) => `<span class="mini-ball">${n}</span>`).join('')}</div>
          <p class="small">${called.length}/${maxNow()} ${t('số đã gọi', 'numbers called')}</p>
          ${ctrl}
        </div>
      </section>`;
    const left = denyLeft();
    const iWon = online ? st.winners.includes(L.room.key) : L.winners.includes('me');
    const kinhOk = canKinh() && (status === 'playing' || status === 'paused' || status === 'over') && !left && !iWon;
    const musicOn = online && !isCaller ? opts.musicGuest : opts.music;
    const musicKey = online && !isCaller ? 'lotoMusicGuest' : 'lotoMusic';
    app.innerHTML = `${header(`<button class="icon-btn" data-act="howto" data-game="loto" aria-label="${t('Cách chơi', 'How to play')}">📖</button>`)}
    <main class="loto-game">
      ${roomBar}
      ${callerBox}
      <section class="ticket-area${tickets.length > 1 ? ' two' : ''}">
        ${tickets.length ? `<div class="sheets">${ticketHtml}</div>` : `<p class="center small">${t('Tờ lô tô của bạn sẽ hiện khi ván bắt đầu.', 'Your sheet appears when the round starts.')}</p>`}
        <button class="kinh-btn${kinhOk ? ' ready' : ''}" data-act="loto-kinh" ${kinhOk ? '' : 'disabled'}>${left ? `${t('Chờ', 'Wait')} ${left}s` : t('KINH!', 'BINGO!')}</button>
        ${L.note ? `<p class="loto-note" role="status">${esc(L.note)}</p>` : ''}
        <div class="loto-opts pills">${listen ? '' : `<button class="pill${opts.auto ? ' on' : ''}" data-act="loto-opt" data-key="lotoAuto" data-value="${opts.auto ? '0' : '1'}">${opts.auto ? '✅' : '⬜'} ${t('Tự đánh dấu', 'Auto-mark')}</button>`}
          ${listen ? '' : online && st.secret ? `<button class="pill${opts.callerVoice ? ' on' : ''}" data-act="loto-opt" data-key="lotoCallerVoice" data-value="${opts.callerVoice ? '0' : '1'}">${opts.callerVoice ? '🔊' : '🔈'} ${t('Máy đọc giúp', 'Device reads too')}</button>` : `<button class="pill${opts.voice ? ' on' : ''}" data-act="loto-opt" data-key="lotoVoice" data-value="${opts.voice ? '0' : '1'}">${opts.voice ? '🔊' : '🔈'} ${t('Đọc số', 'Voice')}</button>`}
          <button class="pill${musicOn ? ' on' : ''}" data-act="loto-opt" data-key="${musicKey}" data-value="${musicOn ? '0' : '1'}">🎵 ${t('Nhạc', 'Music')}</button></div>
      </section>
      <section class="loto-players">
        <h2>👥 ${t('Người chơi', 'Players')}</h2>
        <div class="lp-list">${players.slice(0, 60).map((p) => `<span class="lp${p.me ? ' me' : ''}${p.won ? ' won' : ''}${p.wait === 1 ? ' hot' : ''}">${avatarHtml(p.avatar)}${p.country && isCountry(p.country) ? flag(p.country) : ''}<b>${esc(p.name)}</b>${p.host ? ' 🎤' : ''}<small>${waitText(p.wait)}</small></span>`).join('')}
          ${players.length > 60 ? `<span class="lp">+${players.length - 60}</span>` : ''}</div>
        ${online ? `<div class="reactions">${['👍', '😮', '😂', '🎉', '🤔', '❤️', '👏', '😅'].map((e) => `<button class="react" data-act="loto-react" data-emoji="${e}">${e}</button>`).join('')}</div>` : ''}
      </section>
      ${listen ? '' : `<details class="board90"${boardOpen ? ' open' : ''}><summary>🔢 ${t('Bảng số đã gọi', 'Numbers called')}</summary>
        <div class="b90">${Array.from({ length: maxNow() }, (_, i) => `<span class="${set.has(i + 1) ? 'on' : ''}${cur === i + 1 ? ' cur' : ''}">${i + 1}</span>`).join('')}</div></details>`}
      <p class="center"><a href="#/loto">← ${t('Về trang Lô tô', 'Back to Bingo')}</a></p>
    </main>`;
    music.set(musicOn);
  }

  ACTIONS['loto-mark'] = (el) => {
    if (!L) return;
    const n = Number(el.dataset.n);
    if (L.marks.has(n)) { L.marks.delete(n); sound.pick(); drawGame(); return; }
    // A listener marks what was heard; the caller checks the sheet when someone shouts.
    if (!listening() && !new Set(calledList()).has(n)) { sound.wrong(); el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); return; }
    L.marks.add(n); sound.pick(); L.note = ''; drawGame();
    if (canKinh()) sound.check();
  };
  ACTIONS['loto-kinh'] = () => {
    if (!L || !canKinh() || denyLeft()) return;
    if (L.mode === 'solo') {
      if (L.winners.includes('me')) return; // already the winner of this round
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
    closeWin(); L.marks = new Set(); L.note = ''; L.denyUntil = 0; L.room.start();
  };
  ACTIONS['loto-next'] = () => { if (L && L.mode === 'online') L.room.next(); };
  ACTIONS['loto-secret'] = (el) => { if (L && L.mode === 'online') { sound.pick(); L.room.setSecret(el.dataset.on === '1'); } };
  ACTIONS['loto-pause'] = () => { if (!L) return; if (L.mode === 'solo') { L.status = 'paused'; stopSolo(); drawGame(); } else L.room.pause(true); };
  ACTIONS['loto-resume'] = () => { if (!L) return; if (L.mode === 'solo') { L.status = 'playing'; drawGame(); tickSolo(); } else L.room.pause(false); };
  ACTIONS['loto-speed'] = (el) => {
    const sp = Number(el.dataset.s);
    sound.pick();
    if (!L) return;
    if (L.mode === 'solo') { if (!(sp > 0)) return; L.speed = sp; store.set('gc.lotoSpeed', String(sp)); drawGame(); if (L.status === 'playing') tickSolo(); }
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
    const title = won ? t('KINH!', 'BINGO!') : t('Có người kinh rồi!', 'Someone got Bingo!');
    el.innerHTML = `<div class="result-card loto-win${won ? ' won' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="result-pic"><img src="art/loto.webp" width="880" height="485" alt=""></div>
      <h2>${title}</h2><p>${esc(extra || (won ? t('Bạn đã dò đủ một hàng. Giỏi quá!', 'You filled a whole row. Great job!') : ''))}</p>
      <div class="result-btns">${L.mode === 'solo' || L.room.isHost ? `<button class="btn big primary" data-act="loto-start">🎱 ${t('Chơi ván mới', 'New round')}</button>` : `<p class="small">🎤 ${t('Nhà cái sẽ mở ván mới.', 'The caller starts the next round.')}</p>`}<button class="btn" data-act="close-result">👀 ${t('Xem tờ lô tô', 'See my sheet')}</button></div></div>`;
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const first = el.querySelector('button');
    if (first) first.focus();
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
      room = await joinLoto(code, me, (kind, detail) => { if (L && L.token === token) onRoom(kind, detail); }, { paper: true });
    } catch {
      if (!L || L.token !== token) return;
      L = null;
      app.innerHTML = `${header()}<main class="room-page"><section class="card center"><div class="big-emoji">😕</div><h1>${t('Chưa vào được phòng', 'Could not join the room')}</h1>
        <button class="btn big primary" data-act="retry-room">🔁 ${t('Thử lại', 'Try again')}</button></section></main>`;
      return;
    }
    if (!L || L.token !== token) { room.leave(); return; }
    L.room = room;
    setLeave(() => { try { speechSynthesis.cancel(); } catch { /* ignore */ } clearTimeout(L && L.denyTimer); music.stop(); room.leave(); L = null; closeWin(); });
    drawGame();
  }
  function onRoom(kind, detail) {
    if (!L || !L.room) return;
    if (kind === 'react') return ctx.showFloat(detail.emoji);
    if (kind === 'kind') return go(`#/room/${L.room.code}`); // this code belongs to a board game room
    if (kind === 'deny') {
      // A "Kinh!" that the caller could not confirm.
      if (detail.by === L.room.key) {
        L.denyUntil = Date.now() + DENY_WAIT_MS;
        L.note = t('Kinh hụt rồi! Có số bạn đánh dấu chưa được gọi. Dò lại tờ của bạn nhé.', 'Not yet! One of your marked numbers has not been called. Check your sheet again.');
        sound.wrong();
        clearTimeout(L.denyTimer);
        const tick = () => { if (!L || !L.room) return; drawGame(); if (denyLeft()) L.denyTimer = setTimeout(tick, 1000); };
        tick();
      } else {
        const m = L.room.members.find((x) => x.key === detail.by);
        ctx.showFloat('🙈');
        if (L.room.isHost && m) { L.note = `${nickname({ avatar: m.avatar, adj: m.adj })}: ${t('kinh hụt!', 'that was not a Bingo yet!')}`; drawGame(); }
      }
      return;
    }
    const st = L.room.state;
    if (st.round !== L.round) { L.round = st.round; L.marks = new Set(); L.lastIdx = 0; L.shownOver = false; L.note = ''; L.denyUntil = 0; closeWin(); }
    if (kind === 'state' && st.idx !== L.lastIdx && st.status !== 'lobby') {
      L.lastIdx = st.idx;
      if (L.room.isHost) L.note = '';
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
  // The speaker button of the header turns the music off and on with the other sounds.
  document.addEventListener('gc:sound', () => { if (L && (L.mode === 'solo' || L.room)) drawGame(); else music.stop(); });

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
