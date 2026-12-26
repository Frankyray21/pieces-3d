// Électricité 600 V (P03), d'après la photo de la console : armoire rouge à façade ouverte, boîtier inox à porte vitrée
// (CB1, contacteur 100-D140), coude et conduit gris, deux câbles armés, transformateur. Mur dans le plan z = 0.
import { S, THREE, V, M, Y, grp, poser, boite, cyl, tour, souple, feuillard, etiquette, ecrire, salir, calque, coulure, projections, presseEtoupe, visFendue, vivre } from './outils.js';
import { paroi, plaque, sol } from './paroi.js';
import { CROCHETS } from './pose.js';

/** Console : hors tout, tablette de fond, centre en X. */
const C = { x: -2.2, L: 1.3, H: 1.75, P: 0.65, fond: 0.28, sol: 0.11 };
/** Boîtier inox : centre x (dans la console), bas, haut, profondeur. */
const B = { x: -0.32, L: 0.56, y0: 0.52, y1: 1.57, P: 0.24 };
const ZB = C.fond + 0.004, ZF = ZB + B.P, BD = B.x + B.L / 2, HB = B.y1 - B.y0;
/** Transformateur. */
const T = { x: 0.385, L: 0.42, y0: 0.5, y1: 0.965, P: 0.23 };
const RC = 0.024;                                        // câble minier Ø 48 mm
const XC = B.x + 0.13, ZC = ZB + 0.12;                    // descente du câble dans le boîtier
const Y_CR = 2.1, X_CR = [-1.0, 0.5, 2.0], Z_CR = 0.082;  // crochets
const G = { x: 3, L: 0.4, H: 0.5, P: 0.22, y: 1.05 };     // boîte de défaut à la terre (bas à 1,05 m)
const AU = { x: 0.2, y: 1.3 };                           // arrêt d'urgence
const Y_CP = 1.24, X_CP = [-1.08, -0.42];                 // crochets de plastique

const cordon = (pts, m = 'rouge', t = 0.0035) => S.weld(pts, t, M(m));

function armoire() {
  const g = new THREE.Group(), { L, H, P, sol } = C, e = 0.004, yT = H - 0.03, h = yT - sol;
  // Berceau : profilés en U, creux vers l'extérieur.
  for (const z of [0.045, P - 0.03]) g.add(boite(L - 0.02, sol, 0.006, 'rouge', [0, sol / 2, z - 0.02 * Math.sign(z - 0.3)]), boite(L - 0.02, 0.008, 0.04, 'rouge', [0, 0.004, z]), boite(L - 0.02, 0.008, 0.04, 'rouge', [0, sol - 0.004, z]));
  for (const x of [-L / 2 + 0.014, L / 2 - 0.014]) g.add(boite(0.008, sol - 0.018, P - 0.1, 'rouge', [x, sol / 2, P / 2 + 0.005]));
  // Plancher percé pour le conduit gris.
  const pl = S.plate(L, P - 0.03, 0.005, M('rouge'), { holes: [[BD + 0.085, ZC - (P + 0.03) / 2, 0.034]] }); pl.position.set(0, sol + 0.0025, (P + 0.03) / 2); g.add(pl);
  // Côtés, dos, tablette de fond.
  for (const s of [1, -1]) {
    g.add(boite(e, h, P - 0.05, 'rouge', [s * (L / 2 - e / 2), sol + h / 2, 0.02 + (P - 0.05) / 2]));
    // Retour de façade plié en U et montant arrière.
    g.add(boite(0.045, h, 0.004, 'rouge', [s * (L / 2 - 0.0225), sol + h / 2, P - 0.03], 0.0012), boite(0.004, h, 0.022, 'rouge', [s * (L / 2 - 0.043), sol + h / 2, P - 0.041], 0.0012));
    g.add(boite(0.035, h, 0.035, 'rouge', [s * (L / 2 - 0.022), sol + h / 2, C.fond - 0.02]));
    g.add(cordon([[s * (L / 2 - 0.005), sol + 0.006, 0.3], [s * (L / 2 - 0.005), sol + 0.006, P - 0.05]]), cordon([[s * (L / 2 - 0.005), sol + 0.03, C.fond + 0.001], [s * (L / 2 - 0.005), yT - 0.03, C.fond + 0.001]]));
  }
  g.add(boite(L, h, e, 'rouge', [0, sol + h / 2, 0.022]), boite(L - 0.01, h, e, 'rouge', [0, sol + h / 2, C.fond]));
  g.add(cordon([[-L / 2 + 0.03, sol + 0.006, C.fond + 0.005], [L / 2 - 0.03, sol + 0.006, C.fond + 0.005]]));
  // Toit débordant : tôle percée au presse-étoupe, larmier plié sur quatre côtés, rebord.
  const Lt = L + 0.08, Pt = P + 0.07, zt = 0.01 + Pt / 2;
  const toit = S.plate(Lt, Pt, e, M('rouge'), { holes: [[XC, ZC - zt, 0.0275]], r: 0.004 }); toit.position.set(0, H - e / 2, zt); g.add(toit);
  g.add(boite(Lt, 0.05, e, 'rouge', [0, H - 0.025, zt + Pt / 2 - e / 2], 0.0014), boite(Lt, 0.05, e, 'rouge', [0, H - 0.025, zt - Pt / 2 + e / 2], 0.0014), boite(Lt, e, 0.016, 'rouge', [0, H - 0.049, zt + Pt / 2 - 0.008], 0.0014));
  for (const s of [1, -1]) g.add(boite(e, 0.05, Pt, 'rouge', [s * (Lt / 2 - e / 2), H - 0.025, zt], 0.0014));
  g.add(boite(L, 0.03, 0.004, 'rouge', [0, yT, P - 0.03]), boite(L - 0.02, 0.03, 0.03, 'rouge', [0, H - 0.02, C.fond + 0.01]));
  // Patte pliée en haut du fond, rail de tôle et bande galvanisée où pend le transformateur (photo).
  const xp = 0.3, yp = 1.6;
  g.add(boite(0.105, 0.075, 0.005, 'rouge', [xp, yp, ZB + 0.016], 0.002), boite(0.105, 0.005, 0.034, 'rouge', [xp, yp + 0.036, ZB + 0.03], 0.002), boite(0.005, 0.075, 0.016, 'rouge', [xp - 0.05, yp, ZB + 0.008]), boite(0.005, 0.075, 0.016, 'rouge', [xp + 0.05, yp, ZB + 0.008]), cordon([[xp - 0.053, yp - 0.037, ZB + 0.001], [xp - 0.053, yp + 0.037, ZB + 0.001]]), cordon([[xp + 0.053, yp - 0.037, ZB + 0.001], [xp + 0.053, yp + 0.037, ZB + 0.001]]));
  const xr0 = BD + 0.01, xr1 = L / 2 - 0.045, xr = (xr0 + xr1) / 2, lr = xr1 - xr0;
  g.add(boite(lr, 0.03, 0.02, 'rouge', [xr, 1.055, ZB + 0.01], 0.002));
  g.add(boite(0.36, 0.034, 0.005, 'galva', [T.x, 1.008, ZB + 0.0025]));
  g.add(S.boltSet([[T.x - 0.15, 1.008, ZB + 0.005], [T.x + 0.15, 1.008, ZB + 0.005]], 0.01, 0.01, M('boulon'), { axis: 'z' }));
  g.add(boite(lr, 0.03, 0.02, 'rouge', [xr, 0.6, ZB + 0.01], 0.002));
  salete(g);
  // Passe-toit du câble 600 V.
  g.add(presseEtoupe([XC, H, ZC], [0, 1, 0], RC, 'acierZinc'));
  return g;
}

