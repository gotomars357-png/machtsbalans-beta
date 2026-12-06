// C23: Intelligente kaart-streaming en richtingsgevoelig vooruit-bakken bij pannen/zoomen.
// Pure module zonder DOM, zonder eigen klok en zonder toeval (één-klok-regel).
// Leidt uit de camerabeweging per beeld (dt uit map.cameraStap) een gladgestreken wereldsnelheid (vx, vy) en
// kijkrichting (dx, dy) af, zodat terrein.js en zee.js:
//   1. Zichtbare brokken eerst bakken, met voorrang voor het midden en de inkomende schermrand;
//   2. Zodra het zichtbare beeld klaar is, vrije ms uit bakbudget benutten om vooruit te bakken in de
//      bewegingsrichting (vooral links/rechts op een smal iPhone-scherm), uitgeschakeld op Lichte stand trap >= 2;
//   3. Slimme LRU-retentie met anti-thrashing hysterese gebruiken: oude brokken ver weg of achter de camera maken
//      plaats voor inkomende brokken, zonder dat directe buren elkaar ooit wegdrukken of de pauzelus wakker houden.

export const STREAM_CH = 64; // wereldeenheden per brok (gelijk aan CH in terrein.js en zee.js)
export const STREAM_TAU_OP = 0.08; // s: snelle reactie zodra de speler begint te slepen/pannen
export const STREAM_TAU_AF = 0.18; // s: korte richtingsherinnering bij loslaten tussen twee vegen
export const STREAM_PAN_DREMPEL = 2.5; // wereldeenheden/s waarboven we richting gebruiken
export const STREAM_SCHERM_DREMPEL = 0.04; // schermbreedtes/s waarboven pan actief is (ook op hoge zoom)
export const STREAM_STIL_V = 1.2; // wereldeenheden/s waaronder snelheid naar 0 klapt
export const STREAM_SPRONG = 220; // wereldeenheden in één beeld: sprong/teleport, geen sleepsnelheid
export const EVICT_HYSTERESE = 25; // minimale scorewinst om voorbak een ander brok uit de cache te laten verdringen

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Prefetch-beleid per Lichte-stand-trap (kwaliteit.js):
//   0 (Mooi / Auto): 1-ring rondom beeld + tot 2 brokken vooruit in bewegingsrichting, 100% van DOEL_BYTES
//   1 (Scherpte):    alleen smalle voorkant-strook (1 brok vooruit) bij beweging, max 74% van DOEL_BYTES (~28 MB)
//   2+ (Zuinig):     offscreen prefetch volledig uit
export function voorbakInstelling(kwTrap = 0) {
  const trap = kwTrap || 0;
  if (trap >= 2) return { aan: false, straal: 0, vooruit: 0, alleenVooruit: true, doelFractie: 1 };
  if (trap === 1) return { aan: true, straal: 1, vooruit: 1, alleenVooruit: true, doelFractie: 0.74 };
  return { aan: true, straal: 1, vooruit: 2, alleenVooruit: false, doelFractie: 1 };
}

// Ringafstand van brok (ck, cr) buiten het zichtbare brokkader [k0, k1, r0, r1] (0 = in beeld, 1 = directe buur, ...).
export function ringAfstand(ck, cr, k0, k1, r0, r1) {
  const ek = ck < k0 ? k0 - ck : ck > k1 ? ck - k1 : 0;
  const er = cr < r0 ? r0 - cr : cr > r1 ? cr - r1 : 0;
  return ek > er ? ek : er;
}

// Cosinus tussen de bewegingsrichting (dx, dy) en de vector van (mx, my) naar brokmidden (bx, by).
// Geeft 0 als de camera stilstaat of het brok precies in het midden ligt.
export function richtingsCos(ck, cr, mx, my, dx, dy, ch = STREAM_CH) {
  if (!dx && !dy) return 0;
  const rx = ck * ch + ch * 0.5 - mx;
  const ry = cr * ch + ch * 0.5 - my;
  const l = Math.hypot(rx, ry);
  return l > 1e-4 ? (rx * dx + ry * dy) / l : 0;
}

// Prioriteitsscore voor een ZICHTBAAR brok (lager = eerder bakken).
// In rust: afstand tot het midden (identiek aan vroeger).
// Bij pannen: focus schuift vooruit naar de inkomende schermrand, en de vertrekkende rand krijgt een straf.
export function zichtBrokScore(ck, cr, mx, my, hw, hh, stream, ch = STREAM_CH) {
  const bx = ck * ch + ch * 0.5;
  const by = cr * ch + ch * 0.5;
  if (!stream?.panActief) {
    const ux = (bx - mx) / ch, uy = (by - my) / ch;
    return ux * ux + uy * uy;
  }
  const dx = stream.dx, dy = stream.dy;
  const fx = mx + dx * Math.min(hw * 0.65, ch * 0.85);
  const fy = my + dy * Math.min(hh * 0.65, ch * 0.85);
  const ux = (bx - fx) / ch, uy = (by - fy) / ch;
  const proj = ((bx - mx) * dx + (by - my) * dy) / ch;
  const achterStraf = proj < -0.25 ? -proj * 1.4 : 0;
  return ux * ux + uy * uy + achterStraf;
}

