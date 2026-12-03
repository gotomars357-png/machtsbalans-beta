// C18c + adaptief niveau: eerlijke, meebewegende machtsbalans voor wie voor of achter staat.
//
// Twee delen:
// - achterstand(state): puur en alleen-lezen. Hoe staat de speler ervoor tegenover het beste AI-blok, hoeveel dagen
//   tot een verlies, en welke dreigingen er zijn. Werkt altijd, ook zonder meegroeiend (de ?-knop van c18b leest het).
// - bijsturingTick(state): alleen met meegroeiend aan (speelstijl !== 'vast').
//   1. Tempo- en voorspronggevoelig wantrouwen & tegenwicht: wie ver voorstaat of razendsnel oprukt (AI of speler),
//      wekt wantrouwen bij zwevende landen; achtervolgende blokken krijgen tegenwicht-steun.
//   2. Symmetrische welvaartsaantrekking (welvaartTrek): een vreedzaam, stabiel en actief groeiend blok dat niet al
//      domineert, straalt langs handelsroutes aantrekkingskracht uit. Spanning of stilstand schakelen dit direct uit.
//   3. Symmetrische tech-koploperswrijving en kennisverspreiding (kennisDiffusie): koplopers ondervinden lichte
//      pionierswrijving; actief groeiende, stabiele achterlopers profiteren van begrensde diffusie.
//   4. Veerkracht: wapenrust na een zware klap, plus zachte demping van AI-oorlogszin bij aanhoudende achterstand.
//   5. Speelstijlen ('rustig', 'meegroeiend', 'scherp', 'vast'): instelbaar bij start én tijdens het spel via order
//      { type: 'speelstijl', stijl }, zonder state.instellingen te muteren (replays en opslagen blijven exact gelijk).
//
// Determinisme: geen toeval, geen klok, itereren op index. Een factor verandert een effect of een drempel, nooit het
// aantal trekkingen van nextRandom.

import { partij, partijSterkte, oorlogenVan } from './leger.js';
import { log } from './sim.js';
import { DEFAULT_MODEL } from './defaults.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// De waarden staan in defaults.js (DEFAULT_MODEL.meegroeiend); een pack kan ze overschrijven in economy/model.json
// onder "meegroeiend", ook per moeilijkheid en per speelstijl. Ontbreekt een waarde in het pack, dan geldt de standaard.
export const MEEGROEIEND_STANDAARD = DEFAULT_MODEL.meegroeiend;
export const SPEELSTIJL_IDS = [...Object.keys(MEEGROEIEND_STANDAARD.speelstijlen), 'vast'];

const STIJL_SCHAAL_VELDEN = new Set([
  'leider_rem', 'speler_rem', 'speler_rem_vanaf', 'steun_ai',
  'tech_rem', 'speler_tech_rem', 'tech_diffusie', 'welvaart_trek',
  'rust_oorlog', 'achter_oorlog',
]);

// Welke speelstijl geldt nu? state.instellingen blijft onveranderd (voor replays/opslagen); live wijzigingen staan in
// state.speelstijlActief. Zonder meegroeiend: 'vast' (oude saves en fixtures blijven bit-voor-bit gelijk).
export function actieveSpeelstijl(state) {
  if (state?.speelstijlActief && SPEELSTIJL_IDS.includes(state.speelstijlActief)) return state.speelstijlActief;
  if (state?.instellingen?.meegroeiend !== true) return 'vast';
  const s = state.instellingen.speelstijl;
  return s && s !== 'vast' && SPEELSTIJL_IDS.includes(s) ? s : 'meegroeiend';
}

export function speelstijlInfo(state, stijl = actieveSpeelstijl(state)) {
  if (stijl === 'vast') return { id: 'vast', naam: 'Uit (vaste regels)', uitleg: 'Geen dynamische bijsturing: elke wereld draait op vaste regels.' };
  const m = state?.pack?.model?.meegroeiend?.speelstijlen?.[stijl];
  const d = MEEGROEIEND_STANDAARD.speelstijlen?.[stijl] ?? MEEGROEIEND_STANDAARD.speelstijlen.meegroeiend;
  return { id: stijl, naam: m?.naam ?? d.naam, uitleg: m?.uitleg ?? d.uitleg };
}

// De keuzes voor het startscherm en het paneel: [{ id, naam, uitleg, actief }] in vaste volgorde, 'vast' laatst.
export function speelstijlLijst(state) {
  const nu = actieveSpeelstijl(state);
  return SPEELSTIJL_IDS.map((id) => ({ ...speelstijlInfo(state, id), actief: id === nu }));
}

// Uitleg voor het startscherm (nog zonder spelstand): uit de standaardwaarden.
export function speelstijlUitleg(id) {
  if (id === 'vast') return 'Geen dynamische bijsturing: elke wereld draait op vaste regels.';
  return (MEEGROEIEND_STANDAARD.speelstijlen[id] ?? MEEGROEIEND_STANDAARD.speelstijlen.meegroeiend).uitleg;
}

function stijlConfig(state) {
  const s = actieveSpeelstijl(state);
  if (s === 'vast' || s === 'meegroeiend') return null;
  const m = state?.pack?.model?.meegroeiend?.speelstijlen?.[s];
  const d = MEEGROEIEND_STANDAARD.speelstijlen?.[s];
  return m || d ? { ...(d || {}), ...(m || {}) } : null;
}

