// C19 snelheid: de lichte stand en de zuinige pauzelus (docs/vervolgplan.md §5, punt 2 en 4).
// Alleen weergave: dit bestand leest nooit de spelstand en geeft nooit orders. Geen eigen klok: alle tijden komen binnen
// als milliseconden van de beeldlus (requestAnimationFrame-tijd, ook event.timeStamp), zodat de één-klok-regel blijft gelden.
//
// Lichte stand, vier trappen:
//   0  mooi          volle schermscherpte, alle sfeerlagen, al het verkeer
//   1  scherpte      schermscherpte hooguit 1,5 (een iPhone tekent 3x3 pixels per punt: dat is 4x zoveel als 1,5)
//   2  zuinig        schermscherpte 1, geen wolkenschaduw, mist, smog, regen en sneeuw, elk tweede voertuig en elke tweede mens
//   3  zuinigst      hetzelfde als 2 en de kaart zoomt niet verder in dan zoom 10
// Keuze: 'auto' (terugschakelen als het beeld aanhoudend traag is, nooit vanzelf terug omhoog), 'mooi' (altijd trap 0) of
// 'zuinig' (altijd trap 2). Automatisch teruggaan duurt ten minste TRAAG_NA_MS, en na elke stap wacht de meting even.
//
// Zuinige pauzelus: op pauze (of met een venster open) en met een stilstaande camera, zonder werk dat nog gebakken moet
// worden en zonder bediening in de laatste WAK_MS, tekent het spel hooguit 10 beelden per seconde (bij straatleven op
// diepe zoom 20, zodat auto's niet schokken). Elke aanraking of toets wekt het weer op volle snelheid.

export const BEELD_KEUZES = ['auto', 'mooi', 'zuinig'];
export const TRAP_MAX = 3;
export const TRAP_ZUINIG = 2;
export const OPSLAG_SLEUTEL = 'machtsbalans-beeld';

export const GRENS_TRAAG_MS = 20;   // een beeldinterval boven dit (minder dan 50 per seconde) telt als traag
export const TRAAG_NA_MS = 3000;    // zolang aanhoudend traag: een trap terug
export const SETTLE_MS = 2500;      // na een trap: even niet meten (het canvas wordt opnieuw gemaakt, brokken bakken opnieuw)
export const EMA_ALFA = 0.08;       // gewicht van een nieuw beeld in het glijdend gemiddelde
export const MAX_DT_MS = 500;       // een beeld dat langer duurde (tabblad weg, schermvergrendeling) telt niet mee

export const RUST_MS_STIL = 100;    // 10 beelden per seconde
export const RUST_MS_STRAAT = 50;   // 20 beelden per seconde zodra het straatleven in beeld is
export const RUST_STRAAT_ZOOM = 3;
export const WAK_MS = 2500;         // zo lang na bediening blijft het beeld op volle snelheid

export const MAX_ZOOM_ZUINIGST = 10;
export const MAX_ZOOM = 14;

const klem = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// ---------- puur (draait ook in node) ----------

export function trapVoor(keuze, autoTrap) {
  if (keuze === 'mooi') return 0;
  if (keuze === 'zuinig') return TRAP_ZUINIG;
  return klem(Math.round(autoTrap) || 0, 0, TRAP_MAX);
}

// Schermscherpte (dpr) voor een trap, gegeven die van het scherm.
export function dprVoor(trap, schermDpr) {
  const d = schermDpr || 1;
  if (trap >= 2) return 1;
  if (trap === 1) return Math.min(d, 1.5);
  return d;
}

export function maxZoomVoor(trap) { return trap >= 3 ? MAX_ZOOM_ZUINIGST : MAX_ZOOM; }

// Wat de trap met de sfeer en het verkeer doet (voor sfeer.js en leven.js).
export function lichtSfeer(trap) { return trap >= 2; }
export function halfVerkeer(trap) { return trap >= 2; }