// Prioriteitsscore voor een OFFSCREEN voorbak-brok (lager = eerder bakken; Infinity = overslaan).
export function voorbakBrokScore(ck, cr, kader, mx, my, stream, inst, ch = STREAM_CH) {
  const [k0, k1, r0, r1] = kader;
  const ring = ringAfstand(ck, cr, k0, k1, r0, r1);
  if (ring <= 0) return Infinity;
  const actief = !!stream?.panActief;
  const dx = actief ? stream.dx : 0;
  const dy = actief ? stream.dy : 0;
  const cos = actief ? richtingsCos(ck, cr, mx, my, dx, dy, ch) : 0;

  if (inst.alleenVooruit && (!actief || cos < 0.35)) return Infinity;
  if (ring >= 2 && (!actief || cos < 0.45)) return Infinity;
  if (actief && cos < -0.15) return Infinity;

  const bx = ck * ch + ch * 0.5;
  const by = cr * ch + ch * 0.5;
  const afst = Math.hypot(bx - mx, by - my) / ch;
  return ring * 2.5 + afst * 0.6 - (actief ? cos * 3.2 : 0);
}

// Zoekbereik [minK, maxK, minR, maxR] voor offscreen voorbak-kandidaten.
export function voorbakBereik(kader, kolC, rijC, stream, inst) {
  const [k0, k1, r0, r1] = kader;
  if (!inst.aan) return null;
  const s = inst.straal;
  let a0 = k0 - s, a1 = k1 + s, b0 = r0 - s, b1 = r1 + s;
  if (stream?.panActief && inst.vooruit > s) {
    const extra = inst.vooruit - s;
    if (stream.dx > 0.25) a1 += extra;
    else if (stream.dx < -0.25) a0 -= extra;
    if (stream.dy > 0.25) b1 += extra;
    else if (stream.dy < -0.25) b0 -= extra;
  }
  return [
    Math.max(0, a0),
    Math.min(kolC - 1, a1),
    Math.max(0, b0),
    Math.min(rijC - 1, b1),
  ];
}

// Bewaarwaarde van een brok in de cache (HOGER = waardevoller = liever bewaren; LAGER = eerst opruimen).
// Zichtbare brokken (gebruikt === frame) krijgen Infinity en worden nooit opgeruimd.
export function bewaarScore(ck, cr, R, gebruikt, frame, kader, mx, my, stream, huidigR, ch = STREAM_CH) {
  if (gebruikt === frame) return Infinity;
  const [k0, k1, r0, r1] = kader;
  const ring = ringAfstand(ck, cr, k0, k1, r0, r1);
  let score = 0;
  if (ring === 0) score += 70;
  else if (ring === 1) score += 40;
  else if (ring === 2) score += 10;
  else score -= (ring - 2) * 15;

  if (R !== huidigR) score -= 30;

  if (stream?.panActief) {
    const cos = richtingsCos(ck, cr, mx, my, stream.dx, stream.dy, ch);
    if (cos > 0.25 && ring <= 2) score += 80 * cos;
    else if (cos < -0.2) score -= 35 * (-cos);
  }

  const leeftijd = Math.max(0, frame - gebruikt);
  score -= Math.min(leeftijd, 600) * 0.05;
  return score;
}

// Kiest het minst waardevolle brok uit een cache-Map om op te ruimen (nooit gebruikt === frame).
// Geeft { sleutel, brok, score, ring } terug, of null als niets veilig weg mag.
export function kiesSlachtoffer(cache, frame, kader, mx, my, stream, huidigR, ch = STREAM_CH) {
  let sleutel = null, brok = null, laagst = Infinity, slRing = 0;
  const [k0, k1, r0, r1] = kader;
  for (const [k, b] of cache) {
    if (b.gebruikt === frame) continue;
    const sc = bewaarScore(b.ck, b.cr, b.R, b.gebruikt, frame, kader, mx, my, stream, huidigR, ch);
    if (sc < laagst) {
      laagst = sc;
      sleutel = k;
      brok = b;
      slRing = ringAfstand(b.ck, b.cr, k0, k1, r0, r1);
    }
  }
  return brok ? { sleutel, brok, score: laagst, ring: slRing } : null;
}

