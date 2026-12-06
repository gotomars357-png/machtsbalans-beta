// Strategische verdragen met voorwaarden, wederzijdse baten, breukgevolgen en deterministische AI-onderhandeling (C2).
// Volledig deterministisch (puur regelgebaseerd, zonder toeval of tijdklokken; alle lussen op index) en data-gedreven
// via pack.verdragen (met standaardwaarden in defaults.js).
// Zonder actieve/open verdragen en zonder instellingen.systemen.verdragen is het gedrag bit-voor-bit gelijk aan 8a93d16.

import { log, blokVan, kanBetalen, betaal, kostenInGeld } from './sim.js';
import { partij, inOorlog, sterkte, buurlanden } from './leger.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const VERDRAG = {
  max_per_land: 3,            // open + actieve verdragen per land
  aanbod_dagen: 14,           // zo lang blijft een voorstel staan
  ai_interval: 20,            // dagen tussen AI-verdragsoverwegingen per land
  ai_start_dag: 40,           // vanaf deze dag doet de AI zelf verdragsvoorstellen
  ai_min_betrouwbaarheid: 40, // onder deze betrouwbaarheid weigert de AI nieuwe verdragen
  ai_afwijs_pauze: 90,        // na afwijzing vraagt de AI hetzelfde verdrag zo lang niet opnieuw
  ai_aanvaard_drempel: 15,    // minimale score voor AI om een voorstel te aanvaarden
  ai_voorstel_drempel: 22,    // minimale score voor AI om zelf een voorstel te doen
  afrond_betrouwbaarheid: 4,  // herstel van betrouwbaarheid bij netjes uitdienen
  effect_cap: {
    handel_bonus: 0.35,
    productiviteit: 0.06,
    stabiliteit: 6,
    moraal: 12,
    verdediging_bonus: 0.22,
    tech_groei: 0.00045,
    cyberverdediging: 1.5,
    complot_gevoeligheid: 0.15,
  },
};

export function initVerdragen(state) {
  state.verdragen = [];
  state.volgendeVerdragId = 1;
  state.verdragBreuken = state.landen.map(() => 0);
  state.verdragAfkoeling = {};
}

export function verdragLijst(state) {
  return Array.isArray(state?.pack?.verdragen) ? state.pack.verdragen : [];
}

export function verdragDef(state, soortId) {
  return state?.pack?.verdragIndex?.[soortId] ?? null;
}

const paarSleutel = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function verdragenVan(state, landIdx) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return [];
  const uit = [];
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.a === landIdx || v.b === landIdx) uit.push(v);
  }
  return uit;
}

export function verdragenTussen(state, a, b) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return [];
  const uit = [];
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if ((v.a === a && v.b === b) || (v.a === b && v.b === a)) uit.push(v);
  }
  return uit;
}

export function openVerdragenVoor(state, landIdx) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return [];
  const uit = [];
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status === 'open' && v.b === landIdx) uit.push(v);
  }
  return uit;
}

function telLopend(state, landIdx, negeerId = null) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return 0;
  let n = 0;
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (negeerId != null && v.id === negeerId) continue;
    if ((v.status === 'open' || v.status === 'actief') && (v.a === landIdx || v.b === landIdx)) n += 1;
  }
  return n;
}

function heeftLopend(state, a, b, soortId) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return false;
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if ((v.status === 'open' || v.status === 'actief') && v.soort === soortId && ((v.a === a && v.b === b) || (v.a === b && v.b === a))) return true;
  }
  return false;
}

function blokSpanning(state, c) {
  if (!c?.alignment || c.alignment === 'zwevend') return 0;
  return blokVan(state, c.alignment)?.spanning ?? 0;
}

function betaalTerug(c, borg) {
  if (!borg || !c) return;
  const sleutels = Object.keys(borg);
  for (let i = 0; i < sleutels.length; i++) {
    const r = sleutels[i];
    c.voorraad[r] = (c.voorraad[r] ?? 0) + borg[r];
  }
}

function bondgenootConflict(state, aIdx, bIdx) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return false;
  const ca = state.landen[aIdx], cb = state.landen[bIdx];
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief' || v.soort !== 'verdedigingspact') continue;
    if (v.a === aIdx || v.b === aIdx) {
      const p = state.landen[v.a === aIdx ? v.b : v.a];
      if (p && inOorlog(state, cb, p)) return true;
    }
    if (v.a === bIdx || v.b === bIdx) {
      const p = state.landen[v.a === bIdx ? v.b : v.a];
      if (p && inOorlog(state, ca, p)) return true;
    }
  }
  return false;
}

function vindVerdrag(state, id) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return null;
  for (let i = 0; i < lijst.length; i++) if (lijst[i].id === id) return lijst[i];
  return null;
}