// Een nieuwe meting erbij. stand: { ema, traagMs, rustMs } (wordt aangepast en teruggegeven), dtMs: tijd sinds het vorige
// getekende beeld min wat de simulatie daarvan kostte. Geeft true als er een trap terug moet.
export function meetStap(stand, dtMs) {
  if (!(dtMs > 0) || dtMs > MAX_DT_MS) return false;
  if (stand.rustMs > 0) { stand.rustMs -= dtMs; return false; }
  stand.ema = stand.ema > 0 ? stand.ema + EMA_ALFA * (dtMs - stand.ema) : dtMs;
  if (stand.ema > GRENS_TRAAG_MS) stand.traagMs += dtMs; else stand.traagMs = Math.max(0, stand.traagMs - dtMs * 2);
  if (stand.traagMs >= TRAAG_NA_MS) { stand.traagMs = 0; stand.ema = 0; stand.rustMs = SETTLE_MS; return true; }
  return false;
}

// Is de kaart in rust? k: de KaartView (alleen lezen). Voorwaarde voor de zuinige pauzelus.
export function kaartStil(k) {
  if (!k) return false;
  if (k.doel || k.zoomDoel != null || k.glij || k.knijp || k.sleep || k.kader || k.bouwModus || k.gloed) return false;
  if (k.vingers && k.vingers.size) return false;
  const pl = k.pijl;
  if (pl && (pl.ArrowUp || pl.ArrowDown || pl.ArrowLeft || pl.ArrowRight)) return false;
  return true;
}

// Moet er nog gebakken worden (terrein, werk, kust, wegennet, ritten)? Dan tekent het spel op volle snelheid door.
export function kaartBezig(k) {
  if (!k) return false;
  if (k.terreinLaag?.taak || k.werkLaag?.voorGen || k.kustLaag?.voorGen) return true;
  if (k.wegennet && (k.wegennet.klaar === false || k.wegennet.bouwer)) return true;
  if (k.levenLaag?.rit?.taak) return true;
  return false;
}

// Hoeveel ms het volgende beeld mag wachten: 0 = elk beeld tekenen.
export function rustWacht({ pauze, stil, bezig, wakker, zoom }) {
  if (!pauze || !stil || bezig || wakker) return 0;
  return zoom >= RUST_STRAAT_ZOOM ? RUST_MS_STRAAT : RUST_MS_STIL;
}

// ---------- met opslag en menu ----------

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEUZE_TEKST = { auto: 'Automatisch', mooi: 'Mooi', zuinig: 'Zuinig' };
const UITLEG = {
  auto: 'Het spel zet het beeld lichter als het traag wordt.',
  mooi: 'Altijd het scherpste beeld, ook als het wat trager is.',
  zuinig: 'Lager beeld, minder weer en verkeer: soepel en zuinig voor je batterij.',
};
const TOAST = [
  '',
  'Het beeld is iets lichter gezet om soepel te blijven. In het Menu kies je zelf wat je wilt.',
  'Het beeld is nog lichter gezet (minder weer en verkeer) om soepel te blijven. In het Menu kies je zelf wat je wilt.',
  'Het beeld staat nu op het lichtst: het inzoomen stopt eerder. In het Menu kies je zelf wat je wilt.',
];

