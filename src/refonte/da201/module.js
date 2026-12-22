// Module arrière et ce qu'il contient : P04 moteur Deutz, P05 réservoir à carburant, P06 porte des batteries, P07 tour
// d'éclairage, P08 marche, P10 structure de commande, P26 réservoir hydraulique, P27 filtre haute pression.
import { THREE, S, M, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, boulons, soud, cintre, deco, texte, perforee, caillebotis, cercle, grp } from './outils.js';
import { cable, durite, collier } from './flexible.js';

export const XM0 = -1.2, XM1 = -0.4, ZM = 0.735, YP = 0.745, YH = 1.57;      // caisson moteur
export const XC0 = -1.73, XC1 = -0.87, ZC = 0.1, YC1 = 1.54;                 // caisson du refroidisseur
const vues = { view: { dir: [-1, 0.6, -1] } };

// ------------------------------------------------------------------ P10
export const P10 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k);
  const yb = 1.468, t = 0.004;                          // bas du bandeau, épaisseur des panneaux
  const vis = (pts, axe) => boulons(pts, 0.0095, 0.016, axe);
  // ossature en cornière
  const os = [], a = 0.04, c1 = (x, y0, y1, z) => os.push(bte(x - a / 2, y0, z - Math.sign(z) * a, x + a / 2, y1, z - Math.sign(z) * 0.005));
  for (const x of [XM0 + 0.025, XM1 - 0.025]) for (const z of [ZM, -ZM]) if (!(x < -1 && z > 0)) c1(x, YP, YH - 0.02, z);
  c1(XC1 + 0.025, YP, YH - 0.02, ZM);
  for (const y of [YP + 0.02, yb]) os.push(bte(XM0, y - 0.02, -ZM + 0.005, XM1, y + 0.015, -ZM + 0.035), bte(XC1, y - 0.02, ZM - 0.035, XM1, y + 0.015, ZM - 0.005), bte(XM1 - 0.035, y - 0.02, -ZM + 0.01, XM1 - 0.006, y + 0.015, ZM - 0.01), bte(XM0 + 0.006, y - 0.02, -ZM + 0.01, XM0 + 0.035, y + 0.015, ZC));
  p(5, grp(os), [0, 0, 0]);
  // flanc gauche : grille perforée, ouverture de l'arrêt d'urgence
  const gx = [XM1 - 0.4, XM1 - 0.035], gy = [1.02, 1.36], ox = [-1.1, -0.895], oy = [0.99, 1.18];
  p(12, grp(
    tole('xy', rect(XM0 + 0.002, YP, XM1 - 0.002, yb - 0.004, 0.006), -ZM - t / 2, t, 'rouge', [rect(gx[0], gy[0], gx[1], gy[1]), rect(ox[0], oy[0], ox[1], oy[1], 0.004)]),
    at(grp(perforee(gx[1] - gx[0], gy[1] - gy[0])), [(gx[0] + gx[1]) / 2, (gy[0] + gy[1]) / 2, -ZM - t + 0.0006], [0, Math.PI, 0]),
    bte(ox[0] - 0.02, oy[0] - 0.02, -ZM + 0.15, ox[1] + 0.02, oy[1] + 0.02, -ZM + 0.152, 'noirChassis'),
    vis([[-1.17, 1.43], [-0.95, 1.43], [-0.65, 1.43], [-0.43, 1.43], [-1.17, 1.21], [-0.835, 1.21], [-0.42, 1.21], [-0.84, 0.985], [-1.17, 0.785], [-0.82, 0.775], [-0.61, 0.775], [-0.42, 0.775], [-0.42, 1.0]].map(([x, y]) => [x, y, -ZM - t]), '-z'),
  ), [0, 0, -0.45]);
  // flanc droit : deux grilles perforées en long, ouverture du coupe-batterie
  const g1 = [-0.8, -0.655, 1.075, 1.375], g2 = [-0.605, -0.462, 0.785, 1.055], o3 = [-0.8, -0.63, 0.77, 0.955];
  p(13, grp(
    tole('xy', rect(XC1 + 0.004, YP, XM1 - 0.002, yb - 0.004, 0.006), ZM + t / 2, t, 'rouge', [rect(g1[0], g1[2], g1[1], g1[3]), rect(g2[0], g2[2], g2[1], g2[3]), rect(o3[0], o3[2], o3[1], o3[3], 0.004), rect(-0.605, 1.33, -0.52, 1.395, 0.003)]),
    ...[g1, g2].map((g) => at(grp(perforee(g[1] - g[0], g[3] - g[2])), [(g[0] + g[1]) / 2, (g[2] + g[3]) / 2, ZM + t - 0.0006])),
    bte(o3[0] - 0.02, o3[2] - 0.02, ZM - 0.17, o3[1] + 0.02, o3[3] + 0.02, ZM - 0.168, 'noirChassis'),
    vis([[-0.84, 1.43], [-0.63, 1.43], [-0.43, 1.43], [-0.84, 1.22], [-0.42, 1.2], [-0.84, 1.0], [-0.42, 0.98], [-0.62, 0.765], [-0.42, 0.765]].map(([x, y]) => [x, y, ZM + t]), 'z'),
  ), [0, 0, 0.45]);
  // dessus gauche et droit, avec leur bandeau replié
  const dessus = (z0, z1, xa, trou = []) => {
    const s = Math.sign(z1 + z0), ze = s * ZM;
    return grp(tole('xz', [[xa, z0], [XM1, z0], [XM1, z1], [xa, z1]], YH - 0.002, 0.004, 'rouge', trou), bte(xa, yb, ze, XM1, YH - 0.004, ze + s * t, 'rouge', 0.0015), S.rod([xa, YH - 0.006, ze - s * 0.002], [XM1, YH - 0.006, ze - s * 0.002], 0.006, M('rouge')),
      bte(XM1 - 0.004, yb, z0, XM1, YH - 0.004, z1, 'rouge', 0.0015), vis([xa + 0.03, (xa + XM1) / 2, XM1 - 0.03].map((x) => [x, yb + 0.025, ze + s * t]), s > 0 ? 'z' : '-z'));
  };
  p(17, dessus(-ZM, 0, -1.03), [0, 0.4, -0.12]);
  p(1, dessus(0.003, ZM, XC1 + 0.004), [0, 0.4, 0.12]);
  p(2, grp(tole('zy', rect(-ZM + 0.004, YP, ZM - 0.004, yb - 0.004, 0.006), XM1 - t / 2, t, 'rouge', [rect(0.18, 0.95, 0.5, 1.3, 0.01), rect(-0.678, 0.802, -0.38, 0.985, 0.016)]), tole('zy', rect(-0.6805, 0.7995, -0.3775, 0.9875, 0.018), XM1 - t / 2, 0.012, 'rubber', [rect(-0.675, 0.805, -0.383, 0.982, 0.014)]), vis([-0.7, -0.35, 0, 0.35, 0.7].flatMap((z) => [0.77, 1.43].map((y) => [XM1, y, z])), 'x')), [0.4, 0, 0]);
  // mur arrière devant la plateforme : trappe des jauges
  const xw = XM0 - 0.002;
  p(6, grp(tole('zy', rect(-ZM + 0.002, 0.8, ZC - 0.004, 1.335, 0.004), xw, t, 'rouge', [rect(-0.1, 0.965, 0.088, 1.17, 0.004)]),
    // niche : fond et quatre joues en retrait de 55 mm
    bte(XM0 + 0.053, 0.96, -0.105, XM0 + 0.056, 1.175, 0.093, 'rouge'), ...[[-0.105, -0.102], [0.09, 0.093]].map(([a, b]) => bte(XM0, 0.96, a, XM0 + 0.055, 1.175, b, 'rouge')), bte(XM0, 0.96, -0.105, XM0 + 0.055, 0.963, 0.093, 'rouge'), bte(XM0, 1.172, -0.105, XM0 + 0.055, 1.175, 0.093, 'rouge'),
    // interrupteur à manette rouge, à droite de la jauge ; quatre vis de sa plaque dessous
    bte(XM0 + 0.03, 1.075, 0.012, XM0 + 0.054, 1.15, 0.074, 'plastic', 0.004), bte(XM0 + 0.012, 1.07, 0.034, XM0 + 0.03, 1.145, 0.053, 'redDark', 0.006), ...[1.025, 1.048].flatMap((y) => [0.025, 0.06].map((z) => cyl(0.004, 0.004, 'zinc', 'x', [XM0 + 0.052, y, z], { seg: 6 }))),
    bte(xw - 0.012, 1.335, -0.52, xw + 0.04, 1.36, ZC - 0.01, 'rouge', 0.003), vis([[-0.45, 1.348], [-0.05, 1.348]].map(([z, y]) => [xw - 0.012, y, z]), '-x'), vis([[-0.7, 0.83], [-0.7, 1.3], [0.07, 0.83], [0.07, 1.27], [-0.3, 0.83]].map(([z, y]) => [xw - t / 2, y, z]), '-x'),
    // jauge de niveau dans la trappe
    bte(XM0 + 0.036, 1.0, -0.072, XM0 + 0.053, 1.15, -0.05, 'zinc', 0.004), bte(XM0 + 0.0335, 1.045, -0.0665, XM0 + 0.037, 1.112, -0.0555, 'safety', 0.002)), [-0.35, 0, 0]);
  // pupitre incliné : tôle des leviers (fentes), joues, arceau de garde
  const pen = Math.atan2(0.17, 0.17), L = 0.24, zc0 = -0.525, zc1 = -0.03, larg = zc1 - zc0;
  const fent = Array.from({ length: 7 }, (_, i) => rect(-larg / 2 + 0.135 + i * 0.048, L / 2 - 0.075, -larg / 2 + 0.148 + i * 0.048, L / 2 - 0.028, 0.005));
  const plan = (o) => { const g = grp(o); g.rotation.set(0, -Math.PI / 2, 0); const h = grp(g); g.rotation.order = 'YXZ'; g.rotation.x = -(Math.PI / 2 - pen); h.position.set(-1.185, 1.46, (zc0 + zc1) / 2); return h; };
  const etiq = deco(0.3, 0.028, (g, W, H) => { g.fillStyle = '#e8e6de'; g.fillRect(0, 0, W, H); g.strokeStyle = '#333'; g.lineWidth = 0.8; for (let i = 0; i < 7; i++) { const x = 18 + i * 42; g.strokeRect(x, 8, 12, 9); g.beginPath(); g.moveTo(x + 6, 4); g.lineTo(x + 6, 24); g.moveTo(x + 2, 7); g.lineTo(x + 6, 3); g.lineTo(x + 10, 7); g.stroke(); } }, { fond: '#e8e6de' });
  const rond = (dessin, r = 0.022) => deco(r * 2, r * 2, (g, W, H) => { g.save(); g.beginPath(); dessin(g, W, H); g.restore(); }, { ppm: 5000 });
  p(18, grp(
    plan(grp(S.extrude(rect(-larg / 2, -L / 2, larg / 2, L / 2, 0.006), 0.005, M('rouge'), { holes: fent }), bte(-larg / 2, -L / 2, -0.022, larg / 2, -L / 2 + 0.004, 0, 'rouge', 0.001),
      at(etiq, [0.03, 0.022, 0.0031]),
      at(rond((g, W, H) => { g.moveTo(W / 2, 2); g.lineTo(W - 2, H - 5); g.lineTo(2, H - 5); g.closePath(); g.fillStyle = '#e7b91c'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#111'; g.font = '900 22px Arial'; g.textAlign = 'center'; g.fillText('!', W / 2, H - 10); }), [-0.04, -0.032, 0.0031]),
      at(rond((g, W, H) => { g.arc(W / 2, H / 2, W / 2 - 1, 0, 7); g.fillStyle = '#4f9cc9'; g.fill(); g.fillStyle = '#fff'; g.fillRect(12, 12, 20, 20); g.fillStyle = '#4f9cc9'; g.fillRect(15, 16, 14, 1.6); g.fillRect(15, 21, 14, 1.6); g.fillRect(15, 26, 14, 1.6); }), [0.02, -0.032, 0.0031]),
      at(rond((g, W, H) => { g.arc(W / 2, H / 2, W / 2 - 2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#c4201c'; g.stroke(); g.beginPath(); g.moveTo(9, 9); g.lineTo(W - 9, H - 9); g.stroke(); g.fillStyle = '#222'; g.fillRect(14, 20, 17, 5); }), [0.08, -0.032, 0.0031]),
      boulons([[-larg / 2 + 0.03, L / 2 - 0.02, 0.0025], [larg / 2 - 0.03, L / 2 - 0.02, 0.0025], [-larg / 2 + 0.03, -L / 2 + 0.03, 0.0025], [larg / 2 - 0.03, -L / 2 + 0.03, 0.0025]], 0.0063, 0.012, 'z'))),
    bte(-1.1, YH - 0.03, zc0 + 0.004, XM0 + 0.175, YH - 0.024, zc1 - 0.004, 'rouge'), bte(-1.034, 1.36, zc0, -1.03, YH, zc1, 'rouge'),
    // arceau plat au-dessus des leviers et grand arceau tubulaire
    cintre([[-1.12, 1.52, zc0 + 0.105], [-1.17, 1.665, zc0 + 0.075], [-1.17, 1.665, zc1 - 0.035], [-1.12, 1.52, zc1 - 0.005]], 0.011, 'rouge', 0.03),
    cintre([[-1.02, 1.5, zc0 + 0.03], [-1.03, 1.735, zc0 + 0.03], [-1.03, 1.735, 0.11], [-1.02, 1.55, 0.13]], 0.0165, 'rouge', 0.06),
  ), [-0.25, 0.3, 0]);
  serie(api, 10, fus(tole('xy', conge([[-1.275, 1.36], [-1.265, 1.385], [-1.1, 1.548], [-1.035, 1.548], [-1.035, 1.36]], 0.006), 0, 0.004)), [[0, 0, zc0], [0, 0, zc1]], (q) => [-0.2, 0.2, q[2] < -0.3 ? -0.15 : 0.15]);
  // mains courantes vertes : poteau gauche recourbé, poignée droite contre le refroidisseur
  const zl = -0.765, xr = -1.67;
  p(7, grp(cintre([[xr, 0.8, zl], [xr, 1.565, zl], [-1.255, 1.565, zl + 0.125]], 0.0215, 'vertMenthe', 0.09), S.plate(0.1, 0.1, 0.01, M('vertMenthe'), { r: 0.02 }).translateX(xr).translateY(0.805).translateZ(zl), S.weldRing(0.023, 0.006, M('vertMenthe'), { pos: [xr, 0.811, zl] }), boulons([-0.034, 0.034].flatMap((a) => [-0.034, 0.034].map((b) => [xr + a, 0.81, zl + b])), 0.0095, 0.025, 'y'),
    ...[0.86, 0.905].map((y) => bte(xr - 0.03, y, zl + 0.02, xr + 0.03, y + 0.008, zl + 0.075, 'vertMenthe', 0.002)), bte(xr - 0.03, 0.86, zl + 0.067, xr + 0.03, 0.913, zl + 0.075, 'vertMenthe', 0.002),
  ), [-0.45, 0, -0.1]);
  p(3, grp(tole('xy', conge([[-1.295, 1.5], [-1.215, 1.5], [-1.215, 1.64], [-1.295, 1.64]], 0.038, 7), zl + 0.13, 0.011, 'vertMenthe'), boulons([[-1.255, 1.535, zl + 0.1245], [-1.255, 1.605, zl + 0.1245]], 0.0127, 0.03, '-z')), [-0.3, 0.2, -0.3]);
  p(15, grp(bte(-1.29, 1.49, zl + 0.137, -1.02, 1.56, zl + 0.149, 'rouge', 0.002)), [-0.2, 0.25, -0.2]);
  p(4, grp(S.torus(0.016, 0.004, M('zinc'), { axis: 'x', pos: [xr, 1.43, zl + 0.036] }), bte(xr - 0.006, 1.42, zl + 0.018, xr + 0.006, 1.44, zl + 0.03, 'vertMenthe')), [-0.55, 0.15, 0]);
  // chaîne de sécurité galvanisée : elle pend du crochet du poteau gauche à la poignée droite
  const mail = (() => { const P = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI; P.push([Math.cos(a) * 0.0085 + Math.sign(Math.cos(a)) * 0.0075, Math.sin(a) * 0.0085, 0]); } return S.tube(P, 0.0026, M('zinc'), { closed: true, seg: 18, radial: 6 }); })();
  const A = new THREE.Vector3(xr, 1.415, zl + 0.036), B = new THREE.Vector3(XC0 + 0.085, 1.3, ZC - 0.1), nM = 46, ch = [], f = 0.2;
  const pc = (u) => new THREE.Vector3().lerpVectors(A, B, u).add(new THREE.Vector3(0, -f * 4 * u * (1 - u), 0));
  for (let i = 0; i < nM; i++) { const q = pc((i + 0.5) / nM), d = pc((i + 1) / nM).sub(pc(i / nM)).normalize(), m = mail.clone(); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i % 2) * 1.57 + 0.35)); m.position.copy(q); ch.push(m); }
  p(19, grp(ch, S.torus(0.013, 0.003, M('zinc'), { axis: 'z', pos: B.toArray() })), [-0.6, 0, 0]);
  // panneau d'alimentation : équerre et monture pivotante
  p(8, grp(bte(-1.33, 0.93, -0.725, -1.206, 0.965, -0.715, 'rouge', 0.002), bte(-1.33, 1.3, -0.725, -1.206, 1.335, -0.715, 'rouge', 0.002), bte(-1.215, 0.9, -0.728, -1.205, 1.36, -0.69, 'rouge', 0.002), boulons([[-1.215, 0.92, -0.7], [-1.215, 1.34, -0.7]], 0.0095, 0.02, '-x')), [-0.2, 0, -0.25]);
  p(9, grp(cyl(0.009, 0.42, 'zinc', 'y', [-1.338, 1.133, -0.72]), ...[0.945, 1.32].map((y) => S.ring(0.014, 0.0092, 0.034, M('rouge'), { pos: [-1.338, y, -0.72] })), bte(-1.36, 0.93, -0.712, -1.35, 1.34, -0.32, 'rouge', 0.002)), [-0.32, 0, -0.2]);
  // support de l'arrêt d'urgence du poste, du reniflard et de la goulotte
  p(11, grp(bte(-1.21, YH, -0.7, -1.075, YH + 0.004, -0.535, 'rouge', 0.001), bte(-1.2, YH + 0.004, -0.69, -1.09, YH + 0.13, -0.686, 'rouge', 0.001), bte(-1.2, YH + 0.126, -0.69, -1.09, YH + 0.13, -0.57, 'rouge', 0.001), bte(-1.094, YH + 0.004, -0.69, -1.09, YH + 0.13, -0.57, 'rouge', 0.001)), [0, 0.45, -0.15]);
  p(14, grp(bte(-0.74, YH, -0.33, -0.64, YH + 0.005, -0.23, 'rouge', 0.001), S.ring(0.034, 0.02, 0.012, M('rouge'), { pos: [-0.69, YH + 0.011, -0.28] })), [0, 0.55, 0]);
  p(16, grp(S.ring(0.055, 0.034, 0.006, M('rouge'), { pos: [-0.95, YH + 0.003, -0.62] }), boulons([0, 1, 2].map((i) => [-0.95 + Math.cos(i * 2.09) * 0.045, YH + 0.006, -0.62 + Math.sin(i * 2.09) * 0.045]), 0.006, 0.012, 'y')), [0, 0.5, -0.2]);
  return vues;
};
/** Leviers du poste : base de chaque levier dans le repère de la machine (sept fentes). */
export const LEVIERS = Array.from({ length: 7 }, (_, i) => [-1.118, 1.525, -0.525 + 0.1415 + i * 0.048]);

// ------------------------------------------------------------------ P04
/** Embout cannelé de l'arrivée de carburant, vissé au flanc gauche du bloc : la durite P05, 3 s'y enfile. */
const arriveeCarburant = () => at(grp(S.fitting(0.012, 0.04, M('brass'))), [-0.84, 1.08, 0.188], [-Math.PI / 2, 0, 0]);
export const P04 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), zc = 0.36, x0 = -1.06, x1 = -0.6;
  const G = 'grey';
  const cylx = [0, 1, 2, 3].map((i) => x0 + 0.075 + i * 0.105);
  // bloc sans repère : carter, culasse, collecteurs, cache-culbuteurs, volant, ventilateur, échappement
  const b = [
    tole('zy', conge([[zc - 0.15, 0.93], [zc - 0.165, 1.2], [zc - 0.13, 1.33], [zc + 0.13, 1.33], [zc + 0.165, 1.2], [zc + 0.15, 0.93]], 0.02), (x0 + x1) / 2, x1 - x0, G),
    tole('zy', conge([[zc - 0.12, 0.8], [zc - 0.14, 0.93], [zc + 0.14, 0.93], [zc + 0.12, 0.8]], 0.03), (x0 + x1) / 2 - 0.02, x1 - x0 - 0.08, G), bte(x0, 0.922, zc - 0.16, x1, 0.936, zc + 0.16, G, 0.003),
    bte(x0 + 0.02, 1.33, zc - 0.115, x1 - 0.02, 1.38, zc + 0.115, G, 0.008), bte(x0 + 0.04, 1.38, zc - 0.085, x1 - 0.04, 1.44, zc + 0.085, 'blackCast', 0.02),
    ...cylx.flatMap((x) => [cyl(0.02, 0.07, G, 'z', [x, 1.35, zc + 0.14]), cyl(0.024, 0.07, 'castIron', 'z', [x, 1.35, zc - 0.14]), cyl(0.008, 0.05, 'zinc', 'y', [x, 1.45, zc + 0.02], { seg: 6 })]),
    cyl(0.03, 0.4, G, 'x', [(x0 + x1) / 2, 1.35, zc + 0.18]), cyl(0.034, 0.4, 'castIron', 'x', [(x0 + x1) / 2, 1.35, zc - 0.18]),
    cyl(0.19, 0.05, G, 'x', [x1 + 0.02, 1.05, zc]), boulons(Array.from({ length: 10 }, (_, i) => [x1 + 0.045, 1.05 + Math.cos(i * 0.628) * 0.175, zc + Math.sin(i * 0.628) * 0.175]), 0.0095, 0.02, 'x'),
    // turbo et tuyau d'échappement
    S.lathe([[0.02, -0.05], [0.062, -0.04], [0.07, 0], [0.062, 0.03], [0.03, 0.045], [0.02, 0.045], [0.02, -0.05]], M('castIron'), { axis: 'x', pos: [-0.8, 1.42, zc - 0.17], seg: 28 }), S.lathe([[0.02, -0.03], [0.05, -0.02], [0.056, 0.01], [0.03, 0.03], [0.02, 0.03], [0.02, -0.03]], M('castAlu'), { axis: 'x', pos: [-0.71, 1.42, zc - 0.17], seg: 28 }),
    cintre([[-0.86, 1.42, zc - 0.17], [-0.99, 1.42, 0.2], [-0.985, 1.6, 0.2], [-1.1, 2.33, 0.2]], 0.037, 'noirGrue', 0.07, 18), S.shell(0.038, 0.034, 0.03, M('noirGrue'), { pos: [-1.102, 2.345, 0.2] }).rotateZ(0.156 * 0),
    S.ring(0.046, 0.037, 0.03, M('zinc'), { pos: [-1.096, 2.3, 0.2] }), bte(-1.15, 2.296, 0.19, -1.13, 2.304, 0.21, 'zinc'),
    // démarreur, alternateur, support
    cyl(0.042, 0.17, 'blackCast', 'x', [-0.72, 1.0, zc - 0.2]), cyl(0.022, 0.12, 'blackCast', 'x', [-0.72, 1.055, zc - 0.19]), cyl(0.055, 0.11, 'castAlu', 'x', [-1.0, 1.2, zc - 0.22]), cyl(0.03, 0.02, 'steel', 'x', [-1.085, 1.2, zc - 0.22]),
    ...[-1, 1].flatMap((s) => [x0 + 0.06, x1 - 0.06].map((x) => grp(bte(x - 0.03, 0.8, zc + s * 0.15, x + 0.03, 0.96, zc + s * 0.16, G, 0.002), bte(x - 0.03, 0.8, zc + s * 0.15, x + 0.03, 0.81, zc + s * 0.23, G, 0.002), cyl(0.026, 0.045, 'rubber', 'y', [x, 0.777, zc + s * 0.2])))),
    // poulies, moyeu du ventilateur et ses pales
    cyl(0.062, 0.03, 'steel', 'x', [x0 - 0.025, 1.0, zc]), cyl(0.05, 0.03, 'steel', 'x', [x0 - 0.025, 1.2, zc]), cyl(0.018, 0.07, 'steel', 'x', [x0 - 0.05, 1.2, zc]), cyl(0.045, 0.03, 'blackCast', 'x', [x0 - 0.09, 1.2, zc]),
    ...Array.from({ length: 7 }, (_, i) => { const o = S.box(0.006, 0.165, 0.06, M('blackCast'), { r: 0.002 }); o.rotation.y = 0.55; o.position.y = 0.12; const g = grp(o); g.position.set(x0 - 0.09, 1.2, zc); g.rotation.x = (i * 2 * Math.PI) / 7; return g; }),
  ];
  b.push(arriveeCarburant());
  api.add(fus(b));
  const filtre = (x, y, z, r, h, m) => grp(S.lathe([[0, -h], [r * 0.8, -h], [r, -h + r * 0.25], [r, -0.008], [r * 1.04, -0.006], [r * 1.04, 0], [0, 0]], M(m), { seg: 32, pos: [x, y, z] }), cyl(r * 0.8, 0.018, 'castAlu', 'y', [x, y + 0.009, z]), ...Array.from({ length: 5 }, (_, i) => S.ring(r * 1.004, r * 0.97, 0.002, M('steel'), { pos: [x, y - h * 0.78 + i * 0.006, z] })));
  p(1, grp(filtre(-0.72, 1.08, zc + 0.215, 0.047, 0.14, 'safety'), bte(-0.76, 1.08, zc + 0.155, -0.68, 1.12, zc + 0.25, 'castAlu', 0.006)), [0, 0, 0.4]);
  p(2, grp(filtre(-0.92, 1.13, zc + 0.21, 0.04, 0.16, 'blackCast'), bte(-0.955, 1.13, zc + 0.155, -0.885, 1.165, zc + 0.245, 'castAlu', 0.006)), [0, 0, 0.4]);
  // courroies : boucles tendues entre poulies
  const boucle = (cs, x, l, e, m) => { const P = []; for (const [z, y, r, a0, a1] of cs) for (let i = 0; i <= 14; i++) { const a = a0 + ((a1 - a0) * i) / 14; P.push([z + Math.cos(a) * r, y + Math.sin(a) * r]); } const Q = P.map(([z, y], i) => { const a = P[(i + P.length - 1) % P.length], b2 = P[(i + 1) % P.length], n = [b2[1] - a[1], a[0] - b2[0]], k = Math.hypot(...n); return [z + (n[0] / k) * e, y + (n[1] / k) * e]; }); return tole('zy', Q, x, l, m, [P]); };
  p(3, boucle([[zc, 1.0, 0.062, -Math.PI, 0], [zc, 1.2, 0.05, 0, Math.PI]], x0 - 0.028, 0.014, 0.007, 'courroie'), [-0.35, 0, 0]);
  p(4, boucle([[zc - 0.02, 1.0, 0.05, -Math.PI, 0], [zc + 0.02, 1.22, 0.075, 0, Math.PI]], x0 - 0.005, 0.02, 0.005, 'courroie'), [-0.22, 0.05, 0.12]);
  // filtre à air sur le caisson du refroidisseur : boîtier, couvercle, éléments, conduits
  const ax = -1.27, ay = 1.79, az = 0.44, cv = (r, a, b2, m = 'blackCast') => cyl(r, Math.abs(b2 - a), m, 'x', [(a + b2) / 2, ay, az], { seg: 44 });
  p(5, grp(cv(0.103, ax - 0.08, ax + 0.14), cv(0.112, ax - 0.09, ax - 0.075), cv(0.109, ax - 0.15, ax - 0.09), cv(0.098, ax - 0.165, ax - 0.15), cv(0.106, ax + 0.03, ax + 0.045, 'zinc'), S.torus(0.112, 0.004, M('zinc'), { axis: 'x', pos: [ax - 0.083, ay, az] }),
    ...[0, 2.09, 4.19].map((a) => { const g = grp(bte(-0.03, 0.108, -0.012, 0.03, 0.117, 0.012, 'zinc', 0.002)); g.position.set(ax - 0.085, ay, az); g.rotation.x = a + 0.5; return g; }), cyl(0.018, 0.04, 'rubber', 'y', [ax - 0.12, ay - 0.125, az], { r2: 0.012 }),
    bte(ax - 0.07, YC1 + 0.002, az - 0.09, ax + 0.09, YC1 + 0.016, az + 0.09, 'rouge', 0.002), ...[ax - 0.03, ax + 0.06].map((x) => tole('zy', conge([[az - 0.08, YC1 + 0.01], [az + 0.08, YC1 + 0.01], [az + 0.075, ay - 0.07], [az - 0.075, ay - 0.07]], 0.005), x, 0.006)),
    cintre([[ax + 0.09, ay + 0.08, az + 0.03], [ax + 0.09, ay + 0.2, az + 0.03], [ax + 0.09, ay + 0.2, az + 0.2], [ax + 0.09, ay - 0.07, az + 0.2]], 0.042, 'plastic', 0.085, 18), S.ring(0.047, 0.042, 0.02, M('zinc'), { pos: [ax + 0.09, ay + 0.11, az + 0.03] }), S.ring(0.046, 0.04, 0.01, M('plastic'), { pos: [ax + 0.09, ay - 0.068, az + 0.2] }),
    cintre([[ax + 0.13, ay, az], [ax + 0.22, ay, az], [ax + 0.28, ay - 0.27, az - 0.02]], 0.036, 'plastic', 0.08, 18), S.ring(0.041, 0.036, 0.018, M('zinc'), { axis: 'x', pos: [ax + 0.15, ay, az] }),
  ), [-0.15, 0.35, 0.05]);
  p(6, S.shell(0.05, 0.035, 0.2, M('cream'), { axis: 'x', pos: [ax, ay, az] }), [-0.55, 0.35, 0.05]);
  // accélérateur : équerre, pivot, câble qui descend du levier du poste
  const lv = LEVIERS[6];
  // l'équerre est boulonnée au flanc gauche du bloc ; elle tient l'embout du câble, dont la tige pousse le levier du pivot
  p(7, grp(bte(-0.7, 1.195, 0.13, -0.64, 1.2, 0.2, 'zinc', 0.001), bte(-0.7, 1.195, 0.13, -0.695, 1.256, 0.2, 'zinc', 0.001), boulons([[-0.665, 1.2, 0.185]], 0.0063, 0.012, 'y')), [0, 0.25, -0.12]);
  p(8, grp(cyl(0.007, 0.06, 'steel', 'z', [-0.622, 1.165, 0.176]), S.ring(0.013, 0.007, 0.014, M('brass'), { axis: 'z', pos: [-0.622, 1.165, 0.186] }), bte(-0.628, 1.158, 0.15, -0.616, 1.238, 0.156, 'steel', 0.001)), [0, 0.35, -0.12]);
  p(9, grp(cable({ p: [-1.03, 1.467, lv[2]], d: [1, 0, 0] }, { p: [-0.7, 1.232, 0.153], d: [-1, 0, 0] }, 0.0045, [[-0.96, 1.455, -0.078], [-0.87, 1.385, -0.02], [-0.79, 1.285, 0.075], [-0.745, 1.24, 0.135]], 'hose', { pe: 'zinc' }), barre(lv, [lv[0], 1.462, lv[2]], 0.004, 'steel'), S.ball(0.0062, M('zinc'), { pos: [lv[0], 1.467, lv[2]] }), barre([lv[0], 1.467, lv[2]], [-1.03, 1.467, lv[2]], 0.0022, 'steel', 8), barre([-0.696, 1.232, 0.153], [-0.622, 1.232, 0.153], 0.0022, 'steel', 8)), [0, 0.3, -0.3]);
  return { view: { dir: [-0.7, 0.55, 1.2] } };
};

