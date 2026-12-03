// Landelijke doorbraken in het Economie-paneel. Puur HTML (draait ook in Node voor tests):
// de knoppen geven via main.js de order { type: 'doorbraak', id }.

import { doorbraakLijst, doorbraakMax, doorbraakStatus, heeftDoorbraak } from '../engine/doorbraken.js';

const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dagen = (n) => `${n} ${n === 1 ? 'dag' : 'dagen'}`;

function eigenMeter(waarde, kleur) {
  return `<div class="voortgang" style="height:6px"><div style="width:${Math.max(0, Math.min(100, waarde)).toFixed(0)}%;background:${kleur}"></div></div>`;
}

function kostenChips(state, c, kosten, esc) {
  const delen = [];
  for (const [r, nodig] of Object.entries(kosten || {})) {
    const heb = c.voorraad[r] ?? 0;
    const res = state.pack.resIndex?.[r];
    const icoon = res?.icoon ?? r;
    const ok = heb >= nodig;
    delen.push(`<span class="db-kost ${ok ? 'ok' : 'mist'}" title="${esc(res?.naam ?? r)}: ${Math.floor(heb)} van ${nodig}">${nodig}${esc(icoon)}</span>`);
  }
  return delen.join(' ');
}

export function doorbrakenBlok(state, { esc = ESC, meter = eigenMeter } = {}) {
  const lijst = doorbraakLijst(state);
  if (!lijst.length) return '';
  const c = state.landen[state.speler];
  if (!c) return '';
  const max = doorbraakMax(state);
  const behaald = c.doorbraken?.length ?? 0;
  const bezig = c.doorbraakBezig;

  let h = `<section class="blok doorbraken-blok">
    <h3>Landelijke doorbraken <span class="pil">${behaald} / ${max}</span></h3>
    <div class="db-uitleg">Kies maximaal ${max} mijlpalen die je land blijvend veranderen. Elke doorbraak heeft een kracht én een keerzijde.</div>`;

  if (bezig) {
    const d = state.pack.doorbraakIndex?.[bezig.id];
    const nog = Math.max(0, bezig.klaar - state.dag);
    const voortgang = (state.dag - bezig.start) / Math.max(1, bezig.klaar - bezig.start);
    h += `<div class="db-bezig">
      <div class="db-bezig-kop"><span>${d?.icoon ?? '🔬'} <b>${esc(d?.naam ?? bezig.id)}</b> in onderzoek</span><span class="zacht">nog ${dagen(nog)}</span></div>
      ${meter(voortgang * 100, 'var(--accent)')}
    </div>`;
  }

  h += '<div class="db-lijst">';
  for (let i = 0; i < lijst.length; i++) {
    const d = lijst[i];
    const actief = heeftDoorbraak(c, d.id);
    const loopt = bezig?.id === d.id;
    const st = doorbraakStatus(state, state.speler, d.id);
    const klasse = actief ? 'actief' : loopt ? 'loopt' : st.ok ? 'klaar' : 'geblokt';
    h += `<div class="db-kaart ${klasse}">
      <div class="db-kop">
        <span class="db-naam">${d.icoon ?? ''} <b>${esc(d.naam)}</b></span>
        ${d.pijler ? `<span class="db-pijler">${esc(d.pijler)}</span>` : ''}
      </div>
      ${d.voordeel ? `<div class="db-voordeel">+ ${esc(d.voordeel)}</div>` : ''}
      ${d.keerzijde ? `<div class="db-keerzijde">− ${esc(d.keerzijde)}</div>` : ''}
      <div class="db-voet">`;
    if (actief) {
      h += `<span class="db-status goed">✓ Actief in je land</span>`;
    } else if (loopt) {
      h += `<span class="db-status info">⏳ Onderzoek loopt · nog ${dagen(Math.max(0, bezig.klaar - state.dag))}</span>`;
    } else {
      h += `<div class="db-kosten">${kostenChips(state, c, st.kosten, esc)} <span class="zacht">· ${dagen(st.dagen)}</span></div>
        <button class="knop klein db-knop" data-actie="doorbraak" data-id="${esc(d.id)}" ${st.ok ? '' : 'disabled'} title="${esc(st.reden ?? `Start ${d.naam}`)}">Onderzoek starten</button>`;
      if (!st.ok && st.reden) h += `<div class="db-reden">${esc(st.reden)}</div>`;
    }
    h += '</div></div>';
  }
  h += '</div></section>';
  return h;
}
