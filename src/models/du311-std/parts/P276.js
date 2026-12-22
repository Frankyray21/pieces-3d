// P276 — Trousse de flexibles du surpresseur de translation CX032063
// (page 276, sans illustration) : « HOSE KIT, DU311 TRAM BOOSTER », repère 41
// de P246. Huit flexibles JIC-08 (1/2 po) à embouts sertis entre le bloc
// surpresseur (P246 rep. 21), le multiplicateur de pression (rep. 16), le
// distributeur de translation P262, la pompe 90 cc et le collecteur P260 :
// trois de 30 po droits / droits (1 : bloc → entrée IN et retour R du
// multiplicateur, sortie haute pression H → bloc), un de 25 po droit / 90°
// (2 : bloc → orifice P du distributeur), un de 40 po droit / 90° (3 : pompe
// 90 cc → dérivation du bloc), un de 45 po à quatre nappes (4 : bloc →
// collecteur) et deux de 44 po droit / 90° à quatre nappes (5 : section de
// translation A / B → collecteur). Embouts « 90° » : coude serti dessiné au
// bout côté appareil.
// Repère : REPÈRE MACHINE (celui de P246, qui la pose à l'identité) ; bouts
// mâles des raccords lus dans boosterFittings() de _engine.js. Tracés
// estimés (aucune vue) : le long des appareils, par le côté gauche du
// compartiment, longueurs de la liste respectées à quelques pour cent près.
import { boosterFittings, offset, IN } from './_engine.js';
import { arrondi, raccord, prise, V3 } from './_boyaux.js';

export default function P276(api) {
  const { THREE, S } = api;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const T = Object.fromEntries(boosterFittings(S, THREE).map((f) => [f.key, f]));
  const r8 = 0.47 * IN, r8w = 0.53 * IN; // demi-diamètres extérieurs : 2 nappes, 4 nappes
  // Flexible de a vers b (bouts mâles), sortie dans l'axe de chaque raccord, points de passage.
  // coudeA / coudeB : embout serti à 90°, direction de sortie du boyau après le coude.
  const run = (a, b, via, r, { coudeA = null, coudeB = null } = {}) => {
    const A = T[a], B = T[b], g = S.group();
    const bout = (f, coude) => {
      if (!coude) return { p: V3(f.tip), k: V3(offset(f.tip, f.dir, 0.1)) }; // sortie droite : écrou et douille
      const e = raccord(prise(offset(f.tip, f.dir, -0.0114), f.dir), r, { adapt: false, vers: coude, coude: 90 });
      g.add(e.objet);
      return { p: e.p, k: e.p.clone().addScaledVector(e.d, 5 * r), droit: true };
    };
    const eA = bout(A, coudeA), eB = bout(B, coudeB);
    // angles arrondis à huit rayons quand la place le permet
    const pts = arrondi([eA.p, eA.k, ...via, eB.k, eB.p], 8 * r, 0.03).map((p) => p.toArray());
    const e = eA.droit || eB.droit ? S.tube(pts, r, 'hose', { seg: 80, radial: 10, ends: 'none' }) : S.hose(pts, r, { endMaterial: 'zinc' });
    g.add(e);
    // l'autre bout, droit : même embout serti
    for (const [f, k] of [[A, eA], [B, eB]]) if (!k.droit && (eA.droit || eB.droit)) g.add(raccord(prise(offset(f.tip, f.dir, -0.0114), f.dir), r, { adapt: false }).objet);
    return g;
  };

  // 1 — trois flexibles 30 po droits / droits (bloc ↔ multiplicateur), par l'extérieur.
  P('1', run('b21a', 'intIN', [[-1.8, 1.77, -0.85], [-1.62, 1.73, -0.93], [-1.36, 1.64, -0.9]], r8), [0, 0.05, -0.15]);
  P('1', run('b21b', 'intR', [[-1.76, 1.74, -0.84], [-1.58, 1.69, -0.935], [-1.33, 1.6, -0.9]], r8), [0, 0.03, -0.17]);
  P('1', run('intH', 'b21c', [[-1.86, 1.62, -0.9], [-1.82, 1.76, -0.88]], r8), [0, 0.05, -0.19]);
  // 2 — 25 po droit / 90° : bloc → orifice P du distributeur, par-dessus.
  P('2', run('b21d', 'tvP', [[-1.691, 1.82, -0.76], [-1.371, 1.808, -0.78]], r8, { coudeB: [0, 0.1, -1] }), [0.1, 0.12, 0]);
  // 3 — 40 po droit / 90° : pompe 90 cc → dérivation du té du bloc.
  P('3', run('p90', 'b21br', [[-1.318, 1.36, -0.5], [-1.318, 1.74, -0.46], [-1.722, 1.715, -0.45]], r8), [0.15, 0.05, 0.05]);
  // 4 — 45 po à quatre nappes : bloc → façade du collecteur.
  P('4', run('b21run', 'tmC', [[-2.02, 1.81, -0.84], [-2.08, 1.39, -0.86]], r8w, { coudeA: [-1, 0, -0.25] }), [-0.1, 0.1, -0.1]);
  // 5 — deux 44 po droit / 90° à quatre nappes : section de translation A / B → flanc du collecteur.
  P('5', run('tvA', 'tmA', [[-1.4, 1.44, -0.72], [-1.4, 1.31, -0.915], [-1.62, 1.31, -0.928], [-1.86, 1.285, -0.925], [-1.93, 1.285, -0.742]], r8w, { coudeA: [0, -1, 0] }), [0.05, -0.1, -0.15]);
  P('5', run('tvB', 'tmB', [[-1.36, 1.47, -0.68], [-1.36, 1.35, -0.89], [-1.62, 1.345, -0.928], [-1.84, 1.32, -0.92], [-1.92, 1.32, -0.677]], r8w, { coudeA: [0, -1, 0] }), [0.05, -0.12, -0.17]);
  return { view: { dir: [0.6, 0.6, -1.2] } };
}
