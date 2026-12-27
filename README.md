# The Portfolio

One page with seven games by Anthony: https://248mgcjr5f-gif.github.io/

A plain website without a build step: `index.html`, `style.css`, `site.js`, `img/` and `fonts/`. Every push to `main` goes live by itself.

## Adding a game

Copy a `<section class="game">` in `index.html` and give it its own `id`. Every main game has the same parts in the same order: name, text and play link, three facts, one large screenshot, three small ones. Smaller games use `<section class="small">` with one screenshot. Add the `id` to the bar at the top, and give the game its colour in `style.css` (the `.c-...` lines). Use `<p class="wait">` instead of the play link for a game that can't be played yet. Images go in `img/` as `.webp`, 16:9.

## Copies of the games

`pip/index.html` is a copy of `ios/TellenMetPip/Web/index.html` from the TellenMetPip repository. `fjordkrim/`, `sandcity/` and `plastic-peloton/` are copies of the playable files from their own repositories. Copy them again after changing a game.

Fonts: Special Gothic and Special Gothic Expanded One (SIL Open Font License).
