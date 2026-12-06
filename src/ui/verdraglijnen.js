// Kaart-atmosfeer (C23): diplomatieke verdragslijnen op strategische zoom (blueprint §6) en subtiele tik-rimpel bij selectie.
// Volledig op de ene kaartklok (`nu` uit map.js): geen performance.now, geen Date, geen Math.random.
// Leest alleen `view.state`; schrijft nooit naar state. 0 overhead wanneer er geen verdragen of rimpels zijn.

import { verdragDef } from '../engine/verdragen.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export const RIMPEL_DUUR_MS = 420;
const MAX_RIMPELS = 4;

// Kleur per verdragssoort (werkt ook op pack-eigen soorten via trefwoord-herkenning).
export function verdragKleur(soortId, status = 'actief') {
  if (status === 'open') return '#7fb2ff';
  const id = String(soortId ?? '').toLowerCase();
  if (id.includes('verdedig') || id.includes('bond') || id.includes('schild')) return '#5fd38d';
  if (id.includes('handel') || id.includes('kanaal') || id.includes('tol') || id.includes('vloot')) return '#f0b429';
  if (id.includes('tech') || id.includes('onderzoek') || id.includes('zon') || id.includes('energie') || id.includes('water')) return '#5cc8ff';
  if (id.includes('aanval') || id.includes('agressie') || id.includes('vrede') || id.includes('grens') || id.includes('ontspanning')) return '#c4b5fd';
  return '#e6c16a';
}

// Pure selectie van verdragsbogen die op dit zoomniveau zichtbaar zijn.
// Geeft [] (0 werk) wanneer er geen actieve/open verdragen zijn of de zoom te diep is.
export function verzamelVerdragBogen(state, zoom = 1) {
  const lijst = state?.verdragen;
  if (!lijst || !lijst.length) return [];
  const strat = clamp(1.9 - zoom * 0.5, 0, 1);
  if (strat <= 0.01) return [];

  const speler = state.speler;
  const paarTel = {};
  const uit = [];
  for (let i = 0; i < lijst.length; i++) {
    const v = lijst[i];
    if (!v || (v.status !== 'actief' && v.status !== 'open')) continue;
    const eigen = v.a === speler || v.b === speler;
    const inkomend = v.status === 'open' && v.b === speler;
    // Voor de rust op de kaart: alle actieve spelerverdragen, inkomende voorstellen aan de speler,
    // en bij AI-paren alleen actieve verdedigingspacten (zeer subtiel).
    const aiPact = !eigen && v.status === 'actief' && String(v.soort ?? '').includes('verdedig');
    if (!eigen && !aiPact) continue;
    if (eigen && v.status === 'open' && !inkomend) continue;

    const lo = v.a < v.b ? v.a : v.b;
    const hi = v.a < v.b ? v.b : v.a;
    const paar = `${lo}-${hi}`;
    const volg = paarTel[paar] ?? 0;
    paarTel[paar] = volg + 1;

    const def = verdragDef(state, v.soort);
    uit.push({
      id: v.id,
      a: v.a,
      b: v.b,
      soort: v.soort,
      status: v.status,
      eigen,
      inkomend,
      volg,
      kleur: verdragKleur(v.soort, v.status),
      icoon: def?.icoon ?? (inkomend ? '✉' : '📜'),
      dik: eigen && (v.status === 'actief' && String(v.soort ?? '').includes('verdedig')),
    });
  }
  return uit;
}

function landAnker(view, idx) {
  const m = view.midden?.[idx];
  if (m) return [m.x, m.y];
  const h = view.geo?.hoofdstad?.[idx];
  const t = h != null && h >= 0 ? view.geo?.tegels?.[h] : null;
  return t ? [t.x, t.y] : null;
}

