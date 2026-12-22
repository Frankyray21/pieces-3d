// CP000243 : pneu 12.00-20 à bandage plein, jante rouge, voile à dix goujons. Axe Z, face extérieure vers +Z, centre du pneu à z = 0.
import { S, THREE, G, T, PI, YE, geoDe, fondre, tole, bague, disque, cercle, trousC, rosace, miroir } from './base.js';
const L = 0.262, H = L / 2, PROF = 0.021;
const mem = new Map();
/** Pneu : profil tourné, sculpture en chevrons emboîtés (deux demi-bandes décalées d'un demi-pas) prise dans la surface. */
function pneu(e) {
  const c = `p${e}`; if (mem.has(c)) return mem.get(c);
  const n = 21, pas = (2 * PI) / n, R = YE;
  // rangs d'une demi-bande, du milieu à l'épaule puis au talon : [r, z, sculpté]
  const pr = e ? [[R, 0, 2], [R, 0.011, 2], [R, 0.012, 1], [R - 0.003, H * 0.8, 1], [R - 0.012, H * 0.96, 1], [R - 0.045, H, 1], [R - 0.05, H, 0], [0.445, H * 1.0, 0], [0.36, H * 0.93, 0], [0.332, H * 0.8, 0], [0.262, H * 0.76, 0]]
    : [[R, 0, 2], [R, 0.011, 2], [R, 0.012, 1], [R - 0.001, H * 0.45, 1], [R - 0.003, H * 0.8, 1], [R - 0.0065, H * 0.9, 1], [R - 0.013, H * 0.965, 1], [R - 0.045, H, 1], [R - 0.047, H, 0], [0.478, H * 1.012, 0], [0.471, H * 1.012, 0], [0.4695, H * 0.995, 0], [0.45, H, 0], [0.4, H * 0.98, 0], [0.365, H * 0.94, 0], [0.352, H * 0.9, 0], [0.35, H * 0.87, 0], [0.332, H * 0.82, 0], [0.262, H * 0.76, 0]];
  const pos = [];
  const pt = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  const P = 0.23, w = 0.115, b = 0.02; // demi-largeur de la rainure (en pas), flanc
  for (const s of [-1, 1]) {
    // colonnes : u en pas ; k : profondeur 0 à 1 ; le tout incliné avec z (chevron)
    const cols = [[-0.5, 0], [-w - b, 0], [-w, 1], [w, 1], [w + b, 0], ...(e ? [] : [[0.32, 0]]), [0.5, 0]];
    const rng = pr.length;
    for (let i = 0; i < n; i++) for (let k = 0; k < cols.length - 1; k++) for (let j = 0; j < rng - 1; j++) {
      const q = ([u, d], m) => {
        const [r, z, t] = pr[m]; const cz = Math.min(1, z / H);
        const chev = t || cz > 0.5 ? P * Math.min(cz, 1) * 1.15 : P * 1.15;
        const a = (i + u + (s > 0 ? 0.5 : 0) + (r > 0.45 ? chev : P * 1.15)) * pas;
        // au milieu : court canal d'une rainure à la rainure voisine de l'autre demi-bande
        const creux = t === 1 ? d : t === 2 ? (d || u >= 0.3 || (e && u === 0.5) ? (d ? 1 : 0) : 0) : 0;
        return pt(a, r - (r > 0.45 ? creux * PROF * (r < R - 0.03 ? 0.35 : 1) : 0), s * z);
      };
      if (j === 0) { // paroi du milieu, vers l'autre demi-bande
        const A = q(cols[k], 0), B = q(cols[k + 1], 0), ba = ([x, y]) => { const f = (R - PROF - 0.001) / Math.hypot(x, y); return [x * f, y * f, 0]; }, C = ba(B), D = ba(A);
        if (s > 0) pos.push(...A, ...C, ...B, ...A, ...D, ...C); else pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
      const A = q(cols[k], j), B = q(cols[k + 1], j), C = q(cols[k + 1], j + 1), D = q(cols[k], j + 1);
      if (s > 0) pos.push(...A, ...B, ...C, ...A, ...C, ...D); else pos.push(...A, ...C, ...B, ...A, ...D, ...C);
    }
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g = S.creaseNormals(g, 0.6);
  const m = new THREE.Mesh(g, S.box(1, 1, 1, 'pneu').material); m.userData.usureProfil = { pneu: true, neuve: true };
  mem.set(c, m); return m;
}
/** Jante à base conique en trois pièces : base, rebords, jonc ; voile déporté percé de dix trous (cercle Ø 0,338). zv : voile. */
function jante(e, zv) {
  const c = `j${e}`; if (mem.has(c)) return mem.get(c);
  if (e) { // machine complète : une seule peau, du rebord avant au rebord arrière, mais assez de côtés pour rester ronde de près
    const q = S.setQuality(1), n = 60, p = [[0.333, H * 0.93], [0.332, H * 0.98], [0.327, H * 1.0], [0.312, H * 0.945], [0.276, H * 0.9], [0.274, H * 0.955], [0.259, H * 0.955], [0.257, H * 0.88], [0.246, H * 0.86], [0.246, -H * 0.86], [0.262, -H * 0.9], [0.312, -H * 0.945], [0.327, -H], [0.333, -H * 0.93]];
    const f = fondre(S.lathe(p, 'rougeMRI', { axis: 'z', seg: n }), S.lathe([[0.139, zv - 0.0071], [0.139, zv + 0.0071], [0.247, zv + 0.0071]].reverse(), 'rougeMRI', { axis: 'z', seg: n }), S.lathe([[0.139, zv - 0.0071], [0.247, zv - 0.0071]], 'rougeMRI', { axis: 'z', seg: 24 }), T(S.cyl(0.0045, 0.055, 'brass', { seg: 6 }), [0.232, 0, zv + 0.03], [PI / 2 - 0.5, 0, 0]));
    S.setQuality(q); mem.set(c, f); return f;
  }
  const sg = e ? 36 : 72, b = [[0.246, -H * 0.86], [0.262, -H * 0.86], [0.262, -H * 0.6], [0.2545, -H * 0.5], [0.2545, H * 0.55], [0.262, H * 0.62], [0.262, H * 0.9], [0.246, H * 0.9], [0.246, -H * 0.86]];
  const reb = [[0.256, H * 0.8], [0.262, H * 0.77], [0.306, H * 0.79], [0.326, H * 0.86], [0.333, H * 0.95], [0.327, H * 1.0], [0.312, H * 0.94], [0.262, H * 0.89], [0.256, H * 0.89]];
  const o = [S.lathe(b, 'rougeMRI', { axis: 'z', seg: sg }), S.lathe(reb, 'rougeMRI', { axis: 'z', seg: sg }), S.lathe(reb.map(([r, z]) => [r, -z]).reverse(), 'rougeMRI', { axis: 'z', seg: sg }),
    bague(0.274, 0.258, H * 0.89, H * 0.955, 'rougeMRI', 'z', [0, 0, 0], sg)];
  o.push(tole('z', cercle(0, 0, 0.2475, sg), zv, 0.0143, 'rougeMRI', [[0, 0, 0.139], ...(e ? [] : trousC(10, 0.169, 0.0125))]));
  if (!e) o.push(S.weldRing(0.246, 0.008, 'rougeMRI', { axis: 'z', pos: [0, 0, zv + 0.007] }));
  o.push(T(S.cyl(0.0045, 0.055, 'brass', { seg: 10 }), [0.232, 0, zv + 0.03], [PI / 2 - 0.5, 0, 0]));
  const f = fondre(o); mem.set(c, f); return f;
}
export const ZV = -0.02; // voile, par rapport au milieu du pneu
export const roue = (e) => G(pneu(e).clone(), jante(e, ZV).clone());
/** Moyeu (essieu) : bride à dix goujons et écrous, bol noir à trois ailettes en spirale, bouchons d'huile. z = 0 : milieu du pneu. */
export function moyeu(e) {
  const c = `m${e}`; if (mem.has(c)) return mem.get(c).clone();
  const N = 'blackCast', z0 = ZV - 0.0075, z1 = 0.085, o = [];
  o.push(S.lathe([[0.1, z0 - 0.022], [0.186, z0 - 0.022], ...(e ? [] : [[0.188, z0 - 0.018], [0.188, z0 - 0.003]]), [0.186, z0], [0.137, z0], [0.137, z1 - 0.014], [0.133, z1 - 0.004], [0.124, z1], [0, z1]], N, { axis: 'z', seg: e ? 100 : 64 }));
  // trois ailettes courbes venues de fonte sur la face
  for (let k = 0; k < 3; k++) {
    const A = [], n = e ? 5 : 12; for (let i = 0; i <= n; i++) { const t = i / n, a = (k * 2 * PI) / 3 + t * 1.25, r = 0.02 + t * 0.104; A.push([Math.cos(a) * r, Math.sin(a) * r, z1 + 0.0015]); }
    o.push(S.tube ? S.tube(A, 0.0042, N, { seg: e ? 6 : 24, ends: 'none' }) : null);
  }
  o.push(S.lathe([[0, z1], [0.034, z1], [0.034, z1 + 0.007], [0.031, z1 + 0.01], [0, z1 + 0.01]], N, { axis: 'z', seg: 24 }));
  for (const [r, a] of [[0.078, 0.9], [0.112, 2.4]]) o.push(S.nut(0.022, 0.012, 'steel', { axis: 'z', pos: [Math.cos(a) * r, Math.sin(a) * r, z1 + 0.005] }));
  rosace(10, 0.169, ([x, y]) => { o.push(S.nut(0.03, 0.022, 'blackOxide', { axis: 'z', pos: [x, y, ZV + 0.0185] }), S.cyl(0.0095, 0.02, 'blackOxide', { axis: 'z', seg: 10, pos: [x, y, ZV + 0.037] })); });
  const f = fondre(o); mem.set(c, f); return f.clone();
}
