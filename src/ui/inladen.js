// C23: Slim, vloeiend en razendsnel inladen van het spel.
// - Pad A: parallel & geprioriteerd pack-laden bovenop ongewijzigde engine (packloader.js).
// - Pad B: gespreid & gecached wereld-raster (eigenaar/schaduw/midden, LRU max 2 werelden voor iPhone-geheugen).
// - Pad C: chunked opgeslagen potje hervatten via rAF met echte voortgang en bitgelijke vingerafdruk.
// - Pad D: rustige laadovergang zodat het eerste kaartbeeld warm en scherp opent.
//
// Regels: 0 wijzigingen in src/engine/, geen eigen klok (één-klok-regel: alleen rAF-tijdstempel), 100% draaibaar in Node.

import { loadPack } from '../engine/packloader.js';
import { DEFAULT_FILES } from '../engine/defaults.js';
import * as sim from '../engine/sim.js';

export const RASTER_W = 1000;
export const RASTER_H = 620;
export const MAX_RASTER_CACHE = 2; // max ~7,5 MB aan wereld-rasters tegelijk op iPhone
export const RASTER_STROKEN = 4; // 4 stroken van 155 rijen: ~25–35 ms op Mac, geen frame-freeze
export const DAGEN_START = 20;
export const DAGEN_MIN = 8;
export const DAGEN_MAX = 48;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Standaard frame-planner: in de browser via requestAnimationFrame (levert rAF-tijdstempel ts), in Node via microtask.
export function standaardPlanStap() {
  if (typeof requestAnimationFrame === 'function') {
    return new Promise((resolve) => requestAnimationFrame((ts) => resolve(ts)));
  }
  return Promise.resolve(null);
}

// ---------- Pad A: parallel & geprioriteerd pack-laden ----------

// Prefetcht alle JSON-bestanden van één pack parallel en voert ze aan de ongewijzigde engine `loadPack`.
// De uitkomst (`{ pack, rapport }`) is bit voor bit identiek aan sequentieel `loadPack(basePath, readText)`.
export async function laadPackParallel(basePath, readText) {
  const cache = new Map();
  const metaPad = `${basePath}/pack.json`;
  let metaTekst;
  try {
    metaTekst = await readText(metaPad);
  } catch (e) {
    const mislukt = Promise.reject(e);
    mislukt.catch(() => {});
    cache.set(metaPad, mislukt);
    return loadPack(basePath, (pad) => (cache.has(pad) ? cache.get(pad) : readText(pad)));
  }
  cache.set(metaPad, Promise.resolve(metaTekst));

  let meta;
  try {
    meta = JSON.parse(metaTekst);
  } catch {
    // Ongeldige JSON in pack.json: laat loadPack het exacte foutrapport bouwen.
    return loadPack(basePath, (pad) => (cache.has(pad) ? cache.get(pad) : readText(pad)));
  }

  const files = meta?.bestanden ? { ...meta.bestanden } : { ...DEFAULT_FILES };
  const taken = [];
  for (const rel of Object.values(files)) {
    const pad = `${basePath}/${rel}`;
    if (cache.has(pad)) continue;
    const p = Promise.resolve().then(() => readText(pad));
    p.catch(() => {}); // loadPack vangt ontbrekende optionele bestanden zelf op
    cache.set(pad, p);
    taken.push(p.catch(() => null));
  }
  await Promise.all(taken);
  return loadPack(basePath, (pad) => (cache.has(pad) ? cache.get(pad) : readText(pad)));
}