const NOIR = '26,20,17', ROUILLE = '104,56,30', VIN = '58,10,16', TERRE = '92,86,77';
/** Saleté de la console, relevée sur la photo : crasse noire et coulures sous les rebords, panneau de fond lavé par plages, boue en bas. */
function salete(g) {
  const { L, H, P, sol } = C, yT = H - 0.052, h = yT - sol, yc = (yT + sol) / 2;
  const bordNoir = (c, al, x0, x1, e) => { c.beginPath(); c.moveTo(x0, 0); for (let x = x0; x <= x1; x += 5) c.lineTo(x, e * (0.35 + 0.9 * al())); c.lineTo(x1, 0); c.fillStyle = `rgba(${NOIR},.72)`; c.fill(); };
  const rang = (c, al, l, y, n, Lm, w, t, a) => { for (let i = 0; i < n; i++) coulure(c, al, (0.03 + 0.94 * al()) * l, y, Lm * (0.08 + 0.92 * al() ** 3), w * (0.2 + 1.3 * al() ** 2), t, a * (0.35 + 0.65 * al())); };
  // Fond, derrière le boîtier et le transformateur : l'huile descend du rebord et de la patte ; gouttelettes à droite.
  const lf = L - 0.1;
  g.add(calque('fond', lf, h, [0, yc, C.fond + 0.0024], (c, l, k, al) => {
    const X = (x) => ((x + lf / 2) / lf) * l, Q = (y) => ((yT - y) / h) * k;
    for (const [x, w, a] of [[0.075, 0.09, 0.55], [0.47, 0.16, 0.34], [0.58, 0.1, 0.42]]) { const d = c.createLinearGradient(X(x - w), 0, X(x + w), 0); d.addColorStop(0, `rgba(${VIN},0)`); d.addColorStop(0.5, `rgba(${VIN},${a})`); d.addColorStop(1, `rgba(${VIN},0)`); c.fillStyle = d; c.fillRect(X(x - w), 0, X(x + w) - X(x - w), k); }
    rang(c, al, l, 0, 30, k * 0.7, 12, VIN, 0.5); bordNoir(c, al, 0, l, 9); rang(c, al, l, 3, 26, k * 0.34, 4, NOIR, 0.75);
    for (let i = 0; i < 16; i++) coulure(c, al, X(0.25 + 0.1 * al()), Q(1.565), k * (0.05 + 0.4 * al() ** 2), 2 + 5 * al(), NOIR, 0.35 + 0.4 * al());
    c.fillStyle = `rgba(${NOIR},.6)`; for (let x = X(0); x < l; x += 4) c.fillRect(x, Q(1.071) - 1 - 4 * al(), 5, 5); rang(c, al, l, Q(1.04), 14, k * 0.1, 4, NOIR, 0.6);
    for (let i = 0; i < 1500; i++) { const x = X(0.3 + 0.33 * Math.sqrt(al())), y = al() * k * 0.62; c.fillStyle = al() < 0.35 ? 'rgba(214,190,182,.4)' : `rgba(${VIN},.55)`; c.fillRect(x, y, 0.8 + al(), 0.8 + 1.8 * al()); }
    projections(c, al, l, k, k * 0.2, 500, TERRE, 0.6);
  }, { graine: 4, rugosite: 0.4 }));
  // Dos et flancs.
  const paroiExt = (nom, l0, pos, ry, graine, n) => g.add(calque(nom, l0, h, pos, (c, l, k, al) => {
    bordNoir(c, al, 0, l, 5); rang(c, al, l, 2, n, k * 0.8, 11, VIN, 0.42); rang(c, al, l, 2, Math.round(n * 0.6), k * 0.42, 3.6, NOIR, 0.62);
    for (const x of [0.012, 0.988]) for (let i = 0; i < 5; i++) coulure(c, al, l * (x + 0.01 * (al() - 0.5)), k * al() * 0.7, k * (0.08 + 0.2 * al()), 3 + 3 * al(), ROUILLE, 0.55);
    for (let i = 0; i < 9; i++) { const x = al() * l, y = k * (0.35 + 0.5 * al()); c.strokeStyle = `rgba(150,120,110,${0.25 + 0.3 * al()})`; c.lineWidth = 0.8 + al(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + 70 * al(), y + 12 * (al() - 0.5)); c.stroke(); }
    projections(c, al, l, k, k * 0.3, Math.round(700 * l0), TERRE, 0.72);
  }, { rot: [0, ry, 0], graine }));
  paroiExt('dos', L - 0.004, [0, yc, 0.0192], Math.PI, 5, 24);
  paroiExt('flanc-d', P - 0.052, [L / 2 + 0.0008, yc, 0.02 + (P - 0.05) / 2], Math.PI / 2, 6, 18);
  paroiExt('flanc-g', P - 0.052, [-L / 2 - 0.0008, yc, 0.02 + (P - 0.05) / 2], -Math.PI / 2, 7, 15);
  // Faces internes des flancs, larmier et plancher.
  g.add(calque('interne', P - C.fond - 0.05, h, [L / 2 - 0.0052, yc, (P + C.fond) / 2 - 0.02], (c, l, k, al) => { bordNoir(c, al, 0, l, 8); rang(c, al, l, 2, 10, k * 0.6, 8, VIN, 0.6); rang(c, al, l, 2, 9, k * 0.3, 4, NOIR, 0.7); projections(c, al, l, k, k * 0.15, 90, TERRE, 0.6); }, { rot: [0, -Math.PI / 2, 0], graine: 8 }));
  g.add(calque('larmier', L + 0.07, 0.046, [0, H - 0.0255, 0.01 + P + 0.0706], (c, l, k, al) => { for (let i = 0; i < 30; i++) coulure(c, al, al() * l, 0, k * (0.4 + 0.6 * al()), 2 + 4 * al(), al() < 0.4 ? ROUILLE : VIN, 0.55); const d = c.createLinearGradient(0, k * 0.72, 0, k); d.addColorStop(0, `rgba(${NOIR},0)`); d.addColorStop(1, `rgba(${NOIR},.6)`); c.fillStyle = d; c.fillRect(0, k * 0.7, l, k * 0.3); }, { graine: 9 }));
  g.add(calque('plancher', L - 0.1, P - C.fond - 0.06, [0, sol + 0.0062, (P + C.fond) / 2 - 0.02], (c, l, k, al) => { const d = c.createLinearGradient(0, 0, 0, k); d.addColorStop(0, `rgba(${TERRE},.85)`); d.addColorStop(0.55, `rgba(${TERRE},.42)`); d.addColorStop(1, `rgba(${TERRE},.6)`); c.fillStyle = d; c.fillRect(0, 0, l, k); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${al() < 0.5 ? '88,82,74' : '150,143,132'},${0.3 + 0.4 * al()})`; c.fillRect(al() * l, al() * k, 1 + 2 * al(), 1 + 2 * al()); } }, { rot: [-Math.PI / 2, 0, 0], graine: 10, rugosite: 0.95 }));
}

function relais() {
  // Colonne de gauche : relais de seuil à étiquette bleue, bornes, goulottes, alimentation de commande.
  const g = new THREE.Group(), z = 0.014, x = B.x - 0.155;
  const noirs = [], goul = (l, h, px, py) => {
    const v = h > l, n = Math.floor((v ? h : l) / 0.0125), o = grp(boite(l, h, 0.055, 'goulotte', [px, py, z + 0.0275], 0.0015), boite(l + 0.003, h + 0.001, 0.007, 'goulotte', [px, py, z + 0.0565], 0.002));
    for (let i = 0; i < n; i++) { const t = (i + 0.5 - n / 2) * 0.0125; for (const s of [1, -1]) noirs.push(v ? S.box(0.001, 0.0048, 0.036, M('noir'), { pos: [px + s * (l / 2 + 0.0002), py + t, z + 0.032] }) : S.box(0.0048, 0.001, 0.036, M('noir'), { pos: [px + t, py + s * (h / 2 + 0.0002), z + 0.032] })); }
    return o;
  };
  g.add(goul(0.035, 0.62, x - 0.082, 1.12), goul(0.13, 0.034, x + 0.004, 1.205), goul(0.13, 0.034, x + 0.004, 0.94));
  if (noirs.length) g.add(S.merged(noirs, M('noir')));
  const rail = (y) => grp(boite(0.135, 0.035, 0.0015, 'acierZinc', [x + 0.004, y, z + 0.006]), boite(0.135, 0.004, 0.007, 'acierZinc', [x + 0.004, y + 0.0155, z + 0.0035]), boite(0.135, 0.004, 0.007, 'acierZinc', [x + 0.004, y - 0.0155, z + 0.0035]));
  g.add(rail(1.36), rail(1.27), rail(1.07));
  g.add(boite(0.075, 0.1, 0.052, 'inox', [x - 0.022, 1.36, z + 0.034], 0.003));
  g.add(etiquette('relais', 0.066, 0.05, [x - 0.022, 1.376, z + 0.0606], (c, l, h) => {
    c.fillStyle = '#23408f'; c.fillRect(0, 0, l, h); c.fillStyle = '#e8e8e4'; c.fillRect(0, h * 0.66, l, h * 0.34);
    ecrire(c, 'LINE VOLTAGE', l / 2, h * 0.14, 44, '#f3f3ef', { gras: 700 }); ecrire(c, '600', l / 2, h * 0.3, 52, '#f3f3ef'); ecrire(c, 'CONTACT RELAY', l / 2, h * 0.49, 44, '#f3f3ef', { gras: 700 }); ecrire(c, 'LIGHT INDICATOR', l / 2, h * 0.8, 36, '#23408f', { gras: 700 });
    salir(c, l, h, { n: 60, voile: 3 });
  }, { fond: 0x3a56a0 }));
  g.add(cyl(0.0052, 0.006, 'lampRed', [x - 0.022, 1.325, z + 0.062], 'z', { seg: 18 }), S.ring(0.0072, 0.0052, 0.004, M('noir'), { axis: 'z', pos: [x - 0.022, 1.325, z + 0.061] }));
  // Bornes : jaunes, blanches, rouge ; grises en dessous.
  const bornes = (y, x0, coul) => coul.forEach((c, i) => g.add(boite(0.0064, 0.056, 0.044, c, [x0 + i * 0.0068, y, z + 0.03], 0.001), cyl(0.0017, 0.0012, 'boulon', [x0 + i * 0.0068, y + 0.02, z + 0.0525], 'z', { seg: 10 }), cyl(0.0017, 0.0012, 'boulon', [x0 + i * 0.0068, y - 0.02, z + 0.0525], 'z', { seg: 10 })));
  bornes(1.36, x + 0.032, ['jaunePlast', 'jaunePlast', 'blancTole', 'blancTole', 'rougeBouton']);
  bornes(1.27, x - 0.042, ['goulotte', 'goulotte', 'goulotte', 'jaunePlast', 'goulotte', 'goulotte', 'goulotte', 'goulotte', 'blancTole', 'blancTole', 'goulotte', 'goulotte', 'jaunePlast']);
  // Petit contacteur et relais sur le rail du bas.
  for (const [dx, l] of [[-0.03, 0.045], [0.022, 0.045]]) g.add(boite(l, 0.078, 0.07, 'noir', [x + dx, 1.07, z + 0.042], 0.003), boite(l * 0.8, 0.03, 0.078, 'goulotte', [x + dx, 1.07, z + 0.046], 0.002), S.boltSet([-0.014, 0, 0.014].flatMap((a) => [[x + dx + a, 1.101, z + 0.077], [x + dx + a, 1.039, z + 0.077]]), 0.004, 0.003, M('boulon'), { axis: 'z', washer: false }));
  // Transformateur de commande dans son cadre, vis aux coins (photo, en bas à gauche).
  g.add(boite(0.15, 0.2, 0.05, 'gris', [x, 0.79, z + 0.026], 0.004), boite(0.112, 0.15, 0.028, 'goulotte', [x, 0.79, z + 0.062], 0.004));
  for (let i = 0; i < 9; i++) g.add(boite(0.1, 0.0035, 0.003, 'noir', [x, 0.73 + i * 0.015, z + 0.0765]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(S.bolt(0.006, 0.006, M('boulon'), { axis: 'z', pos: [x + a * 0.066, 0.79 + b * 0.091, z + 0.051] }));
  // Fils : du relais et des bornes vers les goulottes, faisceau du bas.
  const fil = (pts, c, r = 0.0014) => g.add(S.tube(pts, r, M(c), { seg: 22, radial: 6, ends: 'none' }));
  const Zf = z + 0.05;
  ['blue', 'rougeBouton', 'orange', 'white', 'blue', 'white', 'orange', 'blue'].forEach((c, i) => { const X = x - 0.036 + i * 0.011; fil([[X, 1.245, Zf], [X + 0.001, 1.235, Zf + 0.006], [X + 0.002, 1.222, Zf]], c); fil([[X, 1.295, Zf], [X, 1.306, Zf + 0.009], [X - 0.012, 1.315, Zf - 0.004], [x - 0.066, 1.318, z + 0.03]], c); });
  ['jaunePlast', 'white', 'rougeBouton'].forEach((c, i) => fil([[x + 0.033 + i * 0.007, 1.335, Zf], [x + 0.034 + i * 0.007, 1.322, Zf + 0.012], [x + 0.03 + i * 0.004, 1.305, Zf + 0.004], [x + 0.05, 1.2225, z + 0.045]], c));
  ['blue', 'orange', 'blue', 'white', 'blue', 'rougeBouton'].forEach((c, i) => { const X = x - 0.092 + i * 0.0042, dz = (i % 3) * 0.003; fil([[X, 0.815, z + 0.03], [X, 0.75, z + 0.03 + dz], [X + 0.004, 0.66, z + 0.034 + dz], [X + 0.03, 0.602, z + 0.036 + dz], [X + 0.11, 0.588, z + 0.036 + dz]], c, 0.0019); });
  for (const y of [0.76, 0.68]) g.add(boite(0.034, 0.013, 0.018, 'noir', [x - 0.08, y, z + 0.033], 0.005));
  g.add(boite(0.03, 0.05, 0.04, 'goulotte', [x + 0.02, 0.585, z + 0.03], 0.002));
  return g;
}

function boitier() {
  const g = new THREE.Group(), e = 0.003, yc = (B.y0 + B.y1) / 2, zc = (ZB + ZF) / 2;
  // Cinq faces d'inox, trous des raccords.
  g.add(boite(B.L, HB, e, 'inox', [B.x, yc, ZB + e / 2]), boite(e, HB, B.P, 'inox', [B.x - B.L / 2 + e / 2, yc, zc]), boite(e, HB, B.P, 'inox', [BD - e / 2, yc, zc]), boite(B.L, e, B.P, 'inox', [B.x, B.y0 + e / 2, zc]));
  const dessus = S.plate(B.L, B.P, e, M('inox'), { holes: [[XC - B.x, ZC - zc, 0.026]] }); dessus.position.set(B.x, B.y1 - e / 2, zc); g.add(dessus);
  // Cadre de façade, lèvre relevée qui reçoit le joint de porte.
  const a = B.L / 2, b = HB / 2;
  const cadre = S.extrude([[-a, -b], [a, -b], [a, b], [-a, b]], e, M('inox'), { holes: [[[-a + 0.04, -b + 0.034], [-a + 0.04, b - 0.034], [a - 0.05, b - 0.034], [a - 0.05, -b + 0.034]]] });
  cadre.position.set(B.x, yc, ZF - e / 2); g.add(cadre);
  const xm = B.x - 0.005, l = B.L - 0.09, h = HB - 0.068;
  g.add(boite(l + 0.004, 0.002, 0.011, 'inox', [xm, yc + h / 2, ZF + 0.0045]), boite(l + 0.004, 0.002, 0.011, 'inox', [xm, yc - h / 2, ZF + 0.0045]), boite(0.002, h, 0.011, 'inox', [xm - l / 2, yc, ZF + 0.0045]), boite(0.002, h, 0.011, 'inox', [xm + l / 2, yc, ZF + 0.0045]));
  // Film d'huile brun et doré sur le bord droit du cadre et le flanc, plus noir autour des ferrures (photo).
  const brun = (c, l, k, al, ferr) => {
    c.fillStyle = 'rgba(122,88,34,.5)'; c.fillRect(0, 0, l, k);
    for (let i = 0; i < 26; i++) coulure(c, al, al() * l, al() * k * 0.8, k * (0.06 + 0.25 * al()), 3 + 8 * al(), al() < 0.5 ? '64,42,18' : '150,112,44', 0.5);
    for (let i = 0; i < 3200; i++) { const r = 0.4 + 1.3 * al() ** 3; c.fillStyle = `rgba(${al() < 0.75 ? '30,20,12' : '196,160,84'},${0.35 + 0.5 * al()})`; c.beginPath(); c.ellipse(al() * l, al() * k, r, r * (1 + al()), 0, 0, 7); c.fill(); }
    for (const y of ferr) { const Q = ((B.y1 - y) / HB) * k; for (let i = 0; i < 10; i++) coulure(c, al, al() * l, Q + 0.03 * 1000 * al(), k * (0.03 + 0.09 * al()), 4 + 6 * al(), '34,21,12', 0.8); }
  };
  g.add(calque('cadre-d', 0.047, HB - 0.004, [BD - 0.0245, yc, ZF + 0.0004], (c, l, k, al) => brun(c, l, k, al, [1.475, 1.34, 1.09]), { res: 1000, graine: 12, rugosite: 0.42 }));
  g.add(calque('cadre-h', B.L - 0.05, 0.03, [B.x - 0.024, B.y1 - 0.0165, ZF + 0.0004], (c, l, k, al) => { c.fillStyle = 'rgba(112,86,42,.34)'; c.fillRect(0, 0, l, k); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(36,26,16,${0.2 + 0.5 * al()})`; c.fillRect(al() * l, k * (1 - al() ** 2), 1 + 2 * al(), 1 + al()); } }, { graine: 13 }));
  g.add(calque('boitier-d', B.P - 0.004, HB - 0.004, [BD + 0.0006, yc, zc], (c, l, k, al) => { c.fillStyle = 'rgba(70,20,20,.35)'; c.fillRect(0, 0, l, k); for (let i = 0; i < 22; i++) coulure(c, al, al() * l, 0, k * (0.4 + 0.6 * al()), 3 + 7 * al(), al() < 0.5 ? '40,22,14' : '104,74,34', 0.55); }, { rot: [0, Math.PI / 2, 0], graine: 14 }));
  // Moraillon à cadenas au bord droit (photo).
  g.add(boite(0.034, 0.062, 0.003, 'inox', [BD - 0.02, 1.34, ZF + 0.0015], 0.001), S.tube([[BD - 0.02, 1.357, ZF], [BD - 0.02, 1.357, ZF + 0.011], [BD - 0.02, 1.348, ZF + 0.016], [BD - 0.02, 1.332, ZF + 0.016], [BD - 0.02, 1.323, ZF + 0.011], [BD - 0.02, 1.323, ZF]], 0.0032, M('acierZinc'), { seg: 30, radial: 10, ends: 'none' }));
  // Intérieur : platine blanche, colonne de commande, puis CB1 et contacteur à droite.
  const int = new THREE.Group(); int.position.z = ZB + 0.01;
  int.add(boite(B.L - 0.05, HB - 0.06, 0.003, 'blancTole', [B.x, yc, 0.0125]), relais());
  const x = B.x + 0.105, zi = 0.014;
  // CB1 : boîtier moulé, manette rotative qui traverse la porte par le trou rond.
  int.add(boite(0.105, 0.21, 0.075, 'ivoire', [x, 1.33, zi + 0.0375], 0.004), boite(0.082, 0.1, 0.018, 'ivoire', [x, 1.36, zi + 0.083], 0.004), boite(0.108, 0.026, 0.055, 'noir', [x, 1.425, zi + 0.03], 0.002));
  for (const s of [-1, 0, 1]) int.add(boite(0.024, 0.032, 0.05, 'noir', [x + s * 0.034, 1.242, zi + 0.03], 0.001), cyl(0.0068, 0.012, 'acierZinc', [x + s * 0.034, 1.245, zi + 0.074], 'z', { seg: 6 }), boite(0.017, 0.03, 0.006, 'copper', [x + s * 0.034, 1.217, zi + 0.035]));
  const zm = ZF + 0.014 - ZB - 0.01;                      // plan de la porte, dans ce repère
  int.add(cyl(0.008, zm - zi - 0.06, 'acierZinc', [x - 0.012, 1.445 - 0.05, (zm + zi + 0.08) / 2 + 0.006], 'z'));
  const man = grp(boite(0.036, 0.036, 0.012, 'acierZinc', [0, 0, 0], 0.003), tour([[0, 0], [0.0175, 0], [0.0175, 0.01], [0.015, 0.013], [0, 0.013]], 'acierZinc', [0, 0, 0.006], 'z', 30), cyl(0.006, 0.003, 'boulon', [0, 0, 0.0195], 'z', { seg: 6 }));
  const bras = S.rod([0.006, -0.006, 0.004], [0.052, -0.026, 0.01], 0.0062, M('noir')); man.add(bras, S.ball(0.0062, M('noir'), { pos: [0.052, -0.026, 0.01] }), boite(0.026, 0.024, 0.004, 'acierZinc', [-0.001, -0.011, -0.004], 0.002));
  man.position.set(x - 0.012, 1.395, zm - 0.006); int.add(man);
  int.add(boite(0.09, 0.085, 0.004, 'blancTole', [x + 0.002, 1.385, zi + 0.094], 0.001));
  int.add(boite(0.034, 0.04, 0.003, 'blancTole', [x - 0.013, 1.352, zm - 0.012]));
  int.add(etiquette('cb1', 0.034, 0.02, [x - 0.013, 1.361, zm - 0.0099], (c, w, k) => { c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, k); ecrire(c, 'CB1', w / 2, k * 0.54, 210, '#15130f'); salir(c, w, k, { n: 30, voile: 2 }); }, { fond: 0xeceae4, px: 256 }));
  int.add(etiquette('hmcp', 0.034, 0.018, [x - 0.013, 1.342, zm - 0.0099], (c, w, k) => { c.fillStyle = '#c22b2b'; c.fillRect(0, 0, w, k); ecrire(c, 'HMCP', w / 2, k * 0.54, 78, '#f2d6d2'); salir(c, w, k, { n: 40, voile: 2 }); }, { fond: 0xc22b2b, px: 256 }));
  // Contacteur 100-D140.
  const yc2 = 0.93;
  int.add(boite(0.125, 0.225, 0.09, 'ivoire', [x, yc2, zi + 0.045], 0.004), boite(0.108, 0.17, 0.045, 'ivoire', [x, yc2 + 0.004, zi + 0.11], 0.005), boite(0.138, 0.05, 0.07, 'ivoire', [x, yc2 + 0.03, zi + 0.036], 0.003), boite(0.138, 0.03, 0.07, 'ivoire', [x, yc2 - 0.05, zi + 0.036], 0.003));
  int.add(etiquette('contacteur', 0.1, 0.16, [x, yc2 + 0.004, zi + 0.1331], (c, w, k) => {
    c.fillStyle = '#d3d1c7'; c.fillRect(0, 0, w, k); ecrire(c, '100-D140', w * 0.09, k * 0.1, 46, '#4b4a46', { aligne: 'left', gras: 700 });
    c.fillStyle = '#35373a'; c.beginPath(); c.arc(w / 2, k * 0.42, 40, 0, 7); c.fill(); c.strokeStyle = '#8f8d85'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#7b7972'; for (let i = 0; i < 9; i++) c.fillRect(w * 0.09, k * (0.22 + i * 0.018), 60 + ((i * 37) % 50), 5);
    ecrire(c, 'CE', w * 0.16, k * 0.62, 44, '#6b6962', { gras: 700 }); for (let i = 0; i < 13; i++) c.fillRect(w * 0.09, k * (0.68 + i * 0.0145), w * (0.55 + ((i * 53) % 27) / 100), 5);
    ['2 T1', '4 T2', '6 T3'].forEach((t, i) => ecrire(c, t, w * (0.18 + i * 0.32), k * 0.94, 34, '#4b4a46', { gras: 700 }));
    salir(c, w, k, { n: 130, voile: 5 });
  }, { fond: 0xd3d1c7 }));
  for (const [y0, s2] of [[yc2 + 0.115, 1], [yc2 - 0.115, -1]]) for (const s of [-1, 0, 1]) int.add(boite(0.02, 0.032, 0.005, 'acierZinc', [x + s * 0.036, y0 + s2 * 0.012, zi + 0.075]), S.bolt(0.0085, 0.01, M('boulon'), { axis: 'z', washer: true, pos: [x + s * 0.036, y0 + s2 * 0.015, zi + 0.0775] }));
  // Relais de surcharge dessous, puis barres et conducteurs.
  int.add(boite(0.125, 0.085, 0.095, 'ivoire', [x, 0.745, zi + 0.0475], 0.004), cyl(0.011, 0.006, 'noir', [x - 0.03, 0.752, zi + 0.097], 'z'), cyl(0.0065, 0.008, 'rougeBouton', [x + 0.028, 0.76, zi + 0.098], 'z'), cyl(0.0065, 0.008, 'blue', [x + 0.028, 0.738, zi + 0.098], 'z'));
  for (const s of [-1, 0, 1]) {
    const X = x + s * 0.036, c = ['noir', 'rougeBouton', 'blue'][s + 1];
    int.add(S.tube([[X, 1.215, zi + 0.036], [X, 1.17, zi + 0.045], [X, 1.12, zi + 0.075], [X, 1.063, zi + 0.074]], 0.0055, M(c), { seg: 24, radial: 10, ends: 'none' }));
    int.add(boite(0.016, 0.036, 0.005, 'acierZinc', [X, 0.792, zi + 0.073]));
    int.add(S.tube([[X, 0.708, zi + 0.05], [X, 0.67, zi + 0.055], [X + 0.02 + s * -0.012, 0.62, zi + 0.06], [B.x + 0.05 - s * 0.012, 0.59, zi + 0.06], [B.x - 0.1, 0.578 - s * 0.0, zi + 0.045 + s * 0.012]], 0.005, M(c), { seg: 34, radial: 10, ends: 'none' }));
  }
  // Conducteurs du câble 600 V, du presse-étoupe au disjoncteur.
  for (const s of [-1, 0, 1]) int.add(S.tube([[XC + s * 0.009, B.y1 - 0.004, ZC - ZB - 0.01], [XC + s * 0.012, 1.51, ZC - ZB - 0.02], [x + s * 0.03, 1.47, zi + 0.06], [x + s * 0.034, 1.432, zi + 0.045]], 0.0055, M(['noir', 'rougeBouton', 'blue'][s + 1]), { seg: 26, radial: 10, ends: 'none' }));
  g.add(int, presseEtoupe([XC, B.y1, ZC], [0, 1, 0], RC, 'acierZinc'));
  return g;
}

