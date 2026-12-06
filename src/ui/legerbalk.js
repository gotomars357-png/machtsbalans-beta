// C21a: de legerbalk. Zodra je op een aanraakscherm eigen eenheden geselecteerd hebt (ui.selectie), staat onderin een
// balk met "N geselecteerd" en de knoppen Ga naar, Val aan (alleen in oorlog), Stop, Naar hoofdstad, Alles en ✕.
// Ga naar en Val aan zetten de doelmodus: de volgende tik op de kaart doet precies wat een rechtsklik op dat punt doet
// (een gewone order 'beweeg'). Er komen geen nieuwe ordertypen. Op de computer blijven rechtsklik, shift en A werken;
// daar verschijnt de balk niet.
//
// De doelmodus vervalt bij Annuleer, Esc, een tabwissel, lang drukken en als de selectie leeg raakt.
// Dit bestand leest de toestand alleen; orders gaan via de functies die main.js meegeeft.

import { oorlogenVan } from '../engine/leger.js';
import * as onderpaneel from './onderpaneel.js';
import { isAanraak } from './apparaat.js';

export const TEKST = {
  geselecteerd: (n) => `${n} geselecteerd`,
  gaNaar: 'Ga naar',
  valAan: 'Val aan',
  stop: 'Stop',
  thuis: 'Naar hoofdstad',
  alles: 'Alles',
  wis: 'Niets meer selecteren',
  doel: 'Tik waar ze heen moeten, of op een vijand.',
  doelAanval: 'Tik op een vijand of op vijandelijk land.',
  annuleer: 'Annuleer',
};

// Eigen, nog bestaande eenheden in de selectie (op volgorde van de eenhedenlijst, niet van de Set).
export function eigenSelectie(s, selectie) {
  if (!s || !selectie?.size) return [];
  const uit = [];
  for (let i = 0; i < s.eenheden.length; i++) {
    const u = s.eenheden[i];
    if (u.land === s.speler && selectie.has(u.id)) uit.push(u);
  }
  return uit;
}

// De orders voor Stop: per eigen vakje één 'beweeg' naar dat vakje (zoekPad van === naar geeft een leeg pad: stilstaan).
export function stopOrders(s, selectie) {
  const perVak = new Map();
  const volgorde = [];
  for (const u of eigenSelectie(s, selectie)) {
    if (!perVak.has(u.t)) { perVak.set(u.t, []); volgorde.push(u.t); }
    perVak.get(u.t).push(u.id);
  }
  return volgorde.map((t) => ({ type: 'beweeg', eenheden: perVak.get(t), tegel: t }));
}

export function inOorlog(s) {
  return !!s && oorlogenVan(s, s.landen[s.speler]).length > 0;
}

// api: { ui, stuur(t), stop(), naarHoofdstad(), alles(), wis(), magTonen() }
export function maakLegerbalk(api) {
  const { ui } = api;
  const el = document.getElementById('legerbalk');
  const lb = { doel: null }; // null, 'ga' of 'val'
  if (!el) return null;
  let vorigeHtml = '';
  let vorigeHoogte = -1;

  function zichtbaar() {
    const s = ui.state;
    if (!s || s.replay || s.uitkomst || ui.modal || ui.bouwModus || !isAanraak()) return false;
    if (onderpaneel.huidig()) return false; // één onderpaneel tegelijk: context, lade, hulp en kolonie gaan voor
    if (api.magTonen && !api.magTonen()) return false;
    return eigenSelectie(s, ui.selectie).length > 0;
  }

  function html(s) {
    const n = eigenSelectie(s, ui.selectie).length;
    if (lb.doel) {
      return `<div class="lb-strook" role="status"><span>${lb.doel === 'val' ? TEKST.doelAanval : TEKST.doel}</span>`
        + `<button type="button" class="knop" data-leger="annuleer">${TEKST.annuleer}</button></div>`;
    }
    return `<div class="lb-kop"><b>${TEKST.geselecteerd(n)}</b>`
      + `<button type="button" class="knop lb-wis" data-leger="wis" aria-label="${TEKST.wis}">✕</button></div>`
      + '<div class="lb-knoppen">'
      + `<button type="button" class="knop primair" data-leger="ga">${TEKST.gaNaar}</button>`
      + (inOorlog(s) ? `<button type="button" class="knop lb-val" data-leger="val">${TEKST.valAan}</button>` : '')
      + `<button type="button" class="knop" data-leger="stop">${TEKST.stop}</button>`
      + `<button type="button" class="knop" data-leger="thuis">${TEKST.thuis}</button>`
      + `<button type="button" class="knop" data-leger="alles">${TEKST.alles}</button>`
      + '</div>';
  }

  function zetKaart() {
    if (ui.kaart) ui.kaart.doelModus = !!lb.doel;
  }

  lb.render = () => {
    if (!zichtbaar()) {
      if (lb.doel) lb.stopDoel();
      if (!el.hidden) { el.hidden = true; document.body.classList.remove('legerbalk-open'); }
      return;
    }
    const h = html(ui.state);
    if (h !== vorigeHtml) { el.innerHTML = h; vorigeHtml = h; }
    if (el.hidden) { el.hidden = false; document.body.classList.add('legerbalk-open'); }
    const hoogte = Math.round(el.getBoundingClientRect().height);
    if (hoogte !== vorigeHoogte) { vorigeHoogte = hoogte; document.body.style.setProperty('--legerbalk-h', `${hoogte}px`); }
  };
  lb.tick = lb.render; // elk beeld: goedkoop (de html wordt alleen bij een wijziging opnieuw gezet)
  lb.zichtbaar = () => !el.hidden;

  lb.startDoel = (soort) => { lb.doel = soort; zetKaart(); lb.render(); };
  lb.stopDoel = () => { if (!lb.doel) return; lb.doel = null; zetKaart(); lb.render(); };
  // De haak uit KaartView.klik(): een tik in doelmodus stuurt de selectie, zoals een rechtsklik op dat punt.
  lb.opDoel = (t) => {
    if (!lb.doel) return false;
    lb.doel = null;
    zetKaart();
    api.stuur(t);
    lb.render();
    return true;
  };

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-leger]');
    if (!b) return;
    switch (b.dataset.leger) {
      case 'ga': lb.startDoel('ga'); break;
      case 'val': lb.startDoel('val'); break;
      case 'annuleer': lb.stopDoel(); break;
      case 'stop': api.stop(); break;
      case 'thuis': api.naarHoofdstad(); break;
      case 'alles': api.alles(); break;
      case 'wis': lb.stopDoel(); api.wis(); break;
    }
    lb.render();
  });

  return lb;
}
