// Service worker (C23): het spel draait offline na één bezoek én laadt bij vervolgbezoeken razendsnel.
// - Navigatie, index.html, versie.txt en manifest: netwerk eerst met korte timeout (updates direct, nooit hangen op trage lijn).
// - Spelbestanden in beta/productie: direct uit de build-cache + stille hervalidatie op de achtergrond (Stale-While-Revalidate).
// - Ontwikkelstand (machtsbalans-dev): altijd netwerk eerst met timeout en cache-terugval.
// tools/build-beta.mjs vervangt CACHE door een versie per build en SCHIL door alle bestanden van het spel.
const CACHE = 'machtsbalans-2539404-20261226-195941';
const SCHIL = ["./","css/bewaren.css","css/bouwkaart.css","css/bouwlade.css","css/doorbraken.css","css/eerste.css","css/evenwicht.css","css/gebieden.css","css/geluid.css","css/hoger.css","css/hulpknop.css","css/inladen.css","css/leren.css","css/levend.css","css/momentum.css","css/regie.css","css/scenarios.css","css/style.css","css/telefoon.css","css/verdragen.css","css/wijzer.css","icons/icoon-192.png","icons/icoon-512-maskable.png","icons/icoon-512.png","icons/icoon.svg","index.html","manifest.webmanifest","packs/archipel/actions/acties.json","packs/archipel/actors/blokken.json","packs/archipel/actors/doctrines.json","packs/archipel/actors/landen.json","packs/archipel/diplomatie/verdragen.json","packs/archipel/economy/doorbraken.json","packs/archipel/economy/gebouwen.json","packs/archipel/economy/model.json","packs/archipel/economy/resources.json","packs/archipel/economy/schokken.json","packs/archipel/events/brandhaarden.json","packs/archipel/events/events.json","packs/archipel/map/kaart.json","packs/archipel/military/eenheden.json","packs/archipel/pack.json","packs/archipel/story/krant.json","packs/archipel/story/tutorial.json","packs/archipel/story/verhaal.json","packs/drie-zeeen/actions/acties.json","packs/drie-zeeen/actors/blokken.json","packs/drie-zeeen/actors/doctrines.json","packs/drie-zeeen/actors/landen.json","packs/drie-zeeen/actors/persoonlijkheden.json","packs/drie-zeeen/actors/regimes.json","packs/drie-zeeen/actors/rivalen.json","packs/drie-zeeen/economy/doorbraken.json","packs/drie-zeeen/economy/gebouwen.json","packs/drie-zeeen/economy/model.json","packs/drie-zeeen/economy/resources.json","packs/drie-zeeen/economy/schokken.json","packs/drie-zeeen/events/brandhaarden.json","packs/drie-zeeen/events/events.json","packs/drie-zeeen/map/kaart.json","packs/drie-zeeen/military/eenheden.json","packs/drie-zeeen/pack.json","packs/drie-zeeen/story/krant.json","packs/drie-zeeen/story/tutorial.json","packs/drie-zeeen/story/verhaal.json","packs/index.json","packs/koude-front/actions/acties.json","packs/koude-front/actors/blokken.json","packs/koude-front/actors/doctrines.json","packs/koude-front/actors/landen.json","packs/koude-front/diplomatie/verdragen.json","packs/koude-front/economy/doorbraken.json","packs/koude-front/economy/gebouwen.json","packs/koude-front/economy/model.json","packs/koude-front/economy/resources.json","packs/koude-front/events/brandhaarden.json","packs/koude-front/events/events.json","packs/koude-front/map/kaart.json","packs/koude-front/military/eenheden.json","packs/koude-front/pack.json","packs/koude-front/story/krant.json","packs/koude-front/story/tutorial.json","packs/koude-front/story/verhaal.json","packs/minimaal/map/kaart.json","packs/minimaal/pack.json","packs/woestijn/actions/acties.json","packs/woestijn/actors/blokken.json","packs/woestijn/actors/doctrines.json","packs/woestijn/actors/landen.json","packs/woestijn/diplomatie/verdragen.json","packs/woestijn/economy/doorbraken.json","packs/woestijn/economy/gebouwen.json","packs/woestijn/economy/model.json","packs/woestijn/economy/resources.json","packs/woestijn/economy/schokken.json","packs/woestijn/events/brandhaarden.json","packs/woestijn/events/events.json","packs/woestijn/map/kaart.json","packs/woestijn/military/eenheden.json","packs/woestijn/pack.json","packs/woestijn/story/krant.json","packs/woestijn/story/verhaal.json","src/engine/ai.js","src/engine/aiplan.js","src/engine/bijsturing.js","src/engine/brandhaarden.js","src/engine/contracten.js","src/engine/cyber.js","src/engine/defaults.js","src/engine/doorbraken.js","src/engine/events.js","src/engine/gebieden.js","src/engine/geografie.js","src/engine/leger.js","src/engine/markt.js","src/engine/media.js","src/engine/packloader.js","src/engine/regimes.js","src/engine/rng.js","src/engine/samenleving.js","src/engine/scenarios.js","src/engine/sim.js","src/engine/validate.js","src/engine/verbouw.js","src/engine/verdragen.js","src/ui/aiplanpaneel.js","src/ui/apparaat.js","src/ui/bakbudget.js","src/ui/bewaren.js","src/ui/bouwfeedback.js","src/ui/bouwlade.js","src/ui/brandhaard.js","src/ui/camera.js","src/ui/chart.js","src/ui/cyber.js","src/ui/detail.js","src/ui/dilemma.js","src/ui/doelen.js","src/ui/doorbraken.js","src/ui/einde.js","src/ui/eindles.js","src/ui/evenwicht.js","src/ui/gebieden.js","src/ui/geluid.js","src/ui/geluidstart.js","src/ui/grens.js","src/ui/hemel.js","src/ui/huis.js","src/ui/hulpknop.js","src/ui/hulpreken.js","src/ui/hulpwerker.js","src/ui/infra.js","src/ui/inladen.js","src/ui/kaartstream.js","src/ui/kolonievel.js","src/ui/krant.js","src/ui/kust.js","src/ui/kwaliteit.js","src/ui/legerbalk.js","src/ui/leren.js","src/ui/leven.js","src/ui/main.js","src/ui/map.js","src/ui/momentum.js","src/ui/natuur.js","src/ui/onderpaneel.js","src/ui/onrustrook.js","src/ui/oplevering.js","src/ui/ordersignaal.js","src/ui/pings.js","src/ui/regie.js","src/ui/ritten.js","src/ui/scenarios.js","src/ui/score.js","src/ui/seizoen.js","src/ui/sfeer.js","src/ui/sloopplaats.js","src/ui/stad.js","src/ui/straatstand.js","src/ui/tekeningen.js","src/ui/terrein.js","src/ui/treinkaart.js","src/ui/troepen.js","src/ui/trofeeen.js","src/ui/uitdaging.js","src/ui/verbouwpaneel.js","src/ui/verdragen.js","src/ui/verdraglijnen.js","src/ui/verkeerblok.js","src/ui/voertuigkaart.js","src/ui/wegennet.js","src/ui/werk.js","src/ui/wijzer.js","src/ui/zee.js"];