// Controleert of land `s` een verdrag van `soortId` aan land `met` kan voorstellen.
export function verdragStatus(state, s, met, soortId) {
  const def = verdragDef(state, soortId);
  if (!def) return { ok: false, reden: 'Onbekend verdragstype.' };
  const a = state.landen[s];
  const b = state.landen[met];
  const kosten = def.kosten || {};
  const basis = { def, kosten, duur: def.duur };
  if (!Number.isInteger(met) || !a || !b || s === met) return { ...basis, ok: false, reden: 'Kies een ander land als partner.' };
  if (inOorlog(state, a, b)) return { ...basis, ok: false, reden: 'Geen verdrag mogelijk tijdens oorlog.' };
  const afk = state.verdragAfkoeling?.[paarSleutel(s, met)];
  if (afk && afk.tot > state.dag) return { ...basis, ok: false, reden: `Wantrouwen na breuk: nog ${afk.tot - state.dag} dagen.` };
  if (heeftLopend(state, s, met, soortId)) return { ...basis, ok: false, reden: 'Dit verdrag loopt al of staat al open.' };
  if (telLopend(state, s) >= VERDRAG.max_per_land) return { ...basis, ok: false, reden: `Maximaal ${VERDRAG.max_per_land} verdragen tegelijk.` };
  if (telLopend(state, met) >= VERDRAG.max_per_land) return { ...basis, ok: false, reden: `${b.naam} heeft al ${VERDRAG.max_per_land} verdragen.` };
  const vw = def.voorwaarden || {};
  if (vw.max_spanning != null && (blokSpanning(state, a) >= vw.max_spanning || blokSpanning(state, b) >= vw.max_spanning)) {
    return { ...basis, ok: false, reden: `Blokspanning moet onder ${vw.max_spanning} liggen.` };
  }
  if (vw.min_stabiliteit != null && (a.stab < vw.min_stabiliteit || b.stab < vw.min_stabiliteit)) {
    return { ...basis, ok: false, reden: `Stabiliteit van beide landen moet minstens ${vw.min_stabiliteit} zijn.` };
  }
  if (vw.geen_bondgenoot_oorlog && bondgenootConflict(state, s, met)) {
    return { ...basis, ok: false, reden: 'Oorlog met een verdedigingspartner van dit land.' };
  }
  if (!kanBetalen(a, kosten)) return { ...basis, ok: false, reden: 'Onvoldoende middelen.' };
  return { ...basis, ok: true };
}

// ---------- uitvoeren van verdragsorders (altijd via afzender `s`) ----------

export function voerVerdragUit(state, s, o) {
  if (!o || typeof o !== 'object') return { ok: false, reden: 'Ongeldige verdragsorder.' };
  switch (o.actie) {
    case 'voorstel': return doeVoorstel(state, s, o);
    case 'aanvaard': return aanvaardVerdrag(state, s, +o.id);
    case 'wijs_af': return wijsAfOfTrekIn(state, s, +o.id);
    case 'zeg_op': return zegOp(state, s, +o.id);
    default: return { ok: false, reden: `Onbekende verdragsactie '${o.actie}'.` };
  }
}

function doeVoorstel(state, aIdx, o) {
  const bIdx = Number.isInteger(o.met) ? o.met : parseInt(o.met, 10);
  const st = verdragStatus(state, aIdx, bIdx, o.soort);
  if (!st.ok) return st;
  const a = state.landen[aIdx];
  const b = state.landen[bIdx];
  const borg = { ...(st.kosten || {}) };
  betaal(a, borg);
  const v = {
    id: state.volgendeVerdragId,
    soort: st.def.id,
    a: aIdx,
    b: bIdx,
    status: 'open',
    aangeboden: state.dag,
    tot: state.dag + VERDRAG.aanbod_dagen,
    duur: Math.round(st.def.duur),
    start: null,
    einde: null,
    borg,
    waarschuwing: { a: 0, b: 0 },
    reden: '',
    dader: -1,
  };
  state.verdragen.push(v);
  state.volgendeVerdragId += 1;
  if (aIdx === state.speler) state.balans.invloed += kostenInGeld(state, borg) * 0.03;
  if (!o.stil) {
    log(state, `${a.naam} stelt ${b.naam} een ${st.def.naam.toLowerCase()} voor (${v.duur} dagen).`, 'info', aIdx === state.speler || bIdx === state.speler);
  }
  return { ok: true, id: v.id };
}

