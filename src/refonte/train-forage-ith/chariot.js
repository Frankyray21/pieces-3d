// Chariot à marteau (photo F02) : diable tubulaire rouge, traverses cintrées, berceau et ses pattes, chaîne à maillons.
// Ici tout est en MÈTRES, Y vers le haut ; marteau debout à l'origine, dossier vers -Z.
import { THREE, relief, tour, angles, piece, M, PI, TAU } from './commun.js';
import * as S from '../../viewer/shapes.js';

const V = (p) => new THREE.Vector3(...p);
/** Tube plié : points de la ligne brisée, rayon de tube r, rayon de pliage rc. */
function tuyau(pts, r, rc, m, { rad = 16, bouts = true } = {}) {
  const l = pts.map(V), d = [l[0]];
  for (let i = 1; i + 1 < l.length; i++) {
    const u = l[i - 1].clone().sub(l[i]), v = l[i + 1].clone().sub(l[i]), k = Math.min(rc, u.length() * 0.48, v.length() * 0.48); u.setLength(k); v.setLength(k);
    for (let j = 0; j <= 8; j++) { const t = j / 8, w = 1 - t; d.push(l[i].clone().addScaledVector(u, w * w).addScaledVector(v, t * t)); }
  }
  d.push(l.at(-1));
  const c = new THREE.Curve(), n = d.length - 1; c.getPoint = (t, o = new THREE.Vector3()) => { const u = t * n, i = Math.min(n - 1, Math.floor(u)); return o.lerpVectors(d[i], d[i + 1], u - i); }; c.getPointAt = c.getPoint;
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, n, r, rad, false), M(m)));
  if (bouts) for (const [p, q] of [[d[0], d[1]], [d[n], d[n - 1]]]) { const f = new THREE.Mesh(new THREE.CircleGeometry(r, rad), M(m)); f.position.copy(p); f.lookAt(p.clone().multiplyScalar(2).sub(q)); g.add(f); }
  return g;
}
const cintre = (y, x, z, f, r = 0.0095) => { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 8 - 1; p.push([t * x, y, z - f * (1 - t * t)]); } return tuyau(p, r, 0.004, 'rouge', { rad: 14 }); };
/** Cordon de soudure autour d'un tube arrivant sur un autre. */
const cordon = (p, axe, r) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0028, 7, 22), M('rouge')); t.position.set(...p); if (axe === 'x') t.rotation.y = PI / 2; else if (axe === 'y') t.rotation.x = PI / 2; return t; };

