// Cubex 5200 — modèle CAO ForceTech (Pack and Go AssemblageGeneral.SLDASM, G:\DOCUMENTATION
// TECHNIQUE\10 FOREUSES ITH(CUBEX)\4 - pack et go Cubex). Modèle 3D numérisé de la Cubex
// fait par ForceTech pour Machines Roger (projet P015125, 2015-2016), emballé en 2021.
// Fiche distincte de cubex-mri-5200 (manuel de pièces, animée) : géométrie brute du modèle
// CAO, une page par sous-assemblage de premier niveau, une ligne par sous-assemblage ou
// pièce de deuxième niveau. À bonifier plus tard (couleurs, chaînes de chenille, etc.).
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { GROUPES, prechargerCao, lignesCao } from './cao.js';

/** Page d'un groupe : chaque ligne du modèle CAO est une pièce cliquable. */
function page(gid) {
  return (api) => {
    lignesCao(gid).forEach((l, i) => {
      const m = new THREE.Mesh(l.geo.clone(), mat(l.mat));
      m.name = l.cle;
      api.part(String(i + 1), m);
    });
    return { view: { dir: [1, 0.6, 1.1] } };
  };
}

const pages = Object.fromEntries(GROUPES.map((g, i) => [`P0${i + 2}`, page(g)]));

/** P01 — la foreuse entière : les huit sous-assemblages en place. */
export function P01(api) {
  const ecl = {
    toit: [0, 1.2, 0], plaque: [0, 0.6, 0], support: [0.6, 0.3, 0], mat: [1.5, 0.4, 0],
    chenille: [0, -0.4, 0.9], reservoir: [-0.9, 0.4, 0], panier: [-1.4, 0, 0.5], panierC: [-1.4, 0, -0.5],
  };
  GROUPES.forEach((g, i) => api.part(String(i + 1), api.sub(`P0${i + 2}`), ecl[g]));
  return { view: { dir: [1, 0.55, 1.15] } };
}

// Chargement préalable de la géométrie (navigateur, contrôles Node, export .glb).
export const preload = prechargerCao;

export default { P01, ...pages, preload };
