# The Portfolio

One page with seven games by Anthony: https://248mgcjr5f-gif.github.io/

A plain website without a build step: `index.html`, `style.css` (with `tokens.css` for colours, sizes and fonts and `base.css` for the basics), `site.js`, `img/` and `fonts/`. Every push to `main` goes live by itself.

## Adding a game

Copy a `<section class="game">` in `index.html` and give it its own `id`. Every main game has the same parts in the same order: name, text and play button, one number with the facts, one large screenshot, three small ones. Use `p1` (orange) or `p2` (yellow-green) so neighbours alternate. Smaller games use `<article class="small">` with one screenshot. Add the game to the bar at the top, and to the screen and the small pictures on the first screen (same order in both). Use `<p class="wait">` instead of the play button for a game that can't be played yet. Images go in `img/` as `.webp`, 16:9.

## Copies of the games

`pip/index.html` is a copy of `ios/TellenMetPip/Web/index.html` from the TellenMetPip repository. `fjordkrim/`, `sandcity/` and `plastic-peloton/` are copies of the playable files from their own repositories. Copy them again after changing a game.

Fonts: Bungee and Chivo (SIL Open Font License).
