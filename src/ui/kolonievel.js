// C21a: het vel "Onbewoond land". Tik je op een aanraakscherm op een vakje onbewoond land, dan opent dit vel in het
// onderpaneel (in plaats van de tip). Wat erop staat, hangt af van wat je hebt:
//   - een kolonistenschip: "Stuur kolonistenschip" (het dichtstbijzijnde vrije schip, dezelfde order als een rechtsklik);
//   - een haven maar geen schip: wat een schip kost en hoe lang het duurt, met "Leid op" (dezelfde order 'train');
//   - geen haven: "Bouw eerst een haven aan de kust." met een knop die de bouwlade op de haven opent.
// Kan iets nog niet, dan zegt het vel waarom. Kosten en duur komen uit de packgegevens (zoals trainStatus).
// Op de computer blijft de tip; dit vel verschijnt alleen op aanraakschermen. Leest de toestand alleen.

import { trainStatus, eenheidKosten, heeftEilandhaven, eilandhavensAan, bijEilanden } from '../engine/leger.js';
import { kiesTegel } from '../engine/sim.js';
import { bouwKaartData } from './evenwicht.js';
import * as onderpaneel from './onderpaneel.js';

export const TEKST = {
  kop: 'Onbewoond land',
  uitleg: 'Hier kun je een kolonie stichten.',
  schipKlaar: (n) => (n === 1 ? 'Je hebt een kolonistenschip.' : `Je hebt ${n} kolonistenschepen.`),
  stuur: 'Stuur kolonistenschip',
  nodig: 'Je hebt een kolonistenschip nodig.',
  inOpleiding: (d) => `Er wordt er al een opgeleid: nog ${d} ${d === 1 ? 'dag' : 'dagen'}.`,
  leidOp: 'Leid op',
  geenHaven: 'Bouw eerst een haven aan de kust.',
  zonderEiland: 'Vanaf je haven is geen onbewoond land te bereiken. Bouw er een aan het water met eilanden.', // C25
  geenPlek: 'Je hebt geen vrije plek aan het water met eilanden.',
  bouwHaven: (naam) => `Bouw een ${naam.toLowerCase()}`,
  havenInBouw: (naam) => `Je ${naam.toLowerCase()} wordt gebouwd. Daarna kun je een schip opleiden.`,
  sluit: 'Sluiten',
};

export function isOnbewoond(s, t) {
  return !!s && t >= 0 && s.eigenaar[t] === -2 && s.pack.geo.onbewoond.includes(t);
}

// Pure samenvatting voor het vel (en voor tests): wat heeft de speler, en wat kan er nu?
// Noemt de dag waarop het leger vrijkomt, als het pack die fase kent.
function legerReden(s, reden) {
  const f = (s.pack?.verhaal?.fasen || []).find((x) => (x.ontgrendelt || []).includes('leger'));
  return f && s.dag < f.dag && /latere fase/.test(reden ?? '') ? `Het leger komt vrij op dag ${f.dag} (fase ${f.naam}).` : reden;
}

export function kolonieInfo(s, t) {
  const P = s.pack;
  const c = s.landen[s.speler];
  const type = P.eenheden.find((e) => e.kolonist) ?? null;
  if (!type) return { soort: 'geen' };
  const haven = P.gebouwIndex[type.gebouw] ?? null;
  const geo = P.geo;
  const doel = geo.tegels[t];
  const afstand = (u) => Math.hypot(geo.tegels[u.t].k - doel.k, geo.tegels[u.t].r - doel.r);
  const schepen = s.eenheden.filter((u) => u.land === s.speler && u.type === type.id);
  if (schepen.length) {
    const vrij = schepen.filter((u) => !u.pad.length);
    const kies = (vrij.length ? vrij : schepen).slice().sort((a, b) => afstand(a) - afstand(b) || a.id - b.id)[0];
    return { soort: 'schip', type, schip: kies.id, aantal: schepen.length };
  }
  const kosten = eenheidKosten(s, c, type);
  const duur = type.bouwtijd;
  const training = c.training.find((x) => x.type === type.id) ?? null;
  const heeftHaven = c.plaatsingen.some((p) => p.g === type.gebouw);
  // C25: een haven aan een water zonder onbewoond land helpt niet; dan is er een andere nodig.
  const leegInBouw = c.bouw.some((b) => b.gebouw === type.gebouw && !bijEilanden(s, b.tegel));
  const zonderEiland = eilandhavensAan(s) && (heeftHaven || leegInBouw) && !heeftEilandhaven(s, c, type.gebouw);
  if ((heeftHaven && !zonderEiland) || training) {
    const st = trainStatus(s, s.speler, type.id);
    return { soort: 'opleiden', type, kosten, duur, ok: st.ok && !training, reden: st.ok ? null : legerReden(s, st.reden), training: training ? Math.max(0, training.klaar - s.dag) : null };
  }
  const havenInBouw = c.bouw.some((b) => b.gebouw === type.gebouw && (!eilandhavensAan(s) || bijEilanden(s, b.tegel)));
  let data = haven ? bouwKaartData(s, haven.id) : { kan: false, reden: '' };
  if (haven && data.kan && eilandhavensAan(s) && !havenInBouw) {
    const plek = kiesTegel(s, c, haven.id);
    if (plek < 0 || !bijEilanden(s, plek)) data = { kan: false, reden: TEKST.geenPlek };
  }
  return { soort: 'haven', zonderEiland, type, kosten, duur, haven: haven?.id ?? null, havenNaam: haven?.naam ?? type.gebouw, havenInBouw, kan: !!data.kan && !havenInBouw, reden: data.kan ? null : data.reden };
}

