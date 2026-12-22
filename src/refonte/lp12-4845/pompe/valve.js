// Valve logique 1012564 (P097) et filtre de pression 1010750 (P099).
import * as THREE from 'three';
import { S, G, T, C, PI, fondre, imprime } from '../commun.js';
import { tz } from './extrusion.js';
import { surPrise } from './pieces.js';
import { PRISES } from './prises.js';

const lamage = (q, r, m = 'steel') => surPrise(fondre(S.lathe([[1.6 * r, -0.001], [1.6 * r, 0.0004], [1.12 * r, 0.0004], [0.98 * r, -0.001]], m, { seg: 28 }), S.lathe([[0.98 * r, 0.0001], [0, 0.0001]], 'rubber', { seg: 24 })), q);
const chiffre = (t) => imprime(`valve-${t}`, 0.007, 0.009, (g, W, H) => { g.fillStyle = '#26282b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${H * 0.95}px Arial, sans-serif`; g.fillText(t, W / 2, H * 0.55); }, { fond: '#a9adb0' });

const P097 = (api) => {
  const O = PRISES.P097, m = 'castAlu';
  // Bloc foré : deux rainures de fixation en bas des flancs, cartouche par le dessus.
  const r = [[0.046, 0.003], [0.0425, 0.003], [0.0402, 0.0046], [0.0393, 0.0065], [0.0402, 0.0084], [0.0425, 0.01], [0.046, 0.01]];
  const c = [[0.046, 0], ...r, [0.046, 0.1], [-0.046, 0.1], ...r.map(([x, y]) => [-x, y]).reverse(), [-0.046, 0]];
  const bloc = fondre(tz(c, 0.044, m, { bevel: 0.0009 }), lamage(O[1], 0.0125), lamage(O[2], 0.0125), lamage(O[3], 0.0058));
  const cart = fondre(S.lathe([[0, 0.02], [0.012, 0.02], [0.012, 0.055], [0.0145, 0.056], [0.0145, 0.0995], [0.0195, 0.0998], [0.0195, 0.1025], [0.017, 0.103], [0, 0.103]], 'zinc', { seg: 30 }), S.lathe([[0.017, 0.102], [0.0159, 0.1025], [0.0178, 0.1035], [0.0178, 0.1135], [0.0159, 0.1155], [0.0112, 0.1155], [0.0105, 0.1148], [0, 0.1148]], 'zinc', { seg: 6 }), T(S.torus(0.013, 0.0012, 'rubber', { axis: 'y' }), [0, 0.09, 0]));
  api.part(1, G(cart, bloc, T(chiffre('1'), [0.037, 0.013, 0.0227]), T(chiffre('2'), [-0.037, 0.043, 0.0227]), T(chiffre('3'), [0.034, 0.088, 0.0227])), [0, 0, 0]);
  return { view: { dir: [-0.8, 0.55, 1] } };
};

// ------------------------------------------------------------------ filtre de pression
const P099 = (api, { coude = false } = {}) => {
  const m = C.noir, t = C.grisFonce, O = PRISES.P099, y0 = -0.052;
  // Tête : jupe filetée carrée à coins ronds, collecteur traversant, deux colonnes de fixation (coupe et vue P099).
  const tete = G(
    S.lathe([[0.0595, -0.138], [0.068, -0.138], [0.071, -0.135], [0.071, -0.074], [0.067, -0.066], [0.04, -0.062], [0, -0.062]], t, { seg: 52 }),
    T(S.box(0.146, 0.066, 0.078, t, { r: 0.012 }), [0, -0.046, 0]),
    ...[1, -1].map((s) => S.shell(0.0345, 0.022, 0.012, t, { axis: 'x', pos: [s * 0.069, y0, 0], seg: 40 })),
    T(S.box(0.044, 0.034, 0.05, t, { r: 0.006 }), [0.045, -0.006, 0]), T(S.box(0.066, 0.036, 0.06, t, { r: 0.006 }), [-0.026, -0.007, 0]),
    ...[-1, 1].map((s) => T(S.box(0.028, 0.072, 0.03, t, { r: 0.006 }), [0.034 * s, -0.025, 0.046])),
  );
  for (const s of [-1, 1]) tete.add(T(S.lathe([[0.0075, 0.0112], [0.0045, 0.0112], [0.0042, 0.0108], [0, 0.0108]], 'rubber', { seg: 16 }), [0.034 * s, 0, 0.046]), T(S.box(0.024, 0.004, 0.026, t, { r: 0.0015 }), [0.034 * s, 0.0095, 0.046]));
  for (const q of [O.entree, O.sortie]) tete.add(lamage(q, 0.0205));
  const sigle = imprime('PRESSION-filtre', 0.05, 0.03, (g, W, H) => { g.strokeStyle = '#1b1b1d'; g.lineWidth = H * 0.03; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9); g.fillStyle = '#1b1b1d'; g.textAlign = 'center'; g.font = `800 ${H * 0.19}px Arial, sans-serif`; g.fillText('1010750', W / 2, H * 0.32); g.font = `600 ${H * 0.15}px Arial, sans-serif`; g.fillText('70 GPM  6000 PSI', W / 2, H * 0.58); g.fillText('◄  FLOW', W / 2, H * 0.82); }, { fond: '#c9cccd' });
  api.part(4, G(fondre(tete), T(sigle, [0, -0.103, 0.0716])), [0, 0.12, 0], { labelAt: [0.05, -0.04, 0.04] });
  // Cuve : filets visibles sous la tête, bande moletée, six-pans du fond.
  const n = 64, cuve = fondre(
    S.lathe([[0.05, -0.12], [0.0545, -0.112], [0.0575, -0.112], [0.0575, -0.136], ...Array.from({ length: 4 }, (_, i) => [[0.0585, -0.1375 - i * 0.002], [0.0572, -0.1385 - i * 0.002]]).flat(), [0.0578, -0.147], [0.0578, -0.196], [0.0584, -0.1965], [0.0584, -0.2355], [0.0578, -0.236], [0.0578, -0.424], [0.0555, -0.431], [0.02, -0.433], [0.02, -0.434], [0, -0.434]].reverse(), m, { seg: 60 }),
    S.lathe([[0, -0.459], [0.0165, -0.459], [0.0181, -0.4565], [0.0181, -0.432], [0, -0.432]], m, { seg: 6 }));
  // Moletage croisé : fins cordons hélicoïdaux.
  const tr = []; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = (i / n) * 2 * PI, L = 0.039, p = []; for (let k = 0; k <= 3; k++) { const t = a + s * k * 0.11; p.push([Math.cos(t) * 0.0584, -0.2355 + (L * k) / 3, Math.sin(t) * 0.0584]); } tr.push(p); }
  const geo = new THREE.BufferGeometry(), po = []; const w = 0.0005, h = 0.0006;
  for (const p of tr) for (let k = 0; k < 3; k++) { const [a, b] = [p[k], p[k + 1]], f = (q, dy, dr) => { const l = Math.hypot(q[0], q[2]); return [q[0] * (1 + dr / l), q[1] + dy, q[2] * (1 + dr / l)]; }; const A = f(a, -w, 0), B = f(b, -w, 0), D = f(a, 0, h), E = f(b, 0, h), F = f(a, w, 0), H = f(b, w, 0); for (const t of [[A, D, B], [D, E, B], [D, F, E], [F, H, E], [A, B, D], [D, B, E], [D, E, F], [F, E, H]].slice(0, 8)) po.push(...t.flat()); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); geo.computeVertexNormals();
  cuve.add(new THREE.Mesh(geo, m));
  api.part(1, cuve, [0, -0.3, 0], { labelAt: [0, -0.32, 0.058] });
  api.part(2, S.torus(0.0558, 0.0016, 'rubber', { axis: 'y', pos: [0, -0.1105, 0] }), [0, -0.06, 0]);
  api.part(3, S.ring(0.0572, 0.0545, 0.0012, 'cream', { axis: 'y', pos: [0, -0.1146, 0], seg: 44 }), [0, -0.09, 0]);
  api.part(7, fondre(S.shell(0.024, 0.021, 0.08, 'zinc', { axis: 'y', pos: [0, -0.1095, 0], seg: 34 }), S.shell(0.0215, 0.0165, 0.012, 'zinc', { axis: 'y', pos: [0, -0.066, 0], seg: 30 })), [0, -0.16, 0]);
  // Clapet de dérivation : siège, tige, ressort, coupelle.
  api.part(6, fondre(S.lathe([[0, -0.049], [0.004, -0.049], [0.004, -0.046], [0.0115, -0.046], [0.0115, -0.034], [0.009, -0.033], [0.003, -0.033], [0.003, -0.01], [0.0065, -0.01], [0.0065, -0.008], [0, -0.008]], 'steel', { axis: 'x', seg: 24, pos: [0, -0.061, 0] }), S.spring(0.0062, 0.0008, 0.022, 7, 'steel', { axis: 'x', pos: [-0.0215, -0.061, 0], perTurn: 12, radial: 5 })), [-0.13, 0, 0.09]);
  // Bouchon 8 (dessus, côté entrée) et cartouche d'indicateur 5 (face avant).
  api.part(8, fondre(S.lathe([[0, -0.014], [0.0125, -0.014], [0.0125, 0.01], [0, 0.01]], 'zinc', { seg: 24, pos: [0.044, 0, 0] }), S.nut(0.027, 0.0075, 'zinc', { pos: [0.044, 0.0142, 0] })), [0.05, 0.2, 0]);
  api.part(5, fondre(S.lathe([[0, -0.034], [0.0112, -0.034], [0.0112, 0.01], [0, 0.01]], 'zinc', { seg: 24, pos: [-0.032, 0, 0] }), S.nut(0.026, 0.008, 'zinc', { pos: [-0.032, 0.0148, 0] }), S.lathe([[0, 0.018], [0.0095, 0.018], [0.0095, 0.0235], [0.0078, 0.0262], [0, 0.0265]], C.rouge, { seg: 24, pos: [-0.032, 0, 0] })), [-0.05, 0.24, 0]);
  return { view: { dir: [0.35, 0.18, 1] } };
};
export default { P097, P099 };
