// Boyaux vers la tête de la LP12 MRI 4845 en position de forage (vue F001).
// La plaque de raccords rapides et les lignes de la cassette jusqu'à son arrière restent celles du transport
// (boyaux.js, boyauxTete avec l'option suite) : elles sont sur le porteur, qui ne bouge pas. Ce fichier trace le
// reste pour la pose, vers les mêmes orifices que le transport, déplacés avec le mât :
//   - le gros faisceau sous gaine spiralée (rotation A / B, drain, headspeed, mandrin, serre-tiges), la « couette » :
//     de la face avant de la plaque, il pend, remonte jusqu'au dessus du support IMO où il repose, et retombe par son
//     poids sur la tête de rotation (voir FAISCEAU) ; les boyaux se séparent à la sortie de la gaine, couchée sur la
//     tête, et rejoignent leurs orifices sans hautes arches ;
//   - les deux boyaux d'avance sous PROTEC (FEED F / M de la plaque) sur le flanc de la gaine, puis vers les orifices
//     du vérin d'avance dans le mât ;
//   - l'eau de la triplex vers le bout arrière de la broche, sur le dos de la gaine.
//   - les boyaux internes du bras (boyauxBras ci-dessous) : banc de positionnement → vérins de levée et
//     d'inclinaison, bloc YGI du support IMO, sélecteur, swivel, support de boyaux de la glissière ; sélecteur →
//     swivel ; swivel → structure en « L ». Mêmes orifices qu'en transport, déplacés avec leur pièce par la matrice
//     de son maillon (bras, support, structure en « L », glissière ; fût du vérin d'inclinaison).
import * as THREE from 'three';
import { boyauxTete, ORIFICES as O, OUTILS as U, ORIFICES_BRAS as OB } from './boyaux.js';
import { repereMat } from '../forage.js';
import { GA } from '../parts/P004.js';
import { inch } from '../dim.js';

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Rayon de courbure minimal d'un boyau : quatre fois son diamètre (huit fois son rayon) ; en dessous, le tracé paraît
// cassé. adoucir(pts, r) : le tracé (courbe centripète par les points donnés) est rééchantillonné tous les 1 cm, puis
// lissé là seulement où il tourne trop court (chaque point trop courbé glisse vers le milieu de ses voisins), jusqu'à
// ce que le rayon dépasse partout 8 r (avec 25 % de marge). Restent fixes : le premier centimètre à chaque bout, dans
// l'axe du raccord (du premier point vers le deuxième, du dernier vers l'avant-dernier), et les points de passage
// d'indice donné (garde : un lien de serrage).
const R3 = (a, b, d) => {
  const ab = a.distanceTo(b), bd = b.distanceTo(d), ad = a.distanceTo(d), s = (ab + bd + ad) / 2;
  const A = Math.sqrt(Math.max(0, s * (s - ab) * (s - bd) * (s - ad)));
  return A > 1e-12 ? (ab * bd * ad) / (4 * A) : 1e9;
};
function reechantillonne(P, n) {
  const l = [0];
  for (let i = 1; i < P.length; i++) l.push(l[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = l[l.length - 1], out = [];
  let k = 0;
  for (let j = 0; j <= n; j++) {
    const s = (L * j) / n;
    while (k < P.length - 2 && l[k + 1] < s) k++;
    out.push(P[k].clone().lerp(P[k + 1], (s - l[k]) / (l[k + 1] - l[k] || 1)));
  }
  return out;
}
export function adoucir(pts, r, { garde = [], pas = 0.01 } = {}) {
  const V = pts.map((p) => new THREE.Vector3(...p)), N = V.length;
  const c = new THREE.CatmullRomCurve3(V, false, 'centripetal');
  const n = Math.max(8, Math.ceil(c.getLength() / pas));
  let P = c.getSpacedPoints(n);
  const cibles = garde.map((k) => V[k]);
  const proche = (q) => { let best = 0, d = 1e9; P.forEach((x, i) => { const e = x.distanceTo(q); if (e < d) { d = e; best = i; } }); return best; };
  let i0, i1, fixes;
  const reperer = () => {
    const ix = cibles.map(proche);
    // bouts : les deux premiers et les deux derniers points (1 cm dans l'axe du raccord) ne bougent pas
    i0 = 1; i1 = P.length - 2;
    P[0].copy(V[0]); P[P.length - 1].copy(V[N - 1]);
    P[1].copy(V[0]).lerp(V[1], Math.min(1, pas / V[0].distanceTo(V[1])));
    P[P.length - 2].copy(V[N - 1]).lerp(V[N - 2], Math.min(1, pas / V[N - 1].distanceTo(V[N - 2])));
    fixes = new Set(ix);
    ix.forEach((i, k) => P[i].copy(cibles[k]));
  };
  reperer();
  const m = new THREE.Vector3(), cible = 8 * r * 1.25, nP = P.length - 1;
  for (let it = 0; it < 8000; it++) {
    let trop = 0;
    const Q = P.map((p) => p.clone());
    for (let i = i0; i <= i1; i++) {
      let R = 1e9;
      for (const k of [1, 2, 4]) if (i - k >= 0 && i + k < P.length) R = Math.min(R, R3(P[i - k], P[i], P[i + k]));
      if (R >= cible) continue;
      trop++;
      for (let j = i - 2; j <= i + 2; j++) {
        if (j <= i0 || j >= i1 || fixes.has(j)) continue;
        m.copy(P[j - 1]).add(P[j + 1]).multiplyScalar(0.5);
        Q[j].lerp(m, j === i ? 0.5 : 0.2);
      }
    }
    P = Q;
    if (!trop) break;
    if (it % 40 === 39) { P = reechantillonne(P, nP); reperer(); }
  }
  return P.map((p) => p.toArray());
}

// Axe du gros faisceau (repère machine, pose de forage). Retour du client du 12 décembre : la couette n'est faite que
// de boyaux, d'une gaine et d'une spirale de plastique ; rien ne la tient en l'air, elle retombe par son poids. Le
// tracé est celui que prend une corde lourde et souple (rayon de courbure d'au moins 0,3 m) de 3,5 m tenue à ses deux
// bouts, posée sur les pièces (dynamique par positions sur la carte des hauteurs de la vue, avec frottement là où elle
// repose) : de la face avant de la plaque de raccords, elle pend devant la plaque, remonte en se tendant jusqu'au
// dessus du support IMO, où elle repose (son point le plus haut, 2,07 m, est sur le support), pend entre le support et
// la tête (creux à 1,78 m, sous la ligne qui joint les appuis) et retombe sur le boîtier de rotation. Au-dessus du
// support, l'axe a été abaissé de 1,7 cm pour que la gaine y repose (la carte des hauteurs arrondit les arêtes).
// E : sortie de la gaine, couchée sur le dessus de la tête, derrière le moteur de rotation, dirigée vers l'avant.
const FAISCEAU = [[4.21, 1.055, 0.755], [4.27, 1.055, 0.755], [4.359, 1.056, 0.741], [4.445, 1.06, 0.712],
  [4.524, 1.07, 0.668], [4.594, 1.088, 0.614], [4.655, 1.119, 0.554], [4.707, 1.163, 0.494], [4.753, 1.218, 0.437],
  [4.796, 1.279, 0.385], [4.837, 1.345, 0.336], [4.874, 1.415, 0.291], [4.908, 1.489, 0.249], [4.94, 1.566, 0.21],
  [4.97, 1.645, 0.174], [4.999, 1.725, 0.139], [5.026, 1.806, 0.106], [5.056, 1.882, 0.068], [5.093, 1.944, 0.018],
  [5.135, 1.993, -0.04], [5.181, 2.03, -0.106], [5.231, 2.055, -0.177], [5.281, 2.065, -0.252],
  [5.331, 2.058, -0.327], [5.38, 2.049, -0.403], [5.426, 2.034, -0.479], [5.468, 2.005, -0.553],
  [5.506, 1.965, -0.623], [5.541, 1.917, -0.689], [5.577, 1.871, -0.756], [5.615, 1.83, -0.827],
  [5.654, 1.797, -0.902], [5.696, 1.775, -0.98], [5.74, 1.768, -1.059], [5.793, 1.772, -1.133],
  [5.857, 1.783, -1.196], [5.932, 1.794, -1.246], [6.014, 1.8, -1.282], [6.101, 1.801, -1.303],
  [6.161, 1.797, -1.31]];
const E = [6.22, 1.79, -1.31];
export const COUETTE = { axe: [...FAISCEAU, E] };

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
    suite(g, B0) {
      const { S } = api;
      // (boyaux d'un seul tenant entre deux prises, rayon de courbure d'au moins quatre fois le diamètre : souple.js)
      const R = (...a) => { const o = U.relier(api, ...a); g.add(o); return o; };
      // (lissage final : rayon de courbure de l'axe d'au moins 0,32 m partout)
      const axe = adoucir(COUETTE.axe, 0.032);
      const courbe = new THREE.CatmullRomCurve3(axe.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
      // Points de l'axe décalés dans le plan perpendiculaire (u : « haut » local, v : côté) ; t le long de l'axe.
      const cadre = (t) => {
        const d = courbe.getTangentAt(t).toArray();
        const v = unit(croix(d, [0, 1, 0]));
        const u = unit(croix(v, d));
        return { p: courbe.getPointAt(t).toArray(), d, u, v };
      };
      const ts = Array.from({ length: 41 }, (_, i) => i / 40);
      const decale = (du, dv, t0 = 0, t1 = 1) => ts.filter((t) => t >= t0 && t <= t1).map((t) => {
        const c = cadre(t);
        return add(c.p, add(mul(c.u, du), mul(c.v, dv)));
      });
      // t du premier point de l'axe au-delà de x (en avançant le long de la couette)
      const tX = (x) => { for (let k = 0; k <= 400; k++) if (courbe.getPointAt(k / 400).x >= x) return k / 400; return 1; };

      // (la gaine commence là où les boyaux se rejoignent, à 25 cm de la plaque : leurs raccords restent visibles)
      {
        const c0 = cadre(0.05), i0 = axe.findIndex((p) => p[0] > c0.p[0] && Math.hypot(...sub(p, c0.p)) > 0.004);
        B0('gros faisceau (gaine spiralée)', [c0.p, ...axe.slice(i0)], 0.066, { gaine: 'spirale', raccords: [false, false], brut: true, fourreau: true });
        g.add(U.collier(api, c0.p, c0.d, 0.078));
      }
      const dE = courbe.getTangentAt(1).toArray();
      g.add(U.collier(api, E, dE, 0.078));

      // ---- Lignes dans la gaine : même ordre qu'en transport (gros boyaux de rotation et drain d'un côté, petits du
      // headspeed, du mandrin et du serre-tiges de l'autre), resserrées dans la gaine. À la sortie, couchée sur la
      // tête, elles rejoignent leurs orifices par le plus court : rotation et drain se relèvent juste ce qu'il faut
      // pour plonger dans leurs orifices tournés vers le haut, le headspeed passe par-dessus le moteur et revient sur
      // ses orifices tournés vers l'avant ; le mandrin et le serre-tiges, dont les orifices sont sur le flanc gauche à
      // hauteur de l'axe, descendent le long du flanc et pendent en boucle sous leur orifice avant d'y entrer (le mou
      // de la tête, comme la boucle que montre la photo sous la tête).
      const lignes = [
        ['ROTATION A', 'rotM', MOT.A, 0.02, [0.025, 0.022], (p, d) => [[6.4, 1.86, -1.285], add(p, mul(d, 0.24))]],
        ['ROTATION B', 'rotF', MOT.B, 0.02, [0.025, -0.022], (p, d) => [[6.4, 1.86, -1.355], add(p, mul(d, 0.24))]],
        ['DRAIN T3', 'drainF', MOT.T3, 0.016, [-0.005, 0.0], (p, d) => [[6.42, 1.84, -1.32], [6.56, 1.87, -1.32], add(p, mul(d, 0.18))]],
        ['HEADSPEED 1', 'hsF', MOT.HA, 0.009, [-0.03, 0.025], (p, d) => [[6.45, 1.8, -1.23], [6.82, 1.78, -1.23], [7.0, 1.7, -1.28], add(p, mul(d, 0.12))]],
        ['HEADSPEED 2', 'hsM', MOT.HB, 0.009, [-0.035, -0.005], (p, d) => [[6.45, 1.79, -1.41], [6.82, 1.77, -1.41], [7.02, 1.65, -1.37], add(p, mul(d, 0.12))]],
        ['CHUCK', 'chuckF', CHUCK, 0.012, [-0.02, -0.04], (p, d) => [[6.3, 1.78, -1.5], [6.36, 1.66, -1.82], [6.42, 1.3, -1.86], [6.5, 1.0, -1.8], add(p, add(mul(d, 0.18), [0, -0.08, 0]))]],
        ['CLAMP', 'clampM', CLAMP, 0.012, [-0.045, -0.025], (p, d) => [[6.36, 1.77, -1.48], [6.6, 1.72, -1.83], [6.8, 1.35, -1.9], [6.9, 1.08, -1.84], add(p, add(mul(d, 0.18), [0, -0.08, 0]))]],
      ];
      lignes.forEach(([nom, pr, port, r, [du, dv], apres]) => {
        R(`tête : ${nom}`, U.prisePlaque(pr, 1), port, [...decale(du, dv, 0.07, 1), ...apres(port.p, port.d)], r);
      });
      g.add(U.lien(api, g, add(E, mul(dE, 0.06)), dE, 0.09));

      // ---- Avance (FEED F / M, 1 po sous PROTEC) et eau : contre la gaine (avance sur son flanc, eau sur son dos), tenus
      // par des liens, jusqu'au dessus du support ; là, ils la quittent et descendent devant la glissière, côté table du mât, vers leurs orifices.
      const tF = tX(5.42);
      const vers = (i) => {
        const port = VFEED[i];
        // Descente devant le support et la glissière, côté table du mât, entre les stingers et la table.
        return [[5.4 + i * 0.065, 1.96, -0.84], [5.4 + i * 0.05, 1.82, -1.2], [5.28 + i * 0.06, 1.6, -1.33], add(port.p, add(mul(port.d, 0.2), [0, 0.12, 0]))];
      };
      [['FEED A (fond)', 'feedM', 0], ['FEED B (tige)', 'feedF', 1]].forEach(([nom, pr, i]) => {
        // (côté gauche de la gaine en partant de la plaque, l'un sous l'autre)
        const le_long = decale(i ? 0.05 : -0.03, i ? -0.09 : -0.1, 0.07, tF);
        R(`tête : ${nom}`, U.prisePlaque(pr, 1), VFEED[i], [...le_long, ...vers(i)], 0.02, { gaine: 'protec' });
      });
      {
        // Eau : les premiers points du transport (du té de la triplex au flanc droit de la dalle), puis le long
        // du faisceau, sur son dos, jusqu'au-delà du support, et la descente vers le bout arrière de la broche, entre la
        // glissière et la tête.
        const debut = [...O.CHEMIN_EAU, [3.45, 1.1, 0.71], [3.7, 1.16, 0.685], [3.95, 1.2, 0.68], [4.1, 1.225, 0.7]];
        const le_long = decale(0.1, 0, 0.08, tX(5.58));
        const fin = [[5.65, 1.93, -1.0], [5.7, 1.75, -1.28], [5.66, 1.45, -1.33]];
        R('eau triplex → broche (injection)', O.EAU, BROCHE, [...debut, ...le_long, ...fin], 0.015);
      }
      for (const t of [tF * 0.45, tF * 0.8]) { const c = cadre(t); g.add(U.lien(api, g, c.p, c.d, 0.2)); }
      boyauxBras(api, g, K);
    },
  });
}

