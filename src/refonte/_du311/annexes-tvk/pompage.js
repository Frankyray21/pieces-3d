// P208, P210, P212, P272 (TVK) et P334, P336, P376 (roues) : groupe de pompage 60 HP et ses adaptateurs.
// Groupe : axe vertical ; origine au centre de la face C du moteur, ventilateur en haut, pompes en bas (y < 0).
// Refoulement de la pompe 100 cc vers +X, aspiration vers -X ; pompe 74 cc tournée de 180°.
import { S, THREE, M, G, T, P, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, disque, cylE, conge, rr, arc, poser, cannele, visCreuse, trousC, torique, texte, imprime, barre } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
import { prise, vers, plus, hexa, cylY, maleJic, brideFendue, collet, collierT, cannelure, tuyau, fonte } from './pieces.js';
import { gaine } from '../../_commun/raccords.js';

const BRIDE_POMPE = -0.2, PAS_POMPE = 0.35, YP1 = 0.26, YP2 = 0.177, X1 = 0.098, X2 = 0.09; // cotes relevées sur P272 et P208
/** Carcasse nervurée : un seul contour en peigne, ailettes parallèles par quartier. */
function peigne(ri, re, n, w) {
  const c = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2, ca = Math.cos(a), sa = Math.sin(a), pt = (x, y) => c.push([x * ca - y * sa, x * sa + y * ca]);
    for (let i = 0; i < n; i++) {
      const t = (-0.63 + (1.26 * i) / (n - 1)) * re, b = Math.sqrt(ri * ri - t * t * 0.7), h = Math.sqrt(re * re - t * t);
      pt(b, t - w * 0.7); pt(h, t - w * 0.4); pt(h, t + w * 0.4); pt(b, t + w * 0.7);
    }
  }
  return c;
}
/** Moteur électrique TEFC à face C ; boite : 'x' (côté, TVK) ou 'z' (opposé aux pattes, roues). Pattes vers -Z. */
function moteur(l, m, boite, marque) {
  const g = G(), sg = l ? 72 : 56, yb = 0.07, yh = 0.47;
  // flasque avant : bride C percée, emboîtement, cloche
  g.add(S.lathe([[0.105, 0.012], [0.132, 0.012], [0.134, 0], [0.156, 0], [0.159, -0.005], [0.174, -0.005], [0.178, 0], [0.178, 0.022], [0.172, 0.027], [0.19, 0.045], [0.198, 0.07], [0.105, 0.07], [0.105, 0.012]], m, { seg: sg }));
  g.add(S.lathe([[0.034, 0.03], [0.05, 0.02], [0.062, 0.03], [0.105, 0.05], [0.105, 0.07], [0.034, 0.07], [0.034, 0.03]], m, { seg: l ? 18 : 36 }));
  if (!l) g.add(S.boltCircle(8, 0.1397, 0.014, 0.002, 'black', { axis: '-y', pos: [0, 0.0014, 0], phase: PI / 8, washer: false, head: 'socket' }));
  g.add(ty(peigne(0.193, 0.233, l ? 11 : 15, 0.0042), yh - yb, m, { y: (yb + yh) / 2 }));
  g.add(cylY(0.197, yb, yh, m, sg));
  // bossages diagonaux : oreilles boulonnées des deux flasques, plats usinés
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2, q = (o) => P(o, null, [0, -a, 0]);
    g.add(q(G(bloc(0.165, 0.226, 0.045, 0.1, -0.024, 0.024, m, 0.008), bloc(0.19, 0.216, 0.1, yh, -0.021, 0.021, m, 0.004), bloc(0.185, 0.231, yh - 0.05, yh + 0.012, -0.022, 0.022, m, 0.008), visDir([[0.213, 0.045, 0]], [0, -1, 0], 0.0127, 'zinc'))));
    if (!l) g.add(q(G(bloc(0.21, 0.229, 0.16, 0.2, -0.018, 0.018, m, 0.004), tz([[0.214, yh + 0.012], [0.238, yh + 0.012], [0.226, yh + 0.07], [0.214, yh + 0.09]], 0.03, m), visDir([[0.236, yh + 0.036, 0]], [1, 0, 0], 0.008, 'zinc'))));
  }
  // capot du ventilateur et grille
  g.add(S.lathe([[0.2, yh], [0.229, yh], [0.231, yh + 0.004], [0.231, yh + 0.075], [0.226, yh + 0.095], [0.19, 0.685], [0.168, 0.71], [0.15, 0.716], [0.13, 0.716], [0.13, 0.712], [0.165, 0.703], [0.184, 0.68], [0.2, 0.6], [0.2, yh]], m, { seg: sg }));
  g.add(cylY(0.134, 0.69, 0.7, 'black', 28));
  for (let i = 0; i < (l ? 6 : 11); i++) { const n = l ? 6 : 11, r = 0.022 + (0.108 * i) / (n - 1); g.add(T(new THREE.Mesh(new THREE.TorusGeometry(r, 0.0021, l ? 4 : 6, l ? 24 : 40), mat(m)), [0, 0.715, 0], [PI / 2, 0, 0])); }
  for (let i = 0; i < 4; i++) g.add(P(bloc(0, 0.133, 0.71, 0.7165, -0.006, 0.006, m, 0.001), null, [0, (i * PI) / 2, 0]));
  g.add(cylY(0.022, 0.708, 0.718, m, 20));
  // pattes (vers -Z) : deux semelles percées reliées à la carcasse
  for (const s of [-1, 1]) {
    g.add(ty(conge([[s * 0.09, -0.15], [s * 0.21, -0.165], [s * 0.21, -0.232], [s * 0.12, -0.232]].map(([x, z]) => [x, z]), 0.01).reverse(), 0.05, m, { y: 0.13 }), ty(conge([[s * 0.09, -0.15], [s * 0.21, -0.165], [s * 0.21, -0.232], [s * 0.12, -0.232]], 0.01).reverse(), 0.05, m, { y: 0.435 }));
    g.add(bloc(s * 0.13, s * 0.22, 0.1, 0.465, -0.246, -0.226, m, 0.006));
    if (!l) g.add(...[0.13, 0.16, 0.42, 0.445].map((y) => cylE('z', -0.247, -0.2455, 0.0085, s * 0.178, y, 'black', 14)));
  }
  // boîte à bornes : embase, corps, couvercle bombé à quatre vis
  const b = G(bloc(-0.075, 0.075, 0.12, 0.27, 0.19, 0.245, m, 0.008), tz(conge([[-0.105, 0.085], [0.105, 0.085], [0.105, 0.335], [-0.105, 0.335]], 0.022), 0.05, m, { z: 0.268, bevel: 0.002 }), tz(conge([[-0.112, 0.078], [0.112, 0.078], [0.112, 0.342], [-0.112, 0.342]], 0.026), 0.008, 'rubber', { z: 0.296 }), tz(conge([[-0.112, 0.078], [0.112, 0.078], [0.112, 0.342], [-0.112, 0.342]], 0.026), 0.022, m, { z: 0.31, bevel: 0.003 }), tz(conge([[-0.085, 0.105], [0.085, 0.105], [0.085, 0.315], [-0.085, 0.315]], 0.03), 0.02, m, { z: 0.33, bevel: 0.006 }));
  b.add(vis([[-0.096, 0.095, 0.323], [0.096, 0.095, 0.323], [0.096, 0.325, 0.323], [-0.096, 0.325, 0.323]], 0.008, { axis: 'z' }), vers([0, 0.083, 0.268], [0, -1, 0], hexa(0.05, -0.002, 0.016, 'zinc'), cylY(0.018, 0.014, 0.034, 'black')));
  if (marque && !l) b.add(T(texte('WEG', 0.11, 0.04, { fond: '#1b7096', encre: '#e8eef2', cadre: true }), [0, 0.21, 0.3465]));
  g.add(P(b, null, [0, boite === 'x' ? -PI / 2 : 0, 0]));
  // anneau de levage, plaque signalétique (muette)
  g.add(P(G(T(S.torus(0.021, 0.006, 'zinc', { axis: 'x' }), [0, 0.385, 0.256]), cylE('z', 0.2, 0.24, 0.009, 0, 0.385, 'zinc', 12)), null, [0, boite === 'x' ? 0.35 : PI / 2 - 0.3, 0]));
  if (!l) g.add(T(S.nameplate(0.1, 0.06, { material: 'inox' }), [0.236, 0.27, 0.0], [0, PI / 2, 0]));
  // bout d'arbre 2 3/8 po avec rainure
  g.add(S.lathe([[0, -0.112], [0.0275, -0.112], [0.0302, -0.1095], [0.0302, 0.03], [0, 0.03]], 'steel', { seg: l ? 16 : 32 }));
  return g;
}
/** Pompe à pistons axiaux (série 90 cm³) : arbre vers +Y, face de bride à y = 0. pp, pa : largeurs des ports. */
function pompe(l, { R, yj, yp, ye, X, vp, va, dp, da, relais, L }) {
  const g = G(), m = 'blackCast', sg = l ? 44 : 52, k = R / 0.1;
  // bride SAE à quatre pattes ouvertes, centrage Ø 127, arbre cannelé
  const f = 0.078, e = 0.02, c = [];
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, ca = Math.cos(a), sa = Math.sin(a); for (const [x, y] of [[f, -f + e], [f, f - e]]) c.push([x * ca - y * sa, x * sa + y * ca]); }
  const bw = conge(c, 0.005);
  g.add(ty(bw, 0.019, m, { y: -0.0095, trous: [0, 1, 2, 3].map((i) => [Math.cos(PI / 4 + (i * PI) / 2) * 0.081, Math.sin(PI / 4 + (i * PI) / 2) * 0.081, 0.0072]) }), S.lathe([[0, 0], [0.0625, 0], [0.0635, -0.001 + 0.0125], [0.062, 0.0127], [0.036, 0.0127], [0.034, 0.006], [0.018, 0.006], [0, 0.006]], 'steel', { seg: sg }));
  g.add(l ? cylY(0.0159, 0, 0.056, 'steel') : cannele(0.0159, 0.012, 0.056, 14, 'steel', 0.16), cylY(0.0185, 0, 0.014, 'steel'));
  // carter fondu : cloche, nervures obliques, bossages de drain
  const q0 = R * 1.03, nf = l ? 20 : 64;
  g.add(fonte([[-0.0185, 0.03, 0.03, 1], [-0.0186, R * 0.66, R * 0.66, 0.9], [yj * 0.2, R * 0.7, R * 0.7, 0.9], [yj * 0.33, R * 0.86, R * 0.86, 0.95], [yj * 0.46, R * 0.965, R * 0.965, 0.95], [yj * 0.62, R * 0.985, R * 0.985, 0.88], [yj * 0.84, R * 0.985, R * 0.985, 0.8], [yj * 0.93, q0, q0, 0.62], [yj + 0.006, q0, q0, 0.6]], m, nf));
  // pattes obliques sous la bride, bossages latéraux du carter (axe du plateau) et couvercles ronds
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; for (const s of [-1, 1]) g.add(P(tz(conge([[0.05, -0.017], [0.074, -0.017], [R * 0.93, yj * 0.42], [R * 0.6, yj * 0.42]].reverse(), 0.005), 0.026, m, { z: s * 0.043, bevel: 0.004 }), null, [0, a, 0])); }
  for (const s of [-1, 1]) g.add(vers([s * R * 0.72, yj * 0.6, -R * 0.2], [s, 0, 0], cylY(0.034, 0, R * 0.36, m, 28)));
  // plan de joint, culasse, oreilles et vis creuses
  const q = R * 1.03, cj = conge([[-q, -q], [q, -q], [q, q], [-q, q]], R * 0.32, 6);
  g.add(ty(cj, 0.022, m, { y: yj, bevel: 0.002 }), ty(conge([[-q * 0.97, -q * 0.97], [q * 0.97, -q * 0.97], [q * 0.97, q * 0.97], [-q * 0.97, q * 0.97]], R * 0.36, 6), 0.02, m, { y: yj - 0.022, bevel: 0.002 }));
  g.add(ty(conge([[-R * 0.86, -R * 0.72], [R * 0.86, -R * 0.72], [R * 0.86, R * 0.72], [-R * 0.86, R * 0.72]], R * 0.2, 5), Math.abs(ye - yj) - 0.03, m, { y: (ye + yj) / 2 - 0.015, bevel: 0.003 }));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(T(cylY(0.0145 * k, -0.02, 0, m, 16), [a * q * 0.78, yj - 0.03, b * q * 0.78]), T(P(visCreuse(0.016 * k, 0.004, 'blackOxide'), null, [PI, 0, 0]), [a * q * 0.78, yj - 0.05, b * q * 0.78]));
  // plaquettes des ports : refoulement +X, aspiration -X, faces usinées, taraudages
  const port = (s, [ha, hb], d, o) => {
    const w = ha + 0.036, h = hb + 0.042;
    g.add(tx(conge([[-w / 2, yp - h / 2], [w / 2, yp - h / 2], [w / 2, yp + h / 2], [-w / 2, yp + h / 2]], 0.01, 4), Math.abs(X) - R * 0.55 - 0.0008, m, { x: s * (X + R * 0.55 - 0.0008) / 2, bevel: 0.001 }));
    g.add(tx(conge([[-w / 2 + 0.002, yp - h / 2 + 0.002], [w / 2 - 0.002, yp - h / 2 + 0.002], [w / 2 - 0.002, yp + h / 2 - 0.002], [-w / 2 + 0.002, yp + h / 2 - 0.002]], 0.009, 4), 0.001, 'steel', { x: s * (X - 0.0005) }));
    g.add(cylE('x', s * (X - 0.004), s * (X + 0.0003), d / 2, yp, 0, 'gunmetal', 28), cylE('x', s * (X - 0.004), s * (X + 0.0006), d * 0.33, yp, 0, 'black', 20));
    if (!l) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(cylE('x', s * (X - 0.004), s * (X + 0.0004), o, yp + (b * hb) / 2, (a * ha) / 2, 'black', 12));
  };
  port(1, vp, dp, 0.006); port(-1, va, da, 0.0065);
  // bossages de drain, en façade (+Z) et vers -Z
  const yt = yj * 0.55, zt = R * 1.06;
  g.add(vers([0, yt, R * 0.55], [0, 0, 1], fonte([[0, 0.046, 0.05, 0.5], [R * 0.42, 0.037, 0.04, 0.6], [R * 0.49, 0.03, 0.03, 0.95], [R * 0.51 - 0.0008, 0.028, 0.028, 1], [R * 0.51 - 0.0006, 0.01, 0.01, 1]].map(([y, a, b, k]) => [y, a, b, k]), m, nf), cylY(0.021, R * 0.51 - 0.004, R * 0.51, 'steel', 22)));
  // bloc du compensateur (-Z) : deux tiroirs, vis de réglage à contre-écrou, orifice LS (X)
  const zc = -R * 0.9, yc = yj + 0.03;
  g.add(bloc(-0.035, 0.035, yc - 0.07, yc + 0.045, zc - 0.03, zc + 0.03, m, 0.006), bloc(-0.03, 0.03, yc - 0.055, yc + 0.06, zc - 0.062, zc - 0.028, m, 0.006), bloc(-0.024, 0.024, yc - 0.095, yc - 0.05, zc - 0.052, zc + 0.006, 'darkSteel', 0.004));
  for (const x of [-0.015, 0.015]) g.add(vers([x, yc + 0.058, zc - 0.045], [0, 1, 0], cylY(0.0125, -0.02, 0.006, 'darkSteel', 18), hexa(0.013, 0.004, 0.01, 'zinc'), cylY(0.0035, 0.008, 0.016, 'zinc', 10)));
  g.add(vers([0, yc, zc - 0.062], [0, 0, -1], cylY(0.0105, -0.004, 0.0035, 'steel', 18)));
  if (!l) g.add(vis([[-0.026, yc - 0.03, zc - 0.03], [0.026, yc - 0.03, zc - 0.03]], 0.006, { axis: '-z', tete: 'socket', rondelle: false }), T(S.nameplate(0.05, 0.04, { material: 'zinc' }), [R * 0.35, ye + 0.03, R * 0.72 + 0.0036]), vers([-R * 0.45, yj - 0.036, R * 0.73], [0, 0, 1], hexa(0.02, 0, 0.012, 'zinc'), cylY(0.008, 0, 0.004, 'zinc')));
  // entraînement arrière (100 cc) ou couvercle à quatre vis (74 cc)
  if (relais) { const a = 0.078; g.add(ty(conge([[-a, -a], [a, -a], [a, a], [-a, a]], 0.022, 5), 0.026, m, { y: -L + 0.013, trous: [[0, 0, 0.0637]] }), cylY(0.0637, -L + 0.012, -L + 0.026, 'darkSteel', 32)); if (!l) for (const s of [-1, 1]) for (const z of [-0.03, 0.03]) g.add(visDir([[s * a, -L + 0.013, z]], [s, 0, 0], 0.01, 'blackOxide')); }
  else g.add(S.lathe([[0, ye - 0.008], [0.036, ye - 0.008], [0.038, ye - 0.006], [0.049, ye - 0.006], [0.052, ye - 0.003], [0.052, ye + 0.006], [0, ye + 0.006]], 'darkSteel', { seg: 32 }), l ? G() : vis([0, 1, 2, 3].map((i) => [Math.cos(i * PI / 2 + 0.5) * 0.027, ye - 0.008, Math.sin(i * PI / 2 + 0.5) * 0.027]), 0.008, { axis: '-y', tete: 'socket', rondelle: false }));
  return { o: fondre(g), pr: { P: [[X, yp, 0], [1, 0, 0]], S: [[-X, yp, 0], [-1, 0, 0]], T: [[0, yt, zt], [0, 0, 1]], LS: [[0, yc, zc - 0.0655], [0, 0, -1]] } };
}
const D100 = { R: 0.1, yj: -0.2, yp: -YP1, ye: -0.326, X: X1, vp: [0.0667, 0.0318], va: [0.0889, 0.0508], dp: 0.032, da: 0.063, relais: true, L: PAS_POMPE };
const D74 = { R: 0.085, yj: -0.122, yp: -YP2, ye: -0.235, X: X2, vp: [0.0524, 0.0262], va: [0.0778, 0.0429], dp: 0.025, da: 0.05, relais: false, L: 0.235 };