// ------------------------------------------------------------------ P05
export const P05 = (api, { monte } = {}) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), a = [-1.12, 0.765, -0.7], b = [-0.62, 1.12, -0.36], cx = -0.95, cz = -0.62, ys = b[1];
  p(8, grp(bte(...a, ...b, 'noirChassis', 0.02), ...[-1.0, -0.74].map((x) => bte(x - 0.015, a[1] - 0.005, a[2] + 0.02, x + 0.015, b[1] + 0.004, b[2] + 0.006, 'noirChassis', 0.002)), soud([[a[0] + 0.02, b[1] - 0.012, b[2] + 0.001], [b[0] - 0.02, b[1] - 0.012, b[2] + 0.001]], 0.007, 'noirChassis'), S.ring(0.042, 0.03, 0.03, M('noirChassis'), { pos: [cx, ys + 0.012, cz] }), cyl(0.016, 0.02, 'zinc', 'x', [b[0] + 0.006, 0.79, -0.55], { seg: 6 })), [0, 0, 0]);
  p(4, grp(S.shell(0.034, 0.026, 0.34, M('hose'), { pos: [cx, 1.31, cz], seg: 24 })), [0, 0.28, 0]);
  const col = (x, y, z, r) => grp(S.ring(r + 0.0015, r, 0.012, M('zinc'), { pos: [0, 0, 0] }), cyl(0.005, 0.02, 'zinc', 'x', [0, 0, r + 0.006], { seg: 8 })).translateX(x).translateY(y).translateZ(z);
  for (const y of [1.16, 1.46]) p(2, col(cx, y, cz, 0.0342), [0, y > 1.3 ? 0.38 : 0.2, 0.12]);
  p(5, grp(S.shell(0.031, 0.026, 0.13, M('zinc'), { pos: [cx, 1.53, cz] }), S.ring(0.05, 0.026, 0.006, M('zinc'), { pos: [cx, 1.582, cz] })), [0, 0.42, 0]);
  p(6, grp(S.lathe([[0, 1.588], [0.038, 1.588], [0.04, 1.592], [0.04, 1.608], [0.034, 1.618], [0, 1.62]], M('safety'), { seg: 36, pos: [cx, 0, cz] }), bte(cx - 0.03, 1.617, cz - 0.006, cx + 0.03, 1.628, cz + 0.006, 'safety', 0.003)), [0, 0.55, 0]);
  const sx = -0.75, sz = -0.52, tr = Array.from({ length: 8 }, (_, i) => [sx + Math.cos(i * 0.785) * 0.05, sz + Math.sin(i * 0.785) * 0.05]);
  p(10, tole('xz', cercle(sx, sz, 0.064, 36), ys + 0.0015, 0.003, 'rubber', tr.map(([x, z]) => [x, z, 0.0035])), [0, 0.12, 0]);
  p(9, tole('xz', cercle(sx, sz, 0.062, 36), ys + 0.006, 0.006, 'zinc', tr.map(([x, z]) => [x, z, 0.0035])), [0, 0.2, 0]);
  p(7, grp(cyl(0.026, 0.014, 'steel', 'y', [sx, ys + 0.016, sz]), cyl(0.004, 0.02, 'brass', 'y', [sx, ys + 0.032, sz]), barre([sx, ys, sz], [sx, 0.86, sz], 0.006, 'steel'), cyl(0.02, 0.05, 'plastic', 'y', [sx, 0.95, sz])), [0, 0.42, 0]);
  serie(api, 16, fus(S.washer(0.0085, 0.0034, 0.0016, M('zinc'))), tr.map(([x, z]) => [x, ys + 0.0098, z]), [0, 0.28, 0]);
  serie(api, 1, fus(S.bolt(0.0063, 0.0127, M('zinc'))), tr.map(([x, z]) => [x, ys + 0.0106, z]), [0, 0.34, 0]);
  const tx = -0.68, tz = -0.41;
  p(11, grp(cyl(0.0048, 0.33, 'zinc', 'y', [tx, 0.955, tz], { seg: 12 }), cyl(0.011, 0.02, 'zinc', 'y', [tx, ys + 0.01, tz], { seg: 6 })), [0, 0.15, 0.2]);
  p(14, S.fitting(0.012, 0.04, M('brass'), { elbow: true }).translateX(tx).translateY(ys + 0.02).translateZ(tz), [0, 0.22, 0.2]);
  p(12, cyl(0.032, 0.022, 'zinc', 'x', [b[0] + 0.01, 0.84, -0.45], { seg: 6 }), [0.15, 0, 0]);
  p(13, S.fitting(0.012, 0.04, M('brass'), { axis: 'x' }).translateX(b[0] + 0.02).translateY(0.84).translateZ(-0.45), [0.25, 0, 0]);
  p(15, at(grp(S.fitting(0.012, 0.035, M('brass'), { elbow: true })), [-0.7, 1.0, -0.352], [Math.PI / 2, 0, 0]), [0, 0, 0.25]);
  p(3, durite('carburant', { p: [-0.59, 0.84, -0.45], d: [1, 0, 0] }, { p: [-0.84, 1.08, 0.179], d: [0, 0, -1] }, 0.008, [[-0.523, 0.832, -0.428], [-0.505, 0.814, -0.37], [-0.55, 0.81, -0.29], [-0.65, 0.83, -0.2], [-0.735, 0.88, -0.11], [-0.795, 0.96, -0.02], [-0.832, 1.045, 0.065]]).objet, [0.25, 0, 0.25]);
  if (!monte) api.add(fus(arriveeCarburant(), bte(-0.9, 1.02, 0.2, -0.78, 1.14, 0.24, 'lightGrey', 0.002)));   // gabarit du bloc moteur (P04)
  p(2, collier([-0.574, 0.84, -0.45], [1, 0, 0], 0.008), [0.3, 0.05, 0.3]); p(2, collier([-0.84, 1.08, 0.163], [0, 0, 1], 0.008), [0.3, 0.05, 0.3]);
  return { view: { dir: [0.9, 0.7, 1] } };
};

