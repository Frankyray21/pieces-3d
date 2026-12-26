// Treuil XW-2100 206-400 (p. 14-15) et sa vis d'enroulement 206-419 (p. 16-17). Repère : X de la machine, tambour selon
// Z, origine sur l'axe du tambour ; la vis et la sortie du câble sont vers −X (poulies de renvoi), la chaîne vers +Z.
// Chaîne RS40 de 43 po (écrit) : 86 mailles de 1/2 po, 14 dents (40BS14) et 52 dents, d'où l'entraxe de 12,9 po.
import { S, THREE, PO, MAT, arrondi, rect, cercle, oblong, tole, pave, fusion, visCreuse, visPression, boulon, copie, cylE, chaine, autour, pignon, ecrou, instances, pose, pliage } from './_outils.js';

const { at, group } = S;
const R = 'red', ACIER = MAT.acierDoux;
const VIS = [-0.300, -0.130];                 // axe de la vis d'enroulement
const YB = -0.2795, ZF = 0.295, EP = 0.0127;  // dessous du socle, plan des flasques
const tz = (pts, m, x = 0, y = 0, seg = 56) => at(S.lathe(pts[0][0] > 0 ? [...pts, pts[0]] : pts, m, { axis: 'z', seg }), [x, y, 0]);
/** Pièce d'axe Y couchée : tête vers +Z (s > 0) ou −Z. */
const versZ = (o, s, p) => at(group(o), p, [s > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]);
/** Perforations d'une tôle : pastilles sombres sur les deux faces, en quinconce. M place le plan (u, v) → monde. */
function perfore(u0, u1, v0, v1, pas, r, M, garde = () => true, e = 0.0036) {
  const g = new THREE.CylinderGeometry(r, r, e, 8).rotateX(Math.PI / 2), mx = [];
  let k = 0;
  for (let v = v0; v <= v1 + 1e-9; v += pas * 0.866, k++) for (let u = u0 + (k % 2 ? pas / 2 : 0); u <= u1 + 1e-9; u += pas) if (garde(u, v)) mx.push(M.clone().multiply(pose(u, v, 0)));
  return instances(g, MAT.noirMat, mx);
}

