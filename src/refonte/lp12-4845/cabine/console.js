// P057 « Control Console Assembly » 626-5180 : console en tôle pliée, relevée sur la page 32 (1,24 à 1,28 mm/px).
// Repère propre : pied de la console à y = 0, face des commandes vers +Z, cadre motorisé vers +X.
import { S, G, T, P, C, PI, conge, rr, fondre, imprime, tuyau, THREE } from '../commun.js';
import { serie, boulonGeo, rondelleGeo, cintre, ruban, Q, cordon, tx, ty, tz } from './petit.js';

const t = 0.004, W = 0.3, H = 0.85, AR = -0.311, GEN = [-0.063, H], BAS = [0.05, 0.578], R = () => C.rouge;
const PEN = Math.atan2(BAS[0] - GEN[0], GEN[1] - BAS[1]), sP = (y) => (y - BAS[1]) / Math.cos(PEN);
/** Objet posé sur la face inclinée : x, hauteur y, dépassement d. */
const surPente = (o, x, y, d = 0) => { const s = sP(y); return P(o, [x, BAS[1] + s * Math.cos(PEN) + d * Math.sin(PEN), BAS[0] - s * Math.sin(PEN) + d * Math.cos(PEN)], [-PEN, 0, 0]); };
export const pointPente = (x, y, d = 0) => { const s = sP(y); return [x, BAS[1] + s * Math.cos(PEN) + d * Math.sin(PEN), BAS[0] - s * Math.sin(PEN) + d * Math.cos(PEN)]; };
const NP = [0, Math.sin(PEN), Math.cos(PEN)];