// Laadt alle packs uit `index` parallel, met behoud van exacte `index`-volgorde.
// Met `prioriteitId` (bijv. actief hervat-potje) wordt dat pack eerst afgerond en via `onPrioriteitKlaar` gemeld
// terwijl de overige packs daarna parallel doorladen.
export async function laadPacksParallel(index, readText, opties = {}) {
  const { prioriteitId = null, onPrioriteitKlaar = null, onVoortgang = null } = opties;
  const totaal = Array.isArray(index) ? index.length : 0;
  const resultaat = new Array(totaal);
  if (!totaal) return resultaat;

  let klaar = 0;
  const laadEen = async (i) => {
    const item = index[i];
    const res = await laadPackParallel(item.pad, readText);
    const vol = { item, ...res };
    resultaat[i] = vol;
    klaar += 1;
    onVoortgang?.({ klaar, totaal, item, res: vol });
    return vol;
  };

  const prioIdx = prioriteitId ? index.findIndex((it) => it.id === prioriteitId) : -1;
  if (prioIdx >= 0) {
    const prioRes = await laadEen(prioIdx);
    onPrioriteitKlaar?.(prioRes, prioIdx);
    const rest = [];
    for (let i = 0; i < totaal; i++) if (i !== prioIdx) rest.push(laadEen(i));
    await Promise.all(rest);
    return resultaat;
  }

  const alles = [];
  for (let i = 0; i < totaal; i++) alles.push(laadEen(i));
  await Promise.all(alles);
  return resultaat;
}

// ---------- Pad B: gespreid & gecached wereld-raster ----------

const rasterCache = new Map(); // LRU op geo-object, maximaal MAX_RASTER_CACHE werelden

export function leegRasterCache() {
  rasterCache.clear();
}

export function rasterCacheGrootte() {
  return rasterCache.size;
}

function haalUitRasterCache(geo) {
  if (!rasterCache.has(geo)) return null;
  const waarde = rasterCache.get(geo);
  rasterCache.delete(geo);
  rasterCache.set(geo, waarde);
  return waarde;
}

function zetInRasterCache(geo, waarde) {
  if (rasterCache.has(geo)) rasterCache.delete(geo);
  rasterCache.set(geo, waarde);
  while (rasterCache.size > MAX_RASTER_CACHE) {
    const oudste = rasterCache.keys().next().value;
    rasterCache.delete(oudste);
  }
}

function berekenStrook(geo, eigenaar, schaduw, som, y0, y1) {
  for (let y = y0; y < y1; y++) {
    const rij = y * RASTER_W;
    const evenY = (y & 1) === 0;
    for (let x = 0; x < RASTER_W; x++) {
      const i = rij + x;
      const e = geo.eigenaarOp(x + 0.5, y + 0.5);
      eigenaar[i] = e;
      schaduw[i] = geo.ruis(x * 0.05 + 100, y * 0.05 + 100);
      if (evenY && (x & 1) === 0 && e >= 0 && e < som.length) {
        som[e].x += x;
        som[e].y += y;
        som[e].n += 1;
      }
    }
  }
}

function maakSom(aantalLanden) {
  const som = new Array(aantalLanden);
  for (let i = 0; i < aantalLanden; i++) som[i] = { x: 0, y: 0, n: 0 };
  return som;
}

function rondRasterAf(geo, eigenaar, schaduw, som) {
  const midden = som.map((s) => (s.n ? { x: s.x / s.n, y: s.y / s.n } : null));
  const raster = { eigenaar, schaduw, midden };
  zetInRasterCache(geo, raster);
  return raster;
}

// Synchrone variant (voor directe aanroepen en cache-hits).
export function wereldRaster(geo, aantalLanden) {
  const gecached = haalUitRasterCache(geo);
  if (gecached) return gecached;
  const eigenaar = new Int16Array(RASTER_W * RASTER_H);
  const schaduw = new Float32Array(RASTER_W * RASTER_H);
  const som = maakSom(aantalLanden);
  berekenStrook(geo, eigenaar, schaduw, som, 0, RASTER_H);
  return rondRasterAf(geo, eigenaar, schaduw, som);
}

// Gespreide variant in RASTER_STROKEN stroken via rAF zodat de eerste keer in een wereld niet bevriest.
export async function wereldRasterStappen(geo, aantalLanden, opties = {}) {
  const { stroken = RASTER_STROKEN, onVoortgang = null, planStap = standaardPlanStap, gestopt = null } = opties;
  const gecached = haalUitRasterCache(geo);
  if (gecached) {
    onVoortgang?.(1);
    return gecached;
  }
  const eigenaar = new Int16Array(RASTER_W * RASTER_H);
  const schaduw = new Float32Array(RASTER_W * RASTER_H);
  const som = maakSom(aantalLanden);
  const aantal = Math.max(1, Math.min(RASTER_H, stroken));
  for (let s = 0; s < aantal; s++) {
    if (gestopt?.()) return null;
    const y0 = Math.floor((s * RASTER_H) / aantal);
    const y1 = Math.floor(((s + 1) * RASTER_H) / aantal);
    berekenStrook(geo, eigenaar, schaduw, som, y0, y1);
    onVoortgang?.((s + 1) / aantal);
    if (s + 1 < aantal) await planStap();
  }
  if (gestopt?.()) return null;
  return rondRasterAf(geo, eigenaar, schaduw, som);
}

