# HaiEduTech Game Club (chess.haiedutech.com): design and plan

A free, colourful board-game club for children and families, in Vietnamese and English.
Play classic board games against a friendly computer, with someone on the same device, or **live online** with
family and friends anywhere, using one HaiEduTech account (the same as haiedutech.com, coding. and space.).

## Who it is for
- Children from about 6 years old, with their parents, grandparents, teachers and classmates.
- Everyone can play together: the same room works on a phone, a tablet and a computer, and spectators can watch.
- Vietnamese families at home and abroad: Cờ tướng and Cờ caro are part of daily life; Cờ vua is taught in schools.

## Games
| Game | Vietnamese | Status | Notes |
|---|---|---|---|
| Chess | Cờ vua | v1 | Full rules: castling, en passant, promotion (choose piece), check, checkmate, stalemate, 50-move rule, threefold repetition, insufficient material. Verified with perft. |
| Xiangqi | Cờ tướng | v1 | Full rules: palace, river, horse leg, elephant eye, cannon screen, flying general. No legal move = loss. Perpetual check is not judged yet (draw by 3-fold repetition). Verified with perft. |
| Gomoku | Cờ caro | v1 | 15 x 15. Two rule sets: "Free" (5 or more in a row wins) and "Caro Việt Nam" (exactly 5, not blocked at both ends). |
| Connect Four | Bốn liên tiếp | v1 | 7 x 6, discs fall. The easiest game for young children. |
| Ô ăn quan | Ô ăn quan | v2 | Vietnamese folk game: 10 squares + 2 mandarin squares. |
| Ludo | Cờ cá ngựa | v2 | 2-4 players, dice. Great for families. |
| Checkers | Cờ đam | v2 | |

## Ways to play
1. **With the computer**: 4 levels (Beginner, Easy, Medium, Hard). Beginner plays almost randomly but never ignores a free win, so
   small children can win. Undo and hints are allowed against the computer.
2. **Two players, one device**: take turns on the same screen (the board can turn for the second player in Chess and Xiangqi).
3. **Live online room**: a grown-up signs in with a HaiEduTech account, creates a room and shares a 5-letter code or link.
   The second player takes the other seat; everyone else who joins watches (spectators). Rematch swaps colours.

## Safety for children
- No free text between players: no chat, no free nicknames. Players appear with a fun animal avatar and a generated
  nickname ("Brave Panda"). Reactions are a fixed set of friendly emojis.
- Online rooms need a signed-in HaiEduTech account (a grown-up signs in) and are private: only people with the code can join.
- Nothing about a game is stored on a server. Rooms exist only while people are in them (Supabase Realtime channels).
- No ads, no in-game purchases, no timers by default (an optional relaxed clock may come in v2).

## Look and feel
- Vivid but calm: deep night-sky background with soft colour clouds; each game has its own colour (Chess violet, Xiangqi red,
  Caro teal, Connect Four sunny yellow).
- All pieces are original SVG art made for this site, with soft gradients and gentle shadows. Chess pieces can show
  friendly faces ("Cute pieces", on by default; off for a classic look). Xiangqi pieces are round discs with the
  traditional characters (red and black), readable at phone size.
- Board themes: Wood, Candy, Ocean, Space.
- Motion: pieces slide, captured pieces pop into sparkles, a win sets off confetti. "Calm effects" follows the device's
  Reduce Motion setting.
- Sounds made in the browser (no files): soft click, capture pop, check alert, fanfare. One mute button.
- Big touch targets (at least 44 px), works from a 360 px phone to a large screen; landscape and portrait.

## Learning features (for children)
- Show the legal moves of the picked piece (on by default, can be turned off).
- "Hint" against the computer shows a good move.
- Short "How to play" cards for every game, with pictures, in Vietnamese and English.

## Technology
- Static site on GitHub Pages (like coding.haiedutech.com): HTML, CSS and JavaScript modules, no build step.
- Game rules in `js/games/` (pure, tested with `node --test`), the computer player in a Web Worker (`js/ai/worker.js`).
- Live rooms: Supabase Realtime private channels `game-room:<CODE>` on the HaiEduTech database (broadcast + presence).
  The policy (migration in the HaiEduTech repo) lets only signed-in accounts join these channels.
- Sign-in: the HaiEduTech hub (haiedutech.com/sso), the same flow as Adaptive Programming Lab and Space Trip.
- Offline: a service worker keeps the site; the computer and same-device modes work without the internet.

## Live room protocol (v1)
- Channel `game-room:<CODE>`, private, presence key = a random id per browser tab.
- Presence payload: `{ name, avatar, seat }` (seat 0, 1 or null for spectators).
- Broadcast events:
  - `state` (host -> all): `{ game, options, moves, seats, result, round }`, sent when someone joins or asks.
  - `hello` (joiner -> all): asks for `state`.
  - `sit` (player -> host): asks for a free seat. The host answers with a new `state`.
  - `move` (player -> all): `{ round, ply, move }`. Every client checks the move with the same rules engine, so a wrong move is ignored.
  - `react` (anyone): one emoji from the fixed list.
  - `resign`, `rematch` (players).
- If the host leaves, the player with the oldest presence becomes the host.

## Phases
1. **v1 (this build)**: lobby, 4 games, computer and same-device play, live rooms, themes, sounds, VI/EN, PWA.
2. **v2**: Ô ăn quan, Cờ cá ngựa, Cờ đam; puzzles ("mate in 1", "Cờ thế"); a relaxed clock; class tournaments for teachers.
3. **v3**: play data in Admin → Game Club (games played per game and level, anonymous counts like Space Trip); ratings for
   signed-in players; lessons linked from haiedutech.com.

