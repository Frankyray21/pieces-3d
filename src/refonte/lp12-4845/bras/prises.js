// Orifices du groupe « bras », dans le repère de chaque assemblage, en position de TRANSPORT. Boyaux entre groupes :
// prisesP004(chaine()) rend les mêmes orifices dans la pose voulue. Rayons de boyau attendus en commentaire.
import { prise, prisePosee, THREE, BRAS, MAT } from '../commun.js';
import { PRISES_P008 } from './support.js';
import { PRISES_P009 } from './lcouronne.js';
import { SELECTEUR, SWIVEL, M_SUPPORT } from './hydraulique.js';
import { TROUS_PASSE, PASSE } from './glissiere.js';
import { verin } from './ensemble.js';
import { stabilisateur } from './stabilisateur.js';

const M_GLISSIERE = new THREE.Matrix4().compose(new THREE.Vector3(1.743, 0.768, 0.36), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -MAT.pente)), new THREE.Vector3(1, 1, 1));
const passe = TROUS_PASSE.map(([x, y]) => prise([x, y, PASSE[2] - 0.005], [0, 0, -1]));

/** Matrice d'un maillon ramenée dans le repère de P004. */
export const dansP004 = (M) => new THREE.Matrix4().makeTranslation(-BRAS[0], -BRAS[1], -BRAS[2]).multiply(M).multiply(new THREE.Matrix4().makeTranslation(...BRAS));

export function prisesP004(ch = null) {
  const I = new THREE.Matrix4(), D = (n) => (ch ? dansP004(ch[n]) : I), par = (n, M, l) => l.map((q) => prisePosee(prisePosee(q, M), D(n)));
  const v = verin(ch), st = [-1, 1].map((s) => stabilisateur(s, ch ? ch.stabilisateurs : 0).prises);
  return {
    inclinaison: v.v14.prises,                                   // { fond, tige } 3/8 po, r = 0,009 (banc 5)
    levee: v.v13.prises,                                         // { fond, tige } 3/8 po, r = 0,009 (banc 3)
    selecteurBanc: par('bras', I, SELECTEUR.banc),               // 2 × 3/8 po, r = 0,009 (banc 6)
    selecteurSwivel: par('bras', I, SELECTEUR.swivel),           // posés dans P004
    selecteurExtension: par('bras', I, SELECTEUR.extension),     // 2 × SAE 06, r = 0,007, vers les voies 2 et 3 du swivel
    swivelSupport: par('support', M_SUPPORT, SWIVEL.fixe),       // SAE 06, r = 0,007 : 0 et 1 posés (stingers), 2 et 3 : extension du mât
    swivelTournant: par('lcouronne', M_SUPPORT, SWIVEL.tournant), // r = 0,007, vers la glissière : 0, 1 stingers ; 2, 3 extension
    ygiSupport: par('support', M_SUPPORT, PRISES_P008.ygiV),     // 2 × 3/8 po, r = 0,009 (banc 2)
    freinSupport: par('support', M_SUPPORT, [PRISES_P008.frein])[0],     // desserrage, r = 0,007
    ygiL: par('lcouronne', M_SUPPORT, PRISES_P009.ygiV),         // 2 × 3/8 po, r = 0,009 (banc 7, rotation du mât)
    freinL: par('lcouronne', M_SUPPORT, [PRISES_P009.frein])[0],  // desserrage, r = 0,007
    passeGlissiere: par('glissiere', M_GLISSIERE, passe),        // 8 trous Ø 27 mm de la plaque percée (bancs 1 et 4, swivel)
    stabilisateurG: st[0], stabilisateurD: st[1],                // { fond, tige } 3/8 po, r = 0,009
  };
}
export const PRISES = { P004: prisesP004(), P008: PRISES_P008, P009: PRISES_P009, P010: { passe } };