// ---------- Pad C: chunked hervatten met bitgelijke uitkomst ----------

// Speelt een opslag in rAF-plakken opnieuw af met exact dezelfde uitkomst en foutafhandeling als sim.laadOpslag.
export async function laadOpslagStappen(pack, opslag, opties = {}) {
  const {
    perStap = DAGEN_START,
    onVoortgang = null,
    planStap = standaardPlanStap,
    gestopt = null,
  } = opties;

  const einddag = Math.max(0, Number(opslag?.einddag) || 0);
  const state = sim.createGame(pack, opslag.instellingen);
  state.replay = Array.isArray(opslag.orders) ? opslag.orders.map((o) => ({ ...o })) : [];
  onVoortgang?.({ dag: state.dag, einddag, fractie: einddag > 0 ? 0 : 1 });

  let batch = Math.max(DAGEN_MIN, Math.min(DAGEN_MAX, perStap));
  let vorigTs = null;

  while (!state.uitkomst && state.dag < einddag) {
    if (gestopt?.()) return { state: null, ok: false, geannuleerd: true, reden: 'Laden afgebroken.' };
    let gedaan = 0;
    let vast = false;
    while (!state.uitkomst && state.dag < einddag && gedaan < batch) {
      const dag = state.dag;
      sim.stapDag(state);
      gedaan += 1;
      // Exact dezelfde stopvoorwaarde als sim.laadOpslag: openstaande gebeurtenis zonder keuze-order.
      if (state.dag === dag && !(state.replay.length && state.replay[0].dag <= state.dag)) {
        vast = true;
        break;
      }
    }
    const fractie = einddag > 0 ? Math.min(1, state.dag / einddag) : 1;
    onVoortgang?.({ dag: state.dag, einddag, fractie });
    if (vast || state.uitkomst || state.dag >= einddag) break;

    const ts = await planStap();
    if (typeof ts === 'number' && vorigTs != null) {
      const dt = ts - vorigTs;
      // Adaptieve batchgrootte op basis van rAF-tijdstempel: blijft soepel op iPhone én vlot op desktop.
      if (dt > 34 && batch > DAGEN_MIN) batch = Math.max(DAGEN_MIN, Math.floor(batch * 0.75));
      else if (dt > 0 && dt < 20 && batch < DAGEN_MAX) batch = Math.min(DAGEN_MAX, batch + 4);
    }
    if (typeof ts === 'number') vorigTs = ts;
  }

  if (gestopt?.()) return { state: null, ok: false, geannuleerd: true, reden: 'Laden afgebroken.' };

  // Orders op de laatste dag na de tick (exact gelijk aan voerReplayOrdersUit in sim.js).
  while (state.replay.length && state.replay[0].dag <= state.dag) {
    const o = state.replay.shift();
    const { dag, ...order } = o;
    sim.applyOrder(state, order);
    state.orders.push(o);
  }
  const over = state.replay.length;
  state.replay = null;
  onVoortgang?.({ dag: state.dag, einddag, fractie: 1 });
  if (over) return { state, ok: false, reden: `${over} orders konden niet worden afgespeeld.` };
  if (sim.vingerafdruk(state) !== opslag.controle) {
    return { state, ok: false, reden: 'De geladen toestand wijkt af van de opslag (andere engine- of packversie?).' };
  }
  return { state, ok: true };
}

// ---------- Pad D & race-safety: laadbeheer en rustige laadovergang ----------

