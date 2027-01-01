// Tous les mécanismes d'une foreuse : ceux de liste.js, puis les composants hydrauliques des leçons qui ont une place sur elle.
// Chaque mécanisme reçoit le trajet de son fluide, sa vitesse (assez lente pour le suivre des yeux) et ce qui reste opaque.
import { MECANISMES } from './liste.js';
import { COMPOSANTS, PLACES } from './places.js';
import { LECONS, STATUTS } from '../lecons/lecons.js';
import { ELECTRIQUES, alimentation } from './electricite.js';

const NOMS = { pompe: 'Pompe à pistons', 'axe-brise': 'Moteur à axe brisé', 'banc-ouvert': 'Distributeur en banc, centre ouvert', 'banc-ferme': 'Distributeur en banc, centre fermé', 'banc-ls': 'Distributeur en banc, détection de charge', 'bloc-fore': 'Distributeur : bloc foré à cartouches' }; // noms que placer.js reconnaît pour l'échelle
const AIR = ["L'air arrive par le boyau, qui ne tourne pas.", "Il passe du corps fixe à la broche tournante ; la garniture l'empêche de fuir.", "Il descend au centre des tiges jusqu'au marteau."];
const leconDe = ([, f, o = {}]) => { const l = LECONS.filter((x) => x.f === f); return l.find((x) => ['type', 'entr', 'sortie', 'sorte'].every((k) => x.o[k] === o[k])) || l[0]; };

export function mecanismesDe(id, base) {
  const plus = Object.entries(COMPOSANTS[base]).map(([cle, pose]) => {
    const l = LECONS.find((x) => x.id === cle), [, quoi, statut, feuille, precision] = l.sur.find(([d]) => d === base), nom = NOMS[cle] || l.nom;
    for (const t of new Set([PLACES[base], PLACES[id]])) if (t) t[nom] = { ...pose, ...(t === PLACES[id] ? COMPOSANTS[id]?.[cle] : null), nom: quoi };
    return [nom, l.f, { ...l.o, ...l.oSur?.[base] }, `${l.role} Repérage sur cette foreuse : ${STATUTS[statut][0].toLowerCase()}.${precision ? ` ${precision}` : ''}`, feuille];
  });
  return [...electricite(base), ...[...MECANISMES[base], ...plus].map((m) => { // les noms et les options de liste.js l'emportent
    const l = leconDe(m), air = l?.id === 'emerillon' && m[2]?.fluide === 'air';
    if (l?.oSur?.[base]) m = [m[0], m[1], { ...l.oSur[base], ...m[2] }, ...m.slice(3)]; // la construction propre à cette foreuse
    return Object.assign([...m], l && { trajet: air ? AIR : l.trajetSur[base] || l.trajet, fluide: air ? "l'air" : l.fluide, allure: l.allure, plein: l.plein });
  })];
}
/** Alimentation électrique : du vrai coffret au vrai moteur, avec les réserves de sa leçon. */
function electricite(base) {
  const q = ELECTRIQUES[base]; if (!q) return [];
  const l = LECONS.find((x) => x.f === alimentation), [, quoi, statut, , precision] = l.sur.find(([d]) => d === base), etapes = l.etapes.map((e, i) => l.variantes.find((v) => v.pas === i && v.sur.includes(base))?.etape || e);
  const mille = base === 'cubex-mri-5200', dire = (t) => (mille ? t.replace(/600 à 120 V/g, '1000 à 120 V').replace(/600 V/g, '1000 V') : t); // tension que donne son manuel
  const m = [mille ? 'Alimentation électrique 1000 V' : 'Alimentation 600 V', alimentation, { demarreur: q.demarreur }, `${l.role} Sur cette foreuse : ${quoi}. ${STATUTS[statut][0]}.${precision ? ` ${precision}` : ''}`];
  return [Object.assign(m, { courant: l.courant, etapes: etapes.map((e) => ({ titre: e[0], texte: dire(e[1]), de: e[2][0] })), securite: dire(l.securite), allure: 1 })];
}
