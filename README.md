# Tabletop by Nino

A mobile-friendly home for Nino’s growing collection of games, linking to X O, 21 Cards, Dare or Draw, and a scorekeeper. The hub is static HTML, CSS and JavaScript; Dare or Draw online rooms use a separate backend.

## Add a game

Edit `games.js`, copy an entry and update its name, description, player count, category and verified live URL. Categories automatically appear as filters and counts update from the list. Existing artwork options are `xo`, `cards`, `dare` and `scores`; another value shows a simple title panel until custom artwork is added in `app.js`.

Optional `action` and `badge` fields let tools use labels such as “Keep score” instead of “Play”. Each entry needs `id`, `name`, `tagline`, `description`, `url` (HTTPS), `category`, `players`, `detail`, `artwork` and `label`. Add only games whose link is ready to open; this page is a catalogue and does not claim to monitor backend availability. Publish the change to add the game to the live shelf. For multiplayer titles, follow the [Tabletop room conventions](AGENTS.md).

Game links open in a new tab so the hub stays open. The game shelf and filters are generated from the data file. A no-JavaScript fallback links to the current games and scorekeeper. The website does not share sessions or private game information.

## Preview and publish

```sh
python3 -m http.server 5176 --bind 127.0.0.1
```

Open http://127.0.0.1:5176. Publish the repository root from `main` on GitHub Pages. Asset paths are relative so project URLs work. Optional Google Fonts have system fallbacks; illustrations use HTML/CSS and require no image downloads.

When changing published assets, bump the version queries on `style.css`, `app.js` and the `games.js` import together so returning visitors get the updated catalogue.

## Dare or Draw

Open `dare-or-draw/` and use **Online room → Create room**, then send the invite link. Two to six people can join from separate browsers, and the host deals. Players who use Leave room are marked Left; a lost connection is marked Offline after roughly 35 seconds. Reopening the invite on the same browser keeps the seat. The host can confirm End game to close the room for everyone. Otherwise rooms expire after six hours. The separate Pass & play and Solo modes do not need the room service.

The Neon Function serves authoritative game state and stores rooms in the isolated `tabletop_dare_rooms` table. The browser polls for changes only while the page is visible. Each guest's browser stores only that room's seat token; the server sends only their own cards, public card counts and public moves. A revision check prevents concurrent actions from applying twice. The previous game URL redirects to the new one.

Run `npm ci && npm test` for game rules and private room view tests. To deploy the room service, apply `dare-server/schema.sql` to the target database and use `neon functions deploy dareordraw --project-id YOUR_PROJECT --branch YOUR_BRANCH --src dare-server/index.mjs`. Set `dare-or-draw/config.mjs` to the returned public API URL without a trailing slash. The server uses Neon's runtime `DATABASE_URL`; do not put credentials in the Pages config. Update the server's allowed browser origin if the project host changes.
