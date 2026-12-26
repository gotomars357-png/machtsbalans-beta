// C21a: één les uit dit potje, bovenaan het eindscherm. maakEindles(state) is puur: ze leest alleen de eindtoestand,
// zodat je haar zonder browser kunt testen (tools/eindlestest.mjs). Hooguit twee korte zinnen (kop en tekst) en één stap.
// Hergebruikt besteZet uit einde.js en bepaalRivaal uit huis.js.
//
// Bij verlies: wie won, waarmee en op welke dag, plus het grootste concrete verschil met de winnaar (aandeel productie,
// zwevende landen in het blok, techniek, stabiliteit of leger) en één stap voor de volgende keer.
// Bij winst: waarmee en op welke dag, plus een uitnodiging: een moeilijker niveau of een andere wereld.
//
// opnieuwInstellingen(state, pack) geeft de instellingen voor "Speel opnieuw": dezelfde wereld en instellingen met
// seed + 1, of na een uitdaging dezelfde uitdaging.

import { besteZet } from './einde.js';
import { scenarioInstellingen } from '../engine/scenarios.js';
import { bepaalRivaal } from './huis.js';
import { uitdagingInstellingen } from './uitdaging.js';

const pct = (n) => `${Math.round((n ?? 0) * 100)}%`;
const komma = (n) => (n ?? 0).toFixed(1).replace('.', ',');
const klein = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const MOEILIJKER = { makkelijk: 'Normaal', normaal: 'Moeilijk' };

export const STAP = {
  aandeel: 'Bouw de eerste 100 dagen vooral energie en industrie: productie wint dit spel.',
  landen: 'Koop eerder invloed in zwevende landen, via het tabblad Invloed.',
  techniek: 'Bouw eerder chips en technologie, dan groeit alles sneller.',
  stabiliteit: 'Houd je volk tevreden: woonwijken en voorzieningen in het tabblad Volk.',
  leger: 'Bouw op tijd een kazerne en houd eenheden bij je hoofdstad.',
  moeilijker: (niveau) => `Klaar voor meer? Probeer ${niveau}.`,
  andereWereld: 'Klaar voor meer? Probeer een andere wereld.',
};

function blokVan(state, id) { return (state.blokken ?? []).find((b) => b.id === id) ?? null; }
function blokTech(state, id) {
  let A = 0;
  for (const c of state.landen) if (c.blok === id && c.kern) A = Math.max(A, c.A ?? 0);
  return A;
}

// Het soort winroute van de reden ('aandeel_productie', 'aantal_landen', 'tech_factor') of null.
function routeVan(state, reden) {
  return (state.pack.verhaal?.overwinning ?? []).find((o) => o.naam === reden)?.type ?? null;
}

// Het grootste verschil met de winnaar, als { soort, zin }. De winroute gaat voor; anders het grootste relatieve gat.
export function grootsteVerschil(state, winnaarId) {
  const jij = blokVan(state, state.spelerBlok);
  const zij = blokVan(state, winnaarId);
  const speler = state.landen[state.speler];
  const u = state.uitkomst ?? {};
  if (u.reden === 'Regeringsval') return { soort: 'stabiliteit', zin: `Je land had twee revoluties. Stabiliteit aan het eind: ${Math.round(speler.stab ?? 0)}.` };
  if (u.reden === 'Capitulatie') return { soort: 'leger', zin: 'Je hoofdstad was niet verdedigd.' };
  if (!jij || !zij) return { soort: 'aandeel', zin: `Jouw blok had ${pct(jij?.aandeel)} van de wereldproductie.` };
  const kandidaten = [
    { soort: 'aandeel', jij: jij.aandeel ?? 0, zij: zij.aandeel ?? 0, zin: `Hun blok had ${pct(zij.aandeel)} van de wereldproductie, het jouwe ${pct(jij.aandeel)}.` },
    { soort: 'landen', jij: jij.leden ?? 0, zij: zij.leden ?? 0, zin: `Zij hadden ${zij.leden} ${zij.leden === 1 ? 'land' : 'landen'} in hun blok, jij ${jij.leden}.` },
    { soort: 'techniek', jij: speler.A ?? 0, zij: blokTech(state, zij.id), zin: `Hun techniek stond op ${komma(blokTech(state, zij.id))}, de jouwe op ${komma(speler.A)}.` },
  ];
  const route = routeVan(state, u.reden);
  const opRoute = { aandeel_productie: 'aandeel', aantal_landen: 'landen', tech_factor: 'techniek' }[route];
  const voorkeur = kandidaten.find((k) => k.soort === opRoute && k.zij > k.jij);
  if (voorkeur) return { soort: voorkeur.soort, zin: voorkeur.zin };
  let best = kandidaten[0], bestGat = -Infinity;
  for (const k of kandidaten) {
    const gat = (k.zij - k.jij) / Math.max(1e-6, Math.abs(k.zij));
    if (gat > bestGat) { best = k; bestGat = gat; }
  }
  if (bestGat <= 0) return { soort: 'aandeel', zin: `Jouw blok had ${pct(jij.aandeel)} van de wereldproductie. Het ging om tempo: zij waren je net voor.` };
  return { soort: best.soort, zin: best.zin };
}

export function maakEindles(state) {
  const u = state?.uitkomst;
  if (!u) return null;
  const dag = u.dag ?? state.dag;
  const reden = klein(u.reden ?? 'onbekend');
  if (u.spelerWint) {
    const zet = besteZet(state);
    const niveau = MOEILIJKER[state.instellingen?.moeilijkheid ?? 'normaal'];
    return {
      kop: `Gewonnen op dag ${dag}: ${reden}.`,
      tekst: zet?.tekst ? `Je beste zet: ${klein(zet.tekst)}.` : 'Je hield de koers vast tot het einde.',
      stap: niveau ? STAP.moeilijker(niveau) : STAP.andereWereld,
    };
  }
  const rivaal = bepaalRivaal(state, null);
  const winnaarId = u.winnaar ?? rivaal?.blok ?? null;
  const winnaar = blokVan(state, winnaarId);
  const wie = winnaar ? winnaar.naam : (rivaal?.landNaam ?? 'Een rivaal');
  const verschil = grootsteVerschil(state, winnaarId);
  const kop = u.reden === 'Regeringsval'
    ? `Je regering viel op dag ${dag}.`
    : u.reden === 'Capitulatie'
      ? `${(u.tekst ?? '').split(' heeft ')[0] || wie} nam op dag ${dag} je hoofdstad in.`
      : `${wie} won op dag ${dag}: ${reden}.`;
  return { kop, tekst: verschil.zin, stap: STAP[verschil.soort] ?? STAP.aandeel };
}

export function opnieuwInstellingen(state, pack, { rivalen = null } = {}) {
  const inst = state.instellingen ?? {};
  if (inst.uitdaging) return uitdagingInstellingen(pack, inst.uitdaging);
  if (inst.scenario) return scenarioInstellingen(pack, inst.scenario) ?? { ...inst }; // scenario: zelfde opzet opnieuw
  const uit = { ...inst, seed: (Number(inst.seed) || 1) + 1, eilandhavens: true, vrijeEilanden: true }; // C25: ook na een ouder potje de goede haven
  if (rivalen) uit.rivalen = rivalen;
  return uit;
}