// Eén waarde: eerst het niveau van de moeilijkheid in het pack, dan het pack, dan het niveau standaard, dan standaard.
// Bij speelstijl 'rustig' of 'scherp' schaalt de stijl de daarvoor bedoelde velden netjes mee.
export function mgWaarde(state, k) {
  const m = state.pack.model.meegroeiend ?? {};
  const niv = state.instellingen.moeilijkheid ?? 'normaal';
  const basis = m[niv]?.[k] ?? m[k] ?? MEEGROEIEND_STANDAARD[niv]?.[k] ?? MEEGROEIEND_STANDAARD.normaal[k] ?? MEEGROEIEND_STANDAARD[k];
  if (typeof basis !== 'number') return basis;
  const st = stijlConfig(state);
  if (!st) return basis;
  if (k === 'steun_max' && typeof st.steun_schaal === 'number') {
    return +(1 + Math.max(0, basis - 1) * st.steun_schaal).toFixed(4);
  }
  if (STIJL_SCHAAL_VELDEN.has(k) && typeof st[k] === 'number') {
    const geschaald = basis * st[k];
    if (k === 'rust_oorlog' || k === 'achter_oorlog') return +clamp(geschaald, 0.1, 1).toFixed(4);
    if (k === 'speler_rem_vanaf') return +clamp(geschaald, 0.05, 0.4).toFixed(4);
    return +geschaald.toFixed(6);
  }
  return basis;
}

export const meegroeiendAan = (state) => actieveSpeelstijl(state) !== 'vast';

// Deterministische order om de speelstijl tijdens een potje te wisselen (zonder state.instellingen aan te raken).
export function stelSpeelstijlIn(state, afzenderIdx, stijl) {
  if (afzenderIdx !== state.speler) return { ok: false, reden: 'Alleen de speler kan de speelstijl aanpassen.' };
  if (typeof stijl !== 'string' || !SPEELSTIJL_IDS.includes(stijl)) {
    return { ok: false, reden: `Onbekende speelstijl '${stijl}'. Kies uit ${SPEELSTIJL_IDS.join(', ')}.` };
  }
  const oud = actieveSpeelstijl(state);
  state.speelstijlActief = stijl;
  if (stijl === 'vast' && state.bijsturing) {
    state.bijsturing.invloed = {};
    state.bijsturing.tech = {};
    state.bijsturing.balans = {};
    state.bijsturing.rust = null;
    state.bijsturing.spelerAchter = false;
    state.bijsturing.stijl = 'vast';
  }
  if (stijl !== oud) {
    const info = speelstijlInfo(state, stijl);
    log(state, `${LOG_MACHTSBALANS} speelstijl op ${info.naam.toLowerCase()} gezet.`, 'info', true);
  }
  return { ok: true, stijl };
}

// ---------- voortgang en achterstand (puur) ----------

// Voortgang per winroute van één blok (1 = drempel gehaald), zoals tools/marcelbot.mjs.
export function voortgangVan(state, blokId) {
  const b = state.blokken.find((x) => x.id === blokId);
  const V = state.pack.verhaal.overwinning || [];
  const uit = {};
  for (let i = 0; i < V.length; i++) {
    const o = V[i];
    if (o.type === 'aandeel_productie') uit[o.type] = b.aandeel / o.drempel;
    else if (o.type === 'aantal_landen') uit[o.type] = b.leden / o.drempel;
    else if (o.type === 'tech_factor') {
      let A = 1;
      for (let j = 0; j < state.landen.length; j++) { const c = state.landen[j]; if (c.blok === blokId && c.kern && c.A > A) A = c.A; }
      uit[o.type] = (A - 1) / (o.drempel - 1);
    }
  }
  return uit;
}

function beste(v) {
  let route = null;
  let w = 0;
  for (const k of Object.keys(v)) if (route == null || v[k] > w) { route = k; w = v[k]; }
  return { route, voortgang: Math.max(0, w) };
}

// Per blok de beste route, de leider en de voorsprong op het op een na beste blok.
export function standen(state) {
  const lijst = state.blokken.map((b) => {
    const v = voortgangVan(state, b.id);
    return { blok: b.id, ...beste(v), tech: Math.max(0, v.tech_factor ?? 0) };
  });
  let leider = null;
  let tweede = null;
  for (let i = 0; i < lijst.length; i++) {
    const x = lijst[i];
    if (!leider || x.voortgang > leider.voortgang) { tweede = leider; leider = x; } else if (!tweede || x.voortgang > tweede.voortgang) tweede = x;
  }
  return { lijst, leider, voorsprong: leider && tweede ? leider.voortgang - tweede.voortgang : 0 };
}

