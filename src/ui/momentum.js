// Eerlijke "nog één beurt"-lus: micro-mijlpalen, viermomenten en helder vooruitzicht (docs/beleving.md §2–§3).
// Leest alleen de spelstand; schrijft nooit naar state en geeft nooit orders. Geen Math.random, Date of performance.now:
// de pure kant werkt alleen op speldagen, de DOM-kant gebruikt uitsluitend de rAF-tijdstempel (één-klok-regel).
// Stil tijdens replay, bij laden of bij een sprong > 30 dagen.

import { toestand } from './evenwicht.js';
import * as onderpaneelStd from './onderpaneel.js';
import { PRIO } from './regie.js';

export const GROEI_DREMPELS = [1.25, 1.5, 2, 3];
export const BOUW_DREMPELS = [3, 6, 10];
export const WIN_DREMPELS = [0.75, 0.9];
export const OPGELOST_AFKOEL_DAGEN = 25;
export const FASE_VOORUIT_DAGEN = 30;
export const TOON_MS = 4500;
export const RUST_MS = 15000;
export const PRIO_RUST_MS = 4000;

const komma = (v, d = 1) => v.toFixed(d).replace('.', ',');
const rond = (v) => Math.round(v);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function spelerVan(s) { return s.landen[s.speler]; }

function totaalGebouwen(c) {
  let n = 0;
  const g = c?.gebouwen;
  if (!g) return 0;
  const keys = Object.keys(g);
  for (let i = 0; i < keys.length; i++) n += g[keys[i]] || 0;
  return n;
}

function besteWinroute(s) {
  const b = s.blokken.find((x) => x.id === s.spelerBlok);
  const c = spelerVan(s);
  if (!b || !c) return null;
  let best = null;
  const V = s.pack.verhaal?.overwinning || [];
  for (let i = 0; i < V.length; i++) {
    const o = V[i];
    let v = 0;
    let kort = '';
    if (o.type === 'aandeel_productie') {
      v = b.aandeel / Math.max(0.01, o.drempel);
      kort = `${rond(b.aandeel * 100)}% van ${rond(o.drempel * 100)}%`;
    } else if (o.type === 'aantal_landen') {
      v = b.leden / Math.max(1, o.drempel);
      kort = `${b.leden} van ${o.drempel} landen`;
    } else if (o.type === 'tech_factor') {
      v = (c.A - 1) / Math.max(0.01, o.drempel - 1);
      kort = `tech ${komma(c.A, 2)} van ${komma(o.drempel)}`;
    } else continue;
    v = Math.max(0, Math.min(1, v));
    if (!best || v > best.v) best = { type: o.type, naam: o.naam, v, kort };
  }
  return best;
}

