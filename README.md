# Tabletop by Nino

A mobile-friendly home for Nino’s growing collection of games, linking to X O, 21 Cards, UNO Dare, and a scorekeeper. Static HTML, CSS and JavaScript; no build, dependencies, backend or API keys.

## Add a game

Edit `games.js`, copy an entry and update its name, description, player count, category and verified live URL. Categories automatically appear as filters and counts update from the list. Existing artwork options are `xo`, `cards`, `dare` and `scores`; another value shows a simple title panel until custom artwork is added in `app.js`.

Optional `action` and `badge` fields let tools use labels such as “Keep score” instead of “Play”. Each entry needs `id`, `name`, `tagline`, `description`, `url` (HTTPS), `category`, `players`, `detail`, `artwork` and `label`. Add only games whose link is ready to open; this page is a catalogue and does not claim to monitor backend availability. Publish the change to add the game to the live shelf.

Game links open in a new tab so the hub stays open. The game shelf and filters are generated from the data file. A no-JavaScript fallback links to the current games and scorekeeper. The website does not share sessions or private game information.

## Preview and publish

```sh
python3 -m http.server 5176 --bind 127.0.0.1
```

Open http://127.0.0.1:5176. Publish the repository root from `main` on GitHub Pages. Asset paths are relative so project URLs work. Optional Google Fonts have system fallbacks; illustrations use HTML/CSS and require no image downloads.

When changing published assets, bump the version queries on `style.css`, `app.js` and the `games.js` import together so returning visitors get the updated catalogue.

## UNO Dare

The static game lives in `uno-dare/`. It supports pass-and-play (2–6 people) and a solo computer opponent, with original Easy and Show-off dare prompts. It does not create online rooms or store player details. Run `node --test uno-dare/tests/*.test.mjs` for the rules checks.
