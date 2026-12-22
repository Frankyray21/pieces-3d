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
// Pans coupés des bancs 1 (forage, x -0,34) et 2 (installation, x -0,85), en plan ; hauteur des sections au pas de 48 mm.
const COTE = [0.887, 0, -0.461], FACE = [0.296, 0, -0.955];
const banc1 = (y, cote) => prise(cote ? [-0.296, y, 0.47] : [-0.338, y, 0.436], cote ? COTE : FACE);
const banc2 = (y, cote) => prise(cote ? [-0.8085, y, 0.4595] : [-0.849, y, 0.428], cote ? COTE : FACE);
const PRISES = {
  'refoulement pompe 71 → banc de forage': { b: prise([-0.4095, 1.27, 0.477], COTE) },
  "refoulement pompe 28 → banc d'installation": { b: prise([-0.92, 1.365, 0.473], COTE) },
  "retour banc d'installation → filtre": { a: prise([-0.92, 0.992, 0.473], COTE) },
  'alimentation banc de translation': { a: prise([-0.4095, 0.985, 0.477], COTE) },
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
  'retour banc de translation': { va: [0, 0.7, 0.7], vb: null, via: [[-2.12, 1.78, 0.0], [-2.17, 1.78, 0.07]] },
  'air : refroidisseur → vanne principale': { va: null, vb: [0, 1, 0], via: [[0.56, 1.26, -0.28], [0.44, 1.38, -0.44], [0.32, 1.33, -0.6]], mou: [1.0, 1.05, 1.1], poids: 0.4 },
};
const RAYON = { aspiration: 5.5, air: 6.5 }; // rayon de courbure plancher, en rayons de boyau (9 sinon)

export const LISTE = BOYAUX.map((t) => {
  const h = { nom: t.nom, r: t.r, t, a: PRISES[t.nom]?.a ?? surBanc(t.a) ?? prise(t.a, t.da), b: PRISES[t.nom]?.b ?? surBanc(t.b) ?? prise(t.b, t.db), mou: [1.0, 1.03] };
  const garde = 11 * t.r + 0.03; // les points tout près d'un orifice décrivaient l'ancien virage à la sortie de la douille
  const mid = t.mid.map(V).filter((p) => p.distanceTo(h.a.p) > garde && p.distanceTo(h.b.p) > garde);
  h.via = mid.filter((_, i) => mid.length < 5 || i % 2 === 0 || i === mid.length - 1);
  const vers = (q, p) => { const d = p.clone().sub(q.p).normalize(); return q.d.dot(d) < 0.72 ? d : undefined; };
  h.va = vers(h.a, h.via[0] ?? h.b.p); h.vb = vers(h.b, h.via.at(-1) ?? h.a.p);
  Object.assign(h, TRAJETS[t.nom]);
  h.rayon = t.r * (RAYON[t.cat] ?? 9); h.embase = EMBASE[t.nom];
  return h;
});

/** Raccord du bout a ou b : bibliothèque commune (adaptateur, écrou, coude, douille sertie). */
export function bout(h, cote) {
  return raccord(h[cote], h.r, { vers: h[`v${cote}`], mat: 'zinc' });
}