function groupe(std) {
  return (api, o = {}) => {
    const l = !!o.ensemble, y1 = BRIDE_POMPE, y2 = BRIDE_POMPE - PAS_POMPE;
    api.part('4', fondre(moteur(l, std ? 'black' : 'grey', std ? 'z' : 'x', std)), [0, 0.5, 0]);
    // lanterne : deux brides, tube à deux regards, goussets de soudure
    const g = G(ty(rr(0.356, 0.356, 0.1779, 14), 0.018, 'rougeMRI', { y: -0.009, trous: [[0, 0, 0.09], ...trousC(4, 0.1397, 0.0085, PI / 4)] }), S.lathe([[0.088, -0.18], [0.105, -0.18], [0.105, -0.017], [0.088, -0.017], [0.088, -0.18]], 'rougeMRI', { seg: l ? 28 : 56 }));
    const bp = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * 2 * PI; bp.push([Math.max(-0.112, Math.min(0.112, Math.cos(a) * 0.123)), Math.sin(a) * 0.123]); }
    g.add(ty(bp, 0.022, 'rougeMRI', { y: y1 + 0.011, trous: [[0, 0, 0.0638], ...trousC(4, 0.081, 0.007, PI / 4)] }));
    if (!l) { g.add(S.weldRing(0.106, 0.008, 'rougeMRI', { pos: [0, -0.018, 0] }), S.weldRing(0.106, 0.008, 'rougeMRI', { pos: [0, y1 + 0.022, 0] })); for (const s of [-1, 1]) g.add(tx(conge([[-0.03, -0.14], [0.03, -0.14], [0.03, -0.06], [-0.03, -0.06]], 0.015), 0.002, 'black', { x: s * 0.1045 })); }
    api.part('5', fondre(g), [0, 0.12, 0]);
    const a = pompe(l, D100), b = pompe(l, D74);
    api.part('1', T(G(a.o), [0, y1, 0]), [0, -0.25, 0]);
    const c2 = std ? 1 : -1; // roues : les deux aspirations du même côté (P334 et vue du bas de P208)
    api.part('2', T(G(b.o), [0, y2, 0], [0, std ? 0 : PI, 0]), [0, -0.6, 0]);
    if (!l) {
      api.part('3', torique(0.0645, 0.0016, y2 + 0.006, 'rubber'), [0, -0.42, 0]);
      api.part('6', poser(api, std ? 'P336' : 'P210', [0, -0.127, 0], null, o), [0, 0.3, 0]);
      const Lk = std ? 0.073 : 0.0635; api.part('7', bloc(-0.0079, 0.0079, -0.108, -0.108 + Lk, 0.0225, 0.0384, 'steel', 0.0008), [0, 0.4, 0.16]);
      if (std) {
        const c4 = (R, y, i, n = 4) => [Math.cos(PI / 4 + (i * 2 * PI) / n) * R, y, Math.sin(PI / 4 + (i * 2 * PI) / n) * R];
        for (let i = 0; i < 4; i++) {
          api.part('8', T(S.bolt(0.0159, 0.036, 'zinc', { axis: '-y' }), c4(0.1397, -0.022, i)), [0, -0.08, 0], { noLabel: i > 0 });
          api.part('9', bague(0.0135, 0.0082, -0.022, -0.018, 'zinc', 'y', [c4(0.1397, 0, i)[0], 0, c4(0.1397, 0, i)[2]], 20), [0, -0.05, 0], { noLabel: i > 0 });
        }
        for (const [y, k] of [[y1 - 0.019, 0], [y2 - 0.019, 1]]) for (let i = 0; i < 4; i++) {
          const p = c4(0.081, 0, i), e = k ? -0.62 : -0.27, nl = { noLabel: i > 0 || k > 0 };
          api.part('12', bague(0.0135, 0.0067, y - 0.0025, y, 'zinc', 'y', [p[0], 0, p[2]], 20), [0, e - 0.03, 0], nl);
          api.part('11', bague(0.0107, 0.0067, y - 0.0055, y - 0.0025, 'zinc', 'y', [p[0], 0, p[2]], 20), [0, e - 0.05, 0], nl);
          api.part('10', T(S.bolt(0.0127, 0.034, 'zinc', { axis: '-y' }), [p[0], y - 0.0055, p[2]]), [0, e - 0.08, 0], nl);
        }
      }
    }
    if (l && std) api.part('8', vis([0, 1, 2, 3].map((i) => [Math.cos(PI / 4 + i * PI / 2) * 0.1397, -0.018, Math.sin(PI / 4 + i * PI / 2) * 0.1397]), 0.0159, { axis: '-y' }), [0, 0, 0]);
    const pr = {};
    for (const [n, [p, d]] of Object.entries(a.pr)) pr[`${n}1`] = prise([p[0], p[1] + y1, p[2]], d);
    for (const [n, [p, d]] of Object.entries(b.pr)) pr[`${n}2`] = prise([c2 * p[0], p[1] + y2, c2 * p[2]], [c2 * d[0], d[1], c2 * d[2]]);
    pr.elec = std ? prise([0, 0.049, 0.268], [0, -1, 0]) : prise([-0.268, 0.049, 0], [0, -1, 0]);
    return { view: { prises: pr } };
  };
}
export const P208 = groupe(false), P334 = groupe(true);