function manometre(cle) {
  const g = G(S.lathe([[0, -0.03], [0.026, -0.03], [0.026, 0], [0.0345, 0], [0.0345, 0.007], [0.0305, 0.0115], [0.029, 0.0085], [0, 0.0085]], 'black', { axis: 'z', seg: 32 }));
  g.add(T(imprime(`mano${cle}`, 0.057, 0.057, (c, w) => {
    c.fillStyle = '#f2f2ee'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.5, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#151515'; c.lineCap = 'butt';
    for (let i = 0; i <= 30; i++) { const a = PI * 0.75 + (i / 30) * PI * 1.5, r0 = i % 5 ? 0.41 : 0.36; c.lineWidth = w * (i % 5 ? 0.008 : 0.016); c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * r0, w / 2 + Math.sin(a) * w * r0); c.lineTo(w / 2 + Math.cos(a) * w * 0.46, w / 2 + Math.sin(a) * w * 0.46); c.stroke(); }
    c.font = `700 ${w * 0.085}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; [0, 1, 2, 3, 4, 5, 6].forEach((n) => { const a = PI * 0.75 + (n / 6) * PI * 1.5; c.fillText(n * 10, w / 2 + Math.cos(a) * w * 0.27, w / 2 + Math.sin(a) * w * 0.27); });
    c.font = `600 ${w * 0.06}px Arial`; c.fillText('PSI x100', w / 2, w * 0.75);
    c.save(); c.translate(w / 2, w / 2); c.rotate(PI * 0.75); c.fillRect(-w * 0.09, -w * 0.011, w * 0.44, w * 0.022); c.beginPath(); c.arc(0, 0, w * 0.045, 0, 7); c.fill(); c.restore();
  }, { fond: '#f2f2ee', px: 5000 }), [0, 0, 0.0092]));
  g.traverse((o) => { if (o.userData.imprime) o.geometry = new THREE.CircleGeometry(0.0285, 36); });
  return g;
}

function caisse() {
  const g = G(), pf = 0.027, yl = 0.365, zj = -0.028;
  const prof = conge([[AR, 0], [AR, H], [GEN[0], GEN[1], 0.018], [BAS[0], BAS[1], 0.02], [BAS[0], yl, 0.022], [zj, yl], [zj, 0.076, 0.012], [zj - 0.072, 0.064, 0.012], [zj - 0.072, 0]], 0, 5);
  for (const s of [-1, 1]) {
    const tr = s > 0 ? [rr(0.208, 0.208, 0.022, 5, -0.174, 0.441), rr(0.2, 0.18, 0.02, 5, -0.15, 0.7)] : [];
    g.add(tx(prof, t, R(), { x: s * (W - t / 2), trous: s < 0 ? [[-0.267, 0.137, 0.006], [-0.203, 0.137, 0.006], [-0.267, 0.035, 0.006], [-0.203, 0.035, 0.006]] : tr }));
  }
  const larg = [-W + t, W - t];
  // Dessus et pli du haut, face inclinée percée, face droite, retour inférieur, jupe.
  const u = [Math.sin(PEN), -Math.cos(PEN)], d = 0.03;
  g.add(ruban([[AR, H - t / 2], [GEN[0] - d, H - t / 2], ...cintre([GEN[0] - d, H - t / 2], [GEN[0] - t / 3, H - t / 2], [GEN[0] + u[0] * d - 0.0018, H + u[1] * d - 0.0008], 7).slice(1)], t, ...larg));
  const s0 = 0.018, s1 = Math.hypot(BAS[0] - GEN[0], GEN[1] - BAS[1]) - d + 0.001, face = S.extrude([[larg[0], s0], [larg[1], s0], [larg[1], s1], [larg[0], s1]], t, R(), { holes: [rr(0.217, sP(0.808) - s0 - 0.004, 0.003, 2, -0.0602, (sP(0.808) + s0 + 0.004) / 2), [-0.237, sP(0.749), 0.0275], [-0.237, sP(0.665), 0.0275], rr(0.11, 0.13, 0.01, 3, 0.1785, sP(0.7255))] });
  g.add(P(face, [0, BAS[1] - Math.sin(PEN) * t / 2, BAS[0] - Math.cos(PEN) * t / 2], [-PEN, 0, 0]));
  g.add(ruban([[BAS[0] - t / 2 - u[0] * s0, BAS[1] + Math.cos(PEN) * s0], ...cintre([BAS[0] - t / 2 - u[0] * s0, BAS[1] + Math.cos(PEN) * s0], [BAS[0] - t / 2, BAS[1]], [BAS[0] - t / 2, BAS[1] - 0.0], 5).slice(1), [BAS[0] - t / 2, 0.39], ...cintre([BAS[0] - t / 2, 0.387], [BAS[0] - t / 2, yl + t / 2], [BAS[0] - 0.022, yl + t / 2], 6), [zj, yl + t / 2]], t, ...larg));
  g.add(T(S.box(2 * W - 2 * t, yl, t, R()), [0, yl / 2, zj - t / 2]), T(S.box(2 * W - 2 * t, H - 0.001, t, R()), [0, (H - 0.001) / 2, AR + t / 2]));
  // Niche du levier de direction : fond, plancher, joues.
  const xa = -0.1686, xb = 0.0484, zf = -0.24;
  g.add(ty([[xa, zf], [xb, zf], [xb, 0.046], [xa, 0.046]], t, R(), { y: 0.58, trous: [rr(0.03, 0.07, 0.014, 4, -0.1, -0.03)] }), T(S.box(xb - xa, 0.268, t, R()), [(xa + xb) / 2, 0.712, zf]));
  const joue = [[zf, 0.58], [BAS[0] - 0.004, 0.58], [GEN[0] + 0.012, 0.815], [GEN[0], 0.845], [zf, 0.845]];
  for (const x of [xa, xb]) g.add(tx(joue, t, R(), { x }));
  // Platine du distributeur de direction sous la niche, patte de fixation à la tôle avant, oreille du déclencheur.
  g.add(tz(rr(0.125, 0.21, 0.004, 2, -0.1, 0.473), 0.005, R(), { z: -0.0215 }), tz(conge([[W - t, 0.337], [0.389, 0.337], [0.389, 0.543], [W - t, 0.543]], 0.004), 0.008, R(), { z: -0.27 }));
  g.add(tz(conge([[-0.2985, H - 0.004], [-0.2505, H - 0.004], [-0.2505, H + 0.129, 0.024], [-0.2985, H + 0.129, 0.024]], 0, 8), 0.006, R(), { z: -0.105, trous: [[-0.2745, H + 0.104, 0.0165]] }), cordon([[-0.297, H, -0.1], [-0.252, H, -0.1]], 0.007, R()));
  for (const x of [-0.06, 0.28]) for (const z of [-0.292, -0.135]) g.add(T(S.cyl(0.006, 0.008, 'zinc', { seg: 6 }), [x, H - 0.008, z]));
  return fondre(g);
}
/** Sélecteur de transmission (repère 13 du dessin) : platine gravée F-N-R et 3-2-1, deux leviers à pommeau. */
function selecteur() {
  const g = G(T(S.extrude(rr(0.125, 0.158, 0.004, 2), 0.004, 'black', { holes: [rr(0.017, 0.072, 0.006, 3, -0.023, 0), rr(0.017, 0.072, 0.006, 3, 0.023, 0)] }), [0, 0, 0.005]));
  g.add(T(imprime('selecteur', 0.12, 0.09, (c, w, h) => { c.fillStyle = '#f0f0ea'; c.font = `800 ${h * 0.17}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; ['F', 'N', 'R'].forEach((l, i) => c.fillText(l, w * 0.13, h * (0.18 + i * 0.32))); ['3', '2', '1'].forEach((l, i) => c.fillText(l, w * 0.87, h * (0.18 + i * 0.32))); }, { fond: '#1c1d1f', px: 5000 }), [0, 0, 0.00725]));
  for (const s of [-1, 1]) {
    const b = [s * 0.036, 0.045, 0.082], p0 = [s * 0.023, -0.005, -0.03], p1 = [s * 0.023, 0.004, 0.02];
    g.add(tuyau([p0, p1, [s * 0.03, 0.028, 0.045], b], 0.0058, 'zinc', { rc: 0.01, radial: 10 }));
    const d = new THREE.Vector3(b[0] - s * 0.03, b[1] - 0.028, b[2] - 0.045).normalize(), k = S.lathe([[0, 0], [0.0095, 0], [0.012, 0.004], [0.02, 0.05], [0.021, 0.058], [0.015, 0.067], [0, 0.07]], 'plastic', { seg: 20 });
    const q = G(k); q.position.set(...b).addScaledVector(d, -0.012); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(q);
    g.add(T(S.box(0.02, 0.06, 0.05, 'darkSteel'), [s * 0.023, 0, -0.045]));
  }
  g.add(T(S.box(0.1, 0.12, 0.004, 'darkSteel'), [0, 0, -0.012]));
  return g;
}

