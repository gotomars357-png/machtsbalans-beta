// Korte, herspeelbare scenario-uitdagingen (C21).
// Volledig deterministisch (alleen zuivere rekenlogica en geindexeerde lussen) en data-gedreven.
// Zonder state.instellingen.scenario voert deze module niets uit en blijft een gewoon potje bit-voor-bit gelijk.

import { herbereken, log } from './sim.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const komma = (v, d = 2) => v.toFixed(d).replace('.', ',');

export const SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'eilandrace',
    naam: 'Eilandrace',
    icoon: '⛵',
    wereld: 'archipel',
    wereldNaam: 'De Archipel',
    land: 'solaris',
    landNaam: 'Solaris',
    seed: 2101,
    duur: 280,
    moeilijkheid: 'normaal',
    samenvatting: 'Sticht 3 eilandkolonies, breid je havens uit en laat je handel en productie stevig groeien vóór dag 280.',
    doelKort: '3 kolonies · 2 havens · productie ×1,55',
    startUitleg: 'Solaris start met +80 kapitaal aan de Binnenzee; Vanderland en Caldera krijgen elk +60 kapitaal voor de race.',
    medailleTekst: Object.freeze({
      brons: 'Doel gehaald binnen 280 dagen',
      zilver: 'Op of vóór dag 210',
      goud: 'Op of vóór dag 165 én zonder oorlog',
    }),
    regels: Object.freeze({
      kolonies: 3,
      havens: 2,
      productieX: 1.55,
      zilverDag: 210,
      goudDag: 165,
      goudZonderOorlog: true,
    }),
  }),
  Object.freeze({
    id: 'energieschok',
    naam: 'Energieschok & herstel',
    icoon: '⚡',
    wereld: 'drie-zeeen',
    wereldNaam: 'De Drie Zeeën',
    land: 'lumeria',
    landNaam: 'Lumeria',
    seed: 2102,
    duur: 220,
    moeilijkheid: 'normaal',
    samenvatting: 'Een uitgevallen centrale en lege buffers zetten je economie klem. Herstel de balans, groei door en voltooi een landelijke doorbraak.',
    doelKort: 'Balans positief · productie ×1,60 · 1 doorbraak',
    startUitleg: 'Eén centrale ligt 45 dagen stil; krappe voorraden (energie 18, grondstoffen 32, kapitaal 220) en stabiliteit 52.',
    medailleTekst: Object.freeze({
      brons: 'Doel gehaald binnen 220 dagen',
      zilver: 'Op of vóór dag 165 én stabiliteit ≥ 60',
      goud: 'Op of vóór dag 130 én stabiliteit ≥ 68',
    }),
    regels: Object.freeze({
      productieX: 1.6,
      doorbraken: 1,
      zilverDag: 165,
      zilverStab: 60,
      goudDag: 130,
      goudStab: 68,
    }),
  }),
  Object.freeze({
    id: 'stille-diplomatie',
    naam: 'Stille diplomatie',
    icoon: '🕊',
    wereld: 'drie-zeeen',
    wereldNaam: 'De Drie Zeeën',
    land: 'valdoria',
    landNaam: 'Valdoria',
    seed: 2103,
    duur: 300,
    moeilijkheid: 'normaal',
    samenvatting: 'Breid het Noordelijk Verbond uit tot minstens 5 landen via handel, hefbomen en media — zonder ooit zelf oorlog te verklaren.',
    doelKort: '≥ 5 landen in je blok · geen eigen oorlogsverklaring',
    startUitleg: 'Valdoria krijgt +100 kapitaal, maar drie zwevende buurlanden leunen sterker naar rivaliserende blokken.',
    medailleTekst: Object.freeze({
      brons: '≥ 5 landen binnen 300 d (geen oorlog verklaard)',
      zilver: 'Op of vóór dag 250',
      goud: 'Op of vóór dag 205 én nul oorlogen in totaal',
    }),
    regels: Object.freeze({
      blokLeden: 5,
      verbiedEigenOorlog: true,
      zilverDag: 250,
      goudDag: 205,
      goudZonderOorlog: true,
    }),
  }),
  Object.freeze({
    id: 'koude-druk',
    naam: 'Koude druk',
    icoon: '🛰',
    wereld: 'koude-front',
    wereldNaam: 'Koude Front 1962',
    land: 'arden',
    landNaam: 'Arden',
    seed: 2104,
    duur: 260,
    moeilijkheid: 'moeilijk',
    samenvatting: 'Hoge blokspanning, buitenlandse media en complotdruk bedreigen het thuisfront. Houd Arden overeind en pak voorsprong in technologie of economie.',
    doelKort: 'Stab ≥ 58 & moraal ≥ 55 · tech ≥ 1,18 of aandeel ≥ 28%',
    startUitleg: 'Hoge begindruk (spanning 22/28, vijandige media 14, complot 12) en Sarkovië start met +80 kapitaal en tech 1,06.',
    medailleTekst: Object.freeze({
      brons: 'Doel gehaald binnen 260 dagen',
      zilver: 'Op of vóór dag 215',
      goud: 'Op of vóór dag 180 én zonder oorlog',
    }),
    regels: Object.freeze({
      stabMin: 58,
      moraalMin: 55,
      techMin: 1.18,
      aandeelMin: 0.28,
      zilverDag: 215,
      goudDag: 180,
      goudZonderOorlog: true,
    }),
  }),
]);

