# Santa’s Snowball Brawl — Piper’s Star Trail

[Play Santa’s Snowball Brawl](https://hypemikedevs.github.io/santas-snowball-brawl/)

Open the game in Safari, choose Share, then Add to Home Screen. The original game address and Home Screen icon still work. After an update, open the game online to let it finish downloading. If you see the old menu, fully close and reopen the app. Look for Piper and the orange Adventure button.

Append `#gift=FirstName` to the address to show a personal card from Dad. The in-game Share button copies the public game URL without a name.

## Brawl

Choose a hero and pick Easy, Medium or Hard. Tap or hold and slide to throw. An exclamation mark warns of a throw. Aim early or use Shield. On Hard an opponent can release a ball just before being hit. Tap a charged Blizzard to hit everyone and clear incoming snowballs.

- Brawl has 36 levels, nine worlds and 108 stars. A win earns one star, keeping all but one heart earns another, and a five-hit combo earns the last one. The first level needs a three-hit combo.
- Aim for glowing friends for double hits. In crown matches, only the crowned friend counts. Every second successful crown hit moves the crown.
- Santa and Piper are available at the start. Clear levels 1, 2, 4, 6, 9, 16, 20 and 24 for the remaining heroes.
- Cozy mode in Settings removes the solo timer and lost hearts. Picking a difficulty turns Cozy off.
- Duel gives two players the same hero, speed and arena. Take 30-second turns on one device.
- Keyboard controls are 1–5 to throw, Space to shield, B for a blizzard and P to pause.

## Adventure

Explore as Piper. Tap the snow, drag the stick, or use the arrow keys. Talk to a friend, recover three objects and win their snowball match. Walk through the glowing gate to visit the next world. Tap the current goal or press M for the local map. A second friend in each world offers Snow Pairs. Win to reveal a hidden paw print. All nine prints give Piper a sparkling trail.

## Saves and tests

Progress is stored in this browser only. Each site and Home Screen installation keeps its own progress. The game accepts the original 12-level save and keeps scores, stars, awards and unlocked heroes. Settings includes a two-step reset. It clears this game’s progress, preserving audio and motion preferences. Collect all 16 trophies for a second reset entry on the trophy shelf.

Run `node --test test/*.cjs` inside the game directory. The tests cover all stages, quest goals, travel, difficulty scaling, powers, migration, reset, duels, app icons and offline asset paths. No dependencies are required.

## Release notes

All assets are included. Serve the repository root over HTTPS with relative paths. Keep the manifest identity, service worker URL, and save key stable. Change the cache version whenever assets change. Keep the test-only unlock tools out of releases.

The Nunito font is distributed under the [SIL Open Font License](OFL.txt).
