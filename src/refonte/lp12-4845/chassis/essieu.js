// P181 essieu oscillant 628-2446 et P183 moteurs des roues avant 628-2447. Coupe A-A de la page 156 (35 px/po au grossissement
// de mesure, calée sur le caisson de roue du dessin coté). Repère de P028 ; cotes en pouces autour de l'axe de roue.
import { S, G, T, C, fondre, tourne, PI, PO, RAIL, ROUE, ESSIEU_AV, ESSIEU_AR, sous, rad } from '../commun.js';
import { p, enPlan, enTravers, enLong, pave, cordon, carre, tolePliee, boulon, rondelle, copie } from './outils.js';
import { caissonHaut, caissonBas, platine, CAISSON } from './avant.js';

const YR = ROUE.r;                                 // hauteur de l'axe de roue
const L = 24.34, ZP = 0.65;                        // demi-longueur du caisson, face des platines
/** Vis des moteurs de roue : cinq de chaque côté, sur 7,54 po de rayon (vue de côté de la page 156). */
export const VIS_MOTEUR = [30, 14.5, 0, -14.5, -30, 150, 165.5, 180, 194.5, 210].map((a) => [0.1915 * Math.cos(rad(a)), 0.1915 * Math.sin(rad(a))]);
const H = 0.68;                                    // appui des rondelles sur la bride du moteur

function visMoteur(api, x, [vis, frein, plate]) {
  for (const s of [-1, 1]) VIS_MOTEUR.forEach(([dx, dy], i) => {
    const q = [x + dx * s, YR + dy], n = { noLabel: s < 0 || i > 0 }, d = [0, 0, s];
    api.part(plate, rondelle(0.0185, 0.0105, 0.003, [...q, s * H], d), [0, 0, s * 0.34], n);
    api.part(frein, rondelle(0.0172, 0.0105, 0.005, [...q, s * (H + 0.003)], d, true), [0, 0, s * 0.4], n);
    api.part(vis, boulon(0.02, 0.06, [...q, s * (H + 0.008)], d), [0, 0, s * 0.48], n);
  });
}
/** Petite vis de couvercle avec rondelle frein et rondelle plate, posée en q, tête vers d ; ep : rondelles décollées en éclaté. */
function visCouvercle(api, refs, len, q, d, noLabel, e = 1) {
  const n = { noLabel }, o = (k) => d.map((v) => v * k * e), a = (k) => q.map((v, i) => v + d[i] * k);
  api.part(refs[2], rondelle(0.0125, 0.0055, 0.002, q, d), o(0.22), n);
  api.part(refs[1], rondelle(0.0085, 0.0052, 0.0024, a(0.002), d, true), o(0.27), n);
  api.part(refs[0], boulon(0.0095, len, a(0.0044), d), o(0.33), n);
}
const inclinee = (k) => { const l = Math.hypot(1.85, 11); return [k * (11 / l), 1.85 / l, 0]; }; // normale des faces inclinées
const surFace = (x, k, y) => [x + k * p(10.15 - ((y + 2.95) / 11) * 1.85) * 1.0 + k * 0.0045, YR + p(y)]; // point sur le couvercle d'une face inclinée
function couvercles(api, x, ref, refs, len) {
  for (const s of [1, -1]) {
    const zc = ref === '16' ? 22.65 : 21.75, dz = ref === '16' ? 1.55 : 2.45;   // à l'arrière, le couvercle laisse libre la lumière des boyaux
    const o = G(tolePliee([[-10.12, -1.6], [-8.36, 8.19], [8.36, 8.19], [10.12, -1.6]], 0.19, dz, { rp: 1.05 })); o.position.set(x, YR, s * p(zc));
    api.part(ref, o, [0, 0.32, s * 0.1], { noLabel: s < 0 });
    const n = s < 0;
    visCouvercle(api, refs, len, [x - p(5.6), YR + p(8.285), s * p(22.6)], [0, 1, 0], n, 1.9); visCouvercle(api, refs, len, [x + p(5.6), YR + p(8.285), s * p(22.6)], [0, 1, 0], true, 1.9);
    for (const k of [1, -1]) { const [a, b] = surFace(x, k, -0.4); visCouvercle(api, refs, len, [a, b, s * p(21.75)], inclinee(k), true); }
  }
}

