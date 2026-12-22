// F05 chenilles, F06 maillons, F07 moteur de chenille. Cotes : modèle SolidWorks (axes, entraxe, voie) et dessins F05 à F07.
import { S, THREE, M, G, T, P, PI, rad, V, fondre, geoDe, repete, m4, versAxe, rr, arc, conge, tz, tx, ty, bloc, pliage, vis, tourne, soud, tuyau } from './outils.js';

// Tour de chaîne : axes des deux roues, rayon à l'axe des maillons.
export const TR = { xa: -1.178, xb: 0.724, y: 0.362, R: 0.297, zc: 0.69, n: 36, larg: 0.305 };
const LD = TR.xb - TR.xa, TOUR = 2 * LD + 2 * PI * TR.R, PAS = TOUR / TR.n;
/** Point de la fibre des axes à l'abscisse s (départ : bas de la roue folle, vers l'arrière). */
function surTour(s) {
  s = ((s % TOUR) + TOUR) % TOUR;
  const { xa, xb, y, R } = TR, q = PI * R;
  if (s < LD) return [xb - s, y - R];
  s -= LD; if (s < q) { const a = s / R; return [xa - Math.sin(a) * R, y - Math.cos(a) * R]; }
  s -= q; if (s < LD) return [xa + s, y + R - 0.012 * Math.sin((s / LD) * PI * 3) ** 2 * (s > LD * 0.15 && s < LD * 0.85 ? 1 : 0.4)];
  s -= LD; const a = s / R; return [xb + Math.sin(a) * R, y + Math.cos(a) * R];
}
/** Repère de chaque maillon : X le long de la chaîne, Y vers l'extérieur, Z en travers. */
function reperes(z = 0) {
  return Array.from({ length: TR.n }, (_, i) => {
    const a = surTour(i * PAS), b = surTour((i + 1) * PAS);
    const x = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0).normalize();
    const y = new THREE.Vector3(-x.y, x.x, 0); // extérieur du tour
    const zz = new THREE.Vector3().crossVectors(x, y);
    const m = new THREE.Matrix4().makeBasis(x, y, zz);
    m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z);
    return m;
  });
}

