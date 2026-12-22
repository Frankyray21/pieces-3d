// Boyaux ajoutés à la CAO de la Cubex 5200 : les 38 trajets de boyaux-trajets.js (orifices sondés, schémas F19 et F21), repris
// pour le moteur de corde (boyaux.calcul.mjs). Ce fichier corrige les prises et choisit les raccords :
//   bancs de distributeurs : chaque section du modèle CAO a deux pans coupés de 6 cm, un par orifice de travail (A, B) ; les
//     sections d'extrémité et la section d'entrée n'ont qu'un pan (pression ou retour). Les prises sont au centre des pans,
//     dans leur normale ; avant, elles flottaient jusqu'à 26 mm devant le banc ;
//   ailleurs, l'orifice sondé est gardé ; coude quand le trajet part de côté.
import * as THREE from 'three';
import { prise, raccord } from '../../refonte/_commun/raccords.js';
import { BOYAUX } from './boyaux-trajets.js';

const V = (p) => new THREE.Vector3(...p);
/** Boyau tenu au point p dans la direction d. */
const tenu = (p, d) => ({ p, d });
// Pans coupés des bancs 1 (forage, x -0,34) et 2 (installation, x -0,85), en plan ; hauteur des sections au pas de 48 mm.
const COTE = [0.887, 0, -0.461], FACE = [0.296, 0, -0.955];
const banc1 = (y, cote) => prise(cote ? [-0.296, y, 0.47] : [-0.338, y, 0.436], cote ? COTE : FACE);
const banc2 = (y, cote) => prise(cote ? [-0.8085, y, 0.4595] : [-0.849, y, 0.428], cote ? COTE : FACE);
const PRISES = {
  'refoulement pompe 71 → banc de forage': { b: prise([-0.4095, 1.27, 0.477], COTE) },
  "refoulement pompe 28 → banc d'installation": { b: prise([-0.92, 1.365, 0.473], COTE) },
  "retour banc d'installation → filtre": { a: prise([-0.92, 0.992, 0.473], COTE) },
  'alimentation banc de translation': { a: prise([-0.4095, 0.985, 0.477], COTE) },
  // Té de la vanne principale : l'entrée d'air prend l'orifice libre du côté gauche ; celui d'en face, à 5 cm de la cloche du
  // moteur électrique, n'a la place d'aucun raccord : il porte un bouchon.
  'air : refroidisseur → vanne principale': { b: prise([0.434, 0.8955, -0.711], [0, 0, -1]) },
};
/** Prise d'un boyau de travail sur le pan le plus proche de l'ancien orifice sondé. */
const surBanc = ([x, y, z]) => {
  if (y < 1.0 || y > 1.3 || z < 0.4 || z > 0.48) return null;
  if (x > -0.4 && x < -0.33) return banc1(y > 1.26 ? 1.317 : y, x > -0.36); // la section à 1,27 est celle d'entrée
  if (x > -0.88 && x < -0.8) return banc2(y, x > -0.84);
  return null;
};
// Capots du pivot (F08) : le modèle CAO n'y perce pas l'orifice ; une embase à six pans porte le raccord.
const EMBASE = { 'pivot du mât A': 'b', 'pivot du mât B': 'b', 'moteur pompe à eau A': 'b', 'moteur pompe à eau B': 'b' };
// Direction des coudes et points de passage, quand le trajet d'origine n'a pas la place d'un vrai raccord.
const TRAJETS = {
  "refoulement pompe 28 → banc d'installation": { va: [0, 1, 0] },
  'alimentation banc de translation': { va: [-0.35, 0.45, -0.82], via: [[-0.75, 0.96, 0.27], [-1.84, 1.62, -0.3]] },
  'retour banc de translation': { va: null, vb: null, rayon: 0.08, mou: [1.0, 1.04], poids: 0.4, via: [[-1.995, 1.655, -0.13], [-1.965, 1.72, -0.04], [-2.0, 1.765, 0.04], [-2.09, 1.775, 0.095]] }, // contourne le pied de la tablette
  'air : refroidisseur → vanne principale': { va: null, vb: [0, 1, 0], via: [[0.595, 1.2, -0.27], [0.58, 1.34, -0.42], [0.535, 1.37, -0.62], [0.47, 1.27, -0.79]], mou: [1.0, 1.04], poids: 0.4 },
  // Au réservoir : à côté du filtre bleu et de sa tablette, puis par-dessus le couvercle.
  'drain pompe 71': { via: [[-0.7, 1.14, 0.28], [-1.2, 1.3, 0.15], [-1.44, 1.45, 0.1], [-1.66, 1.56, 0.1]], poids: 0.5 },
  // Autour des raccords voisins : sortie de la pompe à eau à côté du retour au filtre ; devant le banc de forage, par-dessus
  // ou devant le gros raccord d'aspiration de la pompe 71 ; coudes parallèles aux vérins de bascule.
  'eau : pompe à eau → tête': { va: [0.7, 0, 0.7], via: [[-1.438, 1.18, 0.48], tenu([-1.21, 0.824, 0.288], [0.64, -0.77, -0.03]), [-0.688, 0.588, 0.343], [-0.117, 0.588, 0.343], [1.248, 0.603, 0.328], [2.342, 1.698, 0.343]] },
  'aspiration pompe 71': { vb: [-0.7, 0, -0.7], via: [[-0.4, 0.968, 0.19], [-0.9, 0.963, 0.24]] }, // coude à 45° : laisse passer les boyaux du banc
  'aspiration pompe 28': { droit: 3.8, via: [[-1.24, 0.97, 0.45], [-1.05, 1.015, 0.36], [-0.388, 0.993, 0.357], [-0.253, 0.932, 0.492]] },
  'glissière B': { via: [[-0.74, 1.05, 0.28], [-0.6, 1.02, 0.18], [-0.45, 0.97, 0.12], [-0.17, 0.955, 0.15], [0.02, 0.97, 0.21], [0.2, 0.96, 0.225], [0.378, 0.963, 0.207], [0.738, 1.248, -0.033]] },
  'bascule du mât droite B': { via: [[-0.733, 1.038, 0.313], [-0.6, 1.0, 0.31], [-0.4, 0.94, 0.305], [-0.28, 0.915, 0.3], [-0.12, 0.905, 0.31], [0.0, 0.892, 0.35], [0.4, 0.89, 0.41]] },
  'avance (vérin) B': { va: [0.3, 0, -0.95], via: [[-0.222, 1.03, 0.31], [-0.15, 1.02, 0.24], [-0.05, 0.95, 0.25], [0.1, 0.875, 0.262], [0.25, 0.86, 0.235], [0.45, 0.856, 0.193], [1.397, 0.948, 0.058], [1.637, 1.188, -0.168]] },
  'bascule du mât droite A': { via: [[-0.6, 1.1, 0.35], [-0.45, 1.06, 0.305], [-0.3, 1.05, 0.295], [-0.14, 1.04, 0.3], [0.04, 0.985, 0.34], [0.4, 0.925, 0.385]] },
  'bascule du mât gauche B': { vb: [-1, 0, 0] },
  // À travers la tôle du châssis : trou de 6 cm pour la rotation, grande ouverture pour les autres.
  'rotation B': { via: [[-0.328, 1.083, 0.343], [-0.02, 0.9, 0.05], tenu([0.06, 0.83, -0.06], [0.45, -0.85, -0.25]), [0.2, 0.68, -0.09], [1.052, 0.468, -0.063], [1.712, 1.052, -0.422]] },
  // Au pied du mât : couchés sur la mâchoire en fonte, puis en arche jusqu'à leur orifice.
  'pince à tiges A': { poids: 0.5, via: [[-0.417, 1.083, 0.328], [-0.45, 0.93, 0.26], tenu([-0.455, 0.83, 0.25], [0, -1, 0.05]), [-0.44, 0.72, 0.26], [0.152, 0.152, 0.313], [1.083, 0.122, 0.16], [1.3, 0.12, 0.13], [1.65, 0.305, 0.088], [1.72, 0.33, 0.094], tenu([1.965, 0.4, 0.12], [0.97, 0.24, 0.1]), tenu([2.25, 0.53, 0.105], [0.97, 0.22, 0])] },
  'pince à tiges B': { via: [[-0.343, 1.113, 0.343], [-0.343, 1.067, 0.297], [-0.372, 0.978, 0.268], [-0.44, 0.93, 0.235], tenu([-0.452, 0.83, 0.21], [0, -1, 0.05]), [-0.435, 0.72, 0.22], [0.152, 0.168, 0.297], [0.662, 0.092, 0.163], [1.3, 0.15, 0.02], [1.7, 0.31, -0.06], tenu([1.965, 0.4, -0.12], [0.97, 0.24, -0.1]), tenu([2.25, 0.545, -0.112], [0.97, 0.22, 0])], poids: 0.5 },
  'bascule du mât gauche A': { via: [[-0.343, 1.035, 0.25], [-0.2, 1.035, 0.25], [-0.07, 1.0, 0.25], [0.138, 0.932, 0.253], [0.212, 0.917, 0.237], tenu([0.57, 0.875, -0.095], [0.6, -0.05, -0.8])], vb: [-1, 0, 0] },
  'drain pompe 28': { via: [tenu([-0.35, 1.07, 0.275], [-1, 0, 0]), [-0.5, 1.06, 0.28], [-0.688, 1.052, 0.3], [-0.927, 1.052, 0.33], [-1.093, 1.052, 0.372], [-1.407, 1.083, 0.448], [-1.75, 1.4, 0.62], tenu([-1.96, 1.612, 0.49], [-0.5, 0.35, -0.8]), [-2.05, 1.68, 0.4]], poids: 0.5 },
  'rotation A': { va: [0, -1, 0], rallonge: 0.035, // passe devant le coude de l'avance, juste dessous
    via: [[-0.317, 0.925, 0.395], tenu([-0.31, 0.83, 0.43], [0.12, -0.96, 0.25]), [-0.285, 0.735, 0.445], [-0.2, 0.65, 0.43], [0.1, 0.62, 0.4], [1.32, 0.63, 0.39], [2.19, 1.8, 0.39]] },
};
const RAYON = { aspiration: 5.5, air: 6.5 }; // rayon de courbure plancher, en rayons de boyau (9 sinon)

