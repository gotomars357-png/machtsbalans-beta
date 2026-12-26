// C24 "Eén stem": de regisseur van alles wat vanzelf over de kaart komt (docs/c21-plan.md, pakket B).
// Er staat hoogstens één bericht tegelijk: een melding, de krant, een mijlpaal, de sessiekaart, een aanwijzing, een
// tip, de rondleiding of het pauzekaartje. Het belangrijkste gaat voor, de rest wacht even in de rij. Wat te lang
// wacht, komt niet meer als kaartje: het staat al in het logboek, en het tabblad Log krijgt een stip.
// Naast dat ene bericht mag er één paneel open staan (src/ui/onderpaneel.js). Balken die altijd op hun plek staan
// (doelbalk, scenariobalk, schokbanner) tellen niet mee.
//
// maakRegie() is puur: geen DOM en geen klok, de tijd (ms) komt van buiten. Draait in node (tools/eenstemtest.mjs).
//   leg(item, nu)              zet iets in de rij. item: { naam, prio, duur, houdbaar, antwoord?, soort?, onderwerp?,
//                              herhaal?, terug? (te vroeg verdrongen: nog een keer), kan?(), toon(), weg?(), vervallen?() }
//   pak(naam, prio, weg, nu)   voor onderdelen die zelf bepalen wanneer ze willen (krant, aanwijzing): true = je mag nu
//   laat(naam)                 ik ben weg
//   tick(nu, vast)             vast: null, 'tutorial' (rondleiding of tip) of 'hervat' (pauzekaartje) staat er al

export const PRIO = {
  antwoord: 80,   // direct antwoord op een tik van de speler
  alarm: 65,      // aanwijzing bij een rood tekort of een dreiging
  slecht: 60, fase: 55, tip: 50, wijzer: 45, hulp: 42, krant: 40, sessie: 38, momentum: 35, goed: 30, info: 28,
};
export const VOORSPRONG = 15;        // zoveel belangrijker moet iets zijn om een ander bericht weg te duwen
export const RUST_MS = 500;          // even niets tussen twee gewone berichten
export const ANTWOORD_MIN_MS = 1200; // een antwoord blijft minstens zo lang staan voor het volgende antwoord komt
export const DUBBEL_MS = 15000;      // hetzelfde onderwerp niet twee keer binnen deze tijd
export const RIJ_MAX = 4;
export const NIEUWS_RUST_MS = 12000;  // gewoon nieuws (soort info, zoals weer een contractaanbod) hooguit één keer per zoveel tijd
export const HERHAAL_MS = 60000;     // dezelfde spelmelding (item.herhaal) hooguit één keer per minuut
export const MIN_TOON_MS = 4000;     // zo lang mag je elk bericht lezen; alleen een antwoord op een tik gaat eerder voor
export const REEKS_MAX = 2;          // na zoveel meldingen op rij gaat de krant of de aanwijzing voor, als die wacht
export const WIL_MS = 1200;          // de aanwijzing vraagt één keer per seconde opnieuw

const magBij = (x, vast) => !vast || (x.naam === 'toast' && (vast !== 'hervat' || x.antwoord));