// ------------------------------------------------------------ F06 : patins, maillons, axes
const H0 = 0.047;               // dessous du patin au-dessus de l'axe
let GEO = null;
/** Extrusion simple (pièces répétées 72 fois et plus) : arêtes franches, trous à 12 pans. */
function brut(pts, ep, { z = 0, trous = [] } = {}) {
  const f = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const t of trous) {
    const p = Array.isArray(t[0]) ? t : Array.from({ length: 12 }, (_, i) => [t[0] + Math.cos((-i * PI) / 6) * t[2], t[1] + Math.sin((-i * PI) / 6) * t[2]]);
    f.holes.push(new THREE.Path(p.map(([x, y]) => new THREE.Vector2(x, y))));
  }
  const g = S.creaseNormals(new THREE.ExtrudeGeometry(f, { depth: ep, bevelEnabled: false }).translate(0, 0, z - ep / 2));
  return new THREE.Mesh(g, S.box(1, 1, 1, 'steel').material);
}
function geometries() {
  if (GEO) return GEO;
  const p = PAS, w = TR.larg;
  const nerf = (x) => brut([[-0.0125, 0], [-0.0072, 0.027], [-0.0045, 0.03], [0.0045, 0.03], [0.0072, 0.027], [0.0125, 0]].map(([a, b]) => [x + a, b + H0 + 0.0105]).reverse(), w - 0.004);
  const patin = (maitre) => geoDe(
    T(brut([[-p * 0.43, -w / 2], [p * 0.43, -w / 2], [p * 0.43, w / 2], [-p * 0.43, w / 2]], 0.011, { trous: [-0.027, 0.027].map((x) => conge([[x - 0.011, -0.022, 0.011], [x - 0.011, 0.022, 0.011], [x + 0.011, 0.022, 0.011], [x + 0.011, -0.022, 0.011]], 0, 3)) }), [0, H0 + 0.0055, 0], [PI / 2, 0, 0]),
    nerf(-0.055), nerf(0), nerf(0.055),
    // Lèvre avant à trois langues, bord arrière tombé (recouvrement du patin voisin).
    ...[[-w / 2 + 0.04, 0.08], [0, 0.05], [w / 2 - 0.04, 0.08]].map(([z, l]) => brut([[0.05, H0 + 0.011], [0.068, H0 + 0.011], [0.082, H0 + 0.004], [0.09, H0 - 0.01], [0.084, H0 - 0.013], [0.075, H0 - 0.002], [0.064, H0], [0.05, H0]].reverse(), l, { z })),
    brut([[-0.05, H0 + 0.011], [-0.068, H0 + 0.011], [-0.078, H0 + 0.002], [-0.074, H0 - 0.004], [-0.063, H0], [-0.05, H0]], w),
    maitre ? T(S.box(0.02, 0.004, 0.02, 'steel'), [0, H0 - 0.002, 0]) : null,
  );
  // Maillon : contour du dessin F06, deux lumières d'écrou, deux portées ; déjeté d'une épaisseur entre ses deux bouts.
  const h = p / 2;
  const contour = conge([[-h - 0.03, -0.012, 0.014], [-h - 0.012, -0.034, 0.014], [-0.05, -0.036, 0.01], [-0.02, -0.044, 0.02], [0.03, -0.044, 0.02], [0.055, -0.034, 0.01], [h + 0.016, -0.031, 0.014], [h + 0.031, -0.008, 0.014], [h + 0.026, 0.024, 0.012], [h - 0.012, 0.036, 0.01], [0.05, H0, 0.006], [-0.05, H0, 0.006], [-h + 0.008, 0.036, 0.01], [-h - 0.026, 0.026, 0.012]], 0, 3);
  const lum = (x) => conge([[x - 0.0135, -0.014, 0.012], [x + 0.0135, -0.014, 0.012], [x + 0.0135, 0.02, 0.004], [x - 0.0135, 0.02, 0.004]], 0, 3).reverse();
  const deja = (o, s) => { const g = geoDe(o), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + s * (0.5 + Math.max(-1, Math.min(1, a.getX(i) / h)) * 0.5) * 0.019); g.computeVertexNormals(); return g; };
  const maillon = (s) => deja(brut(contour, 0.019, { trous: [[-h, 0, 0.0245], [h, 0, 0.0155], lum(-0.027), lum(0.027)] }), s);
  // Maillon maître : deux demi-maillons à joint denté (F06, rép. 10 à 13).
  const dent = [[0.012, H0], [0.004, 0.026], [0.012, 0.018], [0.002, 0.01], [0.01, 0.002], [0, -0.006], [0.008, -0.014], [-0.002, -0.022], [-0.004, -0.044]];
  const demiB = [...dent, ...conge([[-0.02, -0.044, 0.01], [-0.05, -0.036, 0.01], [-h - 0.012, -0.034, 0.014], [-h - 0.03, -0.012, 0.014], [-h - 0.026, 0.026, 0.012], [-h + 0.008, 0.036, 0.01], [-0.05, H0]], 0, 3)];
  const demiA = [...dent.slice().reverse(), ...conge([[0.05, H0], [h - 0.012, 0.036, 0.01], [h + 0.026, 0.024, 0.012], [h + 0.031, -0.008, 0.014], [h + 0.016, -0.031, 0.014], [0.055, -0.034, 0.01], [0.03, -0.044, 0.01]], 0, 3)];
  const maitreB = (s) => deja(brut(demiB, 0.019, { trous: [[-h, 0, 0.0245]] }), s);
  const maitreA = (s) => deja(brut(demiA, 0.019, { trous: [[h, 0, 0.0155]] }), s);
  GEO = {
    patin: patin(false), patinM: patin(true), maillonD: maillon(1), maillonG: maillon(-1),
    mBD: maitreB(1), mBG: maitreB(-1), mAD: maitreA(1), mAG: maitreA(-1),
    vis: geoDe(tourne([[0, -0.034], [0.0068, -0.034], [0.0068, 0], [0.013, 0], [0.013, 0.004], [0.0095, 0.0075], [0.005, 0.0075], [0.0045, 0.004], [0, 0.004]], 'steel', 'y', undefined, 10)),
    ecrou: geoDe(S.cyl(0.0133, 0.013, 'steel', { seg: 6 })),
    axe: geoDe(tourne([[0, -0.092], [0.012, -0.092], [0.015, -0.089], [0.015, 0.089], [0.012, 0.092], [0, 0.092]], 'steel', 'z', undefined, 12)),
    bague: geoDe(S.shell(0.024, 0.0155, 0.078, 'steel', { axis: 'z', seg: 14 })),
    bouchon: geoDe(tourne([[0, 0], [0.008, 0], [0.0075, 0.003], [0.004, 0.0045], [0, 0.0045]], 'steel', 'z', undefined, 6)),
    joint: new THREE.TorusGeometry(0.0195, 0.0016, 4, 12).toNonIndexed(),
    butee: geoDe(S.ring(0.0225, 0.0158, 0.0024, 'steel', { axis: 'z', seg: 12 })),
  };
  return GEO;
}
/** Un tour de chaîne (zs : une ou deux chenilles). leger : une seule instance par repère. */
export function chaines(api, zs, leger) {
  const g = geometries(), c = M.chenille, L = { leger };
  const std = [], mai = [], pin = [];
  for (const z of zs) reperes(z).forEach((m, i) => { (i === 24 ? mai : std).push(m); pin.push(m.clone().multiply(new THREE.Matrix4().makeTranslation(-PAS / 2, 0, 0))); });
  const de = (ms, pts) => ms.flatMap((m) => pts.map((p) => m.clone().multiply(Array.isArray(p) ? m4(p) : p)));
  // Éclaté : le patin part vers l'extérieur, les vis encore plus loin.
  const ext = (ms, k) => (i) => { const e = ms[Math.floor(i / (k[1] || 1))].elements; return [e[4] * k[0], e[5] * k[0], e[6] * k[0]]; };
  const trousV = [[-0.027, H0 + 0.011, -0.052], [0.027, H0 + 0.011, -0.052], [-0.027, H0 + 0.011, 0.052], [0.027, H0 + 0.011, 0.052]];
  const trousE = trousV.map(([x, , z]) => [x, 0.029, z * 0.98]);
  const ecl = (k, n = 1, dz = 0) => (i) => { const e = [...std, ...mai][Math.min(Math.floor(i / n), std.length - 1)].elements; return [e[4] * k, e[5] * k, dz]; };
  repete(api, 1, g.patin, c, std, ext(std, [0.16]), L);
  repete(api, 2, g.vis, 'darkSteel', de(std, trousV), ext(std, [0.24, 4]), L);
  repete(api, 3, g.patinM, c, mai, ext(mai, [0.16]), L);
  repete(api, 4, g.vis, 'darkSteel', de(mai, trousV), ext(mai, [0.24, 4]), L);
  // Pièces de rechange posées à côté des chaînes : le manuel compte 75 axes et 74 bagues pour 72 joints.
  const reste = leger ? [] : [0, 1, 2].map((i) => m4([0.15 + i * 0.09, -0.02 + 0.016, 0], [0, 0, 0]));
  const resteB = leger ? [] : [0, 1].map((i) => m4([-0.12 - i * 0.09, -0.02 + 0.025, 0]));
  const zi = (d) => (i) => { const p = ext(pin, [0.0])(Math.min(i, pin.length - 1)); return [p[0], p[1], d]; };
  repete(api, 5, g.axe, c, [...pin, ...reste], zi(0.26), L);
  repete(api, 6, g.bague, c, [...pin, ...resteB], [0, 0, 0], L);
  const pose = (z) => [m4([0, 0, z])];
  repete(api, 7, g.maillonD, c, de(std, pose(0.046)), [0, 0, 0.1], L);
  repete(api, 8, g.ecrou, 'darkSteel', de(std, trousE), ext(std, [-0.05, 4]), L);
  repete(api, 9, g.maillonG, c, de(std, pose(-0.046)), [0, 0, -0.1], L);
  repete(api, 10, g.mAD, c, de(mai, pose(0.046)), [0, 0, 0.14], L);
  repete(api, 11, g.mAG, c, de(mai, pose(-0.046)), [0, 0, -0.14], L);
  repete(api, 12, g.mBG, c, de(mai, pose(-0.046)), [0, 0, -0.18], L);
  repete(api, 13, g.mBD, c, de(mai, pose(0.046)), [0, 0, 0.18], L);
  const bouts = (z) => [m4([0, 0, z]), m4([0, 0, -z], [PI, 0, 0])];
  const paires = [...pin, ...reste.slice(0, leger ? 0 : 2)];
  const oz = (d) => (i) => [0, 0, i % 2 ? -d : d];
  repete(api, 14, g.bouchon, 'steel', de(paires, bouts(0.092)), oz(0.42), L);
  repete(api, 15, g.joint, 'rubber', de(paires, bouts(0.0405)), oz(0.34), L);
  repete(api, 16, g.butee, 'steel', de(paires, bouts(0.043)), oz(0.38), L);
}

