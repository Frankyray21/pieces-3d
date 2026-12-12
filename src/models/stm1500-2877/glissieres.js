// Glissières de la poutre d'avance polies à nu (unités STM-1500 2877 et 2885), d'après leurs photos : sur le dessus
// de l'aile haute de chaque longeron, là où glissent les guides de la table, et sur le chant extérieur de cette aile,
// la peinture est partie : acier brillant du côté +Z, sous la graisse et la poussière du côté −Z (photo-5,
// tete-glissiere). Le reste de la poutre garde la peinture de l'unité.
//
// Ajout de surface seulement (finition, pas une pièce) : une peau d'acier poli de 0,8 mm posée sur ces faces, rangée
// sous le repère 2 (poutre d'avance) et portée par la pose comme lui. Matière : clone de « steel » propre à l'unité
// (la matière commune ne change pas).
import REFS from '../stm-1500/refs.js';
import { mat } from '../../viewer/materials.js';

// Aile haute des longerons (drill.js, poutre FBRA-002-300BB) : de y 0,93 au dessus 0,964, z de 0,167 à 0,277 ; plaque
// d'extrémité arrière à x −1,781 (+ 0,042 de cadre en U), plateforme avant (plaque du dessus) dès x 0,879.
const AILE = { y0: 0.93, y1: 0.964, z0: 0.167, z1: 0.277, x0: -1.72, x1: 0.87 };
const EP = 0.0008;
const POLIES = new Map();

/** Peau d'acier poli sur les glissières : objets = pièces de P010 posées (enregistrées par api.part), nom de la matière. */
export function polirGlissieres(api, objets, nom, { couleur = 0x9da1a4, rugosite = 0.32 } = {}) {
  const { THREE, S } = api;
  const poutre = objets.find((o) => o.userData.partRef === REFS.P010['FBRA-002-300BB']);
  const racine = poutre?.parent;
  const Jm = racine?.userData.pose?.Mat;
  if (!poutre || !Jm) return;
  if (!POLIES.has(nom)) {
    const m = mat('steel').clone();
    m.name = nom;
    m.color.setHex(couleur);
    m.roughness = rugosite;
    POLIES.set(nom, m);
  }
  const acier = POLIES.get(nom);
  // Côté −Z (près de la console) : poli aussi, mais sous une couche de graisse et de poussière sur les photos.
  const nomG = `${nom}-gras`;
  if (!POLIES.has(nomG)) {
    const m = mat('steel').clone();
    m.name = nomG;
    m.color.setHex(0x6e6862);
    m.roughness = 0.45;
    POLIES.set(nomG, m);
  }
  const gras = POLIES.get(nomG);
  const L = AILE.x1 - AILE.x0, xm = (AILE.x0 + AILE.x1) / 2;
  const faces = [];
  const cote = [];
  for (const s of [-1, 1]) {
    // Dessus de l'aile (bande où portent les guides de la table, bords laissés peints) et chant extérieur.
    faces.push(S.at(S.box(L, EP, AILE.z1 - AILE.z0 - 0.012, 'steel'), [xm, AILE.y1 + EP / 2, s * (AILE.z0 + AILE.z1) / 2]));
    faces.push(S.at(S.box(L, AILE.y1 - AILE.y0 - 0.006, EP, 'steel'), [xm, (AILE.y0 + AILE.y1) / 2, s * (AILE.z1 + EP / 2)]));
    cote.push(s, s);
  }
  const peau = S.group(...faces);
  faces.forEach((f, i) => f.traverse((o) => {
    if (!o.isMesh) return;
    o.material = cote[i] > 0 ? acier : gras;
    o.userData.usureProfil = { graisse: cote[i] > 0 ? 0.5 : 0.9 };
  }));
  // Repère du mât au repos → repère local de la poutre posée (Mat : pose du mât dans le repère de la foreuse).
  racine.updateMatrixWorld(true);
  const M = new THREE.Matrix4().copy(poutre.matrixWorld).invert().multiply(racine.matrixWorld).multiply(new THREE.Matrix4().fromArray(Jm));
  peau.applyMatrix4(M);
  poutre.add(peau);
}

/** api qui enregistre les pièces posées (pour retrouver la poutre après foreusePosee). */
export function apiQuiNote(api, objets) {
  return { ...api, part(ref, obj, ...reste) { const o = api.part(ref, obj, ...reste); objets.push(o); return o; } };
}