// Hoeveel dagen tot blok b een route haalt (null = niet te zeggen of niet voor het einde van de tijdlijn).
function dagenTot(state, blokId, route, p, trend) {
  const o = (state.pack.verhaal.overwinning || []).find((x) => x.type === route);
  if (!o) return null;
  const vanaf = Math.max(0, (o.min_dag ?? 300) - state.dag);
  if (route === 'aandeel_productie') {
    const teller = state.overwinningTellers[`${route}|${blokId}`] || 0;
    const duur = o.duur_dagen ?? 1;
    if (teller > 0) return Math.max(vanaf, duur - teller);
    if (p >= 1) return Math.max(vanaf, duur);
    if (!(trend > 0)) return null;
    return Math.max(vanaf, Math.ceil((1 - p) / trend) + duur);
  }
  if (p >= 1) return vanaf;
  if (!(trend > 0)) return null;
  return Math.max(vanaf, Math.ceil((1 - p) / trend));
}

// Voortgang uit een geschiedenisregel (vg wordt elke 5 dagen bewaard; oudere regels hebben alleen aandelen).
function vgUit(h, blokId) {
  return h?.vg?.[blokId] ?? null;
}

// Voortgang per dag over de laatste trend_dagen, per route (uit state.geschiedenis[].vg).
function trends(state, blokId, nu) {
  const g = state.geschiedenis;
  const T = mgWaarde(state, 'trend_dagen');
  let oud = null;
  for (let i = g.length - 1; i >= 0; i--) {
    if (state.dag - g[i].dag > T) break;
    if (vgUit(g[i], blokId)) oud = g[i];
  }
  const uit = {};
  if (!oud || oud.dag >= state.dag) return uit;
  const v = vgUit(oud, blokId);
  const routes = Object.keys(nu);
  for (let i = 0; i < routes.length; i++) uit[routes[i]] = (nu[routes[i]] - (v[i] ?? 0)) / (state.dag - oud.dag);
  return uit;
}

// Hoeveel steeg de beste voortgang van een blok over de laatste trend_dagen? (puur, uit geschiedenis[].vg)
function opmarsVan(state, blokId, huidigeVoortgang) {
  const g = state.geschiedenis;
  const T = mgWaarde(state, 'trend_dagen');
  let oud = null;
  for (let i = g.length - 1; i >= 0; i--) {
    if (state.dag - g[i].dag > T) break;
    if (vgUit(g[i], blokId)) oud = g[i];
  }
  if (!oud || oud.dag >= state.dag) return 0;
  const v = vgUit(oud, blokId);
  let maxOud = 0;
  for (let i = 0; i < v.length; i++) if (v[i] > maxOud) maxOud = v[i];
  return Math.max(0, huidigeVoortgang - maxOud);
}

// Vaste volgorde van de routes in vg: die van verhaal.overwinning.
export function vgRij(state, blokId) {
  const v = voortgangVan(state, blokId);
  return Object.keys(v).map((k) => +v[k].toFixed(4));
}

export function achterstand(state) {
  const sb = state.spelerBlok;
  const c = state.landen[state.speler];
  const st = standen(state);
  const spelerSt = st.lijst.find((x) => x.blok === sb);
  let besteAI = null;
  for (let i = 0; i < st.lijst.length; i++) {
    const x = st.lijst[i];
    if (x.blok === sb) continue;
    if (!besteAI || x.voortgang > besteAI.voortgang) besteAI = x;
  }
  const verschil = besteAI ? besteAI.voortgang - spelerSt.voortgang : 0;

  // Dagen tot verlies: de vroegste route van een AI-blok (lopende teller, anders de trend).
  let dagenTotVerlies = null;
  let wie = null;
  const dreigingen = [];
  for (let i = 0; i < state.blokken.length; i++) {
    const b = state.blokken[i];
    if (b.id === sb) continue;
    const v = voortgangVan(state, b.id);
    const tr = trends(state, b.id, v);
    for (const route of Object.keys(v)) {
      const d = dagenTot(state, b.id, route, v[route], tr[route]);
      if (d == null) continue;
      // zeker: de drempel is al gehaald (een lopende teller of wachten op min_dag); anders is het een schatting uit de trend
      const zeker = v[route] >= 1 || (state.overwinningTellers[`${route}|${b.id}`] || 0) > 0;
      if (dagenTotVerlies == null || d < dagenTotVerlies) { dagenTotVerlies = d; wie = { blok: b.id, route, zeker }; }
    }
  }
  // Het einde van de tijdlijn telt ook: dan wint het grootste aandeel.
  const V = state.pack.verhaal;
  const rest = (V.dag_limiet ?? Infinity) - state.dag;
  if (isFinite(rest)) {
    let top = null;
    for (let i = 0; i < state.blokken.length; i++) if (!top || state.blokken[i].aandeel > top.aandeel) top = state.blokken[i];
    if (top && top.id !== sb && (dagenTotVerlies == null || rest < dagenTotVerlies)) { dagenTotVerlies = Math.max(0, rest); wie = { blok: top.id, route: 'dag_limiet', zeker: true }; }
  }
  const G = mgWaarde(state, 'gevaar_dagen');
  if (dagenTotVerlies != null && wie) dreigingen.push({ soort: 'winroute', blok: wie.blok, route: wie.route, dagen: dagenTotVerlies, zeker: wie.zeker, gevaar: dagenTotVerlies <= G });

  // Dreigingen thuis: onrust na een revolutie, een verloren oorlog, een belegerde hoofdstad.
  if ((c.revoluties ?? 0) >= 1 && c.stab < mgWaarde(state, 'gevaar_stab')) dreigingen.push({ soort: 'onrust', stab: c.stab, gevaar: true });
  const p = partij(state, c);
  const oorlogen = oorlogenVan(state, c);
  for (let i = 0; i < oorlogen.length; i++) {
    const o = oorlogen[i];
    const ander = o.a === p ? o.b : o.a;
    const verhouding = partijSterkte(state, p) / Math.max(1, partijSterkte(state, ander));
    if (verhouding < mgWaarde(state, 'gevaar_oorlog')) dreigingen.push({ soort: 'oorlog', tegen: ander, verhouding: +verhouding.toFixed(2), gevaar: true });
  }
  const h = state.pack.geo.hoofdstad[state.speler];
  for (let i = 0; i < state.eenheden.length; i++) {
    const u = state.eenheden[i];
    if (u.t !== h || u.land === state.speler) continue;
    if (oorlogen.some((o) => o.a === partij(state, state.landen[u.land]) || o.b === partij(state, state.landen[u.land]))) { dreigingen.push({ soort: 'beleg', door: u.land, gevaar: true }); break; }
  }

  // Ernst.
  let ernst = 'gelijk';
  if (dreigingen.some((d) => d.gevaar)) ernst = 'gevaar';
  else if (verschil >= mgWaarde(state, 'achter_drempel') && achterLang(state, sb, besteAI)) ernst = 'achter';
  else if (-verschil >= mgWaarde(state, 'achter_drempel')) ernst = 'voor';
  return {
    speler: { voortgang: +spelerSt.voortgang.toFixed(3), route: spelerSt.route },
    besteAI: besteAI ? { blok: besteAI.blok, voortgang: +besteAI.voortgang.toFixed(3), route: besteAI.route } : null,
    verschil: +verschil.toFixed(3), dagenTotVerlies, dreigingen, ernst,
  };
}

