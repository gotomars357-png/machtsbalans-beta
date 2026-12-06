// Huis- & Trofeeënbalk en verrijkte wereldkaarten voor het startscherm (C23).
// Leest alleen uit huis.js, scenarios.js en de geladen packs; schrijft nooit naar state of localStorage.
// Puur en deterministisch: geen Date, geen performance.now, geen Math.random, en zonder browser-DOM testbaar in Node.

import { leesHuis, isVrij } from './huis.js';
import { leesScenarioResultaten, medailleMeta } from './scenarios.js';
import { SCENARIOS } from '../engine/scenarios.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const WERELD_STIJL = Object.freeze({
  'drie-zeeen': Object.freeze({ icoon: '⚡', thema: 'Energie, chips & AI', tint: '#4c8ef7' }),
  'koude-front': Object.freeze({ icoon: '🛰', thema: 'Olie, staal & raketten', tint: '#e06c5c' }),
  archipel: Object.freeze({ icoon: '⚓', thema: 'Eilanden & zeehandel', tint: '#38bdf8' }),
  woestijn: Object.freeze({ icoon: '☀', thema: 'Zon, oases & kanalen', tint: '#f59e0b' }),
  minimaal: Object.freeze({ icoon: '🧪', thema: 'Makers-voorbeeld', tint: '#8496a9', maker: true }),
});

// Data-gedreven sfeer- en basisgegevens voor één wereld (werkt ook op eigen World Packs).
export function wereldSfeer(pack) {
  const id = pack?.meta?.id ?? '';
  const vast = WERELD_STIJL[id];
  const jaar = Number.isFinite(pack?.meta?.tijd?.startjaar) ? pack.meta.tijd.startjaar : null;
  const landen = pack?.landen?.length ?? 0;
  const blokken = pack?.blokken?.length ?? 0;
  if (vast) {
    return {
      icoon: vast.icoon,
      thema: vast.thema,
      tint: vast.tint,
      maker: !!vast.maker,
      jaar,
      landen,
      blokken,
    };
  }
  const historisch = pack?.meta?.classificatie === 'historisch' || (jaar != null && jaar < 2000);
  return {
    icoon: historisch ? '🏛' : '🌍',
    thema: historisch ? 'Historische wereld' : 'Eigen wereld',
    tint: '#f0b429',
    maker: false,
    jaar,
    landen,
    blokken,
  };
}