// Beheert één actieve laadgeneratie (beschermt tegen dubbelklik-races) en de visuele laadsluier.
export function maakLaadBeheer(opties = {}) {
  const doc = 'doc' in opties ? opties.doc : (typeof document !== 'undefined' ? document : null);
  const wacht = opties.wacht ?? ((fn, ms) => setTimeout(fn, ms));
  const stopWacht = opties.stopWacht ?? ((id) => clearTimeout(id));

  let generatie = 0;
  let sluier = null;
  let sluitTimer = null;

  function nieuwSpoor() {
    generatie += 1;
    const id = generatie;
    return { id, actief: () => id === generatie };
  }

  function annuleer() {
    generatie += 1;
    verberg({ direct: true });
  }

  function zorgVoorSluier() {
    if (!doc?.createElement || !doc.body) return null;
    if (sluier) return sluier;
    const el = doc.createElement('div');
    el.id = 'inlaad-sluier';
    el.className = 'inlaad-sluier';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="inlaad-kaart">`
      + `<div class="inlaad-merk">MACHTSBALANS</div>`
      + `<div class="inlaad-titel" data-inlaad="titel">Spel voorbereiden…</div>`
      + `<div class="inlaad-balk" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">`
      + `<div class="inlaad-vulling" data-inlaad="vulling"></div></div>`
      + `<div class="inlaad-sub" data-inlaad="sub"></div>`
      + `</div>`;
    doc.body.append(el);
    sluier = el;
    return sluier;
  }

  function zetInhoud({ titel, sub, fractie } = {}) {
    const el = zorgVoorSluier();
    if (!el) return;
    if (sluitTimer != null) { stopWacht(sluitTimer); sluitTimer = null; }
    el.classList?.remove?.('inlaad-uit');
    const tEl = el.querySelector?.('[data-inlaad="titel"]');
    const sEl = el.querySelector?.('[data-inlaad="sub"]');
    const vEl = el.querySelector?.('[data-inlaad="vulling"]');
    const bEl = el.querySelector?.('.inlaad-balk');
    if (tEl && titel != null) tEl.textContent = String(titel);
    if (sEl && sub != null) sEl.textContent = String(sub);
    if (vEl && typeof fractie === 'number' && isFinite(fractie)) {
      const f = Math.max(0, Math.min(1, fractie));
      vEl.style.transform = `scaleX(${f.toFixed(3)})`;
      bEl?.setAttribute?.('aria-valuenow', String(Math.round(f * 100)));
    }
  }

  function toon(info = {}) {
    zetInhoud({ titel: info.titel ?? 'Wereld laden…', sub: info.sub ?? '', fractie: info.fractie ?? 0.08 });
  }

  function werkBij(info = {}) {
    if (!sluier) return;
    zetInhoud(info);
  }

  function verberg({ direct = false } = {}) {
    if (!sluier) return;
    if (sluitTimer != null) { stopWacht(sluitTimer); sluitTimer = null; }
    const el = sluier;
    const rustig = direct || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (rustig || !el.classList) {
      el.remove?.();
      sluier = null;
      return;
    }
    el.classList.add('inlaad-uit');
    sluitTimer = wacht(() => {
      sluitTimer = null;
      if (sluier === el) { el.remove?.(); sluier = null; }
    }, 200);
  }

  // Subtiele laad-skeleton voor #pack-lijst (bevat bewust GEEN [data-pack], zodat kijk.mjs wacht tot alle packs er zijn).
  function toonPackLaden(el, { klaar = 0, totaal = 0 } = {}) {
    if (!el) return;
    const tekst = totaal > 0 ? `Werelden inladen… ${klaar} van ${totaal}` : 'Werelden inladen…';
    const rijen = Math.max(3, Math.min(5, totaal || 4));
    const skelet = Array.from({ length: rijen }, () => '<div class="inlaad-skelet" aria-hidden="true"></div>').join('');
    el.innerHTML = `<div class="inlaad-pack-status" role="status"><span class="inlaad-stip" aria-hidden="true"></span><span>${esc(tekst)}</span></div>${skelet}`;
  }

  return {
    nieuwSpoor,
    annuleer,
    generatie: () => generatie,
    zichtbaar: () => !!sluier && !sluier.classList?.contains?.('inlaad-uit'),
    toon,
    werkBij,
    verberg,
    toonPackLaden,
  };
}