// Stond de beste AI de laatste achter_dagen steeds minstens achter_drempel voor? (uit de geschiedenis per 5 dagen)
function achterLang(state, sb, besteAI) {
  const D = mgWaarde(state, 'achter_dagen');
  const drempel = mgWaarde(state, 'achter_drempel');
  const g = state.geschiedenis;
  let gezien = 0;
  for (let i = g.length - 1; i >= 0 && state.dag - g[i].dag <= D; i--) {
    const vg = g[i].vg;
    if (!vg) return true; // oude geschiedenis zonder voortgang: dan alleen de stand van nu
    let ai = 0;
    for (const id of Object.keys(vg)) if (id !== sb) ai = Math.max(ai, ...vg[id]);
    if (ai - Math.max(0, ...vg[sb]) < drempel) return false;
    gezien++;
  }
  return gezien > 0 || D <= 0;
}

// ---------- startproductie (puur) ----------

// De productie waarmee een land begon (createGame bewaart hem); oudere standen zonder dat veld krijgen een schatting.
function startYVan(state, landIdx) {
  const v = state.startYs?.[landIdx];
  if (v > 0) return v;
  return Math.max(1, state.landen[landIdx]?.Yhist?.[0] ?? state.landen[landIdx]?.Y ?? 1);
}

// ---------- bijsturing (alleen met meegroeiend) ----------

// De factor op invloed, techgroei of oorlogszin tegen de speler. Altijd 1 zonder meegroeiend.
export function bijsturingFactor(state, blokId, soort = 'invloed') {
  if (!meegroeiendAan(state)) return 1;
  const b = state.bijsturing;
  if (!b) return 1;
  if (soort === 'invloed') return b.invloed[blokId] ?? 1;
  if (soort === 'tech') return b.tech?.[blokId] ?? 1;
  if (soort === 'oorlog') {
    if (b.rust && b.rust.tot > state.dag) return mgWaarde(state, 'rust_oorlog');
    if (b.spelerAchter) return mgWaarde(state, 'achter_oorlog');
    return 1;
  }
  return 1;
}

// Symmetrische kennisverspreiding: actief groeiende, stabiele landen die achterlopen op de techleider profiteren van
// begrensde diffusie langs de wereldeconomie. Stilstand (niets-bot) of instabiliteit leveren 0 op.
export function kennisDiffusie(state, c) {
  if (!meegroeiendAan(state) || !state.ontgrendeld.has('invloed')) return 0;
  const maxA = state.bijsturing?.maxA ?? 1;
  const gat = maxA - c.A;
  if (!(gat > 0.03)) return 0;
  const basis = mgWaarde(state, 'tech_diffusie');
  if (!(basis > 0)) return 0;
  const stabMin = mgWaarde(state, 'tech_diffusie_stab');
  const stabF = clamp((c.stab - stabMin) / 25, 0, 1);
  if (!(stabF > 0)) return 0;
  const groeiMin = mgWaarde(state, 'tech_diffusie_groei');
  const groei = c.Y / startYVan(state, c.idx);
  const actief = clamp((groei - groeiMin) / 0.55, 0, 1);
  if (!(actief > 0)) return 0;
  return (gat / Math.max(1, c.A)) * basis * actief * stabF;
}

