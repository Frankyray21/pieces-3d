// Boyaux vers la tête de la LP12 MRI 4845 en position de forage (vue F001).
// La plaque de raccords rapides et les lignes de la cassette jusqu'à son arrière restent celles du transport
// (boyaux.js, boyauxTete avec l'option suite) : elles sont sur le porteur, qui ne bouge pas. Ce fichier trace le
// reste pour la pose, vers les mêmes orifices que le transport, déplacés avec le mât :
//   - le gros faisceau sous gaine spiralée (rotation A / B, drain, headspeed, mandrin, serre-tiges) : de la face
//     avant de la plaque, il monte sur le flanc droit, passe en arche au-dessus du support IMO et de la structure
//     en « L » et redescend sur la tête de rotation, couchée du côté gauche (photos : faisceau noir en arche de la
//     tour à la tête, boyaux en boucles au-dessus du moteur) ; les boyaux se séparent à la sortie de la gaine ;
//   - les deux boyaux d'avance sous PROTEC (FEED F / M de la plaque) le long du faisceau, puis vers les orifices du
//     vérin d'avance dans le mât ;
//   - l'eau de la triplex vers le bout arrière de la broche, le long du faisceau.
// Les boyaux internes du bras (banc de positionnement → vérins 13 et 14, blocs YGI, sélecteur, swivel, support de
// boyaux P010 ; swivel → structure en « L ») ne sont pas retracés pour cette pose : ils ne sont pas dans F001.
import * as THREE from 'three';
import { boyauxTete, ORIFICES as O, OUTILS as U } from './boyaux.js';
import { repereMat } from '../forage.js';

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Axe du gros faisceau (repère machine, pose de forage) : face avant de la plaque, montée sur le flanc droit devant
// le stabilisateur, arche au-dessus du support IMO (dessus à 2,02 m) et de la structure en « L », descente sur la
// tête de rotation ; E : sortie de la gaine, au-dessus du moteur de rotation.
const FAISCEAU = [[4.21, 1.055, 0.755], [4.42, 1.09, 0.79], [4.7, 1.38, 0.83], [4.95, 1.85, 0.68], [5.22, 2.25, 0.27],
  [5.5, 2.42, -0.3], [5.82, 2.38, -0.82], [6.08, 2.2, -1.15]];
const E = [6.3, 2.02, -1.31];

