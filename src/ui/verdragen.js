// Weergave voor strategische verdragen met voorwaarden (C2) in het Invloed-/Landpaneel en het kaart-contextpaneel.
// Puur HTML (draait ook in Node voor tests; geen eigen klok en geen directe mutatie van state).
// Alle acties lopen via main.js als orders van het type { type: 'verdrag', actie, ... }.

import {
  VERDRAG, verdragLijst, verdragDef, verdragenVan, verdragenTussen, openVerdragenVoor,
  verdragStatus, verdragVoorwaardeStatus, verdragAcceptatieScore,
} from '../engine/verdragen.js';
import { kanBetalen } from '../engine/sim.js';

const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dagen = (n) => `${n} ${n === 1 ? 'dag' : 'dagen'}`;

function standaardKosten(state, kosten) {
  const delen = [];
  for (const [r, v] of Object.entries(kosten || {})) {
    const res = state.pack.resIndex?.[r];
    delen.push(`${v}${res?.icoon ?? ` ${r}`}`);
  }
  return delen.join(' ') || 'gratis';
}

function breukTekst(def) {
  const br = def?.breuk || {};
  const delen = [];
  if (br.betrouwbaarheid) delen.push(`betrouwbaarheid ${br.betrouwbaarheid}`);
  if (br.stabiliteit) delen.push(`stabiliteit ${br.stabiliteit}`);
  if (br.derden_loyaliteit) delen.push(`loyaliteit buren ${br.derden_loyaliteit}`);
  if (br.casus_belli > 0) delen.push('partner krijgt casus belli');
  return delen.join(', ');
}

function lopendeKaart(state, v, metPartnerNaam, { esc, kostenTekst, bevestigId }) {
  const def = verdragDef(state, v.soort);
  const icoon = def?.icoon ?? '📜';
  const naam = def?.naam ?? v.soort;
  const eigen = state.speler;
  const partnerIdx = v.a === eigen ? v.b : v.a;
  const partner = state.landen[partnerIdx];
  const speler = state.landen[eigen];
  const partnerKop = metPartnerNaam ? ` · ${esc(partner?.naam ?? '?')}` : '';

  if (v.status === 'open') {
    const inkomend = v.b === eigen;
    const nog = Math.max(0, v.tot - state.dag);
    const kost = def?.kosten || {};
    const kan = kanBetalen(speler, kost);
    return `<div class="vd-kaart ${inkomend ? 'inkomend' : 'uitgaand'}">
      <div class="vd-kop">
        <span class="vd-naam">${icoon} <b>${esc(naam)}</b>${partnerKop}</span>
        <span class="pil">${inkomend ? 'Voorstel' : 'Aangeboden'} · ${nog} d</span>
      </div>
      ${def?.kort ? `<div class="vd-voordeel">+ ${esc(def.kort)}</div>` : ''}
      ${def?.voorwaarde_tekst ? `<div class="vd-voorwaarde">Voorwaarde: ${esc(def.voorwaarde_tekst)}</div>` : ''}
      <div class="vd-knoppen">
        ${inkomend
          ? `<button class="knop klein primair vd-knop" data-actie="verdrag" data-id="aanvaard" data-doel="${v.id}" ${kan ? '' : 'disabled'} title="${kan ? `Aanvaard (${kostenTekst(kost)})` : 'Onvoldoende middelen'}">Aanvaarden (${esc(kostenTekst(kost))})</button>
             <button class="knop klein vd-knop" data-actie="verdrag" data-id="wijs_af" data-doel="${v.id}">Afwijzen</button>`
          : `<span class="zacht" style="font-size:11.5px">Wacht op antwoord van ${esc(partner?.naam ?? '')}</span>
             <button class="knop klein vd-knop" data-actie="verdrag" data-id="wijs_af" data-doel="${v.id}">Intrekken</button>`}
      </div>
    </div>`;
  }

  // Actief verdrag
  const nog = Math.max(0, (v.einde ?? state.dag) - state.dag);
  const vw = verdragVoorwaardeStatus(state, v);
  const bevestig = bevestigId === v.id;
  return `<div class="vd-kaart actief ${vw.staat === 'waarschuwing' ? 'waarschuwing' : ''}">
    <div class="vd-kop">
      <span class="vd-naam">${icoon} <b>${esc(naam)}</b>${partnerKop}</span>
      <span class="pil">nog ${nog} d</span>
    </div>
    ${def?.kort ? `<div class="vd-voordeel">+ ${esc(def.kort)}</div>` : ''}
    <div class="vd-status ${vw.staat === 'waarschuwing' ? 'waarschuwing' : 'ok'}">${vw.staat === 'waarschuwing' ? '⚠' : '✓'} ${esc(vw.tekst)}</div>
    ${def?.onderhoud_geld > 0 ? `<div class="vd-sub">Onderhoud: ${def.onderhoud_geld} kapitaal/dag</div>` : ''}
    ${bevestig
      ? `<div class="vd-waarschuwing">
          <b>Verdrag voortijdig opzeggen?</b>
          <div>Breukgevolgen: ${esc(breukTekst(def))}.</div>
          <div class="vd-knoppen">
            <button class="knop klein gevaar vd-knop" data-actie="verdrag" data-id="zeg_op" data-doel="${v.id}">Ja, breek verdrag</button>
            <button class="knop klein vd-knop" data-actie="verdrag-annuleer">Annuleren</button>
          </div>
        </div>`
      : `<div class="vd-knoppen">
          <button class="knop klein vd-knop" data-actie="verdrag-bevestig" data-doel="${v.id}" title="Waarschuwing: opzeggen geeft breukgevolgen (${esc(breukTekst(def))})">Opzeggen…</button>
        </div>`}
  </div>`;
}

