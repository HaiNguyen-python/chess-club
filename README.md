# HaiEduTech Game Club (chess.haiedutech.com)

Board games for children and families: **Chess (Cờ vua), Xiangqi (Cờ tướng), Caro / Gomoku (Cờ caro) and Connect Four (Bốn liên tiếp)**.
Play the computer (4 friendly levels), two players on one device, or friends on their own devices in a live room.

- Static site: plain HTML, CSS and ES modules. No build step, no dependencies.
- Computer player runs in a Web Worker (`js/ai/`).
- Live rooms use HaiEduTech's Supabase Realtime (private channels `game-room:<CODE>`), sign-in through the HaiEduTech SSO hub.
- Safe for kids: no chat, no typed names (animal avatars and generated nicknames), emoji reactions only, nothing stored on a server.

## Files

| Path | What |
| --- | --- |
| `index.html`, `css/app.css` | Page and look |
| `js/app.js` | Screens: lobby, setup, play, live room, settings |
| `js/games/*.js` | Game rules (chess and xiangqi are perft-tested) |
| `js/ai/` | Computer player (search + worker) |
| `js/ui/` | Board drawing (SVG), pieces, sounds, confetti |
| `js/net/room.js` | Live room protocol |
| `js/account.js` | HaiEduTech sign-in (same SSO as coding. and space.) |
| `docs/DESIGN.md` | Plan and design notes |

## Develop

```bash
python -m http.server 8088      # then open http://localhost:8088
npm test                        # rules and AI tests (Node 20+)
npm run build:sw                # run before every deploy: refreshes sw.js
```

Online rooms need a signed-in HaiEduTech account, which only works on https://chess.haiedutech.com.

## Deploy (GitHub Pages)

Push to `main`; Pages serves the repository root. The `CNAME` file sets the custom domain `chess.haiedutech.com`.


## Credits
Standard chess pieces: the "cburnett" set by Colin M.L. Burnett (Wikimedia Commons, GFDL / BSD / GPL), used under the BSD license (`js/ui/cburnett.js`).
