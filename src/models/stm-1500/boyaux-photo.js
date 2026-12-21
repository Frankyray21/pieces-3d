// Boyaux de la tête d'une STM-1500 réelle au mât horizontal, vus sur les photos des unités 2873 (60918, 60909) et 2884
// (60900 à 60902). Même montage sur les deux machines :
//   - les boyaux du moteur partent vers l'arrière, se replient par-dessus le bord +Z de la poutre et reviennent vers
//     l'avant, serrés dans une gaine spiralée (ruban de plastique gris foncé), couchés sur le support d'avance contre
//     le flanc de la poutre, jusqu'à une plaque à raccords au bout avant du support ; de là ils retombent au plancher en
//     éventail et filent vers l'arrière, puis vers la console ;
//   - deux boyaux jaunes (eau) partent des deux embouts du refroidisseur de la tête, passent devant le flanc +Z et pendent
//     jusqu'au plancher, où leur mou est lové.
// Raccords connus (manuel, page 2.2 et 2.3) : coudes A et B du moteur, drain du moteur, ouverture du mandrin, embouts du
// refroidisseur. Les autres boyaux du faisceau, dont le raccord ne se lit pas, ne sont pas montrés.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { HEAD_PORTS, MECA } from './drill.js';
import { HEAD_PORT_N, SPY, COOL } from './head.js';
import { BEAM } from './layout.js';
import { pointPose } from './pose.js';

const HX = MECA.headX, HB = MECA.axisY - SPY; // milieu de la tête et sa face d'appui (repère du mât au repos)
const R_ROT = 0.022, R_PETIT = 0.011, R_EAU = 0.0175;
const FL = 0.025; // garde des tracés au sol (le routeur les couche ensuite)
const DRAIN = [HX - 0.623, HB + 0.425, 0.35], MANDRIN = [HX - 0.286, HB + 0.426, 0];
// Place des quatre boyaux dans le faisceau (dy, dz) : les deux de rotation côte à côte, les petits dans leurs creux.
const RANG = [[0, -0.0235], [0, 0.0235], [0.0275, 0], [-0.0275, 0]];
const R_GAINE = 0.05;
// Le faisceau repose sur la patte de la poutre (x 0,35, dessus à 0,872) puis sur les vis des plats du support (0,784).
const ligne = (x) => {
  const f = (a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  return { y: 0.926 - 0.03 * (1 - f(-1, 0.1)) - 0.086 * f(0.38, 0.86), z: 0.415 - 0.043 * f(0.45, 0.85) };
};

/**
 * Tracés du faisceau (points du sol vers le raccord ; repère de la foreuse, mât horizontal). o :
 *   repli   : abscisse du repli par-dessus le bord de la poutre (m) ; dessus : le faisceau se couche d'abord sur la poutre ;
 *   plaque  : abscisse de la plaque à raccords ; contour : abscisse du passage derrière le traîneau.
 */
export function tracesTete(J, { repli, dessus = false, plaque = 0.98, contour = -2.25 }) {
  const T = (q) => pointPose(J, 'Tete', q).toArray();
  const [nx, ny] = HEAD_PORT_N;
  return [HEAD_PORTS[0], HEAD_PORTS[1], DRAIN, MANDRIN].map((p0, k) => {
    const r = k < 2 ? R_ROT : R_PETIT, fl = FL + r, [dy, dz] = RANG[k];
    const p = T(p0), n = k < 2 ? [nx, ny] : k === 2 ? [-1, 0.15] : [-1, 0.1];
    const fl_ = ligne(repli), y = fl_.y + dy, z = fl_.z + dz, B = ligne(plaque), yp = B.y + dy, zp = B.z + dz;
    const depart = [p, [p[0] + n[0] * 0.06, p[1] + n[1] * 0.06, p[2]], [p[0] + n[0] * 0.16, p[1] + n[1] * 0.16, p[2]]];
    const boucle = [];
    if (dessus) {
      // Couchés sur le longeron +Z de la poutre, puis repli par-dessus son bord.
      const yt = BEAM.top + 0.012 + [r, r, 0.044 + r, 0.044 + r][k], zt = [0.195, 0.24, 0.235, 0.205][k];
      const x0 = Math.min(p[0] - 0.55, p[0] + n[0] * 0.5);
      boucle.push([p[0] - 0.34, p[1] * 0.55 + yt * 0.45 + (k === 3 ? 0.07 : 0), (p[2] + zt) / 2 + 0.02]);
      for (let x = x0; x > repli + 0.12; x -= 0.14) boucle.push([x, yt, zt]);
      boucle.push([repli, yt + 0.02, 0.3 + dz], [repli - 0.1, yt - 0.03, 0.4 + dz], [repli - 0.14, (yt + y) / 2, 0.43 + dz], [repli - 0.08, y + 0.03, 0.4 + dz]);
    } else {
      const xr = repli - 0.035 * (k % 2);
      boucle.push([xr + 0.08, p[1] - 0.03, 0.42 + dz], [xr - 0.06, p[1] - 0.14, 0.47 + dz], [xr - 0.1, (p[1] + y) / 2, 0.48 + dz], [xr - 0.04, y + 0.1, 0.45 + dz]);
    }
    const flanc = [];
    for (let x = repli + 0.12; x < plaque - 0.02; x += 0.12) { const q = ligne(x); flanc.push([x, q.y + dy, q.z + dz]); }
    flanc.push([plaque, yp, zp]);
    // Après la plaque : sortie droite, retombée en éventail, puis retour vers l'arrière au sol.
    const e = 0.075 * [1, 2, 0, 3][k];
    const chute = [[plaque + 0.1, yp - 0.004, zp + 0.005], [plaque + 0.2 + e * 0.3, yp - 0.07, zp + 0.05], [plaque + 0.27 + e * 0.4, yp - 0.27, zp + 0.14 + e * 0.4],
      [plaque + 0.24 + e * 0.4, 0.2, zp + 0.27 + e * 0.6], [plaque + 0.12 + e * 0.3, fl, zp + 0.42 + e]];
    const zs = 0.98 + e, c = contour - 0.05 * k;
    const sol = [[plaque - 0.35, fl, zs + 0.03], [0, fl, zs + 0.06 * Math.sin(k * 2)], [-1.1, fl, zs - 0.05 * k * 0.5], [c, fl, 0.72 + 0.05 * k]];
    sol.push(k < 2 ? [c, fl, -0.75 - 0.06 * k] : [c, fl, -2.3 - 0.13 * (k - 2)]);
    return { pts: [...depart, ...boucle, ...flanc, ...chute, ...sol].reverse(), r };
  });
}

/** Tracé des boyaux de rotation pour vueEnsembleUnite (option rotation.via). */
export const viaRotationGaine = (reglages) => (J, i) => tracesTete(J, reglages)[i].pts;

let RUBAN = null, JAUNE_LIN = null;
const matiereRuban = () => {
  if (!RUBAN) { RUBAN = mat('plastic').clone(); RUBAN.name = 'spirale-ruban'; RUBAN.color.setHex(0x3b3f43); RUBAN.roughness = 0.6; }
  return RUBAN;
};

/** Gaine en ruban de plastique enroulé : tours larges qui se recouvrent (bord en marche d'escalier à chaque tour). */
function gaineRuban(pts, R, pas = 0.046) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = c.getLength(), n = Math.ceil(L / 0.0065), m = 22;
  const F = c.computeFrenetFrames(n, false);
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const C = c.getPointAt(i / n), s = (i / n) * L;
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * Math.PI * 2;
      const t = (((s / pas - j / m) % 1) + 1) % 1; // place dans le tour : 0 au bord recouvrant, 1 au bord recouvert
      const rr = R * (t < 0.1 ? 0.93 + 0.9 * t : 1.02 - 0.09 * (t - 0.1)) * (i === 0 || i === n ? 0.9 : 1);
      const d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a));
      pos.push(C.x + d.x * rr, C.y + d.y * rr, C.z + d.z * rr);
      if (i < n && j < m) { const q = i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, matiereRuban());
  o.userData.noEdges = true;
  return o;
}