function aanvaardVerdrag(state, s, id) {
  const v = vindVerdrag(state, id);
  if (!v || v.status !== 'open') return { ok: false, reden: 'Geen open verdragsvoorstel met dit nummer.' };
  if (v.b !== s) return { ok: false, reden: 'Dit voorstel is niet aan jou gericht.' };
  const def = verdragDef(state, v.soort);
  if (!def) return { ok: false, reden: 'Onbekend verdragstype.' };
  if (state.dag > v.tot) {
    betaalTerug(state.landen[v.a], v.borg);
    v.borg = null;
    v.status = 'verlopen';
    return { ok: false, reden: 'Dit voorstel is verlopen.' };
  }
  const ca = state.landen[v.a];
  const cb = state.landen[v.b];
  if (telLopend(state, s) > VERDRAG.max_per_land) return { ok: false, reden: `Maximaal ${VERDRAG.max_per_land} verdragen tegelijk.` };
  if (inOorlog(state, ca, cb)) return { ok: false, reden: 'Niet mogelijk tijdens oorlog.' };
  const vw = def.voorwaarden || {};
  if (vw.geen_bondgenoot_oorlog && bondgenootConflict(state, v.a, v.b)) {
    return { ok: false, reden: 'Oorlog met een verdedigingspartner van deze partij.' };
  }
  const kosten = def.kosten || {};
  if (!kanBetalen(cb, kosten)) return { ok: false, reden: 'Onvoldoende middelen om dit verdrag te sluiten.' };
  betaal(cb, kosten);
  v.borg = null;
  v.status = 'actief';
  v.start = state.dag;
  v.einde = state.dag + v.duur;
  v.waarschuwing = { a: 0, b: 0 };
  if (s === state.speler) state.balans.invloed += kostenInGeld(state, kosten) * 0.03;
  log(state, `${def.naam} tussen ${ca.naam} en ${cb.naam} gaat in (${v.duur} dagen).`, 'goed', v.a === state.speler || v.b === state.speler);
  return { ok: true, id: v.id };
}

function wijsAfOfTrekIn(state, s, id) {
  const v = vindVerdrag(state, id);
  if (!v || v.status !== 'open') return { ok: false, reden: 'Geen open verdragsvoorstel met dit nummer.' };
  if (v.a !== s && v.b !== s) return { ok: false, reden: 'Dit voorstel gaat je niet aan.' };
  betaalTerug(state.landen[v.a], v.borg);
  v.borg = null;
  const ingetrokken = v.a === s;
  v.status = ingetrokken ? 'ingetrokken' : 'afgewezen';
  v.afgewezenOp = state.dag;
  const def = verdragDef(state, v.soort);
  const ander = state.landen[ingetrokken ? v.b : v.a];
  if (v.a === state.speler || v.b === state.speler) {
    log(state, ingetrokken
      ? `Voorstel voor ${def?.naam?.toLowerCase() ?? 'verdrag'} met ${ander.naam} ingetrokken.`
      : `${state.landen[s].naam} wijst het ${def?.naam?.toLowerCase() ?? 'verdrag'} met ${ander.naam} af.`, 'info', v.a === state.speler && !ingetrokken);
  }
  return { ok: true };
}

function zegOp(state, s, id) {
  const v = vindVerdrag(state, id);
  if (!v || v.status !== 'actief') return { ok: false, reden: 'Geen actief verdrag met dit nummer.' };
  if (v.a !== s && v.b !== s) return { ok: false, reden: 'Dit verdrag gaat je niet aan.' };
  pasBreukToe(state, v, s, 'opgezegd', 'Voortijdig opgezegd');
  return { ok: true };
}

// ---------- breukgevolgen & ontbinding ----------

function pasBreukToe(state, v, daderIdx, status, reden) {
  if (v.status !== 'actief') return;
  const def = verdragDef(state, v.soort);
  const br = def?.breuk || {};
  const anderIdx = v.a === daderIdx ? v.b : v.a;
  const dader = state.landen[daderIdx];
  const ander = state.landen[anderIdx];
  v.status = status;
  v.dader = daderIdx;
  v.reden = reden;
  state.verdragBreuken[daderIdx] = (state.verdragBreuken[daderIdx] || 0) + 1;
  // Gedeelde reputatiebrug met contracten.js: betrouwbaarheid zakt voor zowel verdragen als handelscontracten.
  state.betrouwbaarheid[daderIdx] = clamp((state.betrouwbaarheid[daderIdx] ?? 100) + (br.betrouwbaarheid ?? -20), 0, 100);
  if (br.stabiliteit) dader.stab = clamp(dader.stab + br.stabiliteit, 0, 100);
  if (br.derden_loyaliteit && dader.blok) {
    for (let i = 0; i < state.landen.length; i++) {
      const o = state.landen[i];
      if (o.vast || o.idx === daderIdx) continue;
      const tol = state.pack.persoonlijkheden[o.persoonlijkheid]?.druk_tolerantie ?? 1;
      const schaal = o.idx === anderIdx ? 1.5 : 1;
      o.loyaliteit[dader.blok] = clamp((o.loyaliteit[dader.blok] ?? 0) + (br.derden_loyaliteit * schaal) / tol, 0, 100);
    }
  }
  const pa = partij(state, ander), pd = partij(state, dader);
  if (br.casus_belli > 0 && pa !== pd) {
    state.casusBelli[`${pa}|${pd}`] = Math.max(state.casusBelli[`${pa}|${pd}`] ?? 0, state.dag + br.casus_belli);
  }
  if (br.partner_moraal > 0) {
    ander.moraal = clamp(ander.moraal + br.partner_moraal, 0, 100);
  }
  const afkDagen = br.afkoeling ?? 180;
  state.verdragAfkoeling[paarSleutel(daderIdx, anderIdx)] = { tot: state.dag + afkDagen, dader: daderIdx };
  const spelerBetrokken = daderIdx === state.speler || anderIdx === state.speler;
  const soort = spelerBetrokken ? 'slecht' : 'info';
  const cbTekst = br.casus_belli > 0 && pa !== pd ? ` ${ander.naam} krijgt een casus belli.` : '';
  log(state, `${dader.naam} breekt het ${def?.naam?.toLowerCase() ?? 'verdrag'} met ${ander.naam} (${reden.toLowerCase()}). Betrouwbaarheid ${br.betrouwbaarheid ?? -20}, stabiliteit ${br.stabiliteit ?? 0}.${cbTekst}`, soort, spelerBetrokken);
}

