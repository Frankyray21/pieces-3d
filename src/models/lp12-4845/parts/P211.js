// P211 — Jeu de couvertures isolantes Firwin 1013232 (manuel 2011076, pages 186 et 187 ; feuilles P211, P212).
// Repère : REPÈRE DU PORTEUR (dim.js), posé à l'identité par P209 (option EX-008-CA, ligne 24 de P028).
// Chaque couverture épouse la pièce d'échappement de P207 dont elle reprend la ligne moyenne (EX) : 1 — coude
// montant de la turbine ; 2 — parcours à décrochement 45° du tuyau 9 ; 3 (×2) — coude de sortie du tuyau 9 et coude
// 10 ; 4 — droite sur le manchon anti-vibrations ; 5 — purificateur ; 6 — coude 8 vers le chapeau ; 7 (×4) — manchettes
// noires sur les colliers à recouvrement (image du manuel). Toile silicone argentée (photos ph26, ph33), coutures et
// sangles à boucle noires. Épaisseur de la couverture ≈ 18 mm (estimée) ; les couvertures s'arrêtent avant les
// joints, recouverts par les manchettes 7.
import * as THREE from 'three';
import { M } from '../outils.js';
import { EX, oriente } from './P207.js';

export default function P211(api) {
  const { S } = api;
  const { at, group, lathe, tube, merged, box } = S;
  const ep = 0.018, rw = EX.r + ep;

  /** Coupe une polyligne : retire d0 au début et d1 à la fin (longueurs). */
  const rogne = (pts, d0, d1) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const L = c.getLength(), n = Math.max(12, pts.length * 2);
    return Array.from({ length: n + 1 }, (_, i) => c.getPointAt((d0 + ((L - d0 - d1) * i) / n) / L).toArray());
  };
  /** Couverture le long d'une ligne moyenne : manchon de toile, couture extérieure, deux sangles noires. */
  const enveloppe = (pts, d0 = 0.03, d1 = 0.03) => {
    const q = rogne(pts, d0, d1);
    const g = group(tube(q, rw, M.toile, { seg: Math.max(24, q.length * 2), radial: 20, ends: 'none' }));
    const c = new THREE.CatmullRomCurve3(q.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    // Couture : petit bourrelet décalé du côté extérieur (vers +y, ou vers la normale de la courbe).
    const couture = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24, p = c.getPointAt(s), t = c.getTangentAt(s);
      let n = new THREE.Vector3(0, 1, 0);
      if (Math.abs(n.dot(t)) > 0.9) n = new THREE.Vector3(0, 0, -1);
      n.addScaledVector(t, -n.dot(t)).normalize();
      couture.push(p.clone().addScaledVector(n, rw).toArray());
    }
    g.add(tube(couture, 0.003, M.toile, { seg: 32, radial: 5, ends: 'none' }));
    const sangles = [];
    for (const s of [0.25, 0.75]) {
      const p = c.getPointAt(s), t = c.getTangentAt(s);
      sangles.push(oriente(S.ring(rw + 0.003, rw - 0.001, 0.02, 'rubber', { seg: 28 }), p.toArray(), t.toArray()));
      sangles.push(oriente(box(0.022, 0.024, 0.012, 'steel', { r: 0.002, pos: [rw + 0.006, 0, 0] }), p.toArray(), t.toArray()));
    }
    g.add(merged(sangles, 'rubber'));
    return g;
  };

  api.part('1', enveloppe(EX.coude9, 0.012, 0.0), [0, 0.2, 0.1]);
  api.part('2', enveloppe(EX.droit9, 0.0, 0.0), [0, 0.3, 0.1]);
  api.part('3', enveloppe(EX.fin9, 0.0, 0.035), [0, 0.3, -0.05]);
  api.part('3', enveloppe(EX.coude10, 0.035, 0.035), [0, 0.3, -0.25]);
  api.part('4', enveloppe(EX.manchon, 0.035, 0.035), [0, 0.35, -0.15]);
  {
    const { x0, x1, y, z, r: R } = EX.pur;
    const L = x1 - x0, e = ep;
    const housse = lathe([[EX.r, 0.035], [rw, 0.035], [R + e - 0.01, 0.075], [R + e, 0.09], [R + e, L - 0.09], [R + e - 0.01, L - 0.075], [rw, L - 0.035], [EX.r, L - 0.035]],
      M.toile, { axis: 'x', seg: 40, pos: [x0, y, z] });
    const g = group(housse);
    for (const dx of [0.11, L - 0.11]) g.add(at(S.ring(R + e + 0.003, R + e - 0.001, 0.022, 'rubber', { axis: 'x', seg: 40 }), [x0 + dx, y, z]));
    g.add(at(S.box(L - 0.2, 0.004, 0.006, M.toile), [x0 + L / 2, y + R + e, z]));
    api.part('5', g, [0, 0.45, -0.25]);
  }
  api.part('6', enveloppe(EX.coude8, 0.035, 0.07), [0.15, 0.3, 0]);
  // 7 — manchettes de joint (×4) : bande noire plus large sur chaque collier à recouvrement.
  for (const [p, d] of EX.joints) {
    const m = group(S.shell(rw + 0.012, rw - 0.002, 0.09, 'rubber', { seg: 32 }),
      at(S.ring(rw + 0.014, rw + 0.01, 0.012, 'steel', { seg: 32 }), [0, 0.035, 0]),
      at(S.ring(rw + 0.014, rw + 0.01, 0.012, 'steel', { seg: 32 }), [0, -0.035, 0]));
    api.part('7', oriente(m, p, d), [d[0] * 0.12, 0.25, d[2] * 0.12]);
  }
  return { view: { dir: [0.5, 0.7, -1.0] } };
}