export function maakRegie() {
  // wil: wie met pak() net niet mocht; die krijgt de volgende vrije plek als hij belangrijker is dan de rij.
  const r = { actief: null, rij: [], vast: null, laatstWeg: -Infinity, laatsteTick: null, onderwerpen: new Map(), wil: null, laatsteNieuws: -Infinity, reeks: 0, getoond: new Map() };

  const gezien = (onderwerp, nu) => { const t = r.onderwerpen.get(onderwerp); return t != null && nu - t < DUBBEL_MS; };

  // Eerst leeg, dan weg(): weg() roept vaak zelf laat() aan.
  function haalWeg(nu, verdrongen = false) {
    const a = r.actief;
    if (!a) return;
    r.actief = null;
    r.laatstWeg = nu;
    a.weg?.();
    if (verdrongen && a.terug && nu - a.sinds < MIN_TOON_MS) r.rij.push({ ...a, gelegd: nu });
  }

  function zetNeer(x, nu) {
    haalWeg(nu, true);
    r.actief = { ...x, sinds: nu };
    if (x.onderwerp) {
      // Pas nu telt het onderwerp als gezien; wat er nog over wacht, is dubbel.
      r.onderwerpen.set(x.onderwerp, nu);
      r.rij = r.rij.filter((y) => y.onderwerp !== x.onderwerp);
    }
    if (x.prio <= PRIO.info) r.laatsteNieuws = nu;
    r.reeks = x.naam === 'toast' ? r.reeks + (x.antwoord ? 0 : 1) : 0;
    if (x.herhaal) { if (r.getoond.size > 200) r.getoond.clear(); r.getoond.set(x.herhaal, nu); }
    x.toon?.();
  }

  function laatVallen(i) {
    const [x] = r.rij.splice(i, 1);
    x.vervallen?.();
  }

  function eersteUitRij(nu) {
    let best = null;
    const rust = nu - r.laatsteNieuws < NIEUWS_RUST_MS;
    for (const x of r.rij) if (!(rust && x.prio <= PRIO.info) && magBij(x, r.vast) && (!x.kan || x.kan()) && (!best || x.prio > best.prio)) best = x;
    return best;
  }

  function magVervangen(x, a, nu) {
    if (x.antwoord && a.antwoord) return nu - a.sinds >= ANTWOORD_MIN_MS || (x.soort === 'slecht' && a.soort !== 'slecht');
    return x.prio >= a.prio + VOORSPRONG && (x.antwoord || nu - a.sinds >= MIN_TOON_MS);
  }

  // Wacht er iets anders al te lang achter de meldingen?
  const andersEerst = (x) => r.reeks >= REEKS_MAX && x.naam === 'toast' && !x.antwoord;

  function volgende(nu) {
    const x = eersteUitRij(nu);
    if (!x) return;
    if (r.actief ? !magVervangen(x, r.actief, nu) : x.prio < PRIO.slecht && nu - r.laatstWeg < RUST_MS) return;
    if (!r.actief && r.wil && (r.wil.prio > x.prio || andersEerst(x)) && nu - r.wil.nu < WIL_MS) return;
    r.rij.splice(r.rij.indexOf(x), 1);
    zetNeer(x, nu);
  }

  function leg(item, nu) {
    if (item.herhaal && (nu - (r.getoond.get(item.herhaal) ?? -Infinity) < HERHAAL_MS || r.rij.some((x) => x.herhaal === item.herhaal))) return false;
    if (item.onderwerp && gezien(item.onderwerp, nu)) return false;
    // Van de wachtende antwoorden telt alleen het nieuwste.
    if (item.antwoord) r.rij = r.rij.filter((x) => !x.antwoord);
    r.rij.push({ ...item, gelegd: nu });
    while (r.rij.length > RIJ_MAX) {
      let i = 0;
      for (let j = 1; j < r.rij.length; j++) if (r.rij[j].prio < r.rij[i].prio) i = j; // de minst belangrijke, bij gelijk de oudste
      laatVallen(i);
    }
    volgende(nu);
    return true;
  }

  function pak(naam, prio, weg, nu) {
    if (r.actief?.naam === naam) return true;
    if (r.vast) return false;
    const x = eersteUitRij(nu);
    if ((x && x.prio >= prio && !andersEerst(x)) || (r.actief ? !magVervangen({ prio }, r.actief, nu) : nu - r.laatstWeg < RUST_MS)) {
      if (!r.wil || prio >= r.wil.prio || nu - r.wil.nu >= WIL_MS) r.wil = { naam, prio, nu };
      return false;
    }
    r.wil = null;
    zetNeer({ naam, prio, weg }, nu);
    return true;
  }

  function laat(naam, nu = r.laatsteTick ?? 0) {
    if (r.actief?.naam !== naam) return;
    r.actief = null;
    r.laatstWeg = nu;
  }

  function tick(nu, vast = null) {
    const verstreken = r.laatsteTick == null ? 0 : nu - r.laatsteTick;
    r.laatsteTick = nu;
    r.vast = vast;
    // Zolang het pauzekaartje er staat, wacht de rij zonder ouder te worden.
    if (vast === 'hervat') for (const x of r.rij) x.gelegd += verstreken;
    const a = r.actief;
    if (a && !magBij(a, vast)) haalWeg(nu, true);
    else if (a && ((a.duur && nu - a.sinds >= a.duur) || (a.kan && !a.kan()))) haalWeg(nu);
    for (let i = r.rij.length - 1; i >= 0; i--) if (nu - r.rij[i].gelegd > (r.rij[i].houdbaar ?? 6000)) laatVallen(i);
    volgende(nu);
  }

  // Een ander potje: niets uit het vorige potje blijft staan of wachten.
  function leeg() {
    if (r.actief && !r.actief.antwoord) haalWeg(r.laatsteTick ?? 0);
    r.laatstWeg = -Infinity;
    r.rij = r.rij.filter((x) => x.antwoord);
    r.onderwerpen.clear();
    r.getoond.clear();
    r.reeks = 0;
    r.wil = null;
    r.laatsteNieuws = -Infinity;
  }

  return {
    leg, pak, laat, tick, leeg, gezien,
    vrij: () => !r.actief && !r.vast && !r.rij.some((x) => x.prio > PRIO.info),
    huidig: () => r.actief?.naam ?? null,
    geheugen: r,
  };
}