// P210 / P336 : accouplement élastique à griffes ; axe Y, moyeu du moteur (2 3/8 po) en haut, origine au milieu.
export const P210 = (api) => {
  const griffe = (n, a0, y0, y1, r0, r1, da, m) => G(Array.from({ length: n }, (_, i) => { const a = a0 + (i * 2 * PI) / n, c = [...arc(0, 0, r1, ((a - da) * 180) / PI, ((a + da) * 180) / PI, 6), ...arc(0, 0, r0, ((a + da * 0.62) * 180) / PI, ((a - da * 0.62) * 180) / PI, 4)]; return ty(c, Math.abs(y1 - y0), m, { y: (y0 + y1) / 2, bevel: 0.001 }); }));
  const moyeu = (s, alesage, cle) => {
    const h = [0.0635, 0.0635, 0.054], trou = cle ? [...arc(0, 0, alesage, 105, 435, 28), [0.0079, alesage + 0.0072], [-0.0079, alesage + 0.0072]] : Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * 2 * PI, r = alesage * (i % 4 < 2 ? 0.9 : 1); return [Math.cos(a) * r, Math.sin(a) * r]; });
    const y = (a, b) => [s * a, s * b], bl = (r, a, b, bv = 0.0015) => { const [p, q] = y(a, b); return ty(arc(0, 0, r, 0, 354, 60), Math.abs(q - p), 'castIron', { y: (p + q) / 2, trous: [trou], bevel: bv }); };
    const g = G(bl(h[0], 0.019, 0.048), bl(h[0] * 0.965, 0.0475, 0.0525, 0), bl(h[2], 0.052, 0.078), griffe(3, s > 0 ? 0 : PI / 3, s * 0.02, s * 0.001, 0.024, 0.0585, 0.3, 'castIron'));
    g.add(vers([Math.cos(0.9) * h[2], s * 0.065, Math.sin(0.9) * h[2]], [Math.cos(0.9), 0, Math.sin(0.9)], cylY(0.0042, -0.004, 0.0004, 'black', 12)));
    if (!cle) g.add(P(bloc(0.017, 0.0545, s * 0.0782, s * 0.0785, -0.0008, 0.0008, 'black'), null, [0, 0.6, 0]));
    return fondre(g);
  };
  api.part('1', moyeu(1, 0.0303, true), [0, 0.14, 0]);
  api.part('2', moyeu(-1, 0.0161, false), [0, -0.14, 0]);
  const e = G(S.lathe([[0.05, -0.0045], [0.0625, -0.0045], [0.0635, -0.0035], [0.0635, 0.0035], [0.0625, 0.0045], [0.05, 0.0045], [0.05, -0.0045]], M.polymere, { seg: 48 }), S.shell(0.024, 0.019, 0.036, M.polymere, { seg: 30 }));
  for (let i = 0; i < 6; i++) e.add(P(G(tz(conge([[0.021, -0.0175], [0.0575, -0.0175], [0.0575, 0.0175], [0.021, 0.0175]], 0.003), 0.0165, M.polymere, { bevel: 0.0015 })), null, [0, (i * PI) / 3 + PI / 6, 0]));
  api.part('3', fondre(e), [0, 0, 0]);
};

