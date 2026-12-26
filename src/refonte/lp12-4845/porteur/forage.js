// Pièces et état propres à la machine entière : tige en place (F001, ligne 14), saleté des deux vues.
import { patiner } from '../../_patine/index.js';
import { G, T, S, C, chaine, POSE_MAT, MAST, deplacer, THREE } from '../commun.js';

/** Tige NQ (Ø 69,9 mm) sur l'axe du mandrin, du boîtier de rotation jusqu'au trou ; bout avant à 1,6 m devant le mât. */
export function tige() {
  const x0 = -1.19, x1 = 1.6, o = T(S.shell(0.06985 / 2, 0.0603 / 2, x1 - x0, C.rouilleLisse, { axis: 'x', seg: 40 }), [(x0 + x1) / 2, MAST.broche, 0]);
  return deplacer(G(o), chaine().mat.clone().multiply(POSE_MAT));
}

/** Boyaux, gaine et raccords (photos) : gomme gris-noir ternie de poussière, zinc mat sali autour des sertissages. */
const GOMMES = Object.fromEntries([...[[0, 0.42], [1, 0.52], [2, 0.36], [3, 0.6]].map(([i, p]) => [`hose4845-${i}`, { poussiere: p, voile: 0.07, lustre: 0.75 }]), ['hose', { couleur: 0x242526, poussiere: 0.45, voile: 0.07, lustre: 0.75 }], ['gaineTextile', { poussiere: 0.5, voile: 0.07 }], ['isolantFirwin2', { poussiere: 0.45, voile: 0.1 }], // Moteur électrique : bleu terne, ailettes empoussiérées (photo d'ensemble). Armoire inox et coffrets : ternis, coulures sous les arêtes.
  ['red', { poussiere: 0.74, charge: 1.05 }], ['bleuMoteur', { poussiere: 1, voile: 0.3, charge: 1.4, lustre: 0.6 }], ['inox4845', { poussiere: 0.85, voile: 0.14, coulures: 0.4, lustre: 1 }], ['lightGrey', { couleur: 0x9fa3a1, poussiere: 0.9, voile: 0.24, coulures: 0.9, lustre: 0.7 }], ['cordonPeint', { aretes: 0, poussiere: 0.55 }],
  ['raccordZingue', { couleur: 0x9b9c98, poussiere: 0.45, voile: 0.1, huile: 0.75, lustre: 0.7 }]]);
/** Tôles d'une teinte égale : lustre sans plages, poussière en voile continu (le toit de cabine était marbré de nuages). */
const EGAL = { brillant: 0, nappes: 0, gicle: 0.5, charge: 1.15 };
/**
 * Saleté des vues de la machine, d'après les photos : elle est neuve, peinture intacte. Transport : pneus en service, bas
 * et dessus poussiéreux. Forage : boue grise jusqu'aux stabilisateurs, poussière de roc, mât gras et noirci.
 * racine : l'objet dont le parent est la vue ; tout ce qu'il y a dans la vue est sali, hauteurs prises au sol.
 */
export function salir(objet, forage = false) {
  const vue = objet.parent, sous = (r) => { const p = vue.children.find((c) => c.userData.partRef === r[0]); return r.slice(1).map((q) => p?.children.filter((c) => c.userData.partRef === q)).flat().filter(Boolean); };
  // Mât, stingers et leur support : noircis par la graisse et les cuttings (photos : longue glissière sombre, tête rouge posée dessus ; la
  // peinture rouge ne s'y devine plus que par endroits). Même machine, donc même mât en transport.
  for (const o of sous(['3', '7', '6', '8', '14'])) o.traverse((m) => { if (m.isMesh && m.material === C.rouge) m.material = C.rougeNoirci; });
  // Glissières, table, stingers et base glissière : graisse et cuttings ; serre-tiges : noir terni.
  for (const o of [...sous(['3', '7', '4', '6', '8', '9', '2']), ...sous(['2', '9'])]) o.userData.patine = { gras: forage ? 0.8 : 0.35 };
  if (forage) for (const o of sous(['3', '11'])) o.userData.patine = { gras: 0.35, boue: 0.35 };
  patiner(vue, forage ? { cle: 'bti-forage', etat: 'neuve', poussiere: 0.8, bas: 1, coulures: 0.8, aretes: 0.35, pneu: 1.5, ...EGAL, matieres: GOMMES } : { cle: vue.name === 'P028' ? 'bti-porteur' : 'bti', etat: 'neuve', poussiere: 0.85, bas: 0.75, coulures: 0.6, aretes: 0.3, ...EGAL, matieres: GOMMES });
}