export function boyauxTeteForage(api, K) {
  // Point et direction du transport (sur le mât) → pose de forage.
  const Tm = repereMat(K).multiply(repereMat({ mat: new THREE.Matrix4() }).invert());
  const surMat = (o) => ({ p: new THREE.Vector3(...o.p).applyMatrix4(Tm).toArray(), d: new THREE.Vector3(...o.d).transformDirection(Tm).toArray() });
  const MOT = Object.fromEntries(Object.entries(O.MOT22).map(([k, o]) => [k, surMat(o)]));
  const CHUCK = surMat(O.CHUCK), CLAMP = surMat(O.CLAMP), BROCHE = surMat(O.BROCHE), VFEED = O.VFEED.map(surMat);

  return boyauxTete(api, {
    // Stabilisateur droit abaissé : son bras descend et son vérin se couche ; les deux lignes qui passent entre eux
    // remontent plus bas et plus en arrière.
    // Le pilotage longe le bas du cadre au ras du flanc intérieur du bras (sous la chape), dépasse la remontée de la
    // ligne de rotation et remonte derrière elle.
    remontee: {
      rot: [0.6, 3.54],
      pilBas: [[3.0, 0.325, 0.592], [3.25, 0.32, 0.569], [3.48, 0.32, 0.567], [3.62, 0.33, 0.562], [3.7, 0.5, 0.555], [3.78, 0.595, 0.64], [3.86, 0.6, 0.78], [3.92, 0.86, 0.78]],
    },
    suite(g, B) {
      const { S } = api;
      const axe = [...FAISCEAU, E];
      const courbe = new THREE.CatmullRomCurve3(axe.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
      // Points de l'axe décalés dans le plan perpendiculaire (u : « haut » local, v : côté) ; t le long de l'axe.
      const cadre = (t) => {
        const d = courbe.getTangentAt(t).toArray();
        const v = unit(croix(d, [0, 1, 0]));
        const u = unit(croix(v, d));
        return { p: courbe.getPointAt(t).toArray(), d, u, v };
      };
      const ts = Array.from({ length: 15 }, (_, i) => i / 14);
      const decale = (du, dv, t0 = 0, t1 = 1) => ts.filter((t) => t >= t0 && t <= t1).map((t) => {
        const c = cadre(t);
        return add(c.p, add(mul(c.u, du), mul(c.v, dv)));
      });

      B('gros faisceau (gaine spiralée)', axe, 0.066, { gaine: 'spirale', raccords: [false, false] });
      g.add(U.collier(api, axe[0], [1, 0, 0], 0.078));
      const dE = courbe.getTangentAt(1).toArray();
      g.add(U.collier(api, E, dE, 0.078));

      // ---- Lignes dans la gaine : même ordre qu'en transport (gros boyaux de rotation et drain d'un côté, petits du
      // headspeed, du mandrin et du serre-tiges de l'autre), resserrées dans la gaine ; après la sortie, elles
      // tombent en boucles vers leurs orifices (rayons de courbure ≥ 8 fois le rayon du boyau).
      const lignes = [
        ['ROTATION A', 'rotM', MOT.A, 0.02, [-0.03, 0.02], (p, d) => [[6.42, 1.93, -1.26], add(p, mul(d, 0.16)), add(p, mul(d, 0.07))]],
        ['ROTATION B', 'rotF', MOT.B, 0.02, [-0.03, -0.022], (p, d) => [[6.4, 1.92, -1.39], add(p, mul(d, 0.16)), add(p, mul(d, 0.07))]],
        ['DRAIN T3', 'drainF', MOT.T3, 0.016, [0.0, 0.0], (p, d) => [[6.5, 1.95, -1.33], add(p, mul(d, 0.15)), add(p, mul(d, 0.06))]],
        ['HEADSPEED 1', 'hsF', MOT.HA, 0.009, [0.03, 0.02], (p, d) => [[6.6, 1.98, -1.28], [6.92, 1.86, -1.29], add(p, mul(d, 0.12)), add(p, mul(d, 0.05))]],
        ['HEADSPEED 2', 'hsM', MOT.HB, 0.009, [0.03, -0.005], (p, d) => [[6.62, 1.97, -1.34], [6.95, 1.8, -1.35], add(p, mul(d, 0.12)), add(p, mul(d, 0.05))]],
        ['CHUCK', 'chuckF', CHUCK, 0.012, [0.02, -0.035], (p, d) => [[6.36, 1.9, -1.55], [6.42, 1.62, -1.8], add(p, mul(d, 0.16)), add(p, mul(d, 0.06))]],
        ['CLAMP', 'clampM', CLAMP, 0.012, [0.04, -0.03], (p, d) => [[6.55, 1.95, -1.5], [6.92, 1.72, -1.78], add(p, mul(d, 0.16)), add(p, mul(d, 0.06))]],
      ];
      lignes.forEach(([nom, pr, port, r, [du, dv], apres]) => {
        const a = U.prise(pr, 1);
        const dans = decale(du, dv, 0.02, 1);
        const pts = [a, [a[0] + 0.04, a[1], a[2]], ...dans, ...apres(port.p, port.d), port.p];
        B(`tête : ${nom}`, pts, r, { raccords: [true, true] });
        g.add(U.oriente(S.cyl(r * 1.6, 0.02, 'zinc', { seg: 12 }), add(port.p, mul(port.d, 0.0095)), port.d));
      });
      g.add(U.lien(api, add(E, mul(dE, 0.06)), dE, 0.06));

      // ---- Avance (FEED F / M, 1 po sous PROTEC) et eau : à côté du faisceau, à l'extérieur de l'arche (côté avant),
      // tenus contre la gaine par des liens ; l'eau à l'intérieur de l'arche.
      const t0 = 0.12;
      const vers = (i) => {
        const port = VFEED[i];
        // Descente devant le support et la glissière, côté table du mât, entre les stingers et la table.
        return [[5.55 + i * 0.04, 2.15, -1.32], [5.3 + i * 0.03, 1.7, -1.33], add(port.p, add(mul(port.d, 0.2), [0, 0.12, 0])), add(port.p, mul(port.d, 0.07)), port.p];
      };
      [['FEED A (fond)', 'feedM', 0], ['FEED B (tige)', 'feedF', 1]].forEach(([nom, pr, i]) => {
        const a = U.prise(pr, 1);
        const le_long = decale(-0.01 + i * 0.045, 0.1 + i * 0.01, t0, 0.62);
        const pts = [a, [a[0] + 0.05, a[1], a[2]], [a[0] + 0.12, a[1] - 0.01, a[2] + 0.1 + i * 0.03], ...le_long, ...vers(i)];
        B(`tête : ${nom}`, pts, 0.02, { gaine: 'protec' });
      });
      {
        // Eau : les premiers points du transport (de la sortie de la cassette au flanc droit de la dalle), puis le long
        // du faisceau côté intérieur, jusqu'au bout arrière de la broche.
        const a = O.BOUT_EAU;
        const debut = [a, [2.3, 1.06, 0.505], [2.88, 1.065, 0.505], [2.95, 1.17, 0.6], [3.08, 1.215, 0.7], [3.24, 1.13, 0.705], [3.45, 1.1, 0.71], [3.7, 1.16, 0.685], [3.95, 1.2, 0.68], [4.1, 1.225, 0.7]];
        const le_long = decale(0.02, -0.1, 0.12, 0.84);
        const fin = [[5.75, 1.75, -1.34], [5.66, 1.42, -1.33], add(BROCHE.p, mul(BROCHE.d, 0.08)), BROCHE.p];
        B('eau triplex → broche (injection)', [...debut, ...le_long, ...fin], 0.015, { raccords: [false, true] });
      }
      for (const t of [0.3, 0.5]) { const c = cadre(t); g.add(U.lien(api, c.p, c.d, 0.13)); }
    },
  });
}