const NETWERK_TIMEOUT_MS = 2500;
const INSTALL_BATCH = 8;
const IS_DEV = CACHE === 'machtsbalans-dev';
const KERN_PADEN = new Set(['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'css/inladen.css', 'src/ui/main.js', 'src/ui/inladen.js', 'packs/index.json']);

function relatiefPad(url) {
  const basis = new URL('./', self.location.href).pathname;
  return url.pathname.startsWith(basis) ? url.pathname.slice(basis.length) : url.pathname.replace(/^\/+/, '');
}

function isVersheidEerst(req, rel) {
  return req.mode === 'navigate' || rel === '' || rel === 'index.html' || rel === 'versie.txt' || rel === 'manifest.webmanifest' || rel === 'sw.js';
}

function fetchMetTimeout(req, ms = NETWERK_TIMEOUT_MS) {
  // Bij navigate-verzoeken mag Safari geen extra init-object ({ signal }) op het originele Request.
  if (req.mode === 'navigate' || typeof AbortController !== 'function') {
    let timer;
    return Promise.race([
      fetch(req).finally(() => clearTimeout(timer)),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('netwerk-timeout')), ms); }),
    ]);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(req, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

async function zetInCache(req, res) {
  if (!res || res.status !== 200) return res;
  const kopie = res.clone();
  try {
    const c = await caches.open(CACHE);
    await c.put(req, kopie);
  } catch { /* opslag vol of privé-venster: spel blijft werken */ }
  return res;
}

async function uitCache(req) {
  const eigen = await caches.open(CACHE);
  const r = await eigen.match(req, { ignoreSearch: true }) ?? await caches.match(req, { ignoreSearch: true });
  if (r) return r;
  if (req.mode === 'navigate') {
    return eigen.match('index.html', { ignoreSearch: true }) ?? caches.match('index.html', { ignoreSearch: true }) ?? Response.error();
  }
  return Response.error();
}

async function cacheInBatches(c, lijst) {
  const kern = lijst.filter((u) => KERN_PADEN.has(u));
  const rest = lijst.filter((u) => !KERN_PADEN.has(u));
  const haal = async (u) => {
    const req = new Request(u, { cache: 'reload' });
    const res = await fetch(req);
    if (res && res.status === 200) await c.put(req, res);
  };
  await Promise.allSettled(kern.map(haal));
  for (let i = 0; i < rest.length; i += INSTALL_BATCH) {
    await Promise.allSettled(rest.slice(i, i + INSTALL_BATCH).map(haal));
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => cacheInBatches(c, SCHIL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const rel = relatiefPad(url);
  const netReq = req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' });

  // Navigatie, index.html, versie.txt en dev-stand: netwerk eerst met timeout, cache als directe terugval.
  if (IS_DEV || isVersheidEerst(req, rel)) {
    e.respondWith(
      fetchMetTimeout(netReq)
        .then((res) => (res.status === 200 ? zetInCache(req, res) : uitCache(req).then((r) => (r.type === 'error' ? res : r))))
        .catch(() => uitCache(req)),
    );
    return;
  }

  // Spelbestanden in een gebouwde beta: direct uit cache, en stil hervalideren op de achtergrond.
  e.respondWith((async () => {
    const eigen = await caches.open(CACHE);
    const cached = await eigen.match(req, { ignoreSearch: true }) ?? await caches.match(req, { ignoreSearch: true });
    const ververs = fetchMetTimeout(netReq)
      .then((res) => (res.status === 200 ? zetInCache(req, res) : res))
      .catch(() => null);
    if (cached) {
      e.waitUntil?.(ververs);
      return cached;
    }
    const vers = await ververs;
    return vers ?? uitCache(req);
  })());
});