// ================================================================== p. 16 : vis d'enroulement
/** Vis à filets croisés : deux gorges hélicoïdales de sens contraires creusées dans le même arbre. */
function visCroisee(L, r, prof, pas, m) {
  const na = 28, nz = 200, pos = [], nor = [], uv = [], idx = [], lg = 0.0095;
  const h = (a, z) => {
    const f = (s) => { let d = ((z / pas - s * a / (2 * Math.PI)) % 1 + 1) % 1; d = Math.min(d, 1 - d) * pas; return d; };
    const d = Math.min(f(1), f(-1)), b = Math.min(1, Math.max(0, (d - lg / 2) / 0.0022));
    const bout = Math.min(1, Math.max(0, (Math.abs(z) - L / 2 + 0.01) / 0.006));
    return r - prof * (1 - Math.max(b, bout));
  };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= na; i++) { const a = (i / na) * 2 * Math.PI, z = -L / 2 + (j / nz) * L, q = h(a, z); pos.push(Math.cos(a) * q, Math.sin(a) * q, z); nor.push(0, 0, 0); uv.push(i / na, j / nz); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + 1, c = a + na + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, S.box(0.01, 0.01, 0.01, m).material);
}
const HB = 0.27;                     // demi-écart des supports de roulement
const GX = -0.052, GY = -0.062;      // arbre de guidage, sous la vis
export function P016(api) {
  const r = 0.0205;
  const corps = [[0.0127, -HB - 0.026], [0.015, -HB - 0.024], [0.015, -HB + 0.004], [0.0185, -HB + 0.004], [0.0185, -0.225], [r, -0.223], [r, -0.215], [0, -0.215], [0, -HB - 0.026]].reverse();
  api.part(4, fusion(visCroisee(0.43, r, 0.0052, 0.0415, 'steel'), tz(corps, 'steel'), tz([[0, 0.215], [r, 0.215], [r, 0.225], [0.0185, 0.227], [0.0185, HB - 0.004], [0.015, HB - 0.004], [0.015, HB + 0.03], [0.0127, HB + 0.031], [0.0127, HB + 0.1], [0.011, HB + 0.102], [0, HB + 0.102]], 'steel')), [0, 0.1, 0], { labelAt: [0, 0.02, -0.12] });
  // Supports de roulement : plaque à rebords, logement épaulé, deux vis du fer plat, quatre fixations.
  for (const s of [-1, 1]) {
    const tr = [[0, 0, 0.0278], [0.085, 0.06, 0.0052], [0.085, -0.085, 0.0052], [-0.085, 0.06, 0.0052], [-0.085, -0.085, 0.0052], [GX, GY, 0.0095]];
    const o = fusion(tole(rect(-0.098, -0.1, 0.098, 0.075, 0.003), 0.013, R, { c: s * (HB + 0.0065 - 0.004), holes: tr }), pave(0.072, 0.098, -0.1, 0.075, s * (HB - 0.018), s * (HB - 0.004), R), pave(-0.098, -0.072, -0.1, -0.02, s * (HB - 0.018), s * (HB - 0.004), R),
      tz([[0.0165, s > 0 ? HB + 0.005 : -HB - 0.009], [0.0278, s > 0 ? HB + 0.005 : -HB - 0.009], [0.0278, s > 0 ? HB + 0.009 : -HB - 0.005], [0.0165, s > 0 ? HB + 0.009 : -HB - 0.005]], R));
    api.part(s > 0 ? 1 : 3, o, [0, 0, s * 0.24]);
    api.part(2, at(fusion(S.bearing(0.0275, 0.015, 0.013, 'steel', { axis: 'z' })), [0, 0, s * (HB - 0.003)]), [0, 0, s * 0.15], { noLabel: s > 0 });
  }
  api.part(5, fusion(tz([[0.0068, -HB - 0.032], [0.021, -HB - 0.032], [0.021, -HB - 0.026], [0.0145, -HB - 0.026], [0.0068, -HB - 0.0265]], 'zinc')), [0, 0, -0.33]);
  api.part(6, versZ(boulon(0.5 * PO, 1.25 * PO), -1, [0, 0, -HB - 0.032]), [0, 0, -0.42]);
  api.part(10, fusion(tz([[0, -HB - 0.004], [0.0092, -HB - 0.004], [0.0092, -HB + 0.006], [0.0147, -HB + 0.006], [0.0159, -HB + 0.0075], [0.0159, HB - 0.0075], [0.0147, HB - 0.006], [0.0092, HB - 0.006], [0.0092, HB + 0.004], [0, HB + 0.004]], 'chrome', GX, GY)), [-0.12, -0.1, 0], { labelAt: [GX, GY, -0.18] });
  // Bloc suiveur : passage de la vis (bagues bronze), lobe bas sur l'arbre de guidage, logement de l'ergot.
  const c0 = [[0.05, 0.05], [0.05, -0.05], [GX + 0.034, -0.05], [GX + 0.034, -0.088], [GX - 0.03, -0.088], [GX - 0.03, -0.035], [-0.05, -0.03], [-0.05, 0.05]];
  const zb = 0.02;                    // place du bloc sur la vis : un peu décentrée, comme en service
  api.part(7, at(group(fusion(tole(c0, 0.098, R, { holes: [[0, 0, 0.0256], [GX, GY, 0.0222]] }), at(S.cyl(0.028, 0.004, R, { axis: 'x', seg: 36 }), [-0.0515, 0.008, 0]))), [0, 0, zb]), [0, 0, 0], { labelAt: [0.05, 0, 0.049] });
  const bg = fusion(tz([[0.021, -0.0145], [0.0255, -0.0145], [0.0255, 0.0145], [0.021, 0.0145]], MAT.bronze));
  const jonc = (q) => fusion(S.ring(q, q - 0.0035, 0.0016, 'zinc', { axis: 'z', seg: 36 }), at(S.cyl(0.0032, 0.0016, 'zinc', { axis: 'z', seg: 10 }), [0.004, -q + 0.0045, 0]), at(S.cyl(0.0032, 0.0016, 'zinc', { axis: 'z', seg: 10 }), [-0.004, -q + 0.0045, 0]));
  for (const s of [-1, 1]) {
    api.part(8, copie(bg, [0, 0, zb + s * 0.031]), [0, 0, s * 0.07], { noLabel: s < 0 });
    api.part(9, copie(jonc(0.0262), [0, 0, zb + s * 0.0475]), [0, 0, s * 0.11], { noLabel: s < 0 });
  }
  api.part(11, fusion(tz([[0.016, zb - 0.045], [0.0221, zb - 0.045], [0.0221, zb + 0.045], [0.016, zb + 0.045]], 'cream', GX, GY)), [0, -0.05, 0.12]);
  api.part(12, copie(jonc(0.0228), [GX, GY, zb + 0.0475]), [0, -0.05, 0.19]);
  api.part(13, at(fusion(S.lathe([[0, -0.018], [0.0175, -0.018], [0.0175, -0.004], [0.0165, -0.004], [0.0165, 0.002], [0.0175, 0.002], [0.0175, 0.012], [0, 0.012]], MAT.bronze, { axis: 'x', seg: 28 }), S.box(0.014, 0.0075, 0.026, MAT.bronze, { r: 0.002, pos: [0.017, 0, 0], rot: [0.5, 0, 0] })), [-0.03, 0.008, zb]), [-0.1, 0, 0]);
  api.part(14, at(fusion(S.lathe([[0.0016, -0.0055], [0.0275, -0.0055], [0.0275, 0.0035], [0.026, 0.005], [0.0016, 0.005], [0.0016, -0.0055]], 'steel', { axis: '-x', seg: 36 })), [-0.059, 0.008, zb]), [-0.17, 0, 0]);
  const v15 = boulon(3 / 8 * PO, PO), couX = (o, p) => at(group(o), p, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) api.part(15, couX(v15.clone(), [-0.064, 0.008 + s * 0.019, zb]), [-0.24, 0, 0], { noLabel: s < 0 });
  api.part(16, pave(GX - 0.045, GX - 0.0323, -0.1, -0.0745 + 0.006, -HB + 0.004, HB - 0.004, R), [-0.14, -0.16, 0]);
  const v22 = boulon(5 / 16 * PO, 1.25 * PO), r27 = fusion(S.ring(0.0068, 0.0042, 0.0021, 'zinc', { seg: 16 }));
  for (const s of [-1, 1]) {
    api.part(27, versZ(r27.clone(), s, [GX - 0.0385, -0.085, s * (HB + 0.0102)]), [-0.05, -0.05, s * 0.3], { noLabel: s < 0 });
    api.part(22, versZ(v22.clone(), s, [GX - 0.0385, -0.085, s * (HB + 0.0113)]), [-0.05, -0.05, s * 0.36], { noLabel: s < 0 });
    api.part(23, at(fusion(S.cyl(0.0042, 0.004, 'zinc', { seg: 6 }), S.lathe([[0, 0.002], [0.0026, 0.002], [0.0023, 0.006], [0.0029, 0.0078], [0.0016, 0.01], [0, 0.01]], 'zinc', { seg: 12 })), s > 0 ? [-0.0655, 0.008, zb] : [-0.052, -0.02, zb + 0.036], [0, 0, Math.PI / 2]), [-0.28, s > 0 ? 0 : -0.06, 0], { noLabel: s < 0 });
  }
  api.part(24, couX(visPression(0.25 * PO, 0.25 * PO, 'zinc'), [-0.0502, 0.036, zb + 0.03]), [-0.12, 0.05, 0.03]);
  // Support des rouleaux : deux flancs ajourés, dessus en étoile, fond ; axes à épaulement et rouleaux.
  const yb = 0.05, g = [], ZS = 0.046;
  const fl = arrondi([[-0.055, 0], [0.055, 0], [0.098, 0.022, 0.016], [0.098, 0.046, 0.016], [0.045, 0.088, 0.008], [-0.045, 0.088, 0.008], [-0.098, 0.046, 0.016], [-0.098, 0.022, 0.016]], 0);
  for (const s of [-1, 1]) g.push(tole(fl, 0.0063, R, { c: s * ZS, holes: [[-0.082, 0.034, 0.0066], [0.082, 0.034, 0.0066], oblong([-0.034, 0.022], [0.034, 0.022], 0.006), oblong([-0.045, 0.043], [0.045, 0.043], 0.006), oblong([-0.034, 0.064], [0.034, 0.064], 0.006)] }));
  g.push(pave(-0.052, 0.052, 0, 0.0063, -ZS, ZS, R));
  g.push(tole(arrondi([[-0.05, -0.05], [-0.022, -0.05], [-0.022, -0.034, 0.006], [0.022, -0.034, 0.006], [0.022, -0.05], [0.05, -0.05], [0.05, -0.02], [0.034, -0.02, 0.004], [0.034, 0.02, 0.004], [0.05, 0.02], [0.05, 0.05], [0.022, 0.05], [0.022, 0.034, 0.006], [-0.022, 0.034, 0.006], [-0.022, 0.05], [-0.05, 0.05], [-0.05, 0.02], [-0.034, 0.02, 0.004], [-0.034, -0.02, 0.004], [-0.05, -0.02]], 0), 0.0075, R, { plan: 'xz', c: 0.0878, holes: [[0, -0.0155, 0.0066], [0, 0.0155, 0.0066]] }));
  api.part(17, at(group(fusion(...g)), [0, yb, zb]), [0, 0.12, 0], { labelAt: [0.09, 0.05, 0.05] });
  const rv = fusion(S.lathe([[0.0066, -0.036], [0.0127, -0.036], [0.0127, 0.036], [0.0066, 0.036], [0.0066, -0.036]], 'steel', { seg: 24 }), ...[-1, 1].map((s) => S.ring(0.015, 0.0066, 0.002, 'cream', { pos: [0, s * 0.037, 0], seg: 24 })));
  const rh = fusion(tz([[0.0068, -0.04], [0.0254, -0.04], [0.0254, -0.033], [0.0165, -0.025], [0.0145, 0], [0.0165, 0.025], [0.0254, 0.033], [0.0254, 0.04], [0.0068, 0.04]], 'steel'), ...[-1, 1].map((s) => S.ring(0.0125, 0.0066, 0.002, 'cream', { axis: 'z', pos: [0, 0, s * 0.041], seg: 24 })));
  const ep = fusion(S.lathe([[0, -0.1], [0.0044, -0.1], ...S.thread(0.0046, -0.099, -0.089, { maxTurns: 6 }), [0.0063, -0.0885], [0.0063, 0], [0.0095, 0], [0.0095, 0.0075], [0.0088, 0.008], [0.004, 0.008], [0.004, 0.004], [0, 0.004]], 'blackOxide', { seg: 18 }));
  for (const s of [-1, 1]) {
    api.part(18, copie(rv, [0, yb + 0.0455, zb + s * 0.0155]), [0, 0.26, 0], { noLabel: s < 0 });
    api.part(20, copie(ep, [0, yb + 0.092, zb + s * 0.0155]), [0, 0.38, 0], { noLabel: s < 0 });
    api.part(19, copie(rh, [s * 0.082, yb + 0.034, zb]), [s * 0.12, 0.12, 0.1], { noLabel: s < 0 });
    api.part(20, versZ(ep.clone(), -1, [s * 0.082, yb + 0.034, zb - ZS - 0.0035]), [s * 0.05, 0.12, -0.16], { noLabel: true });
    api.part(21, versZ(ecrou(3 / 8 * PO, { nylon: true }), 1, [s * 0.082, yb + 0.034, zb + ZS + 0.0035]), [s * 0.05, 0.12, 0.2], { noLabel: s < 0 });
  }
  const v26 = boulon(3 / 8 * PO, 1.25 * PO), r25 = fusion(S.ring(0.0085, 0.005, 0.0024, 'zinc', { seg: 18 }));
  [[-0.036, -0.036], [0.036, -0.036], [0.036, 0.036], [-0.036, 0.036]].forEach(([x, z], i) => {
    api.part(25, copie(r25, [x, yb + 0.0075, zb + z]), [0, 0.18, 0], { noLabel: i > 0 });
    api.part(26, copie(v26, [x, yb + 0.0087, zb + z]), [0, 0.2, 0.0], { noLabel: i !== 1 });
  });
  return { view: { dir: [-0.9, 0.6, 0.8] } };
}