// Symmetrische welvaartsaantrekking: een vreedzaam (lage spanning), stabiel, aantoonbaar groeiend blok dat niet zelf
// domineert, straalt langs handelsroutes zachte aantrekkingskracht uit op zwevende buren. Tegenzet: spanning/oorlog
// schakelt dit uit; zonder economische groei (niets-bot) is de opbrengst 0.
export function welvaartTrek(state, c, blokId, heeftBuurInBlok = false) {
  if (!meegroeiendAan(state) || !state.ontgrendeld.has('invloed') || c.vast) return 0;
  const basis = mgWaarde(state, 'welvaart_trek');
  if (!(basis > 0)) return 0;
  const blok = state.blokken.find((x) => x.id === blokId);
  if (!blok || blok.leider < 0) return 0;
  const leider = state.landen[blok.leider];
  if (!leider) return 0;
  const spanMax = Math.max(1, mgWaarde(state, 'welvaart_spanning'));
  const vrede = clamp(1 - blok.spanning / spanMax, 0, 1) * (oorlogenVan(state, leider).length ? 0.25 : 1);
  if (!(vrede > 0)) return 0;
  const stabMin = mgWaarde(state, 'welvaart_stab');
  const stabF = clamp((leider.stab - stabMin) / 25, 0, 1);
  if (!(stabF > 0)) return 0;
  const groeiMin = mgWaarde(state, 'welvaart_groei');
  const groei = leider.Y / startYVan(state, leider.idx);
  const groeiF = clamp((groei - groeiMin) / 0.85, 0, 1);
  if (!(groeiF > 0)) return 0;
  // Economische uitstraling weegt ook de relatieve omvang van de economie t.o.v. de andere blokleiders (Pijler 1).
  let somY = 0;
  let telY = 0;
  for (let i = 0; i < state.blokken.length; i++) {
    const li = state.blokken[i].leider;
    if (li >= 0) { somY += state.landen[li].Y; telY++; }
  }
  const gemY = telY > 0 ? somY / telY : leider.Y;
  const omvangF = clamp(leider.Y / Math.max(1, gemY * 0.9), 0.35, 1.15);
  const balans = state.bijsturing?.balans?.[blokId] ?? 1;
  if (!(balans > 0)) return 0;
  const invF = bijsturingFactor(state, blokId, 'invloed');
  // Zachte aantrekkingskracht geldt waar een blok niet al actief lobbyt (hoge moeheid = actieve druk, geen zachte trek).
  const zachtF = 1 / (1 + 2.5 * (c.moeheid?.[blokId] || 0));
  const geoF = heeftBuurInBlok ? 1 : c.alignment === blokId ? 0.5 : 0.35;
  return basis * vrede * stabF * groeiF * omvangF * balans * invF * zachtF * geoF;
}

function blokNaam(state, id) {
  return state.blokken.find((b) => b.id === id)?.naam ?? id;
}

function procent(f) {
  const p = Math.round((f - 1) * 100);
  return `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)}%`;
}

// Tekst voor het overwinningspaneel en de krant (ook gebruikt door main.js). Kort (< 110 tekens).
export function bijsturingTekst(state, blokId) {
  const f = bijsturingFactor(state, blokId, 'invloed');
  const tf = bijsturingFactor(state, blokId, 'tech');
  const drempel = mgWaarde(state, 'melding_aan');
  const eigen = blokId === state.spelerBlok;
  const techExtra = tf <= 1 - drempel ? `, ${procent(tf)} tech` : '';
  if (f < 1) return eigen ? `Je buren worden nerveus: zwevende landen houden afstand (${procent(f)} invloed${techExtra})` : `de zwevende landen wantrouwen ${blokNaam(state, blokId)} (${procent(f)} invloed${techExtra})`;
  if (f > 1) return eigen ? `De zwevende landen zoeken een tegenwicht bij jou (${procent(f)} invloed)` : `de zwevende landen zoeken tegenwicht bij ${blokNaam(state, blokId)} (${procent(f)} invloed)`;
  if (tf <= 1 - drempel) return eigen ? `Koploperswrijving remt je voorsprong (${procent(tf)} tech)` : `koploperswrijving remt ${blokNaam(state, blokId)} (${procent(tf)} tech)`;
  return null;
}

export const LOG_MACHTSBALANS = 'Machtsbalans:'; // de krant herkent hieraan een kop (src/ui/krant.js)