const ZD = -0.108, XM = 0.165, YE = 0.127, ZE = -0.195, YC = 0.735, POINTE = [XM + 0.012, 1.15, -0.188];
const COURBE = [[XM, 0.16, ZD], [XM, 1.0, ZD], POINTE];
export const cadre = () => piece('cadre', () => {
  const o = [];
  for (const s of [-1, 1]) {
    o.push(tuyau([[s * 0.135, 0.008, ZD], [s * 0.135, 0.05, ZD], ...COURBE.map(([x, y, z]) => [s * x, y, z])], 0.0127, 0.06, 'rouge', { rad: 20 }));
    // support d'essieu : gousset de tôle, et jambe de force
    const f = new THREE.Shape([[0.006, 0.035], [0.02, -0.06], [-ZE + ZD + 0.022, -0.022], [-ZE + ZD + 0.022, 0.018], [0.03, 0.2], [0.006, 0.2]].map(([z, y]) => new THREE.Vector2(z, y)));
    const t = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.006, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1 }), M('rouge'));
    t.rotation.y = PI / 2; t.position.set(s * 0.158 - 0.003, YE, ZD); o.push(t);
    o.push(S.cyl(0.0165, 0.03, M('rouge'), { axis: 'x', pos: [s * 0.168, YE, ZE] }));
    // joues du pied
    const j = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.11, 0], [0.095, 0.012], [0.02, 0.055], [0, 0.06]].map((p) => new THREE.Vector2(...p))), { depth: 0.005, bevelEnabled: false }), M('rouge'));
    j.rotation.y = -PI / 2; j.position.set(s * 0.1475 + 0.0025, 0.006, ZD + 0.004); o.push(j);
    for (const [y, x] of [[0.905, XM], [YC, XM], [0.545, XM], [0.33, XM]]) o.push(cordon([s * (x - 0.0125), y, ZD], 'x', 0.0102));
    o.push(cordon([s * 0.135, 0.009, ZD], 'y', 0.0135));
  }
  o.push(S.box(0.3, 0.006, 0.21, M('rouge'), { r: 0.002, pos: [0, 0.003, -0.003] }));
  o.push(cintre(0.905, XM, ZD, 0.03), cintre(0.545, XM, ZD, 0.022), cintre(0.33, XM, ZD, 0));
  o.push(tuyau([[-XM, YC, ZD], [XM, YC, ZD]], 0.0095, 0.01, 'rouge'));
  // berceau : fer plat cintré derrière le marteau, une patte percée de chaque côté pour la chaîne
  const e = 0.006, h = 0.045, bas = [], R = 0.0755;
  for (let i = 0; i <= 28; i++) { const a = PI + (i * PI) / 28; bas.push([R * 1.04 * Math.cos(a), R * Math.sin(a) - 0.012]); }
  const ligne = [[-0.118, 0.03], [-0.0795, 0.02], ...bas, [0.0795, 0.02], [0.118, 0.03]];
  const ext = ligne.map((p, i) => { const q = ligne[Math.max(0, i - 1)], r = ligne[Math.min(ligne.length - 1, i + 1)], dx = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dx, dz); return [p[0] + (dz / l) * e * -1, p[1] + (dx / l) * e * -1 * -1]; });
  const forme = new THREE.Shape([...ligne, ...ext.reverse()].map(([x, z]) => new THREE.Vector2(x, z)));
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: h, bevelEnabled: true, bevelSize: 0.0007, bevelThickness: 0.0007, bevelSegments: 1 }), M('rouge'));
  b.rotation.x = PI / 2; b.position.y = YC + h / 2; b.geometry.userData.lisse = true; o.push(b);
  o.push(S.box(0.03, 0.03, 0.022, M('rouge'), { r: 0.002, pos: [0, YC, ZD + 0.012] }));
  o.push(S.cyl(0.0085, 0.555, M('essieu'), { axis: 'x', pos: [0, YE, ZE], seg: 24 }));
  return o;
}, { debout: false, echelle: 1, graisse: 0.15 });

/** Roue à pneu plein Ø 10 po, à crampons d'épaulement ; jante emboutie rouge, moyeu et écrou d'acier. */
export const roue = (s) => {
  const g = piece('roue', () => {
    const R = 0.127, w = 0.029, cr = (r0, r1) => (a) => (Math.sin(a * 34) > 0 ? r0 : r1), A = angles(8, Array.from({ length: 34 }, (_, k) => [0.02, 0.48, 0.52, 0.98].map((f) => ((k + f) * TAU) / 34)).flat());
    const pneu = relief([[-0.02, 0.078], [-w * 0.93, 0.086], [-w, 0.1], [-w * 0.96, 0.113], [-w * 0.86, cr(R - 0.0025, R - 0.009)], [-0.014, cr(R - 0.0008, R - 0.005)], [-0.0125, R - 0.0045], [-0.0095, R - 0.0045], [-0.0085, R], [-0.0018, R], [-0.0012, R - 0.004], [0.0012, R - 0.004], [0.0018, R], [0.0085, R], [0.0095, R - 0.0045], [0.0125, R - 0.0045], [0.014, cr(R - 0.0008, R - 0.005)], [w * 0.86, cr(R - 0.0025, R - 0.009)], [w * 0.96, 0.113], [w, 0.1], [w * 0.93, 0.086], [0.02, 0.078]], A, 'pneuChariot', { vif: 0.7 });
    const jante = [-1, 1].map((k) => { const t = tour([[0.004, 0.018], [0.005, 0.03], [0.004, 0.042], [0.006, 0.052], [0.015, 0.062], [0.0175, 0.07], [0.022, 0.0745], [0.0225, 0.08], [0.02, 0.0805], [0.0, 0.079]].map(([x, r]) => [-x, r]), M('rouge'), { seg: 56 }); if (k > 0) t.rotation.y = PI; return t; });
    return [pneu, ...jante, S.cyl(0.0185, 0.05, M('essieu'), { axis: 'x', seg: 36 }), S.cyl(0.0135, 0.056, M('essieu'), { axis: 'x', seg: 6 })];
  }, { debout: false, echelle: 1 });
  g.position.set(s * 0.25, YE, ZE);
  return g;
};
export const poignee = (s) => piece(`poignee|${s}`, () => {
  const a = V([XM, 1.0, ZD]), b = V(POINTE), u = b.clone().sub(a).normalize(), L = 0.115, pr = [[0, 0.0129], [0, 0.0155], [0.002, 0.0172], [0.006, 0.0172], [0.008, 0.0158]];
  for (let x = 0.014; x < L - 0.012; x += 0.0095) pr.push([x, 0.0158], [x + 0.0015, 0.0168], [x + 0.0055, 0.0168], [x + 0.007, 0.0158]);
  pr.push([L - 0.004, 0.016], [L, 0.013], [L + 0.002, 0.007], [L + 0.0025, 0]);
  const g = new THREE.Group(); g.add(tour(pr, M('gaine'), { seg: 32 }));
  g.quaternion.setFromUnitVectors(V([1, 0, 0]), V([s * u.x, u.y, u.z])); g.position.copy(b).addScaledVector(u, 0.003 - L); g.position.x *= s;
  return g;
}, { debout: false, echelle: 1 });