// Mag voorbak een slachtoffer verdringen om ruimte te maken voor kandidaat (ck, cr) op huidigR?
// Strenge anti-thrashing regel:
//   - Een brok op een andere LOD (verouderde zoom) mag altijd plaatsmaken;
//   - Een brok op dezelfde LOD alleen als het minstens in ring >= 2 ligt ÉN de kandidaat minstens EVICT_HYSTERESE
//     hoger scoort (zo kunnen twee ring-1 buren elkaar nooit ping-pongen, en stopt voorbak netjes in rust).
export function magVoorbakVerdringen(slachtoffer, ck, cr, frame, kader, mx, my, stream, huidigR, ch = STREAM_CH) {
  if (!slachtoffer || slachtoffer.brok.gebruikt === frame) return false;
  if (slachtoffer.brok.R !== huidigR) return true;
  if (slachtoffer.ring < 2) return false;
  const nieuwScore = bewaarScore(ck, cr, huidigR, frame - 1, frame, kader, mx, my, stream, huidigR, ch);
  return nieuwScore >= slachtoffer.score + EVICT_HYSTERESE;
}

// Dichtstbijzijnde / scherpste terugval-LOD-volgorde wanneer de gewenste R nog niet gebakken is.
// Bij R=6 liever neer-geschaalde R=12 (haarscherp) dan opgeblazen R=3; bij R=12 eerst R=6, dan R=3.
export function lodTerugvalVolgorde(R) {
  if (R >= 12) return [6, 3];
  if (R >= 6) return [12, 3];
  return [6, 12];
}

// Volger per KaartView: houdt gladgestreken camera-beweging en panrichting bij op basis van dt.
export class KaartStream {
  constructor() {
    this.reset();
  }

  reset(cx = NaN, cy = NaN, zoom = NaN) {
    this.x = cx;
    this.y = cy;
    this.zoom = zoom;
    this.vx = 0;
    this.vy = 0;
    this.dx = 0;
    this.dy = 0;
    this.snelheid = 0;
    this.snelheidScherm = 0;
    this.panActief = false;
    this.zoomSnelheid = 0;
  }

  // Eén stap per beeld aan het eind van KaartView.cameraStap(dt). Gebruikt uitsluitend dt (geen eigen klok).
  werkBij(view, dt) {
    if (!view || !Number.isFinite(view.cx) || !Number.isFinite(view.cy)) return;
    const cx = view.cx, cy = view.cy, zoom = view.zoom ?? 1;
    if (!Number.isFinite(this.x) || !Number.isFinite(this.y)) {
      this.x = cx; this.y = cy; this.zoom = zoom;
      return;
    }
    const ddx = cx - this.x, ddy = cy - this.y;
    const sprong = Math.hypot(ddx, ddy);
    if (!(dt > 0) || dt > 0.5 || sprong > STREAM_SPRONG) {
      this.reset(cx, cy, zoom);
      return;
    }
    const rvx = ddx / dt, rvy = ddy / dt;
    const rv = Math.hypot(rvx, rvy);
    const tau = rv > STREAM_STIL_V ? STREAM_TAU_OP : STREAM_TAU_AF;
    const a = 1 - Math.exp(-dt / tau);
    this.vx += (rvx - this.vx) * a;
    this.vy += (rvy - this.vy) * a;
    this.zoomSnelheid = Number.isFinite(this.zoom) ? Math.abs(zoom - this.zoom) / dt : 0;
    this.x = cx;
    this.y = cy;
    this.zoom = zoom;

    const sc = typeof view.schaal === 'function' ? view.schaal() : 0;
    const w = view.w || 1;
    this.snelheid = Math.hypot(this.vx, this.vy);
    this.snelheidScherm = sc > 0 ? (this.snelheid * sc) / w : 0;

    if (this.snelheid < STREAM_STIL_V && this.snelheidScherm < STREAM_SCHERM_DREMPEL * 0.5) {
      this.vx = 0; this.vy = 0; this.dx = 0; this.dy = 0;
      this.snelheid = 0; this.snelheidScherm = 0;
      this.panActief = false;
      return;
    }
    this.dx = this.vx / this.snelheid;
    this.dy = this.vy / this.snelheid;
    this.panActief = this.snelheid >= STREAM_PAN_DREMPEL || this.snelheidScherm >= STREAM_SCHERM_DREMPEL;
  }

  // Voorspeld kijkpunt over tSec seconden vooruit, begrensd op max 1,5 brok vooruit.
  vooruitPunt(cx, cy, tSec = 0.45) {
    if (!this.panActief) return { x: cx, y: cy };
    const maxStap = STREAM_CH * 1.5;
    const ox = clamp(this.vx * tSec, -maxStap, maxStap);
    const oy = clamp(this.vy * tSec, -maxStap, maxStap);
    return { x: clamp(cx + ox, 0, 1000), y: clamp(cy + oy, 0, 620) };
  }
}