function porte() {
  const g = new THREE.Group(), x0 = B.x - B.L / 2 + 0.012, x1 = BD - 0.045, y0 = B.y0 + 0.022, y1 = B.y1 - 0.022, L = x1 - x0, H = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = ZF + 0.014;
  const xt = B.x + 0.093, yt = 1.395;
  // Vitre de plexiglas, trou rond de la manette.
  const sh = new THREE.Shape(); sh.moveTo(-L / 2 + 0.004, -H / 2 + 0.004); sh.lineTo(L / 2 - 0.004, -H / 2 + 0.004); sh.lineTo(L / 2 - 0.004, H / 2 - 0.004); sh.lineTo(-L / 2 + 0.004, H / 2 - 0.004);
  const t = new THREE.Path(); t.absarc(xt - x, yt - y, 0.047, 0, 2 * Math.PI, true); sh.holes.push(t);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false, curveSegments: 40 }), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / L + 0.5, p.getY(i) / H + 0.5);
  geo.translate(x, y, z - 0.002);
  g.add(new THREE.Mesh(geo, vitre()));
  g.add(S.ring(0.0485, 0.0465, 0.0046, M('goulotte'), { axis: 'z', seg: 48, pos: [xt, yt, z] }));
  // Cadre d'inox en U autour de la vitre.
  for (const s of [1, -1]) g.add(boite(L, 0.02, 0.0016, 'inox', [x, y + s * (H / 2 - 0.01), z + 0.0032]), boite(L, 0.002, 0.016, 'inox', [x, y + s * (H / 2 - 0.001), z - 0.003], 0.0008), boite(0.02, H - 0.04, 0.0016, 'inox', [x + s * (L / 2 - 0.01), y, z + 0.0032]), boite(0.002, H, 0.016, 'inox', [x + s * (L / 2 - 0.001), y, z - 0.003], 0.0008));
  // Deux ferrures à vis fendue au bord droit, comme sur la photo ; charnière continue à gauche.
  for (const yy of [1.475, 1.09]) {
    g.add(boite(0.05, 0.058, 0.003, 'inox', [x1 + 0.012, yy, z + 0.0055], 0.0012), boite(0.003, 0.058, 0.02, 'inox', [x1 + 0.038, yy, z - 0.003], 0.001), boite(0.024, 0.036, 0.003, 'acierZinc', [x1 + 0.012, yy - 0.004, z + 0.0085], 0.001));
    g.add(visFendue(0.0085, [x1 + 0.012, yy + 0.009, z + 0.01], yy > 1.3 ? 0.25 : -0.1), S.ring(0.0058, 0.0032, 0.0016, M('noir'), { axis: 'z', pos: [x1 + 0.012, yy - 0.014, z + 0.0098] }));
  }
  const nd = 26, noeuds = []; for (let i = 0; i < nd; i++) noeuds.push(S.cyl(0.0042, H / nd - 0.0012, M('inox'), { seg: 14, pos: [x0 - 0.0035, y0 + (i + 0.5) * (H / nd), z - 0.007] }));
  g.add(S.merged(noeuds, M('inox')));
  // DANGER 600 VOLTS.
  g.add(etiquette('danger600', 0.142, 0.117, [B.x + 0.098, 1.215, z + 0.0026], (c, l, h) => {
    c.fillStyle = '#e9e8e3'; c.fillRect(0, 0, l, h); c.fillStyle = '#16171a'; c.fillRect(8, 8, l - 16, h * 0.42);
    c.fillStyle = '#f1efe9'; c.beginPath(); c.ellipse(l / 2, h * 0.227, l * 0.42, h * 0.165, 0, 0, 7); c.fill(); c.fillStyle = '#c51a20'; c.beginPath(); c.ellipse(l / 2, h * 0.227, l * 0.405, h * 0.148, 0, 0, 7); c.fill();
    ecrire(c, 'DANGER', l / 2, h * 0.235, 88, '#f5f3ee', { gras: 700 }); ecrire(c, '600', l / 2, h * 0.58, 100, '#c51a20', { gras: 700, etroit: 1.1 }); ecrire(c, 'VOLTS', l / 2, h * 0.84, 96, '#c51a20', { gras: 700 });
    c.strokeStyle = '#8d8c86'; c.lineWidth = 3; c.strokeRect(2, 2, l - 4, h - 4); salir(c, l, h, { n: 170, voile: 4, force: 0.18 });
  }, { fond: 0xe2dcd6, rugosite: 0.35 }));
  return g;
}
let VITRE = null;
/** Plexiglas un peu sale : voile dans le bas et les coins, coulures, zone essuyée. */
function vitre() {
  if (VITRE) return VITRE;
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = 'rgba(150,156,153,.27)'; g.fillRect(0, 0, 512, 1024);
    const b = g.createLinearGradient(0, 620, 0, 1024); b.addColorStop(0, 'rgba(150,143,130,0)'); b.addColorStop(1, 'rgba(150,143,130,.4)'); g.fillStyle = b; g.fillRect(0, 620, 512, 404);
    for (const [x, y, r, o] of [[0, 0, 300, 0.32], [512, 60, 220, 0.26], [500, 1000, 340, 0.3], [20, 960, 300, 0.32], [180, 560, 150, 0.12]]) { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(140,132,118,${o})`); d.addColorStop(1, 'rgba(140,132,118,0)'); g.fillStyle = d; g.fillRect(0, 0, 512, 1024); }
    let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const x = al() * 512, y = al() * 400, h = 120 + al() * 560, d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, 'rgba(120,112,98,0)'); d.addColorStop(0.2, `rgba(120,112,98,${0.06 + 0.12 * al()})`); d.addColorStop(1, 'rgba(120,112,98,0)'); g.fillStyle = d; g.fillRect(x, y, 1.5 + al() * 5, h); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(116,108,94,${0.15 + 0.4 * al()})`; g.beginPath(); g.arc(al() * 512, 1024 * (1 - al() ** 1.7), 0.5 + 1.5 * al() ** 3, 0, 7); g.fill(); }
    map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  }
  VITRE = new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : 0xb9c0bd, map, transparent: true, opacity: map ? 1 : 0.3, roughness: 0.18, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.12, depthWrite: false });
  VITRE.name = 'aee-vitre';
  return VITRE;
}