// ctx: { opslag, toast } (opslag: localStorage-achtig of null, toast: (tekst, soort) => void).
// Alleen weergave: de trap gaat via trap(); main.js geeft hem door aan de kaart (KaartView.zetKwaliteit).
export function maakKwaliteit(ctx = {}) {
  const opslag = 'opslag' in ctx ? ctx.opslag : (() => { try { return globalThis.localStorage ?? null; } catch { return null; } })();
  const toast = ctx.toast ?? (() => {});
  const lees = () => { try { return JSON.parse(opslag?.getItem(OPSLAG_SLEUTEL) ?? 'null'); } catch { return null; } };
  const bewaar = () => { try { opslag?.setItem(OPSLAG_SLEUTEL, JSON.stringify({ keuze: k.keuze, trap: k.autoTrap })); } catch { /* geen opslag: het spel gaat gewoon door */ } };

  const bewaard = lees();
  const k = {
    keuze: BEELD_KEUZES.includes(bewaard?.keuze) ? bewaard.keuze : 'auto',
    autoTrap: klem(Math.round(bewaard?.trap) || 0, 0, TRAP_MAX),
    meting: { ema: 0, traagMs: 0, rustMs: 0 },
    wakkerTot: 0,
    vorigPauze: null,
  };

  const trap = () => trapVoor(k.keuze, k.autoTrap);

  // Eén echt getekend beeld op volle snelheid. dtMs: tijd sinds het vorige getekende beeld, restMs: wat daarvan niet aan de
  // simulatie lag. Geeft de nieuwe trap terug als die net veranderde, anders null.
  function meet(restMs) {
    if (k.keuze !== 'auto' || k.autoTrap >= TRAP_MAX) return null;
    if (!meetStap(k.meting, restMs)) return null;
    k.autoTrap += 1;
    bewaar();
    toast(TOAST[k.autoTrap], 'info');
    return k.autoTrap;
  }

  function zetKeuze(keuze) {
    if (!BEELD_KEUZES.includes(keuze) || keuze === k.keuze) return;
    k.keuze = keuze;
    if (keuze === 'auto') k.autoTrap = 0; // opnieuw beginnen op het mooiste beeld
    k.meting = { ema: 0, traagMs: 0, rustMs: SETTLE_MS };
    bewaar();
  }

  // Bediening: een aanraking, toets of wielstap houdt het beeld op volle snelheid voor WAK_MS.
  function wek(nu) { if (nu > k.wakkerTot - WAK_MS) k.wakkerTot = nu + WAK_MS; }

  // Hoeveel ms mag het volgende beeld wachten? (0: nu tekenen.)
  function wacht(nu, { pauze, kaart }) {
    if (k.vorigPauze !== pauze) { k.vorigPauze = pauze; wek(nu); }
    return rustWacht({ pauze, stil: kaartStil(kaart), bezig: kaartBezig(kaart), wakker: nu < k.wakkerTot, zoom: kaart?.zoom ?? 1 });
  }

  // Luisteren naar bediening op het document (alleen in de browser).
  function bindInvoer(doc = typeof document !== 'undefined' ? document : null) {
    if (!doc?.addEventListener) return;
    for (const naam of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart']) doc.addEventListener(naam, (e) => wek(e.timeStamp || 0), { passive: true, capture: true });
  }

  const menuHtml = () => `<div class="beeld-keuze" style="margin-top:10px;font-size:13px"><b>Beeld</b>
    <div class="keuzes" style="margin-top:4px">${BEELD_KEUZES.map((id) => `<button class="knop klein${k.keuze === id ? ' primair' : ''}" data-beeld="${id}" aria-pressed="${k.keuze === id}">${esc(KEUZE_TEKST[id])}</button>`).join('')}</div>
    <div class="zacht" id="m-beeld-uitleg" style="font-size:12px;margin-top:4px">${esc(UITLEG[k.keuze])}</div></div>`;
  const bindMenu = (root) => {
    for (const b of root.querySelectorAll('[data-beeld]')) {
      b.onclick = () => {
        zetKeuze(b.dataset.beeld);
        for (const o of root.querySelectorAll('[data-beeld]')) { const aan = o.dataset.beeld === k.keuze; o.classList.toggle('primair', aan); o.setAttribute('aria-pressed', String(aan)); }
        const u = root.querySelector('#m-beeld-uitleg'); if (u) u.textContent = UITLEG[k.keuze];
      };
    }
  };

  return { trap, meet, zetKeuze, wek, wacht, bindInvoer, menuHtml, bindMenu, stand: () => ({ keuze: k.keuze, autoTrap: k.autoTrap, trap: trap(), ...k.meting }) };
}