export function bijsturingTick(state) {
  if (!meegroeiendAan(state)) return;
  const b = (state.bijsturing ??= {
    invloed: {}, tech: {}, balans: {}, rust: null, laatsteRust: null, gemeld: {},
    maxA: 1, spelerAchter: false, stijl: actieveSpeelstijl(state), tel: { spelerGeremd: 0, rusten: 0 },
  });
  b.tech ??= {};
  b.balans ??= {};
  b.stijl = actieveSpeelstijl(state);

  // Hoogste technologiefactor onder kernlanden, voor symmetrische kennisverspreiding.
  let maxA = 1;
  for (let i = 0; i < state.landen.length; i++) {
    const c = state.landen[i];
    if (c.kern && c.A > maxA) maxA = c.A;
  }
  b.maxA = maxA;

  const st = standen(state);
  const stap = mgWaarde(state, 'stap_per_dag');
  const vanaf = mgWaarde(state, 'rem_vanaf');
  const remMin = mgWaarde(state, 'rem_min');
  const steunVanaf = mgWaarde(state, 'steun_vanaf');
  const steunMax = mgWaarde(state, 'steun_max');
  const steunAi = mgWaarde(state, 'steun_ai');
  const helling = mgWaarde(state, 'steun_helling');
  const aan = mgWaarde(state, 'melding_aan');
  const uit = mgWaarde(state, 'melding_uit');
  const tempoDrempel = mgWaarde(state, 'tempo_drempel');
  const tempoGewicht = mgWaarde(state, 'tempo_gewicht');
  const techRemVanaf = mgWaarde(state, 'tech_rem_vanaf');
  const techRemMin = mgWaarde(state, 'tech_rem_min');
  const techSteunMax = mgWaarde(state, 'tech_steun_max');

  // Opmars-tempo (stijging in voortgang over trend_dagen) en tech-koppositie per blok.
  const opmars = {};
  let maxTech = 0;
  let tweedeTech = 0;
  for (let i = 0; i < st.lijst.length; i++) {
    const x = st.lijst[i];
    opmars[x.blok] = opmarsVan(state, x.blok, x.voortgang);
    if (x.tech > maxTech) { tweedeTech = maxTech; maxTech = x.tech; } else if (x.tech > tweedeTech) tweedeTech = x.tech;
  }
  const leiderTempo = st.leider ? Math.max(0, (opmars[st.leider.blok] ?? 0) - tempoDrempel) * tempoGewicht : 0;
  const effVoorsprong = Math.max(0, st.voorsprong) + leiderTempo;

  // Aanhoudende achterstand van de speler (voor zachte demping van AI-oorlogszin buiten wapenrust).
  const spelerSt = st.lijst.find((x) => x.blok === state.spelerBlok);
  const besteAI = st.lijst.reduce((top, x) => (x.blok === state.spelerBlok ? top : !top || x.voortgang > top.voortgang ? x : top), null);
  const spelerGat = besteAI && spelerSt ? besteAI.voortgang - spelerSt.voortgang : 0;
  b.spelerAchter = spelerGat >= mgWaarde(state, 'achter_drempel') && achterLang(state, state.spelerBlok, besteAI);

  const invloedVrij = state.ontgrendeld.has('invloed');
  if (!invloedVrij) { zwareKlap(state, b); return; }

  for (let i = 0; i < st.lijst.length; i++) {
    const x = st.lijst[i];
    const eigen = x.blok === state.spelerBlok;

    // 1. Symmetrische tech-factor (vanaf de invloedfase, samen met de rest van de machtsbalans).
    const techLead = x.tech >= maxTech && maxTech > 0 ? maxTech - tweedeTech : 0;
    const effTechLead = Math.max(techLead, x === st.leider ? effVoorsprong * 0.7 : 0);
    let doelTech = 1;
    if (effTechLead > techRemVanaf) {
      const tRem = eigen ? mgWaarde(state, 'speler_tech_rem') : mgWaarde(state, 'tech_rem');
      doelTech = clamp(1 - tRem * (effTechLead - techRemVanaf), techRemMin, 1);
    } else if (maxTech - x.tech > steunVanaf) {
      const sSchaal = eigen ? 1 : steunAi;
      const tMax = Math.max(1, 1 + Math.max(0, techSteunMax - 1) * sSchaal);
      doelTech = clamp(1 + 0.6 * sSchaal * (maxTech - x.tech - steunVanaf), 1, tMax);
    }
    const oudTech = b.tech[x.blok] ?? 1;
    const nieuwTech = +clamp(doelTech, oudTech - stap, oudTech + stap).toFixed(4);
    if (nieuwTech === 1) delete b.tech[x.blok]; else b.tech[x.blok] = nieuwTech;

    // 2. Balansfactor voor welvaartsaantrekking (symmetrisch: een koploper verliest uitstraling; een achtervolger die
    //    vreedzaam groeit bouwt geleidelijk tegenwicht-aantrekkingskracht op zodra een rivaal uitloopt).
    if (x === st.leider && effVoorsprong > 0.04) {
      b.balans[x.blok] = +clamp(0.5 - (effVoorsprong - 0.04) * 3.0, 0, 0.5).toFixed(4);
    } else if (st.leider) {
      b.balans[x.blok] = +clamp(0.45 + Math.max(0, st.leider.voortgang - x.voortgang) * 5.0, 0.45, 1.65).toFixed(4);
    } else {
      b.balans[x.blok] = 0.5;
    }

    // 3. Invloedsfactor (vanaf de invloedfase): wantrouwen tegen koploper of snelle stijger; tegenwicht-steun voor
    //    achtervolgers (speler én rivaliserende blokken).
    let doel = 1;
    const drempel = eigen ? mgWaarde(state, 'speler_rem_vanaf') ?? vanaf : vanaf;
    if (x === st.leider && effVoorsprong > drempel) {
      const rem = eigen ? mgWaarde(state, 'speler_rem') : mgWaarde(state, 'leider_rem');
      doel = clamp(1 - rem * (effVoorsprong - drempel), remMin, 1);
    } else if (st.leider) {
      const achter = (st.leider.voortgang - x.voortgang) + leiderTempo * 0.6;
      if (achter > steunVanaf) {
        if (eigen) {
          doel = clamp(1 + helling * (achter - steunVanaf), 1, Math.max(1, steunMax));
        } else if (steunAi > 0) {
          const aiMax = clamp(1 + Math.max(0, steunMax - 1) * steunAi, 1, Math.max(1, steunMax));
          doel = clamp(1 + helling * steunAi * (achter - steunVanaf), 1, aiMax);
        }
      }
    }
    const oud = b.invloed[x.blok] ?? 1;
    const nieuw = +clamp(doel, oud - stap, oud + stap).toFixed(4);
    if (nieuw === 1) delete b.invloed[x.blok]; else b.invloed[x.blok] = nieuw;

    // Melden bij aanslaan en loslaten, nooit elke dag.
    const was = b.gemeld[x.blok] ?? 0; // -1 geremd, 1 gesteund, 0 niets
    let wordt = was;
    if (was === 0 && nieuw <= 1 - aan) wordt = -1;
    else if (was === 0 && nieuw >= 1 + aan) wordt = 1;
    else if (was !== 0 && Math.abs(nieuw - 1) <= uit) wordt = 0;
    if (wordt !== was) {
      if (wordt === 0) delete b.gemeld[x.blok]; else b.gemeld[x.blok] = wordt;
      meldWissel(state, x.blok, was, wordt);
    }
    if (eigen && nieuw < 1) b.tel.spelerGeremd++;
  }
  zwareKlap(state, b);
}