export function scenarioLijst() {
  return SCENARIOS;
}

export function scenarioVan(id) {
  if (typeof id !== 'string' || !id) return null;
  for (let i = 0; i < SCENARIOS.length; i++) {
    if (SCENARIOS[i].id === id) return SCENARIOS[i];
  }
  return null;
}

// Deterministische instellingen voor createGame(pack, inst).
export function scenarioInstellingen(pack, id) {
  const sc = scenarioVan(id);
  if (!sc) return null;
  let landId = sc.land;
  let heeftLand = false;
  for (let i = 0; i < (pack?.landen?.length ?? 0); i++) {
    if (pack.landen[i].id === landId) { heeftLand = true; break; }
  }
  if (!heeftLand && pack?.landen?.length) {
    for (let i = 0; i < pack.landen.length; i++) {
      if (pack.landen[i].speelbaar) { landId = pack.landen[i].id; break; }
    }
  }
  return {
    seed: sc.seed,
    land: landId,
    moeilijkheid: sc.moeilijkheid,
    onboarding: false,
    tutorial: false,
    groei: true,
    eilandhavens: true, // C25
    vrijeEilanden: true, // C26
    meegroeiend: false,
    speelstijl: 'vast',
    systemen: { events: true, schokken: true, escalatie: true, contracten: true, brandhaarden: true, verbouw: true },
    scenario: sc.id,
  };
}

// ---------- hulpfuncties op de spelstand (puur, op index) ----------

function vindLand(state, id) {
  for (let i = 0; i < state.landen.length; i++) {
    if (state.landen[i].id === id) return state.landen[i];
  }
  return null;
}

function vindBlok(state, id) {
  for (let i = 0; i < state.blokken.length; i++) {
    if (state.blokken[i].id === id) return state.blokken[i];
  }
  return null;
}

function oorlogTredes(state) {
  const lijst = state.pack?.acties?.escalatie || [];
  const uit = [];
  for (let i = 0; i < lijst.length; i++) {
    if (lijst[i].type === 'oorlog') uit.push(lijst[i].trede);
  }
  return uit;
}

function bevatGetal(arr, val) {
  for (let i = 0; i < arr.length; i++) if (arr[i] === val) return true;
  return false;
}

