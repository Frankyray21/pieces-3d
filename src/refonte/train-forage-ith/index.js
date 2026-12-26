// Train de forage ITH des Cubex refait à neuf d'après PRO-OP-ITH-001, 004 et 016 et la photo de chantier. Relevé : RELEVE.md.
// Pièces debout, sol à y = 0, déjà usées à la construction (piece() de commun.js) : le site n'y ajoute rien.
import { place } from './commun.js';
import { tige } from './tiges.js';
import { marteau, driver, MARTEAUX } from './marteaux.js';
import { BITS, bit, bitAvecChuck, demiAnneau } from './bits.js';
import { saver, casseBit, CASSES } from './subs.js';
import { cadre, roue, poignee, chaine } from './chariot.js';

/** Vue d'ensemble : chaque famille mène à sa page. */
function P01(api) {
  const p = (r, id, x, z, e) => api.part(r, place(api.sub(id), [x, 0, z]), e);
  p('1', 'P02', -1.35, 0, [-0.4, 0, 0]);
  p('2', 'P03', -0.42, -0.1, [-0.15, 0, 0]);
  p('3', 'P04', 0.25, 0.58, [0, 0, 0.3]);
  p('4', 'P05', 0.38, 0.02, [0, 0, -0.1]);
  p('5', 'P06', 1.75, 0.5, [0.3, 0, 0.2]);
  p('6', 'P07', 1.45, -0.4, [0.4, 0, -0.2]);
  p('7', 'P08', 0.3, -0.75, [0, 0, -0.3]);
  return { view: { dir: [0.3, 0.45, 1] } };
}
function P02(api) {
  let k = 0;
  for (const [diam, z, pas] of [['3-1-2', 0.12, 0.16], ['5-1-2', -0.14, 0.22]]) {
    let n = 0;
    for (const pieds of [4, 5, 6]) for (const c of ['jaune', 'noir']) api.part(String(++k), place(tige(pieds, c, diam), [(n++ - 2.5) * pas, 0, z]), [0, 0, Math.sign(z) * 0.12]);
  }
  return { view: { dir: [0.25, 0.3, 1] } };
}
function P03(api) {
  [3, 4, 6].forEach((t, k) => api.part(String(k + 1), place(marteau(t), [(k - 1) * 0.24, 0, 0]), [(k - 1) * 0.08, 0, 0]));
  return { view: { dir: [0.3, 0.35, 1] } };
}
const rangee = (fab) => (api) => {
  let x = -0.62;
  BITS.forEach((b, k) => { x += b.d / 2000 + 0.03; api.part(String(k + 1), place(fab(k), [x, 0, 0]), [0, 0.1, 0]); x += b.d / 2000; });
  return { view: { dir: [0.3, 0.45, 1] } };
};
const P04 = rangee(bit), P08 = rangee(bitAvecChuck);
function P05(api) { // devant : driver subs ; entre eux, un peu en retrait : les paires d'anneaux ; derrière : saver subs
  [3, 4, 6].forEach((t, k) => api.part(String(k + 1), place(driver(t), [(k - 1) * 0.25, 0, 0.16]), [0, 0.08, 0.05]));
  [3, 4, 6].forEach((t, k) => [-1, 1].forEach((s) => api.part(String(k + 4), place(demiAnneau(t, s), [(k - 1) * 0.25 - 0.125, 0, 0.03 + s * 0.004]), [0, 0, s * 0.03])));
  [0, 1].forEach((k) => api.part(String(k + 7), place(saver(k), [(k - 0.5) * 0.25 - 0.08, 0, -0.2]), [0, 0.1, -0.05]));
  return { view: { dir: [0.05, 0.75, 1] } };
}
function P06(api) {
  let x = -0.55;
  CASSES.forEach((c, k) => { x += c.oct / 2000 + 0.04; api.part(String(k + 1), place(casseBit(k), [x, 0, 0]), [0, 0.1, 0]); x += c.oct / 2000; });
  return { view: { dir: [0.3, 0.8, 1] } };
}
function P07(api) {
  api.part('1', cadre(), [0, 0, -0.1]);
  for (const s of [-1, 1]) api.part('2', roue(s), [s * 0.15, 0, -0.1]);
  for (const s of [-1, 1]) api.part('3', poignee(s), [0, 0.1, -0.1]);
  api.part('4', chaine(), [0, 0, 0.2]);
  api.part('5', place(marteau(6, '|chariot'), [0, (6 + MARTEAUX[6].vis) / 1000 + 0.0002, 0]), [0, 0.25, 0.25]); // debout sur son driver sub
  api.part('6', place(driver(6), [0, 0.006, 0]), [0, -0.05, 0.25]);
  return { view: { dir: [0.45, 0.35, 1] } };
}

export default { P01, P02, P03, P04, P05, P06, P07, P08 };
export const refonte = {
  date: '2026-12-22',
  sources: 'PRO-OP-ITH-001, 004 et 016 (textes et photos), photo de chantier des tiges, manuel de la Cubex MRI 5200 (F15, F18), cotes de la fiche',
  usure: { vue: 'P01', options: { solY: 0, neuve: true } }, // sans effet en double : les pièces arrivent déjà usées
};