// Aantal open inkomende verdragsvoorstellen voor de speler (voor de badge op het Invloed-tabblad).
export function verdragTabBadge(state) {
  return openVerdragenVoor(state, state?.speler).length;
}

// Bovenin het Invloed-paneel: openstaande AI-voorstellen aan de speler (ook zichtbaar zonder geselecteerd land).
export function openVerdragVoorstellenBlok(state, { esc = ESC, kostenTekst } = {}) {
  const open = openVerdragenVoor(state, state.speler);
  if (!open.length) return '';
  const kt = kostenTekst ?? ((k) => standaardKosten(state, k));
  let h = `<section class="blok vd-inkomend-blok">
    <h3>Verdragsvoorstellen <span class="pil">${open.length}</span></h3>
    <div class="vd-lijst">`;
  for (let i = 0; i < open.length; i++) {
    h += lopendeKaart(state, open[i], true, { esc, kostenTekst: kt, bevestigId: null });
  }
  h += '</div></section>';
  return h;
}

// Volledig verdragenblok in het Invloed-/Landpaneel voor een geselecteerd buitenlands land.
export function verdragenBlok(state, land, { esc = ESC, kostenTekst, bevestigId = null } = {}) {
  if (!land || land.idx === state.speler) return '';
  const soorten = verdragLijst(state);
  if (!soorten.length) return '';
  const kt = kostenTekst ?? ((k) => standaardKosten(state, k));
  const mijnLopend = verdragenVan(state, state.speler).filter((v) => v.status === 'open' || v.status === 'actief');
  const metLand = verdragenTussen(state, state.speler, land.idx).filter((v) => v.status === 'open' || v.status === 'actief');
  const betr = state.betrouwbaarheid?.[state.speler] ?? 100;
  const betrKlasse = betr < 50 ? 'slecht' : betr < 75 ? 'waarschuwing-tekst' : 'goed';

  let h = `<section class="blok vd-blok">
    <h3>Verdragen <span class="pil">${mijnLopend.length} / ${VERDRAG.max_per_land}</span></h3>
    <div class="vd-meta">Jouw betrouwbaarheid: <b class="${betrKlasse}">${betr}</b>${(state.verdragBreuken?.[state.speler] ?? 0) > 0 ? ` · <span class="slecht">${state.verdragBreuken[state.speler]} breuk${state.verdragBreuken[state.speler] === 1 ? '' : 'en'}</span>` : ''}</div>`;

  if (metLand.length) {
    h += '<div class="vd-lijst">';
    for (let i = 0; i < metLand.length; i++) {
      h += lopendeKaart(state, metLand[i], false, { esc, kostenTekst: kt, bevestigId });
    }
    h += '</div>';
  }

  h += '<div class="vd-lijst vd-opties">';
  for (let i = 0; i < soorten.length; i++) {
    const def = soorten[i];
    if (metLand.some((v) => v.soort === def.id)) continue;
    const st = verdragStatus(state, state.speler, land.idx, def.id);
    const ev = verdragAcceptatieScore(state, state.speler, land.idx, def.id);
    const houding = ev.akkoord
      ? '<span class="vd-houding goed">✓ Waarschijnlijk akkoord</span>'
      : '<span class="vd-houding slecht">✗ Zal afwijzen</span>';
    h += `<div class="vd-kaart ${st.ok ? 'klaar' : 'geblokt'}">
      <div class="vd-kop">
        <span class="vd-naam">${def.icoon ?? '📜'} <b>${esc(def.naam)}</b></span>
        <span class="zacht" style="font-size:11px">${dagen(def.duur)}</span>
      </div>
      <div class="vd-voordeel">+ ${esc(def.voordeel ?? def.kort ?? '')}</div>
      <div class="vd-voorwaarde">Voorwaarde: ${esc(def.voorwaarde_tekst ?? '')}</div>
      ${def.tegenzet ? `<div class="vd-keerzijde">Keerzijde: ${esc(def.tegenzet)}</div>` : ''}
      <div class="vd-sub">Breukstraf: ${esc(breukTekst(def))}</div>
      <div class="vd-voet">
        <div class="vd-houding-wrap">${houding} <span class="zacht" style="font-size:11px">${esc(ev.reden)}</span></div>
        <button class="knop klein vd-knop" data-actie="verdrag-voorstel" data-id="${esc(def.id)}" data-doel="${land.idx}" ${st.ok ? '' : 'disabled'} title="${esc(st.reden ?? `Stel ${def.naam} voor`)}">Voorstellen (${esc(kt(st.kosten))})</button>
        ${!st.ok && st.reden ? `<div class="vd-reden">${esc(st.reden)}</div>` : ''}
      </div>
    </div>`;
  }
  h += '</div></section>';
  return h;
}

