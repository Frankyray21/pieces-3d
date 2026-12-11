// Plancher de planches sous une unité réelle du registre (docs/registre.md).
//
// Les foreuses au diamant du registre sont photographiées sur le plancher de leur place de travail : planches 3 × 8
// brutes posées sur des madriers 6 × 6 (procédure PRO-DD-ST-003, modèle « plancher-dd »). Ce plancher ne figure pas
// au manuel de la machine : il est montré parce qu'il porte la machine sur ses photos (le pied du mât d'une foreuse
// inclinée vers le bas descend plus bas que le traîneau, au bord du plancher). Rien d'autre de la place de travail
// n'est repris ici : ni garde-corps, ni marches, ni galerie, ni matériel posé sur le plancher.
//
// Ce dossier « unites » n'est pas un équipement (pas d'index.js) : il ne contient que des assistants communs aux
// unités réelles.
import { lumber } from '../plancher-dd/lumber.js';

const IN = 0.0254;
/** Planche 3 × 8 brute (épaisseur, largeur), madrier 6 × 6 brut et entraxe des madriers (environ 32 po), en mètres. */
export const PLANCHE = { ep: 3 * IN, larg: 8 * IN };
export const MADRIER = 6 * IN;
export const ENTRAXE = 32 * IN;

/**
 * Plancher rectangulaire, dessus des planches à y = 0 (les patins de la machine y reposent).
 * @param S formes de l'API des builders (api.S)
 * @param o.x0 o.x1 o.z0 o.z1 emprise, en mètres, dans le repère de la vue
 * @param o.planches 'z' (par défaut) : planches allongées selon Z, madriers selon X ; 'x' : l'inverse
 * @param o.jour jour laissé entre deux planches (6 mm par défaut)
 * @returns groupe à poser tel quel (api.part ou add) ; userData.dessous : hauteur du dessous des madriers (négative)
 */
export function plancherUnite(S, { x0, x1, z0, z1, planches = 'z', jour = 0.006 }) {
  const g = S.group();
  // u : direction où les planches se suivent ; v : longueur des planches.
  const [u0, u1, v0, v1] = planches === 'z' ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const pos = (u, y, v) => (planches === 'z' ? [u, y, v] : [v, y, u]);
  const taille = (du, dy, dv) => (planches === 'z' ? [du, dy, dv] : [dv, dy, du]);
  const n = Math.max(1, Math.round((u1 - u0) / PLANCHE.larg));
  const pas = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    g.add(lumber(S, taille(pas - jour, PLANCHE.ep, v1 - v0), pos(u0 + (i + 0.5) * pas, -PLANCHE.ep / 2, (v0 + v1) / 2)));
  }
  const m = Math.max(2, Math.round((v1 - v0 - MADRIER) / ENTRAXE) + 1);
  for (let k = 0; k < m; k++) {
    const v = v0 + MADRIER / 2 + (k * (v1 - v0 - MADRIER)) / (m - 1);
    g.add(lumber(S, taille(u1 - u0, MADRIER, MADRIER), pos((u0 + u1) / 2, -PLANCHE.ep - MADRIER / 2, v)));
  }
  g.userData.dessous = -PLANCHE.ep - MADRIER;
  return g;
}
