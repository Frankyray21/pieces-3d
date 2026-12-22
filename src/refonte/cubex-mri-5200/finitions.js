// Finitions des seules vues d'ensemble de la 5200 et de l'unité 2500 (tour 3) : cordons de soudure du mât, du réservoir et
// de l'actionneur rotatif, boulons des barres de retenue 26 et intérieur sombre des tubes ouverts de la glissière. À part :
// les fonctions F11 et F14 sont aussi celles de la 6200, et les feuilles éclatées gardent le dessin nu.
import { S, THREE, G, T, fondre, conge, M, INCL, PIED } from './outils.js';
import { GL, ACT } from './chassis.js';

const E = 0.016;
/** Cordon léger : une écaille par largeur de cordon, section à cinq pans (S.weld en compte plus de deux fois plus). */
function soud(points, e, ferme = false) {
  const p = points.map((q) => new THREE.Vector3(...q)), c = new THREE.CurvePath(), n = p.length;
  for (let i = 0; i < (ferme ? n : n - 1); i++) c.add(new THREE.LineCurve3(p[i], p[(i + 1) % n]));
  const N = Math.max(4, Math.round(c.getLength() / (e * 0.95))), g = new THREE.TubeGeometry(c, N, e / 2, 5, ferme), P = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    c.getPointAt(i / N, o);
    const k = ferme ? 0.9 + 0.14 * Math.abs(Math.sin(i * 1.15)) : (0.88 + 0.16 * Math.abs(Math.sin(i * 1.15))) * (i % N ? 1 : 0.4);
    for (let j = 0; j <= 5; j++) { const a = i * 6 + j; v.fromBufferAttribute(P, a).sub(o).multiplyScalar(k).add(o); P.setXYZ(a, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); g.userData.edgeAngle = 75;
  return S.mesh ? S.mesh(g, 'red') : new THREE.Mesh(g, S.box(0.01, 0.01, 0.01, 'red').material);
}
const rond = (R, e, axe = 'y') => { const n = Math.max(12, Math.min(40, Math.round((6.283 * R) / (e * 1.2)))); return soud(Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, x = Math.cos(a) * R, y = Math.sin(a) * R; return axe === 'x' ? [0, x, y] : axe === 'z' ? [x, y, 0] : [x, 0, y]; }), e, true); };
const poser = (racine, ref, ...o) => { const p = racine.children.find((x) => x.userData.partRef === String(ref)); if (p) p.add(...fondre(...o).children); return p; };
const pente = (o) => T(G(o), [GL.A[0], GL.A[1], 0], [0, 0, GL.a]);

/** Paroi intérieure d'un tube ouvert, vue de dedans sur la profondeur L ; s : côté ouvert. */
function dedans(w, L, s) {
  const g = new THREE.BoxGeometry(w, w, L), ouvert = s > 0 ? 4 : 5, ix = [];
  for (let f = 0; f < 6; f++) if (f !== ouvert) for (let k = 0; k < 6; k += 3) { const q = f * 6 + k; ix.push(g.index.getX(q), g.index.getX(q + 2), g.index.getX(q + 1)); }
  g.setIndex(ix); const N = g.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1;
  g.translate(0, 0, (-s * L) / 2); g.clearGroups();
  return new THREE.Mesh(g, M.fondTube);
}