// Pure aggregatie van alle behaalde scenario-medailles, vrijgespeelde doctrines en gewonnen werelden.
export function verzamelTrofeeen(packs = [], { huis = null, scenarios = null } = {}) {
  const h = huis ?? leesHuis();
  const scRes = scenarios ?? leesScenarioResultaten();
  const geldig = [];
  for (let i = 0; i < packs.length; i++) {
    const p = packs[i];
    if (p?.pack && !p.rapport?.fouten?.length) geldig.push(p.pack);
  }
  const geldigIds = new Set();
  for (let i = 0; i < geldig.length; i++) geldigIds.add(geldig[i].meta.id);

  // Scenario-medailles tellen voor alle geladen werelden
  const medailles = { goud: 0, zilver: 0, brons: 0, totaal: 0, max: 0 };
  const scPerWereld = {};
  for (let i = 0; i < SCENARIOS.length; i++) {
    const sc = SCENARIOS[i];
    if (!geldigIds.has(sc.wereld)) continue;
    medailles.max += 1;
    const r = scRes[sc.id];
    const m = r?.medaille && medailleMeta(r.medaille) ? r.medaille : null;
    if (m) {
      medailles[m] += 1;
      medailles.totaal += 1;
    }
    if (!scPerWereld[sc.wereld]) scPerWereld[sc.wereld] = { totaal: 0, behaald: [] };
    scPerWereld[sc.wereld].totaal += 1;
    if (m) scPerWereld[sc.wereld].behaald.push({ id: sc.id, naam: sc.naam, medaille: m, icoon: medailleMeta(m).icoon });
  }

  // Generaties & winsten per wereld (uit je Huis)
  const gens = Array.isArray(h?.generaties) ? h.generaties : [];
  const winstPerWereld = {};
  const gensPerWereld = {};
  let totaalWinsten = 0;
  for (let i = 0; i < gens.length; i++) {
    const g = gens[i];
    if (!g) continue;
    if (g.pack) gensPerWereld[g.pack] = (gensPerWereld[g.pack] ?? 0) + 1;
    if (g.winst) {
      totaalWinsten += 1;
      if (g.pack) winstPerWereld[g.pack] = (winstPerWereld[g.pack] ?? 0) + 1;
    }
  }

  // Doctrines en werelden samenvatten
  const doctrines = { vrij: 0, start: 0, totaal: 0 };
  const werelden = { gewonnen: 0, totaal: 0 };
  const perWereld = {};
  for (let i = 0; i < geldig.length; i++) {
    const pack = geldig[i];
    const id = pack.meta.id;
    const sfeer = wereldSfeer(pack);
    const lijst = Array.isArray(pack.doctrines) ? pack.doctrines : [];
    let dVrij = 0;
    let dStart = 0;
    for (let j = 0; j < lijst.length; j++) {
      if (lijst[j]?.ontgrendel?.start === true) dStart += 1;
      if (isVrij(h, lijst[j])) dVrij += 1;
    }
    const gewonnen = (winstPerWereld[id] ?? 0) > 0;
    if (!sfeer.maker) {
      werelden.totaal += 1;
      if (gewonnen) werelden.gewonnen += 1;
      doctrines.vrij += dVrij;
      doctrines.start += dStart;
      doctrines.totaal += lijst.length;
    }
    const scInfo = scPerWereld[id] ?? { totaal: 0, behaald: [] };
    perWereld[id] = {
      sfeer,
      doctrinesVrij: dVrij,
      doctrinesTotaal: lijst.length,
      gewonnen,
      winsten: winstPerWereld[id] ?? 0,
      generaties: gensPerWereld[id] ?? 0,
      medailles: scInfo.behaald,
      scenariosTotaal: scInfo.totaal,
    };
  }

  const generaties = Number.isInteger(h?.aantal) ? h.aantal : gens.length;
  const nieuwVrij = Math.max(0, doctrines.vrij - doctrines.start);
  const heeftVoortgang = generaties > 0 || medailles.totaal > 0 || nieuwVrij > 0;

  return {
    medailles,
    doctrines,
    werelden,
    generaties,
    winsten: totaalWinsten,
    heeftVoortgang,
    perWereld,
  };
}

const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);

// Pure HTML voor de Huis- & Trofeeënbalk bovenin het startscherm.
export function trofeeenHtml(samenvatting) {
  if (!samenvatting) return '';
  const { medailles, doctrines, werelden, generaties, winsten, heeftVoortgang } = samenvatting;
  const medailleDetail = medailles.totaal > 0
    ? `<span class="tf-meds"><span title="Goud">🥇 ${medailles.goud}</span><span title="Zilver">🥈 ${medailles.zilver}</span><span title="Brons">🥉 ${medailles.brons}</span></span>`
    : `<span class="zacht">0 van ${medailles.max} behaald</span>`;
  const huisWaarde = generaties > 0
    ? `<b>${generaties}</b> ${generaties === 1 ? 'generatie' : 'generaties'}`
    : '<b>Nieuw huis</b>';
  const huisSub = generaties > 0
    ? `${winsten} ${winsten === 1 ? 'overwinning' : 'overwinningen'}`
    : `${werelden.totaal} werelden · ${medailles.max} scenario's`;

  return `<div class="tf-kop">
      <span class="tf-titel">Eregalerij van je huis</span>
      <span class="tf-sub zacht">${heeftVoortgang ? 'Jouw eerlijk verdiende voortgang in deze browser' : 'Kies een wereld of korte uitdaging om te beginnen'}</span>
    </div>
    <div class="tf-grid">
      <div class="tf-vak${medailles.totaal > 0 ? ' actief' : ''}">
        <div class="tf-label">Scenario-medailles</div>
        <div class="tf-waarde num">${medailleDetail}</div>
        <div class="tf-spoor" aria-hidden="true"><span style="width:${pct(medailles.totaal, medailles.max)}%"></span></div>
      </div>
      <div class="tf-vak${werelden.gewonnen > 0 ? ' actief' : ''}">
        <div class="tf-label">Werelden veroverd</div>
        <div class="tf-waarde num"><b>${werelden.gewonnen}</b> <span class="zacht">van ${werelden.totaal}</span></div>
        <div class="tf-spoor" aria-hidden="true"><span style="width:${pct(werelden.gewonnen, werelden.totaal)}%"></span></div>
      </div>
      <div class="tf-vak${doctrines.vrij > doctrines.start ? ' actief' : ''}">
        <div class="tf-label">Doctrines vrij</div>
        <div class="tf-waarde num"><b>${doctrines.vrij}</b> <span class="zacht">van ${doctrines.totaal}</span></div>
        <div class="tf-spoor" aria-hidden="true"><span style="width:${pct(doctrines.vrij, doctrines.totaal)}%"></span></div>
      </div>
      <div class="tf-vak${generaties > 0 ? ' actief' : ''}">
        <div class="tf-label">Kroniek</div>
        <div class="tf-waarde">${huisWaarde}</div>
        <div class="tf-extra zacht">${esc(huisSub)}</div>
      </div>
    </div>`;
}