export const F06 = (api, { leger = false, z = null } = {}) => {
  chaines(api, z != null ? [z] : [-0.42, 0.42], leger);
  return { view: { dir: [0.75, 0.42, 1], cadre: { min: [0.15, 0.1, 0.05], max: [1.05, 0.74, 0.62] } } };
};

// ------------------------------------------------------------ F07 : moteur Danfoss OMS 100
export const F07 = (api, { seul = false } = {}) => {
  const poses = seul ? [[0, 1]] : [[0.16, 1], [-0.16, 1]];
  poses.forEach(([dx], i) => {
    const o = { noLabel: i > 0 }, E = (v) => v;
    // Axe selon Z, arbre vers +Z ; bride adaptatrice à z = 0.
    api.part(1, T(tz(rr(0.152, 0.152, 0.004, 2), 0.0095, 'black', { trous: [[0.058, 0.058, 0.0095], [-0.058, 0.058, 0.0095], [0.058, -0.058, 0.0095], [-0.058, -0.058, 0.0095], [0, 0, 0.0225]] }), [dx, 0, 0]), E([0, 0, 0.16]), o);
    const corps = fondre(
      // bride à deux oreilles, puis carter carré à joints de plans et culasse évidée
      tz(conge([[-0.06, 0.018, 0.012], [-0.018, 0.048, 0.02], [0.018, 0.048, 0.02], [0.06, 0.018, 0.012], [0.06, -0.018, 0.012], [0.018, -0.048, 0.02], [-0.018, -0.048, 0.02], [-0.06, -0.018, 0.012]]), 0.018, 'blackCast', { z: -0.014, trous: [[0.049, 0, 0.0065], [-0.049, 0, 0.0065]] }),
      T(S.cyl(0.041, 0.016, 'blackCast', { axis: 'z', r2: 0.041, seg: 30 }), [0, 0, 0.0]),
      tz(rr(0.096, 0.096, 0.014, 4), 0.044, 'blackCast', { z: -0.046 }), tz(rr(0.094, 0.094, 0.014, 4), 0.003, 'darkSteel', { z: -0.0695 }),
      tz(rr(0.096, 0.096, 0.014, 4), 0.022, 'blackCast', { z: -0.082 }), tz(rr(0.094, 0.094, 0.014, 4), 0.003, 'darkSteel', { z: -0.0945 }),
      tz(conge([[-0.048, 0.048, 0.012], [0.048, 0.048, 0.012], [0.048, 0.028, 0.006], [0.036, 0.022, 0.006], [0.036, -0.022, 0.006], [0.048, -0.028, 0.006], [0.048, -0.048, 0.012], [-0.048, -0.048, 0.012], [-0.048, -0.028, 0.006], [-0.036, -0.022, 0.006], [-0.036, 0.022, 0.006], [-0.048, 0.028, 0.006]]), 0.052, 'blackCast', { z: -0.122 }),
      vis([[0.037, 0.037, -0.148], [-0.037, 0.037, -0.148], [0.037, -0.037, -0.148], [-0.037, -0.037, -0.148]], 0.0085, { axis: '-z', m: 'darkSteel' }),
      ...[[-0.022, -0.115], [0.022, -0.115], [0, -0.056]].map(([x, z]) => T(S.nut(0.03, 0.01, 'darkSteel'), [x, 0.052, z])),
      // arbre cannelé
      T(S.cyl(0.0145, 0.05, 'steel', { axis: 'z', seg: 20 }), [0, 0, 0.03]),
      ...Array.from({ length: 12 }, (_, k) => T(S.box(0.0035, 0.0045, 0.036, 'steel'), [Math.cos((k * PI) / 6) * 0.0155, Math.sin((k * PI) / 6) * 0.0155, 0.04], [0, 0, (k * PI) / 6])),
    );
    api.part(2, T(corps, [dx, 0, 0]), [0, 0, 0], o);
    // Raccords : té sur chaque orifice, réducteurs, sélecteur de circuit.
    const te = (x) => fondre(T(S.nut(0.022, 0.014, 'zinc'), [0, 0.007, 0]), T(S.cyl(0.0085, 0.024, 'zinc', { seg: 14 }), [0, 0.02, 0]), T(S.cyl(0.0095, 0.058, 'zinc', { axis: 'z', seg: 16 }), [0, 0.03, 0]), T(S.nut(0.02, 0.008, 'zinc', { axis: 'z' }), [0, 0.03, -0.022]), T(S.cyl(0.007, 0.014, 'zinc', { axis: 'z', r2: 0.005, seg: 14 }), [0, 0.03, -0.034]), T(S.box(0.018, 0.018, 0.02, 'zinc', { r: 0.004 }), [0, 0.03, 0]));
    for (const x of [-0.022, 0.022]) {
      api.part(4, T(te(x), [dx + x, 0.057, -0.115]), E([0, 0.09, -0.02]), { noLabel: i > 0 || x > 0 });
      api.part(3, T(fondre(T(S.nut(0.021, 0.019, 'zinc', { axis: 'z' }), [0, 0, 0.0095]), T(S.cyl(0.007, 0.012, 'zinc', { axis: 'z', r2: 0.0052, seg: 14 }), [0, 0, 0.025])), [dx + x, 0.087, -0.084]), E([0, 0.12, 0.05]), { noLabel: i > 0 || x > 0 });
    }
    api.part(5, T(fondre(T(S.nut(0.02, 0.01, 'zinc', { axis: 'z' }), [0, 0, 0.005]), T(S.cyl(0.0075, 0.006, 'zinc', { axis: 'z', seg: 14 }), [0, 0, 0.012]), T(S.nut(0.02, 0.009, 'zinc', { axis: 'z' }), [0, 0, 0.0185])), [dx + 0.022, 0.087, -0.056]), E([0, 0.15, 0.09]), o);
    api.part(6, T(fondre(T(S.box(0.018, 0.045, 0.046, 'brass', { r: 0.0025 }), [0, 0.004, 0.022]), T(S.nut(0.018, 0.009, 'zinc', { axis: 'x' }), [0.0135, -0.004, 0.022]), T(S.nut(0.018, 0.009, 'zinc', { axis: 'x' }), [-0.0135, -0.004, 0.022])), [dx + 0.022, 0.087, -0.033]), E([0, 0.19, 0.13]), o);
    api.part(7, T(fondre(T(S.nut(0.018, 0.008, 'zinc', { axis: 'z' }), [0, 0, 0.006]), T(S.cyl(0.0072, 0.03, 'zinc', { axis: 'z', seg: 14 }), [0, 0, 0.012])), [dx + 0.022, 0.087, 0.012]), E([0, 0.23, 0.18]), o);
  });
  return { view: { dir: [0.9, 0.7, 1.2] } };
};

