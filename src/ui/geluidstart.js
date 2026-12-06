// C15d Geluid in de browser: de enige plek die window en document aanraakt voor de geluidslaag. Haakt aan via één
// scriptregel in index.html (na main.js) en leest de rest van buitenaf: window.machtsbalans.ui, de bouwgebeurtenissen
// van oplevering.js en de toasts in #toasts. main.js, map.js, pings.js en oplevering.js blijven onaangeroerd.
import { maakGeluid, soortVanToast } from './geluid.js';
import { opBouwGebeurtenis } from './oplevering.js';
import { kanTrillen } from './apparaat.js';

const geluid = maakGeluid();
window.machtsbalansGeluid = geluid; // handig bij playtests en debuggen vanuit de console

// Eigen beeldlus: de tijd komt uit de rAF-tijdstempel, niet uit een eigen klok.
const raf = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame.bind(window) : null;
if (raf) {
  const lus = (ts) => {
    try { geluid.tik(window.machtsbalans?.ui, ts); } catch { /* het geluid mag het spel nooit hinderen */ }
    raf(lus);
  };
  raf(lus);
}

try { geluid.knop(document.querySelector('.kaart-knoppen')); } catch { /* niets */ }

opBouwGebeurtenis((e) => { try { geluid.bouw(e); } catch { /* niets */ } });

// Subtiele haptiek op kernacties (alleen als geluid aan staat en niet bij verminderde beweging).
// C21a: de enige ingang voor trillen. Ook lang drukken op de kaart (map.js) trilt via deze functie
// (window.machtsbalansTril). Kan het toestel niet trillen (iPhone), dan doet tril niets. Er is geen instelling voor.
export const tril = (ms) => {
  try {
    if (!kanTrillen()) return;
    if (!geluid.instellingen().aan) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate(ms);
  } catch { /* niets */ }
};
window.machtsbalansTril = tril;

const AKKOORD_ORDERS = { hefboom: 1, markt: 1, bouwrij: 1, brandhaard: 1, campagne: 1, hervorming: 1, contract_aanbod: 1, contract_actie: 1, train: 1, verbouw: 1 };
window.addEventListener('order', (e) => {
  try {
    const d = e.detail;
    if (!d) return;
    if (!d.ok) { geluid.speel('weiger', { gain: 0.6 }); return; }
    const type = d.order?.type;
    if (type === 'aansluiting' || type === 'ultimatum' || type === 'doorbraak') { geluid.speel('mijlpaal'); tril(14); }
    else if (type === 'verdrag') {
      const actie = d.order?.actie;
      if (actie === 'aanvaard') { geluid.speel('verdrag_gesloten'); tril(14); }
      else if (actie === 'zeg_op') { geluid.speel('verdrag_breuk'); tril([18, 40, 22]); }
      else if (actie === 'wijs_af') { geluid.speel('tik', { variant: 'sluit' }); }
      else { geluid.speel('akkoord'); tril(10); }
    }
    else if (type === 'vrede') { geluid.speel('ping_vrede'); tril(12); }
    else if (AKKOORD_ORDERS[type]) { geluid.speel('akkoord'); tril(10); }
    else if (type === 'bouw') tril(10);
  } catch { /* niets */ }
});

window.addEventListener('mijlpaal', (e) => {
  try {
    const klank = e.detail?.klank || 'mijlpaal';
    geluid.speel(klank);
    tril(14);
  } catch { /* niets */ }
});

const box = document.querySelector('#toasts');
if (box && typeof MutationObserver === 'function') {
  new MutationObserver((lijst) => {
    for (let i = 0; i < lijst.length; i++) {
      const nodes = lijst[i].addedNodes;
      for (let j = 0; j < nodes.length; j++) {
        const n = nodes[j];
        if (n.nodeType === 1 && n.classList?.contains('toast')) { try { geluid.melding(soortVanToast(n)); } catch { /* niets */ } }
      }
    }
  }).observe(box, { childList: true });
}