function ontbindVerdrag(state, v, reden) {
  if (v.status !== 'actief') return;
  const def = verdragDef(state, v.soort);
  const ca = state.landen[v.a], cb = state.landen[v.b];
  v.status = 'ontbonden';
  v.reden = reden;
  const spelerBetrokken = v.a === state.speler || v.b === state.speler;
  log(state, `${def?.naam ?? 'Verdrag'} tussen ${ca.naam} en ${cb.naam} ontbonden: ${reden}.`, spelerBetrokken ? 'slecht' : 'info', spelerBetrokken);
}

// ---------- effecten voor andere engine-modules (0 zonder actieve verdragen) ----------

// Wordt opgeteld in regimes.regimeEffect(state, c, veld): altijd 0 zonder actieve verdragen.
export function verdragEffect(state, c, veld) {
  const lijst = state?.verdragen;
  if (!lijst?.length || !c) return 0;
  let som = 0;
  const idx = c.idx;
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief' || (v.a !== idx && v.b !== idx)) continue;
    const val = state.pack.verdragIndex?.[v.soort]?.effecten?.[veld];
    if (val) som += val;
  }
  if (!som) return 0;
  const cap = VERDRAG.effect_cap[veld];
  if (cap != null) return clamp(som, -cap, cap);
  return som;
}

// Afschrikkingssterkte van actieve verdedigingspacten van een doelland (voor aiOorlogsbeslissingen).
export function verdragAfschrikking(state, doelIdx, aanvallerPartij = null) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return 0;
  let extra = 0;
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief' || (v.a !== doelIdx && v.b !== doelIdx)) continue;
    const def = verdragDef(state, v.soort);
    if (!(def?.afschrikking > 0)) continue;
    const pIdx = v.a === doelIdx ? v.b : v.a;
    const partner = state.landen[pIdx];
    if (!partner) continue;
    if (aanvallerPartij && partij(state, partner) === aanvallerPartij) continue;
    extra += sterkte(state, pIdx) * def.afschrikking;
  }
  return extra;
}

// Remt AI-oorlogsverklaring tegen een verdragspartner met niet-aanval of verdedigingspact.
export function verdragBlokkeertAiOorlog(state, leiderIdx, doelIdx, verhouding) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return false;
  const leider = state.landen[leiderIdx];
  const doel = state.landen[doelIdx];
  if (!leider || !doel) return false;
  const pa = partij(state, leider), pb = partij(state, doel);
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief') continue;
    const va = partij(state, state.landen[v.a]), vb = partij(state, state.landen[v.b]);
    const raakt = (va === pa && vb === pb) || (va === pb && vb === pa);
    if (!raakt) continue;
    if (v.soort === 'verdedigingspact') return true;
    if (v.soort === 'niet_aanval') {
      const hard = leider.persoonlijkheid === 'agressief' || leider.persoonlijkheid === 'opportunistisch';
      if (!hard || verhouding < 2.4) return true;
    }
  }
  return false;
}