const RG = 0.03, RA = 0.0155, XG = BD + 0.085;           // conduit gris Ø 60 mm, câbles armés Ø 31 mm
function conduit() {
  const g = new THREE.Group(), y = 1.44, r = 0.0385, Rc = 0.05, x0 = BD;
  // Coude à 90 degrés sorti du flanc du boîtier : contre-écrou, bourrelet, coude, écrou de compression.
  g.add(poser(S.nut(0.1, 0.011, M('galva')), [x0 + 0.0055, y, ZC], [1, 0, 0]), poser(tour([[0, 0], [0.043, 0], [0.0455, 0.002], [0.0455, 0.012], [0.043, 0.014], [0, 0.014]], 'galva', null, 'y', 40), [x0 + 0.011, y, ZC], [1, 0, 0]));
  const xc = XG - Rc, pts = [[x0 + 0.02, y, ZC], [xc, y, ZC]]; for (let i = 1; i <= 9; i++) { const a = (i / 9) * (Math.PI / 2); pts.push([xc + Rc * Math.sin(a), y - Rc * (1 - Math.cos(a)), ZC]); } pts.push([XG, y - Rc - 0.012, ZC]);
  const coude = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), 40, r, 32), M('galva')); coude.geometry.userData.edgeAngle = 80; g.add(coude);
  const yb = y - Rc - 0.004;
  g.add(tour([[0.02, 0], [0.0445, 0], [0.0465, 0.003], [0.0465, 0.012], [0.044, 0.0145], [0.02, 0.0145]], 'galva', [XG, yb - 0.006, ZC], 'y', 40));
  g.add(S.cyl(0.0505, 0.034, M('galva'), { seg: 8, pos: [XG, yb - 0.025, ZC] }), tour([[0.0302, 0], [0.043, 0], [0.047, 0.004], [0.047, 0.012], [0.0302, 0.012], [0.0302, 0]], 'galva', [XG, yb - 0.052, ZC], 'y', 40));
  // Gaine grise jusqu'au presse-étoupe du plancher, un peu cintrée.
  const pe = presseEtoupe([XG, C.sol + 0.005, ZC], [0, 1, 0], RG, 'galva'), yh = yb - 0.03;
  g.add(pe, souple([[XG, yh, ZC], [XG, yh - 0.09, ZC], [XG + 0.004, 1.1, ZC + 0.01], [XG + 0.012, 0.8, ZC + 0.018], [XG + 0.008, 0.48, ZC + 0.012], [XG, 0.27, ZC], [XG, C.sol + 0.02, ZC]], RG, 'gaine-grise', { pas: 0.03, radial: 28, haut: new THREE.Vector3(0, 0, 1) }));
  // Deux câbles armés : ils sortent du flanc du boîtier, tombent en se croisant derrière le conduit et remontent sous le transformateur.
  const zt = ZB + 0.062, k = RA / 0.0125, zT = ZB + 0.1, bague = (p, d) => { const b = grp(poser(S.nut(0.04 * k, 0.0075, M('acierZinc')), [0, 0.0037, 0]), tour([[0, 0.0075], [0.0165 * k, 0.0075], [0.0165 * k, 0.024], [0.0188 * k, 0.025], [0.0188 * k, 0.041], [0.0165 * k, 0.0445], [0.0129 * k, 0.0455], [0.0129 * k, 0.017], [0, 0.017]], 'acierZinc', null, 'y', 32), S.bolt(0.006, 0.009, M('boulon'), { axis: 'z', pos: [0, 0.033, 0.0188 * k] })); return poser(b, p, d); };
  for (const [ys, xe, m] of [[1.35, 0.43, [[0.105, 1.338, 0], [0.18, 1.265, 0.002], [0.212, 1.14, 0.004], [0.197, 1.0, 0.003], [0.16, 0.85, 0], [0.125, 0.7, -0.004], [0.118, 0.46, 0], [0.17, 0.312, 0.012], [0.294, 0.256, 0.026], [0.418, 0.306, 0.035]]], [1.262, 0.295, [[0.09, 1.25, 0.004], [0.14, 1.185, 0.012], [0.158, 1.08, 0.022], [0.142, 0.93, 0.03], [0.105, 0.78, 0.033], [0.083, 0.62, 0.035], [0.088, 0.45, 0.037], [0.124, 0.352, 0.038], [0.2115, 0.316, 0.038], [0.299, 0.352, 0.038]]]]) {
    const a = [x0, ys, zt], b = [xe, T.y0, zT];
    g.add(bague(a, [1, 0, 0]), bague(b, [0, -1, 0]));
    const P = [[x0 + 0.022, ys, zt], [x0 + 0.06, ys, zt], ...m.map(([X, yy, dz]) => [x0 + X, yy, zt + dz]), [xe, T.y0 - 0.07, zT], [xe, T.y0 - 0.022, zT]];
    g.add(souple(P, RA, 'gaine-armee', { pas: 0.0028, radial: 20, relief: feuillard(RA, 0.003, 0.0155, 0.45) }));
  }
  // Étiquette jaune de tension enroulée sur le premier câble.
  const tag = tour([[RA + 0.0003, -0.015], [RA + 0.0012, -0.015], [RA + 0.0012, 0.015], [RA + 0.0003, 0.015], [RA + 0.0003, -0.015]], 'jaunePlast'); poser(tag, [x0 + 0.1585, 1.09, zt + 0.0215], [-0.02, -1, 0.05]); g.add(tag);
  return g;
}