// Compacte momentopname van de spelstand (puur, leest alleen).
export function momentumFoto(s, lijst = null) {
  const c = spelerVan(s);
  const sb = s.spelerBlok;
  const leden = [];
  for (let i = 0; i < s.landen.length; i++) leden.push(s.landen[i].alignment === sb ? 1 : 0);
  const eigenPartij = [sb, `land:${s.speler}`];
  let oorlogen = 0;
  for (let i = 0; i < (s.oorlogen?.length ?? 0); i++) {
    const o = s.oorlogen[i];
    if (eigenPartij.includes(o.a) || eigenPartij.includes(o.b)) oorlogen += 1;
  }
  let kolonies = 0;
  for (let i = 0; i < (s.kolonies?.length ?? 0); i++) if (s.kolonies[i].land === s.speler) kolonies += 1;
  const haarden = [];
  for (let i = 0; i < (s.brandhaarden?.length ?? 0); i++) if (s.brandhaarden[i].land === s.speler) haarden.push(s.brandhaarden[i].id);
  const ts = lijst ?? toestand(s);
  const tekorten = [];
  for (let i = 0; i < ts.length; i++) if (ts[i].niveau === 'rood' || ts[i].niveau === 'oranje') tekorten.push(ts[i].r);
  const verdragenActief = [];
  const verdragenOpen = [];
  const verdragenGebroken = [];
  const vLijst = s.verdragen || [];
  for (let i = 0; i < vLijst.length; i++) {
    const v = vLijst[i];
    if (!v || (v.a !== s.speler && v.b !== s.speler)) continue;
    const partner = v.a === s.speler ? v.b : v.a;
    if (v.status === 'actief') verdragenActief.push({ id: v.id, soort: v.soort, partner });
    else if (v.status === 'open' && v.b === s.speler) verdragenOpen.push({ id: v.id, soort: v.soort, partner });
    else if (v.status === 'gebroken') verdragenGebroken.push({ id: v.id, soort: v.soort, partner, breker: v.breker ?? null });
  }
  return {
    dag: s.dag,
    faseIdx: s.faseIdx ?? 0,
    Y: c?.Y ?? 0,
    gebouwen: totaalGebouwen(c),
    leden,
    kolonies,
    doorbraken: (c?.doorbraken ?? []).slice(),
    haarden,
    oorlogen,
    tekorten,
    verdragenActief,
    verdragenOpen,
    verdragenGebroken,
    winroute: besteWinroute(s),
    logLaatste: s.log?.[s.log.length - 1] ?? null,
    uitkomst: !!s.uitkomst,
  };
}

// Eén eerlijk, concreet vooruitzicht: wat er binnenkort klaar is of dichtbij komt ("nog één beurt").
export function volgendVooruitzicht(s) {
  if (!s || s.uitkomst) return null;
  const c = spelerVan(s);
  const P = s.pack;
  let kortst = null;
  for (let i = 0; i < (c.bouw?.length ?? 0); i++) {
    const b = c.bouw[i];
    const d = Math.max(0, b.klaar - s.dag);
    const g = P.gebouwIndex[b.gebouw];
    if (!kortst || d < kortst.d) kortst = { d, tekst: `${g?.icoon ?? '🏗'} ${g?.naam ?? b.gebouw} klaar over ${d} ${d === 1 ? 'dag' : 'dagen'}` };
  }
  for (let i = 0; i < (c.training?.length ?? 0); i++) {
    const t = c.training[i];
    const d = Math.max(0, t.klaar - s.dag);
    const e = P.eenheden?.find((x) => x.id === t.type);
    if (!kortst || d < kortst.d) kortst = { d, tekst: `${e?.icoon ?? '🪖'} ${e?.naam ?? t.type} klaar over ${d} ${d === 1 ? 'dag' : 'dagen'}` };
  }
  if (c.doorbraakBezig) {
    const d = Math.max(0, c.doorbraakBezig.klaar - s.dag);
    const db = P.doorbraakIndex?.[c.doorbraakBezig.id];
    if (!kortst || d < kortst.d) kortst = { d, tekst: `${db?.icoon ?? '🔬'} ${db?.naam ?? c.doorbraakBezig.id} klaar over ${d} ${d === 1 ? 'dag' : 'dagen'}` };
  }
  if (kortst) return kortst.tekst;
  const fasen = P.verhaal?.fasen || [];
  const volgende = fasen[(s.faseIdx ?? 0) + 1];
  if (volgende && typeof volgende.vanaf_dag === 'number') {
    const d = volgende.vanaf_dag - s.dag;
    if (d > 0 && d <= FASE_VOORUIT_DAGEN) return `★ Fase ${volgende.naam} over ${d} ${d === 1 ? 'dag' : 'dagen'}`;
  }
  const vLijst = s.verdragen || [];
  for (let i = 0; i < vLijst.length; i++) {
    const v = vLijst[i];
    if (v?.status === 'open' && v.b === s.speler) {
      const partner = s.landen[v.a]?.naam ?? 'Buurland';
      const def = P.verdragIndex?.[v.soort];
      const d = Math.max(0, (v.tot ?? s.dag) - s.dag);
      return `✉ ${partner}: ${def?.naam ?? v.soort} (${d} d)`;
    }
  }
  const w = besteWinroute(s);
  if (w && w.v >= 0.35 && w.v < 1) return `🎯 ${w.naam}: ${w.kort}`;
  return null;
}