// Replay-veilig en deterministisch zonder leger.js of het begrensde logboek te gebruiken:
// verklaarOorlog voegt altijd zowel state.escalaties (met blok + trede) als state.oorlogen (met aanvaller) toe.
export function eigenOorlogVerklaard(state) {
  const sb = state.spelerBlok;
  const eigenLand = `land:${state.speler}`;
  const tredes = oorlogTredes(state);
  const esc = state.escalaties || [];
  for (let i = 0; i < esc.length; i++) {
    if (esc[i].blok === sb && bevatGetal(tredes, esc[i].trede)) return true;
  }
  const oor = state.oorlogen || [];
  for (let i = 0; i < oor.length; i++) {
    if (oor[i].aanvaller === sb || oor[i].aanvaller === eigenLand) return true;
  }
  return false;
}

// Heeft het blok van de speler ooit in enige oorlog gestaan (aanvallend of verdedigend)?
export function zonderEnigeOorlog(state) {
  if (eigenOorlogVerklaard(state)) return false;
  const sb = state.spelerBlok;
  const eigenLand = `land:${state.speler}`;
  const tredes = oorlogTredes(state);
  const esc = state.escalaties || [];
  for (let i = 0; i < esc.length; i++) {
    const e = esc[i];
    if (!bevatGetal(tredes, e.trede)) continue;
    const doel = state.landen[e.doel];
    if (doel && (e.doel === state.speler || doel.blok === sb || doel.alignment === sb)) return false;
  }
  const oor = state.oorlogen || [];
  for (let i = 0; i < oor.length; i++) {
    const o = oor[i];
    if (o.a === sb || o.b === sb || o.a === eigenLand || o.b === eigenLand) return false;
  }
  if (state.uitkomst?.reden === 'Capitulatie') return false;
  return true;
}

function koloniesVanSpeler(state) {
  let n = 0;
  const lijst = state.kolonies || [];
  for (let i = 0; i < lijst.length; i++) if (lijst[i].land === state.speler) n += 1;
  return n;
}

function havenAantal(state, c) {
  let n = 0;
  const gebs = state.pack?.gebouwen || [];
  for (let i = 0; i < gebs.length; i++) {
    if (gebs[i].handel_bonus > 0) n += c.gebouwen[gebs[i].id] || 0;
  }
  return n;
}

// ---------- deterministische startaanpassingen op dag 0 ----------

export function pasScenarioToe(state) {
  const id = state?.instellingen?.scenario;
  const sc = scenarioVan(id);
  if (!sc) return false;
  const c = state.landen[state.speler];
  const R = state.pack.rollen;
  const startY = c.Y;

  if (sc.id === 'eilandrace') {
    c.voorraad[R.geld] = (c.voorraad[R.geld] ?? 0) + 80;
    const rivalen = ['vander', 'caldera'];
    for (let i = 0; i < rivalen.length; i++) {
      const r = vindLand(state, rivalen[i]);
      if (r && r.idx !== state.speler) r.voorraad[R.geld] = (r.voorraad[R.geld] ?? 0) + 60;
    }
  } else if (sc.id === 'energieschok') {
    // Eén energiecentrale valt 45 dagen uit (bestaand `uit`-mechanisme uit sim.herbereken) + krappe buffers.
    for (let i = 0; i < c.plaatsingen.length; i++) {
      const p = c.plaatsingen[i];
      const g = state.pack.gebouwIndex?.[p.g];
      if ((g?.productie?.[R.energie] ?? 0) > 0) {
        p.uit = 45;
        break;
      }
    }
    herbereken(state, c);
    if (R.energie) c.voorraad[R.energie] = 18;
    if (R.grondstof) c.voorraad[R.grondstof] = 32;
    if (R.geld) c.voorraad[R.geld] = 220;
    c.stab = 52;
    c.stabDoel = 52;
  } else if (sc.id === 'stille-diplomatie') {
    c.voorraad[R.geld] = (c.voorraad[R.geld] ?? 0) + 100;
    // Buurlanden starten licht richting rivaliserende blokken zodat gerichte diplomatie nodig is.
    const aanpassingen = [
      ['selmara', { noord: 28, oost: 42, kust: 38 }],
      ['odrevia', { noord: 30, oost: 26, kust: 42 }],
      ['quillon', { noord: 26, oost: 30, kust: 44 }],
    ];
    for (let i = 0; i < aanpassingen.length; i++) {
      const [landId, loy] = aanpassingen[i];
      const t = vindLand(state, landId);
      if (!t || t.vast) continue;
      const sleutels = Object.keys(loy);
      for (let j = 0; j < sleutels.length; j++) {
        const b = sleutels[j];
        if (t.loyaliteit[b] != null) t.loyaliteit[b] = loy[b];
      }
    }
  } else if (sc.id === 'koude-druk') {
    const west = vindBlok(state, 'westpact');
    const oost = vindBlok(state, 'oostraad');
    if (west) west.spanning = 22;
    if (oost) oost.spanning = 28;
    c.media.oostraad = Math.max(c.media.oostraad ?? 0, 14);
    c.complot = Math.max(c.complot ?? 0, 12);
    const sark = vindLand(state, 'sarkovie');
    if (sark && sark.idx !== state.speler) {
      sark.voorraad[R.geld] = (sark.voorraad[R.geld] ?? 0) + 80;
      sark.A = Math.max(sark.A, 1.06);
      sark.Y *= 1.06;
    }
  }

  let startLeden = 0;
  for (let i = 0; i < state.landen.length; i++) {
    if (state.landen[i].alignment === state.spelerBlok) startLeden += 1;
  }
  state.scenarioBasis = { id: sc.id, startY, startLeden };
  log(state, `Scenario gestart: ${sc.naam} (${sc.duur} dagen). Doel: ${sc.doelKort}.`, 'fase', false);
  return true;
}