// api: { ui, esc, kostenTekst(kosten), stuurSchip(id, t), leidOp(typeId), bouwHaven(gebouwId) }
export function maakKolonievel(api) {
  const { ui, esc } = api;
  const el = document.getElementById('kolonie-vel');
  if (!el) return null;
  const kv = { tegel: -1 };
  let vorige = '';

  function sluitStil() { kv.tegel = -1; el.hidden = true; vorige = ''; }
  kv.sluit = () => { if (kv.tegel < 0 && el.hidden) return; sluitStil(); onderpaneel.sluit('kolonie'); };
  kv.open = (t) => {
    kv.tegel = t;
    onderpaneel.open('kolonie', sluitStil);
    el.hidden = false;
    kv.render();
  };
  kv.isOpen = () => !el.hidden;

  function inhoud(s, t) {
    const i = kolonieInfo(s, t);
    const kop = `<div class="context-kop"><span>🏝 <b>${esc(TEKST.kop)}</b></span><button type="button" class="knop" data-kv="sluit" aria-label="${TEKST.sluit}">✕</button></div>`;
    let h = `<p class="kv-uitleg">${esc(TEKST.uitleg)}</p>`;
    const kosten = i.kosten ? `<p class="zacht kv-kosten">${i.type.icoon ?? ''} ${esc(i.type.naam)}: ${api.kostenTekst(i.kosten)} · ${i.duur} ${i.duur === 1 ? 'dag' : 'dagen'}</p>` : '';
    if (i.soort === 'schip') {
      h += `<p>${esc(TEKST.schipKlaar(i.aantal))}</p><button type="button" class="knop primair kv-hoofd" data-kv="stuur" data-schip="${i.schip}">${esc(TEKST.stuur)}</button>`;
    } else if (i.soort === 'opleiden') {
      h += `<p>${esc(TEKST.nodig)}</p>${kosten}`;
      if (i.training != null) h += `<p class="goed">${esc(TEKST.inOpleiding(i.training))}</p>`;
      else {
        h += `<button type="button" class="knop primair kv-hoofd" data-kv="train" data-id="${esc(i.type.id)}" ${i.ok ? '' : 'disabled'}>${esc(TEKST.leidOp)}</button>`;
        if (!i.ok && i.reden) h += `<p class="slecht kv-reden">${esc(i.reden)}</p>`;
      }
    } else if (i.soort === 'haven') {
      h += `<p>${esc(i.zonderEiland ? TEKST.zonderEiland : TEKST.geenHaven)}</p>${kosten}`;
      if (i.havenInBouw) h += `<p class="goed">${esc(TEKST.havenInBouw(i.havenNaam))}</p>`;
      else {
        h += `<button type="button" class="knop primair kv-hoofd" data-kv="haven" data-id="${esc(i.haven)}" ${i.kan ? '' : 'disabled'}>${esc(TEKST.bouwHaven(i.havenNaam))}</button>`;
        if (!i.kan && i.reden) h += `<p class="slecht kv-reden">${esc(i.reden)}</p>`;
      }
    }
    return kop + h;
  }

  kv.render = () => {
    if (el.hidden || kv.tegel < 0) return;
    const s = ui.state;
    if (!s || !isOnbewoond(s, kv.tegel) || s.uitkomst) { kv.sluit(); return; }
    const h = inhoud(s, kv.tegel);
    if (h !== vorige) { el.innerHTML = h; vorige = h; }
  };

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kv]');
    if (!b || b.disabled) return;
    const t = kv.tegel;
    switch (b.dataset.kv) {
      case 'sluit': kv.sluit(); break;
      case 'stuur': kv.sluit(); api.stuurSchip(+b.dataset.schip, t); break;
      case 'train': api.leidOp(b.dataset.id); kv.render(); break;
      case 'haven': kv.sluit(); api.bouwHaven(b.dataset.id); break;
    }
  });

  return kv;
}
