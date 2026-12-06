// Keuze-upgrades (gebouw-specialisaties) en 5 landelijke doorbraken.
// Volledig deterministisch (geen Math.random, Date of performance; alle lussen op index) en data-gedreven via het pack
// met standaardwaarden in defaults.js. Zonder gekozen specialisatie of doorbraak is het gedrag bit-voor-bit gelijk aan
// een potje zonder deze functies (ook de vingerafdruk).

import { log, kanBetalen, betaal, kostenInGeld, isOntgrendeld } from './sim.js';

// ---------- gebouw-specialisaties (keuze-upgrades op stap 1 -> 2) ----------

export function specialisatiesVan(state, gebouwId) {
  const g = state?.pack?.gebouwIndex?.[gebouwId];
  return Array.isArray(g?.specialisaties) ? g.specialisaties : [];
}

export function specialisatieVan(state, gebouwId, keuzeId) {
  if (!keuzeId) return null;
  const lijst = specialisatiesVan(state, gebouwId);
  for (let i = 0; i < lijst.length; i++) if (lijst[i].id === keuzeId) return lijst[i];
  return null;
}

// Telt de landbrede effecten op van alle afgebouwde, actieve gebouwen met een gekozen specialisatie.
// Een gebouw dat plat ligt door cyber (eff === 0) draagt niet bij; tijdens verbouwen telt het op halve kracht.
export function berekenSpecEffecten(state, c) {
  let som = null;
  for (let i = 0; i < c.plaatsingen.length; i++) {
    const p = c.plaatsingen[i];
    if (!p.keuze || !(p.eff > 0)) continue;
    const sp = specialisatieVan(state, p.g, p.keuze);
    const eff = sp?.land_effecten;
    if (!eff) continue;
    // Schaal mee met 0..1 activiteit (rendement en eventuele halve kracht), niet met de niveaubonus zelf.
    const weging = p.effBasis != null ? 0.5 : Math.min(1, p.eff);
    const sleutels = Object.keys(eff);
    for (let j = 0; j < sleutels.length; j++) {
      const k = sleutels[j];
      const v = eff[k];
      if (!v) continue;
      som ??= {};
      som[k] = (som[k] || 0) + v * weging;
    }
  }
  c.specEffecten = som;
}

export function specEffect(state, c, veld) {
  return c?.specEffecten?.[veld] ?? 0;
}

// ---------- landelijke doorbraken ----------

export function doorbraakLijst(state) {
  return Array.isArray(state?.pack?.doorbraken) ? state.pack.doorbraken : [];
}

export function doorbraakMax(state) {
  return state?.pack?.model?.doorbraak_max ?? 3;
}

export function heeftDoorbraak(c, id) {
  if (!c?.doorbraken?.length) return false;
  for (let i = 0; i < c.doorbraken.length; i++) if (c.doorbraken[i] === id) return true;
  return false;
}

export function doorbraakEffect(state, c, veld) {
  const lijst = c?.doorbraken;
  if (!lijst?.length) return 0;
  const idx = state?.pack?.doorbraakIndex;
  if (!idx) return 0;
  let som = 0;
  for (let i = 0; i < lijst.length; i++) {
    const v = idx[lijst[i]]?.effecten?.[veld];
    if (v) som += v;
  }
  return som;
}

export function doorbraakStatus(state, landIdx, id) {
  const c = state?.landen?.[landIdx];
  const d = state?.pack?.doorbraakIndex?.[id];
  if (!c || !d) return { ok: false, reden: 'Onbekende doorbraak.' };
  const kosten = d.kosten || {};
  const dagen = Math.max(1, Math.round(d.dagen ?? 28));
  const max = doorbraakMax(state);
  const basis = { doorbraak: d, kosten, dagen, max };
  if (heeftDoorbraak(c, id)) return { ...basis, ok: false, behaald: true, reden: 'Al behaald.' };
  if (c.doorbraakBezig) {
    const bezig = state.pack.doorbraakIndex?.[c.doorbraakBezig.id];
    const nog = Math.max(0, c.doorbraakBezig.klaar - state.dag);
    return { ...basis, ok: false, bezig: c.doorbraakBezig.id === id, reden: c.doorbraakBezig.id === id ? `Loopt al: nog ${nog} dagen.` : `Eerst ${bezig?.naam ?? 'lopend onderzoek'} afronden (nog ${nog} d).` };
  }
  if ((c.doorbraken?.length ?? 0) >= max) return { ...basis, ok: false, vol: true, reden: `Maximaal ${max} doorbraken per potje bereikt.` };
  if (d.vanaf_dag && state.dag < d.vanaf_dag) return { ...basis, ok: false, reden: `Beschikbaar vanaf dag ${d.vanaf_dag}.` };
  if (d.vereist_fase && !isOntgrendeld(state, d.vereist_fase)) return { ...basis, ok: false, reden: 'Komt vrij in een latere fase.' };
  if (d.vereist_gebouw && !(c.gebouwen[d.vereist_gebouw] > 0)) {
    const gNaam = state.pack.gebouwIndex?.[d.vereist_gebouw]?.naam ?? d.vereist_gebouw;
    return { ...basis, ok: false, reden: `Vraagt eerst een ${gNaam.toLowerCase()}.` };
  }
  if (!kanBetalen(c, kosten)) return { ...basis, ok: false, reden: 'Onvoldoende middelen.' };
  return { ...basis, ok: true };
}

export function voerDoorbraakUit(state, landIdx, id) {
  const st = doorbraakStatus(state, landIdx, id);
  if (!st.ok) return st;
  const c = state.landen[landIdx];
  betaal(c, st.kosten);
  c.doorbraakBezig = { id, start: state.dag, klaar: state.dag + st.dagen };
  if (landIdx === state.speler) {
    state.balans.investeren += kostenInGeld(state, st.kosten) * 0.03;
    log(state, `Doorbraak gestart: ${st.doorbraak.naam} (${st.dagen} dagen).`, 'info');
  }
  return { ok: true, id, dagen: st.dagen };
}

// Dagelijks per land (vanuit economieTick): lopend onderzoek afronden.
export function doorbraakTick(state, c) {
  const b = c.doorbraakBezig;
  if (!b || b.klaar > state.dag) return false;
  (c.doorbraken ??= []).push(b.id);
  delete c.doorbraakBezig;
  if (c.idx === state.speler) {
    const d = state.pack.doorbraakIndex?.[b.id];
    log(state, `Doorbraak behaald: ${d?.naam ?? b.id}! ${d?.kort ?? ''}`.trim(), 'goed', true);
  } else if (state.instellingen?.aiPlannen) {
    const d = state.pack.doorbraakIndex?.[b.id];
    log(state, `${c.naam} behaalt doorbraak: ${d?.naam ?? b.id}.`, 'slecht', true);
  }
  return true;
}

// Achtervoegsel voor de vingerafdruk: leeg zolang geen enkel land een doorbraak heeft of onderzoekt.
export function doorbraakAfdruk(state) {
  const delen = [];
  for (let i = 0; i < state.landen.length; i++) {
    const c = state.landen[i];
    const n = c.doorbraken?.length ?? 0;
    const b = c.doorbraakBezig;
    if (!n && !b) continue;
    delen.push(`${i}:${n ? c.doorbraken.join('+') : ''}${b ? `~${b.id}@${b.klaar}` : ''}`);
  }
  return delen.length ? `#db${delen.join(',')}` : '';
}