function transformateur() {
  const g = new THREE.Group(), { x, L, y0, y1, P } = T, H = y1 - y0, yc = (y0 + y1) / 2, zc = ZB + 0.006 + P / 2, zf = ZB + 0.006 + P;
  g.add(boite(L, H, P, 'galva', [x, yc, zc], 0.003), boite(L + 0.012, 0.004, P + 0.012, 'galva', [x, y1 + 0.002, zc], 0.0015), boite(L + 0.012, 0.022, 0.003, 'galva', [x, y1 - 0.007, zf + 0.0045], 0.001));
  for (const s of [1, -1]) g.add(boite(0.003, 0.022, P + 0.012, 'galva', [x + s * (L / 2 + 0.0045), y1 - 0.007, zc], 0.001));
  // Couvercle vissé de façade, ouïes en bas.
  g.add(boite(L - 0.014, H - 0.05, 0.003, 'galva', [x, yc - 0.012, zf + 0.0015], 0.0012));
  const ou = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const b = S.box(0.15, 0.0075, 0.006, M('galva'), { r: 0.002, pos: [x + s * 0.092, y0 + 0.03 + i * 0.016, zf + 0.004] }); b.rotation.x = 0.5; ou.push(b); g.add(boite(0.148, 0.004, 0.0004, 'noir', [x + s * 0.092, y0 + 0.0245 + i * 0.016, zf + 0.0032])); }
  g.add(S.merged(ou, M('galva')));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(visFendue(0.0048, [x + a * (L / 2 - 0.017), yc - 0.012 + b * (H / 2 - 0.036), zf + 0.003], a + b));
  g.add(boite(0.05, 0.05, 0.006, 'galva', [x - 0.13, y1 + 0.02, ZB + 0.008]), boite(0.05, 0.05, 0.006, 'galva', [x + 0.13, y1 + 0.02, ZB + 0.008]));
  // Étiquette jaune déchirée.
  g.add(etiquette('transfo', 0.26, 0.167, [x + 0.01, y1 - 0.125, zf + 0.0036], (c, l, h) => {
    c.beginPath(); c.moveTo(18, 6); let s = 11; const al = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let X = 40; X < l; X += 22) c.lineTo(X, 4 + al() * 5); c.lineTo(l - 4, h - 6); for (let X = l - 20; X > 160; X -= 18) c.lineTo(X, h - 4 - al() * 6);
    for (const [X, Q] of [[150, h - 40], [128, h - 34], [120, h - 78], [92, h - 96], [96, h - 128], [70, h - 150], [40, h - 146], [28, h - 178], [8, h - 196], [14, 90], [4, 60], [16, 34]]) c.lineTo(X, Q); c.closePath(); c.clip();
    c.fillStyle = '#e0b90f'; c.fillRect(0, 0, l, h); c.fillStyle = '#b3401f'; c.beginPath(); c.ellipse(l / 2, h * 0.17, l * 0.31, h * 0.125, 0, 0, 7); c.fill(); c.fillStyle = '#e0b90f'; c.beginPath(); c.ellipse(l / 2, h * 0.17, l * 0.295, h * 0.106, 0, 0, 7); c.fill();
    ecrire(c, 'DANGER', l / 2, h * 0.178, 56, '#b3401f'); ecrire(c, 'TRANSFORMATEUR', l / 2, h * 0.42, 54, '#17150f', { etroit: 0.95 }); ecrire(c, '600 VOLTS', l * 0.57, h * 0.63, 62, '#17150f'); ecrire(c, '120 VOLTS', l * 0.57, h * 0.85, 62, '#17150f');
    c.fillStyle = '#17150f'; c.fillRect(0, h * 0.735, l, 3); salir(c, l, h, { n: 380, voile: 8, teinte: '92,82,62', force: 0.35 });
  }, { fond: 0xd2b01c, decoupe: true }));
  return g;
}