// ---------- pure doel-, medaille- en eindcontrole ----------

function bepaalMedaille(sc, dag, stab, zonderOorlog) {
  const r = sc.regels;
  const goudOk = dag <= r.goudDag
    && (!r.goudZonderOorlog || zonderOorlog)
    && (r.goudStab == null || stab >= r.goudStab);
  if (goudOk) return 'goud';
  const zilverOk = dag <= r.zilverDag
    && (r.zilverStab == null || stab >= r.zilverStab);
  if (zilverOk) return 'zilver';
  if (dag <= sc.duur) return 'brons';
  return null;
}

// Hoogste medaille die op dit moment in het lopende potje nog haalbaar is.
function haalbareMedaille(sc, dag, zonderOorlog) {
  const r = sc.regels;
  if (dag <= r.goudDag && (!r.goudZonderOorlog || zonderOorlog)) return 'goud';
  if (dag <= r.zilverDag) return 'zilver';
  if (dag <= sc.duur) return 'brons';
  return null;
}

export function scenarioVoortgang(state) {
  const sc = scenarioVan(state?.instellingen?.scenario);
  if (!sc) return null;
  const c = state.landen[state.speler];
  const blok = vindBlok(state, state.spelerBlok);
  const R = state.pack.rollen;
  const r = sc.regels;
  const basisY = state.scenarioBasis?.startY ?? state.startYs?.[state.speler] ?? c.Y ?? 1;
  const eigenOorlog = eigenOorlogVerklaard(state);
  const zonderOorlog = zonderEnigeOorlog(state);

  const stappen = [];
  let verliesReden = null;

  if (sc.id === 'eilandrace') {
    const kols = koloniesVanSpeler(state);
    const havens = havenAantal(state, c);
    const doelY = basisY * r.productieX;
    const xNu = basisY > 0 ? c.Y / basisY : 1;
    stappen.push({
      id: 'kolonies',
      label: `Kolonies stichten (${kols}/${r.kolonies})`,
      ok: kols >= r.kolonies,
      tekst: `${kols} van ${r.kolonies}`,
      ratio: clamp(kols / r.kolonies, 0, 1),
    });
    stappen.push({
      id: 'havens',
      label: `Havens (${havens}/${r.havens})`,
      ok: havens >= r.havens,
      tekst: `${havens} van ${r.havens}`,
      ratio: clamp(havens / r.havens, 0, 1),
    });
    stappen.push({
      id: 'productie',
      label: `Productie ×${komma(r.productieX)} (nu ×${komma(xNu)})`,
      ok: c.Y >= doelY,
      tekst: `${Math.round(c.Y)}/${Math.round(doelY)}`,
      ratio: clamp((xNu - 1) / Math.max(0.01, r.productieX - 1), 0, 1),
    });
  } else if (sc.id === 'energieschok') {
    const eNet = c.netto?.[R.energie] ?? 0;
    const eRat = c.ratio?.[R.energie] ?? 1;
    const gNet = c.netto?.[R.grondstof] ?? 0;
    const gRat = c.ratio?.[R.grondstof] ?? 1;
    // Op dag 0 is netto nog niet berekend; pas vanaf dag 1 telt een herstelde balans.
    const eOk = state.dag > 0 && eNet >= 0 && eRat >= 1;
    const gOk = state.dag > 0 && gNet >= 0 && gRat >= 1;
    const balOk = eOk && gOk;
    const balRatio = (eOk ? 0.5 : 0) + (gOk ? 0.5 : 0);
    const doelY = basisY * r.productieX;
    const xNu = basisY > 0 ? c.Y / basisY : 1;
    const dbNu = c.doorbraken?.length ?? 0;
    const dbBezig = c.doorbraakBezig
      ? clamp((state.dag - c.doorbraakBezig.start) / Math.max(1, c.doorbraakBezig.klaar - c.doorbraakBezig.start), 0.1, 0.95)
      : 0;
    stappen.push({
      id: 'balans',
      label: 'Energie- en grondstoffenbalans positief',
      ok: balOk,
      tekst: balOk ? 'hersteld' : `${eOk ? '✓' : '○'} energie · ${gOk ? '✓' : '○'} grondstof`,
      ratio: balRatio,
    });
    stappen.push({
      id: 'productie',
      label: `Productie ×${komma(r.productieX)} (nu ×${komma(xNu)})`,
      ok: c.Y >= doelY,
      tekst: `${Math.round(c.Y)}/${Math.round(doelY)}`,
      ratio: clamp((xNu - 1) / Math.max(0.01, r.productieX - 1), 0, 1),
    });
    stappen.push({
      id: 'doorbraak',
      label: `Landelijke doorbraak (${dbNu}/${r.doorbraken})`,
      ok: dbNu >= r.doorbraken,
      tekst: dbNu >= r.doorbraken ? 'voltooid' : c.doorbraakBezig ? `bezig (nog ${Math.max(0, c.doorbraakBezig.klaar - state.dag)} d)` : 'nog niet gestart',
      ratio: dbNu >= r.doorbraken ? 1 : dbBezig,
    });
  } else if (sc.id === 'stille-diplomatie') {
    const leden = blok?.leden ?? 1;
    const basisLeden = state.scenarioBasis?.startLeden ?? 2;
    stappen.push({
      id: 'blok',
      label: `Landen in je blok (${leden}/${r.blokLeden})`,
      ok: leden >= r.blokLeden,
      tekst: `${leden} van ${r.blokLeden}`,
      ratio: clamp((leden - basisLeden) / Math.max(1, r.blokLeden - basisLeden), 0, 1),
    });
    stappen.push({
      id: 'vrede',
      label: 'Geen eigen oorlogsverklaring',
      ok: !eigenOorlog,
      tekst: eigenOorlog ? 'verbroken' : 'intact',
      ratio: eigenOorlog ? 0 : 1,
    });
    if (eigenOorlog) verliesReden = 'Je hebt zelf een oorlog verklaard — daarmee is Stille diplomatie verbroken.';
  } else if (sc.id === 'koude-druk') {
    const stabOk = c.stab >= r.stabMin;
    const moraalOk = c.moraal >= r.moraalMin;
    const thuisOk = stabOk && moraalOk;
    const thuisRatio = 0.5 * clamp(c.stab / r.stabMin, 0, 1) + 0.5 * clamp(c.moraal / r.moraalMin, 0, 1);
    const aandeel = blok?.aandeel ?? 0;
    const techRatio = clamp((c.A - 1) / Math.max(0.01, r.techMin - 1), 0, 1);
    const econRatio = clamp(aandeel / r.aandeelMin, 0, 1);
    const voorsprongOk = c.A >= r.techMin || aandeel >= r.aandeelMin;
    stappen.push({
      id: 'thuisfront',
      label: `Thuisfront: stab ≥ ${r.stabMin} & moraal ≥ ${r.moraalMin}`,
      ok: thuisOk,
      tekst: `stab ${Math.round(c.stab)} · moraal ${Math.round(c.moraal)}`,
      ratio: thuisRatio,
    });
    stappen.push({
      id: 'voorsprong',
      label: `Tech ≥ ${komma(r.techMin)} of aandeel ≥ ${Math.round(r.aandeelMin * 100)}%`,
      ok: voorsprongOk,
      tekst: `tech ${komma(c.A)} · aandeel ${Math.round(aandeel * 100)}%`,
      ratio: Math.max(techRatio, econRatio),
    });
  }

  let som = 0;
  let alleOk = stappen.length > 0;
  for (let i = 0; i < stappen.length; i++) {
    som += stappen[i].ratio;
    if (!stappen[i].ok) alleOk = false;
  }
  const voortgang = stappen.length ? som / stappen.length : 0;
  const verloren = !!verliesReden || (!alleOk && state.dag >= sc.duur);
  if (!verliesReden && verloren) {
    verliesReden = `De tijdslimiet van ${sc.duur} dagen is verstreken voordat alle doelen gehaald waren.`;
  }
  const gehaald = alleOk && !verloren;
  const medaille = gehaald ? bepaalMedaille(sc, state.dag, c.stab, zonderOorlog) : null;
  const kansMedaille = verloren ? null : haalbareMedaille(sc, state.dag, zonderOorlog);

  return {
    scenario: sc,
    dag: state.dag,
    duur: sc.duur,
    over: Math.max(0, sc.duur - state.dag),
    gehaald,
    verloren,
    verliesReden,
    voortgang,
    stappen,
    medaille,
    kansMedaille,
    zonderOorlog,
    eigenOorlog,
  };
}

