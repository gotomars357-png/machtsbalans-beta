// Weergave van de strategische koers, landelijke doorbraken en gebouw-specialisaties van AI-rivalen (C21).
// Puur HTML-functies (geen DOM, geen performance.now), direct testbaar in Node en herbruikbaar in Blokken-,
// Land- en Hoofdstad-panelen.

import { aiPlanInfo, landSpecialisaties, doorbraakTegenzet } from '../engine/aiplan.js';

const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dagen = (n) => `${n} ${n === 1 ? 'dag' : 'dagen'}`;

function doorbraakSamenvatting(state, land, esc) {
  if (!land) return '';
  const delen = [];
  const lijst = land.doorbraken || [];
  for (let i = 0; i < lijst.length; i++) {
    const id = lijst[i];
    const d = state.pack.doorbraakIndex?.[id];
    const tip = doorbraakTegenzet(state, id);
    delen.push(`<span class="pil" title="${esc(tip)}">${d?.icoon ?? '🔬'} ${esc(d?.naam ?? id)}</span>`);
  }
  const bezig = land.doorbraakBezig;
  if (bezig) {
    const d = state.pack.doorbraakIndex?.[bezig.id];
    const nog = Math.max(0, bezig.klaar - state.dag);
    const tip = doorbraakTegenzet(state, bezig.id);
    delen.push(`<span class="pil" title="${esc(tip)}">⏳ ${esc(d?.naam ?? bezig.id)} (${nog} d)</span>`);
  }
  return delen.join(' ');
}

// Eén compacte regel in het Blokkenpaneel: waarneembare koers + doorbraken van de blokleider.
export function blokKoersRegel(state, blok, { esc = ESC } = {}) {
  if (!state || !blok || blok.id === state.spelerBlok) return '';
  const info = aiPlanInfo(state, blok.id);
  const leider = blok.leider >= 0 ? state.landen[blok.leider] : null;
  const db = doorbraakSamenvatting(state, leider, esc);
  if (!info && !db) return '';

  const delen = [];
  if (info) {
    const tip = `${info.kort} Tegenzet: ${info.tegenzet}`;
    delen.push(`<span class="rivaal-regel" title="${esc(tip)}">Koers: ${info.icoon} <b>${esc(info.naam)}</b>${info.redenId && info.redenId !== 'start' ? ` · ${esc(info.reden)}` : ''}</span>`);
  }
  if (db) delen.push(`<span style="display:inline-flex;gap:4px;flex-wrap:wrap;margin-top:2px">${db}</span>`);
  return `<br>${delen.join('<br>')}`;
}

// Uitgebreid inzichtblok in het Landpaneel (en compact in de hoofdstad-contextkaart) met koers, doorbraken,
// specialisaties en concrete tegenzet zodat elke AI-kracht zichtbaar en te counteren is (Blueprint §2).
export function rivaalInzichtBlok(state, land, { esc = ESC, compact = false } = {}) {
  if (!state || !land || land.idx === state.speler) return '';
  const blokId = land.blok && land.blok !== state.spelerBlok ? land.blok : (land.alignment && land.alignment !== 'zwevend' && land.alignment !== state.spelerBlok ? land.alignment : null);
  const info = (land.kern || land.vast) && blokId ? aiPlanInfo(state, blokId) : null;
  const behaald = land.doorbraken || [];
  const bezig = land.doorbraakBezig ?? null;
  const specs = landSpecialisaties(state, land);

  if (!info && !behaald.length && !bezig && !specs.length) return '';

  const regels = [];
  if (info) {
    regels.push(`<div style="font-size:12px"><b>${info.icoon} ${esc(info.naam)}</b>${info.redenId && info.redenId !== 'start' ? ` <span class="pil">${esc(info.reden)}</span>` : ''}</div>`);
    if (!compact) regels.push(`<div class="sub" style="font-size:12px;margin-top:2px">${esc(info.kort)}</div>`);
    regels.push(`<div style="font-size:12px;margin-top:3px"><span class="zacht">Tegenzet:</span> ${esc(info.tegenzet)}</div>`);
  }

  if (behaald.length || bezig) {
    const items = [];
    for (let i = 0; i < behaald.length; i++) {
      const id = behaald[i];
      const d = state.pack.doorbraakIndex?.[id];
      const zwak = doorbraakTegenzet(state, id);
      items.push(`<div style="font-size:12px;margin-top:3px">${d?.icoon ?? '🔬'} <b>${esc(d?.naam ?? id)}</b>${!compact && zwak ? `<br><span class="zacht">Zwak punt: ${esc(zwak)}</span>` : ''}</div>`);
    }
    if (bezig) {
      const d = state.pack.doorbraakIndex?.[bezig.id];
      const nog = Math.max(0, bezig.klaar - state.dag);
      const zwak = doorbraakTegenzet(state, bezig.id);
      items.push(`<div style="font-size:12px;margin-top:3px">⏳ <b>${esc(d?.naam ?? bezig.id)}</b> <span class="zacht">(onderzoek, nog ${dagen(nog)})</span>${!compact && zwak ? `<br><span class="zacht">Zwak punt: ${esc(zwak)}</span>` : ''}</div>`);
    }
    regels.push(`<div style="margin-top:6px"><div class="zacht" style="font-size:11px;text-transform:uppercase;letter-spacing:.04em">Doorbraken</div>${items.join('')}</div>`);
  }

  if (specs.length) {
    const chips = specs.map((sp) => `<span class="pil">${sp.icoon} ${sp.aantal}× ${esc(sp.naam)}</span>`).join(' ');
    regels.push(`<div style="margin-top:6px"><div class="zacht" style="font-size:11px;text-transform:uppercase;letter-spacing:.04em">Specialisaties</div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">${chips}</div>
      ${compact ? '' : '<div class="zacht" style="font-size:11.5px;margin-top:3px">Tip: een cyberaanval op een gespecialiseerd gebouw schakelt tijdelijk ook de landbrede bonus uit.</div>'}</div>`);
  }

  if (compact) {
    return `<div class="aiplan-compact" style="margin-top:8px;padding:6px 8px;border-left:2px solid var(--accent);background:rgba(255,255,255,.03)">${regels.join('')}</div>`;
  }
  return `<section class="blok"><h3>Strategie & doorbraken <span class="uitleg" title="Waarneembare langetermijnkoers, behaalde of lopende doorbraken en gebouw-specialisaties van dit land, inclusief zwakke plekken.">ⓘ</span></h3>${regels.join('')}</section>`;
}