export function maakMomentumGeheugen(s = null, lijst = null) {
  const g = { state: null, startDag: 0, startY: 1, startGebouwen: 0, foto: null, gemeld: new Set(), opgelostOp: {} };
  if (s) ijkGeheugen(g, s, lijst);
  return g;
}

export function ijkGeheugen(geheugen, s, lijst = null) {
  const foto = momentumFoto(s, lijst);
  geheugen.state = s;
  geheugen.startDag = s.dag;
  geheugen.startY = Math.max(1, foto.Y);
  geheugen.startGebouwen = foto.gebouwen;
  geheugen.foto = foto;
  geheugen.gemeld = new Set();
  geheugen.opgelostOp = {};
  return geheugen;
}

function nieuweLogRegels(vorige, state) {
  const log = state.log || [];
  if (!vorige?.logLaatste) return [];
  const idx = log.lastIndexOf(vorige.logLaatste);
  if (idx >= 0) return log.slice(idx + 1);
  return log.filter((l) => l.dag > vorige.dag);
}

// Detecteert nieuwe echte mijlpalen sinds de vorige foto (puur: muteert alleen `geheugen`, nooit `state`).
export function detecteerMijlpalen(geheugen, s, lijst = null) {
  if (!s || s.replay || s.uitkomst) return [];
  if (s !== geheugen.state || !geheugen.foto || s.dag < geheugen.foto.dag || s.dag - geheugen.foto.dag > 30) {
    ijkGeheugen(geheugen, s, lijst);
    return [];
  }
  if (s.dag === geheugen.foto.dag) return [];

  const vorige = geheugen.foto;
  const nu = momentumFoto(s, lijst);
  geheugen.foto = nu;

  const P = s.pack;
  const uit = [];
  const voegToe = (m) => uit.push(m);

  // 1. Nieuwe fase
  if (nu.faseIdx > vorige.faseIdx && nu.faseIdx > 0) {
    const sl = `fase:${nu.faseIdx}`;
    if (!geheugen.gemeld.has(sl)) {
      geheugen.gemeld.add(sl);
      const naam = P.verhaal?.fasen?.[nu.faseIdx]?.naam ?? 'nieuwe fase';
      voegToe({ sleutel: sl, soort: 'mijlpaal', prio: 5, icoon: '★', titel: `Fase ${naam} bereikt`, klank: 'fase' });
    }
  }

  // 2. Nieuw land in je blok
  for (let i = 0; i < nu.leden.length; i++) {
    if (i === s.speler || !nu.leden[i] || vorige.leden[i]) continue;
    const sl = `land:${i}`;
    if (!geheugen.gemeld.has(sl)) {
      geheugen.gemeld.add(sl);
      voegToe({ sleutel: sl, soort: 'diplomatie', prio: 5, icoon: '🤝', titel: `${s.landen[i]?.naam ?? 'Buurland'} sluit zich aan`, klank: 'mijlpaal', naar: { land: i } });
    }
  }

  // 3. Vrede gesloten
  if (nu.oorlogen < vorige.oorlogen) {
    voegToe({ sleutel: `vrede:${s.dag}`, soort: 'diplomatie', prio: 4, icoon: '🕊', titel: 'Vrede gesloten', klank: 'akkoord' });
  }

  // 3b. Verdragen: gesloten (eerste verdrag of verdedigingspact), nieuw inkomend voorstel, of partnerbreuk (C23)
  const hadActief = (id) => (vorige.verdragenActief || []).some((x) => x.id === id);
  const hadOpen = (id) => (vorige.verdragenOpen || []).some((x) => x.id === id);
  const hadBreuk = (id) => (vorige.verdragenGebroken || []).some((x) => x.id === id);
  for (let i = 0; i < (nu.verdragenGebroken?.length ?? 0); i++) {
    const v = nu.verdragenGebroken[i];
    if (hadBreuk(v.id) || v.breker === s.speler) continue;
    const sl = `verdrag-breuk:${v.id}`;
    if (!geheugen.gemeld.has(sl)) {
      geheugen.gemeld.add(sl);
      const def = P.verdragIndex?.[v.soort];
      const partnerNaam = s.landen[v.partner]?.naam ?? 'Partner';
      voegToe({ sleutel: sl, soort: 'breuk', prio: 5, icoon: '💔', titel: `${partnerNaam} breekt ${def?.naam ?? v.soort}`, klank: 'verdrag_breuk', naar: { land: v.partner } });
    }
  }
  for (let i = 0; i < (nu.verdragenActief?.length ?? 0); i++) {
    const v = nu.verdragenActief[i];
    if (hadActief(v.id)) continue;
    const def = P.verdragIndex?.[v.soort];
    const partnerNaam = s.landen[v.partner]?.naam ?? 'Buurland';
    const isPact = String(v.soort ?? '').includes('verdedig') || String(v.soort ?? '').includes('bond');
    if (isPact) {
      const sl = `verdedigingspact:${v.id}`;
      if (!geheugen.gemeld.has(sl)) {
        geheugen.gemeld.add(sl);
        geheugen.gemeld.add('eerste-verdrag');
        voegToe({ sleutel: sl, soort: 'diplomatie', prio: 5, icoon: def?.icoon || '🛡', titel: `${def?.naam ?? 'Verdedigingspact'} met ${partnerNaam}`, klank: 'verdrag_gesloten', naar: { land: v.partner } });
      }
    } else if (!geheugen.gemeld.has('eerste-verdrag')) {
      geheugen.gemeld.add('eerste-verdrag');
      voegToe({ sleutel: 'eerste-verdrag', soort: 'diplomatie', prio: 4, icoon: def?.icoon || '📜', titel: `Eerste verdrag: ${def?.naam ?? v.soort} met ${partnerNaam}`, klank: 'verdrag_gesloten', naar: { land: v.partner } });
    }
  }
  for (let i = 0; i < (nu.verdragenOpen?.length ?? 0); i++) {
    const v = nu.verdragenOpen[i];
    if (hadOpen(v.id)) continue;
    const sl = `verdrag-voorstel:${v.id}`;
    if (!geheugen.gemeld.has(sl)) {
      geheugen.gemeld.add(sl);
      const def = P.verdragIndex?.[v.soort];
      const partnerNaam = s.landen[v.partner]?.naam ?? 'Buurland';
      voegToe({ sleutel: sl, soort: 'diplomatie', prio: 3, icoon: '✉', titel: `${partnerNaam} stelt ${def?.naam ?? v.soort} voor`, klank: 'akkoord', naar: { land: v.partner } });
    }
  }

  // 4. Eerste kolonie gesticht
  if (vorige.kolonies === 0 && nu.kolonies > 0 && !geheugen.gemeld.has('eerste-kolonie')) {
    geheugen.gemeld.add('eerste-kolonie');
    voegToe({ sleutel: 'eerste-kolonie', soort: 'mijlpaal', prio: 4, icoon: '🚩', titel: 'Eerste kolonie gesticht', klank: 'mijlpaal' });
  }

  // 4b. Landelijke doorbraak behaald
  for (let i = 0; i < nu.doorbraken.length; i++) {
    const id = nu.doorbraken[i];
    if (vorige.doorbraken.includes(id)) continue;
    const sl = `doorbraak:${id}`;
    if (!geheugen.gemeld.has(sl)) {
      geheugen.gemeld.add(sl);
      const db = P.doorbraakIndex?.[id];
      voegToe({ sleutel: sl, soort: 'mijlpaal', prio: 5, icoon: db?.icoon || '🔬', titel: `Doorbraak behaald: ${db?.naam ?? id}`, klank: 'mijlpaal' });
    }
  }

  // 5. Winroute binnen handbereik (75% en 90%)
  if (nu.winroute) {
    for (let i = 0; i < WIN_DREMPELS.length; i++) {
      const d = WIN_DREMPELS[i];
      const sl = `win:${nu.winroute.type}:${d}`;
      if (!geheugen.gemeld.has(sl) && (vorige.winroute?.v ?? 0) < d && nu.winroute.v >= d && nu.winroute.v < 1) {
        geheugen.gemeld.add(sl);
        voegToe({ sleutel: sl, soort: 'groei', prio: 4, icoon: '🎯', titel: `${nu.winroute.naam} op ${rond(nu.winroute.v * 100)}%`, klank: 'mijlpaal' });
      }
    }
  }

  // 6. Brandhaard bedwongen (alleen als log 'Opgelost:' meldt, niet bij uitbarsting)
  if (vorige.haarden.length > nu.haarden.length) {
    const nieuwLog = nieuweLogRegels(vorige, s);
    for (let i = 0; i < nieuwLog.length; i++) {
      if (nieuwLog[i].tekst?.startsWith('Opgelost:')) {
        voegToe({ sleutel: `haard:${s.dag}`, soort: 'opgelost', prio: 4, icoon: '🛡', titel: 'Brandhaard bedwongen', klank: 'opgelost' });
        break;
      }
    }
  }

  // 7. Tekort opgelost (rood of oranje → weer in balans)
  for (let i = 0; i < vorige.tekorten.length; i++) {
    const r = vorige.tekorten[i];
    if (nu.tekorten.includes(r)) continue;
    if (s.dag - (geheugen.opgelostOp[r] ?? -999) < OPGELOST_AFKOEL_DAGEN) continue;
    geheugen.opgelostOp[r] = s.dag;
    const res = P.resIndex[r];
    voegToe({ sleutel: `opgelost:${r}:${s.dag}`, soort: 'opgelost', prio: 3, icoon: res?.icoon || '✨', titel: `${res?.naam ?? r} weer in balans`, klank: 'opgelost' });
  }

  // 8. Groeisprong productie
  const factor = nu.Y / Math.max(1, geheugen.startY);
  const vorigeFactor = vorige.Y / Math.max(1, geheugen.startY);
  for (let i = 0; i < GROEI_DREMPELS.length; i++) {
    const d = GROEI_DREMPELS[i];
    const sl = `groei:${d}`;
    if (!geheugen.gemeld.has(sl) && vorigeFactor < d && factor >= d) {
      geheugen.gemeld.add(sl);
      const label = d >= 2 ? `×${rond(d)}` : `+${rond((d - 1) * 100)}%`;
      voegToe({ sleutel: sl, soort: 'groei', prio: 3, icoon: '📈', titel: `Productie gegroeid (${label})`, klank: 'mijlpaal' });
    }
  }

  // 9. Eerste gebouw opgeleverd & bouwkadans
  const gebouwd = nu.gebouwen - geheugen.startGebouwen;
  const vorigGebouwd = vorige.gebouwen - geheugen.startGebouwen;
  if (vorigGebouwd <= 0 && gebouwd >= 1 && !geheugen.gemeld.has('eerste-gebouw')) {
    geheugen.gemeld.add('eerste-gebouw');
    voegToe({ sleutel: 'eerste-gebouw', soort: 'mijlpaal', prio: 2, icoon: '🏗', titel: 'Eerste gebouw opgeleverd', klank: 'mijlpaal' });
  } else {
    for (let i = 0; i < BOUW_DREMPELS.length; i++) {
      const n = BOUW_DREMPELS[i];
      const sl = `bouw:${n}`;
      if (!geheugen.gemeld.has(sl) && vorigGebouwd < n && gebouwd >= n) {
        geheugen.gemeld.add(sl);
        voegToe({ sleutel: sl, soort: 'mijlpaal', prio: 2, icoon: '🔨', titel: `${n} gebouwen opgeleverd`, klank: 'mijlpaal' });
      }
    }
  }

  if (!uit.length) return uit;
  uit.sort((a, b) => b.prio - a.prio);
  const vooruitzicht = volgendVooruitzicht(s);
  for (let i = 0; i < uit.length; i++) uit[i].vooruitzicht = vooruitzicht;
  return uit;
}

