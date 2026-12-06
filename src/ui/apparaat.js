// C21a: één manier om een aanraakscherm te herkennen. Overal waar tekst of gedrag per apparaat verschilt, gebruik je
// isAanraak(). De breedte (max-width: 600px) blijft alleen voor de opmaak, zodat een tablet met aanraakscherm ook de
// tikteksten krijgt. Zet ook de klasse 'aanraak' op body, zodat CSS grotere tikvlakken kan geven.
// Geen klok, geen toestand: dit bestand leest alleen de browser.

export const AANRAAK_REGEL = '(hover: none) and (pointer: coarse)';

let mq = null;
function media() {
  if (mq === null) mq = typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(AANRAAK_REGEL) : false;
  return mq || null;
}

export function isAanraak() {
  return !!media()?.matches;
}

// Kan dit toestel trillen? Op een iPhone (Safari) bestaat navigator.vibrate niet.
export function kanTrillen() {
  return typeof globalThis.navigator?.vibrate === 'function';
}

// Kiest de tekst voor dit apparaat: kiesTekst('Tik ...', 'Klik ...').
export function kiesTekst(aanraak, computer) {
  return isAanraak() ? aanraak : computer;
}

function zetKlasse() {
  const b = globalThis.document?.body;
  if (b) b.classList.toggle('aanraak', isAanraak());
}

if (globalThis.document) {
  zetKlasse();
  media()?.addEventListener?.('change', zetKlasse);
}