/** Crochet au mur : plaque d'ancrage bombée, bout de boulon et écrou, tige Ø 16 mm pliée en J ; le câble repose au creux. */
function crochet(x, i) {
  const g = plaque([0.05, -0.08, 0.03][i], i === 1 ? 'plaqueRouille' : 'galva'), y = Y_CR + 0.115;
  // J : soudé à plat sur le bas de la plaque, sort, creux sous le câble, remonte devant.
  const zc = Z_CR, R = RC + 0.0085, yo = -0.115, J = [[0.0, -0.045, 0.0155], [0, -0.075, 0.0155]];
  J.push([0, yo + 0.02, zc - R - 0.026], [0, yo + 0.0, zc - R - 0.006]);
  for (let k = 1; k <= 9; k++) { const a = Math.PI + (k / 10) * Math.PI; J.push([0, yo + R * Math.sin(a), zc + R * Math.cos(a)]); }
  J.push([0, yo + 0.012, zc + R + 0.001], [0, yo + 0.05, zc + R + 0.008]);
  const tj = S.tube(J, 0.008, M('acierZinc'), { seg: 70, radial: 14, ends: 'none', tension: 0.5 }); g.add(tj, S.ball(0.008, M('acierZinc'), { pos: J.at(-1) }), S.ball(0.008, M('acierZinc'), { pos: J[0] }));
  for (const s of [1, -1]) g.add(S.weld([[s * 0.0075, -0.047, 0.008], [s * 0.0075, -0.073, 0.008]], 0.004, M('galva')));
  g.position.set(x, y, 0);
  return g;
}