/**
 * Boyaux internes du bras en position de forage. Les bouts au banc de positionnement (sur la cassette) ne bougent
 * pas ; les orifices suivent leur pièce. Règles : les boyaux pendent entre leurs appuis ; ceux qui franchissent une
 * articulation y gardent une boucle du côté où elle s'ouvre (axe avant du bras : le support pique de 62° vers le
 * bas, l'angle s'ouvre au-dessus ; première couronne : boucle pendante de la gaine du swivel).
 */
function boyauxBras(api, g, K) {
  // (tous les boyaux du bras : d'un seul tenant entre deux prises, rayon de courbure d'au moins quatre fois le diamètre)
  const R = (...a) => { const o = U.relier(api, ...a); g.add(o); return o; };
  const { priseDe } = U;
  const P = (nom, p) => new THREE.Vector3(...p).applyMatrix4(K[nom]).toArray();
  const Dn = (nom, d) => new THREE.Vector3(...d).transformDirection(K[nom]).toArray();
  const ZB = OB.ZB;

  // ---- Banc → fonctions de la tête : début commun (comme en transport) : du couloir devant le banc, les
  // boyaux tombent devant la dalle, puis pendent sous le bras (le mât n'est plus au-dessus de la dalle).
  // (dz : décalage de la chute en z ; les boyaux du tiroir 1, les plus à droite, restent au-dessus des conduites
  // bleues de pilotage qui descendent du banc vers le lien du tiroir 2)
  const chute = (k, c, dz = -0.05) => {
    const l = OB.cheminBanc(k, c), [, y, zi] = l.at(-1);
    return [...l, [4.2, y - 0.04, zi], [4.27, 1.21, zi + dz * 0.4], [4.3, 1.08, zi + dz]];
  };
  // Bloc YGI du support IMO (repère 7 de P008) : orifices tournés vers le haut dans la pose ; les boyaux pendent sous
  // le bras, remontent derrière le moteur White et le HBJ, contre le flanc gauche, et plongent dans l'orifice.
  {
    const dV = Dn('support', OB.YGI8.dV);
    OB.YGI8.V.forEach((v, i) => {
      const port = P('support', v);
      // (ils passent dans le lien de serrage qui les tient avec les conduites bleues, comme en transport : panneau.js)
      const pts = [...chute(1, i ? 'B' : 'A', -0.09), [4.402, 0.943, 0.045 - i * 0.023], [4.47, 0.86, -0.0 - i * 0.03], [4.6, 0.83 - i * 0.02, -0.3 - i * 0.03],
        [4.79 + i * 0.03, 0.97, -0.545 - i * 0.025], [4.81 + i * 0.03, 1.24, -0.55 - i * 0.02], [4.91 + i * 0.03, 1.35 + i * 0.02, -0.51 - i * 0.01],
        add(port, mul(dV, 0.13))];
      R(`banc 2${i ? 'B' : 'A'} → YGI dip`, OB.banc(1, i ? 'B' : 'A'), priseDe(port, dV), pts, 0.011, { garde: [8] });
    });
  }
  // Sélecteur 6/2 (sur le bras) : remontée devant le sélecteur, contre le flanc gauche du bras, puis descente sur
  // les orifices du dessus.
  const SELp = OB.SELECT.map((p) => P('bras', p));
  const haut = Dn('bras', [0, 1, 0]);
  [0, 1].forEach((j) => {
    const port = SELp[j];
    const pts = [...chute(5, j ? 'B' : 'A', -0.1), [4.44, 0.87 - j * 0.02, -0.04 - j * 0.03], [4.56, 0.88 - j * 0.02, -0.24 - j * 0.03],
      [4.7 + j * 0.025, 1.0, -0.445 - j * 0.02], [4.71 + j * 0.025, 1.36, -0.45 - j * 0.02], [4.735 + j * 0.02, 1.6 + j * 0.02, -0.44 - j * 0.01], [4.69 + j * 0.015, 1.76 + j * 0.03, -0.43 - j * 0.005],
      [4.6 + j * 0.01, 1.765 + j * 0.03, -0.42], [port[0] + 0.002, port[1] + 0.15 + j * 0.02, port[2] - 0.003]];
    R(`banc 6${j ? 'B' : 'A'} → sélecteur`, OB.banc(5, j ? 'B' : 'A'), priseDe(port, haut), pts, 0.011);
  });

  // ---- Swivel (repère 6, au centre de la première couronne, sur le support) : raccords droits et coudes comme en
  // transport, posés avec le support ; dans la pose, les coudes sortent vers le haut.
  const T20 = (20 * Math.PI) / 180;
  const versArriere = [-Math.cos(T20), Math.sin(T20), 0];
  const dirSw = (k) => Dn('support', unit(add(versArriere, [0, 0, (k - 1) * 0.35])));
  const dSw = Dn('support', OB.DIR_TETE_Y);
  const boutsSwivel = OB.SWIVEL.slice(0, 3).map((p0, k) => {
    const p = P('support', p0);
    const [ad, b1] = U.adaptateur(api, p, dSw, 0.008, 0.13);
    const [c, fin] = U.coude(api, b1, dSw, dirSw(k), 0.016, 0.008);
    g.add(ad, c);
    return fin;
  });
  g.add(api.S.at(api.S.cyl(0.011, 0.012, 'red', { seg: 10 }), add(P('support', OB.SWIVEL[3]), mul(dSw, 0.006))));
  const versSwivel = (k) => [add(boutsSwivel[k], mul(dirSw(k), 0.22))];
  const priseSwivel = (k) => priseDe(boutsSwivel[k], dirSw(k)), auCoude = { optB: { adapt: false } };
  // Les coudes du swivel sortent vers le haut entre les deux joues du support ; au-dessus, les boyaux sortent par le
  // bord avant des joues, tournent vers la droite et reviennent vers l'arrière par-dessus l'axe avant du bras, en
  // boucle (côté où l'articulation s'ouvre). Nappe : la voie 0, qui va le plus à gauche, passe au-dessus des autres.
  const nappe = (k) => 0.03 * (2 - k);
  const zk = (k) => boutsSwivel[k][2] + dirSw(k)[2] * 0.3;
  // (demi-tour en demi-ellipse devant le bord avant des joues, du flanc droit z = −0,08 jusqu'au plan de la voie)
  const sortie = (k) => {
    const zin = -0.08, zout = zk(k) * 0.5 - 0.1, cz = (zin + zout) / 2, rz = (zin - zout) / 2;
    const u = [-90, -45, 0, 45, 90].map((a) => (a * Math.PI) / 180)
      .map((a) => [5.76 + 0.075 * Math.cos(a), 1.77 + nappe(k) - 0.01 * (Math.sin(a) + 1), cz - rz * Math.sin(a)]);
    return [...u, [5.66, 1.71 + nappe(k) * 0.5, zk(k)]];
  };
  const parDessusC = (k) => [[5.55, 1.76 + nappe(k), -0.1], [5.25, 1.64 + nappe(k), -0.1], [4.95, 1.5 + nappe(k), -0.09]];
  const finSwivel = (k) => [...parDessusC(k).reverse(), ...sortie(k), ...versSwivel(k)];
  // Banc 7 (rotation du mât) → swivel : du banc vers l'avant le long du flanc droit du bras, en léger creux.
  [0, 1].forEach((k) => {
    const l = OB.cheminBanc(6, k ? 'B' : 'A');
    const pts = [...l, [4.25, 1.33, l.at(-1)[2] - 0.01], [4.6, 1.32 + nappe(k), -0.06], ...finSwivel(k)];
    R(`banc 7${k ? 'B' : 'A'} → swivel`, OB.banc(6, k ? 'B' : 'A'), priseSwivel(k), pts, 0.011, auCoude);
  });
  // Sélecteur, troisième orifice → swivel, troisième voie : il passe par-dessus le bras, entre la semelle du dessus
  // et le vérin d'inclinaison, et rejoint les deux précédents sur le flanc droit.
  {
    const s2 = SELp[2];
    const pts = [add(s2, [0.03, 0.14, 0.03]), [4.7, 1.62, -0.25], [4.8, 1.56, -0.12], ...finSwivel(2).slice(1)];
    R('sélecteur → swivel', priseDe(s2, haut), priseSwivel(2), pts, 0.011, auCoude);
  }

  // ---- Banc 1 et 4 (longitudinal, rotation de table) → plaque perforée du support de boyaux de la glissière
  // (P010 repère 4), posée avec la glissière : sous le bras, puis remontée derrière la glissière.
  {
    const nP = [0.989, -0.148, 0];
    const trou = (i, j) => [4.8138 + j * 0.00737, 1.6206 + j * 0.04945, i ? 0.177 : 0.217];
    const n = Dn('glissiere', nP);
    [[0, 'A', trou(0, 3)], [0, 'B', trou(0, 2)], [3, 'A', trou(1, 1)], [3, 'B', trou(1, 0)]].forEach(([k, c, h0], i) => {
      const h = P('glissiere', h0);
      const monte = k === 0 && c === 'B'; // (coude vers le haut : voir HAUT_1B, boyaux.js)
      const debut = k ? [...chute(k, c, -0.1), [4.43, 0.84 - i * 0.012, 0.0 - i * 0.025]] : [...(monte ? [...OB.HAUT_1B, ...chute(k, c, 0).slice(-3)] : chute(k, c, 0)), [4.45, 0.95, 0.2 - i * 0.025], [4.5, 0.84 - i * 0.012, 0.0 - i * 0.025]];
      const pts = [...debut, [4.62, 0.83 - i * 0.012, -0.36 - i * 0.025],
        [h[0] - 0.24, 0.95 + i * 0.02, h[2] + 0.06], add(h, add(mul(n, -0.16), [0, -0.03, 0]))];
      // (raccord de cloison dans le trou de la plaque, écrou de l'autre côté)
      R(`banc ${k + 1}${c} → ${k ? 'rotation de table' : 'longitudinal 4A / 4B'} (support de boyaux P010)`, OB.banc(k, c), priseDe(add(h, mul(n, -0.004)), mul(n, -1)), pts, 0.011, monte ? { versA: haut } : {});
      g.add(U.oriente(api.S.nut(0.026, 0.009, 'zinc'), add(h, mul(n, 0.0085)), n));
    });
  }

  // ---- Banc 3 → vérin de levée, banc 5 → vérin d'inclinaison : tracés du transport (le long de la tour, qui ne bouge
  // pas) ; orifices recalculés sur les vérins posés œil sur œil (fût de longueur constante).
  {
    const L = (a, b) => Math.hypot(...sub(a, b));
    const A13 = [3.12, 1.3, ZB], B13 = P('bras', [3.62, 1.47, ZB]);
    const f13 = 0.7 * L([3.12, 1.3, ZB], [3.62, 1.47, ZB]);
    const [o13a, o13b] = OB.orificesVerin(A13, B13, inch(5), 1 - f13 / L(A13, B13));
    const TL = P('bras', [...GA.TL, ZB]), TH = P('support', [...GA.TH, ZB]);
    const f14 = 0.76 * L([...GA.TL, ZB], [...GA.TH, ZB]);
    const [o14a, o14b] = OB.orificesVerin(TL, TH, inch(4.5), 1 - f14 / L(TL, TH));
    const xb = (k) => OB.banc(k, 'A').p.x;
    const departA = (k) => { const x = xb(k); return [[x + 0.02, 1.36, 0.3], [x + 0.022, 1.3, 0.12]]; };
    const departB = (k) => { const x = xb(k); return [[x, 1.284, 0.12]]; };
    const Rc = 0.014, versGauche = { versA: [0, 0, -1], ...auCoude };
    const [c13a, f13a] = U.coude(api, o13a.p, o13a.d, [-1, 0, 0], Rc, 0.011);
    const [c13b, f13b] = U.coude(api, o13b.p, o13b.d, [-1, 0, 0], Rc, 0.011);
    g.add(c13a, c13b);
    R('banc 3B → vérin de levée (fond)', OB.banc(2, 'B'), priseDe(f13a, [-1, 0, 0]), [...departB(2), [3.355, 1.32, -0.02], [3.27, 1.55, -0.065], [3.245, 1.85, -0.065], [3.14, 2.04, -0.07],
      [3.075, 2.08, -0.17], [3.07, 2.06, -0.275], [3.066, 1.9, -0.29], [3.068, 1.55, -0.296], [3.075, 1.46, -0.303]], 0.011, auCoude);
    R('banc 3A → vérin de levée (tige)', OB.banc(2, 'A'), priseDe(f13b, [-1, 0, 0]), [...departA(2), [3.4, 1.31, -0.03], [3.32, 1.55, -0.07], [3.30, 1.85, -0.075], [3.19, 2.05, -0.085],
      [3.1, 2.085, -0.2], [3.095, 2.06, -0.33], [3.093, 1.9, -0.335], [3.096, 1.62, -0.332], [3.14, 1.515, -0.318], [3.25, 1.505, -0.31]], 0.011, versGauche);
    const [c14a, f14a] = U.coude(api, o14a.p, o14a.d, [0, 0, 1], Rc, 0.011);
    const [c14b, f14b] = U.coude(api, o14b.p, o14b.d, [0, 0, 1], Rc, 0.011);
    g.add(c14a, c14b);
    R('banc 5B → vérin d\'inclinaison (fond)', OB.banc(4, 'B'), priseDe(f14a, [0, 0, 1]), [...departB(4), [3.47, 1.33, -0.03], [3.4, 1.6, -0.075], [3.37, 1.9, -0.08], [3.355, 2.05, -0.1],
      [f14a[0] + 0.001, f14a[1] + 0.01, -0.15]], 0.011, auCoude);
    // (côté tige : boucle de débattement au-dessus de l'articulation du vérin, puis sous le bord droit de la garde, qui
    // tourne avec le fût ; colliers sur la garde)
    const ax14 = (x) => 1.98 + ((x - 3.28) * (1.81 - 1.98)) / (4.71 - 3.28);
    const lg = (x) => P('verin14', [x, ax14(x) + 0.1, -0.18]);
    const p5A = [...departA(4), [3.55, 1.31, -0.02], [3.47, 1.6, -0.07], [3.43, 1.9, -0.09], [3.45, 2.075, -0.13], [3.56, 2.1, -0.165],
      lg(3.75), lg(4.0), lg(4.2), [f14b[0] - 0.1, f14b[1] + 0.02, -0.17]];
    R('banc 5A → vérin d\'inclinaison (tige)', OB.banc(4, 'A'), priseDe(f14b, [0, 0, 1]), p5A, 0.011, versGauche);
    for (const x of [3.85, 4.15]) g.add(U.collier(api, lg(x), unit(sub(lg(x + 0.01), lg(x - 0.01))), 0.011));
  }

  // ---- Swivel → structure en « L » : la gaine spiralée et les deux boyaux vers le bloc YGI de la seconde couronne
  // (leurs deux bouts sont sur la structure en « L »). La gaine sort du passage central de la plaque avant, tournée
  // vers le bas dans la pose, pend en une large boucle (deux quarts de cercle de 0,36 m de rayon : bas de la boucle à
  // 0,45 m du sol) et remonte jusqu'au-dessus du bloc, où les deux boyaux en sortent vers ses orifices.
  {
    const d0 = [Math.cos(T20), -Math.sin(T20), 0];
    const s0 = P('lcouronne', OB.PASSAGE), s1 = P('lcouronne', add(OB.PASSAGE, mul(d0, 0.12)));
    const ports = OB.YGI9.map((p) => P('lcouronne', p));
    const dY = Dn('lcouronne', OB.DIR_YGI9);
    const F = [ports[0][0] + 0.2, (ports[0][1] + ports[1][1]) / 2, ports[0][2] - 0.01];   // bout de la gaine
    const Rb = 0.36, c1 = [s1[0] + Rb, s1[1]], c2 = [c1[0], F[1] - Rb];
    const arc = (c, a0, a1) => Array.from({ length: 5 }, (_, k) => { const a = ((a0 + ((a1 - a0) * k) / 4) * Math.PI) / 180; return [c[0] + Rb * Math.cos(a), c[1] + Rb * Math.sin(a)]; });
    const boucle = [...arc(c1, 180, 360).slice(1), ...arc(c2, 0, 90)];
    // (de la plaque vers le bloc, la boucle passe de z = −0,31 à z = −0,70, comme en transport, surtout dans le bas)
    const zt = (t) => s1[2] + (F[2] - s1[2]) * THREE.MathUtils.smoothstep(t, 0.1, 0.6);
    const pts = [s0, s1, ...boucle.map(([x, y], k) => [x, y, zt((k + 1) / (boucle.length + 1))]), [F[0] + 0.1, F[1], F[2]], F];
    const axe = adoucir(pts, 0.036);
    g.add(U.boyau(api, 'gaine du swivel (spiralée)', axe, 0.03, { gaine: 'spirale', raccords: [false, false], brut: true, fourreau: true }));
    // (les deux boyaux sont dessinés entiers : ils partent du swivel, derrière la plaque, et suivent la gaine)
    const dP = Dn('lcouronne', d0), pas = Math.max(1, Math.round(axe.length / 30)), ligne = axe.filter((_, k) => k % pas === 0 || k === axe.length - 1);
    ports.forEach((p, i) => {
      const dz = i * 0.022 - 0.011;
      R(`swivel → YGI rotation du mât ${i + 1}`, priseDe(add(s0, add(mul(dP, -0.328), [0, 0, dz * 2])), dP), priseDe(p, dY), ligne.map((q) => add(q, [0, 0, dz])), 0.009);
    });
  }
}
