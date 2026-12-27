# The Portfolio

One page with seven games by Anthony: https://248mgcjr5f-gif.github.io/

A plain website without a build step: `index.html`, `style.css`, `site.js`, `img/` and `fonts/`. Every push to `main` goes live by itself.

## Adding a game

Copy a `<section>` in `index.html`, give it its own `id`, add that `id` to the list of names on the cover, and give the section its own background colour in `style.css`. Smaller games use `class="small"`. Leave out the `play` link to show a game as a preview. Images go in `img/` as `.webp`.

Buttons with `class="shot"` open the screenshot large. The Coast Racer frame with four landscapes is in `site.js`; it needs screenshots with the car in the same spot.

## Copies of the games

`pip/index.html` is a copy of `ios/TellenMetPip/Web/index.html` from the TellenMetPip repository. `fjordkrim/`, `sandcity/` and `plastic-peloton/` are copies of the playable files from their own repositories. Copy them again after changing a game.

Cover art: `fjordkrim/art/kade_l.webp` and `kade_p.webp`, with the sky left open. Fonts: Special Gothic and Special Gothic Expanded One (SIL Open Font License).