function boiteDefaut() {
  const g = new THREE.Group(), { x, L, H, P, y } = G, yc = y + H / 2, e = 0.002, z0 = 0.012, zc = z0 + P / 2, zf = z0 + P;
  g.add(boite(L, H, P - 0.024, 'gris', [x, yc, zc - 0.012], 0.003));
  // Pattes murales.
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(boite(0.032, 0.05, 0.004, 'gris', [x + a * 0.13, yc + b * (H / 2 + 0.018), z0 - 0.002], 0.001), S.bolt(0.01, 0.014, M('boulon'), { axis: 'z', washer: true, pos: [x + a * 0.13, yc + b * (H / 2 + 0.024), z0] }));
  // Porte à bords pliés, larmier au-dessus.
  const zp = zf - 0.01;
  g.add(boite(L + 0.008, H + 0.008, 0.02, 'gris', [x, yc, zp], 0.0035), boite(L - 0.004, H - 0.004, 0.003, 'noir', [x, yc, zp - 0.0112]));
  g.add(boite(L + 0.02, 0.003, 0.045, 'gris', [x, y + H + 0.0075, zf - 0.016], 0.001), boite(L + 0.02, 0.008, 0.003, 'gris', [x, y + H + 0.004, zf + 0.006], 0.001));
  for (const b of [-1, 1]) for (const [k, l] of [[-0.02, 0.018], [0, 0.018], [0.02, 0.018]]) g.add(cyl(0.0055, l, 'acierZinc', [x - L / 2 - 0.0085, yc + b * 0.15 + k, zp - 0.006], 'y', { seg: 16 }));
  for (const b of [-1, 1]) g.add(boite(0.012, 0.056, 0.003, 'acierZinc', [x - L / 2 - 0.0065, yc + b * 0.15, zp - 0.012]));
  // Poignée quart de tour et moraillon à cadenas, à droite.
  const xp = x + L / 2 - 0.03;
  g.add(boite(0.032, 0.1, 0.006, 'noir', [xp, yc - 0.02, zf + 0.003], 0.003), tour([[0, 0], [0.013, 0], [0.013, 0.012], [0.011, 0.014], [0, 0.014]], 'noir', [xp, yc + 0.008, zf + 0.006], 'z', 28), boite(0.017, 0.074, 0.011, 'noir', [xp, yc - 0.022, zf + 0.0215], 0.005), cyl(0.005, 0.0015, 'boulon', [xp, yc + 0.008, zf + 0.0275], 'z'));
  g.add(boite(0.022, 0.03, 0.003, 'acierZinc', [x + L / 2 + 0.012, yc + 0.1, zp + 0.004], 0.001), S.ring(0.0075, 0.0045, 0.0036, M('acierZinc'), { axis: 'z', pos: [x + L / 2 + 0.014, yc + 0.1, zp + 0.004] }));
  g.add(calque('gfb-face', L - 0.004, H - 0.004, [x, yc, zf + 0.0003], (c, l, k, al) => { for (let i = 0; i < 16; i++) coulure(c, al, al() * l, 0, k * (0.08 + 0.5 * al() ** 2), 2 + 4 * al(), al() < 0.4 ? ROUILLE : '52,49,45', 0.4); projections(c, al, l, k, k * 0.4, 160, TERRE, 0.45); }, { graine: 15 }));
  // Étiquette, voyants, boutons.
  g.add(etiquette('gfb', 0.27, 0.19, [x - 0.02, yc + 0.115, zf + 0.0006], (c, l, h) => {
    c.fillStyle = '#e9e7e0'; c.fillRect(0, 0, l, h); c.fillStyle = '#e8b90e'; c.fillRect(0, 0, l, h * 0.27); ecrire(c, 'ATTENTION', l / 2, h * 0.145, 72, '#17150f', { etroit: 1.05 });
    ecrire(c, 'PROTECTION DE DÉFAUT', l / 2, h * 0.39, 37, '#1b1a17'); ecrire(c, 'À LA TERRE  600 V', l / 2, h * 0.54, 37, '#1b1a17'); ecrire(c, 'ESSAI À CHAQUE QUART', l / 2, h * 0.74, 32, '#1b1a17', { gras: 700 }); ecrire(c, 'RÉARMER APRÈS DÉCLENCHEMENT', l / 2, h * 0.88, 25, '#1b1a17', { gras: 700 });
    c.strokeStyle = '#17150f'; c.lineWidth = 5; c.strokeRect(4, 4, l - 8, h - 8); salir(c, l, h, { n: 160, voile: 5, force: 0.2 });
  }, { fond: 0xe6dfc4 }));
  const yb = yc - 0.075, plaq = (n, t, X, l = 0.062) => etiquette(n, l, 0.02, [X, yb + 0.036, zf + 0.0006], (c, w, k) => { c.fillStyle = '#1b1c1e'; c.fillRect(0, 0, w, k); ecrire(c, t, w / 2, k * 0.54, k * 0.56, '#ecebe6', { gras: 700, etroit: 0.92 }); salir(c, w, k, { n: 25, voile: 2 }); }, { fond: 0x2a2b2d, px: 256 });
  const X = [x - 0.135, x - 0.062, x + 0.015, x + 0.092];
  g.add(plaq('g-marche', 'MARCHE', X[0]), plaq('g-defaut', 'DÉFAUT', X[1]), plaq('g-essai', 'ESSAI', X[2]), plaq('g-rearm', 'RÉARMER', X[3]));
  const vert = M('green').clone(); vert.name = 'aee-voyant-vert'; vert.emissive.setHex(0x0b7a2c); vert.emissiveIntensity = 0.7; vert.roughness = 0.2;
  [vert, 'lampRed'].forEach((m, i) => g.add(tour([[0, 0], [0.0155, 0], [0.0155, 0.005], [0.013, 0.009], [0, 0.009]], 'acierZinc', [X[i], yb, zf], 'z', 32), tour([[0, 0.009], [0.0112, 0.009], [0.0112, 0.016], [0.0095, 0.0195], [0.005, 0.0212], [0, 0.0216]], m, [X[i], yb, zf], 'z', 28)));
  ['jaunePlast', 'noir'].forEach((m, i) => g.add(tour([[0, 0], [0.0155, 0], [0.0155, 0.007], [0.0135, 0.01], [0.0115, 0.01], [0.0115, 0.006], [0, 0.006]], 'acierZinc', [X[i + 2], yb, zf], 'z', 32), tour([[0, 0.006], [0.0108, 0.006], [0.0108, 0.0145], [0.0098, 0.0155], [0, 0.0148]], m, [X[i + 2], yb, zf], 'z', 28)));
  g.add(presseEtoupe([x - 0.1, y, 0.11], [0, -1, 0], RC), presseEtoupe([x + 0.1, y, 0.11], [0, -1, 0], RC));
  return g;
}

