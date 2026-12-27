# The Portfolio

One page with seven games by Anthony: https://248mgcjr5f-gif.github.io/

The page is an arcade cabinet. Its screen scrolls through the games; the joystick, the seven buttons, the arrow keys and a gamepad do the same. A plain website without a build step: `index.html`, `style.css`, `fonts.css`, `site.js`, `img/` and `fonts/`. Every push to `main` goes live by itself.

## Adding a game

1. Copy a `<section class="game">` in `index.html` and give it its own `id`. In `style`: `--i` is the background picture, `--p` its focus point, `--f` the logo font, `--fs` and `--fm` the logo size on a computer and a phone, `--one` and `--two` the accent colours. `data-body`, `data-one` and `data-two` paint the cabinet, `data-air` picks the weather (`spark`, `rain`, `ash`, `dust` or `star`).
2. Add a button for it in `.picks`, in the same order as the sections.
3. Use `<p class="wait">` instead of the play button for a game that can't be played yet. Screenshots go in `img/` as `.webp`, 16:9.

## Copies of the games

`pip/index.html` is a copy of `ios/TellenMetPip/Web/index.html` from the TellenMetPip repository. `fjordkrim/`, `sandcity/` and `plastic-peloton/` are copies of the playable files from their own repositories. Copy them again after changing a game.

Fonts: Lilita One, Rubik, Racing Sans One, Bangers, Black Ops One, Saira Stencil One, Chango, Bowlby One and Fredoka (SIL Open Font License).
