// Raccordements de la vue générale (F04) : réservoir d'air (modèle SolidWorks CUBEX5200 REF),
// boyaux hydrauliques entre les pièces du manuel et câble de la console.
//
// Repère F04 : X vers l'avant (mât), Y vers le haut, +Z côté console. Les extrémités des
// boyaux sont les orifices des pièces telles que posées dans F04 (sondées sur le modèle
// assemblé) ; les points intermédiaires sont calculés par une recherche de trajet dans
// l'encombrement de la machine (aucun boyau ne traverse une pièce), voir raccords-trajets.js.
import * as THREE from 'three';
import { KIT } from './tank.js';
import { TRAJETS } from './raccords-trajets.js';

const { V3, toAxis, xf, aim, box, cyl, ring, revolve, hex, bag, bolt } = KIT;

// ------------------------------------------------------------------ boyaux

/**
 * Boyau souple à embouts sertis : six-pans et douille à chaque bout (orifice a, sortie da ;
 * orifice b, sortie db), âme passant par les points du trajet.
 */
export function flex(B, a, da, b, db, mid, r, { cover = '~hose', fit = 'steel', ends = [true, true], k = 1.5 } = {}) {
  const A = V3(a), Bp = V3(b), dA = V3(da).normalize(), dB = V3(db).normalize();
  const { Ln, Lf, lead } = embout(r, k);
  const at = (P, d, s) => P.clone().addScaledVector(d, s);
  // Sans embout (prolongement d'un boyau existant), l'âme part de l'orifice même.
  const pts = [ends[0] ? at(A, dA, Ln + Lf * 0.9) : A.clone(), at(A, dA, lead), ...mid.map(V3), at(Bp, dB, lead), ends[1] ? at(Bp, dB, Ln + Lf * 0.9) : Bp.clone()];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = curve.getLength();
  B.soft(cover, new THREE.TubeGeometry(curve, Math.max(16, Math.min(200, Math.round(L / 0.012))), r, 12, false));
  const rf = r * 1.32;
  [[A, dA], [Bp, dB]].forEach(([P, d], i) => {
    if (!ends[i]) return;
    B.add(fit, aim(hex(r * 2.6, Ln), at(P, d, Ln / 2), d));
    B.add(fit, aim(revolve([[0, 0], [rf * 0.92, 0], [rf, Lf * 0.06], [rf, Lf * 0.3], [rf * 0.94, Lf * 0.36], [rf, Lf * 0.42],
      [rf, Lf * 0.58], [rf * 0.94, Lf * 0.64], [rf, Lf * 0.7], [rf, Lf * 0.94], [r * 1.04, Lf], [0, Lf]], 14), at(P, d, Ln), d));
  });
  return curve;
}

/** Longueurs d'un embout serti de boyau de rayon r : six-pans, douille, sortie droite (trajet). */
export function embout(r, k = 1.5) {
  const Ln = r * 1.3, Lf = r * 3.2;
  return { Ln, Lf, lead: Ln + Lf + r * k };
}

// ------------------------------------------------------------------ réservoir d'air

// Réservoir d'air horizontal du côté -Z, à hauteur du toit, comme au modèle SolidWorks
// CUBEX5200 REF (corps de 0,96 m, Ø 0,17 m, de x = -0,98 à -0,02, axe à z = -0,76).
export const RA = { x0: -0.98, x1: -0.02, y: 1.66, z: -0.76, r: 0.085, tete: 0.055 };
// Longeron -Z du toit F13 (dans F04) : axe à z = -0,625, dessous à y = 1,775.
const LONG = { z: -0.625, ys: 1.775, e: 0.025 };