// Haak vanuit leger.verklaarOorlog: schendt verdragen met het doelwit en activeert verdedigingspacten van het doelwit.
export function verdragBijOorlog(state, aanvallerIdx, doelIdx) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return;
  const aanv = state.landen[aanvallerIdx];
  const doel = state.landen[doelIdx];
  if (!aanv || !doel) return;
  const pa = partij(state, aanv), pb = partij(state, doel);

  // 1. Open voorstellen tussen oorlogvoerende partijen direct vervallen (borg terug).
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'open') continue;
    const va = partij(state, state.landen[v.a]), vb = partij(state, state.landen[v.b]);
    if ((va === pa && vb === pb) || (va === pb && vb === pa)) {
      betaalTerug(state.landen[v.a], v.borg);
      v.borg = null;
      v.status = 'verlopen';
      v.reden = 'Oorlog uitgebroken';
    }
  }

  // 2. Actieve verdragen tussen aanvaller(spartij) en doel(partij) worden geschonden op rekening van de aanvaller.
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief') continue;
    const def = verdragDef(state, v.soort);
    if (!def?.voorwaarden?.geen_oorlog) continue;
    const va = partij(state, state.landen[v.a]), vb = partij(state, state.landen[v.b]);
    if (va === pa && vb === pb) pasBreukToe(state, v, v.a, 'geschonden', 'Oorlogsverklaring aan verdragspartner');
    else if (vb === pa && va === pb) pasBreukToe(state, v, v.b, 'geschonden', 'Oorlogsverklaring aan verdragspartner');
  }

  // 3. Verdedigingspacten van het aangevallen land/partij geven de bondgenoot direct casus belli + moraal.
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief') continue;
    const def = verdragDef(state, v.soort);
    if (!(def?.bijstand_casus_belli > 0)) continue;
    const va = partij(state, state.landen[v.a]), vb = partij(state, state.landen[v.b]);
    let bondIdx = -1;
    let aangevallenIdx = -1;
    if (va === pb && vb !== pa) { bondIdx = v.b; aangevallenIdx = v.a; }
    else if (vb === pb && va !== pa) { bondIdx = v.a; aangevallenIdx = v.b; }
    if (bondIdx < 0) continue;
    const bond = state.landen[bondIdx];
    const pBond = partij(state, bond);
    if (pBond === pa) continue;
    state.casusBelli[`${pBond}|${pa}`] = Math.max(state.casusBelli[`${pBond}|${pa}`] ?? 0, state.dag + def.bijstand_casus_belli);
    if (def.bijstand_moraal) bond.moraal = clamp(bond.moraal + def.bijstand_moraal, 0, 100);
    const spelerBetrokken = bondIdx === state.speler || aangevallenIdx === state.speler || aanvallerIdx === state.speler;
    log(state, `Verdedigingspact geactiveerd: ${bond.naam} krijgt een casus belli tegen ${aanv.naam} na de aanval op ${state.landen[aangevallenIdx].naam}.`, bondIdx === state.speler ? 'goed' : 'info', spelerBetrokken);
  }
}

// Haak vanuit voerEscalatieUit en voerCyberUit: schendt verdragen bij openlijke of ontdekte vijandigheid.
export function verdragSchendingDoorActie(state, daderIdx, doelIdx, actieType, ontdekt = true) {
  const lijst = state?.verdragen;
  if (!lijst?.length || !ontdekt) return;
  const isCyber = actieType === 'cyber';
  const reden = isCyber ? 'Ontdekte cyberaanval op verdragspartner' : 'Vijandige escalatie tegen verdragspartner';
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status !== 'actief') continue;
    if (!((v.a === daderIdx && v.b === doelIdx) || (v.a === doelIdx && v.b === daderIdx))) continue;
    const vw = verdragDef(state, v.soort)?.voorwaarden || {};
    if (isCyber ? vw.geen_cyber : vw.geen_escalatie) {
      pasBreukToe(state, v, daderIdx, 'geschonden', reden);
    }
  }
}

// ---------- dagelijkse tick ----------

