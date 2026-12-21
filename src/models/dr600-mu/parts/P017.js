// P017 — Kit de poulie MA061 (page 17 ; mêmes pièces que le kit MA616 de la DR1500-U, repères différents).
// REPÈRE LOCAL : origine sur l'axe de la grosse poulie MP0028 (rep. 3) ; axes des poulies le long de Z ; le boîtier
// s'allonge vers −X jusqu'à la poulie large MP0367 (rep. 16), à x = −ENTRAXE ; +Y vers le bout du mât (plaque
// d'about à y = +Y_MAT). Posé par P016 en travers du bout du mât (page 16) : X local → +Z foreuse, Y local → +X,
// Z local → +Y ; le câble wireline monte du treuil (côté −Z du mât), passe sur la poulie large puis sur la grosse
// poulie, tangente à l'axe de forage.
// Boîtier MA061 (rep. 10) : deux flasques oblongs à lumières, entretoisés, patte de pivot vers le mât. Il pivote
// sur le pivot pin MP0362 (rep. 12, dans les oreilles du mât) et s'appuie sur la plaque d'about par le ressort
// MP0374 (rep. 11), réglé par la vis MP0375 (rep. 17). Grosse poulie à deux gorges (rep. 3) sur le pin MP0059
// (rep. 8), deux roulements 1411148 (rep. 2), deux rondelles MP0298 (rep. 1), rondelle large 3/4 (rep. 6), écrou
// 3/4 (rep. 4) ; poulie large (rep. 16) sur le pin MP0360 (rep. 13), deux roulements 1411123 (rep. 15), deux
// rondelles MP0299 (rep. 14), rondelle 3/4 (rep. 7), écrou 3/4 (rep. 4) ; deux boulons 1/2 × 1 1/4 po (rep. 9) et
// écrous 1/2 (rep. 5) sur les pattes du garde-câble.
// Cotes : visserie [manuel] ; roulements supposés 6205 et 6204, poulies Ø 250 et Ø 200 [estimé, comme la DR1500-U] ;
// entraxe = distance de l'axe de forage au brin du treuil (AXE, TREUIL de layout.js). Éclaté comme la page 17.
import { IN, AXE, MAT, TREUIL } from '../layout.js';
import { J, profilZ, hull, circle, slot, bx } from './_mat.js';
import { enJaune } from '../peinture.js';

export const KIT = {
  R: 0.125, r: 0.1, // rayons d'enroulement de la grosse poulie et de la poulie large
  yMat: 0.15, // plaque d'about du mât, en +Y local
  zF: 0.054, tF: 0.008, // face intérieure et épaisseur des flasques
};
KIT.zGrosse = AXE.z - KIT.R; // z foreuse de l'axe de la grosse poulie
KIT.entraxe = KIT.zGrosse - (TREUIL.pos[2] - 0.2 + KIT.r); // brin du treuil à 0,20 m derrière sa bride [estimé]
KIT.pivot = [MAT.z - KIT.zGrosse, 0.1]; // pivot pin, au milieu du mât
KIT.ressort = [KIT.pivot[0] - 0.19, 0.06]; // axe du ressort (x), face d'appui sur le boîtier (y)

const GR = { w: 0.09, rf: 0.14, root: KIT.R - 0.008, bore: 0.026, brg: [0.026, 0.0125, 0.015] };
const LA = { w: 0.09, rf: 0.115, root: KIT.r - 0.008, bore: 0.0235, brg: [0.0235, 0.01, 0.014] };

function profilPoulie({ w, rf, root, bore }, n) {
  const h = w / 2, p = [[bore, -h], [rf - 0.005, -h], [rf, -h + 0.004]];
  const pas = (w - 0.012) / n;
  for (let k = 0; k < n; k++) {
    const y0 = -h + 0.006 + pas * k;
    p.push([rf, y0], [root + 0.004, y0 + pas * 0.2], [root, y0 + pas * 0.38], [root, y0 + pas * 0.62], [root + 0.004, y0 + pas * 0.8], [rf, y0 + pas]);
  }
  p.push([rf, h - 0.004], [rf - 0.005, h], [bore, h], [bore, -h]);
  return p;
}

