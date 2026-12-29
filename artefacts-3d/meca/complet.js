// Tous les mécanismes d'une foreuse : ceux de liste.js, puis les composants hydrauliques des leçons qui ont une place sur elle.
// Chaque mécanisme reçoit le trajet de son fluide, sa vitesse (assez lente pour le suivre des yeux) et ce qui reste opaque.
import { MECANISMES } from './liste.js';
import { COMPOSANTS, PLACES } from './places.js';
import { LECONS, STATUTS } from '../lecons/lecons.js';
import { ELECTRIQUES, alimentation } from './electricite.js';
import { TEMPS, commande } from './coffrets.js';
import { SCHEMAS } from './schemas.js';

const NOMS = { pompe: 'Pompe à pistons', 'axe-brise': 'Moteur à axe brisé', 'banc-ouvert': 'Distributeur en banc, centre ouvert', 'banc-ferme': 'Distributeur en banc, centre fermé', 'banc-ls': 'Distributeur en banc, détection de charge', 'bloc-fore': 'Distributeur : bloc foré à cartouches' }; // noms que placer.js reconnaît pour l'échelle
const AIR = ["L'air arrive par le boyau, qui ne tourne pas.", "Il passe du corps fixe à la broche tournante ; la garniture l'empêche de fuir.", "Il descend au centre des tiges jusqu'au marteau."];
const leconDe = ([, f, o = {}]) => { const l = LECONS.filter((x) => x.f === f); return l.find((x) => ['type', 'entr', 'sortie', 'sorte'].every((k) => x.o[k] === o[k])) || l[0]; };

export function mecanismesDe(id, base) {
  const plus = Object.entries(COMPOSANTS[base]).map(([cle, pose]) => {
    const l = LECONS.find((x) => x.id === cle), [, quoi, statut, feuille, precision] = l.sur.find(([d]) => d === base), nom = NOMS[cle] || l.nom;
    for (const t of new Set([PLACES[base], PLACES[id]])) if (t) t[nom] = { ...pose, ...(t === PLACES[id] ? COMPOSANTS[id]?.[cle] : null), nom: quoi };
    return [nom, l.f, { ...l.o, ...l.oSur?.[base] }, `${l.role} Repérage sur cette foreuse : ${STATUTS[statut][0].toLowerCase()}.${precision ? ` ${precision}` : ''}`, feuille];
  });
  return [...electricite(base, id !== base), ...[...MECANISMES[base], ...plus].map((m) => {
    const l = leconDe(m), air = l?.id === 'emerillon' && m[2]?.fluide === 'air';
    return Object.assign([...m], l && { trajet: air ? AIR : l.trajetSur[base] || l.trajet, fluide: air ? "l'air" : l.fluide, allure: l.allure, plein: l.plein });
  })];
}
/** Alimentation électrique, du vrai coffret au vrai moteur, puis le circuit de commande quand le manuel en donne le schéma ; avec les réserves de leurs leçons. */
function electricite(base, reelle) {
  const q = ELECTRIQUES[base], schema = SCHEMAS[base]; if (!q) return [];
  const mille = base === 'cubex-mri-5200', dire = (t) => (mille ? t.replace(/600 à 120 V/g, '1000 à 120 V').replace(/600 V/g, '1000 V') : t); // tension que donne son manuel
  const ligne = (f, nom, options, note, fin) => {
    const l = LECONS.find((x) => x.f === f), [, quoi, statut, , precision] = l.sur.find(([d]) => d === base), etapes = l.etapes.map((e, i) => l.variantes.find((v) => v.pas === i && v.sur.includes(base))?.etape || e);
    return Object.assign([nom, f, options, `${l.role} Sur cette foreuse : ${quoi}. ${STATUTS[statut][0]}.${precision ? ` ${precision}` : ''}${note}`],
      { courant: l.courant, etapes: etapes.map((e) => ({ titre: dire(e[0]), texte: dire(e[1]), de: e[2][0] })), securite: dire(l.securite), allure: 1, fin });
  };
  const m = [ligne(alimentation, mille ? 'Alimentation électrique 1000 V' : 'Alimentation 600 V', { demarreur: q.demarreur, tore: q.tore !== false }, schema ? '' : " Il n'y a pas de schéma électrique de cette foreuse au dossier : son coffret est simplifié.", 31)];
  if (schema) m.push(Object.assign(ligne(commande, 'Circuit de commande', { id: base }, reelle ? " C'est le schéma du modèle : il n'a pas été comparé au coffret de cette machine." : '', TEMPS.fin), { schema: base }));
  return m;
}