export function P057(api) {
  api.part('1', caisse(), [0, 0, 0]);
  api.part('2', G(surPente(manometre('a'), -0.237, 0.749, 0), surPente(manometre('b'), -0.237, 0.665, 0)), [0, 0.1, 0.22]);
  api.part('3', surPente(tz(rr(0.205, 0.209, 0.034, 7), 0.003, R(), { trous: [rr(0.105, 0.125, 0.006, 3), [-0.0905, 0, 0.0035], [0.0905, 0, 0.0035]] }), 0.1785, 0.7255, 0.0015), [0, 0.08, 0.18]);
  api.part('4', tz(conge([[-0.26, 0.513, 0.02], [-0.095, 0.513], [-0.095, 0.545, 0.012], [-0.025, 0.545, 0.012], [-0.025, 0.513], [0.14, 0.513, 0.02], [0.14, 0.823, 0.02], [-0.26, 0.823, 0.02]], 0, 5), 0.003, R(), { z: AR - 0.0015 }), [0, 0, -0.2]);
  const a4 = [0.8, 0.537].flatMap((y) => [-0.237, -0.061, 0.114].map((x) => [x, y])), v = [-0.141, -0.061].flatMap((x) => [0.51, 0.416].map((y) => [x, y])), b13 = [-0.041, 0.041].map((x) => pointPente(0.1785 + x, 0.667, 0.007));
  const bp = [-0.0905, 0.0905].map((x) => pointPente(0.1785 + x, 0.7255, 0.003)), plus = (p, d) => p.map((c, i) => c + NP[i] * d), k5 = 0.0079;
  serie(api, '10', rondelleGeo(k5, 0.0018), [...a4.map(([x, y]) => [[x, y, AR - 0.003], [0, 0, -1]]), ...v.map(([x, y]) => [[x, y, -0.019], [0, 0, 1]])], 0.05);
  serie(api, '7', boulonGeo(k5, 0.019), [...a4.map(([x, y]) => [[x, y, AR - 0.0048], [0, 0, -1]]), ...b13.map((p) => [plus(p, 0.0018), NP])], 0.1);
  serie(api, '11', rondelleGeo(k5, 0.0018, 1.75), [...b13.map((p) => [p, NP]), ...v.map(([x, y]) => [[x, y, -0.0172], [0, 0, 1]])], 0.06);
  serie(api, '6', rondelleGeo(0.00635, 0.0016), bp.map((p) => [p, NP]), 0.05); serie(api, '8', rondelleGeo(0.00635, 0.0016, 1.75), bp.map((p) => [plus(p, 0.0016), NP]), 0.07); serie(api, '5', boulonGeo(0.00635, 0.019), bp.map((p) => [plus(p, 0.0032), NP]), 0.1);
  serie(api, '9', boulonGeo(k5, 0.025), v.map(([x, y]) => [[x, y, -0.0154], [0, 0, 1]]), 0.12);
  [-0.141, -0.061].forEach((x, i) => [0.549, 0.456].forEach((y, j) => api.part('12', T(S.lathe([[0, -0.012], [0.0185, -0.012], [0.0185, 0], [0.0235, 0], [0.0225, 0.0025], [0.016, 0.0045], [0, 0.005]], 'plastic', { axis: 'z', seg: 24 }), [x, y, BAS[0]]), [0, 0, 0.12], { noLabel: i + j > 0 })));
  api.part('13', surPente(selecteur(), 0.1785, 0.7255, 0.001), [0, 0.15, 0.3]);
  return { view: { dir: [-0.5, 0.35, 0.95] } };
}