function meldWissel(state, blokId, was, wordt) {
  const eigen = blokId === state.spelerBlok;
  const naam = blokNaam(state, blokId);
  let tekst = null;
  let soort = 'info';
  if (wordt === -1) { tekst = eigen ? `${LOG_MACHTSBALANS} je buren worden nerveus. De zwevende landen houden afstand.` : `${LOG_MACHTSBALANS} de zwevende landen vinden ${naam} te machtig.`; soort = eigen ? 'slecht' : 'goed'; }
  else if (wordt === 1 && eigen) { tekst = `${LOG_MACHTSBALANS} de zwevende landen zoeken een tegenwicht. Ze luisteren beter naar jou.`; soort = 'goed'; }
  else if (wordt === 0 && was === -1) tekst = eigen ? `${LOG_MACHTSBALANS} de zwevende landen vertrouwen je weer.` : `${LOG_MACHTSBALANS} de zwevende landen vertrouwen ${naam} weer.`;
  if (!tekst) return; // steun voor een AI-blok en het loslaten van steun melden we niet als losse logregel
  log(state, tekst, soort, true);
}

// Een zware klap: gebied in je kern verloren, een revolutie of staatsgreep, of een kwart van je productie kwijt.
function zwareKlap(state, b) {
  const c = state.landen[state.speler];
  const k = (b.klap ??= { tegels: state.landTegels[state.speler].length, revoluties: c.revoluties ?? 0, regime: c.regime });
  let reden = null;
  const tegels = state.landTegels[state.speler].length;
  if (tegels < k.tegels) reden = 'het verlies van je gebied';
  else if ((c.revoluties ?? 0) > k.revoluties) reden = 'de revolutie';
  else if (c.regime !== k.regime && (c.revoluties ?? 0) === k.revoluties) reden = null; // een hervorming is geen klap
  else if (laatsteStaatsgreep(state)) reden = 'de staatsgreep';
  else {
    const D = mgWaarde(state, 'rust_y_dagen');
    let max = c.Y;
    const g = state.geschiedenis;
    for (let i = g.length - 1; i >= 0 && state.dag - g[i].dag <= D; i--) if (g[i].Y > max) max = g[i].Y;
    if (max > 0 && c.Y < max * (1 - mgWaarde(state, 'rust_y_verlies'))) reden = 'de zware economische klap';
  }
  k.tegels = tegels;
  k.revoluties = c.revoluties ?? 0;
  k.regime = c.regime;
  if (!reden) return;
  if (b.rust && b.rust.tot > state.dag) return;
  if (b.laatsteRust != null && state.dag - b.laatsteRust < mgWaarde(state, 'rust_interval')) return;
  // Niet als de speler voorstaat.
  const st = standen(state);
  if (st.leider?.blok === state.spelerBlok && st.voorsprong > 0) return;
  // De rivaal: de vijand in een lopende oorlog, anders het sterkste AI-blok.
  const p = partij(state, c);
  const oorlog = oorlogenVan(state, c)[0];
  let rivaal = oorlog ? (oorlog.a === p ? oorlog.b : oorlog.a) : null;
  if (!rivaal) {
    let top = null;
    for (let i = 0; i < st.lijst.length; i++) if (st.lijst[i].blok !== state.spelerBlok && (!top || st.lijst[i].voortgang > top.voortgang)) top = st.lijst[i];
    rivaal = top?.blok ?? null;
  }
  const rivaalNaam = rivaal?.startsWith('land:') ? state.landen[+rivaal.slice(5)].naam : blokNaam(state, rivaal);
  b.rust = { van: state.dag, tot: state.dag + mgWaarde(state, 'rust_dagen'), reden, rivaal };
  b.laatsteRust = state.dag;
  b.tel.rusten++;
  log(state, `${LOG_MACHTSBALANS} na ${reden} houdt ${rivaalNaam} zich even koest.`, 'goed', true);
}