export const LISTE = BOYAUX.map((t) => {
  const h = { nom: t.nom, r: t.r, t, a: PRISES[t.nom]?.a ?? surBanc(t.a) ?? prise(t.a, t.da), b: PRISES[t.nom]?.b ?? surBanc(t.b) ?? prise(t.b, t.db), mou: [1.0, 1.03] };
  const garde = 11 * t.r + 0.03; // les points tout près d'un orifice décrivaient l'ancien virage à la sortie de la douille
  const mid = t.mid.map(V).filter((p) => p.distanceTo(h.a.p) > garde && p.distanceTo(h.b.p) > garde);
  h.via = mid;
  const vers = (q, p) => { const d = p.clone().sub(q.p).normalize(); return q.d.dot(d) < 0.72 ? d : undefined; };
  h.va = vers(h.a, h.via[0] ?? h.b.p); h.vb = vers(h.b, h.via.at(-1) ?? h.a.p);
  Object.assign(h, TRAJETS[t.nom]);
  if (h.rallonge) h.a = prise(h.a.p.clone().addScaledVector(h.a.d, h.rallonge), h.a.d); // rallonge à six pans sous le raccord a
  if (/pince|table gauche/.test(t.nom)) h.droit = 3.8;
  h.rayon = t.r * (RAYON[t.cat] ?? 9); h.embase = EMBASE[t.nom];
  return h;
});

/** Raccord du bout a ou b : bibliothèque commune (adaptateur, écrou, coude, douille sertie). */
export function bout(h, cote, mat = 'zinc') {
  return raccord(h[cote], h.r, { vers: h[`v${cote}`], mat });
}
