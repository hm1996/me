const test = require('node:test');
const assert = require('node:assert/strict');
const { KEY, CATALOGUE, score, load, record, pick, order } = require('../house.js');

const fake = (raw) => { let v = raw; return { getItem: (k) => (k === KEY ? v : null), setItem: (k, s) => { if (k === KEY) v = s; } }; };
const seq = (...xs) => { let i = 0; return () => xs[i++]; };

test('catalogue has unique ids and every field', () => {
  assert.equal(new Set(CATALOGUE.map((c) => c.id)).size, CATALOGUE.length);
  for (const c of CATALOGUE) for (const f of ['id', 'title', 'pitch', 'img', 'href']) assert.ok(c[f], `${c.id}.${f}`);
});
test('score of unseen is 0.5', () => assert.equal(score(undefined), 0.5));
test('score uses (c+1)/(v+2)', () => assert.equal(score({ v: 8, c: 3 }), 0.4));
test('load sanitises bad data', () => {
  for (const raw of ['nope', '[]', 'null', '{"ptd":{"v":-1,"c":"x"}}', '{"ptd":{"v":NaN}}', '{"ptd":{"v":1e999}}'])
    assert.deepEqual(load(fake(raw)).ptd ?? { v: 0, c: 0 }, { v: 0, c: 0 });
});
test('load/record with throwing storage', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(load(bad), {});
  assert.doesNotThrow(() => record(bad, 'ptd', 'c'));
});
test('record increments and persists', () => {
  const s = fake(null); record(s, 'ptd', 'v'); record(s, 'ptd', 'c');
  assert.deepEqual(load(s).ptd, { v: 1, c: 1 });
});
test('pick shows best below 0.8', () =>
  assert.equal(pick(['ptd', 'wayfarer'], { wayfarer: { v: 1, c: 1 } }, null, () => 0.5), 'wayfarer'));
test('pick explores another at/after 0.8', () =>
  assert.equal(pick(['ptd', 'wayfarer'], { wayfarer: { v: 1, c: 1 } }, null, seq(0.9, 0)), 'ptd'));
test('pick never returns excluded', () =>
  assert.equal(pick(['ptd', 'wayfarer'], {}, 'ptd', () => 0.99), 'wayfarer'));
test('pick returns null when nothing left', () => assert.equal(pick(['ptd'], {}, 'ptd', Math.random), null));
test('order sorts by score, stable on ties', () => {
  assert.deepEqual(order(['ptd', 'tusritmos'], {}), ['ptd', 'tusritmos']);
  assert.deepEqual(order(['ptd', 'tusritmos'], { tusritmos: { v: 0, c: 2 } }), ['tusritmos', 'ptd']);
});
test('creator page is pixel.humar.dev', () =>
  assert.equal(CATALOGUE.find((c) => c.id === 'pixel')?.href, 'https://pixel.humar.dev/'));
test('no page links to the Play developer page any more', () => {
  const fs = require('node:fs'), path = require('node:path');
  for (const f of ['index.html', 'es/index.html', 'house.js', 'pixel-tower-defense/index.html', 'pixel-wayfarer/index.html', 'pixel-race/index.html', 'pixel-arc/index.html', 'pixel-market-journey/index.html'])
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), /apps\/developer\?id=/, f);
});
test('live games link to Google Play with a humar.dev referrer', () => {
  for (const [id, pkg] of [['ptd', 'dev.humar.pixeltw'], ['wayfarer', 'dev.humar.pixelwayfarer']]) {
    const u = new URL(CATALOGUE.find((c) => c.id === id).href);
    assert.equal(u.origin + u.pathname, 'https://play.google.com/store/apps/details');
    assert.equal(u.searchParams.get('id'), pkg);
    assert.match(u.searchParams.get('referrer'), /utm_source=humar\.dev/);
  }
});
test('every home card and game page id is in the catalogue', () => {
  const fs = require('node:fs');
  const ids = new Set(CATALOGUE.map((c) => c.id));
  for (const f of ['index.html', 'es/index.html', 'pixel-tower-defense/index.html', 'pixel-wayfarer/index.html', 'pixel-race/index.html', 'pixel-arc/index.html', 'pixel-market-journey/index.html'])
    for (const [, id] of fs.readFileSync(require('node:path').join(__dirname, '..', f), 'utf8').matchAll(/data-(?:house|self)="([^"]+)"/g))
      assert.ok(ids.has(id), `${f}: ${id}`);
});
