// Epiroc, outils de carottage ITH, refait à neuf d'après les 108 planches du catalogue « Core Drilling Tools — In-The-Hole ».
// Un fichier par famille d'outils ; formes et outils communs dans src/refonte/_ith/outils.js ; cotes dans les RELEVE*.md.
import discovore from './tetes-discovore.js';
import excore from './tetes-excore.js';
import owlL from './tetes-owl-l.js';
import owlStd from './tetes-owl-std.js';
import tt48 from './carottier-48tt.js';
import arrow from './overshots-arrow.js';
import excoreII from './overshots-excore.js';
import emerillons from './emerillons.js';
import outils from './outils.js';
import carottiers from './carottiers.js';
import presentoir from './presentoir.js';

export default { ...presentoir, ...discovore, ...excore, ...owlL, ...owlStd, ...tt48, ...arrow, ...excoreII, ...emerillons, ...outils, ...carottiers };
export const refonte = {
  date: '2026-12-22',
  sources: 'planches du catalogue Epiroc « Core Drilling Tools — In-The-Hole » (vues éclatées, photos, listes) et diamètres normalisés des séries B, N, H et P',
};