// ------------------------------------------------------------------ P06, P07
const autoc = (w, h, f) => deco(w, h, f, { ppm: 4500 });
export const interdit = (r, dessin) => autoc(r * 2, r * 2, (g, W) => { g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 0.5, 0, 7); g.fillStyle = '#f4f2ec'; g.fill(); g.fillStyle = '#1b1b1b'; dessin(g, W); g.lineWidth = W * 0.09; g.strokeStyle = '#c2211d'; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - W * 0.06, 0, 7); g.stroke(); g.beginPath(); g.moveTo(W * 0.2, W * 0.2); g.lineTo(W * 0.8, W * 0.8); g.stroke(); });
export const XB = -1.708;
export const P06 = (api) => {
  const z0 = 0.09, z1 = 0.505, y0 = 0.35, y1 = 0.685, d = (o, z, y) => at(grp(o), [XB - 0.0035, y, z], [0, -Math.PI / 2, 0]);
  api.part(1, fus(
    tole('zy', rect(z0, y0, z1, y1, 0.008), XB, 0.005, 'rouge', [rect(0.255, 0.585, 0.365, 0.66, 0.006)]), bte(XB, y0, z0, XB + 0.02, y0 + 0.004, z1, 'rouge'), bte(XB, y1 - 0.004, z0, XB + 0.02, y1, z1, 'rouge'), bte(XB, y0, z0, XB + 0.02, y1, z0 + 0.004, 'rouge'), bte(XB, y0, z1 - 0.004, XB + 0.02, y1, z1, 'rouge'),
    ...[0.42, 0.62].map((y) => cyl(0.008, 0.07, 'zinc', 'y', [XB, y, z1 + 0.006])),
    d(interdit(0.034, (g, W) => { g.fillRect(W * 0.25, W * 0.42, W * 0.35, W * 0.2); g.fillRect(W * 0.58, W * 0.36, W * 0.2, W * 0.07); }), 0.155, 0.63), d(interdit(0.034, (g, W) => { g.beginPath(); g.moveTo(W * 0.5, W * 0.18); g.bezierCurveTo(W * 0.8, W * 0.5, W * 0.72, W * 0.78, W * 0.5, W * 0.8); g.bezierCurveTo(W * 0.28, W * 0.78, W * 0.3, W * 0.5, W * 0.5, W * 0.18); g.fill(); }), 0.24, 0.515),
    d(autoc(0.066, 0.042, (g, W, H) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#c2211d'; g.beginPath(); g.ellipse(W / 2, 9.5, 27, 6.5, 0, 0, 7); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 9px Arial'; g.fillText('DANGER', W / 2, 12.8); g.fillStyle = '#111'; g.font = '900 13px "Arial Narrow", Arial'; g.fillText('24 VOLTS', W / 2, 33); }), 0.44, 0.625),
    d(autoc(0.094, 0.044, (g, W, H) => { g.fillStyle = '#c2211d'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 10px "Arial Narrow", Arial'; ['Keep FLAMES and', 'SPARKS away from', 'BATTERY'].forEach((t, i) => g.fillText(t, W / 2, 13 + i * 12)); }), 0.15, 0.53),
    d(autoc(0.066, 0.066, (g, W) => { g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 0.5, 0, 7); g.fillStyle = '#1f78b4'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(16, 22, 34, 24); g.fillStyle = '#fff'; g.fillRect(20, 18, 7, 4); g.fillRect(39, 18, 7, 4); g.textAlign = 'center'; g.font = '700 13px Arial'; g.fillText('24V', W / 2, 40); }), 0.155, 0.46),
  ), [0, 0, 0]);
  api.part(2, fus(bte(XB + 0.003, 0.588, 0.258, XB + 0.03, 0.592, 0.362, 'zinc'), bte(XB + 0.026, 0.588, 0.258, XB + 0.03, 0.657, 0.362, 'zinc'), bte(XB + 0.003, 0.653, 0.258, XB + 0.03, 0.657, 0.362, 'zinc'), bte(XB + 0.003, 0.588, 0.258, XB + 0.03, 0.657, 0.262, 'zinc'), bte(XB + 0.003, 0.588, 0.358, XB + 0.03, 0.657, 0.362, 'zinc'),
    ...[[0.576, 0.587], [0.658, 0.669]].map(([a, b]) => bte(XB - 0.006, a, 0.245, XB - 0.0028, b, 0.375, 'zinc', 0.001)), ...[[0.244, 0.257], [0.363, 0.376]].map(([a, b]) => bte(XB - 0.006, 0.576, a, XB - 0.0028, 0.669, b, 'zinc', 0.001)), cyl(0.014, 0.03, 'steel', 'x', [XB + 0.012, 0.622, 0.31]), bte(XB - 0.006, 0.613, 0.272, XB + 0.002, 0.631, 0.348, 'steel', 0.004)), [-0.2, 0, 0]);
  return { view: { dir: [-1, 0.25, -0.3] } };
};

const TX = -0.8, TZ = 0.42;
export const P07 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), yt = 2.3;
  p(2, grp(cyl(0.0215, yt - YH, 'rouge', 'y', [TX, (yt + YH) / 2, TZ]), S.plate(0.11, 0.11, 0.01, M('rouge'), { r: 0.012 }).translateX(TX).translateY(YH + 0.005).translateZ(TZ), S.weldRing(0.023, 0.006, M('rouge'), { pos: [TX, YH + 0.011, TZ] }), boulons([-0.04, 0.04].flatMap((a) => [-0.04, 0.04].map((b) => [TX + a, YH + 0.01, TZ + b])), 0.0095, 0.02, 'y')), [0, 0, 0]);
  p(3, grp(cyl(0.029, 0.045, 'rouge', 'y', [TX, yt - 0.012, TZ]), ...[-1, 1].map((s) => tole('xy', conge([[TX - 0.028, yt + 0.005], [TX + 0.028, yt + 0.005], [TX + 0.028, yt + 0.075], [TX - 0.028, yt + 0.075]], 0.015), TZ + s * 0.028, 0.008, 'rouge')), bte(TX - 0.028, yt + 0.003, TZ - 0.03, TX + 0.028, yt + 0.012, TZ + 0.03, 'rouge', 0.002)), [0, 0.18, 0]);
  const inc = (o) => { const g = grp(o); g.position.set(TX, yt + 0.05, TZ); g.rotation.z = -0.12; return g; };
  p(4, inc(grp(cyl(0.0063, 0.09, 'zinc', 'z', [0, 0, 0]), ...[-1, 1].map((s) => cyl(0.0115, 0.008, 'zinc', 'z', [0, 0, s * 0.037], { seg: 6 })), ...[-1, 1].map((s) => bte(-0.02, -0.018, s * 0.013, 0.02, 0.04, s * 0.021, 'rouge', 0.003)), bte(-0.05, 0.036, -0.045, 0.05, 0.043, 0.045, 'rouge', 0.002))), [0, 0.32, 0]);
  // capot : boîte de tôle ouverte vers l'avant, bec coupé en biais
  const jo = conge([[-0.17, 0.045], [0.12, 0.045], [0.19, 0.115], [0.15, 0.2], [-0.17, 0.2]], 0.006);
  p(1, inc(grp(...[-1, 1].map((s) => tole('xy', jo, s * 0.094, 0.003, 'rouge')), bte(-0.17, 0.198, -0.095, 0.15, 0.201, 0.095, 'rouge'), bte(-0.17, 0.045, -0.095, 0.12, 0.048, 0.095, 'rouge'), bte(-0.171, 0.045, -0.095, -0.168, 0.2, 0.095, 'rouge'), ...[0.0465, 0.1995].map((y) => S.rod([-0.169, y, -0.0935], [-0.169, y, 0.0935], 0.003, M('rouge'))))), [0, 0.55, 0]);
  return { view: { dir: [0.9, 0.35, 1] } };
};
export const POSE_PHARE_TOUR = { pos: [TX + 0.02, 2.475, TZ], rz: -0.12 };

// ------------------------------------------------------------------ P08
export const P08 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), z0 = -0.61, z1 = -0.2, xa = -2.0, xb = -1.79, y = 0.17;
  p(1, at(caillebotis(xb - xa, z1 - z0 - 0.06, { pas: 0.026, pasT: 0.085, h: 0.024, m: 'vertMenthe' }), [(xa + xb) / 2, y, (z0 + z1) / 2]), [0, 0, 0]);
  p(4, grp(bte(xa - 0.006, y - 0.032, z0 + 0.012, xa, y + 0.004, z1 - 0.012, 'vertMenthe', 0.001), bte(xa - 0.006, y - 0.032, z0 + 0.012, xa + 0.03, y - 0.027, z1 - 0.012, 'vertMenthe', 0.001)), [-0.2, 0, 0]);
  p(5, grp(bte(xb, y - 0.032, z0 + 0.012, xb + 0.006, y + 0.004, z1 - 0.012, 'vertMenthe', 0.001), bte(xb - 0.03, y - 0.032, z0 + 0.012, xb + 0.006, y - 0.027, z1 - 0.012, 'vertMenthe', 0.001)), [0.2, 0, 0]);
  // joues de caoutchouc, qui plient si la marche accroche le roc
  const jo = conge([[xa - 0.006, y - 0.04], [xb + 0.01, y - 0.04], [xb + 0.045, y + 0.06, 0.05], [xb + 0.045, 0.425], [xb - 0.1, 0.425], [xb - 0.1, y + 0.13, 0.05], [xa - 0.006, y + 0.045, 0.02]], 0.01);
  const V = fus(S.bolt(0.0095, 0.057, M('zinc'), { axis: 'z' })), E = fus(S.nut(0.0143, 0.0085, M('zinc'), { axis: 'z' }));
  const pb = [], pe = [], pv = [];
  for (const [z, s] of [[z0, -1], [z1, 1]]) {
    p(2, tole('xy', jo, z, 0.0127, 'rubber'), [0, 0, s * 0.22]);
    // quatre étriers de serrage : deux par joue
    p(3, bte(xa + 0.01, y - 0.028, z + s * 0.007, xb - 0.005, y + 0.012, z + s * 0.013, 'vertMenthe', 0.0015), [0, 0, s * 0.34]);
    p(3, bte(xb - 0.09, 0.345, z + s * 0.007, xb + 0.036, 0.415, z + s * 0.013, 'vertMenthe', 0.0015), [0, 0.05, s * 0.34]);
    // patte verte vissée sur le plancher de la plateforme
    p(8, grp(bte(xb - 0.09, 0.345, z - s * 0.013, xb + 0.036, 0.448, z - s * 0.007, 'vertMenthe', 0.0015), tole('xz', conge([[xb - 0.1, z - 0.028], [xb + 0.33, z - 0.028], [xb + 0.33, z + 0.028], [xb - 0.1, z + 0.028]], 0.026), 0.4535, 0.009, 'vertMenthe')), [0, 0.2, 0]);
    for (const [x, yy] of [[xa + 0.03, y - 0.008], [xa + 0.075, y - 0.008], [xa + 0.13, y - 0.008], [xb - 0.02, y - 0.008], [xb - 0.075, 0.362], [xb + 0.02, 0.362], [xb - 0.075, 0.398], [xb + 0.02, 0.398]]) { pb.push([[x, yy, z + s * 0.013], s > 0 ? [0, 0, 0] : [0, Math.PI, 0]]); pe.push([x, yy, z - s * 0.0175]); }
    pv.push([xb + 0.2, 0.458, z], [xb + 0.29, 0.458, z]);
  }
  serie(api, 6, V, pb, (q) => [0, 0, Math.sign(q[2] + 0.4) * 0.48]);
  serie(api, 7, E, pe, (q) => [0, 0, Math.sign(q[2] + 0.4) * 0.12]);
  serie(api, 12, fus(S.washer(0.0135, 0.0067, 0.002, M('zinc'))), pv.map(([x, yy, z]) => [x, yy + 0.001, z]), [0, 0.3, 0]);
  serie(api, 11, fus(S.ring(0.0105, 0.0066, 0.005, M('zinc'))), pv.map(([x, yy, z]) => [x, yy - 0.05, z]), [0, -0.15, 0]);
  serie(api, 9, fus(S.bolt(0.0127, 0.1, M('zinc'))), pv.map(([x, yy, z]) => [x, yy + 0.002, z]), [0, 0.4, 0]);
  serie(api, 10, fus(S.nut(0.019, 0.011, M('zinc'))), pv.map(([x, yy, z]) => [x, yy - 0.058, z]), [0, -0.22, 0]);
  return { view: { dir: [-1, 0.6, -0.6] } };
};

