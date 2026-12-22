// Filtres à air de mine 3 po (séparateur d'eau CP006875, filtre 1 micron CP006876) : communs à P314 (TVK) et P482 (roues).
// Repère : axe de la cuve, à la hauteur des orifices ; orifices selon ±X, à ±0,100 ; tirants à z = ±ZT.
import { S, THREE, M, G, T, P, PI, rad, fondre, tz, tx, ty, bloc, vis, bague, cylE, conge, rr, arc, cercle, trousC, vers, hexa, cylY, mat, FM } from './fer.js';
import { fonte } from '../annexes-tvk/pieces.js';
export const DEMI = 0.1, ZT = 0.0775, YT = -0.03; // demi-largeur de tête ; tirants en diagonale : (−YT, +ZT) et (YT, −ZT)
export const TIR = [[-YT, ZT], [YT, -ZT]];
/** bas : cote du dessous de la cuve. indicateur : cabochon du filtre 1 micron ; sinon double témoin du séparateur. */
export function filtre(l, bas, indicateur) {
  const g = G(), mt = 'lightGrey', n = l ? 32 : 64;
  g.add(fonte([[-0.086, 0.088, 0.088, 0], [-0.0855, 0.0905, 0.0905, 0.05], [-0.062, 0.0915, 0.0915, 0.1], [-0.045, 0.094, 0.096, 0.45], [-0.02, 0.0955, 0.1, 0.62], [0.028, 0.0955, 0.1, 0.62], [0.034, 0.094, 0.096, 0.5], [0.062, 0.076, 0.079, 0.42], [0.07, 0.068, 0.07, 0.3], [0.0725, 0.06, 0.062, 0.2], [0.0726, 0.03, 0.03, 0]].reverse(), mt, n));
  // embases des orifices et oreilles des tirants
  for (const s of [-1, 1]) g.add(cylE('x', s * 0.07, s * DEMI, 0.0575, 0, 0, mt, l ? 26 : 44), cylE('x', s * (DEMI + 0.0002), s * (DEMI - 0.002), 0.0455, 0, 0, 'black', 30), tx(conge([[0.03, 0.056], [ZT + 0.004, -YT + 0.018, 0.012], [ZT + 0.018, -YT, 0.012], [ZT, -YT - 0.02, 0.01], [0.05, -0.03]], 0.004), 0.034, mt, { x: s * (DEMI - 0.017) }), tx(conge([[-0.03, -0.056], [-ZT - 0.004, YT - 0.018, 0.012], [-ZT - 0.018, YT, 0.012], [-ZT, YT + 0.02, 0.01], [-0.05, 0.03]], 0.004), 0.034, mt, { x: s * (DEMI - 0.017) }));
  if (!l) for (let i = 0; i < 4; i++) g.add(P(bloc(-0.004, 0.004, 0.03, 0.066, 0.07, 0.092, mt, 0.002), null, [0, (i * PI) / 2 + PI / 4, 0]));
  // cuve filée à huit nervures, bague de verrouillage, fond
  const c = [], N = l ? 32 : 96; for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, r = 0.0812 + 0.0022 * Math.pow(Math.max(0, Math.cos(4 * a)), 14); c.push([Math.cos(a) * r, Math.sin(a) * r]); }
  g.add(ty(c, -0.092 - (bas + 0.012), mt, { y: (-0.092 + bas + 0.012) / 2 }), cylE('y', -0.1, -0.084, 0.086, 0, 0, mt, l ? 32 : 60), S.lathe([[0, bas], [0.05, bas], [0.07, bas + 0.004], [0.0808, bas + 0.0125]], mt, { seg: l ? 30 : 56 }), cylY(0.018, bas - 0.006, bas + 0.004, mt, 24));
  if (indicateur) g.add(T(fonte([[0.07, 0.029, 0.026, 0.5], [0.1, 0.027, 0.024, 0.5], [0.114, 0.022, 0.019, 0.5], [0.118, 0.014, 0.012, 0.5], [0.1181, 0.002, 0.002, 1]].reverse(), 'black', 32)), T(S.box(0.012, 0.002, 0.012, 'fluoOrange', { r: 0.0008 }), [0, 0.1185, 0]));
  else g.add(cylE('y', 0.071, 0.0765, 0.034, 0, 0, mt, 36), ...[-1, 1].flatMap((s) => [cylE('y', 0.0765, 0.079, 0.0095, s * 0.0125, 0, 'zinc', 20), cylE('y', 0.079, 0.0795, 0.0055, s * 0.0125, 0, 'black', 14)]));
  return fondre(g);
}
/** Joint moulé à deux oreilles, plan x = 0 à x = e. */
export const joint = (e = 0.006) => fondre(tx(conge([...arc(0, 0, 0.0565, 60, 160, 10), [-0.062, 0.0], [-ZT - 0.014, YT + 0.008, 0.01], [-ZT - 0.006, YT - 0.015, 0.01], ...arc(0, 0, 0.0565, 240, 340, 10), [0.062, 0.0], [ZT + 0.014, -YT - 0.008, 0.01], [ZT + 0.006, -YT + 0.015, 0.01]]), e, 'black', { x: e / 2, trous: [[0, 0, 0.046], ...TIR.map(([y, z]) => [z, y, 0.0066])] }));
/** Bride femelle 3 po NPT à oreilles (CX035817), portée en x = 0, moyeu vers +X. */
export const bride20 = () => fondre(tx(conge([...arc(0, 0, 0.068, 55, 165, 12), [-0.068, 0.0], [-ZT - 0.018, YT + 0.012, 0.01], [-ZT - 0.01, YT - 0.02, 0.012], ...arc(0, 0, 0.068, 235, 345, 12), [0.068, 0.0], [ZT + 0.018, -YT - 0.012, 0.01], [ZT + 0.01, -YT + 0.02, 0.012]]), 0.016, 'castAlu', { x: 0.008, bevel: 0.001, trous: [[0, 0, 0.0445], ...TIR.map(([y, z]) => [z, y, 0.0068])] }), S.lathe([[0.0445, 0.015], [0.06, 0.015], [0.058, 0.021], [0.0565, 0.03], [0.0445, 0.03], [0.0445, 0.015]], 'castAlu', { axis: 'x', seg: 40 }));
/** Tige filetée M12, écrous et rondelles à chaque bout ; le long de X de a à b (faces serrées). */
export function tirant(api, l, refs, a, b, [y, z], e, first, pose = (o) => o) {
  api.part(refs.tige, pose(l ? cylE('x', a - 0.018, b + 0.018, 0.006, y, z, 'zinc', 10) : T(G(cylE('x', a - 0.02, b + 0.02, 0.0054, 0, 0, 'zinc', 14), S.lathe(Array.from({ length: 2 * Math.round((b - a + 0.04) / 0.0035) }, (_, i) => [i % 2 ? 0.006 : 0.0051, a - 0.02 + i * 0.00175]), 'zinc', { axis: 'x', seg: 14 })), [0, y, z])), e(0), { noLabel: !first });
  for (const [x, s] of [[a, -1], [b, 1]]) {
    if (!l) api.part(refs.rond, pose(vers([x, y, z], [s, 0, 0], bague(0.012, 0.0063, 0, 0.0025, 'zinc', 'y', [0, 0, 0], 20))), e(s * 0.5), { noLabel: !first || s > 0 });
    else api.part(refs.rond, pose(vers([x, y, z], [s, 0, 0], cylY(0.012, 0, 0.0025, 'zinc', 10))), e(s * 0.5), { noLabel: true });
    api.part(refs.ecrou, pose(vers([x, y, z], [s, 0, 0], hexa(0.018, 0.0025, 0.0125, 'zinc'), cylY(0.0078, 0.0115, 0.0145, 'zinc', 14))), e(s), { noLabel: !first || s > 0 });
  }
}