export function P183(api, { ref = true, leger = false } = {}) {
  const x = ESSIEU_AV;
  if (ref) api.part('1', sous(api, 'P003', [0, RAIL, 0]), [0, 0, 0]);
  api.part('2', sous(api, 'P133', [x, YR, -ZP], [PI, 0, PI], { leger }, [-0.2, 0.2, -0.2, 0.2, -0.24, 0.33]), [0, 0, -0.3], { noLabel: true });
  api.part('2', sous(api, 'P133', [x, YR, ZP], [0, 0, 0], { leger }, [-0.2, 0.2, -0.2, 0.2, -0.24, 0.33]), [0, 0, 0.3]);
  visMoteur(api, x, ['3', '4', '5']);
  const refs = ['8', '9', '10'];
  couvercles(api, x, '6', refs, 0.0254);
  const t = p(0.19), y = YR + p(8.06);
  api.part('7', T(S.plate(p(11.6), p(13.5), t, C.rouge, { r: p(0.5), holes: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * p(5.3), b * p(6.25), 0.0055]) }), [x, y + t / 2, 0]), [0, 0.32, 0]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) visCouvercle(api, refs, 0.0254, [x + a * p(5.3), y + t, b * p(6.25)], [0, 1, 0], true, 1.9);
  return { view: { dir: [0.75, 0.6, 0.8] } };
}

