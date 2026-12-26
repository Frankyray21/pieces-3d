// Les noms et la phrase : la pièce dont parle la phrase est nommée, sur elle, tant que la phrase est là (critiques du
// 2026-12-22, « élève », « foreur », « écrans »).
import { dansPhrase, motDans } from './coupe-noms.js';
import './noms-phrase.css';

// places essayées le long de la partie qu'on voit de la pièce, la première d'abord (à l'œil)
const PLACES = [0.5, 0.32, 0.68, 0.16, 0.84];
const dites = new Map(); // pièce → la phrase en parle-t-elle ? (relu quand la phrase change)
let phraseLue = null;
/** Coupe du trou : ajoute à items les pièces que la phrase dit et que rien d'autre ne nomme, sans mot.
 *  vue() : [de, à], bout du trou montré (m) ; lieux : [nom, () => [de, à, y (rayon), plus] ou null (pièce absente)]. */
export function citer(items, phrase, vue, lieux) {
  if (phrase !== phraseLue) { phraseLue = phrase; dites.clear(); }
  if (!phrase) return;
  let v = null;
  for (const [nom, ou] of lieux) {
    if (!dites.has(nom)) dites.set(nom, dansPhrase(nom, phrase) >= 0);
    if (!dites.get(nom) || items.some((it) => it.xs?.length !== 0 && dansPhrase(nom, it.nom) >= 0)) continue; // (déjà nommée, seule ou avec d'autres)
    const q = ou();
    if (!q || !(v ||= vue())) continue;
    const [a, b, y, plus] = q, x0 = Math.max(a, v[0]), lg = Math.min(b, v[1]) - x0;
    if (lg < 0.02 * (v[1] - v[0])) continue; // (hors de la vue)
    const { duBout, ...reste } = plus || {}; // (duBout : pièce qui s'allonge, le core pendant le forage ; ses points se comptent depuis son bout fixe)
    const xs = duBout ? [0.3, 0.45, 0.2, 0.65, 0.9, 0.12].filter((d) => d < lg).map((d) => x0 + lg - d) : PLACES.map((f) => x0 + f * lg);
    if (!xs.length) continue; // (le core commence à peine : son bout du haut file, le nom attend qu'il ait poussé)
    items.push({ nom, verbe: '', x: xs[0], xs, y, info: true, ...reste });
  }
}

/** Vue « Tête », hors séquence : à quoi sert chaque pièce, en trois ou quatre mots, dans la pastille de son nom (critique
 *  « modes » du 2026-12-22 ; sources : les mêmes que les explications de tete-carottier.js, manuel et vidéo Fordia). */
export const ROLES_TETE = {
  lance: 'l\'overshot l\'accroche',
  douille: 'replie les latches',
  verrous: 'bloquent la remontée',
  raccordV: 'retient les latches',
  epaulement: 'porte le tube',
  bague: 'arrête la tête',
  indicatrice: 'retient la ball à la descente',
  bille: 'signale le tube posé',
  soupapes: 'signalent le tube plein',
  broche: 'règle le gap',
  ecrou: 'bloque le réglage',
  butees: 'laissent le tube immobile',
};

/** La même marque sous le mot de la phrase et sous le nom posé sur l'image : un trait fin, de la couleur du nom (blanc, orange :
 *  ça bouge, jaune : le coup, bleu : l'eau). Le texte de la phrase n'est pas touché (coupe-pedago.js l'écrit) : le trait passe par
 *  CSS.highlights ; navigateur trop vieux : pas de trait. noms : creerNoms() de la vue montrée. */
export function creerMarque(panneau) {
  const G = ['info', 'bouge', 'choc', 'eau'], H = typeof CSS !== 'undefined' && CSS.highlights && window.Highlight ? {} : null;
  if (!H) return () => {};
  for (const g of G) CSS.highlights.set(`sm-nom-${g}`, H[g] = new window.Highlight());
  let vue = null, version = -1, el = null, textes = ['', ''];
  return (noms) => {
    el ||= panneau.querySelector('.sm-aides-idee');
    if (!el || (noms === vue && (noms ? noms.version : -1) === version && el.children[0].textContent === textes[0] && el.children[1].textContent === textes[1])) return;
    vue = noms; version = noms ? noms.version : -1; textes = [el.children[0].textContent, el.children[1].textContent];
    for (const g of G) H[g].clear();
    if (!noms) return;
    const l = noms.dits;
    for (const p of el.children) {
      const t = p.firstChild;
      if (!t || t.nodeType !== 3) continue;
      // (espaces insécables et « mots collés » : cherchés comme des espaces simples, puis remis à leur place)
      const brut = t.data, ou = [];
      let net = '';
      for (let i = 0; i < brut.length; i++) if (brut[i] !== '\u2060') { ou.push(i); net += brut[i] === '\u00a0' ? ' ' : brut[i]; }
      for (const { nom, genre } of l) {
        const m = motDans(nom, net);
        if (!m) continue;
        const r = document.createRange();
        r.setStart(t, ou[m[0]]); r.setEnd(t, ou[m[0] + m[1] - 1] + 1);
        H[genre].add(r);
      }
    }
  };
}