/** F08 : glissière boulonnée, tubes ouverts, cordons de l'actionneur (à poser avant de basculer la pièce 15). */
export function finirChassis(f8) {
  const rails = G(), nb = [-0.79, -0.61, -0.41, -0.2, 0, 0.2, 0.4, 0.6, 0.78];
  for (const u of [0, GL.e]) for (const [z, s] of [[-0.8432, -1], [0.8332, 1]]) rails.add(T(dedans(0.0884, 0.16, s), [u, 0, z - s * 0.0025]));
  poser(f8, 4, pente(rails));
  const tete = G(T(S.cyl(0.0172, 0.0026, 'zinc', { seg: 12 }), [0, 0.0013, 0]), S.lathe([[0.0124, 0.0026], [0.0124, 0.0106], [0.0107, 0.012], [0, 0.012]], 'zinc', { seg: 6 }));
  poser(f8, 26, ...[-0.0185, GL.e + 0.0185].flatMap((u) => nb.map((z) => pente(T(tete.clone(), [u, 0.0897, z - 0.005], [0, z * 7, 0])))));
  // actionneur : tubes de crémaillère sur le corps et sous les têtes, tourillons, arêtes du corps
  const [x, y] = ACT, a = G();
  for (const h of [1, -1]) {
    for (const z of [-0.078, 0.062]) a.add(T(rond(0.0615, E), [x - 0.025, y + h * 0.174, z]), T(rond(0.0615, 0.01), [x - 0.025, y + h * 0.473, z]));
    a.add(soud([[x - 0.1, y + h * 0.143, -0.146], [x - 0.1, y + h * 0.143, 0.13]], E), soud([[x - 0.098, y + h * 0.143, 0.133], [x + 0.052, y + h * 0.143, 0.133]], E), soud([[x - 0.098, y + h * 0.143, -0.149], [x + 0.052, y + h * 0.143, -0.149]], E));
  }
  for (const z of [0.1635, -0.1795]) a.add(T(rond(0.0465, E, 'z'), [x, y, z]));
  a.add(T(rond(0.109, 0.01, 'x'), [x - 0.126, y, -0.008]));
  poser(f8, 15, T(a, PIED, [0, 0, INCL]));
  return f8;
}

/** F14 : cordons du corps de mât (âmes et ailes par bouts, traverses, tête, pied). */
export function finirMat(f14) {
  const corps = f14.children.find((o) => o.userData.partRef === '4');
  if (!corps) return f14;
  const g = G();
  for (const s of [1, -1]) {
    for (let y = 0.7, i = 0; y < 3.0; y += 0.262, i++) { const l = 0.085 + 0.018 * Math.sin(i * 2.1 + s); g.add(soud([[-0.1955, y, s * 0.2445], [-0.1955, y + l, s * 0.2445]], E), soud([[0.0345, y + 0.07, s * 0.2445], [0.0345, y + 0.07 + l, s * 0.2445]], E)); }
    for (const [y0, y1] of [[0.49, 0.88], [1.5, 1.64], [2.26, 2.4]]) for (const y of [y0 - 0.001, y1 + 0.001]) g.add(soud([[-0.165, y, s * 0.2285], [-0.08, y, s * 0.2285]], 0.011));
    for (const [y0, y1] of [[0.495, 0.875], [1.505, 1.635], [2.265, 2.395]]) g.add(soud([[-0.1755, y0, s * 0.229], [-0.1755, y1, s * 0.229]], 0.012));
    g.add(soud([[-0.12, 3.099, s * 0.229], [0.03, 3.099, s * 0.229]], E), soud([[-0.19, 0.0265, s * 0.2445], [0.03, 0.0265, s * 0.2445]], E), soud([[-0.19, 0.3385, s * 0.2445], [0.03, 0.3385, s * 0.2445]], E));
  }
  poser(corps, 'M', g);
  return f14;
}

/** F11 : joints de la cuve (flancs, pan incliné, tubes et plats soudés). */
export function finirCuve(f11) {
  const g = G(), pts = conge([[-1.822, 1.576], [-1.503, 0.872, 0.02], [-1.503, 0.824]], 0, 4);
  for (const z of [0.4855, -0.4985]) g.add(soud(pts.map(([x, y]) => [x + 0.001, y, z]), E), soud([[-2.353, 0.9, z], [-2.353, 1.55, z]], E));
  for (const y of [0.93, 1.47]) for (const s of [1, -1]) g.add(soud([[-2.34, y + s * 0.0285, 0.4945], [-1.984, y + s * 0.0285, 0.4945]], 0.009));
  for (const x of [-2.335, -1.845]) g.add(soud([[x - 0.036, 1.452, -0.5075], [x + 0.036, 1.452, -0.5075], [x + 0.036, 1.528, -0.5075], [x - 0.036, 1.528, -0.5075], [x - 0.036, 1.452, -0.5075]], 0.011));
  for (const [x, y, r] of [[-1.955, 0.937, 0.036], [-1.79, 0.937, 0.036], [-1.6, 1.06, 0.022], [-1.84, 1.1, 0.026], [-1.865, 1.22, 0.022]]) g.add(T(rond(r + 0.001, 0.009, 'z'), [x, y, 0.4965]));
  poser(f11, 36, g);
  return f11;
}