export function verdragenTick(state) {
  const lijst = state?.verdragen;
  if (!lijst?.length) return;
  const geld = state.pack.rollen.geld;

  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (v.status === 'open') {
      if (state.dag > v.tot) {
        betaalTerug(state.landen[v.a], v.borg);
        v.borg = null;
        v.status = 'verlopen';
        if (v.a === state.speler || v.b === state.speler) {
          const def = verdragDef(state, v.soort);
          log(state, `Verdragsvoorstel (${def?.naam ?? v.soort}) met ${state.landen[v.a === state.speler ? v.b : v.a].naam} is verlopen.`, 'info', false);
        }
      }
      continue;
    }
    if (v.status !== 'actief') continue;

    const def = verdragDef(state, v.soort);
    if (!def) continue;
    const ca = state.landen[v.a];
    const cb = state.landen[v.b];
    const vw = def.voorwaarden || {};

    // Voorwaarde: geen oorlog
    if (vw.geen_oorlog && inOorlog(state, ca, cb)) {
      ontbindVerdrag(state, v, 'Oorlog tussen de partijen');
      continue;
    }
    // Voorwaarde: geen oorlog met elkaars verdedigingspartner
    if (vw.geen_bondgenoot_oorlog && bondgenootConflict(state, v.a, v.b)) {
      ontbindVerdrag(state, v, 'Oorlog met een bondgenoot van de partner');
      continue;
    }
    // Voorwaarde: maximale blokspanning (met respijtdagen)
    const respijt = vw.respijt_dagen ?? 10;
    if (vw.max_spanning != null) {
      const overA = blokSpanning(state, ca) >= vw.max_spanning;
      const overB = blokSpanning(state, cb) >= vw.max_spanning;
      v.waarschuwing.a = overA ? v.waarschuwing.a + 1 : 0;
      v.waarschuwing.b = overB ? v.waarschuwing.b + 1 : 0;
      if (v.waarschuwing.a >= respijt && v.waarschuwing.b >= respijt) {
        ontbindVerdrag(state, v, `Spanning aan beide kanten te hoog (≥ ${vw.max_spanning})`);
        continue;
      }
      if (v.waarschuwing.a >= respijt) {
        pasBreukToe(state, v, v.a, 'geschonden', `Blokspanning te lang boven ${vw.max_spanning}`);
        continue;
      }
      if (v.waarschuwing.b >= respijt) {
        pasBreukToe(state, v, v.b, 'geschonden', `Blokspanning te lang boven ${vw.max_spanning}`);
        continue;
      }
    }
    // Voorwaarde: minimale stabiliteit (met respijtdagen; ontbinding zonder verraadstraf)
    if (vw.min_stabiliteit != null) {
      const laagA = ca.stab < vw.min_stabiliteit;
      const laagB = cb.stab < vw.min_stabiliteit;
      v.waarschuwing.a = laagA ? v.waarschuwing.a + 1 : 0;
      v.waarschuwing.b = laagB ? v.waarschuwing.b + 1 : 0;
      if (v.waarschuwing.a >= respijt || v.waarschuwing.b >= respijt) {
        const wie = v.waarschuwing.a >= respijt ? ca.naam : cb.naam;
        ontbindVerdrag(state, v, `${wie} zakte onder stabiliteit ${vw.min_stabiliteit}`);
        continue;
      }
    }

    // Dagelijkse kosten en wederzijdse baten
    if (def.onderhoud_geld > 0) {
      ca.voorraad[geld] -= def.onderhoud_geld;
      cb.voorraad[geld] -= def.onderhoud_geld;
    }
    const dag = def.dagelijks || {};
    if (dag.handel_dividend > 0) {
      const maxDiv = dag.handel_dividend_max ?? 6;
      ca.voorraad[geld] += Math.min(maxDiv, cb.Y * dag.handel_dividend);
      cb.voorraad[geld] += Math.min(maxDiv, ca.Y * dag.handel_dividend);
    }
    if (dag.spanning_verval > 0) {
      const ba = ca.alignment && ca.alignment !== 'zwevend' ? blokVan(state, ca.alignment) : null;
      const bb = cb.alignment && cb.alignment !== 'zwevend' ? blokVan(state, cb.alignment) : null;
      if (ba) ba.spanning = Math.max(0, ba.spanning - dag.spanning_verval);
      if (bb && bb !== ba) bb.spanning = Math.max(0, bb.spanning - dag.spanning_verval);
    }
    if (dag.loyaliteit_trek > 0) {
      if (!cb.vast && ca.blok) cb.loyaliteit[ca.blok] = clamp((cb.loyaliteit[ca.blok] ?? 0) + dag.loyaliteit_trek, 0, 100);
      if (!ca.vast && cb.blok) ca.loyaliteit[cb.blok] = clamp((ca.loyaliteit[cb.blok] ?? 0) + dag.loyaliteit_trek, 0, 100);
    }
    if (dag.tech_deling > 0) {
      const maxDeling = dag.tech_deling_max ?? 0.0005;
      if (cb.A > ca.A) ca.A *= 1 + Math.min(maxDeling, (cb.A - ca.A) * dag.tech_deling);
      if (ca.A > cb.A) cb.A *= 1 + Math.min(maxDeling, (ca.A - cb.A) * dag.tech_deling);
    }

    // Natuurlijk einde
    if (state.dag >= v.einde) {
      v.status = 'afgerond';
      state.betrouwbaarheid[v.a] = clamp((state.betrouwbaarheid[v.a] ?? 100) + VERDRAG.afrond_betrouwbaarheid, 0, 100);
      state.betrouwbaarheid[v.b] = clamp((state.betrouwbaarheid[v.b] ?? 100) + VERDRAG.afrond_betrouwbaarheid, 0, 100);
      log(state, `${def.naam} tussen ${ca.naam} en ${cb.naam} is netjes afgerond.`, 'goed', v.a === state.speler || v.b === state.speler);
    }
  }
}

// ---------- voorwaardenstatus voor de UI ----------

export function verdragVoorwaardeStatus(state, v) {
  const def = verdragDef(state, v.soort);
  const vw = def?.voorwaarden || {};
  const ca = state.landen[v.a], cb = state.landen[v.b];
  if (!ca || !cb) return { staat: 'ok', tekst: '' };
  const respijt = vw.respijt_dagen ?? 10;
  if (vw.max_spanning != null) {
    const spA = blokSpanning(state, ca), spB = blokSpanning(state, cb);
    if (spA >= vw.max_spanning || spB >= vw.max_spanning) {
      const over = Math.max(1, respijt - Math.max(v.waarschuwing.a, v.waarschuwing.b));
      const wie = spA >= vw.max_spanning && spB >= vw.max_spanning ? 'Beide blokken' : spA >= vw.max_spanning ? ca.naam : cb.naam;
      return { staat: 'waarschuwing', tekst: `${wie}: spanning boven ${vw.max_spanning} (nog ${over} d respijt)` };
    }
  }
  if (vw.min_stabiliteit != null) {
    if (ca.stab < vw.min_stabiliteit || cb.stab < vw.min_stabiliteit) {
      const over = Math.max(1, respijt - Math.max(v.waarschuwing.a, v.waarschuwing.b));
      const wie = ca.stab < vw.min_stabiliteit ? ca.naam : cb.naam;
      return { staat: 'waarschuwing', tekst: `${wie}: stabiliteit onder ${vw.min_stabiliteit} (nog ${over} d)` };
    }
  }
  return { staat: 'ok', tekst: 'Alle voorwaarden voldaan' };
}