// ================================================================== p. 14 : treuil
const ZC = 0.334;                    // plan de la chaîne
export function P014(api) {
  const [vx, vy] = VIS, y0 = YB + EP;
  // Socle 206-414 : fond à quatre jours, quatre blocs taraudés.
  const jour = [[-0.335, -0.215, -0.02, -0.02], [-0.335, 0.02, -0.02, 0.215], [0.035, -0.215, 0.185, -0.02], [0.035, 0.02, 0.185, 0.215]].map(([a, b, c, d]) => rect(a, b, c, d, 0.02));
  const socle = [tole(arrondi([[-0.425, -0.288, 0.01], [0.255, -0.288, 0.01], [0.255, 0.288, 0.01], [-0.425, 0.288, 0.01]], 0), EP, R, { plan: 'xz', c: YB + EP / 2, holes: [...jour, [-0.34, -0.25, 0.0105], [-0.34, 0.25, 0.0105], [0.21, -0.25, 0.0105], [0.21, 0.25, 0.0105]] })];
  for (const s of [-1, 1]) for (const x of [-0.375, 0.175]) socle.push(pave(x - 0.045, x + 0.045, y0, y0 + 0.045, s * 0.257, s * 0.2885, R), S.weld([[x - 0.045, y0, s * 0.256], [x + 0.045, y0, s * 0.256]], 0.006, MAT.cordon));
  socle.push(tole(arrondi([[-0.018, 0], [0.018, 0], [0.018, 0.035, 0.008], [-0.018, 0.035, 0.008]], 0), 0.0095, R, { holes: [[0, 0.02, 0.006]] }));
  socle.at(-1).position.set(-0.418, y0 - 0.002, 0.03); socle.at(-1).rotation.y = Math.PI / 2;
  api.part(1, fusion(...socle), [0, -0.16, 0], { labelAt: [-0.1, y0, 0.27] });
  // Flasques : arc au-dessus du tambour, aile basse vers la vis.
  const arc = Array.from({ length: 25 }, (_, i) => { const a = -0.42 + (i / 24) * (Math.PI + 0.42 - 0.35); return [Math.cos(a) * 0.286, Math.sin(a) * 0.286]; });
  const flasque = [[0.262, YB + 0.022], [0.285, YB + 0.045], ...arc, [-0.285, 0.05], [-0.415, 0.02], [-0.425, 0.012], [-0.425, YB + 0.022]];
  const tir = [0.35, 1.0, 1.95, 2.55].map((a) => [Math.cos(a) * 0.271, Math.sin(a) * 0.271]);
  const pal = [0, 1, 2, 3].map((i) => [Math.cos(Math.PI / 4 + i * Math.PI / 2) * 0.073, Math.sin(Math.PI / 4 + i * Math.PI / 2) * 0.073]);
  const rtr = [[-0.4, y0 + 0.022], [-0.35, y0 + 0.022], [0.15, y0 + 0.022], [0.2, y0 + 0.022]];
  for (const s of [-1, 1]) {
    const h = [[0, 0, s > 0 ? 0.052 : 0.055], ...tir.map(([x, y]) => [x, y, 0.0052]), ...pal.map(([x, y]) => [x, y, 0.0068]), ...rtr.map(([x, y]) => [x, y, 0.0068]), [vx, vy, 0.033], [vx + 0.085, vy + 0.06, 0.0052], [vx + 0.085, vy - 0.085, 0.0052], [vx - 0.085, vy + 0.06, 0.0052], [vx - 0.085, vy - 0.085, 0.0052], [-0.17, 0.16, 0.004], [0.1, -0.19, 0.004], [0.23, -0.12, 0.004], [-0.1, -0.21, 0.004]];
    api.part(s > 0 ? 2 : 3, tole(flasque, EP, R, { c: s * ZF, holes: h }), [0, 0, s * 0.34], { labelAt: [0.1, 0.24, s * ZF] });
  }
  // Tambour : joues de 20 po, moyeu, arbres d'extrémité.
  const zj = 0.262;
  api.part(4, fusion(tz([[0, -0.36], [0.0235, -0.36], [0.0254, -0.357], [0.0254, -0.283], [0.045, -0.281], [0.045, -zj - 0.0127], [0.2515, -zj - 0.0127], [0.254, -zj - 0.01], [0.254, -zj + 0.002], [0.2515, -zj + 0.0045], [0.087, -zj + 0.0045], [0.084, -zj + 0.0075], [0.084, zj - 0.0075], [0.087, zj - 0.0045], [0.2515, zj - 0.0045], [0.254, zj - 0.002], [0.254, zj + 0.01], [0.2515, zj + 0.0127], [0.045, zj + 0.0127], [0.045, 0.281], [0.0254, 0.283], [0.0254, 0.318], [0.0127, 0.32], [0.0127, 0.352], [0.0115, 0.353], [0, 0.353]], R, 0, 0, 80)), [0, 0, 0], { labelAt: [0.1, 0.22, zj] });
  const t8 = cylE([0, 0, -ZF + EP / 2], [0, 0, ZF - EP / 2], 0.0127, 'steel', 24);
  const v1 = boulon(3 / 8 * PO, PO), v34 = boulon(3 / 8 * PO, 0.75 * PO), v175 = boulon(3 / 8 * PO, 1.75 * PO), v12 = boulon(0.5 * PO, 1.25 * PO), zf = ZF + EP / 2;
  tir.forEach(([x, y], i) => {
    const o = t8.clone(); o.position.set(x, y, 0); api.part(8, o, [x * 0.5, y * 0.7, 0], { noLabel: i !== 1 });
    for (const s of [-1, 1]) api.part(24, versZ(v1.clone(), s, [x, y, s * zf]), [0, 0, s * 0.42], { noLabel: !(s > 0 && i === 1) });
  });
  // Paliers à bride ronde pilotée MFC-2.
  const palier = fusion(tz([[0.0415, 0], [0.095, 0], [0.095, 0.012], [0.092, 0.015], [0.066, 0.016], [0.058, 0.03], [0.047, 0.031], [0.0415, 0.026]], 'gunmetal'), tz([[0.0256, -0.006], [0.0412, -0.006], [0.0412, 0.026], [0.034, 0.031], [0.034, 0.038], [0.0256, 0.038]], 'steel'), at(S.cyl(0.0035, 0.009, 'zinc', { seg: 8 }), [0, 0.062, 0.024]), tz([[0.047, -EP], [0.0515, -EP], [0.0515, 0], [0.047, 0]], 'gunmetal'));
  for (const s of [-1, 1]) {
    api.part(9, at(palier.clone(), [0, 0, s * zf], [0, s > 0 ? 0 : Math.PI, 0]), [0, 0, s * 0.46], { noLabel: s < 0 });
    pal.forEach(([x, y], i) => api.part(25, versZ(v12.clone(), s, [x, y, s * (zf + (s > 0 ? 0.0165 : 0.0165))]), [0, 0, s * 0.54], { noLabel: !(s > 0 && i === 0) }));
    rtr.forEach(([x, y]) => api.part(25, versZ(v12.clone(), s, [x, y, s * zf]), [0, 0, s * 0.42], { noLabel: true }));
    // Supports de la vis : quatre vis et écrous par côté.
    [[0.085, 0.06], [0.085, -0.085], [-0.085, 0.06], [-0.085, -0.085]].forEach(([x, y], i) => {
      api.part(30, versZ(v175.clone(), s, [vx + x, vy + y, s * zf]), [0, 0, s * 0.42], { noLabel: !(s < 0 && i === 0) });
      api.part(28, versZ(ecrou(3 / 8 * PO, { nylon: true }), -s, [vx + x, vy + y, s * (HB - 0.018 * (x > 0 || y < 0 ? 1 : 0.22))]), [0, 0.05, -s * 0.05], { noLabel: !(s < 0 && i === 0) });
    });
  }
  api.part(6, at(group(api.sub('P016')), [vx, vy, 0]), [-0.2, 0.0, 0]);
  // Chaîne : 14 dents sur l'arbre du tambour, 52 sur la vis ; brin mou poussé par le tendeur Rosta.
  const p = PO / 2, r14 = p / 2 / Math.sin(Math.PI / 14), r52 = p / 2 / Math.sin(Math.PI / 52);
  api.part(23, at(fusion(pignon(14, p, 0.0072, 'steel', { trou: 0.0127 }), tz([[0.0127, 0.0036], [0.021, 0.0036], [0.021, 0.018], [0.0127, 0.018]], 'steel')), [0, 0, ZC]), [0, 0, 0.62]);
  const alleg = [0, 1, 2, 3, 4].map((i) => [Math.cos(i * 1.2566) * 0.064, Math.sin(i * 1.2566) * 0.064, 0.016]);
  api.part(7, at(fusion(pignon(52, p, 0.0072, 'darkSteel', { trou: 0.0135, holes: alleg }), tz([[0.0135, -0.008], [0.03, -0.008], [0.03, 0.008], [0.0135, 0.008]], 'darkSteel')), [vx, vy, ZC]), [0, 0, 0.6]);
  const ch = chaine(autour([0, 0], r14, [vx, vy], r52, 60), p, { material: 'darkSteel' }); ch.position.z = ZC; ch.name = 'Chaîne RS40, 43 po';
  api.add(ch);
  // Embrayage du haut de la vis : rondelle, ressort, volant à main, jonc et goupille.
  const zv = ZC + 0.0085;
  api.part(5, at(fusion(S.torus(0.066, 0.0075, 'blackOxide', { axis: 'z' }), at(S.lathe([[0.013, 0], [0.0225, 0], [0.0225, 0.007], [0.045, 0.0045], [0.061, 0.0035], [0.061, 0], [0.045, 0.001], [0.0225, 0.001], [0.013, 0]], 'blackOxide', { axis: 'z', seg: 48 }), [0, 0, -0.002])), [vx, vy, zv + 0.0075]), [0, 0, 0.74]);
  api.part(10, fusion(tz([[0.013, zv + 0.0055], [0.022, zv + 0.0055], [0.022, zv + 0.0085], [0.013, zv + 0.0085]], 'zinc', vx, vy)), [0, 0, 0.82]);
  api.part(11, at(fusion(S.spring(0.0165, 0.0016, 0.012, 3.5, 'steel', { axis: 'z' })), [vx, vy, zv + 0.0155]), [0, 0, 0.88]);
  api.part(32, fusion(tz([[0.0122, zv + 0.0225], [0.0175, zv + 0.0225], [0.0175, zv + 0.024], [0.0122, zv + 0.024]], 'blackOxide', vx, vy)), [0, 0, 0.94]);
  api.part(34, at(fusion(S.shell(0.004, 0.0024, 2 * PO, 'darkSteel', { seg: 14 })), [vx, vy, zv + 0.0275], [0, 0, 0.4]), [0, 0.12, 0.98]);
  // Tendeur SE15 : corps carré sur le flasque, bras, pignon fou à dix dents contre le brin bas.
  const [tx, ty] = [-0.075, -0.175], [px, py] = [-0.115, -0.112];
  api.part(33, fusion(S.box(0.04, 0.04, 0.022, 'blue', { r: 0.004, pos: [tx, ty, zf + 0.0112] }), tole(oblong([tx, ty], [px, py], 0.013), 0.005, 'blue', { c: zf + 0.0245, holes: [[px, py, 0.0066]] })), [0, -0.1, 0.5]);
  api.part(12, at(fusion(pignon(10, p, 0.0072, 'steel', { trou: 0.0066 }), S.ring(0.012, 0.0066, 0.011, 'steel', { axis: 'z', seg: 24 })), [px, py, ZC]), [0, -0.1, 0.6]);
  api.part(31, versZ(fusion(visCreuse(0.5 * PO, 1.25 * PO)), 1, [px, py, ZC + 0.006]), [0, -0.1, 0.7]);
  api.part(35, versZ(fusion(S.bolt(0.008, 0.04, 'zinc')), 1, [tx, ty, zf + 0.027]), [0, -0.14, 0.6]);
  // 13 : carter de chaîne en goutte, tôle pliée, regard rond sur le volant.
  const gout = (d) => { const R1 = 0.044 + d, R2 = 0.118 + d; return autour([0, 0], R1, [vx, vy], R2, 16); };
  const c13 = [tole(gout(0.005), 0.003, R, { c: 0.3745, holes: [[vx, vy, 0.0785]] }), tole(gout(0.005), 0.058, R, { c: 0.3445, holes: [gout(0.002)] })];
  for (const [x, y] of [[0.062, 0.03], [-0.2, 0.072], [-0.14, -0.21], [0.01, -0.062]]) c13.push(tole(arrondi([[x - 0.016, y - 0.012], [x + 0.016, y - 0.012], [x + 0.016, y + 0.012], [x - 0.016, y + 0.012]], 0.005), 0.003, R, { c: zf + 0.0016 }));
  api.part(13, fusion(...c13), [0, 0, 1.05], { labelAt: [0, 0.03, 0.375] });
  // 14 : capot perforé de la vis, fente à garniture 16 où sort le câble ; 15 : grille du tambour.
  const xa = -0.437, yh = 0.135, w = 0.272;
  const plis = [[xa, YB + 0.05], [xa, yh - 0.055], [xa + 0.055, yh], [-0.245, yh]];
  const M1 = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(xa, 0, 0), M2 = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, yh, 0);
  const face = tole(rect(YB + 0.05, -w, yh - 0.05, w).map(([a, b]) => [b, a]), 0.003, R, { plan: 'zy', c: xa, holes: [oblong([-w + 0.05, 0.035], [w - 0.05, 0.035], 0.025)] });
  const rab = [];
  for (const s of [-1, 1]) rab.push(tole(arrondi([[xa, YB + 0.02], [xa + 0.045, YB + 0.02], [xa + 0.045, -0.02], [-0.245, 0.03], [-0.2, yh + 0.02, 0.01], [xa + 0.055, yh], [xa, yh - 0.055]], 0), 0.003, R, { c: s * w }));
  void plis;
  api.part(14, group(fusion(face, ...rab, pave(xa + 0.053, -0.235, yh - 0.0015, yh + 0.0015, -w, w, R), at(group(tole(rect(-0.0385, -w, 0.0385, w), 0.003, R, { plan: 'xz' })), [xa + 0.0275, yh - 0.0275, 0], [0, 0, Math.PI / 4])), perfore(-w + 0.035, w - 0.035, YB + 0.07, -0.035, 0.0125, 0.0042, M1), perfore(xa + 0.08, -0.27, -w + 0.04, w - 0.04, 0.0125, 0.0042, M2)), [-0.5, 0, 0], { labelAt: [xa, yh - 0.03, -0.2] });
  api.part(16, tole(oblong([-w + 0.04, 0.035], [w - 0.04, 0.035], 0.034), 0.00635, 'rubber', { plan: 'zy', c: xa + 0.0052, holes: [oblong([-w + 0.05, 0.035], [w - 0.05, 0.035], 0.014)] }), [-0.38, 0, 0]);
  const X = (o, q) => at(group(o), q, [0, 0, Math.PI / 2]);
  for (const z of [-0.16, 0, 0.16]) for (const y of [-0.001, 0.071]) api.part(29, X(v1.clone(), [xa - 0.0015, y, z]), [-0.6, 0, 0], { noLabel: !(z < -0.1 && y < 0) });
  // Grille : trois pans autour du tambour, côté avant et dessus.
  const R15 = 0.292, g15 = [], pf = [], pans = [[0.42, 1.12], [1.12, 1.82], [-0.32, 0.42]];
  for (const [a, b] of pans) {
    const A = [Math.cos(a) * R15, Math.sin(a) * R15], B = [Math.cos(b) * R15, Math.sin(b) * R15], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = Math.atan2(B[1] - A[1], B[0] - A[0]);
    const m = tole(rect(-L / 2 - 0.0008, -0.301, L / 2 + 0.0008, 0.301), 0.003, R, { plan: 'xz' });
    g15.push(at(group(m), [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0], [0, 0, t]));
    const M = new THREE.Matrix4().makeRotationZ(t).setPosition((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    pf.push(perfore(-L / 2 + 0.03, L / 2 - 0.03, -0.27, 0.27, 0.0135, 0.0046, M));
  }
  api.part(15, group(fusion(...g15), ...pf), [0.35, 0.35, 0], { labelAt: [0.2, 0.21, 0.1] });
  // 17 : garde latérale du côté du moteur, en équerre et perforée ; 18 et 19 : plaques du bas.
  const c17 = arrondi([[-0.425, YB + 0.03], [-0.385, YB + 0.03], [-0.385, 0.03], [-0.3, 0.03, 0.01], [-0.215, 0.03], [-0.24, 0.105, 0.01], [-0.17, 0.2], [-0.245, 0.21, 0.01], [-0.425, 0.13, 0.02]], 0);
  api.part(17, group(tole(c17, 0.003, R, { c: -zf - 0.0018, holes: [[-0.395, 0.06, 0.011], [-0.275, 0.13, 0.009]] }), perfore(-0.37, -0.29, 0.055, 0.12, 0.0125, 0.0042, new THREE.Matrix4().makeTranslation(0, 0, -zf - 0.0018))), [-0.1, 0, -0.45]);
  api.part(18, fusion(tole(rect(-0.1, YB + 0.0135, 0.1, YB + 0.049).map(([z, y]) => [z * 2.6, y]), 0.003, 'inox', { plan: 'zy', c: xa + 0.0035 })), [-0.36, -0.1, 0]);
  api.part(19, fusion(pave(-0.43, -0.31, y0 + 0.0005, y0 + 0.0035, -0.24, 0.24, 'inox'), at(group(pave(-0.05, 0.05, -0.0015, 0.0015, -0.24, 0.24, 'inox')), [-0.262, y0 + 0.018, 0], [0, 0, 0.35])), [-0.3, -0.2, 0.05]);
  const v26 = [[X, [xa - 0.0015, YB + 0.062, -0.22]], [X, [xa - 0.0015, YB + 0.062, 0.22]], [X, [xa - 0.0015, YB + 0.062, 0]], ...[-1, 1].flatMap((s) => [[(o, q) => versZ(o, s, q), [-0.255, 0.105, s * (zf + 0.0034 * (s < 0 ? 1 : 0))]], [(o, q) => versZ(o, s, q), [-0.41, 0.005, s * (zf + 0.0034 * (s < 0 ? 1 : 0))]]]), [(o, q) => at(group(o), q, [0, 0, -0.42 - 0.35 + Math.PI * 0]), [0.215, 0.202, -0.29]], [(o, q) => at(group(o), q, [0, 0, -0.8]), [0.215, 0.202, 0.29]], [(o, q) => at(group(o), q, [0, 0, -0.1]), [0.03, 0.281, -0.29]], [(o, q) => at(group(o), q, [0, 0, -0.1]), [0.03, 0.281, 0.29]]];
  v26.forEach(([f, q], i) => api.part(26, f(v34.clone(), q), i < 3 ? [-0.6, 0, 0] : i < 5 ? [0, 0, -0.55] : i < 7 ? [0, 0, 0.45] : [0.35, 0.45, 0], { noLabel: i !== 0 }));
  // Support de moteur 206-027 en cloche, couronne crantée du capteur, arbres porte-capteur.
  const zm = -zf - 0.033;
  api.part(20, fusion(tz([[0.062, zm - 0.046], [0.1, zm - 0.046], [0.106, zm - 0.04], [0.106, zm - 0.009], [0.128, zm - 0.009], [0.128, zm + 0.004], [0.098, zm + 0.004], [0.098, zm - 0.034], [0.062, zm - 0.034]], R), ...[0, 1, 2, 3].map((i) => at(S.cyl(0.0068, 0.002, 'black', { axis: 'z', seg: 14 }), [Math.cos(i * 1.571 + 0.3) * 0.081, Math.sin(i * 1.571 + 0.3) * 0.081, zm - 0.0465]))), [0, 0, -0.72]);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; api.part(29, versZ(v1.clone(), -1, [Math.cos(a) * 0.117, Math.sin(a) * 0.117, zm - 0.009]), [0, 0, -0.82], { noLabel: true }); }
  const cr = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const [q, r] of [[-0.12, 0.088], [-0.1, 0.076], [0.1, 0.076], [0.12, 0.088], [0.35, 0.088], [0.6, 0.088]]) cr.push([Math.cos(a + q) * r, Math.sin(a + q) * r]); }
  api.part(21, tole(cr, 0.0127, 'zinc', { c: -zf - 0.0235 - 0.02, holes: [[0, 0, 0.0258]] }), [0, 0, -0.6]);
  for (const s of [-1, 1]) api.part(36, at(visPression(5 / 16 * PO, 0.75 * PO), [Math.sin(0.52) * s * 0.0885, Math.cos(0.52) * 0.0885, -zf - 0.0435], [0, 0, -s * 0.52]), [0, 0.12, -0.6], { noLabel: s > 0 });
  const c22 = fusion(at(S.cyl(0.0127, 0.034, 'steel', { axis: 'z', seg: 24 }), [0, 0, 0]), S.box(0.02, 0.008, 0.012, 'steel', { pos: [0, 0.008, -0.013] }));
  api.part(22, copie(c22, [-0.275, 0.13, -zf - 0.017 + 0.02]), [-0.08, 0.08, -0.5]); api.part(22, copie(c22, [-0.395, 0.06, -zf - 0.017 + 0.02]), [-0.08, 0.08, -0.5], { noLabel: true });
  api.part(24, versZ(v1.clone(), 1, [vx, vy, HB + 0.108]), [0, 0, 1.0], { noLabel: true });
  const r27 = fusion(S.ring(0.0103, 0.005, 0.0016, 'zinc', { seg: 20 }));
  v26.slice(7).forEach(([f, q], i) => { const o = f(r27.clone(), [q[0], q[1], q[2]]); api.part(27, o, [0.35, 0.42, 0], { noLabel: i > 0 }); });
  return { view: { dir: [-0.9, 0.7, 0.9] } };
}
void cercle; void pliage;