// Tekent actieve diplomatieke verdragsbogen en inkomende voorstellen op strategische zoom.
export function tekenVerdragLijnen(c, view, sc, nu = 0) {
  const s = view?.state;
  const lijst = s?.verdragen;
  if (!lijst || !lijst.length) return 0;
  const strat = clamp(1.9 - (view.zoom ?? 1) * 0.5, 0, 1);
  if (strat <= 0.01) return 0;

  const bogen = verzamelVerdragBogen(s, view.zoom ?? 1);
  if (!bogen.length) return 0;

  const statisch = !Number.isFinite(nu) || nu <= 0 || !!view.rustig || !!globalThis.__kijkEcht;
  const puls = statisch ? 0.78 : 0.58 + 0.34 * (0.5 + 0.5 * Math.sin(nu * 0.0045));

  c.save();
  let getekend = 0;
  for (let i = 0; i < bogen.length; i++) {
    const b = bogen[i];
    const pa = landAnker(view, b.a);
    const pb = landAnker(view, b.b);
    if (!pa || !pb) continue;
    const [ax, ay] = view.naarScherm(pa[0], pa[1]);
    const [bx, by] = view.naarScherm(pb[0], pb[1]);
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 12) continue;

    // Loodrechte booghoogte zodat meerdere verdragen tussen hetzelfde paar mooi naast elkaar liggen.
    const nx = -dy / len;
    const ny = dx / len;
    const tekenRichting = b.volg % 2 === 0 ? 1 : -1;
    const boog = (22 + Math.floor(b.volg / 2) * 16) * tekenRichting * Math.min(1.3, 0.7 + (view.zoom ?? 1) * 0.2);
    const cx = (ax + bx) * 0.5 + nx * boog;
    const cy = (ay + by) * 0.5 + ny * boog;

    if (b.eigen) {
      // Subtiele donkere onderlijn voor contrast op lichte én donkere kaartvlakken
      c.globalAlpha = strat * (b.inkomend ? 0.35 * puls : 0.42);
      c.strokeStyle = 'rgba(6, 12, 18, 0.85)';
      c.lineWidth = b.dik ? 4.4 : 3.2;
      c.setLineDash([]);
      c.beginPath();
      c.moveTo(ax, ay);
      c.quadraticCurveTo(cx, cy, bx, by);
      c.stroke();

      // Hoofdlijn in verdragskleur
      c.globalAlpha = strat * (b.inkomend ? puls : b.dik ? 0.92 : 0.78);
      c.strokeStyle = b.kleur;
      c.lineWidth = b.dik ? 2.4 : 1.7;
      c.setLineDash(b.inkomend ? [6, 5] : b.dik ? [] : [8, 4]);
      if (b.inkomend && !statisch) c.lineDashOffset = -(nu * 0.018);
      c.beginPath();
      c.moveTo(ax, ay);
      c.quadraticCurveTo(cx, cy, bx, by);
      c.stroke();
      c.lineDashOffset = 0;
      c.setLineDash([]);

      // Klein medaillon exact op het midden van de kwadratische boog (t = 0.5)
      const mx = 0.25 * ax + 0.5 * cx + 0.25 * bx;
      const my = 0.25 * ay + 0.5 * cy + 0.25 * by;
      if (mx > -20 && my > -20 && mx < (view.w ?? 2000) + 20 && my < (view.h ?? 2000) + 20) {
        const r = b.dik ? 10 : 8.5;
        c.globalAlpha = strat * (b.inkomend ? Math.min(1, puls + 0.15) : 0.95);
        c.fillStyle = 'rgba(11, 18, 26, 0.92)';
        c.beginPath();
        c.arc(mx, my, r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = b.kleur;
        c.lineWidth = b.dik ? 1.8 : 1.3;
        c.stroke();
        c.font = `${b.dik ? 11 : 10}px ${EMOJI}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#f2f5f8';
        c.fillText(b.icoon, mx, my + 0.5);
      }
    } else {
      // AI-verdedigingspact: zeer rustig op de achtergrond
      c.globalAlpha = strat * 0.28;
      c.strokeStyle = b.kleur;
      c.lineWidth = 1.1;
      c.setLineDash([4, 5]);
      c.beginPath();
      c.moveTo(ax, ay);
      c.quadraticCurveTo(cx, cy, bx, by);
      c.stroke();
      c.setLineDash([]);
    }
    getekend += 1;
  }
  c.restore();
  return getekend;
}

// ---------- Subtiele tik-rimpel bij kaartselectie ----------

export function maakTikRimpels() {
  const lijst = [];

  function tik(wx, wy, nu) {
    if (!Number.isFinite(wx) || !Number.isFinite(wy) || !Number.isFinite(nu) || nu <= 0) return;
    if (globalThis.__kijkEcht) return;
    lijst.push({ wx, wy, start: nu });
    if (lijst.length > MAX_RIMPELS) lijst.shift();
  }

  function wis() {
    lijst.length = 0;
  }

  function teken(c, view, nu) {
    if (!lijst.length) return 0;
    if (!Number.isFinite(nu) || nu <= 0 || view?.rustig || globalThis.__kijkEcht) {
      if (view?.rustig) lijst.length = 0;
      return 0;
    }
    let getekend = 0;
    c.save();
    for (let i = lijst.length - 1; i >= 0; i--) {
      const r = lijst[i];
      const dt = nu - r.start;
      if (dt < 0 || dt >= RIMPEL_DUUR_MS) {
        lijst.splice(i, 1);
        continue;
      }
      const p = dt / RIMPEL_DUUR_MS;
      const ease = 1 - (1 - p) * (1 - p) * (1 - p); // easeOutCubic
      const alfa = (1 - p) * (1 - p);
      const [sx, sy] = view.naarScherm(r.wx, r.wy);
      const buiten = 7 + ease * 24;
      const binnen = 3 + ease * 13;

      c.strokeStyle = '#f0b429';
      c.globalAlpha = alfa * 0.62;
      c.lineWidth = 1.8 - ease * 0.7;
      c.beginPath();
      c.arc(sx, sy, buiten, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = '#fff3cf';
      c.globalAlpha = alfa * 0.35;
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(sx, sy, binnen, 0, Math.PI * 2);
      c.stroke();
      getekend += 1;
    }
    c.restore();
    return getekend;
  }

  return { tik, teken, wis, aantal: () => lijst.length };
}