## v1.1: competition (Dec 7, 2026)

- **Quick match** (`#/quick/<game>`): signed-in players wait in a presence queue `game-lobby:<game>`. Everyone sees the
  same list (oldest first) and pairs 1st+2nd, 3rd+4th…, so both players of a pair derive the same room code without a
  server. The room starts by itself; if the opponent does not arrive in 25 s the player goes back to the queue.
- **Rated games**: every online game between two signed-in accounts is rated (Elo per game, K 40 for the first 20
  games, then 24). Each player calls the `game-club` Edge Function at the start (`start`) and the end (`finish`). The
  function replays the moves with the same rules files; only the resigning player can report a resignation, and a
  "left" win needs 6+ moves. The same two players are rated at most 5 times a day.
- **Stars ⭐** (weekly board, resets Monday UTC): beating the computer 1/2/3/5 by level (max 60 a day, each game once),
  the daily challenge +5, online win 3 (5 against someone rated 100+ higher), draw 1.
- **Ranks**: 🥉 Bronze, 🥈 Silver 1100, 🥇 Gold 1250, 💎 Diamond 1400, 👑 Legend 1600.
- **Leaderboards** (`#/rank`): stars this week, ratings per game, and the Country cup (stars per country).
  The function caches each board for 20 s, so hundreds of viewers cost a few queries.
- **Flags**: players pick a country in Settings (first guess from the browser language). Flag pictures from flagcdn.com
  (emoji flags do not show on Windows).
- **Online now**: presence channel `game-club:online` (country only).
- Database: migration `20261207180000_game_club_ranking.sql` in HaiEduTech (tables game_players, game_ratings,
  game_results, game_matches; SQL functions game_club_*). Function: `supabase/functions/game-club` (rules copied in
  `games/`; keep them the same as `js/games/` here).

### Capacity
Each player uses one WebSocket to Supabase Realtime (rooms, queue and the online counter share it). Realtime limits
depend on the Supabase plan (concurrent connections and messages per second); a few hundred players at once fits a
paid plan. Moves are tiny broadcasts inside each room; the database is touched only at the start and end of a game.

## 3.1 (2026-12-30): live rooms that survive real life, phones on their side
- Rooms: the order of members no longer depends on the clocks of the devices; a newer state always wins over the copy of a host whose phone slept; a move lost with the connection is sent again (js/net/room.js, tests/rooms.test.mjs).
- Quick match: two players enter a room only when both agreed (pairUp in js/net/club.js).
- Bingo: numbers up to 99 (default) or 90 (the classic paper set).
- A phone in landscape shows the whole board beside the buttons; bigger arrows in Mandarin Squares; clearer Gomoku grid.

## 3.2 (2026-12-31): Lô tô on a paper sheet, a caller who reads aloud, fair music
- The sheet: every player holds a paper sheet as sold in Vietnam for Tết, three tickets one above the other, nine columns
  (1 to 9, 10 to 19, ... 80 to 90 or 99), five numbers in every row, 45 different numbers, empty squares in the colour of
  the paper, tall heavy numerals, a New Year wish between the tickets. Seven paper colours. `sheetFor(seed, max)` in
  js/games/loto.js; a full row anywhere on the sheet wins. The design is our own: no brand of a printed sheet is copied.
- The caller: in a room only the caller's screen shows the number, and the caller reads it aloud (`secret` in the room
  state, on for new rooms). The caller draws each number by hand ("Next number") or picks a clock speed, and may let
  everyone see the numbers instead (between rounds). A listener sees no ball, no list of called numbers and no hints,
  and is not told how close the others are; a mark is the player's own decision.
- "Bingo!" in a room is checked on the caller's device against the numbers really called (`judgeClaim`). A wrong one is
  refused, everyone is told, and that player waits 15 seconds, so nobody wins by pressing the button again and again.
- Old and new versions in one room (the days after an update): every player says in the presence data which ticket
  the screen can show (`f: 2` = paper sheet), and the caller judges each "Bingo!" on the ticket that player holds.
  A room run by a caller on 3.1 has no `secret` and no `fmt` in its state: numbers for all, tickets of three rows.
  A screen from before 3.2 that takes over a secret round shows the numbers and starts the clock, so the round goes on.
- A player who left a room no longer keeps the caller's clock running in the background (`isHost` is false after leaving).
- Music: an original fair tune made in the browser with WebAudio (js/ui/music.js, no audio file): a flute in a five-note
  scale, a plucked string, wood block, shaker and drum, 32 bars. On for the solo game and for the caller, off at first
  for players in a room (thirty phones in one classroom). It follows the speaker button of the header, gets softer
  while the device reads a number, and stops when the page is hidden or the game is left.
- Also: the result card of Lô tô uses the fair picture like the other games; chips of players who are one number away
  stay readable on the dark page; four emoji that were left as pictures became line icons.
- Tests: tests/folk.test.mjs (sheet), tests/loto-room.test.mjs (a room from start to Bingo on a pretend network),
  tests/music.test.mjs (the tune on a pretend audio clock).

## 3.2.1 (2026-12-31): after the first look at the live site
- The New Year wishes on the sheet use Cambria, then Times New Roman: Georgia on Windows has no "ấ" and "ầ", so the
  accent stood beside the letter in four of the eight wishes.
- "1 player" instead of "1 players" in the room bar.
- Checked live with a real room and two tabs: caller and listener views, a refused Bingo with the 15 second wait, a won
  round, and the switch to "Everyone sees them".