/** Milieu des deux boyaux de rotation posés, là où garde(point, rang) est vrai (tronçon continu, un point tous les 6 cm). */
function milieu(rot, garde) {
  const [A, B] = rot.map((t) => t.userData.hose.pts);
  const out = [];
  let j0 = 0;
  for (let i = 0; i < A.length; i += 3) {
    if (!garde(A[i])) { if (out.length) break; continue; }
    let best = 1e9, bj = j0;
    for (let j = out.length ? Math.max(0, j0 - 12) : 0; j < (out.length ? Math.min(B.length, j0 + 24) : B.length); j++) { const d = A[i].distanceToSquared(B[j]); if (d < best) { best = d; bj = j; } }
    j0 = bj;
    out.push(A[i].clone().add(B[bj]).multiplyScalar(0.5));
  }
  return out;
}

/**
 * Ajouts de vueEnsembleUnite : drain et mandrin dans le faisceau, gaine en ruban, plaque à raccords, boyaux jaunes du
 * refroidisseur. reglages : ceux de tracesTete, plus eau : { x (abscisse de la chute par rapport à la tête), lover: [x, z] }.
 */
export function boyauxDeLaTete(reglages) {
  return (api, { J, rot, suivre, finir }) => {
    const { group, at, cyl, box, nut, rod } = api.S;
    const V = (a) => new THREE.Vector3(...a);
    const traces = tracesTete(J, reglages), { repli, plaque = 0.98, dessus } = reglages;
    const objets = [], B = ligne(plaque);
    const bouchon = (t, r, bout = 0) => {
      const P = t.userData.hose.pts, a = P[bout ? P.length - 1 : 0], b = P[bout ? P.length - 4 : 3];
      const u = a.clone().sub(b).normalize();
      const g = group(at(cyl(r * 1.22, 0.05, 'steel', { seg: 18 }), [0, 0.01, 0]), at(nut(r * 2.7, 0.018, 'steel'), [0, 0.04, 0]));
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
      g.position.copy(a);
      return g;
    };
    const petits = [2, 3].map((k) => {
      const t = suivre(traces[k].pts.slice().reverse().map(V), traces[k].r, { mou: 0.7, libre: true });
      Object.assign(t.userData, k === 2 ? { circuit: 'drain-tete', circuitLabel: 'Drain du moteur de la tête (hors manuel)' } : { circuit: 'mandrin', circuitLabel: 'Ouverture du mandrin (hors manuel)' });
      objets.push(bouchon(t, traces[k].r, 1));
      return t;
    });
    // Gaine : tout le flanc (et le repli) ; couché sur la poutre, un second tronçon avant le repli.
    objets.push(gaineRuban(milieu(rot, (q) => { const l = ligne(q.x); return Math.abs(q.y - l.y) < 0.06 && q.x < plaque - 0.09 && q.x > repli && Math.abs(q.z - l.z) < 0.08; }), R_GAINE));
    if (dessus) objets.push(gaineRuban(milieu(rot, (q) => q.y > BEAM.top && q.y < BEAM.top + 0.09 && q.x > repli + 0.03 && q.x < repli + 0.42 && q.z < 0.4), R_GAINE));
    // Plaque à raccords au bout avant du support : tôle debout, deux raccords d'acier par boyau (cloison).
    objets.push(at(box(0.01, 0.2, 0.13, 'darkSteel', { r: 0.002 }), [plaque, B.y + 0.005 - 0.03, B.z]));
    RANG.forEach(([dy, dz], k) => {
      const r = traces[k].r, y = B.y + dy, z = B.z + dz;
      for (const s of [-1, 1]) {
        const x = plaque + s * 0.005, e = k < 2 ? 0 : 0.03;
        objets.push(rod([x, y, z], [x + s * (0.03 + e), y, z], r * 0.85, 'steel', 14));
        objets.push(at(nut(r * 2.05, 0.016, 'steel', { axis: 'x' }), [x + s * (0.022 + e), y, z]));
        objets.push(rod([x + s * (0.03 + e), y, z], [x + s * (0.075 + e), y, z], r + 0.0025, 'zinc', 18));
      }
    });

    // Boyaux jaunes : embouts bas et haut du refroidisseur (repère de la tête), raccord d'acier vers l'avant.
    if (!JAUNE_LIN) JAUNE_LIN = new THREE.Color(0xad8a2c).toArray();
    const { x: xc = 0.62, lover = [-1.9, 1.35], rayon = 0.36 } = reglages.eau || {};
    const jaunes = [COOL.yt, COOL.yb].map((yl, i) => {
      const p = pointPose(J, 'Tete', [HX + COOL.x + 0.035, HB + yl, COOL.z]).toArray();
      objets.push(at(nut(0.036, 0.016, 'steel', { axis: 'x' }), [p[0] + 0.008, p[1], p[2]]), rod(p, [p[0] + 0.075, p[1], p[2]], R_EAU + 0.003, 'zinc', 18));
      const q = [p[0] + 0.03, p[1], p[2]], fl = FL + R_EAU, d = 0.05 * i, X = p[0] + xc - 0.06 * i;
      const pts = [q, [q[0] + 0.1, q[1] + 0.012, q[2] + 0.01], [q[0] + 0.24, q[1] + (i ? -0.01 : 0.03), q[2] + 0.05], [q[0] + 0.42, q[1] - (i ? 0.1 : 0.12), q[2] + 0.12],
        [X, q[1] * 0.55, 0.68 + d], [X + 0.02, 0.32, 0.8 + d], [X - 0.08, 0.1, 0.98 + d], [X - 0.28, fl, 1.2 + d], [X - 0.75, fl, 1.42 + 0.6 * d]];
      // Mou lové : un tour et demi, un peu déplacé d'un boyau à l'autre, puis bout bouché au sol.
      const [lx, lz] = [lover[0] + 0.1 * i, lover[1] + 0.05 * i], n = 26;
      for (let k = 0; k <= n; k++) {
        const a = Math.PI / 2 + (k / n) * Math.PI * (i ? 2.7 : 3.4), R = rayon + 0.05 * i - 0.09 * (k / n) + 0.03 * Math.sin(a * 1.5 + i);
        pts.push([lx + 0.05 * (k / n) + R * Math.cos(a), fl, lz + R * 0.8 * Math.sin(a)]);
      }
      const t = suivre(pts.map(V), R_EAU, { libre: true, soi: true, mou: 0.6 });
      Object.assign(t.userData, { teinte: JAUNE_LIN, saleteTeinte: 1.7, sansHabillage: true, circuit: 'eau', circuitLabel: `Eau : refroidisseur de la tête, embout du ${i ? 'bas' : 'haut'} (hors manuel, autre bout non visible sur les photos)` });
      objets.push(bouchon(t, R_EAU, 1));
      return t;
    });
    finir([...petits, ...jaunes]);
    api.add(group(...petits, ...jaunes, ...objets));
  };
}