// ------------------------------------------------------------------ P26, P27
export const RESV = { x0: -0.86, x1: -0.44, y0: 1.155, y1: 1.43, z0: -0.69, z1: -0.4 };
export const P26 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), { x0, x1, y0, y1, z0, z1 } = RESV, m = 'noirChassis', w = 0.004;
  p(1, grp(bte(x0, y0, z0, x1, y1, z0 + w, m), bte(x0, y0, z1 - w, x1, y1, z1, m), bte(x0, y0, z0, x0 + w, y1, z1, m), bte(x1 - w, y0, z0, x1, y1, z1, m), bte(x0, y0, z0, x1, y0 + w, z1, m),
    tole('xz', rect(x0 - 0.022, z0 - 0.02, x1 + 0.022, z1 + 0.022, 0.012), y1 - 0.003, 0.006, m, [rect(x0 + 0.02, z0 + 0.02, x1 - 0.02, z1 - 0.02, 0.01)]), ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => S.rod([x, y0, z], [x, y1 - 0.006, z], 0.004, M(m))), ...[x0 + 0.06, x1 - 0.06].map((x) => bte(x - 0.02, y0 - 0.03, z0 + 0.01, x + 0.02, y0, z1 - 0.01, m, 0.002)), cyl(0.032, 0.03, m, 'z', [x0 + 0.1, y0 + 0.055, z1 + 0.012])), [0, 0, 0]);
  p(2, tole('xz', rect(x0 - 0.02, z0 - 0.018, x1 + 0.02, z1 + 0.02, 0.012), y1 + 0.0015, 0.003, 'rubber', [rect(x0 + 0.02, z0 + 0.02, x1 - 0.02, z1 - 0.02, 0.01)]), [0, 0.12, 0]);
  p(5, grp(tole('xz', rect(x0 - 0.022, z0 - 0.02, x1 + 0.022, z1 + 0.022, 0.012), y1 + 0.006, 0.006, m)), [0, 0.22, 0]);
  p(3, grp(S.shell(0.0133, 0.0104, 0.22, M('zinc'), { pos: [x0 + 0.3, y1 - 0.07, z1 - 0.06], seg: 20 }), S.lathe(S.thread(0.0133, y1 + 0.02, y1 + 0.04), M('zinc'), { pos: [x0 + 0.3, 0, z1 - 0.06], seg: 20 })), [0, 0.4, 0]);
  p(4, grp(bte(x1 - 0.13, y0 + 0.05, z1 + 0.001, x1 - 0.095, y0 + 0.2, z1 + 0.014, 'zinc', 0.004), bte(x1 - 0.12, y0 + 0.075, z1 + 0.0125, x1 - 0.105, y0 + 0.175, z1 + 0.0165, 'safety', 0.002), ...[0.062, 0.188].map((d) => cyl(0.0065, 0.006, 'zinc', 'z', [x1 - 0.1125, y0 + d, z1 + 0.016], { seg: 6 }))), [0, 0, 0.2]);
  const pv = [x0 - 0.008, (x0 + x1) / 2, x1 + 0.008].flatMap((x) => [z0 - 0.008, z1 + 0.01].map((z) => [x, y1 + 0.009, z])).concat([[x0 - 0.008, y1 + 0.009, (z0 + z1) / 2], [x1 + 0.008, y1 + 0.009, (z0 + z1) / 2]]);
  serie(api, 6, fus(S.washer(0.0105, 0.005, 0.0022, M('zinc'))), pv.map(([x, y, z]) => [x, y + 0.0011, z]), [0, 0.3, 0]);
  serie(api, 7, fus(S.bolt(0.0095, 0.057, M('zinc'))), pv.map(([x, y, z]) => [x, y + 0.0022, z]), [0, 0.38, 0]);
  return { view: { dir: [0.9, 0.7, 1] } };
};

