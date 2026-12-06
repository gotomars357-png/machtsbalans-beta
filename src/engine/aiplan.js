// C21 Slimme AI: langetermijnplannen per AI-blok, gebouw-specialisaties (stap 1 -> 2) en landelijke doorbraken.
// Volledig deterministisch (geen Math.random, Date, performance of nextRandom; lussen op index) en data-gedreven
// via DEFAULT_MODEL.ai_plannen (overschrijfbaar in het World Pack). Zonder instellingen.aiPlannen === true doet
// deze module 0 werk, wijzigt geen velden op state en laat de vingerafdruk bit-voor-bit gelijk.

import { DEFAULT_MODEL } from './defaults.js';
import { log, isOntgrendeld, vrijePlekken, kostenInGeld } from './sim.js';
import { voortgangVan, standen } from './bijsturing.js';
import { verbouwStatus, voerVerbouwUit, niveauVan, isVerbouwbaar, actieveVerbouw } from './verbouw.js';
import { specialisatiesVan, specialisatieVan, doorbraakLijst, doorbraakMax, doorbraakStatus, voerDoorbraakUit } from './doorbraken.js';
import { oorlogenVan } from './leger.js';
import { vijandigeMedia } from './media.js';
import { woningCapaciteit } from './samenleving.js';

export const AI_KOERS_IDS = ['economie', 'tech', 'diplomatie', 'maritiem', 'noodrem'];
const BASIS_KOERSEN = ['economie', 'tech', 'diplomatie', 'maritiem'];

const DOORBRAAK_TEGENZET = {
  slim_stroomnet: 'Extra kwetsbaar voor cyberaanvallen (+25%)',
  satelliet_tv: 'Hogere complotgevoeligheid (+12%): inzetten op complot/weerbaarheid',
  slimme_havens: 'Duurder leger (+6%) en gevoeliger voor geruchten (+8%)',
  deepfake_filter: 'Lagere productiviteit (−2%) en minder handel (−5%)',
  luchtafweer: 'Lagere stabiliteit (−2,5) en minder handel (−6%)',
};

const REDEN_TEKST = {
  start: 'Aanvangskoers',
  oorlog: 'Reageert op oorlog',
  onrust: 'Herstelt binnenlandse stabiliteit',
  media: 'Weert buitenlandse media- en complotdruk',
  dreiging: 'Noodrem op jouw snelle opmars',
  speler_tech: 'Antwoord op jouw technologische voorsprong',
  speler_blok: 'Antwoord op jouw uitbreiding van het blok',
  speler_econ: 'Antwoord op jouw economische voorsprong',
  eilanden_vol: 'Kolonie-eilanden bezet: verschuift naar groei',
  herstel: 'Crisis voorbij: hervat langetermijnkoers',
};

export function aiPlannenAan(state) {
  return state?.instellingen?.aiPlannen === true;
}

export function planConfig(state) {
  const std = DEFAULT_MODEL.ai_plannen;
  const packCfg = state?.pack?.model?.ai_plannen;
  if (!packCfg) return std;
  const koersen = { ...std.koersen };
  if (packCfg.koersen) {
    for (let i = 0; i < AI_KOERS_IDS.length; i++) {
      const id = AI_KOERS_IDS[i];
      if (packCfg.koersen[id]) koersen[id] = { ...std.koersen[id], ...packCfg.koersen[id] };
    }
  }
  return { ...std, ...packCfg, koersen };
}

export function koersDef(state, id) {
  const cfg = planConfig(state);
  return cfg.koersen[id] ?? cfg.koersen.economie;
}