export default enJaune(P017);
function P017(api) {
  const S = api.S;
  const { at, group, cyl, lathe, nut, bolt, bearing } = S;
  const toZ = [Math.PI / 2, 0, 0];
  const E = KIT.entraxe, [px, py] = KIT.pivot, [sx, sy] = KIT.ressort, zF = KIT.zF, tF = KIT.tF;

  // 10 — Boîtier : flasques, fond côté mât, patte de pivot, fourreau du ressort.
  const f = [];
  {
    const out = hull([...circle([0, 0], 0.085, 24), ...circle([-E, 0], 0.085, 24), [-E + 0.05, sy], [-0.02, sy], ...circle([px, py], 0.03, 12)]);
    const holes = [[0, 0, 0.0128], [-E, 0, 0.0103], [px, py, 0.0125], slot([-E * 0.3, -0.03], 0.09, 0.014), slot([-E * 0.68, -0.03], 0.09, 0.014)];
    for (const s of [-1, 1]) f.push(profilZ(api, out, holes, tF, s * (zF + tF / 2)));
    f.push(bx(api, [-E + 0.1, sy - 0.006, -zF], [-0.1, sy, zF]));
    for (const x of [-E * 0.5, -E * 0.85, -0.14]) f.push(bx(api, [x - 0.015, -0.085, -zF], [x + 0.015, -0.079, zF]));
    f.push(at(S.shell(0.024, 0.018, 0.045, J, { seg: 20 }), [sx, sy + 0.0225, 0]));
  }
  api.part('10', group(...f), [0, 0, 0]);

  // Poulies et leurs pièces, le long de leur axe : pin (tête en +Z), rondelles, roulements, rondelle et écrou en −Z.
  const pile = (x, P, n, r) => {
    const h = P.w / 2, zO = -(zF + tF);
    api.part(r.poulie, at(lathe(profilPoulie(P, n), 'steel', { seg: 40 }), [x, 0, 0], toZ), [0, -0.3, 0]);
    for (const s of [-1, 1]) {
      api.part(r.roul, at(bearing(P.brg[0], P.brg[1], P.brg[2], 'steel'), [x, 0, s * (h - P.brg[2] / 2 - 0.004)], toZ), [0, -0.3, s * 0.16]);
      api.part(r.rond, at(S.washer(r.rondR, P.brg[1] + 0.0005, zF - h, 'zinc'), [x, 0, s * (h + (zF - h) / 2)], toZ), [0, -0.3, s * 0.26]);
    }
    api.part(r.plate, at(S.washer(r.plateR, 0.0103, 0.004, 'zinc'), [x, 0, zO - 0.002], toZ), [0, 0, -0.14]);
    const nh = 0.64 * IN;
    api.part('4', at(nut(1.125 * IN, nh, 'zinc'), [x, 0, zO - 0.004 - nh / 2], toZ), [0, 0, -0.22]);
    const zT = zO - 0.004 - nh - 0.006, zH = zF + tF, rb = P.brg[1];
    const pin = lathe([[0, zT], [0.0089, zT], [0.0095, zT + 0.002], ...S.thread(0.0095, zT + 0.003, zO + 0.004, { pitch: 0.0025, maxTurns: 8 }), [rb, zO + 0.004], [rb, zH], [0.026, zH], [0.026, zH + 0.012], [0.022, zH + 0.016], [0, zH + 0.016]], 'steel');
    api.part(r.pin, at(pin, [x, 0, 0], toZ), [0, 0, 0.28]);
  };
  pile(0, GR, 2, { poulie: '3', roul: '2', rond: '1', rondR: 1.75 * IN / 2 * 1.3, plate: '6', plateR: 0.03, pin: '8' });
  pile(-E, LA, 1, { poulie: '16', roul: '15', rond: '14', rondR: 0.0254 * 1.1, plate: '7', plateR: 0.0235, pin: '13' });

  // 12 — Pivot pin (dans les oreilles du mât) ; 11 — ressort ; 17 — vis de réglage du ressort.
  api.part('12', at(group(cyl(0.012, 0.19, 'steel'), cyl(0.018, 0.006, 'steel', { pos: [0, 0.098, 0] })), [px, py, 0], toZ), [0, 0.12, 0.25]);
  api.part('11', S.spring(0.014, 0.003, KIT.yMat - 0.012 - sy, 6, 'black', { pos: [sx, (KIT.yMat - 0.012 + sy) / 2, 0] }), [0.12, 0.2, 0]);
  api.part('17', bolt(0.5 * IN, 0.07, 'zinc', { pos: [sx, sy - 0.006, 0] }), [0, -0.25, 0]);
  // 9 — Boulons 1/2 × 1 1/4 po des pattes du garde-câble, 5 — leurs écrous.
  for (const x of [-E * 0.5, -E * 0.85]) {
    api.part('9', bolt(0.5 * IN, 1.25 * IN, 'zinc', { pos: [x, -0.085, 0], axis: '-y' }), [0, -0.18, 0]);
    api.part('5', nut(0.75 * IN, 0.011, 'zinc', { pos: [x, -0.073, 0] }), [0, 0.1, 0.2]);
  }
  return { view: { dir: [0.6, -0.7, 1] } };
}