// P212 : origine au centre de l'aspiration de la pompe 100 cc sur l'axe du groupe (axe X = sens de la machine).
export const P212 = (api, o = {}) => {
  const l = !!o.ensemble, seg = 24;
  const F = { pompe1: [[-X1, 0, 0], [1, 0, 0]], pompe2: [[X2, -0.267, 0], [-1, 0, 0]], reservoirD: [[-0.28, 0.47, -0.16], [0, 0, -1]], reservoirAv: [[0.29, 0.49, -1.13], [-1, 0, 0]], reservoirG: [[-0.28, 0.47, -1.36], [0, 0, 1]], pompeDiesel: [[0.56, 0.31, -1.36], [1, 0, 0]], ...(o.brides || {}) }; // brides : place réelle des orifices, donnée par le montage
  const T25 = { r: 0.0318, P: 0.042, A: 0.0889, B: 0.0508 }, T2 = { r: 0.0254, P: 0.0357, A: 0.0778, B: 0.0429 };
  /** Adaptateur : collet contre l'orifice, tube coudé, bout cannelé ; rend aussi le départ du boyau. */
  const adapt = ([p, d], B, rt, dir, L1, R, Lc = 0.075) => {
    const n = [-d[0], -d[1], -d[2]], g = G(vers(p, n, collet(B.r, B.P))), pts = [plus(p, n, 0.03)];
    let fin = plus(p, n, L1);
    if (dir) { const c = plus(p, n, L1); pts.push(c); fin = plus(c, dir, R); }
    pts.push(fin); const s = dir || n;
    if (Math.abs(rt - B.r) > 0.001) g.add(vers(plus(p, n, 0.03), n, S.lathe([[0, 0], [B.r, 0], [B.r, 0.004], [rt, 0.016], [0, 0.016]], 'zinc', { seg: 26 })));
    g.add(tuyau(pts, rt, 'zinc', { rc: R * 0.95, radial: 22 }), vers(fin, s, cannelure(rt * 1.02, -0.002, Lc - 0.01), S.torus(rt * 1.02, 0.0022, 'zinc', { pos: [0, 0.001, 0] })));
    return { o: fondre(g), p: plus(fin, s, 0.008), d: s, fin: plus(fin, s, 0.03) };
  };
  const a1 = adapt(F.reservoirD, T25, 0.0318, [0, -1, 0], 0.105, 0.085), a3 = adapt(F.pompe1, T25, 0.0318, [-0.707, 0.707, 0], 0.075, 0.045);
  const a2 = adapt(F.pompe2, T2, 0.0254, o.coude2 || [0, 0.98, -0.2], 0.125, 0.12), a5a = adapt(F.reservoirAv, T25, 0.0254, [0, -0.42, 0.9], 0.11, 0.1);
  const a5b = adapt(F.reservoirG, T25, 0.0254, [1, 0, 0], 0.09, 0.09), a4 = adapt(F.pompeDiesel, T2, 0.0254, null, 0.06, 0.05);
  const E = { a1: [0, 0.2, 0.2], a3: [-0.16, 0, 0.16], a2: [0.16, -0.12, 0.1], a5a: [0.2, 0.12, 0], a5b: [-0.1, 0.15, -0.2], a4: [0.2, -0.1, 0] };
  api.part('1', a1.o, E.a1); api.part('2', a2.o, E.a2); api.part('3', a3.o, E.a3); api.part('4', a4.o, E.a4); api.part('5', a5a.o, E.a5a); api.part('5', a5b.o, E.a5b);
  const bride = (ref, [p, d], B, vis2, e, tour = 0) => { const n = [-d[0], -d[1], -d[2]]; const g = vers(p, n, P(brideFendue(B.P * 0.985, B.A, B.B, { vis: vis2, L: 0.045 }), null, [0, tour, 0])); api.part(ref, fondre(g), e); };
  // grand entraxe horizontal, comme les plaquettes des pompes
  const tourner = (d) => (Math.abs(d[0]) > 0.5 ? PI / 2 : 0);
  bride('8', F.pompe2, T2, 0.0127, [0.08, -0.12, 0.1], tourner(F.pompe2[1])); bride('8', F.pompeDiesel, T2, 0.0127, [0.12, -0.1, 0], tourner(F.pompeDiesel[1]));
  for (const [f, e] of [[F.reservoirD, [0, 0.2, 0.1]], [F.pompe1, [-0.08, 0, 0.16]], [F.reservoirAv, [0.1, 0.12, 0]], [F.reservoirG, [-0.1, 0.15, -0.1]]]) bride('9', f, T25, 0.0127, e, tourner(f[1]));
  const asp = {}; // bouts cannelés, pour les tracés de la machine montée ; o.tubes : gaines déjà calculées, dans l'ordre
  // boyaux d'aspiration : enfilés sur les cannelures, serrés par les colliers à boulon en T ; chaque boyau suit son collier de départ
  const boy = (A, B, r, ref, m) => {
    asp[`asp${m}a`] = prise(A.p, A.d); asp[`asp${m}b`] = prise(B.p, B.d);
    const u = plus(A.p, A.d, 0.045), w = plus(B.p, B.d, 0.045), k2 = Math.min(0.4 * new THREE.Vector3(...u).distanceTo(new THREE.Vector3(...w)), 0.4);
    const c = new THREE.CubicBezierCurve3(new THREE.Vector3(...u), new THREE.Vector3(...plus(u, A.d, k2)), new THREE.Vector3(...plus(w, B.d, k2)), new THREE.Vector3(...w));
    const h = o.tubes?.[m - 1] || gaine([A.p, plus(A.p, A.d, 0.022), ...Array.from({ length: 13 }, (_, i) => c.getPoint(i / 12)), plus(B.p, B.d, 0.022), B.p], r, 'hose', { radial: l ? 14 : 24, pas: l ? 1.6 : 0.6 });
    const bague2 = (e) => vers(e.p, e.d, S.lathe([[r * 0.8, 0.0002], [r, 0.0002], [r, 0.003]], 'hose', { seg: 24 }));
    const co = (e) => vers(e.fin, e.d, collierT(r, 0.019, l));
    api.part(ref, G(o.sansBoyaux ? null : h, bague2(A), bague2(B), co(A)), [0, 0, 0], { labelAt: A.fin });
    api.part(ref, co(B), [0, 0, 0], { labelAt: B.fin });
  };
  boy(a1, a3, 0.0385, '7', 1); boy(a5a, a2, 0.0318, '6', 2); boy(a5b, a4, 0.0318, '6', 3);
  return { view: { prises: { ...Object.fromEntries(Object.entries(F).map(([k, [p, d]]) => [k, prise(p, d)])), ...asp } } };
};

