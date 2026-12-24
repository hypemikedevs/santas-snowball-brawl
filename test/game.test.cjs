const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Brawl, stages, roster } = require('../engine.js');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function runLevel(level, hero, cozy, seed, fps) {
  const game = new Brawl({ level, hero, cozy, seed });
  game.step(1);
  assert.equal(game.clock, 0, 'Wait for a first throw');
  assert.ok(!game.foes.some(f => f.kind === hero));
  let last = -1;
  for (let frame = 0; !game.done && frame < fps * 90; frame++) {
    if (game.bad.some(ball => ball.t > .56) && !game.recharge) game.block();
    if (game.clock >= last + .47) {
      const visible = game.foes.filter(f => !f.down && f.up > .7);
      const target = visible.find(f => f.boss) || visible.find(f => f.warn) || visible[0];
      if (target) {
        game.fire(target, target.x, target.y - .07);
        last = game.clock;
      }
    }
    game.step(1 / fps);
  }
  assert.ok(game.won, JSON.stringify({ level, hero, cozy, seed, fps }));
  assert.equal(game.hit, game.need);
  assert.ok(game.stars >= 1 && game.stars <= 3);
  const score = game.points;
  game.step(1);
  assert.equal(game.points, score);
}

test('All stages are winnable in both modes with every hero', () => {
  for (let level = 0; level < stages.length; level++)
    for (let hero = 0; hero < roster.length; hero++)
      for (const cozy of [true, false])
        for (const seed of [1, 2, 3])
          for (const fps of [30, 60, 120]) runLevel(level, hero, cozy, seed, fps);
});

test('A duel uses the same conditions for both players', () => {
  function score(hero) {
    const g = new Brawl({ hero, duel: true, seed: 269, cozy: true });
    assert.equal(g.cozy, false);
    assert.equal(g.hero, 0);
    g.start();
    for (let i = 0; i <= 30 * 60 + 1; i++) {
      const f = g.foes.find(q => q.up > .7 && !q.down);
      if (i % 39 === 0 && f) g.fire(f, f.x, f.y);
      g.step(1 / 60);
    }
    assert.ok(g.done && g.points > 0);
    return g.points;
  }
  assert.equal(score(1), score(3));
});

test('All precached assets and install icons resolve inside the project path', () => {
  const scope = new URL('https://example.org/santas-snowball-brawl/');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const cacheFiles = vm.runInNewContext(read('sw.js') + '\nfiles', {
    self: { addEventListener() {} }
  });
  for (const file of [...cacheFiles, ...manifest.icons.map(icon => icon.src),
                     manifest.start_url, manifest.scope]) {
    const url = new URL(file, scope);
    assert.ok(url.href.startsWith(scope.href), file);
    const rel = url.href.slice(scope.href.length) || 'index.html';
    assert.ok(fs.statSync(path.join(root, rel)).isFile(), file);
  }
});
