// Scenario-uitdagingen in de browser (C21): startschermkaarten, in-game voortgangsbalk, intro,
// einduitslag met medailles en lokale opslag ('machtsbalans.scenarios').
// De engine blijft 100% los van browseropslag en DOM; deze module heeft geen eigen klok.

import { SCENARIOS, scenarioVan, scenarioInstellingen, scenarioVoortgang } from '../engine/scenarios.js';

const OPSLAG_SLEUTEL = 'machtsbalans.scenarios';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const MEDAILLES = {
  brons: { rang: 1, naam: 'Brons', icoon: '🥉', klasse: 'sc-brons' },
  zilver: { rang: 2, naam: 'Zilver', icoon: '🥈', klasse: 'sc-zilver' },
  goud: { rang: 3, naam: 'Goud', icoon: '🥇', klasse: 'sc-goud' },
};

const MOEILIJKHEID_NAAM = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };

export function medailleRang(m) {
  return MEDAILLES[m]?.rang ?? 0;
}

export function medailleMeta(m) {
  return MEDAILLES[m] ?? null;
}

// ---------- lokale opslag (pure kern + browserlaag) ----------

let geheugen = null;

function schoonRecord(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const uit = {};
  for (let i = 0; i < SCENARIOS.length; i++) {
    const id = SCENARIOS[i].id;
    const r = v[id];
    if (!r || typeof r !== 'object') continue;
    const medaille = MEDAILLES[r.medaille] ? r.medaille : null;
    const snelsteDag = Number.isInteger(r.snelsteDag) && r.snelsteDag > 0 ? r.snelsteDag : null;
    const pogingen = Number.isInteger(r.pogingen) && r.pogingen >= 0 ? r.pogingen : 0;
    const gehaald = Number.isInteger(r.gehaald) && r.gehaald >= 0 ? r.gehaald : 0;
    const geteld = Array.isArray(r.geteld) ? r.geteld.filter((x) => typeof x === 'string').slice(-30) : [];
    uit[id] = { medaille, snelsteDag, pogingen, gehaald, geteld };
  }
  return uit;
}

export function leesScenarioResultaten() {
  try {
    if (typeof localStorage === 'undefined') return geheugen ? structuredClone(geheugen) : {};
    const tekst = localStorage.getItem(OPSLAG_SLEUTEL);
    if (tekst == null) return geheugen ? structuredClone(geheugen) : {};
    return schoonRecord(JSON.parse(tekst));
  } catch {
    return geheugen ? structuredClone(geheugen) : {};
  }
}