// Deterministische 32-bit mengfunctie uit seed + integer sleutel -> [0, 1). Gebruikt state.rng nooit.
function seedFractie(seed, sleutel) {
  let h = ((seed | 0) ^ Math.imul((sleutel | 0) + 1, 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function aantalVrijeEilanden(state) {
  const onb = state.pack?.geo?.onbewoond;
  if (!onb?.length) return 0;
  let n = 0;
  for (let i = 0; i < onb.length; i++) if (state.eigenaar[onb[i]] === -2) n += 1;
  return n;
}

function landHeeftKust(state, landIdx) {
  const tegels = state.landTegels?.[landIdx];
  const geo = state.pack?.geo?.tegels;
  if (!tegels || !geo) return false;
  for (let i = 0; i < tegels.length; i++) {
    if (geo[tegels[i]]?.terrein === 'kust') return true;
  }
  return false;
}

function landKolonies(state, landIdx) {
  let n = 0;
  for (let i = 0; i < state.kolonies.length; i++) if (state.kolonies[i].land === landIdx) n += 1;
  return n;
}

function kiesBasisKoers(state, blok, blokIdx, alGekozen) {
  const cfg = planConfig(state);
  const leider = state.landen[blok.leider];
  const persId = leider.persoonlijkheid;
  const persAi = state.pack.persoonlijkheden[persId]?.ai || {};
  const regime = leider.regime;
  const vrijEilanden = aantalVrijeEilanden(state);
  const kust = landHeeftKust(state, leider.idx);
  const vroegeKolonie = (state.pack.model.ai_kolonie_start ?? 300) <= 220;
  const seed = state.instellingen.seed ?? 1;

  let bestId = 'economie';
  let bestScore = -Infinity;
  for (let k = 0; k < BASIS_KOERSEN.length; k++) {
    const id = BASIS_KOERSEN[k];
    let score = 0;
    if (id === 'economie') {
      if (persId === 'voorzichtig') score += 0.45;
      else if (persId === 'agressief') score += 0.25;
      else score += 0.2;
      if (regime === 'eenpartijstaat') score += 0.35;
      else if (regime === 'democratie') score += 0.2;
      else if (regime === 'monarchie') score += 0.2;
    } else if (id === 'tech') {
      if (persId === 'voorzichtig') score += 0.35;
      else if (persId === 'opportunistisch') score += 0.2;
      else score += 0.15;
      if (regime === 'democratie') score += 0.38;
      else if (regime === 'monarchie') score += 0.28;
      score += (persAi.tech ?? 0.3) * 0.8;
    } else if (id === 'diplomatie') {
      if (persId === 'opportunistisch') score += 0.45;
      else if (persId === 'agressief') score += 0.28;
      else score += 0.2;
      if (regime === 'theocratie') score += 0.3;
      else if (regime === 'eenpartijstaat' || regime === 'monarchie') score += 0.22;
      score += (persAi.invloed ?? 0.3) * 0.7;
    } else if (id === 'maritiem') {
      if (!kust || vrijEilanden < cfg.maritiem_eilanden) {
        score = -10;
      } else {
        score += vroegeKolonie ? 0.85 : 0.45;
        if (persId === 'opportunistisch') score += 0.25;
        else if (persId === 'agressief') score += 0.22;
        if (regime === 'militair') score += 0.22;
        if ((leider.gebouwen.haven || 0) > 0) score += 0.15;
      }
    }

    if (score > -5) {
      // Spreiding over blokken in dezelfde wereld, zodat rivalen eigen profielen tonen.
      for (let j = 0; j < alGekozen.length; j++) if (alGekozen[j] === id) score -= 0.75;
      // Deterministische seed-variatie voor herspeelbaarheid.
      score += seedFractie(seed, blokIdx * 13 + k) * 0.35;
    }
    if (score > bestScore) { bestScore = score; bestId = id; }
  }
  return bestId;
}

// ---------- periodieke evaluatie (vanuit aiTick) ----------

export function aiPlanTick(state) {
  if (!aiPlannenAan(state)) return;
  const cfg = planConfig(state);

  // Eenmalige deterministische initialisatie van alle AI-blokken.
  if (!state.aiPlannen) {
    state.aiPlannen = {};
    const alGekozen = [];
    for (let i = 0; i < state.blokken.length; i++) {
      const b = state.blokken[i];
      if (b.id === state.spelerBlok || b.leider < 0) continue;
      const id = kiesBasisKoers(state, b, i, alGekozen);
      alGekozen.push(id);
      state.aiPlannen[b.id] = { id, gestartOp: state.dag, herzienOp: state.dag, reden: 'start' };
    }
    return;
  }

  // Evalueer periodiek (elke herzien_dagen, gespreid per blok) + snelle crisiscontrole elke 15 dagen.
  const crisisDag = state.dag % 15 === 0;
  let stCache = null;
  let spelerVg = null;
  let besteAiBlok = null;
  let besteAiVoortgang = -1;

  for (let i = 0; i < state.blokken.length; i++) {
    const b = state.blokken[i];
    if (b.id === state.spelerBlok || b.leider < 0) continue;
    const plan = state.aiPlannen[b.id];
    if (!plan) {
      state.aiPlannen[b.id] = { id: kiesBasisKoers(state, b, i, []), gestartOp: state.dag, herzienOp: state.dag, reden: 'start' };
      continue;
    }
    const herzien = (state.dag + i * 17) % cfg.herzien_dagen === 0;
    if (!herzien && !crisisDag) continue;

    const leider = state.landen[b.leider];
    const inOorlog = oorlogenVan(state, leider).length > 0;
    const vijMedia = vijandigeMedia(state, leider);
    const onrust = leider.stab < cfg.noodrem_stab;
    const mediaDruk = vijMedia > cfg.noodrem_media || leider.complot > cfg.noodrem_media;

    if (!stCache) {
      stCache = standen(state);
      spelerVg = voortgangVan(state, state.spelerBlok);
      for (let j = 0; j < stCache.lijst.length; j++) {
        const rij = stCache.lijst[j];
        if (rij.blok !== state.spelerBlok && rij.voortgang > besteAiVoortgang) {
          besteAiVoortgang = rij.voortgang;
          besteAiBlok = rij.blok;
        }
      }
    }

    let spelerRij = null;
    let eigenRij = null;
    for (let j = 0; j < stCache.lijst.length; j++) {
      if (stCache.lijst[j].blok === state.spelerBlok) spelerRij = stCache.lijst[j];
      if (stCache.lijst[j].blok === b.id) eigenRij = stCache.lijst[j];
    }
    const spelerVoor = spelerRij?.voortgang ?? 0;
    const eigenVoor = eigenRij?.voortgang ?? 0;
    const acuutGevaar = spelerVoor >= cfg.noodrem_voorsprong && spelerVoor - eigenVoor >= 0.14;

    let nieuwId = plan.id;
    let reden = plan.reden;
    const houdTijd = state.dag - plan.herzienOp;

    // 1. Directe crisis -> noodrem/verdediging (mag altijd direct in werking treden)
    if (inOorlog || onrust || mediaDruk || acuutGevaar) {
      if (plan.id !== 'noodrem') {
        nieuwId = 'noodrem';
        reden = inOorlog ? 'oorlog' : onrust ? 'onrust' : mediaDruk ? 'media' : 'dreiging';
      }
    } else if (herzien && houdTijd >= cfg.min_houd_dagen) {
      // 2. Crisis voorbij -> terug uit noodrem
      if (plan.id === 'noodrem') {
        const rustig = leider.stab >= cfg.noodrem_stab + 8 && vijMedia < cfg.noodrem_media - 8 && leider.complot < cfg.noodrem_media - 8;
        if (rustig) {
          nieuwId = plan.vorig && plan.vorig !== 'noodrem' ? plan.vorig : kiesBasisKoers(state, b, i, []);
          reden = 'herstel';
        }
      }
      // 3. Maritieme expansie klaar zodra eilanden bezet of kolonieplafond bereikt
      if (nieuwId === 'maritiem') {
        const vrij = aantalVrijeEilanden(state);
        if (vrij === 0 || landKolonies(state, leider.idx) >= (state.pack.model.ai_max_kolonies ?? 2)) {
          nieuwId = leider.persoonlijkheid === 'opportunistisch' ? 'diplomatie' : 'economie';
          reden = 'eilanden_vol';
        }
      }
      // 4. Grootste rivaal stuurt bij wanneer de speler op een winroute voorligt
      if (b.id === besteAiBlok && spelerVoor >= cfg.speler_dreiging) {
        const route = spelerRij?.route;
        if (route === 'tech_factor' && (spelerVg.tech_factor ?? 0) >= cfg.speler_dreiging) {
          nieuwId = 'tech';
          reden = 'speler_tech';
        } else if (route === 'aantal_landen' && (spelerVg.aantal_landen ?? 0) >= cfg.speler_dreiging) {
          nieuwId = 'diplomatie';
          reden = 'speler_blok';
        } else if (route === 'aandeel_productie' && (spelerVg.aandeel_productie ?? 0) >= cfg.speler_dreiging) {
          nieuwId = 'economie';
          reden = 'speler_econ';
        }
      }
    }

    if (nieuwId !== plan.id) {
      plan.vorig = plan.id;
      plan.id = nieuwId;
      plan.herzienOp = state.dag;
      plan.reden = reden;
      const def = koersDef(state, nieuwId);
      log(state, `${b.naam} verlegt de koers naar ${def.naam.toLowerCase()}.`, 'info', false);
    }
  }
}

// ---------- lees-helpers voor ai.js, leger.js en UI ----------

export function aiPlanVan(state, blokId) {
  if (!state?.aiPlannen || !blokId) return null;
  return state.aiPlannen[blokId] ?? null;
}

export function aiPlanInfo(state, blokId) {
  const plan = aiPlanVan(state, blokId);
  if (!plan) return null;
  const def = koersDef(state, plan.id);
  return {
    id: plan.id,
    naam: def.naam,
    icoon: def.icoon,
    kort: def.kort,
    tegenzet: def.tegenzet,
    reden: REDEN_TEKST[plan.reden] ?? '',
    redenId: plan.reden,
    herzienOp: plan.herzienOp,
  };
}

export function aiPlanGewichten(state, blokId) {
  const plan = aiPlanVan(state, blokId);
  if (!plan) return null;
  return koersDef(state, plan.id);
}

export function aiMaritiemActief(state, c) {
  if (!aiPlannenAan(state)) return false;
  return aiPlanVan(state, c.blok)?.id === 'maritiem';
}

export function aiHefboomFactor(state, blokId, hefboom) {
  const def = aiPlanGewichten(state, blokId);
  if (!def?.hefboom_voorkeur?.length) return 1;
  for (let i = 0; i < def.hefboom_voorkeur.length; i++) {
    if (def.hefboom_voorkeur[i] === hefboom.hefboom) return i === 0 ? 1.25 : 1.12;
  }
  return 1;
}

// ---------- plan-gestuurde bouwprioriteit (voor aiEconomie) ----------

function hoogsteGebouwMet(state, c, pred, scoreFn) {
  const P = state.pack;
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < P.gebouwen.length; i++) {
    const g = P.gebouwen[i];
    if (!pred(g) || !isOntgrendeld(state, g.id) || !vrijePlekken(state, c, g.id)) continue;
    if (c.bouw.some((b) => b.gebouw === g.id)) continue;
    if (g.verbruik && Object.keys(g.verbruik).some((r) => (c.ratio[r] ?? 1) < 1)) continue;
    const sc = scoreFn(g);
    if (sc > bestScore) { bestScore = sc; best = g.id; }
  }
  return best;
}

// Geeft een plan-specifiek gebouw-id terug als dat nu sterker bij het langetermijnplan past, anders null.
export function aiPlanGebouwKeuze(state, c) {
  if (!aiPlannenAan(state)) return null;
  const plan = aiPlanVan(state, c.blok);
  if (!plan) return null;
  const P = state.pack;
  const R = P.rollen;

  // Noodrem: eerst weerbaarheid, stabiliteit of verdediging opbouwen.
  if (plan.id === 'noodrem') {
    if (c.stab < 55 || vijandigeMedia(state, c) > 15 || c.complot > 15) {
      const veilig = hoogsteGebouwMet(
        state, c,
        (g) => g.categorie === 'maatschappij' && !g.woningen && ((g.weerbaarheid ?? 0) > 0 || (g.stabiliteit ?? 0) > 0 || (g.informatiecontrole ?? 0) > 0),
        (g) => ((g.weerbaarheid ?? 0) * 2 + (g.stabiliteit ?? 0) * 2 + (g.informatiecontrole ?? 0) * 0.2) - (c.gebouwen[g.id] || 0) * 6,
      );
      if (veilig && (c.gebouwen[veilig] || 0) < 2) return veilig;
    }
    return null;
  }

  // Diplomatie: kernland zet tijdig een omroep neer (opent media & Satelliet-tv).
  if (plan.id === 'diplomatie' && c.kern && isOntgrendeld(state, 'media')) {
    const omroep = P.gebouwIndex.omroep;
    if (omroep && !(c.gebouwen.omroep > 0) && !c.bouw.some((b) => b.gebouw === 'omroep') && isOntgrendeld(state, 'omroep') && vrijePlekken(state, c, 'omroep') > 0) {
      return 'omroep';
    }
    return null;
  }

  // Technologische voorsprong: kernland bouwt doelgericht tech-producenten (chips/ruimtevaart/navigatielab/universiteit).
  if (plan.id === 'tech' && c.kern) {
    let techAantal = 0;
    for (let i = 0; i < P.gebouwen.length; i++) {
      const g = P.gebouwen[i];
      if (g.productie?.[R.tech] || (g.tech_groei ?? 0) > 0) techAantal += (c.gebouwen[g.id] || 0);
    }
    const doel = Math.min(4, 1 + Math.floor(state.dag / 180));
    if (techAantal < doel) {
      const techGeb = hoogsteGebouwMet(
        state, c,
        (g) => !!(g.productie?.[R.tech] || (g.tech_groei ?? 0) > 0),
        (g) => (g.productie?.[R.tech] || 0) * 10 + (g.tech_groei || 0) * 50000 - (c.gebouwen[g.id] || 0) * 3,
      );
      if (techGeb) return techGeb;
    }
    return null;
  }

  // Maritieme expansie: zorg voor een handelshaven als er kustruimte is (kolonie-haven wordt ook via leger.js gezet).
  if (plan.id === 'maritiem' && c.kern) {
    const haven = P.gebouwIndex.haven;
    if (haven && (c.gebouwen.haven || 0) < 2 && state.dag >= 60 && !c.bouw.some((b) => b.gebouw === 'haven') && isOntgrendeld(state, 'haven') && vrijePlekken(state, c, 'haven') > 0) {
      return 'haven';
    }
    return null;
  }

  return null;
}

// ---------- AI gebouw-specialisaties (stap 1 -> 2) ----------

// Kiest deterministisch de beste beschikbare specialisatie voor plaatsing p op niveau 1, rekening houdend met
// het actieve blokplan, tekorten, stabiliteit, mediadruk en betaalbaarheid.
export function kiesAiSpecialisatie(state, c, p, tekortRes = null) {
  if (!aiPlannenAan(state) || niveauVan(p) !== 1) return null;
  const lijst = specialisatiesVan(state, p.g);
  if (!lijst.length) return null;

  const P = state.pack;
  const R = P.rollen;
  const g = P.gebouwIndex[p.g];
  const def = aiPlanGewichten(state, c.blok);
  const planId = aiPlanVan(state, c.blok)?.id ?? null;
  const inOorlog = oorlogenVan(state, c).length > 0;
  const vijMedia = vijandigeMedia(state, c);
  const woningDruk = g.woningen ? c.L >= woningCapaciteit(state, c) * 0.88 : false;

  // Schaarste op ingangsgrondstoffen van dit gebouw (bijv. grondstoffen voor centrale/industrie, energie voor boerderij)
  let invoerKrap = false;
  if (g.verbruik) {
    const keys = Object.keys(g.verbruik);
    for (let i = 0; i < keys.length; i++) {
      const r = keys[i];
      if ((c.ratio[r] ?? 1) < 1 || (c.netto[r] ?? 0) < 2 || tekortRes === r) { invoerKrap = true; break; }
    }
  }
  let uitvoerKrap = false;
  if (g.productie) {
    const keys = Object.keys(g.productie);
    for (let i = 0; i < keys.length; i++) {
      const r = keys[i];
      if ((c.ratio[r] ?? 1) < 1 || (c.netto[r] ?? 0) < 3 || tekortRes === r) { uitvoerKrap = true; break; }
    }
  }

  let bestId = null;
  let bestScore = -Infinity;
  for (let i = 0; i < lijst.length; i++) {
    const sp = lijst[i];
    if (!verbouwStatus(state, c.idx, p.t, sp.id).ok) continue;

    let score = 0;
    if (def?.spec_voorkeur?.[p.g] === sp.id) score += 2.2;

    // Grondstof-/energiebesparing bij krapte (bijv. Kerncentrale, Diepboring, Circulaire fabriek, Kringloop)
    const vf = sp.verbruik_factor ?? 1;
    if (invoerKrap) score += (1 - vf) * 4.5;
    else score += (1 - vf) * 0.6;

    // Extra output bij productietekort
    const eb = sp.effect_bonus ?? 0;
    if (uitvoerKrap) score += eb * 3.2;
    else score += eb * 0.8;

    const le = sp.land_effecten || {};
    // Stabiliteitsbewaking: bij lage stabiliteit vermijd negatieve stabiliteit en kies groene/stabiele opties
    if (le.stabiliteit) {
      score += c.stab < 52 ? le.stabiliteit * 1.8 : le.stabiliteit * 0.35;
    }
    // Bevolkingsdruk op woningen -> Hoogbouw (tenzij stabiliteit al wankelt)
    if (woningDruk && eb > 0 && c.stab >= 46) score += 2.0;

    // Mediadruk / complotdruk -> Onafhankelijke pers
    if (vijMedia > 15 || c.complot > 18) {
      if (le.weerbaarheid) score += le.weerbaarheid * 0.6;
      if (le.complot_gevoeligheid) score -= le.complot_gevoeligheid * 18;
    }

    // Militair / oorlog / agressief -> Marinehaven & Staatszender
    if (inOorlog || c.persoonlijkheid === 'agressief' || planId === 'noodrem') {
      if (le.leger_korting) score += le.leger_korting * 25;
      if (le.moraal) score += le.moraal * 0.7;
    }

    // Handel / voorzichtig / democratie -> Handelsknooppunt & Onafhankelijke pers
    if (c.persoonlijkheid === 'voorzichtig' || c.regime === 'democratie' || planId === 'economie') {
      if (le.handel_bonus) score += le.handel_bonus * 10;
      if (le.productiviteit) score += le.productiviteit * 35;
    }

    // Energiehonger bij tech/economie geeft extra nadruk op Kerncentrale / Diepboring
    if ((planId === 'tech' || planId === 'economie') && g.productie?.[R.energie] && eb >= 0.4 && c.stab >= 48) {
      score += 1.4;
    }

    if (score > bestScore) { bestScore = score; bestId = sp.id; }
  }
  return bestId;
}

// Proactieve specialisatie-verbouw (1 -> 2) voor AI-landen met voldoende kas, zodat specialisaties daadwerkelijk
// op de kaart verschijnen en een rol spelen (met echte kosten, keerzijdes en cyber-kwetsbaarheid).
export function aiPlanVerbouw(state, c, reserve) {
  if (!aiPlannenAan(state) || !state.instellingen.systemen?.verbouw) return false;
  const cfg = planConfig(state);
  if (state.dag < cfg.verbouw_vanaf_dag) return false;
  const P = state.pack;
  if (c.bouw.length + actieveVerbouw(c) >= P.model.max_bouw) return false;
  if (c.plaatsingen.length < 4) return false;
  if ((c.voorraad[P.rollen.geld] ?? 0) < reserve * cfg.verbouw_reserve) return false;

  // Begrens het tempo zodat de AI eerst blijft uitbreiden en niet al zijn bouwers vastzet op verbouw.
  let alGespecialiseerd = 0;
  for (let i = 0; i < c.plaatsingen.length; i++) {
    const q = c.plaatsingen[i];
    if (q.keuze || q.verbouw?.keuze) alGespecialiseerd += 1;
  }
  const maxSpec = Math.min(c.kern ? 5 : 2, 1 + Math.floor((state.dag - cfg.verbouw_vanaf_dag) / 100));
  if (alGespecialiseerd >= maxSpec) return false;

  const def = aiPlanGewichten(state, c.blok);
  let best = null;
  let bestKeuze = null;
  let bestScore = -Infinity;

  for (let i = 0; i < c.plaatsingen.length; i++) {
    const p = c.plaatsingen[i];
    if (p.t < 0 || p.verbouw || niveauVan(p) !== 1 || (p.uit ?? 0) > state.dag) continue;
    const g = P.gebouwIndex[p.g];
    if (!isVerbouwbaar(g) || !specialisatiesVan(state, p.g).length) continue;

    const keuze = kiesAiSpecialisatie(state, c, p);
    if (!keuze) continue;
    const st = verbouwStatus(state, c.idx, p.t, keuze);
    if (!st.ok) continue;
    if ((c.voorraad[P.rollen.geld] - (st.kosten[P.rollen.geld] || 0)) < reserve) continue;

    let score = p.eff * 2;
    if (def?.spec_voorkeur?.[p.g] === keuze) score += 2.0;
    if (g.productie?.[P.rollen.energie]) score += 1.4;
    else if (g.kapitaalvoorraad) score += 1.2;
    else if (g.handel_bonus) score += 1.1;
    else if (g.informatiecontrole) score += 0.9;
    // Voorkeur voor lagere kosten bij gelijke waarde, stabiele tie-break op tegelnummer
    score -= kostenInGeld(state, st.kosten) * 0.001;
    if (score > bestScore || (score === bestScore && (!best || p.t < best.t))) {
      bestScore = score;
      best = p;
      bestKeuze = keuze;
    }
  }

  if (!best || !bestKeuze) return false;
  return voerVerbouwUit(state, c.idx, best.t, bestKeuze).ok;
}

// ---------- AI Landelijke doorbraken (onder exact dezelfde regels/kosten/max-3 limiet als de speler) ----------

export function aiDoorbraakStap(state, c, reserve) {
  if (!aiPlannenAan(state) || !c.kern) return false;
  if (c.doorbraakBezig) return false;
  if ((c.doorbraken?.length ?? 0) >= doorbraakMax(state)) return false;
  const lijst = doorbraakLijst(state);
  if (!lijst.length) return false;

  const cfg = planConfig(state);
  const P = state.pack;
  const R = P.rollen;
  const def = aiPlanGewichten(state, c.blok);
  const planId = aiPlanVan(state, c.blok)?.id ?? null;
  const voorkeur = def?.doorbraken ?? [];
  const inOorlog = oorlogenVan(state, c).length > 0;
  const vijMedia = vijandigeMedia(state, c);
  const energieKrap = (c.ratio[R.energie] ?? 1) < 1 || (c.netto[R.energie] ?? 0) < 4;
  const blokSpanning = state.blokken.find((b) => b.id === c.blok)?.spanning ?? 0;

  let best = null;
  let bestSt = null;
  let bestScore = -Infinity;

  for (let i = 0; i < lijst.length; i++) {
    const d = lijst[i];
    const st = doorbraakStatus(state, c.idx, d.id);
    if (!st.ok) continue;
    if ((c.voorraad[R.geld] - (st.kosten[R.geld] || 0)) < reserve + cfg.doorbraak_reserve) continue;

    let score = 1;
    const rang = voorkeur.indexOf(d.id);
    if (rang >= 0) score += (voorkeur.length - rang) * 1.4;

    // Situationele aanpassing op actuele nood & koers
    if (d.id === 'slim_stroomnet') {
      if (energieKrap) score += 2.5;
      if ((c.cyberSlachtoffer ?? -999) + (P.model.ai_cyber_geheugen ?? 200) > state.dag && !(c.gebouwen.cybercentrum > 0)) score -= 2.0;
    } else if (d.id === 'deepfake_filter') {
      if (vijMedia > 15 || c.complot > 18) score += 3.0;
      if ((c.cyberSlachtoffer ?? -999) + (P.model.ai_cyber_geheugen ?? 200) > state.dag) score += 2.0;
    } else if (d.id === 'luchtafweer') {
      if (inOorlog) score += 3.8;
      else if (blokSpanning > 30) score += 1.6;
      else if (c.stab < 48) score -= 1.5;
    } else if (d.id === 'satelliet_tv') {
      if (planId === 'diplomatie' && isOntgrendeld(state, 'media')) score += 2.0;
      if (c.complot > 20) score -= 1.8;
    } else if (d.id === 'slimme_havens') {
      if (planId === 'maritiem' || (c.gebouwen.haven || 0) > 0) score += 2.2;
      if (c.handel.length > 0) score += 0.8;
    }

    if (score > bestScore) { bestScore = score; best = d; bestSt = st; }
  }

  if (!best) return false;
  const res = voerDoorbraakUit(state, c.idx, best.id);
  if (res.ok) {
    log(state, `${c.naam} start onderzoek naar ${best.naam} (${bestSt.dagen} dagen).`, 'info', false);
  }
  return res.ok;
}

// ---------- UI-leeshelpers (puur) ----------

// Groepeert actieve gebouw-specialisaties van een land voor weergave in het Landpaneel: [{ id, naam, icoon, aantal, gebouw }]
export function landSpecialisaties(state, c) {
  if (!c?.plaatsingen?.length) return [];
  const lijst = [];
  for (let i = 0; i < c.plaatsingen.length; i++) {
    const p = c.plaatsingen[i];
    if (!p.keuze) continue;
    const sp = specialisatieVan(state, p.g, p.keuze);
    if (!sp) continue;
    let gevonden = null;
    for (let j = 0; j < lijst.length; j++) {
      if (lijst[j].id === sp.id && lijst[j].gebouw === p.g) { gevonden = lijst[j]; break; }
    }
    if (gevonden) gevonden.aantal += 1;
    else lijst.push({ id: sp.id, naam: sp.naam, icoon: sp.icoon ?? '', aantal: 1, gebouw: p.g });
  }
  return lijst;
}

export function doorbraakTegenzet(state, id) {
  if (DOORBRAAK_TEGENZET[id]) return DOORBRAAK_TEGENZET[id];
  const d = state?.pack?.doorbraakIndex?.[id];
  return d?.keerzijde ?? '';
}

// ---------- vingerafdruk (leeg zonder actieve AI-plannen -> 100% compatibel met C15/C17/C18/C20) ----------

export function aiPlanAfdruk(state) {
  if (!state?.aiPlannen) return '';
  const delen = [];
  for (let i = 0; i < state.blokken.length; i++) {
    const b = state.blokken[i];
    const p = state.aiPlannen[b.id];
    if (!p) continue;
    delen.push(`${b.id}:${p.id}@${p.herzienOp}`);
  }
  return delen.length ? `#ap${delen.join(',')}` : '';
}
