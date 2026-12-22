// P11 : cassette de tiges, le grand cadre rouge amovible posé entre les guides du plateau (passages de fourches dessous,
// oreilles de levage dessus, râteliers à encoches dedans), et sa charge : 16 tiges de 3 1/2 po × 5 pi.
import { S, M, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, soud, cintre, grp, THREE } from './outils.js';

export const X0 = -0.25, X1 = 1.43, Z = 0.74, Y0 = 0.765, Y1 = 1.387;   // encombrement (photo de côté)
const F = 0.045, D = 0.0889, PASZ = 0.118;
export const TIGES_Y = 0.952;
const Z1 = [0.165, 0.283, 0.401, 0.519];                                   // 1er rang, de part et d'autre du milieu

/** Tige ITH 3 1/2 po × 5 pi : corps lisse, méplats de clé, filet mâle conique vers l'avant, filet femelle derrière. */
function tige(m) {
  const r = D / 2, L = 1.5;
  return fus(
    S.lathe([[0.028, -L / 2], [r - 0.002, -L / 2], [r, -L / 2 + 0.002], [r, -L / 2 + 0.11], [r - 0.0012, -L / 2 + 0.112], [r - 0.0012, L / 2 - 0.15], [r, L / 2 - 0.148], [r, L / 2 - 0.002], [r - 0.003, L / 2], [0.031, L / 2],
      ...S.thread(0.0305, L / 2 + 0.004, L / 2 + 0.072, { r1: 0.0235, maxTurns: 7 }), [0.0215, L / 2 + 0.078], [0.013, L / 2 + 0.078], [0.013, L / 2 - 0.05]], M(m), { axis: 'x', seg: 28 }),
    S.lathe([[0.0, -L / 2 + 0.07], [0.024, -L / 2 + 0.07], [0.028, -L / 2]], M('noirChassis'), { axis: 'x', seg: 24 }),
    ...[1, -1].map((s) => bte(L / 2 - 0.1, s * (r - 0.0035) - 0.004, -0.02, L / 2 - 0.055, s * (r - 0.0035) + 0.004, 0.02, 'steel')),
  );
}
export function charge() {
  const g = [], x = (X0 + X1) / 2 - 0.035;
  const mats = Array.from({ length: 16 }, (_, i) => tige(`tige${i}`));
  let k = 0;
  for (const s of [1, -1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const z = s * (Z1[i] + (r ? PASZ / 2 : 0)), y = TIGES_Y + r * Math.sqrt(D * D - (PASZ / 2) ** 2);
    const t = new THREE.Group();
    t.add(mats[k]);
    t.userData.hasInterior = true;
    at(t, [x + ((k * 37) % 11 - 5) * 0.0022, y, z], [k * 1.3, 0, 0]);
    k++;
    g.push({ o: t, e: [0, 0.55 + r * 0.3, s * (0.1 + i * 0.03)] });
  }
  return g;
}

export const P11 = (api) => {
  const e = 0.0127, c = [];
  // --- flancs : tôle découpée d'une pièce (montants inclinés, fenêtres, passages de fourches)
  const flanc = [
    [X0, Y1], [X0, 0.84, 0.012], [-0.02, 0.84, 0.03], [0.045, 0.775, 0.03], [0.045, Y0],
    [0.192, Y0], [0.192, 0.826, 0.018], [0.405, 0.826, 0.018], [0.405, Y0], [0.689, Y0], [0.689, 0.826, 0.018], [0.911, 0.826, 0.018], [0.911, Y0],
    [1.18, Y0], [1.18, 0.835, 0.03], [1.355, 0.835, 0.012], [1.355, 0.93, 0.012], [1.36, Y1],
    [1.02, Y1], [0.965, 0.955, 0.02], [0.93, 0.914, 0.03], [0.195, 0.914, 0.03], [0.16, 0.955, 0.02], [0.13, Y1],
  ];
  const lune = [[0.55, 0.885], [0.578, 0.858], [0.622, 0.858], [0.65, 0.885]];
  for (const s of [1, -1]) {
    const z = s * (Z - e / 2), zx = s * Z;
    c.push(tole('xy', conge(flanc, 0, 5), z, e, 'rouge', [
      rect(X0 + 0.035, 0.934, -0.012, 1.278, F), rect(1.115, 0.934, 1.322, 1.278, F), conge(lune, 0.02, 4),
      ...[0.47, 0.73].flatMap((x) => [[x, 0.842, 0.008]]),
    ]));
    // semelle du haut, repliée au-dessus des montants
    for (const [a, b] of [[X0 - 0.01, 0.145], [1.005, 1.44]]) {
      c.push(bte(a, Y1 - 0.002, s * (Z + 0.012), b, Y1 + 0.011, s * (Z - 0.075), 'rouge', 0.003));
      c.push(barre([a + 0.002, Y1 + 0.0035, s * (Z + 0.012)], [b - 0.002, Y1 + 0.0035, s * (Z + 0.012)], 0.0085, 'rouge', 12));   // bord roulé
      c.push(soud([[a + 0.01, Y1 - 0.004, zx], [b - 0.01, Y1 - 0.004, zx]], 0.009));
    }
    // cadres des passages de fourches (bord plié)
    for (const [a, b] of [[0.192, 0.405], [0.689, 0.911]]) {
      c.push(bte(a, Y0, zx, a + 0.01, 0.826, s * (Z - 0.12), 'rouge', 0.003), bte(b - 0.01, Y0, zx, b, 0.826, s * (Z - 0.12), 'rouge', 0.003));
      c.push(tole('xy', conge([[a - 0.012, Y0], [a - 0.012, 0.838, 0.024], [b + 0.012, 0.838, 0.024], [b + 0.012, Y0], [b, Y0], [b, 0.826, 0.014], [a, 0.826, 0.014], [a, Y0]], 0), s * (Z + 0.004), 0.01));
      c.push(cintre([[a - 0.006, Y0, s * (Z + 0.009)], [a - 0.006, 0.832, s * (Z + 0.009)], [b + 0.006, 0.832, s * (Z + 0.009)], [b + 0.006, Y0, s * (Z + 0.009)]], 0.0065, 'rouge', 0.022, 8));   // lèvre roulée du passage
    }
    // oreilles de levage boulonnées en haut des montants
    for (const x of [0.055, 1.09]) {
      c.push(tole('xy', conge([[x - 0.055, 1.38], [x - 0.052, 1.3], [x - 0.022, 1.268, 0.02], [x + 0.022, 1.268, 0.02], [x + 0.052, 1.3], [x + 0.055, 1.38]], 0.008), s * (Z + 0.0065), 0.013, 'galva', [[x, 1.294, 0.011]]));
    }
    // équerres boulonnées au milieu des montants
    for (const x of [0.075, 1.045]) c.push(bte(x - 0.038, 1.035, zx, x + 0.038, 1.135, s * (Z + 0.008), 'rouge', 0.002), tole('zy', conge([[s * (Z + 0.008), 1.045], [s * (Z + 0.008), 1.125], [s * (Z + 0.045), 1.105], [s * (Z + 0.03), 1.045]], 0.006), x + 0.03, 0.008), soud([[x + 0.0245, 1.047, s * (Z + 0.0085)], [x + 0.0245, 1.122, s * (Z + 0.0085)]], 0.006), soud([[x - 0.036, 1.0345, s * (Z + 0.001)], [x + 0.036, 1.0345, s * (Z + 0.001)]], 0.006));
  }
  // --- murs avant et arrière pleins, semelle et pli de raidissement
  const mur = conge([[-Z + 0.01, 0.8], [Z - 0.01, 0.8], [Z - 0.01, Y1], [-Z + 0.01, Y1]], 0);
  for (const [x, s] of [[X0 + 0.02, -1], [1.4, 1]]) {
    c.push(tole('zy', mur, x, 0.01));
    c.push(bte(x - 0.03 - (s < 0 ? 0 : 0.02), Y1 - 0.001, -Z + 0.07, x + 0.03 + (s < 0 ? 0.03 : 0), Y1 + 0.011, Z - 0.07, 'rouge', 0.003));
    c.push(bte(x, 0.79, -Z + 0.01, x + s * 0.045, 0.802, Z - 0.01, 'rouge', 0.002));
    c.push(soud([[x + s * 0.006, 0.804, -Z + 0.03], [x + s * 0.006, 0.804, Z - 0.03]], 0.007));
  }
  c.push(...[-1, 1].map((s) => bte(1.355, 0.8, s * (Z - 0.0127), 1.4, Y1, s * Z, 'rouge', 0.002)));
  // --- fond : longerons et deux caissons emboutis au-dessus des fourches
  const caisson = (a, b) => tole('xy', conge([[a - 0.035, 0.786], [a - 0.012, 0.846, 0.02], [b + 0.012, 0.846, 0.02], [b + 0.035, 0.786], [b + 0.028, 0.783], [b + 0.006, 0.84, 0.016], [a - 0.006, 0.84, 0.016], [a - 0.028, 0.783]], 0), 0, 2 * Z - 0.03);
  c.push(caisson(0.192, 0.405), caisson(0.689, 0.911));
  for (const [a, b] of [[0.192, 0.405], [0.689, 0.911]]) for (let i = -2; i <= 2; i++) c.push(cyl(0.006, b - a - 0.02, 'rouge', 'x', [(a + b) / 2, 0.846, i * 0.27], { seg: 10 }));
  c.push(tole('xz', [[X0 + 0.03, -Z + 0.02], [1.39, -Z + 0.02], [1.39, Z - 0.02], [X0 + 0.03, Z - 0.02]], 0.785, 0.006, 'rouge', [rect(0.47, -0.3, 0.63, 0.3, 0.03)]));
  // --- râteliers : encoches demi-rondes au diamètre des tiges, joue extérieure
  const r = D / 2 + 0.0015, ys = TIGES_Y - 0.012;
  for (const s of [1, -1]) {
    const o = [[0.07, 0.788], [0.07, ys + 0.012]];
    for (const z of Z1) { const n = 9; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; o.push([z + Math.cos(a) * r, TIGES_Y + Math.min(0, Math.sin(a) * r + 0.0) + (i === 0 || i === n ? -0.0 : 0)]); } }
    o.push([0.594, ys + 0.012], [0.63, 1.08], [0.67, 1.08], [0.67, 0.788]);
    for (const x of [X0 + 0.16, 0.548, 1.27]) {
      c.push(tole('zy', o.map(([z, y]) => [s * z, y]), x, 0.0127));
      c.push(bte(x - 0.035, 0.788, s * 0.07, x + 0.035, 0.798, s * 0.67, 'rouge', 0.002));
    }
  }
  // --- cordons d'angle : flancs sur les murs, râteliers sur le fond, cadres de fourches (soudures peintes, bien lisibles)
  for (const s of [1, -1]) {
    for (const [x, d] of [[X0 + 0.02 - 0.006, -1], [1.4 + 0.006, 1]]) c.push(soud([[x, 0.81, s * (Z - 0.012)], [x, 1.375, s * (Z - 0.012)]], 0.009));
    c.push(soud([[X0 + 0.03, 0.79, s * (Z - 0.014)], [1.385, 0.79, s * (Z - 0.014)]], 0.009));
    for (const x of [X0 + 0.16, 0.548, 1.27]) for (const k of [-1, 1]) c.push(soud([[x + k * 0.0075, 0.8, s * 0.075], [x + k * 0.0075, 0.8, s * 0.665]], 0.007), soud([[x + k * 0.0075, 0.8, s * 0.669], [x + k * 0.0075, 1.07, s * 0.669]], 0.006));
    for (const [a, b] of [[0.192, 0.405], [0.689, 0.911]]) c.push(soud([[a - 0.012, 0.775, s * (Z + 0.001)], [a - 0.012, 0.826, s * (Z + 0.001)], [a, 0.8385, s * (Z + 0.001)], [b, 0.8385, s * (Z + 0.001)], [b + 0.012, 0.826, s * (Z + 0.001)], [b + 0.012, 0.775, s * (Z + 0.001)]], 0.006));
  }
  api.part(2, fus(...c), [0, 0, 0]);
  // --- boulonnerie : oreilles (3/4 po) et équerres (3/8 po)
  const v34 = fus(S.bolt(0.019, 0.045, M('zinc'), { axis: 'z' })), v38 = fus(S.bolt(0.0095, 0.032, M('zinc'), { axis: 'z' }));
  const r34 = fus(S.washer(0.019, 0.01, 0.003, M('zinc'), { axis: 'z' })), r38 = fus(S.washer(0.0105, 0.005, 0.0022, M('zinc'), { axis: 'z' })), e38 = fus(S.nut(0.0143, 0.01, M('zinc'), { axis: 'z' }));
  const p34 = [], p38 = [];
  for (const s of [1, -1]) {
    for (const x of [0.055, 1.09]) for (const d of [-0.03, 0.03]) p34.push([[x + d, 1.352, s * (Z + 0.013)], s > 0 ? [0, 0, 0] : [0, Math.PI, 0]]);
    for (const x of [0.075, 1.045]) for (const y of [1.058, 1.112]) p38.push([[x - 0.012, y, s * (Z + 0.008)], s > 0 ? [0, 0, 0] : [0, Math.PI, 0]]);
  }
  for (const z of [-0.6, 0.6]) p34.push([[1.405, 1.33, z], [0, Math.PI / 2, 0]]);
  const dec = (l, k) => l.map(([p, q]) => { const d = q[1] === 0 ? [0, 0, k] : q[1] === Math.PI ? [0, 0, -k] : [k, 0, 0]; return [[p[0] + d[0], p[1], p[2] + d[2]], q]; });
  const ec = (k) => (p) => (Math.abs(p[2]) > 0.7 ? [0, 0, Math.sign(p[2]) * k] : [k, 0, 0]);
  serie(api, 4, v34, dec(p34, 0.003), ec(0.34));
  serie(api, 6, r34, dec(p34, 0.0015), ec(0.24));
  serie(api, 3, v38, dec(p38, 0.0022), ec(0.34));
  serie(api, 5, r38, dec(p38, 0.0011), ec(0.24));
  serie(api, 7, e38, dec(p38, -0.026), ec(0.12));
  // --- sangle d'arrimage 3 po, par-dessus la charge, bouclée aux flancs
  // elle porte sur chaque tige du dessus, plonge un peu entre deux et file tendue de la dernière vers son ancrage
  const yH = TIGES_Y + Math.sqrt(D * D - (PASZ / 2) ** 2), sx = 0.33, ep = 0.0035, re = D / 2 + 0.001, haut = Z1.map((z) => z + PASZ / 2), za = Z - 0.0285, ya = 0.93, zd = haut[3];
  const dz = za - zd, dy = ya - yH, al = Math.atan2(dy, dz) + Math.acos((re + ep / 2) / Math.hypot(dz, dy)), demi = [];
  demi.push([0, yH + re - 0.02], [0.09, yH + re - 0.016]);
  haut.forEach((z, i) => { for (const a of i < 3 ? [i ? 100 : 104, 90, 80] : [100, 90, 75, 60, 45, 30, 15]) { const t = (a * Math.PI) / 180; if (i < 3 || t > al + 0.05) demi.push([z + Math.cos(t) * re, yH + Math.sin(t) * re]); } if (i < 3) demi.push([z + PASZ / 2, yH + re - 0.0065]); });
  demi.push([zd + Math.cos(al) * re, yH + Math.sin(al) * re], [za, ya]);
  const dessous = [...demi.slice(1).reverse().map(([z, y]) => [-z, y]), ...demi], nrm = dessous.map((p, i) => { const a = dessous[Math.max(0, i - 1)], b = dessous[Math.min(dessous.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const ruban = tole('zy', [...dessous, ...dessous.map(([z, y], i) => [z + nrm[i][0] * ep, y + nrm[i][1] * ep]).reverse()], sx, 0.075, 'sangle');
  api.part(1, fus(ruban, ...[1, -1].flatMap((s) => [
      // bout de la sangle : ganse cousue autour d'une barre, tenue par un crochet plat passé sur l'arête du flanc
      S.ring(0.0105, 0.0064, 0.075, M('sangle'), { axis: 'x', pos: [sx, ya, s * za], seg: 20 }), cyl(0.0062, 0.116, 'zinc', 'x', [sx, ya, s * za], { seg: 14 }),
      ...[-1, 1].map((q) => tole('zy', [[s * (za - 0.01), ya - 0.011], [s * (za - 0.01), ya + 0.011], [s * (Z + 0.0065), ya + 0.005], [s * (Z + 0.0065), 0.872], [s * (Z + 0.0015), 0.872], [s * (Z + 0.0015), 0.9155], [s * (Z - 0.0145), 0.9155], [s * (Z - 0.0145), ya - 0.011]], sx + q * 0.05, 0.012, 'zinc')),
      bte(sx - 0.056, 0.872, s * (Z + 0.0015), sx + 0.056, 0.9, s * (Z + 0.0065), 'zinc', 0.0015),
    ]),
    // boucle à cliquet, couchée sur le brin tendu
    (() => { const k = 0.42, c = demi.at(-2), g = new THREE.Group(); g.add(bte(-0.042, -0.04, 0.003, 0.042, 0.04, 0.018, 'zinc', 0.004), bte(-0.03, -0.055, 0.016, 0.03, 0.03, 0.021, 'zincTerni', 0.002), barre([-0.05, 0.008, 0.022], [0.05, 0.008, 0.022], 0.007, 'zinc')); g.rotation.x = -(Math.PI / 2 - Math.atan2(c[1] - ya, za - c[0])); g.position.set(sx, ya + (c[1] - ya) * k, za + (c[0] - za) * k); return grp(g); })()), [0, 0.4, 0]);
  return { view: { dir: [0.75, 0.75, 1.1] } };
};