export function scenarioEinde(state) {
  const v = scenarioVoortgang(state);
  if (!v) return null;
  if (v.gehaald) {
    const label = { goud: 'Goud', zilver: 'Zilver', brons: 'Brons' }[v.medaille] ?? 'Voltooid';
    return {
      spelerWint: true,
      winnaar: state.spelerBlok,
      reden: `Scenario: ${v.scenario.naam}`,
      tekst: `${v.scenario.naam} voltooid op dag ${state.dag} (${label}). ${v.scenario.doelKort}.`,
      dag: state.dag,
      scenario: v.scenario.id,
      medaille: v.medaille,
    };
  }
  if (v.verloren) {
    return {
      spelerWint: false,
      winnaar: null,
      reden: `Scenario niet gehaald: ${v.scenario.naam}`,
      tekst: v.verliesReden,
      dag: state.dag,
      scenario: v.scenario.id,
      medaille: null,
    };
  }
  return null;
}

export function scenarioTick(state) {
  if (!state?.instellingen?.scenario || state.uitkomst) return false;
  const u = scenarioEinde(state);
  if (!u) return false;
  state.uitkomst = u;
  log(state, u.tekst, u.spelerWint ? 'goed' : 'slecht', true);
  return true;
}

// Leeg voor gewone potjes: 0,0 effect op de vingerafdruk zonder gekozen scenario.
export function scenarioAfdruk(state) {
  const id = state?.instellingen?.scenario;
  if (!id) return '';
  const by = Math.round((state.scenarioBasis?.startY ?? 0) * 10);
  return `#sc${id}@${by}`;
}
