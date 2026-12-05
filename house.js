// House ads: promotes Humar's own projects, learning per visitor in this browser only (nothing leaves the device).
(function () {
  var KEY = 'hd.interest.v1';
  var CATALOGUE = [
    { id: 'ptd', title: 'Pixel Tower Defense', pitch: 'Build towers, stop the waves and keep your castle standing.', img: '/pixel-tower-defense/icon-512.png', href: 'https://play.google.com/store/apps/details?id=dev.humar.pixeltw&referrer=utm_source%3Dhumar.dev%26utm_medium%3Dhouse_card' },
    { id: 'wayfarer', title: 'Pixel Wayfarer', pitch: 'Walk a dangerous road, fight the horde, gather and upgrade. Relight the beacons.', img: '/pixel-wayfarer/icon-512.png', href: 'https://play.google.com/store/apps/details?id=dev.humar.pixelwayfarer&referrer=utm_source%3Dhumar.dev%26utm_medium%3Dhouse_card' },
    { id: 'race', title: 'Pixel Race', pitch: 'Ride from the end of Patagonia to Alaska: dodge, collect coins and build your motorcycle road by road.', img: '/pixel-race/screenshot-play.png', href: '/pixel-race/' },
    { id: 'arc', title: 'Pixel Arc', pitch: 'A turn-based pixel artillery duel: read the wind, blow craters and outshoot the CPU.', img: '/pixel-arc/screenshot-play.png', href: '/pixel-arc/' },
    { id: 'market', title: 'Pixel Market Journey', pitch: 'Run a pixel supermarket and grow it into a chain across five cities.', img: '/pixel-market-journey/screenshot-market.png', href: '/pixel-market-journey/' },
    { id: 'play', title: 'More games on Google Play', pitch: 'Every Humar game in one place: install, rate and follow what comes next.', img: '/humardev-avatar.png', href: 'https://play.google.com/store/apps/developer?id=humardev' },
    { id: 'tusritmos', title: 'tusritmos', pitch: 'Gift a song made for that person.', img: '/tusritmos/home.jpg', href: 'https://tusritmos.com' },
  ];

  function score(e) { return ((e ? e.c : 0) + 1) / ((e ? e.v : 0) + 2); }

  function count(n) { return typeof n === 'number' && isFinite(n) && n >= 0 ? n : 0; }

  function load(storage) {
    var out = {};
    try {
      var raw = JSON.parse(storage.getItem(KEY));
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      Object.keys(raw).forEach(function (id) {
        var e = raw[id];
        if (e && typeof e === 'object') out[id] = { v: count(e.v), c: count(e.c) };
      });
    } catch (_) { /* blocked or corrupt storage: start from nothing */ }
    return out;
  }

  function record(storage, id, kind) {
    try {
      var all = load(storage);
      var e = all[id] || (all[id] = { v: 0, c: 0 });
      e[kind] += 1;
      storage.setItem(KEY, JSON.stringify(all));
    } catch (_) { /* blocked storage: no learning */ }
  }

  function order(ids, interest) {
    return ids.map(function (id, i) { return { id: id, i: i, s: score(interest[id]) }; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
      .map(function (x) { return x.id; });
  }

  // Best-scoring 80% of the time, otherwise a random other one.
  function pick(ids, interest, exclude, rand) {
    var ranked = order(ids.filter(function (id) { return id !== exclude; }), interest);
    if (!ranked.length) return null;
    if (ranked.length > 1 && rand() >= 0.8) return ranked[1 + Math.floor(rand() * (ranked.length - 1))];
    return ranked[0];
  }

  var api = { KEY: KEY, CATALOGUE: CATALOGUE, score: score, load: load, record: record, pick: pick, order: order };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  var store = null;
  try { store = window.localStorage; } catch (_) { /* blocked */ }
  var mem = { getItem: function () { return null; }, setItem: function () {} };
  var s = store || mem;
  function clicks(el, id) {
    var hit = function () { record(s, id, 'c'); };
    el.addEventListener('click', hit);
    el.addEventListener('auxclick', hit);
  }

  // Home: same cards, same slots, best-scoring first. Untagged cards stay put.
  var cards = Array.prototype.slice.call(document.querySelectorAll('#games [data-house]'));
  if (cards.length) {
    var byId = {};
    cards.forEach(function (el) { byId[el.getAttribute('data-house')] = el; });
    var slots = cards.map(function (el) { var m = document.createComment(''); el.parentNode.insertBefore(m, el); return m; });
    order(Object.keys(byId), load(s)).forEach(function (id, i) { slots[i].parentNode.replaceChild(byId[id], slots[i]); });
    Object.keys(byId).forEach(function (id) { record(s, id, 'v'); clicks(byId[id], id); });
  }

  // Game pages: one "Also by Humar" card for another project. Visiting this page counts as interest in it.
  var slot = document.getElementById('house');
  if (slot) {
    var self = slot.getAttribute('data-self');
    record(s, self, 'c');
    var id = pick(CATALOGUE.map(function (c) { return c.id; }), load(s), self, Math.random);
    var item = CATALOGUE.filter(function (c) { return c.id === id; })[0];
    if (item) {
      var el = function (tag, text) { var e = document.createElement(tag); if (text) e.textContent = text; return e; };
      var a = el('a');
      a.className = 'house-card';
      a.setAttribute('href', item.href);
      if (/^https?:/.test(item.href)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
      var img = el('img');
      img.setAttribute('src', item.img);
      img.setAttribute('alt', '');
      var body = el('div');
      body.appendChild(el('small', 'ALSO BY HUMAR'));
      body.appendChild(el('b', item.title));
      body.appendChild(el('span', item.pitch));
      a.appendChild(img);
      a.appendChild(body);
      slot.appendChild(a);
      record(s, item.id, 'v');
      clicks(a, item.id);
    }
  }
})();