export function reservoirAir() {
  const B = bag();
  const { x0, x1, y, z, r, tete } = RA;
  // Virole et fonds bombés (tôle rouge), cordons circulaires.
  const prof = [[0, -tete]];
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push([r * Math.sin(a), -tete * Math.cos(a)]); }
  const L = x1 - x0 - 2 * tete;
  const corps = [[0, x0], ...prof.map(([rr, h]) => [rr, x0 + tete + h]), [r, x1 - tete], ...prof.slice().reverse().map(([rr, h]) => [rr, x1 - tete - h]), [0, x1]];
  B.add('red', xf(toAxis(revolve(corps.map(([rr, yy]) => [rr, yy]), 40), 'x'), [0, y, z]));
  void L;
  for (const x of [x0 + tete, x1 - tete]) B.add('red', xf(toAxis(ring(r + 0.003, r - 0.002, 0.008, 40), 'x'), [x, y, z]));
  // Étriers de suspension : bras soudés sous le longeron du toit, étriers en U autour de la virole.
  for (const x of [-0.78, -0.22]) {
    const ya = LONG.ys - 0.006, za0 = LONG.z + 0.01, za1 = z - r - 0.04;
    B.add('red', xf(box(0.07, 0.012, za0 - za1, 0.002), [x, ya, (za0 + za1) / 2]));
    // Gousset sous le bras, contre le longeron
    B.add('red', xf(box(0.008, 0.05, 0.06, 0.002), [x, ya - 0.031, LONG.z - 0.055]));
    // Selle (berceau) et étrier : demi-collier sous la virole, tiges filetées jusqu'au bras.
    const strap = new THREE.TorusGeometry(r + 0.006, 0.006, 6, 28, Math.PI);
    strap.rotateZ(Math.PI).rotateY(Math.PI / 2);
    B.add('steel', xf(strap, [x, y, z]));
    for (const s of [-1, 1]) {
      const zs = z + s * (r + 0.006);
      B.add('steel', xf(cyl(0.006, ya - y + 0.012, { seg: 10 }), [x, (ya + y - 0.012) / 2, zs]));
      B.add('steel', xf(hex(0.018, 0.009), [x, ya + 0.0105, zs]));
      B.add('steel', xf(hex(0.018, 0.009), [x, ya - 0.0105, zs]));
    }
  }
  // Orifice d'entrée (bossage + bouchon) en haut à l'arrière, soupape de sûreté en haut à l'avant.
  B.add('red', xf(cyl(0.022, 0.03, { seg: 18 }), [x0 + 0.16, y + r - 0.004, z]));
  B.add('steel', xf(hex(0.034, 0.016), [x0 + 0.16, y + r + 0.019, z]));
  B.add('red', xf(cyl(0.018, 0.026, { seg: 18 }), [x1 - 0.2, y + r - 0.006, z]));
  B.add('brass', xf(hex(0.03, 0.014), [x1 - 0.2, y + r + 0.014, z]));
  B.add('brass', xf(revolve([[0, 0], [0.014, 0], [0.014, 0.03], [0.018, 0.034], [0.018, 0.042], [0.008, 0.05], [0, 0.05]], 18), [x1 - 0.2, y + r + 0.021, z]));
  B.add('steel', xf(toAxis(ring(0.012, 0.009, 0.003, 14), 'z'), [x1 - 0.2, y + r + 0.06, z]));
  B.add('steel', xf(cyl(0.0025, 0.012, { seg: 6 }), [x1 - 0.2, y + r + 0.052, z]));
  // Manomètre sur le fond avant (raccord, boîtier, cadran).
  const xm = x1 + 0.004;
  B.add('brass', xf(toAxis(hex(0.022, 0.012), 'x'), [xm + 0.006, y + 0.02, z]));
  B.add('brass', xf(toAxis(cyl(0.006, 0.03, { seg: 10 }), 'x'), [xm + 0.025, y + 0.02, z]));
  B.add('chrome', xf(toAxis(cyl(0.032, 0.026, { seg: 28 }), 'x'), [xm + 0.052, y + 0.02, z]));
  B.add('white', xf(toAxis(cyl(0.028, 0.002, { seg: 28 }), 'x'), [xm + 0.066, y + 0.02, z]));
  B.add('black', xf(box(0.0008, 0.024, 0.003), [xm + 0.0675, y + 0.026, z + 0.004], [0.6, 0, 0]));
  B.add('glass', xf(toAxis(cyl(0.028, 0.0015, { seg: 28 }), 'x'), [xm + 0.068, y + 0.02, z]));
  // Purge : mamelon et vanne quart de tour sous la virole.
  const xp = (x0 + x1) / 2;
  B.add('red', xf(cyl(0.016, 0.02, { seg: 16 }), [xp, y - r + 0.004, z]));
  B.add('brass', xf(hex(0.024, 0.012), [xp, y - r - 0.012, z]));
  B.add('brass', xf(cyl(0.012, 0.03, { seg: 14 }), [xp, y - r - 0.033, z]));
  B.add('brass', xf(box(0.026, 0.024, 0.026, 0.004), [xp, y - r - 0.06, z]));
  B.add('safety', xf(box(0.07, 0.006, 0.012, 0.002), [xp + 0.03, y - r - 0.052, z]));
  B.add('brass', xf(cyl(0.008, 0.02, { seg: 12 }), [xp, y - r - 0.082, z]));
  return B.group();
}

// ------------------------------------------------------------------ boyaux de raccordement

/**
 * 9 — Boyaux de raccordement et câble de la console : un tracé par entrée de TRAJETS.
 * tracer : fonction de tracé (flex, ou flexReel de cubex5200-2500/boyau-reel.js) ; plus(B) : boyaux ajoutés au même sac.
 */
export function boyaux(tracer = flex, plus = null) {
  const B = bag();
  for (const t of TRAJETS) {
    if (t.cable) {
      tracer(B, t.a, t.da, t.b, t.db, t.mid, t.r, { cover: 'rubber', fit: 'darkSteel', ends: t.ends, k: t.k });
      prise(B, t.b, t.db);
    } else {
      tracer(B, t.a, t.da, t.b, t.db, t.mid, t.r, { ends: t.ends || [true, true], k: t.k });
    }
  }
  plus?.(B);
  return B.group();
}

/** Prise de câble à bride carrée (4 vis) sur une face de normale n, au point p. */
export function prise(B, p, n) {
  const N = V3(n).normalize(), P = V3(p);
  const U = Math.abs(N.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const R = new THREE.Vector3().crossVectors(U, N).normalize(), W = new THREE.Vector3().crossVectors(N, R);
  B.add('darkSteel', aim(box(0.05, 0.004, 0.05, 0.002), P.clone().addScaledVector(N, 0.002), N));
  B.add('darkSteel', aim(cyl(0.016, 0.012, { seg: 18 }), P.clone().addScaledVector(N, 0.01), N));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    B.add('steel', aim(cyl(0.003, 0.003, { seg: 8 }), P.clone().addScaledVector(R, a * 0.019).addScaledVector(W, b * 0.019).addScaledVector(N, 0.0055), N));
  }
}
