// Outils communs de la BTI LP12 refaite : formes et matières de la vague 1, raccords, cotes, insertion des sous-ensembles.
import * as THREE from 'three';
import { mat as matiere, withFinish } from '../../viewer/materials.js';
import { S as S0, G, T, imprime, tourne as tourne0 } from '../cubex-mri-5200/outils.js';
import { extrude } from './tole.js';
export * from '../cubex-mri-5200/outils.js';
export { fondre, geoDe } from './fusion.js';
export * from './cotes.js';
export { prise, prisePosee, brancher, gaine } from './raccords.js';
export { corde as cordePesante, raccord as raccordPose } from './raccords.js';

/** Formes communes, avec les tôles chanfreinées de la LP12 (tole.js). */
export const S = { ...S0, extrude };
/**
 * Pièce tournée dessinée par sa seule peau du dehors (bague sans alésage, goujon ou tête sans dessous) : le profil est refermé,
 * d'un disque s'il touche l'axe, sans quoi l'intérieur se voit au travers, de dos. Reste tel quel un profil dont la fermeture
 * recouperait la peau, qui montre le dedans d'un creux, ou dont la face plate s'arrête au bord d'un trou (empreinte dessinée à part).
 */
function refermer(p) {
  const n = p.length, a = p[0], z = p[n - 1], axeA = a[0] < 1e-6, axeZ = z[0] < 1e-6;
  if (n < 2 || (axeA && axeZ) || (axeZ && Math.abs(p[1][1] - a[1]) < 1e-6) || (axeA && Math.abs(p[n - 2][1] - z[1]) < 1e-6)) return p;
  const s = axeZ ? [0, a[1]] : z, t = axeA ? [0, z[1]] : a, u = t[0] - s[0], v = t[1] - s[1];
  if (Math.hypot(u, v) < 1e-6) return p;
  let large = 0; for (const [r, y] of p) { const e = u * (y - s[1]) - v * (r - s[0]); if (e < -1e-9) return p; large = Math.max(large, e); }
  return large < 1e-9 ? p : axeZ ? [s, ...p] : [...p, t];
}
/** Fil (THREE.TubeGeometry) coupé net : ses deux bouts sont fermés d'un disque. */
export function finsDeFil(o) {
  o.traverse((m) => {
    const t = m.isMesh && m.geometry.parameters; if (!t?.tubularSegments || t.closed) return;
    const { position: P, normal: N, uv: U } = m.geometry.attributes, k = t.radialSegments, pos = [...P.array], nor = [...N.array], uv = [...U.array], I = [...m.geometry.index.array];
    for (const [b, s] of [[0, -1], [t.tubularSegments * (k + 1), 1]]) {
      const d = t.path.getTangentAt(s < 0 ? 0 : 1).multiplyScalar(s), n = pos.length / 3;
      for (let i = 0; i < k; i++) { pos.push(P.getX(b + i), P.getY(b + i), P.getZ(b + i)); nor.push(d.x, d.y, d.z); uv.push(0, 0); }
      for (let i = 1; i < k - 1; i++) I.push(n, s < 0 ? n + i : n + i + 1, s < 0 ? n + i + 1 : n + i);
    }
    const g = new THREE.BufferGeometry(); for (const [nom, l, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(l, w));
    g.setIndex(I); Object.assign(g.userData, m.geometry.userData); m.geometry = g;
  });
  return o;
}
/** Étiquette plane (imprime, texte) enroulée sur une virole de rayon R, d'axe local « y » ou « x » : le milieu ne bouge pas, les bords suivent la tôle. */
export function enrouler(o, R, axe = 'y') {
  const { width: w, height: h } = o.geometry.parameters, v = axe === 'x', g = new THREE.PlaneGeometry(w, h, v ? 1 : 12, v ? 12 : 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const a = (v ? P.getY(i) : P.getX(i)) / R, s = Math.sin(a), c = Math.cos(a);
    if (v) P.setY(i, R * s); else P.setX(i, R * s);
    P.setZ(i, R * (c - 1)); g.attributes.normal.setXYZ(i, v ? 0 : s, v ? s : 0, c);
  }
  o.geometry = g; return o;
}
/** Bord d'une empreinte six pans (r : rayon sur angles) sous un trou rond de même rayon : comble le jour laissé sur chaque pan. */
export const lunules = (r, y, m = 'zinc', o = {}) => S.lathe([[1.17 * r, y], [r, y]], m, { ...o, seg: 6 });
/** Étiquette dont on voit aussi l'envers (planche sans ses tôles, réservoir clair) : son dos de papier, contre elle. */
export function dosPapier(o) {
  const g = o.geometry.clone(), I = g.index.array, N = g.attributes.normal.array;
  for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  for (let i = 0; i < N.length; i++) N[i] = -N[i];
  const d = new THREE.Mesh(g, matiere('cream')); d.position.z = -0.0003; d.userData.noEdges = true; o.add(d); return o;
}
// Formes demandées plusieurs fois aux mêmes cotes (écrous, tiges, platines) : une seule géométrie, posée autant de fois qu'il faut.
const FORMES = new Map();
for (const nom of ['lathe', 'box', 'cyl', 'ring', 'nut', 'bolt', 'weldRing', 'shell', 'spring', 'tube', 'gear', 'torus', 'boltSet']) {
  const f = S0[nom];
  S[nom] = (...a) => {
    const q = S0.setQuality(1); S0.setQuality(q);
    // Machine entière : un écrou en six-pans chanfreiné, sans son taraudage caché par la vis.
    if (nom === 'nut' && q < 1) { const [d, h, m, o] = a, R = d * 0.577; return S.lathe([[0, -h / 2], [R * 0.9, -h / 2], [R, -h * 0.4], [R, h * 0.4], [R * 0.9, h / 2], [0, h / 2]], m, { ...o, seg: 6 }); }
    // Pièce vue seule ou éclatée : ni peau ouverte, ni ressort ou fil aux bouts ouverts.
    if (nom === 'lathe' && q === 1) a[0] = refermer(a[0]);
    const c = `${nom}${q}${JSON.stringify(a.map((x) => x?.uuid ?? x))}`; let o = FORMES.get(c); if (!o) { o = f(...a); if ((nom === 'spring' || nom === 'tube') && q === 1) finsDeFil(o); FORMES.set(c, o); } return o.clone();
  };
}
/** Pièce tournée, profil fermé dans un sens ou dans l'autre ; peau ouverte refermée comme ci-dessus. */
export const tourne = (profil, ...reste) => { const q = S0.setQuality(1); S0.setQuality(q); return tourne0(q === 1 ? refermer(profil) : profil, ...reste); };
const Q = Math.PI / 2;
/** Tôle découpée d'épaisseur ep : tz selon Z (profil x, y), tx selon X (profil z, y), ty selon Y (profil x, z). */
export const tz = (pts, ep, m = 'red', { z = 0, trous = [], bevel = 0 } = {}) => T(extrude(pts, ep, m, { holes: trous, bevel }), [0, 0, z]);
export const tx = (pts, ep, m = 'red', { x = 0, trous = [], bevel = 0 } = {}) => T(extrude(pts, ep, m, { holes: trous, bevel }), [x, 0, 0], [0, -Q, 0]);
export const ty = (pts, ep, m = 'red', { y = 0, trous = [], bevel = 0 } = {}) => T(extrude(pts, ep, m, { holes: trous, bevel }), [0, y, 0], [Q, 0, 0]);

const cache = new Map();
const mat = (nom, p, fin, reg) => {
  if (!cache.has(nom)) {
    const C = p.clearcoat !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new C({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }); m.name = nom;
    cache.set(nom, withFinish(m, fin, reg));
  }
  return cache.get(nom);
};
/** Matières de l'unité 4845, d'après ses photos. À passer telles quelles aux formes (S.box(…, C.rouge)). */
export const C = {
  // Rouge MRI d'après les photos : sombre, un peu terne, laque satinée ; intact sur les tôles.
  get rouge() { return mat('red', { color: 0x861110, metalness: 0, roughness: 0.54, clearcoat: 0.3, clearcoatRoughness: 0.36 }, 'paint', { tint: 0.05, rough: 0.12, wave: 0.004, large: 0.06 }); },   // teinte et lustre presque égaux : plus fort, le toit de cabine se marbrait
  /** Même laque que la tôle, un ton plus sombre : elle tire dans les écailles et le cordon se lit comme une ligne. */
  get cordon() { return mat('cordonPeint', { color: 0x560b0b, metalness: 0, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.34 }, 'paint', { tint: 0.16 }); },
  get grisFonce() { return mat('grisFonce4845', { color: 0x34373a, metalness: 0, roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.45 }, 'paint', { fine: 0.05 }); },
  get noir() { return mat('noir4845', { color: 0x17181a, metalness: 0, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'paint', { fine: 0.04 }); },
  // Moteur CAT C4.4 : jaune Caterpillar (photo du compartiment).
  get jauneCat() { return mat('jauneCat', { color: 0xbd8a10, metalness: 0, roughness: 0.68, clearcoat: 0.12, clearcoatRoughness: 0.5 }, 'cast', { fine: 0.22, tint: 0.3, large: 0.4 }); },
  get bleuMoteur() { return mat('bleuMoteur', { color: 0x24477a, metalness: 0, roughness: 0.62, clearcoat: 0.16, clearcoatRoughness: 0.45 }, 'paint', { fine: 0.05, wave: 0.012 }); },
  get isolant() { return mat('isolantFirwin', { color: 0x9b9d9c, metalness: 0.55, roughness: 0.62 }, 'cast', { fine: 0.35, fs: 26 }); },
  get inox() { return mat('inox4845', { color: 0xb9bcbd, metalness: 0.85, roughness: 0.38 }, 'machined', { fine: 0.08 }); },
  get pneu() { return mat('pneu', { color: 0x242525, metalness: 0, roughness: 0.96 }, 'rubber', { fine: 0.12, env: 0.7 }); },
  get rouille() { return mat('acierRouille4845', { color: 0x6b5140, metalness: 0.35, roughness: 0.74 }, 'cast', { tint: 0.3, fine: 0.1 }); },
  // Longerons du mât au front : rouge noirci par la graisse et les cuttings (photo de la vue d'ensemble).
  get rougeNoirci() { return mat('rougeNoirci4845', { color: 0x3b1f1a, metalness: 0.05, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.4 }, 'paint', { tint: 0.5, rough: 0.35, wave: 0.01, large: 0.6 }); },
  // Barres et tiges au front : acier brun, poli par le frottement (photo de la tête de forage).
  get rouilleLisse() { return mat('acierBrun4845', { color: 0x8a6a4a, metalness: 0.82, roughness: 0.3 }, 'machined', { tint: 0.34, fine: 0.06, large: 0.3 }); },
  // Bout de la pine contre le roc : rouille vive.
  get rouilleVive() { return mat('rouilleVive4845', { color: 0x9a4a22, metalness: 0.15, roughness: 0.82 }, 'cast', { tint: 0.3, fine: 0.1 }); },
  acier: 'steel', sombre: 'darkSteel', zinc: 'zinc', laiton: 'brass', chrome: 'chrome', fonteN: 'blackCast', alu: 'castAlu', boyau: 'hose', caoutchouc: 'rubber',
};

/**
 * Écusson « Machines Roger International » de l'unité 4845 (photos) : bandeau blanc cerné de noir, onglets noirs dessus et
 * dessous, le O de ROGER en disque rouge à points blancs. Découpé : la tôle se voit autour des onglets.
 */
export function autocollant(w) {
  const o = imprime('roger4845', w, w * 0.6, (g, W, H) => {
    const cadre = (x0, y0, x1, y1, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H, r * H); g.fill(); };
    const mot = (m, x, y, h, large) => {
      g.font = `900 ${h * H}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(x * W, y * H); g.scale((large * W) / g.measureText(m).width, 1); g.fillText(m, 0, 0); g.restore();
    };
    g.clearRect(0, 0, W, H);
    cadre(0.19, 0.01, 0.81, 0.99, 0.05, '#141416'); cadre(0.005, 0.21, 0.995, 0.79, 0.1, '#141416'); cadre(0.027, 0.25, 0.973, 0.75, 0.07, '#f2f2ee');
    g.fillStyle = '#f2f2ee'; mot('MACHINES', 0.5, 0.12, 0.14, 0.5); mot('INTERNATIONAL', 0.5, 0.885, 0.11, 0.54);
    g.fillStyle = '#141416'; mot('R', 0.14, 0.51, 0.46, 0.15); mot('GER', 0.69, 0.51, 0.46, 0.47);
    const x = 0.335 * W, y = 0.5 * H, r = 0.175 * H;
    g.fillStyle = '#c4161c'; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill();
    g.fillStyle = '#f2f2ee'; for (const [a, b, c] of [[-0.27, -0.2, 0.22], [0.3, 0.24, 0.22], [-0.38, 0.42, 0.12], [0.42, -0.42, 0.12]]) { g.beginPath(); g.arc(x + a * r, y + b * r, c * r, 0, 2 * Math.PI); g.fill(); }
  });
  o.material.alphaTest = 0.5;
  return o;
}

let BUILDERS = {};
/** Déclaré par index.js : tous les builders réunis. */
export const declarer = (b) => { BUILDERS = b; };
/** Le builder existe-t-il déjà ? (groupes en cours de construction) */
export const existe = (id) => !!BUILDERS[id];
/**
 * Sous-assemblage posé : sous(api, 'P087', [x, y, z], [rx, ry, rz], options). Tant que son groupe ne l'a pas livré, un
 * volume simple (boite : [x0, x1, y0, y1, z0, z1]) tient sa place ; il ne doit en rester aucun à la livraison.
 */
export function sous(api, id, pos = [0, 0, 0], rot = null, opts = {}, boite = [-0.05, 0.05, -0.05, 0.05, -0.05, 0.05]) {
  if (existe(id)) { const o = api.sub(id, opts); o.position.set(...pos); if (rot) o.rotation.set(...rot); return o; }
  console.warn(`${id} : volume provisoire`);
  const [a, b, c, d, e, f] = boite;
  return T(G(T(S.box(b - a, d - c, f - e, 'lightGrey'), [(a + b) / 2, (c + d) / 2, (e + f) / 2])), pos, rot);
}
