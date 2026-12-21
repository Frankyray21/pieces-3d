// Boyaux de la foreuse DR600-MU en position de transport (P002), repère foreuse (../layout.js).
// Le manuel ne dessine aucun boyau, seulement les raccords : on ne relie que ceux-là.
//   - Moteur Rexroth de la tête (P018 rep. 20) : deux grands orifices et un drain ; pompe de lubrification (rep. 31),
//     filtre (rep. 34) et sélecteur (rep. 36) ; moteur du treuil (P024 rep. 25) : deux orifices sur le côté.
//   - Plaque à trous du capot de la table (couverture et p. 13) : passages de cloison, à côté de la tête.
//   - Collier de boyaux GA015 (P016 rep. 18), sur la bride du treuil : les deux boyaux du treuil y passent ; encoche au
//     bas du capot gauche (P013 rep. 7) : ils entrent là.
// Tracés [estimé] : les boyaux pendent de leur raccord et reposent sur le garde-boue ou contre la bride.
import { AXE, TETE, CAPOTS } from '../layout.js';

const R_HP = 0.0125, R_LP = 0.0085, R_LUB = 0.0065;

export function boyaux(api) {
  const { S, THREE } = api;
  const { group, cyl, hose, nut, ball } = S;
  const V = (p) => new THREE.Vector3(...p);
  const g = group();
  /** Cylindre d'acier entre deux points (raccord). */
  const bout = (a, b, r, m = 'zinc') => {
    const A = V(a), B = V(b), c = cyl(r, A.distanceTo(B), m, { seg: 14 });
    const o = group(c);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    return o;
  };
  const Zp = CAPOTS.table.z; // plaque à trous, face tournée vers la tête
  /** Passage de cloison dans la plaque à trous : écrou et mamelon. */
  const passage = (x, y, r) => {
    g.add(S.at(nut(r * 2.7, r * 0.9, 'zinc', { axis: 'z' }), [x, y, Zp + r * 0.45]), bout([x, y, Zp], [x, y, Zp + r * 1.9], r));
    return [x, y, Zp + r * 1.9];
  };

  // Moteur de la tête : coudes à 90° sur les deux orifices, boyaux en boucle vers la plaque à trous.
  const u = [-0.913, 0.408], n = [0.408, 0.913]; // axes de la culasse inclinée (P018)
  const o = [TETE.pos[0] - 0.63, AXE.y - 0.161]; // orifices
  [[0.035, 0.735, 0.035], [-0.035, 0.7, 0]].forEach(([dz, xc, dx], k) => {
    const z = AXE.z + dz, a = [o[0], o[1], z], c = [o[0] + n[0] * 0.03, o[1] + n[1] * 0.03, z];
    const b = [c[0] + u[0] * 0.034, c[1] + u[1] * 0.034, z];
    g.add(bout(a, c, 0.017), ball(0.0175, 'zinc', { pos: c }), bout(c, b, 0.0155));
    const p = passage(CAPOTS.table.x1 - 0.134, 1.035 - k * 0.052, R_HP * 0.95);
    g.add(hose([b, [b[0] + u[0] * 0.05, b[1] + u[1] * 0.05 - 0.004, z + 0.004], [0.66 - dx, 1.2, z + 0.015], [0.585 - dx, 1.06, z + 0.02], [0.6 - dx, 0.88, z + 0.01],
      [xc - dx * 0.5, 0.768 + k * 0.004, z - 0.01], [0.86, 0.79 + k * 0.02, z - 0.05], [p[0] - 0.012, p[1] - 0.09, Zp + 0.13 - k * 0.02], [p[0] - 0.002, p[1] - 0.012, Zp + 0.085], p], R_HP));
  });
  // Drain du moteur.
  {
    const p = passage(CAPOTS.table.x1 - 0.082, 0.983, R_LP);
    g.add(hose([[0.855, 1.064, 0.705], [0.857, 1.055, 0.745], [0.875, 0.985, 0.775], [0.93, 0.9, 0.72], [0.995, 0.9, 0.6], [1.016, 0.95, 0.51], [p[0], p[1] - 0.004, p[2] + 0.045], p], R_LP));
  }
  // Lubrification de la tête : pompe → sélecteur → filtre, puis retour au carter (couverture : raccords coudés).
  g.add(hose([[1.617, 1.015, 0.649], [1.618, 1.014, 0.69], [1.624, 1.0, 0.76], [1.62, 1.005, 0.83], [1.585, 1.05, 0.858], [1.54, 1.08, 0.845], [1.51, 1.081, 0.84]], R_LUB));
  g.add(hose([[1.48, 1.081, 0.84], [1.45, 1.079, 0.842], [1.375, 1.06, 0.855], [1.335, 1.0, 0.862], [1.345, 0.968, 0.866], [1.376, 0.9655, 0.864]], R_LUB));

  // Moteur du treuil : deux boyaux couchés sur la bride, serrés par le collier GA015, qui descendent derrière la bride
  // jusqu'à l'encoche du capot gauche.
  [-1, 1].forEach((s, k) => {
    const x = 1.156 + s * 0.018, e = s * 0.011;
    g.add(bout([x, 1.856, -0.562], [x, 1.856, -0.585], 0.012));
    g.add(hose([[x, 1.856, -0.583], [x - 0.004, 1.857, -0.615], [1.09 + s * 0.022, 1.868 - e, -0.66 - s * 0.015], [1.0 + s * 0.014, 1.862 - e, -0.6 - s * 0.012], [0.955 + e, 1.836 - e * 0.3, -0.42],
      [0.92, 1.812 - e * 0.3, -0.3 - e], [0.88, 1.806 - e * 0.2, -0.3 - e], [0.82, 1.785, -0.3 - e], [0.735 + e, 1.69, -0.315 - e], [0.7 + e, 1.5, -0.36 - e], [0.695 + e, 1.25, -0.42 - e],
      [0.73 + e, 1.06 - e, -0.475 - e * 0.5], [0.83, 0.985 - e, -0.485], [0.96, 0.97 - e, -0.47], [1.03, 0.985 - e, -0.43], [1.05, 0.988 - e, -0.385]], R_LP));
    void k;
  });
  return g;
}