// Een staatsgreep bij de speler staat vandaag in het logboek (regimes.js meldt hem zo).
function laatsteStaatsgreep(state) {
  for (let i = state.log.length - 1; i >= 0 && state.log[i].dag === state.dag; i--) if (state.log[i].tekst.startsWith('Staatsgreep: ')) return true;
  return false;
}

// Achtervoegsel voor de vingerafdruk: leeg zonder meegroeiend (en zonder live speelstijlwissel).
export function bijsturingAfdruk(state) {
  const actief = meegroeiendAan(state);
  const gewisseld = state.speelstijlActief != null;
  if (!actief && !gewisseld) return '';
  const b = state.bijsturing;
  const stijl = actieveSpeelstijl(state);
  const stTag = stijl !== 'meegroeiend' ? `:${stijl}` : '';
  if (!b) return `#mg${stTag}`;
  const f = Object.keys(b.invloed).sort().map((k) => `${k}=${b.invloed[k].toFixed(3)}`).join(',');
  const t = Object.keys(b.tech || {}).sort().map((k) => `${k}=${b.tech[k].toFixed(3)}`).join(',');
  return `#mg${stTag}${f}${t ? `~t${t}` : ''}${b.rust ? `@${b.rust.van}-${b.rust.tot}` : ''}`;
}

// ---------- voor de weergave (leest alleen) ----------

// Eén regel voor het overwinningspaneel: de actieve bijsturing, een wapenrust en een aftelling. null als er niets is.
export function machtsbalansRegel(state) {
  const delen = [];
  if (meegroeiendAan(state) && state.bijsturing) {
    const drempel = mgWaarde(state, 'melding_aan'); // kleine factoren (een paar procent) laten we weg
    for (let i = 0; i < state.blokken.length; i++) {
      const id = state.blokken[i].id;
      const invAfw = Math.abs(bijsturingFactor(state, id, 'invloed') - 1);
      const techAfw = Math.abs(bijsturingFactor(state, id, 'tech') - 1);
      if (invAfw < drempel && techAfw < drempel) continue;
      const t = bijsturingTekst(state, id);
      if (t) delen.push(t);
    }
    const r = state.bijsturing.rust;
    if (r && r.tot > state.dag) delen.push(`wapenrust na ${r.reden}, nog ${r.tot - state.dag} dagen`);
  }
  const a = achterstand(state);
  const w = a.dreigingen.find((d) => d.soort === 'winroute');
  // Een lopende teller telt precies af. Een schatting uit de trend springt mee met de stand: die tonen we pas dichtbij
  // (binnen gevaar_dagen) en afgerond op 10 dagen, met "ongeveer".
  const G = mgWaarde(state, 'gevaar_dagen');
  let aftel = null;
  if (w && w.route !== 'dag_limiet' && w.zeker && w.dagen <= 2 * G) aftel = `${blokNaam(state, w.blok)} wint over ${w.dagen} dagen`;
  else if (w && w.route !== 'dag_limiet' && !w.zeker && w.dagen <= G) aftel = `${blokNaam(state, w.blok)} wint over ongeveer ${Math.max(10, Math.round(w.dagen / 10) * 10)} dagen`;
  if (!delen.length && !aftel) return null;
  const zin = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const stijl = actieveSpeelstijl(state);
  const stijlLabel = stijl !== 'meegroeiend' && stijl !== 'vast' ? ` (${speelstijlInfo(state, stijl).naam.toLowerCase()})` : '';
  return [delen.length ? `Machtsbalans${stijlLabel}: ${delen.join('; ')}.` : null, aftel ? `${zin(aftel)}.` : null].filter(Boolean).join(' ');
}

// Wat er sinds de vorige keer wisselde (aanslaan, loslaten, wapenrust), voor de gebeurtenis 'bijsturing' op window.
// geheugen is een leeg object dat de weergave bewaart.
export function bijsturingWissels(state, geheugen) {
  // Een nieuw of geladen potje: begin opnieuw, anders lijkt het verschil met het vorige potje een wissel.
  if (geheugen.state !== state) { geheugen.state = state; geheugen.gemeld = {}; geheugen.rustVan = null; }
  const b = state.bijsturing;
  if (!b) return [];
  const uit = [];
  const oud = geheugen.gemeld ?? {};
  for (let i = 0; i < state.blokken.length; i++) {
    const id = state.blokken[i].id;
    const nu = b.gemeld[id] ?? 0;
    if ((oud[id] ?? 0) !== nu) uit.push({ blok: id, factor: bijsturingFactor(state, id), reden: nu < 0 ? 'te machtig' : nu > 0 ? 'tegenwicht' : 'los' });
  }
  if (b.rust && b.rust.van !== geheugen.rustVan) uit.push({ blok: state.spelerBlok, factor: bijsturingFactor(state, state.spelerBlok, 'oorlog'), reden: 'wapenrust' });
  geheugen.gemeld = { ...b.gemeld };
  geheugen.rustVan = b.rust?.van ?? geheugen.rustVan ?? null;
  return uit;
}