// ---------- DOM-laag ----------

const ONDERWERP = { fase: 'fase', doorbraak: 'doorbraak', 'eerste-kolonie': 'kolonie' };

export function maakMomentum(api) {
  const { ui } = api;
  const onderpaneel = api.onderpaneel ?? onderpaneelStd;
  const $ = (q) => document.querySelector(q);
  const wrap = $('#kaart-wrap');
  if (!wrap) return null;

  const el = document.createElement('div');
  el.id = 'momentum-kaart';
  el.className = 'momentum-kaart';
  el.hidden = true;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  wrap.append(el);

  const st = {
    geheugen: maakMomentumGeheugen(),
    actief: null,
    getoondOp: 0,
    laatsteMs: -Infinity,
    fout: false,
    nu: 0,
  };

  function geblokkeerd(s) {
    return !s || s.replay || s.uitkomst || ui.modal || ui.tutorial || ui.tip || onderpaneel.huidig() || $('#spel')?.hidden;
  }

  function verberg() {
    st.actief = null;
    el.hidden = true;
    api.regie?.laat('momentum');
  }

  function toon(m, now) {
    st.actief = m;
    st.getoondOp = now;
    st.laatsteMs = now;
    el.dataset.soort = m.soort;
    el.innerHTML = `<span class="mm-ico" aria-hidden="true">${esc(m.icoon)}</span>`
      + `<span class="mm-tekst"><b class="mm-titel">${esc(m.titel)}</b>`
      + `${m.vooruitzicht ? `<span class="mm-sub">Volgende: ${esc(m.vooruitzicht)}</span>` : ''}</span>`
      + `<button type="button" class="mm-sluit" aria-label="Sluiten">✕</button>`;
    el.hidden = false;
    el.classList.remove('mm-in');
    void el.offsetWidth;
    el.classList.add('mm-in');
    try { window.dispatchEvent(new CustomEvent('mijlpaal', { detail: m })); } catch { /* geen window */ }
  }

  el.addEventListener('click', (e) => {
    const m = st.actief;
    if (e.target.closest('.mm-sluit')) { verberg(); return; }
    if (m?.naar?.land != null && api.doelbalk?.gaNaar) api.doelbalk.gaNaar(m.naar);
    verberg();
  });

  function stap(now) {
    const s = ui.state;
    if (!s) { verberg(); return; }
    if (st.actief && (now - st.getoondOp >= TOON_MS || geblokkeerd(s))) verberg();
    const lijst = detecteerMijlpalen(st.geheugen, s);
    if (!lijst.length || geblokkeerd(s)) return;
    const top = lijst[0];
    const wacht = top.prio >= 5 ? PRIO_RUST_MS : RUST_MS;
    if (now - st.laatsteMs < wacht) return;
    if (!api.regie) { toon(top, now); return; }
    // C24: op zijn beurt; over een fase, doorbraak of kolonie kwam al een melding.
    api.regie.leg({
      naam: 'momentum', prio: PRIO.momentum, duur: TOON_MS, houdbaar: 8000, onderwerp: ONDERWERP[top.sleutel.split(':')[0]] ?? null,
      kan: () => ui.state === s && !geblokkeerd(s), toon: () => toon(top, st.nu), weg: verberg, terug: true,
    });
  }

  function lus(now) {
    requestAnimationFrame(lus);
    st.nu = now;
    if (st.fout) return;
    try { stap(now); } catch (err) { st.fout = true; verberg(); console.error('momentum', err); }
  }
  requestAnimationFrame(lus);

  return { verberg, huidig: () => st.actief, geheugen: () => st.geheugen };
}