function arretUrgence() {
  const g = new THREE.Group(), { x, y } = AU, zf = 0.006 + 0.075;
  g.add(boite(0.17, 0.21, 0.005, 'gris', [x, y, 0.0035], 0.002), S.boltSet([[-0.07, 0.09], [0.07, 0.09], [-0.07, -0.09], [0.07, -0.09]].map(([a, b]) => [x + a, y + b, 0.006]), 0.008, 0.008, M('boulon'), { axis: 'z' }));
  g.add(boite(0.11, 0.11, 0.05, 'jaunePlast', [x, y, 0.031], 0.006), boite(0.113, 0.113, 0.022, 'jaunePlast', [x, y, 0.07], 0.006), boite(0.106, 0.106, 0.002, 'noir', [x, y, 0.0578]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(visFendue(0.0038, [x + a * 0.046, y + b * 0.046, zf], a * b));
  // Plaque ronde ARRÊT D'URGENCE sous le champignon.
  const e = etiquette('estop', 0.1, 0.1, [x, y, zf + 0.0006], (c, l) => {
    c.fillStyle = '#e6b413'; c.fillRect(0, 0, l, l); const arcTexte = (t, a0, sens, R) => { for (let i = 0; i < t.length; i++) { const a = a0 + sens * (i - (t.length - 1) / 2) * 0.235; c.save(); c.translate(l / 2 + R * Math.sin(a), l / 2 - R * Math.cos(a)); c.rotate(sens > 0 ? a : a + Math.PI); ecrire(c, t[i], 0, 0, 58, '#15130e'); c.restore(); } };
    arcTexte('ARRÊT', 0, 1, l * 0.435); arcTexte("D'URGENCE", Math.PI, -1, l * 0.435); salir(c, l, l, { n: 60, voile: 3 });
  }, { fond: 0xe6b413 }); g.add(e);
  // Champignon Ø 60 mm.
  g.add(tour([[0, 0], [0.0165, 0], [0.0165, 0.012], [0, 0.012]], 'noir', [x, y, zf], 'z', 32));
  g.add(tour([[0, 0.012], [0.0265, 0.012], [0.0288, 0.0135], [0.03, 0.017], [0.03, 0.0225], [0.0285, 0.0268], [0.025, 0.03], [0.018, 0.0328], [0.009, 0.0342], [0, 0.0346]], 'rougeBouton', [x, y, zf], 'z', 56));
  const f = etiquette('fleches', 0.034, 0.034, [x, y, zf + 0.0353], (c, l) => { c.clearRect(0, 0, l, l); c.strokeStyle = c.fillStyle = '#f0e9e4'; c.lineWidth = 24; for (const a of [0, 2.094, 4.189]) { c.beginPath(); c.arc(l / 2, l / 2, l * 0.34, a, a + 1.25); c.stroke(); const b = a + 1.42; c.save(); c.translate(l / 2 + l * 0.34 * Math.cos(b), l / 2 + l * 0.34 * Math.sin(b)); c.rotate(b); c.beginPath(); c.moveTo(-42, -30); c.lineTo(42, -30); c.lineTo(0, 40); c.fill(); c.restore(); } }, { fond: 0xc4141a, decoupe: true, px: 256 }); g.add(f);
  g.add(presseEtoupe([x, y - 0.055, 0.031], [0, -1, 0], 0.0075, 'noir'));
  return g;
}

/** Crochet de plastique jaune : platine vissée, bec en J où repose le câble de commande. */
function crochetPlastique(x) {
  const g = new THREE.Group(), z = 0.034;
  g.add(boite(0.032, 0.095, 0.006, 'jaunePlast', [0, 0.02, 0.004], 0.0025), visFendue(0.0055, [0, 0.055, 0.007], 0.7), visFendue(0.0055, [0, 0.03, 0.007], 0.2));
  const R = 0.0075 + 0.0055, p = [];
  const ext = [], int = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI * 1.02; int.push([z + 0.0082 * Math.cos(a), 0.0082 * Math.sin(a)]); ext.push([z + (R + 0.003) * Math.cos(a), (R + 0.003) * Math.sin(a)]); }
  p.push([0.006, 0.012], [z - 0.0082, 0.004], ...int, [z + 0.0085, 0.02], [z + 0.012, 0.027], [z + 0.0165, 0.025], [z + 0.0162, 0.01], ...ext.reverse(), [0.006, -0.016]);
  const c = S.extrude(p, 0.022, M('jaunePlast'), { bevel: 0.0014 }); c.rotation.y = -Math.PI / 2; g.add(c);
  g.position.set(x, Y_CP, 0);
  return { g, y: Y_CP, z };
}

/** Appuis, en repère de P03 : le roc et son treillis y affleurent le plan des fixations. */
const APPUIS = [...X_CR.map((x) => [x, Y_CR + 0.115, 0.14]), [G.x, G.y + G.H / 2, 0.32], [AU.x, AU.y, 0.16], ...X_CP.map((x) => [x, Y_CP, 0.08]), ...CROCHETS.map((c) => [c.x, c.fil - 0.06, 0.09])];
/** Paroi à droite de la console : crête haute au droit du câble, plus basse au-delà ; le coffret gris est en plein mur. */
const adouci = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DECOR = {
  x: [-1.42, 3.9], haut: (x) => 2.4 + 0.05 * Math.sin(x * 2.3 + 1) - 0.52 * adouci(2.45, 3.6, x), appuis: APPUIS,
  nappes: [[-1.29, 2.5, 2.3], [2.29, 3.76, 1.78]],
  plaques: [[-0.42, 1.74, -0.35], [1.24, 1.74, -0.2], [2.4, 1.66, 0.5], [1.02, 0.78, 0.12], [-0.62, 0.72, -0.3], [2.4, 0.42, 0.2], [2.86, 1.93, -0.1], [3.52, 1.42, 0.35], [3.5, 0.6, -0.15], [0.1, 0.36, 0.45]],
};
/** Emprise du sol commun, et câble d'alimentation : du coffret au pied de la paroi, puis vers la machine, sous les déblais. */
export const SOL_X = [-3.45, 4.12], PIED_CONSOLE = [C.x, 0.02 + C.P / 2, C.L / 2, C.P / 2 - 0.02];
export const ALIM = () => vivre([[G.x + 0.1, G.y - 0.6 * RC, 0.11], [G.x + 0.1, 0.95, 0.11], [G.x + 0.1, 0.74, 0.114], [3.115, 0.48, 0.13], [3.13, 0.25, 0.165], [3.19, 0.085, 0.22], [3.32, RC, 0.28], [3.5, RC, 0.3], [3.66, RC, 0.27], [3.76, 0.004, 0.26], [3.85, -0.055, 0.268], [3.9, -0.075, 0.273]], 0.008, 6, [[G.x + 0.1, G.y, 0.11], [3.19, 0.085, 0.22], [3.5, RC, 0.3], [3.9, -0.075, 0.273]]);

export function P03(api, { sol: avecSol = true } = {}) {
  api.add(paroi(DECOR));
  if (avecSol) api.add(sol(SOL_X, [-0.66, 1.12], { appuis: [PIED_CONSOLE], lignes: [[ALIM().slice(10), RC]], flaques: [[1.7, 0.66, 0.5, 0.12, 0.05]], cailloux: 260 }));
  const pose = (o) => { o.position.x += C.x; return o; };
  api.part('3', pose(armoire()), [0, 0, 0]);
  api.part('4', pose(boitier()), [0, 0, 0.35]);
  api.part('5', pose(porte()), [0, 0, 0.62]);
  api.part('6', pose(conduit()), [0, 0, 0.2]);
  api.part('7', pose(transformateur()), [0.12, 0, 0.5]);
  X_CR.forEach((x, i) => api.part('2', crochet(x, i), [0, 0.16, 0]));
  api.part('8', boiteDefaut(), [0.25, 0, 0.15]);
  api.part('9', arretUrgence(), [0.12, 0, 0.12]);
  X_CP.forEach((x) => api.part('10', crochetPlastique(x).g, [0, -0.1, 0]));

  // Câble 600 V : console → toit → trois crochets → boîte de défaut à la terre.
  const base = 0x2b2b2c, xa = C.x + XC, opt = { tuile: 1.4, boue: [base, 0.05], pas: 0.02, radial: 24 };
  // Portée sur les crochets, 140 mm de flèche ; la gaine garde un grand rayon, mais elle a servi : ondulations inégales.
  const f = 0.14, zs = Z_CR, yc = Y_CR, [h1, h2, h3] = X_CR, xg = G.x - 0.1;
  const l1 = [[xa, 1.81, ZC], [xa, 1.9, ZC], [xa + 0.015, 2.04, ZC - 0.004], [xa + 0.08, 2.17, ZC - 0.02], [xa + 0.23, 2.265, ZC - 0.06], [xa + 0.47, 2.262, 0.27], [xa + 0.83, 2.17, 0.17], [xa + 1.14, 2.112, 0.105], [h1, yc, zs], [h1 + 0.18, yc - 0.05, zs + 0.002], [h1 + 0.66, yc - f, zs + 0.012], [h2 - 0.2, yc - 0.05, zs + 0.002], [h2, yc, zs], [h2 + 0.18, yc - 0.042, zs + 0.002], [h2 + 0.84, yc - f + 0.012, zs + 0.014], [h3 - 0.18, yc - 0.05, zs + 0.002], [h3, yc, zs], [h3 + 0.15, yc - 0.045, 0.085], [h3 + 0.27, yc - 0.19, 0.092], [h3 + 0.33, yc - 0.43, 0.1], [h3 + 0.35, 1.2, 0.12], [h3 + 0.42, 0.84, 0.13], [h3 + 0.55, 0.61, 0.135], [h3 + 0.7, 0.545, 0.13], [h3 + 0.84, 0.635, 0.118], [xg, 0.82, 0.111], [xg, 0.94, 0.11], [xg, G.y - 0.6 * RC, 0.11]].map(V);
  const c1 = souple(vivre([[xa, B.y1 + 0.6 * RC, ZC], [xa, (B.y1 + C.H) / 2, ZC], ...l1], 0.011, 2, [[xa, B.y1, ZC], [xa, 1.75, ZC], [xa, 1.88, ZC], ...X_CR.map((x) => [x, yc, zs]), [xg, G.y - 0.05, 0.11], [xg, G.y - 0.2, 0.112]]), RC, 'gaine-600v', { ...opt, haut: V([0, 0, 1]) });
  api.part('1', c1, [0, 0.2, 0]);
  // Alimentation : de la boîte au pied de la paroi, puis vers la machine ; elle disparaît sous les déblais, bout capuchonné.
  const l2 = ALIM(), fin = l2.at(-1), sens = l2.at(-2).clone().sub(fin).normalize();
  const g2 = grp(souple(l2, RC, 'gaine-600v', { ...opt, graine: 3, haut: V([0, 0, 1]) }));
  g2.add(poser(tour([[0.99 * RC, -0.085], [RC + 0.004, -0.085], [RC + 0.006, -0.082], [RC + 0.006, 0.02], [RC + 0.003, 0.032], [0.016, 0.04], [0, 0.042], [0, 0.006], [0.99 * RC, 0.006], [0.99 * RC, -0.085]], 'noir', null, 'y', 32), fin, sens.clone().negate()), poser(tour([[RC + 0.0055, -0.07], [RC + 0.0075, -0.07], [RC + 0.0075, -0.058], [RC + 0.0055, -0.058], [RC + 0.0055, -0.07]], 'acierZinc', null, 'y', 32), fin, sens.clone().negate()));
  api.part('1', g2, [0.2, 0.05, 0.1]);

  // Câble de commande : flanc droit de la console → deux crochets de plastique → arrêt d'urgence.
  const r = 0.0075, xf = C.x + C.L / 2, ye = 1.2, pA = presseEtoupe([xf, ye, 0.2], [1, 0, 0], r, 'noir');
  const zp = 0.034, [q1, q2] = X_CP;
  const l3 = [[xf + 0.6 * r, ye, 0.2], [xf + 0.05, ye, 0.198], [xf + 0.13, ye - 0.018, 0.17], [xf + 0.24, ye - 0.028, 0.1], [xf + 0.36, ye - 0.004, 0.05], [q1, Y_CP, zp], [q1 + 0.14, Y_CP - 0.032, zp], [(q1 + q2) / 2, Y_CP - 0.055, zp], [q2 - 0.14, Y_CP - 0.032, zp], [q2, Y_CP, zp], [q2 + 0.14, Y_CP - 0.045, zp], [-0.08, Y_CP - 0.115, zp], [0.07, Y_CP - 0.135, zp], [0.16, Y_CP - 0.105, zp], [0.194, Y_CP - 0.055, 0.032], [AU.x, Y_CP - 0.018, 0.031], [AU.x, AU.y - 0.055 - 0.6 * r, 0.031]].map(V);
  api.part('11', grp(souple(l3, r, 'gaine-commande', { pas: 0.012, radial: 14 }), pA), [0, -0.1, 0]);
  void Y;
  return { view: { dir: [0.16, 0.2, 0.97] } };
}