// ---------- deterministische AI (0 nextRandom-aanroepen) ----------

const PERS_VOORKEUR = {
  voorzichtig: { handelsverdrag: 10, niet_aanval: 22, verdedigingspact: 18, onderzoekspact: 8 },
  opportunistisch: { handelsverdrag: 24, niet_aanval: 6, verdedigingspact: 2, onderzoekspact: 16 },
  agressief: { handelsverdrag: 4, niet_aanval: -14, verdedigingspact: 10, onderzoekspact: 10 },
  isolationistisch: { handelsverdrag: -10, niet_aanval: 10, verdedigingspact: -14, onderzoekspact: -12 },
};

function zijnBuren(state, aIdx, bIdx) {
  const buren = buurlanden(state, state.landen[aIdx]);
  for (let i = 0; i < buren.length; i++) if (buren[i] === bIdx) return true;
  return false;
}

// Pure evaluatie of land `ontvangerIdx` een verdrag van `soortId` met `aanbiederIdx` wil aangaan.
// Ook gebruikt door de UI om vooraf een eerlijke houding te tonen.
export function verdragAcceptatieScore(state, aanbiederIdx, ontvangerIdx, soortId, negeerId = null) {
  const def = verdragDef(state, soortId);
  const a = state.landen[aanbiederIdx];
  const b = state.landen[ontvangerIdx];
  if (!def || !a || !b || aanbiederIdx === ontvangerIdx) return { score: -100, akkoord: false, reden: 'Ongeldige combinatie.' };
  if (inOorlog(state, a, b)) return { score: -100, akkoord: false, reden: 'Jullie zijn in oorlog.' };
  const afk = state.verdragAfkoeling?.[paarSleutel(aanbiederIdx, ontvangerIdx)];
  if (afk && afk.tot > state.dag) return { score: -100, akkoord: false, reden: `Wantrouwen na eerdere breuk (nog ${afk.tot - state.dag} d).` };
  const betr = state.betrouwbaarheid?.[aanbiederIdx] ?? 100;
  if (betr < VERDRAG.ai_min_betrouwbaarheid) return { score: -80, akkoord: false, reden: `Betrouwbaarheid te laag (${betr}).` };
  if (telLopend(state, ontvangerIdx, negeerId) >= VERDRAG.max_per_land) return { score: -60, akkoord: false, reden: 'Heeft al het maximum aantal verdragen.' };
  if (!kanBetalen(b, def.kosten || {})) return { score: -50, akkoord: false, reden: `${b.naam} heeft nu onvoldoende middelen.` };
  if (def.voorwaarden?.geen_bondgenoot_oorlog && bondgenootConflict(state, aanbiederIdx, ontvangerIdx)) {
    return { score: -100, akkoord: false, reden: 'Oorlog met een verdedigingspartner.' };
  }

  let score = 0;
  // Betrouwbaarheid en breukverleden
  score += (betr - 70) * 0.6;
  score -= (state.verdragBreuken?.[aanbiederIdx] ?? 0) * 10;

  // Persoonlijkheidsvoorkeur
  const pref = PERS_VOORKEUR[b.persoonlijkheid]?.[soortId] ?? 6;
  score += pref;

  // Regimeverwantschap
  if (a.regime === b.regime) score += 12;
  else if ((a.regime === 'democratie' && (b.regime === 'eenpartijstaat' || b.regime === 'militair')) || (b.regime === 'democratie' && (a.regime === 'eenpartijstaat' || a.regime === 'militair'))) score -= 6;

  // Blokrelatie / loyaliteit
  if (a.alignment && a.alignment !== 'zwevend' && a.alignment === b.alignment) {
    score += 20;
  } else if (!b.vast && a.blok) {
    score += ((b.loyaliteit[a.blok] ?? 30) - 35) * 0.4;
  } else if (a.vast && b.vast && a.blok !== b.blok) {
    score -= 12; // rivaliserende blokleiders zijn voorzichtiger, maar ontspanning blijft mogelijk
  }

  // Spanning remt diplomatie
  const maxSp = Math.max(blokSpanning(state, a), blokSpanning(state, b));
  score -= maxSp * 0.5;

  // Situatie per verdragsoort
  const buur = zijnBuren(state, aanbiederIdx, ontvangerIdx);
  if (soortId === 'handelsverdrag') {
    if (buur) score += 10;
    if (a.Y >= b.Y * 0.8) score += 8;
  } else if (soortId === 'niet_aanval') {
    if (buur) score += 14;
    if (sterkte(state, aanbiederIdx) >= sterkte(state, ontvangerIdx) * 0.85) score += 10;
  } else if (soortId === 'verdedigingspact') {
    if (maxSp > 12) score += 12;
    if (sterkte(state, aanbiederIdx) >= 20) score += 10;
    if (b.stab < 35) score -= 14;
  } else if (soortId === 'onderzoekspact') {
    if (a.A >= b.A - 0.05) score += 16;
    else if (b.A > a.A + 0.25) score -= 14; // grote tech-koploper deelt minder graag gratis
  }

  const akkoord = score >= VERDRAG.ai_aanvaard_drempel;
  const reden = akkoord
    ? (score >= 30 ? 'Ziet duidelijke meerwaarde.' : 'Staat open voor samenwerking.')
    : (maxSp >= 25 ? 'De spanning tussen de blokken is te hoog.' : b.persoonlijkheid === 'isolationistisch' ? 'Terughoudend tegenover buitenlandse banden.' : 'Ziet nu te weinig wederzijds voordeel.');
  return { score: Math.round(score), akkoord, reden };
}