/** Vraie chaîne : maillons de fil de 6 mm, chacun tourné d'un quart de tour, enfilés les uns dans les autres. */
export const chaine = () => piece('chaine', () => {
  const f = 0.003, P = 0.0185, lg = P / 2 - 0.0035 + f, ra = 0.0068, d = [], c = new THREE.Curve();
  for (let i = 0; i < 10; i++) d.push([lg + ra * Math.sin((i * PI) / 9) - 0.0008, ra * Math.cos((i * PI) / 9)]);
  for (let i = 0; i < 10; i++) d.push([-lg - ra * Math.sin((i * PI) / 9) + 0.0008, -ra * Math.cos((i * PI) / 9)]);
  const n = d.length; c.getPoint = (t, o = new THREE.Vector3()) => { const u = (t % 1) * n, i = Math.floor(u) % n, k = u - Math.floor(u), p = d[i], q = d[(i + 1) % n]; return o.set(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 0); }; c.getPointAt = c.getPoint;
  const m = new THREE.TubeGeometry(c, n, f, 9, true), out = [];
  const pose = (chemin, longueur, debut = 0) => {
    const nb = Math.round(longueur / P);
    for (let i = 0; i < nb; i++) {
      const a = chemin(i / nb), b = chemin((i + 1) / nb), x = b.clone().sub(a).normalize(), h = Math.abs(x.y) > 0.9 ? V([0, 0, 1]) : V([0, 1, 0]);
      let z = x.clone().cross(h).normalize(); const y = z.clone().cross(x), q = (i + debut) % 2 ? PI / 4 : -PI / 4;
      z = z.multiplyScalar(Math.cos(q)).addScaledVector(y, Math.sin(q)).normalize();
      const o = new THREE.Mesh(m, M('rouge')); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); o.position.copy(a).add(b).multiplyScalar(0.5); out.push(o);
    }
  };
  // d'une patte à l'autre, devant le marteau, puis le bout qui pend à droite
  const arc = (t) => { const a = PI * (1 - t); return V([0.112 * Math.cos(a), YC - 0.012 - 0.062 * Math.sin(a) ** 1.4, 0.04 + 0.062 * Math.sin(a)]); };
  let L = 0; for (let i = 0; i < 200; i++) L += arc(i / 200).distanceTo(arc((i + 1) / 200));
  // points également espacés
  const T = [0]; for (let i = 1; i <= 400; i++) T.push(T[i - 1] + arc((i - 1) / 400).distanceTo(arc(i / 400)));
  const egal = (t) => { const s = t * T[400]; let i = 1; while (i < 400 && T[i] < s) i++; return arc((i - 1 + (s - T[i - 1]) / (T[i] - T[i - 1])) / 400); };
  pose(egal, L);
  pose((t) => V([0.116 + 0.006 * Math.sin(t * 3), YC - 0.006 - t * 0.185, 0.046 + 0.003 * Math.sin(t * 5)]), 0.185, 1);
  // crochets passés dans les pattes
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0032, 10, 28), M('rouge')); o.position.set(s * 0.1135, YC - 0.004, 0.034); o.rotation.set(0.2, s * 0.5 + PI / 2, 0); out.push(o); }
  return out;
}, { debout: false, echelle: 1 });
