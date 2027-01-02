// Où se pose chaque leçon sur chaque foreuse : la ligne « Sur les foreuses » de la leçon, la table des places (meca/places.js), ou une pose écrite ici.
import { LIEUX, ENSEMBLES } from 'virtual:machines'; // écrit par scripts/build-lecons-mecanismes.mjs
import { MECANISMES } from '../meca/liste.js';
import { COMPOSANTS, PLACES } from '../meca/places.js';
import { ancrages, trouver } from '../meca/placer.js';
import { ELECTRIQUES, alimentation } from '../meca/electricite.js';
import { commande } from '../meca/coffrets.js';
import { SCHEMAS } from '../meca/schemas.js';

/** Options d'une leçon sur une foreuse : la construction change de l'une à l'autre (oSur, dans lecons.js). */
export const options = (l, id) => ({ ...l.o, ...l.oSur?.[id] });
/** Place d'une ligne « Sur les foreuses » : [vue de la machine, repères à suivre], ou null si elle n'est pas posée sur le modèle entier. */
export function place([id, , , feuille, , ref]) {
  if (ref === '!') return null;
  if (ref?.includes(':')) { const [vue, chemin] = ref.split(':'); return [vue, chemin.split('>')]; }
  const l = feuille && LIEUX[`${id}.${feuille}`]; if (!l) return null;
  return ref || l[1].length ? [l[0], [...l[1], ...(ref ? [ref] : [])]] : null;
}
// Mécanisme de chaque leçon dans la table des places (meca/places.js), ou pose générale sur la pièce de la ligne.
const TABLE = { 'groupe-electrique': /^Moteur électrique/, 'groupe-diesel': /^Moteur diesel/, hydrostatique: /^Transmission/, triplex: /^Pompe à eau/, surcompresseur: /^Surcomp/, circuit: /^Circuit/, 'verin-corps': /^Vérin d'avance/, 'verin-double': /^Vérin d'avance à action/, 'verin-tele': /^Vérin d'avance/, radial: /^Moteur de roue/, helice: /^Actionneur du|^Manipul/, cremaillere: /^Actionneur à|^Pivot/, reducteur: /^Réducteur/, chenille: /^Entraînement/, vis: /^Couronne|^Double vis/, 'tete-chaine': /^Tête/, 'tete-engrenage': /^Tête|^Rotation/, direction: /^Direction/, mandrin: /^Mandrin/, 'porte-tige': /^Porte-tige/, treuil: /^Treuil|^Palan/, marteau: /^Marteau/, emerillon: /^Émerillon|^Joint/, carrousel: /^Carrousel/, positionneur: /^Positionneur/, equilibrage: /valve/, frein: /^Frein/ };
const GRAND = { x: 'grand' }, DEBOUT = { y: 'long' };
const POSES = { pompe: GRAND, engrenages: GRAND, distributeur: GRAND, 'banc-ouvert': GRAND, 'banc-ferme': GRAND, 'banc-ls': GRAND, 'bloc-fore': GRAND, decharge: { x: 'grand', k: 1.3 }, accumulateur: DEBOUT, filtre: DEBOUT, 'axe-brise': GRAND, orbital: GRAND, equilibrage: { y: 'long', max: 1.3 }, frein: { x: 'dehors' }, helice: GRAND };
const PRECIS = { // la pièce de la ligne est un ensemble plus grand que le mécanisme : longueur et décalage dans cet ensemble (m)
  'orbital.stm-1500': { chemin: '4>18', x: 'grand' }, // le petit moteur lui-même, pas le treuil, la pompe à eau ou la chenille qu'il entraîne
  'orbital.dr1500-u': { chemin: '3>3>7', x: 'x' }, 'orbital.dr600-mu': { chemin: 'A>24>1', x: 'z' }, 'orbital.cubex-mri-6200': { chemin: 'F05>30>2', x: 'grand' }, 'orbital.epiroc-diamec-u6': { x: 'z', L: 0.2, dec: [0.173, -0.011, -0.006] },
  'pompe.epiroc-diamec-u6': { chemin: '3>B', x: 'x', L: 0.26, dec: [0.27, 0, 0] }, 'pompe.cubex-mri-6200': { x: 'z', L: 0.26, dec: [0.36, 0, 0] },
  'decharge.dr1500-u': { chemin: '2>5', x: 'grand', k: 1.3 }, 'axe-brise.epiroc-diamec-u6': { x: 'f', L: 0.3, dec: [-0.15, 0.25, 0] },
  'filtre.lp12-4845': { chemin: '1>7>3>3', y: 'long' }, 'verin-corps.dr1500-u': { x: 'f' },
};
const NOMS = { 'banc-ouvert': 'Distributeur en banc', 'banc-ferme': 'Distributeur en banc', 'banc-ls': 'Distributeur en banc', 'bloc-fore': 'Distributeur : bloc foré', equilibrage: "Vérin et valve d'équilibrage", 'axe-brise': 'Moteur à axe brisé' }; // noms que placer.js reconnaît pour l'échelle
/** Le circuit de la leçon reste un schéma : il flotte au-dessus de la vraie cuve (les seize foreuses, elles, l'animent dans leurs vrais boyaux). */
const schema = (pose) => (pose.reseau ? { p: pose.reseau === '-' ? pose.p[0] : pose.reseau, x: 'x', L: 1.5, haut: 0.9 } : pose);
/** Où montrer le mécanisme animé : { vue, meca, pose } ; pose de la table, ou pose générale sur la pièce de la ligne. */
export function posage(l, ligne) {
  if (l.f === commande) return SCHEMAS[ligne[0]] ? { vue: ENSEMBLES[ligne[0]], elec: true } : null;
  if (l.f === alimentation) return ELECTRIQUES[ligne[0]] ? { vue: ENSEMBLES[ligne[0]], elec: true } : null;
  const id = ligne[0], precis = PRECIS[`${l.id}.${id}`], t = TABLE[l.id], mesuree = COMPOSANTS[id]?.[l.id];
  if (mesuree) return { vue: ENSEMBLES[id], chemin: [].concat(mesuree.p), meca: [NOMS[l.id] || l.nom, l.f, options(l, id)], pose: mesuree }; // place mesurée sur la vraie pièce
  const nom = t && [(n) => MECANISMES[id].some((q) => q[0] === n), () => true].map((q) => Object.keys(PLACES[id] || {}).find((n) => t.test(n) && q(n))).find(Boolean), m = nom && MECANISMES[id].find((q) => q[0] === nom);
  if (nom) return { vue: ENSEMBLES[id], meca: [nom, l.f, m?.[1] === l.f ? { ...m[2], ...(l.o.type ? { type: l.o.type } : {}), ...l.oSur?.[id] } : options(l, id)], pose: schema(PLACES[id][nom]), table: true };
  const p = place(ligne); return p && { vue: p[0], chemin: precis?.chemin?.split('>') || p[1], meca: [NOMS[l.id] || l.nom, l.f, options(l, id)], pose: precis || POSES[l.id] || GRAND };
}
/** Vraies pièces où poser le mécanisme d'une leçon. */
export function ancresDe(root, id, l, pos) {
  if (pos.table) return ancrages(root, id, [pos.meca]).map((a) => ({ ...a, pose: pos.pose, objets: pos.pose === a.pose ? a.objets : trouver(root, pos.pose.p) }));
  // la pièce de la ligne, ou l'ensemble qui la contient quand elle est d'un seul bloc
  let c = pos.chemin, objets = pos.pose === COMPOSANTS[id]?.[l.id] ? c.flatMap((q) => trouver(root, q)) : trouver(root, c.join('>')); while (c.length > 1 && !objets.length) { c = c.slice(0, -1); objets = trouver(root, c.join('>')); }
  return [{ meca: pos.meca, pose: pos.pose, objets: objets.slice(0, l.id === 'equilibrage' ? 1 : 4) }];
}