function schrijfScenarioResultaten(data) {
  geheugen = structuredClone(data);
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(OPSLAG_SLEUTEL, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Pure update-functie zodat tools/scenariostest.mjs de medaille- en recordlogica zonder browser kan testen.
export function voegScenarioResultaatToe(alle, scenarioId, { runId, gewonnen, dag, medaille }) {
  const kopie = schoonRecord(alle);
  const oud = kopie[scenarioId] ?? { medaille: null, snelsteDag: null, pogingen: 0, gehaald: 0, geteld: [] };
  if (runId && oud.geteld.includes(runId)) {
    return { alle: kopie, record: oud, nieuwRecord: false, alGeteld: true };
  }
  const nieuwMedaille = gewonnen && medailleRang(medaille) > medailleRang(oud.medaille) ? medaille : oud.medaille;
  const nieuwSnelste = gewonnen && Number.isFinite(dag) && (oud.snelsteDag == null || dag < oud.snelsteDag)
    ? Math.round(dag)
    : oud.snelsteDag;
  const nieuwRecord = gewonnen && (
    medailleRang(medaille) > medailleRang(oud.medaille)
    || (oud.snelsteDag != null && dag < oud.snelsteDag)
    || oud.snelsteDag == null
  );
  const geteld = runId ? [...oud.geteld, runId].slice(-30) : oud.geteld;
  const record = {
    medaille: nieuwMedaille,
    snelsteDag: nieuwSnelste,
    pogingen: oud.pogingen + 1,
    gehaald: oud.gehaald + (gewonnen ? 1 : 0),
    geteld,
  };
  kopie[scenarioId] = record;
  return { alle: kopie, record, nieuwRecord, alGeteld: false };
}

export function bewaarScenarioResultaat(state) {
  const id = state?.instellingen?.scenario;
  if (!id || !state?.uitkomst || state.replayDoel) return null;
  const u = state.uitkomst;
  const runId = `${id}-${state.instellingen.seed}-${u.dag}-${state.orders.length}-${u.spelerWint ? 1 : 0}`;
  const res = voegScenarioResultaatToe(leesScenarioResultaten(), id, {
    runId,
    gewonnen: !!u.spelerWint,
    dag: u.dag ?? state.dag,
    medaille: u.medaille ?? null,
  });
  if (!res.alGeteld) schrijfScenarioResultaten(res.alle);
  return { ...res.record, nieuwRecord: res.nieuwRecord };
}

// ---------- startscherm ----------

let bron = null; // { packs, start }

export function toonScenarios(packs, start) {
  bron = { packs, start };
  vernieuwScenarios();
}

export function vernieuwScenarios() {
  const el = typeof document !== 'undefined' ? document.getElementById('scenarios') : null;
  if (!el || !bron) return;
  const geldig = [];
  for (let i = 0; i < SCENARIOS.length; i++) {
    const sc = SCENARIOS[i];
    const p = bron.packs.find((x) => x.pack?.meta?.id === sc.wereld && !x.rapport.fouten.length);
    if (p) geldig.push({ sc, pack: p.pack });
  }
  if (!geldig.length) { el.hidden = true; el.innerHTML = ''; return; }
  const res = leesScenarioResultaten();
  let behaald = 0;
  for (let i = 0; i < geldig.length; i++) if (res[geldig[i].sc.id]?.medaille) behaald += 1;

  el.hidden = false;
  // C21-samen: ingeklapt (een <details>), zodat het startscherm één grote knop Speel houdt.
  el.innerHTML = `<summary class="sc-kop">
      <span>Scenario-uitdagingen</span>
      <span class="zacht">${behaald} van ${geldig.length} medailles</span>
    </summary>
    <p class="zacht sc-uitleg">Korte, herspeelbare opdrachten (220–300 d) met vaste start en eerlijke medaillecriteria vooraf.</p>
    <div class="sc-grid">${geldig.map(({ sc }) => {
      const r = res[sc.id];
      const m = medailleMeta(r?.medaille);
      const badge = m
        ? `<span class="sc-badge ${m.klasse}" title="${esc(m.naam)}${r.snelsteDag ? ` · snelste dag ${r.snelsteDag}` : ''}">${m.icoon} ${esc(m.naam)}${r.snelsteDag ? ` · ${r.snelsteDag} d` : ''}</span>`
        : '<span class="sc-badge sc-leeg">Nog open</span>';
      return `<article class="sc-kaart" data-scenario-kaart="${esc(sc.id)}">
        <div class="sc-kaart-kop">
          <b><span aria-hidden="true">${sc.icoon}</span> ${esc(sc.naam)}</b>
          ${badge}
        </div>
        <div class="sc-meta zacht">${esc(sc.wereldNaam)} · ${esc(sc.landNaam)} · max ${sc.duur} d · ${esc(MOEILIJKHEID_NAAM[sc.moeilijkheid] ?? sc.moeilijkheid)}</div>
        <p class="sc-doel">${esc(sc.doelKort)}</p>
        <div class="sc-medailles zacht">
          <span>🥉 ${esc(sc.medailleTekst.brons)}</span>
          <span>🥈 ${esc(sc.medailleTekst.zilver)}</span>
          <span>🥇 ${esc(sc.medailleTekst.goud)}</span>
        </div>
        <div class="sc-actie">
          <button type="button" class="knop primair sc-speel" data-scenario="${esc(sc.id)}">Start scenario</button>
          ${r?.pogingen ? `<span class="zacht sc-pogingen">${r.pogingen} ${r.pogingen === 1 ? 'poging' : 'pogingen'}</span>` : ''}
        </div>
      </article>`;
    }).join('')}</div>`;

  for (const knop of el.querySelectorAll('[data-scenario]')) {
    knop.onclick = () => {
      const id = knop.dataset.scenario;
      const item = geldig.find((x) => x.sc.id === id);
      if (!item) return;
      bron.start(item.pack, scenarioInstellingen(item.pack, id));
    };
  }
}

// ---------- intro & eindscherm (puur HTML) ----------

export function scenarioIntroHtml(state) {
  const sc = scenarioVan(state?.instellingen?.scenario);
  if (!sc) return '';
  return `<div class="sc-intro">
    <div class="sc-intro-kop"><b>${sc.icoon} Scenario · ${esc(sc.naam)}</b><span class="num">max ${sc.duur} d</span></div>
    <p>${esc(sc.samenvatting)}</p>
    <p class="zacht sc-intro-start">${esc(sc.startUitleg)}</p>
    <div class="sc-medailles">
      <span>🥉 <b>Brons:</b> ${esc(sc.medailleTekst.brons)}</span>
      <span>🥈 <b>Zilver:</b> ${esc(sc.medailleTekst.zilver)}</span>
      <span>🥇 <b>Goud:</b> ${esc(sc.medailleTekst.goud)}</span>
    </div>
  </div>`;
}

export function scenarioEindeHtml(state, opgeslagen = null) {
  const v = scenarioVoortgang(state);
  if (!v) return '';
  const sc = v.scenario;
  const u = state.uitkomst ?? {};
  const gewonnen = !!u.spelerWint;
  const m = medailleMeta(u.medaille ?? (gewonnen ? v.medaille : null));
  const besteM = medailleMeta(opgeslagen?.medaille);
  return `<div class="einde-scenario ${gewonnen ? 'gewonnen' : 'verloren'}">
    <div class="es-kop">
      <span>${sc.icoon} Scenario · ${esc(sc.naam)}</span>
      ${m ? `<span class="sc-badge ${m.klasse}">${m.icoon} ${esc(m.naam)}</span>` : '<span class="sc-badge sc-mis">Niet gehaald</span>'}
    </div>
    <p class="es-samenvatting">${gewonnen
      ? `Voltooid op <b>dag ${u.dag ?? state.dag}</b> van ${sc.duur}.${opgeslagen?.nieuwRecord ? ' <span class="goed">Nieuw persoonlijk record!</span>' : ''}`
      : esc(u.tekst || v.verliesReden || 'Doel niet binnen de limiet gehaald.')}</p>
    <ul class="es-stappen">${v.stappen.map((s) => `<li class="${s.ok ? 'goed' : 'zacht'}"><span>${s.ok ? '✓' : '○'} ${esc(s.label)}</span><span class="num">${esc(s.tekst)}</span></li>`).join('')}</ul>
    <div class="sc-medailles zacht">
      <span>🥉 ${esc(sc.medailleTekst.brons)}</span>
      <span>🥈 ${esc(sc.medailleTekst.zilver)}</span>
      <span>🥇 ${esc(sc.medailleTekst.goud)}</span>
    </div>
    ${besteM && opgeslagen?.snelsteDag ? `<p class="zacht es-beste">Jouw beste in deze browser: ${besteM.icoon} <b>${esc(besteM.naam)}</b> (dag ${opgeslagen.snelsteDag} · ${opgeslagen.pogingen} ${opgeslagen.pogingen === 1 ? 'poging' : 'pogingen'}).</p>` : ''}
  </div>`;
}

// ---------- in-game slanke voortgangsbalk ----------

export function maakScenarioBalk({ ui }) {
  let open = false;
  let laatsteHtml = '';

  function verberg() {
    const el = typeof document !== 'undefined' ? document.getElementById('scenario-balk') : null;
    if (el) { el.hidden = true; el.classList.remove('open'); }
    open = false;
    laatsteHtml = '';
  }

  function start() {
    open = false;
    laatsteHtml = '';
    tick();
  }

  function tick() {
    const el = typeof document !== 'undefined' ? document.getElementById('scenario-balk') : null;
    if (!el) return;
    const s = ui.state;
    const verborgen = !s || !s.instellingen?.scenario || s.uitkomst || ui.modal || ui.tutorial || ui.tip;
    if (verborgen) {
      if (!el.hidden) el.hidden = true;
      return;
    }
    const v = scenarioVoortgang(s);
    if (!v) { el.hidden = true; return; }

    const pct = Math.round(v.voortgang * 100);
    const kans = medailleMeta(v.kansMedaille);
    const dringend = v.over <= 30;
    const detail = open ? `<div class="sb-detail">
        <ul class="sb-stappen">${v.stappen.map((st) => `<li class="${st.ok ? 'goed' : ''}"><span>${st.ok ? '✓' : '○'} ${esc(st.label)}</span><span class="num">${esc(st.tekst)}</span></li>`).join('')}</ul>
        <div class="sb-medailles zacht">
          <span>🥉 ${esc(v.scenario.medailleTekst.brons)}</span>
          <span>🥈 ${esc(v.scenario.medailleTekst.zilver)}</span>
          <span>🥇 ${esc(v.scenario.medailleTekst.goud)}</span>
        </div>
      </div>` : '';
    const html = `<button type="button" class="sb-rij${dringend ? ' dringend' : ''}" data-sb="toggle" aria-expanded="${open}">
        <span class="sb-naam"><span aria-hidden="true">${v.scenario.icoon}</span> ${esc(v.scenario.naam)}</span>
        <span class="sb-tijd num">${v.over} d over</span>
        <span class="sb-balk" aria-hidden="true"><span style="width:${pct}%"></span></span>
        <span class="sb-pct num">${pct}%</span>
        ${kans ? `<span class="sb-kans" title="Hoogst haalbare medaille: ${esc(kans.naam)}">${kans.icoon}</span>` : ''}
        <span class="sb-pijl" aria-hidden="true">${open ? '▴' : '▾'}</span>
      </button>${detail}`;

    el.hidden = false;
    el.classList.toggle('open', open);
    if (html === laatsteHtml) return;
    laatsteHtml = html;
    el.innerHTML = html;
    const knop = el.querySelector('[data-sb="toggle"]');
    if (knop) knop.onclick = () => { open = !open; laatsteHtml = ''; tick(); };
  }

  return { start, tick, verberg };
}
