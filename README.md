# The Portfolio

One-page site with Coast Racer, FjordKrim, Bunkered a preview of Ironshore, and the smaller games Sand City, Plastic Peloton and Tellen met Pip: https://248mgcjr5f-gif.github.io/

A plain website without a build step: `index.html` and the `img/` folder. Every push to `main` goes live by itself.

## Adding a game

Add a block to the `GAMES` list in `index.html` (name, link, colours, texts, screenshots) and put its images in `img/` as `.webp`. The first screenshot is the large one. Leave `url` empty to show a game as a preview without a play button.

Smaller games go in the `SMALL` list and appear side by side at the bottom.

`pip/index.html` is a copy of `ios/TellenMetPip/Web/index.html` from the TellenMetPip repository. Copy it again after changing the game.

`fjordkrim/`, `sandcity/` and `plastic-peloton/` are copies of the playable files from the FjordKrim, SandCity and plastic-peloton repositories. Copy them again after changing a game.
