# Portfolio Console

One page with nine games by Anthony: https://248mgcjr5f-gif.github.io/

The page is an arcade cabinet. Its screen scrolls through the games; the joystick, the Back and Next buttons, the arrow keys and a gamepad do the same. Start opens the game on screen. `cabinet/cabinet.js` draws the cabinet in 3D (three.js) around the page elements; devices without 3D get the drawn version from `style.css`. A plain website without a build step: `index.html`, `style.css`, `fonts.css`, `site.js`, `img/` and `fonts/`. Every push to `main` goes live by itself.

Every visit starts with the cabinet switching on: nothing shows until the 3D cabinet is ready, then the sign lights up and the picture opens from a dot to a line to the full screen (`boot()` in `site.js`, "first the cabinet" in `style.css`, `signOn` and `tubeOn` in `cabinet/cabinet.js`). If the 3D cabinet takes longer than 9 seconds, the drawn one stands in.

## Adding a game

1. Copy a `<section class="game">` in `index.html` and give it its own `id`. In `style`: `--i` is the background picture, `--p` its focus point, `--f` the logo font, `--fs` and `--fm` the logo size on a computer and a phone, `--one` and `--two` the accent colours. `data-body` is the light the screen throws on the cabinet, `data-one` and `data-two` repeat the accents, `data-air` picks the weather (`spark`, `rain`, `ash`, `dust`, `star` or `snow`).
2. Add a line for it to the list on the title screen (`.menu`), in the same order.
3. Use `<p class="wait">` instead of the play button for a game that can't be played yet. Screenshots go in `img/` as `.webp`, 16:9.

## Copies of the games

`pip/index.html` is a copy of `ios/TellenMetPip/Web/index.html` from the TellenMetPip repository. `fjordkrim/`, `sandcity/`, `plastic-peloton/` and `fatal-reboot/` are copies of the playable files from their own repositories. Copy them again after changing a game. `fatal-reboot/` leaves out `sculpt/`, `tests/` and `docs/`.

`ski-you-later/` is a web export of the ski-you-later repository (commit 35437fb): export the Web preset with Godot 4.8 to `build/index.html`, run `python3 web/pack.py build`, copy `build/`. The page title there names elevenlabs.io, as the free licence of the sound effects asks. Not for commercial use until those sounds are replaced.

`geogame/` is the installable version of GeoGame, a geography quiz: open it in Safari and add it to the home screen. It also plays offline. `app.mjs` in the GeoGame project makes this folder; do not edit it by hand, because `sw.js` only refreshes players' copies when a build gives it a new cache name. Maps: Natural Earth (public domain) through world-atlas and us-atlas (ISC). Code: d3-geo, d3-array and topojson-client (ISC). Font: Geist (SIL Open Font License). It is not on the cabinet screen yet.

Fonts: Press Start 2P, Lilita One, Rubik, Racing Sans One, Bangers, Caprasimo, Saira Stencil One, Chango, Bowlby One, Barlow Condensed, Martian Mono and Fredoka (SIL Open Font License).

Cabinet: three.js (MIT, see the end of `cabinet/three.js`). HDR photo `colorful_studio` and the materials `leather_red_02` and `black_walnut_veneer_02` are from Poly Haven (CC0).