// Waar gaat een spelmelding over? Zo komt "nieuwe fase" niet drie keer (melding, mijlpaal en krant).
export function onderwerpVan(tekst, soort) {
  if (soort === 'fase') return 'fase';
  const t = String(tekst ?? '');
  if (/^Doorbraak behaald/.test(t)) return 'doorbraak';
  if (/^Kolonie gesticht/.test(t)) return 'kolonie';
  return null;
}

// Hoe lang staat een melding er? Een lange tekst iets langer, zodat je hem uit kunt lezen.
export const leestijd = (tekst, basis) => Math.min(9000, Math.max(basis, 1500 + 50 * String(tekst ?? '').length));

// De kant die in de pagina draait: één lus, en het lezen van wat er vast op de kaart staat.
export function startRegie() {
  const regie = maakRegie();
  let klok = 0; // de tijd van het laatste beeld (requestAnimationFrame), zoals bij de wijzer: geen eigen klok
  const nu = () => klok;
  const el = (q) => document.querySelector(q);

  function vast() {
    if (document.body.classList.contains('bw-hervat-open')) return 'hervat';
    const t = el('#tutorial');
    return t && !t.hidden && !el('#spel')?.hidden ? 'tutorial' : null;
  }

  // Tijdens de rondleiding of een tip staat een melding als regel ín dat kaartje; #toasts zelf is dan verborgen (css).
  function spiegel() {
    const tut = el('#tutorial');
    if (!tut) return;
    const bron = regie.geheugen.vast === 'tutorial' && regie.huidig() === 'toast' ? el('#toasts > .toast') : null;
    let regel = tut.querySelector('.tut-melding');
    if (!bron) { regel?.remove(); return; }
    if (!regel) {
      regel = document.createElement('div');
      regel.setAttribute('role', 'status');
      tut.append(regel);
    }
    if (regel.bron !== bron) {
      regel.bron = bron;
      regel.className = `tut-melding ${bron.dataset.soort ?? ''}`;
      regel.textContent = bron.textContent;
      regel.onclick = () => bron.click();
    }
  }

  function ronde(t) {
    const v = vast();
    if (v) document.body.dataset.regieVast = v; else delete document.body.dataset.regieVast;
    regie.tick(t, v);
    // Een antwoord mag even op de plek van het pauzekaartje staan.
    document.body.classList.toggle('regie-antwoord', v === 'hervat' && regie.huidig() === 'toast');
    spiegel();
  }
  function lus(t) {
    requestAnimationFrame(lus);
    klok = t;
    try { ronde(nu()); } catch (e) { if (!regie.fout) { regie.fout = true; console.error('regie', e); } }
  }
  requestAnimationFrame(lus);

  return {
    leg: (item) => { const ok = regie.leg(item, nu()); ronde(nu()); return ok; },
    pak: (naam, prio, weg) => regie.pak(naam, prio, weg, nu()),
    laat: (naam) => regie.laat(naam, nu()),
    gezien: (onderwerp) => regie.gezien(onderwerp, nu()),
    leeg: regie.leeg, vrij: regie.vrij, huidig: regie.huidig, geheugen: regie.geheugen,
  };
}