// Pure HTML voor een verrijkte wereldkaart in #pack-lijst. Behoudt exact [data-pack="<index>"] voor kijk.mjs en tests.
export function wereldKaartHtml(packItem, index, { gekozen = false, info = null } = {}) {
  const m = packItem?.pack?.meta ?? { id: packItem?.item?.id ?? '', naam: packItem?.item?.id ?? '?' };
  const r = packItem?.rapport ?? { fouten: [], waarschuwingen: [] };
  const f = r.fouten?.length ?? 0;
  const w = r.waarschuwingen?.length ?? 0;
  const sfeer = info?.sfeer ?? wereldSfeer(packItem?.pack);
  const status = f
    ? `<span class="slecht">✕ ${f} fout${f > 1 ? 'en' : ''}</span>`
    : w
      ? `<span style="color:var(--accent)">⚠ ${w}</span>`
      : info?.gewonnen
        ? '<span class="pk-gewonnen" title="Je won al eens in deze wereld">★ Gewonnen</span>'
        : '<span class="goed pk-geldig">✓ Klaar</span>';

  const medBadges = info?.medailles?.length
    ? `<span class="pk-chip pk-med" title="${esc(info.medailles.map((x) => `${x.naam}: ${x.medaille}`).join(' · '))}">${info.medailles.map((x) => x.icoon).join('')} ${info.medailles.length}/${info.scenariosTotaal}</span>`
    : '';
  const docBadge = !sfeer.maker && info?.doctrinesTotaal > 0
    ? `<span class="pk-chip${info.doctrinesVrij === info.doctrinesTotaal ? ' pk-vol' : ''}" title="Vrijgespeelde leiderdoctrines in deze wereld">📜 ${info.doctrinesVrij}/${info.doctrinesTotaal} doctrines</span>`
    : '';
  const landBadge = sfeer.landen > 0
    ? `<span class="pk-chip zacht">${sfeer.landen} landen${sfeer.blokken ? ` · ${sfeer.blokken} blokken` : ''}</span>`
    : '';

  return `<button class="pack${gekozen ? ' gekozen' : ''}${sfeer.maker ? ' pack-maker' : ''}" data-pack="${index}" style="--wereld-tint:${esc(sfeer.tint)}">
      <div class="titel">
        <span class="pk-naam"><span class="pk-ico" aria-hidden="true">${sfeer.icoon}</span>${esc(m.naam)}${sfeer.jaar ? ` <span class="pil num">${esc(sfeer.jaar)}</span>` : ''}</span>
        ${status}
      </div>
      <div class="pk-sfeer">
        <span class="pk-thema">${esc(sfeer.thema)}</span>
        ${landBadge}
        ${docBadge}
        ${medBadges}
      </div>
      <p class="pk-beschrijving">${esc(m.beschrijving ?? '')}</p>
      <p class="pk-voet zacht">v${esc(m.versie ?? '?')} · ${esc(m.auteur ?? '')} · ${esc(m.licentie ?? 'geen licentie')}</p>
    </button>`;
}

// Browser-wrapper: ververst #trofeeen en geeft de berekende samenvatting terug voor renderPacks().
export function vernieuwTrofeeen(packs = []) {
  const samenvatting = verzamelTrofeeen(packs);
  const el = typeof document !== 'undefined' ? document.getElementById('trofeeen') : null;
  if (!el) return samenvatting;
  if (!samenvatting.werelden.totaal && !samenvatting.medailles.max) {
    el.hidden = true;
    el.innerHTML = '';
    return samenvatting;
  }
  el.hidden = false;
  el.innerHTML = trofeeenHtml(samenvatting);
  return samenvatting;
}
