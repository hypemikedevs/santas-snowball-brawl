# Santa’s Snowball Brawl

A Christmas snowball fight for one player or two people taking turns on the same device. Win stars across 12 levels, unlock six heroes, and chase the crown through the North Pole, Candy Village and Ice Palace.

<p align="center"><img src="art/crew.webp" width="330" alt="Santa, Chloe and Flurry ready for a snowball fight"></p>

## Play

Tap a friend to throw a snowball. Hold and slide to keep throwing. A red exclamation mark means a snowball is coming. Hit that friend before the throw or tap Shield to block. A charged Blizzard hits all visible friends. Aim for presents to get extra powers.

- Turn on **Settings → Cozy mode** for untimed rounds without losing hearts.
- In every fourth level, follow the golden crown. Only hits on the crowned friend advance the goal.
- Choose **Duel** to take turns. Each player gets 30 seconds as Santa.
- Keyboard controls are 1–5 for targets, Space for Shield, B for Blizzard and P to pause.

Progress stays in the browser or installed web app where you play. A new web address on another host has a separate save. The game uses no player accounts or server database.

## Run locally

From the repository root, run `python3 -m http.server 8080` and open [the local game](http://localhost:8080/). No build or dependency installation is required. Run `node --test test/game.test.cjs` to check the campaign, duels, assets and install paths.

## Publish on GitHub Pages

In [Pages settings](https://github.com/hypemikedevs/santas-snowball-brawl/settings/pages), choose **Deploy from a branch**, **main**, and **/(root)**. Save the selection. After deployment, open the game at [its GitHub Pages address](https://hypemikedevs.github.io/santas-snowball-brawl/).

On iPhone, open the game in Safari and choose **Share → Add to Home Screen**. Turn on **Open as Web App** and tap **Add**.

## Project files

| File or folder | Purpose |
| --- | --- |
| `index.html`, `game.css` | Menus, controls and responsive layout |
| `engine.js` | Game rules, scoring, difficulty and opponent behavior |
| `game.js` | Rendering, input, sound, player saves and navigation |
| `art/`, `audio/` | Character art, environments, music and effects |
| `manifest.webmanifest`, `sw.js` | Home Screen installation and offline asset cache |

When shipping updates, change the cache version in `sw.js` so returning players receive the new assets. The Nunito font is distributed under the [SIL Open Font License](OFL.txt).