function recentAfgewezen(state, aIdx, bIdx, soortId) {
  const lijst = state.verdragen;
  for (let i = lijst.length - 1; i >= 0; i--) {
    const v = lijst[i];
    if (v.soort !== soortId) continue;
    if (!((v.a === aIdx && v.b === bIdx) || (v.a === bIdx && v.b === aIdx))) continue;
    if ((v.status === 'afgewezen' || v.status === 'verlopen') && state.dag - (v.afgewezenOp ?? v.tot ?? 0) < VERDRAG.ai_afwijs_pauze) return true;
  }
  return false;
}

function aiStelVoor(state, c) {
  if (telLopend(state, c.idx) >= 2) return;
  const ai = state.pack.persoonlijkheden[c.persoonlijkheid]?.ai || {};
  const geld = state.pack.rollen.geld;
  if ((c.voorraad[geld] ?? 0) < (ai.reserve ?? 100) + 120) return;

  const soorten = verdragLijst(state);
  let best = null;
  let bestScore = VERDRAG.ai_voorstel_drempel - 1;

  for (let p = 0; p < state.landen.length; p++) {
    if (p === c.idx) continue;
    // Beperk open inkomende AI-voorstellen aan de speler tot hooguit 1 tegelijk (geen spam).
    if (p === state.speler && openVerdragenVoor(state, state.speler).length >= 1) continue;
    if (telLopend(state, p) >= VERDRAG.max_per_land) continue;
    for (let j = 0; j < soorten.length; j++) {
      const def = soorten[j];
      const st = verdragStatus(state, c.idx, p, def.id);
      if (!st.ok) continue;
      if (recentAfgewezen(state, c.idx, p, def.id)) continue;
      // Eigen belang van c én verwachte acceptatie van partner p
      const eigen = verdragAcceptatieScore(state, p, c.idx, def.id);
      if (eigen.score < VERDRAG.ai_voorstel_drempel) continue;
      if (p !== state.speler) {
        const ander = verdragAcceptatieScore(state, c.idx, p, def.id);
        if (!ander.akkoord) continue;
      }
      const totaal = eigen.score + (p === state.speler ? 4 : 0);
      if (totaal > bestScore) {
        bestScore = totaal;
        best = { met: p, soort: def.id };
      }
    }
  }

  if (best) voerVerdragUit(state, c.idx, { actie: 'voorstel', met: best.met, soort: best.soort });
}

export function aiVerdragenTick(state) {
  // 1. Beantwoord open voorstellen aan AI-landen altijd de dag na het voorstel (ook bij spelerorders zonder systemen.verdragen).
  const lijst = state?.verdragen;
  if (lijst?.length) {
    for (let i = 0; i < lijst.length; i++) {
      const v = lijst[i];
      if (v.status !== 'open' || v.b === state.speler || state.dag <= v.aangeboden) continue;
      const ev = verdragAcceptatieScore(state, v.a, v.b, v.soort, v.id);
      voerVerdragUit(state, v.b, { actie: ev.akkoord ? 'aanvaard' : 'wijs_af', id: v.id });
    }
  }
  // 2. Zelf voorstellen doen: alleen als systemen.verdragen aan staat (100% backward-compat met oude fixtures!).
  if (!state.instellingen?.systemen?.verdragen || state.dag < VERDRAG.ai_start_dag) return;
  for (let i = 0; i < state.landen.length; i++) {
    const c = state.landen[i];
    if (c.idx === state.speler) continue;
    if ((state.dag + c.idx * 5) % VERDRAG.ai_interval === 0) aiStelVoor(state, c);
  }
}

// ---------- vingerafdruk (leeg zolang er niets is gebeurd -> bit-voor-bit gelijk aan 8a93d16) ----------

export function verdragenAfdruk(state) {
  const lijst = state?.verdragen;
  const heeftBreuk = state?.verdragBreuken?.some((n) => n > 0) ?? false;
  if (!lijst?.length && !heeftBreuk) return '';
  const vTekst = lijst.map((v) => `${v.id}${v.soort[0]}${v.status[0]}${v.a}-${v.b}`).join(',');
  return `#vd:${vTekst}:${state.verdragBreuken.join(',')}`;
}