// ---------------------------------------------------------------- P181
const YO = 7.66;                                   // axe d'oscillation au-dessus de l'axe de roue
const bras = () => copie('brasOscillant', () => {
  const m = C.rouge, o = [];
  // Flasque épais, arqué, relevé au milieu, sur deux patins à quatre trous taraudés.
  const prof = [[0, 10.25], [4.2, 10.2, 1.5], [9.2, 9, 3], [15, 7.6, 2], [19.8, 5.3, 1.2], [21.6, 3.4, 0.8], [21.6, -0.65, 0.4], [13, -0.65, 0.5], [11.2, 3.15, 1.5], [0, 3.15]];
  o.push(enTravers([...prof, ...prof.slice(1, -1).reverse().map(([z, y, r]) => [-z, y, r ?? 0])], -1.04, 1.04, m, [[0, YO, 1.61]]));
  for (const s of [1, -1]) o.push(pave(-1.55, 2.55, -0.98, 0.78, s * 12.9, s * 18.7, m, 0.12), cordon([[1.1, 0.82, s * 13.1], [1.1, 0.82, s * 18.5]], 0.012));
  return fondre(...o);
});
export function P181(api, { leger = false } = {}) {
  const X = ESSIEU_AR, m = C.rouge;
  const place = (o, s) => { const g = G(o); g.position.set(X + s * p(13.1), YR, 0); if (s > 0) g.rotation.y = PI; return g; };
  // Repère local d'un côté : u compté depuis l'axe de roue vers l'extérieur du berceau.
  const px = (s, u) => X + s * p(u), yo = YR + p(YO);
  for (const s of [-1, 1]) {
    const n = { noLabel: s < 0 }, e = s * 0.55;
    api.part('1', place(bras(), s), [e, 0.05, 0], n);
    api.part('2', T(fondre(tourne([[0.0265, -0.0145], [0.0405, -0.0145], [0.0405, -0.002], [0.039, 0], [0.0405, 0.002], [0.0405, 0.0145], [0.0265, 0.0145]].map((q) => q).concat([[0.0265, -0.0145]]), 'steel', 'x', null, 36), tourne([[0.0256, -0.02], [0.031, -0.02], [0.0365, 0], [0.031, 0.02], [0.0256, 0.02], [0.0256, -0.02]], 'chrome', 'x', null, 36)), [px(s, 13.1), yo, 0]), [e * 1.35, 0.12, 0], n);
    const cale = (u0, u1, mm) => enTravers([[-1.5, -1.62, 0.25], [1.5, -1.62, 0.25], [1.5, 1.62, 0.25], [-1.5, 1.62, 0.25]], Math.min(s * u0, s * u1), Math.max(s * u0, s * u1), mm, [[0, 0, 1.02]]);
    const cales = [['3', 14.27, 14.98, m, 1.6], ['8', 14.145, 14.265, 'zinc', 1.5], ['7', 11.32, 11.93, m, 0.75], ['8', 11.935, 12.055, 'zinc', 0.85]];
    for (const [r, a, b, mm, k] of cales) api.part(r, T(G(cale(a, b, mm)), [X, yo, 0]), [e * k, 0.12, 0], { noLabel: s < 0 || (r === '8' && k > 1) });
    // Axe soudé sur son plateau, côté essieu ; deux vis dans le berceau.
    api.part('4', T(G(fondre(tourne([[0, 9.75], [2.55, 9.75], [2.55, 10.36], [1.0, 10.38], [1.0, 15.9], [0.82, 16.3], [0, 16.3]].map(([a, b]) => [a * PO, b * PO]), 'steel', 'x', null, 40), tourne([[0.3, 9.74], [2.5, 9.72], [2.5, 10.2]].map(([a, b]) => [a * PO, b * PO]), m, 'x', null, 40))), [X, yo, 0], [0, s > 0 ? 0 : PI, 0]), [-s * 0.32, 0.12, 0], n);
    for (const k of [-1, 1]) {
      const q = [px(s, 9.75), yo, k * p(1.72)], d = [-s, 0, 0], nn = { noLabel: s < 0 || k < 0 };
      api.part('6', rondelle(0.0165, 0.0085, 0.003, q, d), [-s * 0.42, 0.12, 0], nn);
      api.part('5', boulon(0.0159, 0.038, [q[0] - s * 0.003, q[1], q[2]], d), [-s * 0.5, 0.12, 0], nn);
    }
  }
  // Support des moteurs : caisson comme à l'avant, platines, deux barres traversantes qui portent les bras.
  const ch = 5.5, ouv = { avant: [carre(ch, 0, 3.4, 6.9, 0.7), carre(ch, 7.4, 5.6, 5.8, 0.6), carre(ch, -7.4, 5.6, 5.8, 0.6)], arriere: [],
    // Passages des boyaux : une lumière au droit des deux orifices de chaque moteur, un trou à lèvre pour le drain du collecteur.
    dessus: [carre(8.0925, 19.55, 5.6, 2.9, 0.7), carre(8.0925, -19.55, 5.6, 2.9, 0.7), [9.86, 1.575, 0.95]] };
  const levre = S.torus(p(0.95), 0.0022, m, { axis: 'y', pos: [p(9.86 - 8.0925), p(7.97), p(1.575)] });
  const c = fondre(levre, caissonHaut(0, 0, L, ouv), caissonBas(0, 0, L), platine(0, 0, L, L + 1.25), platine(0, 0, -L - 1.25, -L),
    ...[1, -1].flatMap((s) => [pave(-14.65, 14.65, -3.05, -1, s * 12.9, s * 18.7, m, 0.1), cordon([...CAISSON, CAISSON[0]].map(([x, y]) => [x * 0.985, y, s * (L + 0.05)]), 0.012),
      ...[1, -1].map((k) => cordon([[k * 10.1, -0.95, s * 13], [k * 10.1, -0.95, s * 18.6]], 0.012))]));
  api.part('9', T(G(c), [X, YR, 0]), [0, -0.2, 0]);
  for (const s of [-1, 1]) for (const u of [11.1, 13.6]) for (const v of [-17.6, -13.9, 13.9, 17.6]) {
    const q = [px(s, u), YR - p(3.05), p(v)], d = [0, -1, 0], n = { noLabel: !(s > 0 && u < 12 && v > 14) };
    api.part('12', rondelle(0.023, 0.0118, 0.004, q, d), [0, -0.4, 0], n);
    api.part('11', rondelle(0.0195, 0.0116, 0.0055, [q[0], q[1] - 0.004, q[2]], d, true), [0, -0.46, 0], n);
    api.part('10', boulon(0.0222, 0.0762, [q[0], q[1] - 0.0095, q[2]], d), [0, -0.54, 0], n);
  }
  api.part('13', sous(api, 'P123', [X, YR, -ZP], [PI, 0, PI], { leger }, [-0.2, 0.2, -0.2, 0.2, -0.24, 0.33]), [0, 0, -0.3], { noLabel: true });
  api.part('13', sous(api, 'P123', [X, YR, ZP], [0, 0, 0], { leger }, [-0.2, 0.2, -0.2, 0.2, -0.24, 0.33]), [0, 0, 0.3]);
  visMoteur(api, X, ['14', '11', '15']);
  const refs = ['17', '18', '19'];
  couvercles(api, X, '16', refs, 0.0159);
  // Couvercles de visite de la face avant, de part et d'autre de la fenêtre des boyaux.
  for (const s of [1, -1]) {
    const g = G(S.box(p(0.19), p(7), p(6.9), m, { r: 0.0015 })), [a, b] = surFace(X, 1, 2.6), d = inclinee(1);
    g.position.set(a - 0.0025, b, s * p(7.45)); g.rotation.z = Math.atan(1.85 / 11);
    api.part('20', g, [0.28, 0.05, 0], { noLabel: s < 0 });
    for (const k of [1, -1]) { const [f, h] = surFace(X, 1, 2.6 + k * 2.9); visCouvercle(api, refs, 0.0159, [f - 0.0002, h, s * p(7.45 + k * s * 2.8)], d, true); }
  }
  return { view: { dir: [0.75, 0.55, 0.85] } };
}