// P272 / P376 : origine sur l'axe des pompes, face de bride de la pompe 100 cc (soit y = -0,200 dans P208).
const adaptateursP = (s74) => (api, o = {}) => {
  const l = !!o.ensemble, y1 = -YP1, y2 = -PAS_POMPE - YP2;
  const clapet = (s, X, y, [z, h, e], P, A, B, v) => {
    const x = s * X, xe = s * (X + e), g = G(tx(rr(z, h, 0.004, 3, 0, y), e, 'darkSteel', { x: (x + xe) / 2, trous: [[0, y, P * 0.62], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [(a * A) / 2, y + (b * B) / 2, v / 2 + 0.0006])] }));
    g.add(cylE('x', x + s * e * 0.25, xe - s * 0.006, P * 0.63, y, 0, 'steel', 24), cylE('x', xe - s * 0.007, xe - s * 0.004, P * 0.3, y, 0, 'black', 16));
    if (!l) g.add(S.torus(P * 0.8, 0.0016, 'rubber', { axis: 'x', pos: [xe + s * 0.0003, y, 0] }));
    return { o: fondre(g), f: [[xe, y, 0], [s, 0, 0]] };
  };
  const c1 = clapet(s74, X2, y2, [0.07, 0.056, 0.039], 0.0222, 0.0524, 0.0262, 0.0095), c2 = clapet(1, X1, y1, [0.09, 0.073, 0.05], 0.027, 0.0667, 0.0318, 0.0127);
  api.part('1', c1.o, [s74 * 0.07, 0, 0]); api.part('2', c2.o, [0.07, 0, 0]);
  const cde = ([p, d], r, P, s, L1, L2, J) => { const c = plus(p, d, L1), e = plus(c, s, L2); return { o: fondre(G(vers(p, d, collet(r, P)), tuyau([plus(p, d, 0.028), c, e], r, 'zinc', { rc: L1 * 0.8, radial: 18 }), vers(e, s, cylY(r * 1.06, -0.006, 0.004, 'zinc'), hexa(J * 2.3, 0, 0.018, 'zinc'), maleJic(J, 0.018, 'zinc')))), q: prise(plus(e, s, 0.0185), s) }; };
  const e3 = cde(c1.f, 0.0127, 0.0222, [0, 0, s74], 0.05, 0.05, 0.0167), e4 = cde(c2.f, 0.0159, 0.027, [0, 0.65, s74 * 0.76], 0.058, 0.058, 0.0167);
  api.part('3', e3.o, [s74 * 0.16, 0, 0]); api.part('4', e4.o, [0.18, 0, 0]);
  const br = ([p, d], P, A, B, v, L) => fondre(vers(p, d, G(T(brideFendue(P * 0.985, A, B, { vis: v, t: 0.018, L }), null, [0, PI / 2, 0]))));
  api.part('5', br(c1.f, 0.0222, 0.0524, 0.0262, 0.0095, 0.055), [s74 * 0.28, 0, 0]); api.part('6', br(c2.f, 0.027, 0.0667, 0.0318, 0.0127, 0.07), [0.3, 0, 0]);
  return { view: { prises: { pompe74: prise([s74 * X2, y2, 0], [-s74, 0, 0]), pompe100: prise([X1, y1, 0], [-1, 0, 0]), sortie74: e3.q, sortie100: e4.q } } };
};
export const P272 = adaptateursP(-1), P376 = adaptateursP(1);
