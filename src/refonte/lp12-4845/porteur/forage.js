// Pièces et état propres à la machine entière : tige en place (F001, ligne 14), saleté des deux vues.
import { usureCubex } from '../../../viewer/usure.js';
import { cuireVue } from './cuisson.js';
import { G, T, S, C, chaine, POSE_MAT, MAST, deplacer, THREE } from '../commun.js';

/** Tige NQ (Ø 69,9 mm) sur l'axe du mandrin, du boîtier de rotation jusqu'au trou ; bout avant à 1,6 m devant le mât. */
export function tige() {
  const x0 = -1.19, x1 = 1.6, o = T(S.shell(0.06985 / 2, 0.0603 / 2, x1 - x0, C.rouilleLisse, { axis: 'x', seg: 40 }), [(x0 + x1) / 2, MAST.broche, 0]);
  return deplacer(G(o), chaine().mat.clone().multiply(POSE_MAT));
}

/**
 * Saleté des vues de la machine, d'après les photos : elle est neuve, peinture intacte. Transport : pneus en service, bas
 * et dessus poussiéreux. Forage : boue grise jusqu'aux stabilisateurs, poussière de roc, mât gras et noirci.
 * racine : l'objet dont le parent est la vue ; tout ce qu'il y a dans la vue est sali, hauteurs prises au sol.
 */
export function salir(objet, forage = false) {
  const vue = objet.parent, copies = new Map(), neuf = (o) => {
    // Géométrie déjà cuite pour une autre vue (pièces partagées) : on la recuit aux hauteurs de celle-ci.
    const g = o.geometry; if (!g.userData.usure) return;
    if (!copies.has(g)) { const c = g.clone(); c.deleteAttribute('aUsure'); c.userData = { ...g.userData, usure: false }; copies.set(g, c); }
    o.geometry = copies.get(g);
  };
  vue.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    neuf(o); const n = [].concat(o.material)[0].name;
    // Pneus : gomme ternie et arêtes des crampons frottées ; crampons chargés de boue sur tout le tour au front.
    if (n === 'pneu') { o.userData.usureProfil = { pneu: true, neuve: false, graisse: 0.02 }; o.userData.hautUsure = forage ? 0.13 : 0.42; }
  });
  cuireVue(vue);
  const base = { neuve: true, reference: vue, solY: 0 }, sous = (r) => { const p = vue.children.find((c) => c.userData.partRef === r[0]); return r.slice(1).map((q) => p?.children.filter((c) => c.userData.partRef === q)).flat().filter(Boolean); };
  // Mât, stingers et leur support : noircis au front (la peinture rouge ne s'y devine plus que par endroits).
  if (forage) for (const o of sous(['3', '7', '6', '8', '14'])) o.traverse((m) => { if (m.isMesh && m.material === C.rouge) m.material = C.rougeNoirci; });
  // Glissières, table, stingers et base glissière : graisse et cuttings (longerons presque noirs sur les photos).
  if (forage) for (const o of sous(['3', '11'])) usureCubex(o, { ...base, graisse: 0.6, ton: 1.15, poussiere: 0.75 });   // serre-tiges : noir terni
  for (const o of [...sous(['3', '7', '4', '6', '8', '9', '2']), ...sous(['2', '9'])]) usureCubex(o, { ...base, graisse: forage ? 1.15 : 0.55, ...(forage ? { ton: 0.75, poussiere: 0.25 } : {}) });
  usureCubex(vue, { ...base, ...(forage ? { ton: 1.1, poussiere: 0.25 } : {}) });
}