// ------------------------------------------------------------ F05 : une chenille (côté s = +1 droite, -1 gauche)
function sprocket() {
  const n = 25, pts = [];
  for (let i = 0; i < n; i++) for (const [u, r] of [[0, 0.281], [0.16, 0.283], [0.3, 0.3], [0.42, 0.312], [0.58, 0.312], [0.7, 0.3], [0.84, 0.283]]) { const a = ((i + u) / n) * 2 * PI; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return G(tz(pts, 0.044, 'black', { trous: [[0, 0, 0.15]] }), S.ring(0.215, 0.148, 0.062, 'black', { axis: 'z', seg: 48 }), S.ring(0.178, 0.148, 0.076, 'black', { axis: 'z', seg: 48 }));
}
function chenille(api, s, { leger, seul }) {
  const zc = TR.zc, R = (o) => (s > 0 ? fondre(o) : fondre(T(G(o), null, null, [1, 1, -1]))), e = (v) => [v[0], v[1], v[2] * s];
  const lab = { noLabel: s < 0 && !seul };
  const pt = (ref, o, v, opt = {}) => api.part(ref, R(o), e(v), { ...lab, ...opt });
  const { xa, xb } = TR, ya = 0.362;
  const D = s > 0;
  api.part(1, api.sub('F06', { leger: true, z: zc * s }), [-0.2, 0.75, 0], lab);

  // 18-19 cadre : deux longerons en C, entretoises, marchepied avant, patte de levage arrière
  const longeron = (z, k) => [
    tx([[z, 0.2], [z, 0.325], [z - k * 0.045, 0.325], [z - k * 0.045, 0.312], [z - k * 0.012, 0.312], [z - k * 0.012, 0.213], [z - k * 0.045, 0.213], [z - k * 0.045, 0.2]].slice()[k > 0 ? 'slice' : 'reverse'](), 1.62, 'black', { x: -0.04 }),
  ];
  const cadre = G(
    ...longeron(zc + 0.147, 1), ...longeron(zc - 0.147, -1),
    // bouts obliques
    ...[1, -1].map((k) => tz([[-0.85, 0.2], [-0.85, 0.325], [-0.905, 0.325], [-1.0, 0.2]], 0.012, 'black', { z: zc + k * 0.141 })),
    ...[1, -1].map((k) => tz([[0.77, 0.2], [0.77, 0.325], [0.932, 0.325], [0.872, 0.2]], 0.012, 'black', { z: zc + k * 0.141 })),
    ...[-0.94, -0.35, -0.08, 0.2, 0.44].map((x) => bloc(x - 0.03, x + 0.03, 0.225, 0.3, zc - 0.135, zc + 0.135, 'black')),
    // garde-chaîne avant (tôle pliée) et décrottoir arrière
    ...[1, -1].map((k) => P(tz(conge([[0.4, 0.2], [0.872, 0.2], [0.815, 0.085], [0.79, 0.066], [0.46, 0.066], [0.44, 0.09]], 0), 0.012, 'black'), [0, 0, zc + k * 0.128])),
    ...[1, -1].map((k) => tz([[-0.99, 0.2], [-0.89, 0.2], [-0.89, 0.115], [-1.03, 0.115]], 0.012, 'black', { z: zc + k * 0.128 })),
    ...[1, -1].map((k) => bloc(-1.035, -0.885, 0.08, 0.115, zc + k * 0.14 - 0.02, zc + k * 0.14 + 0.02, 'black')),
    // chaise de levage au milieu du cadre (F05)
    tx([[zc - 0.05, 0.3], [zc + 0.05, 0.3], [zc + 0.018, 0.375], [zc - 0.018, 0.375]], 0.02, 'black', { x: -0.62, trous: [[zc, 0.35, 0.012]] }),
    soud([[-0.84, 0.327, zc + 0.147], [0.76, 0.327, zc + 0.147]], 0.007, 'black'),
  );
  pt(D ? 18 : 19, cadre, [0, 0, 0]);
  // 22 galets
  const galet = G(tourne([[0, -0.14], [0.026, -0.14], [0.026, -0.1], [0.07, -0.1], [0.0885, -0.092], [0.0885, -0.082], [0.066, -0.078], [0.064, 0.078], [0.0885, 0.082], [0.0885, 0.092], [0.07, 0.1], [0.026, 0.1], [0.026, 0.14], [0, 0.14]], 'black', 'z', undefined, 32),
    ...[1, -1].map((k) => P(tz(conge([[-0.057, 0.012], [0.057, 0.012], [0.057, -0.006], [0.03, -0.01], [0.022, -0.026], [-0.022, -0.026], [-0.03, -0.01], [-0.057, -0.006]], 0), 0.03, 'black'), [0, 0.0, k * 0.124])));
  [-0.797, -0.497, -0.218, 0.062, 0.338].forEach((x, i) => pt(22, T(G(galet), [x, 0.19, zc]), [0, -0.28, 0.0], { noLabel: i > 0 || lab.noLabel }));
  // 6, 7 barbotin et moyeu planétaire
  pt(6, T(sprocket(), [xa, ya, zc]), [-0.55, 0, 0.25]);
  const lobes = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * PI, r = 0.118 + 0.0075 * Math.cos(a * 12); return [Math.cos(a) * r, Math.sin(a) * r]; });
  pt(7, T(G(
    tourne([[0, -0.15], [0.12, -0.15], [0.12, -0.13], [0.185, -0.13], [0.185, -0.105], [0.147, -0.1], [0.147, 0.03], [0.14, 0.036], [0.14, 0.07], [0, 0.07]], 'black', 'z', undefined, 48),
    tz(lobes, 0.045, 'black', { z: 0.088 }), T(S.cyl(0.098, 0.014, 'black', { axis: 'z', seg: 40 }), [0, 0, 0.115]),
    T(S.cyl(0.032, 0.012, 'black', { axis: 'z', seg: 6 }), [0, 0, 0.124]), vis(arc(0, 0, 0.078, 0, 330, 11).map(([x, y]) => [x, y, 0.122]), 0.01, { axis: 'z', m: 'darkSteel', rondelle: false }),
    vis(arc(0, 0, 0.166, 0, 345, 23).map(([x, y]) => [x, y, -0.105]), 0.012, { axis: 'z', m: 'darkSteel', rondelle: false }),
  ), [xa, ya, zc + 0.005]), [-0.55, 0, 0.55]);
  // 25-26 platine arrière (support de réducteur) et 23-24 platine avant, avec leurs consoles
  const zp = 0.5255;
  pt(D ? 25 : 26, G(
    tz([...arc(xa, ya + 0.008, 0.194, 62, 250, 24), [-0.98, 0.182], [-0.455, 0.182], [-0.455, 0.484], [-0.9, 0.484]], 0.025, 'black', { z: zp, trous: [[xa, ya, 0.121], ...arc(xa, ya, 0.166, 15, 345, 11).map(([x, y]) => [x, y, 0.007])] }),
    vis([[-0.49, 0.45, 0.538], [-0.49, 0.215, 0.538], [-0.86, 0.45, 0.538], [-0.68, 0.215, 0.538]], 0.0159, { axis: 'z', m: 'darkSteel' }),
    tx(conge([[0.538, 0.21], [0.538, 0.46], [0.66, 0.46, 0.04], [0.83, 0.335, 0.02], [0.83, 0.325], [0.6, 0.325]]), 0.075, 'black', { x: -0.72 }),
  ), [0.1, 0, -0.55]);
  pt(D ? 23 : 24, G(
    tz(rr(0.454, 0.305, 0.004, 1, 0.287, 0.335), 0.025, 'black', { z: zp }),
    vis([[0.095, 0.46, 0.538], [0.095, 0.21, 0.538], [0.48, 0.46, 0.538], [0.48, 0.21, 0.538]], 0.0159, { axis: 'z', m: 'darkSteel' }),
    ...[[0.538, 0.665], [0.71, 0.836]].map(([a, b], i) => tx(conge(i ? [[a, 0.335], [a, 0.47, 0.02], [a + 0.05, 0.482, 0.02], [b, 0.4, 0.02], [b, 0.335]] : [[a, 0.335], [a, 0.482], [b - 0.03, 0.482, 0.02], [b, 0.44, 0.02], [b, 0.335]], 0), 0.075, 'black', { x: 0.221 })),
  ), [0.1, 0, -0.55]);
  // Tendeur : 8 à 15
  const y0 = 0.383, X = (o, x) => T(G(o), [x, y0, zc]);
  pt(8, X(S.bolt(0.012, 0.022, 'darkSteel', { axis: '-x' }), -0.504), [-0.62, 0.18, 0.12]);
  pt(9, X(S.washer(0.016, 0.0065, 0.003, 'darkSteel', { axis: 'x' }), -0.5025), [-0.58, 0.18, 0.12]);
  pt(10, X(S.nut(0.056, 0.027, 'darkSteel', { axis: 'x' }), -0.4505), [-0.5, 0.18, 0.12]);
  pt(11, X(tourne([[0.032, -0.0495], [0.088, -0.0495], [0.093, -0.045], [0.093, 0.045], [0.088, 0.0495], [0.03, 0.0495]], 'black', 'x', undefined, 36), -0.4505), [-0.38, 0.18, 0.12]);
  pt(12, X(S.spring(0.068, 0.0155, 0.352, 7.2, 'black', { axis: 'x', perTurn: 20 }), -0.198), [-0.18, 0.18, 0.12]);
  pt(13, T(G(S.nut(0.014, 0.01, 'zinc'), T(S.cyl(0.004, 0.018, 'zinc', { r2: 0.0025, seg: 10 }), [0, 0.012, 0])), [0.005, 0.462, zc + 0.045]), [0.06, 0.5, 0.12]);
  pt(14, G(X(tourne([[0, -0.24], [0.026, -0.24], [0.026, -0.1], [0.045, -0.1], [0.045, 0.12], [0.06, 0.12], [0.06, 0.2], [0, 0.2]], 'black', 'x', undefined, 30), -0.18),
    tx(conge([[zc - 0.134, y0 - 0.07, 0.02], [zc - 0.134, y0 + 0.02, 0.03], [zc - 0.06, y0 + 0.087, 0.05], [zc + 0.06, y0 + 0.087, 0.05], [zc + 0.134, y0 + 0.02, 0.03], [zc + 0.134, y0 - 0.07, 0.02], [zc + 0.09, y0 - 0.1, 0.02], [zc - 0.09, y0 - 0.1, 0.02]]), 0.034, 'black', { x: 0.022, trous: [[zc, y0, 0.03]] })), [0.02, 0.3, 0.12]);
  const brasF = (k) => ty(conge([[0.345, zc + k * 0.0], [0.4, zc + k * 0.03], [0.46, zc + k * 0.1, 0.03], [0.58, zc + k * 0.118], [0.58, zc + k * 0.141], [0.43, zc + k * 0.135, 0.03], [0.345, zc + k * 0.045]][k > 0 ? 'slice' : 'reverse']()), 0.056, 'black', { y: y0 });
  pt(15, G(T(S.cyl(0.0225, 0.6, 'black', { axis: 'x', seg: 24 }), [0.055, y0, zc]), brasF(1), brasF(-1), bloc(0.33, 0.37, y0 - 0.028, y0 + 0.028, zc - 0.045, zc + 0.045, 'black', 0.008)), [0.18, 0.42, 0.12]);
  // 17 roue folle, 16 plaques de palier
  pt(17, T(G(
    tourne([[0, -0.11], [0.062, -0.11], [0.066, -0.05], [0.075, -0.03], [0.235, -0.018], [0.236, -0.055], [0.25, -0.0555], [0.253, -0.034], [0.272, -0.03], [0.272, 0.03], [0.253, 0.034], [0.25, 0.0555], [0.236, 0.055], [0.235, 0.018], [0.075, 0.03], [0.066, 0.05], [0.062, 0.11], [0, 0.11]], 'black', 'z', undefined, 56),
    ...[1, -1].map((k) => bloc(-0.062, 0.062, -0.052, 0.052, k > 0 ? 0.105 : -0.135, k > 0 ? 0.135 : -0.105, 'black', 0.006)),
    ...[1, -1].flatMap((k) => arc(0, 0, 0.155, 30, 330, 4).map(([x, y]) => T(S.cyl(0.034, 0.002, 'rubber', { axis: 'z', seg: 20 }), [x, y, k * 0.0255]))),
  ), [xb, 0.352, zc]), [0.62, 0.25, 0.12]);
  for (const k of [1, -1]) pt(16, G(bloc(0.627, 0.788, 0.328, 0.428, zc + k * 0.139, zc + k * 0.15, 'black', 0.003), bloc(0.655, 0.67, 0.328, 0.428, zc + k * 0.15, zc + k * 0.163, 'black'), bloc(0.745, 0.76, 0.328, 0.428, zc + k * 0.15, zc + k * 0.163, 'black'), vis([[0.7, 0.4, zc + k * 0.15], [0.7, 0.355, zc + k * 0.15]], 0.0127, { axis: k > 0 ? 'z' : '-z', m: 'darkSteel' })), [0.62, 0.25, 0.12 + k * 0.28], { noLabel: k < 0 || lab.noLabel });
  // 20-21 butées du ressort
  for (const k of [1, -1]) pt(k > 0 ? 20 : 21, G(ty(conge([[-0.11, zc - k * 0.147], [0.062, zc - k * 0.147], [0.062, zc - k * 0.085, 0.02], [0.02, zc - k * 0.07, 0.02], [0.0, zc - k * 0.1, 0.02], [-0.11, zc - k * 0.115]][k > 0 ? 'reverse' : 'slice']()), 0.05, 'darkSteel', { y: 0.353 }), vis([[-0.08, 0.378, zc - k * 0.131], [-0.025, 0.378, zc - k * 0.128]], 0.0127, { m: 'darkSteel' })), [0.05, -0.34, -k * 0.25]);
  // 4-5 capot du ressort en trois pans, fenêtre du couvercle d'accès ; 3 couvercle ; 2 garde avant
  const pan = (h) => [[zc - 0.156, 0.33], [zc - 0.156, 0.425 + h], [zc - 0.075, 0.5 + h], [zc + 0.075, 0.5 + h], [zc + 0.156, 0.425 + h], [zc + 0.156, 0.33]];
  const capot = (x0, x1, h = 0, m = 'black') => tx(pliage(pan(h), 0.006, 0.012), x1 - x0, m, { x: (x0 + x1) / 2 });
  pt(D ? 4 : 5, G(capot(-0.8, -0.155), capot(0.09, 0.345),
    ...[1, -1].map((k) => bloc(-0.155, 0.09, 0.33, 0.405, zc + k * 0.156 - 0.003, zc + k * 0.156 + 0.003, 'black')),
    tx([[zc - 0.156, 0.33], [zc - 0.156, 0.425], [zc - 0.075, 0.5], [zc + 0.075, 0.5], [zc + 0.156, 0.425], [zc + 0.156, 0.33]].reverse(), 0.005, 'black', { x: -0.797, trous: [[zc, 0.4, 0.05]] }),
    vis([[-0.18, 0.375, zc + 0.159], [0.12, 0.375, zc + 0.159], [-0.7, 0.36, zc + 0.159], [0.28, 0.36, zc + 0.159]], 0.0127, { axis: 'z', m: 'darkSteel' })), [0, 0.42, 0.0]);
  pt(3, G(capot(-0.162, 0.097, 0.0075), bloc(-0.1, 0.035, 0.508, 0.519, zc - 0.055, zc + 0.055, 'black', 0.004),
    vis([[-0.13, 0.41, zc + 0.162], [0.065, 0.41, zc + 0.162]], 0.0127, { axis: 'z', m: 'darkSteel' })), [0, 0.62, 0]);
  pt(2, G(capot(0.35, 0.5, -0.008), ...[1, -1].map((k) => P(tz(conge([[0.5, 0.33], [0.5, 0.455], [0.555, 0.42, 0.02], [0.61, 0.415], [0.61, 0.345], [0.54, 0.33]]), 0.006, 'black'), [0, 0, zc + k * 0.156])),
    vis([[0.42, 0.36, zc + 0.159], [0.585, 0.38, zc + 0.159]], 0.0127, { axis: 'z', m: 'darkSteel' })), [0.22, 0.5, 0]);
  // 27 à 30 : entraînement, du côté intérieur
  const A = (o, z) => T(G(o), [xa, ya, z]);
  pt(27, A(S.shell(0.019, 0.0145, 0.05, 'steel', { axis: 'z' }), 0.5), [0.05, -0.12, -0.5]);
  pt(28, A(G(tourne([[0, -0.07], [0.06, -0.07], [0.06, -0.066], [0.094, -0.066], [0.0995, -0.06], [0.0995, 0.062], [0.094, 0.068], [0.115, 0.068], [0.115, 0.08], [0, 0.08]], 'blackCast', 'z', undefined, 40), T(S.cyl(0.007, 0.02, 'zinc', { axis: 'x', seg: 12 }), [0.105, 0.02, 0])), 0.4835), [0.05, -0.12, -0.66]);
  api.part(30, T(api.sub('F07', { seul: true }), [xa, ya, 0.4 * s], s < 0 ? [0, PI, 0] : null), e([0.05, -0.12, -0.95]), lab);
  pt(29, A(tz(rr(0.16, 0.16, 0.005, 2), 0.008, 'black', { trous: [[0, 0, 0.04], [0.062, 0.062, 0.007], [-0.062, 0.062, 0.007], [0.062, -0.062, 0.007], [-0.062, -0.062, 0.007]] }), 0.41), [0.05, -0.12, -0.8]);
}
export const F05 = (api, { cote = 0 } = {}) => {
  if (cote >= 0) chenille(api, 1, { leger: true, seul: cote !== 0 });
  if (cote <= 0) chenille(api, -1, { leger: true, seul: cote !== 0 });
  return { view: { dir: [0.75, 0.55, 1.2] } };
};