// Compact verdragenblok voor het kaart-contextpaneel (klik op buitenlandse hoofdstad).
export function verdragenContextBlok(state, land, { esc = ESC, kostenTekst, bevestigId = null } = {}) {
  if (!land || land.idx === state.speler) return '';
  const soorten = verdragLijst(state);
  if (!soorten.length) return '';
  const kt = kostenTekst ?? ((k) => standaardKosten(state, k));
  const metLand = verdragenTussen(state, state.speler, land.idx).filter((v) => v.status === 'open' || v.status === 'actief');

  let h = '<h3 style="margin-top:10px">Verdragen</h3>';
  if (metLand.length) {
    h += '<div class="vd-lijst">';
    for (let i = 0; i < metLand.length; i++) {
      h += lopendeKaart(state, metLand[i], false, { esc, kostenTekst: kt, bevestigId });
    }
    h += '</div>';
  }
  const nogOpen = soorten.filter((def) => !metLand.some((v) => v.soort === def.id));
  if (nogOpen.length) {
    h += '<div class="vd-snel-rij">';
    for (let i = 0; i < nogOpen.length; i++) {
      const def = nogOpen[i];
      const st = verdragStatus(state, state.speler, land.idx, def.id);
      const ev = verdragAcceptatieScore(state, state.speler, land.idx, def.id);
      h += `<button class="knop klein vd-knop vd-snel" data-actie="verdrag-voorstel" data-id="${esc(def.id)}" data-doel="${land.idx}" ${st.ok ? '' : 'disabled'} title="${esc(st.ok ? `${def.naam}: ${ev.akkoord ? 'waarschijnlijk akkoord' : 'zal afwijzen'} (${ev.reden})` : st.reden)}">${def.icoon ?? ''} ${esc(def.naam)} <span class="zacht">${esc(kt(st.kosten))}</span></button>`;
    }
    h += '</div>';
  }
  return h;
}