export const FILTRE = [-0.575, 1.33, 0.63];   // le voyant tombe dans la fenêtre du flanc droit
export const P27 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), [x, y, z] = FILTRE;
  api.add(fus(bte(x - 0.055, y, z - 0.05, x + 0.055, y + 0.07, z + 0.05, 'blackCast', 0.01), ...[-1, 1].map((s) => cyl(0.021, 0.02, 'zinc', 'x', [x + s * 0.06, y + 0.038, z], { seg: 6 })), boulons([[x - 0.03, y + 0.07, z], [x + 0.03, y + 0.07, z]], 0.0095, 0.02, 'y')));
  p(1, S.lathe([[0.036, 0.012], [0.043, 0.012], [0.043, -0.03], [0.047, -0.034], [0.047, -0.2], [0.04, -0.222], [0.015, -0.228], [0.015, -0.243], [0, -0.243], [0, -0.215], [0.034, -0.208], [0.04, -0.195], [0.04, -0.03], [0.036, -0.026]].reverse(), M('grey'), { seg: 44, pos: [x, y, z] }), [0, -0.28, 0]);
  p(4, grp(S.lathe(Array.from({ length: 1 }, () => [0.018, -0.18]).concat([[0.032, -0.18], [0.032, -0.03], [0.018, -0.03], [0.018, -0.18]]), M('cream'), { seg: 48, pos: [x, y, z] }), ...[-0.183, -0.027].map((d) => S.ring(0.0335, 0.016, 0.006, M('zinc'), { pos: [x, y + d, z] })), ...Array.from({ length: 24 }, (_, i) => barre([x + Math.cos(i * 0.2618) * 0.0322, y - 0.18, z + Math.sin(i * 0.2618) * 0.0322], [x + Math.cos(i * 0.2618) * 0.0322, y - 0.03, z + Math.sin(i * 0.2618) * 0.0322], 0.0011, 'zinc', 6))), [0, -0.02, 0.25]);
  p(3, S.torus(0.0425, 0.0019, M('rubber'), { pos: [x, y - 0.004, z] }), [0, -0.1, 0]);
  p(2, S.ring(0.0442, 0.0405, 0.0014, M('cream'), { pos: [x, y - 0.0075, z] }), [0, -0.14, 0]);
  p(5, grp(cyl(0.011, 0.022, 'zinc', 'z', [x, y + 0.04, z + 0.06], { seg: 6 }), cyl(0.01, 0.018, 'plastic', 'z', [x, y + 0.04, z + 0.078]), cyl(0.0065, 0.004, 'green', 'z', [x, y + 0.04, z + 0.088])), [0, 0, 0.2]);
  p(6, S.torus(0.0095, 0.0014, M('rubber'), { axis: 'z', pos: [x, y + 0.04, z + 0.051] }), [0, 0, 0.1]);
  return { view: { dir: [0.6, 0.4, 1.1] } };
};
