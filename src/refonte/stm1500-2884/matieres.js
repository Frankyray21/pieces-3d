// Matières usées de l'unité 2884 (photos 60901 à 60903) : boyaux noirs et gras tachés de boue séchée, raccords brunis, boue sur les longerons.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { outilsPose } from '../_machines/stm.js';

const C = (h) => new THREE.Color(h);
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Bruit doux de 0 à 1. */
export function bruit(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t));
  let s = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += h3(i + a, j + b, k + c) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]);
  return s;
}

// ------------------------------------------------------------------ boyaux
const FAITES = {};
/** Matière à couleur par sommet (teintes posées par salir) ; « boyau » ou « caoutchouc » dans le nom : l'audit des raccords la suit. */
const matiere = (nom, rough) => (FAITES[nom] ||= (() => { const m = mat('hose').clone(); m.name = nom; m.color.setHex(0xffffff); m.vertexColors = true; m.clearcoat = 0; m.roughness = rough; m.specularIntensity = 0.45; m.userData = { ...m.userData, usee: true }; return m; })());
const NOIR = { fond: [C(0x141312), C(0x25221f)], boue: C(0x5c5142), poudre: C(0x4b4740), part: 0.42, seuil: 0.62 };
const JAUNE = { fond: [C(0xa3871f), C(0x86702a)], boue: C(0x4a3f2a), poudre: C(0x7a6838), part: 0.75, seuil: 0.57 };
const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), N3 = new THREE.Matrix3();
/** Teinte d'un boyau, sommet par sommet : fond gras inégal, plaques de boue séchée surtout dessous et près du sol, poussière sur le dessus. */
function teinter(o, T) {
  const g = o.geometry = o.geometry.clone(), P = g.attributes.position, K = new Float32Array(P.count * 3);
  o.updateWorldMatrix(true, false); N3.getNormalMatrix(o.matrixWorld);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N3).normalize();
    const { x, y, z } = v, gros = bruit(x * 6, y * 6, z * 6), fin = 0.6 * bruit(x * 47, y * 47, z * 47) + 0.4 * bruit(x * 19 + 3, y * 19, z * 19), bas = 1 - lisse(0.05, 0.5, y);
    c.copy(T.fond[0]).lerp(T.fond[1], lisse(0.3, 0.75, bruit(x * 11 + 7, y * 11, z * 11)));
    c.lerp(T.poudre, (0.3 + 0.4 * bas) * lisse(0.0, 0.9, n.y) * (0.35 + 0.65 * lisse(0.25, 0.75, gros)));
    c.lerp(T.boue, T.part * lisse(T.seuil - 0.1, T.seuil + 0.16, gros * 0.4 + fin * 0.6 + 0.05 * bas - 0.06 * n.y));
    K.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3));
}
/** Boyaux noirs d'un groupe déjà placé (matière hose du site) : noirs, gras et boueux. */
export function salir(racine) {
  racine.updateMatrixWorld(true);
  racine.traverse((o) => {
    if (!o.isMesh || !/^(hose|caoutchouc-jaune)/.test(o.material.name)) return;
    const jaune = /jaune/.test(o.material.name);
    teinter(o, jaune ? JAUNE : NOIR); o.material = jaune ? matiere('caoutchouc-jaune-2884', 0.7) : matiere('boyau-noir-2884', 0.5);
  });
}

// ------------------------------------------------------------------ raccords
const clone = (cle, base, coul, o) => (FAITES[cle] ||= Object.assign(mat(base).clone(), { name: cle, ...o, color: C(coul), userData: { ...mat(base).userData, usee: true } }));
/** Acier bruni par la rouille et la graisse (60901, 60903) : trois teintes, du brun rouille au gris graisseux. */
const TERNIS = () => [clone('zinc-brun-2884', 'castIron', 0x41352c, { roughness: 0.74, metalness: 0.2 }), clone('zinc-gras-2884', 'castIron', 0x3b3833, { roughness: 0.66, metalness: 0.3 }), clone('zinc-rouille-2884', 'castIron', 0x4a392e, { roughness: 0.84, metalness: 0.15 })];
export const terni = (i = 0) => TERNIS()[i % 3];
const laiton = () => clone('laiton-terni-2884', 'brass', 0x57492f, { roughness: 0.62, metalness: 0.55 });
/** Ternit le zinc et le laiton d'un groupe ; varier : une teinte par raccord (sinon une seule, de rang i). */
export function ternir(racine, { varier = false, i = 1 } = {}) {
  let k = i; const vus = new Map();
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    if (varier && !vus.has(o.parent)) vus.set(o.parent, k++);
    const m = varier ? terni(vus.get(o.parent)) : terni(i);
    if (/^(zinc|stmLaitonZinc)$/.test(o.material.name)) o.material = m; else if (o.material.name === 'brass') o.material = laiton();
  });
  return racine;
}
/** Petits boyaux de la tête : tresse jaunie par la boue, à bagues brunes (60901). */
export const tresse = () => clone('boyau-tresse-2884', 'hose', 0x625d3b, { roughness: 0.8, clearcoat: 0 });

// ------------------------------------------------------------------ boue séchée
let BOUE = null;
const matBoue = () => { if (!BOUE) { BOUE = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.96, metalness: 0 }); BOUE.name = 'boue-sechee-2884'; BOUE.userData.usee = true; } return BOUE; };
const TAN = C(0x7c6e56), SOMBRE = C(0x4b4030);
/**
 * Croûtes de boue posées sur des dessus plats : plages = [[x0, x1, y, z0, z1, quantité 0 à 1], …] (m). La nappe passe sous la tôle
 * là où il n'y a pas de boue : le contour est celui du relief, sans bord découpé.
 */
export function boue(plages, pas = 0.009, ep = 0.007) {
  const P = [], K = [], F = [];
  for (const [x0, x1, y, z0, z1, q = 0.5] of plages) {
    const nx = Math.max(2, Math.round((x1 - x0) / pas)), nz = Math.max(3, Math.round((z1 - z0) / pas)), b = P.length / 3;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, bord = Math.min(i, nx - i, j, nz - j) ? 0 : 1;
      const f = 0.5 * bruit(x * 6, 3, z * 9) + 0.32 * bruit(x * 24, 8, z * 24) + 0.18 * bruit(x * 80, 1, z * 80), h = bord ? -0.0015 : THREE.MathUtils.clamp((f - (0.74 - 0.42 * q)) * 0.035, -0.0015, ep);
      P.push(x, y + h, z); c.copy(SOMBRE).lerp(TAN, lisse(0, 0.0035, h) * (0.7 + 0.3 * bruit(x * 40, 2, z * 40))); K.push(c.r, c.g, c.b);
      if (i < nx && j < nz) { const A = b + i * (nz + 1) + j, B = A + nz + 1; F.push(A, A + 1, B, B, A + 1, B + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(F); g.computeVertexNormals();
  const o = new THREE.Mesh(g, matBoue()); o.userData.noEdges = true; return o;
}

// ------------------------------------------------------------------ patine (60900 à 60902)
/** Tête presque toute rouge vif, moteur beige taché, poutre et table sombres, châssis en acier brun-noir gras, boue sur les plats du bas. */
export const PATINE = (pose) => {
  const O = outilsPose(pose), P = (q, r) => [...O.m(O.tete(q)), r], M = (q, r) => [...O.m(O.mat(q)), r];
  return {
    cle: '2884', axe: [1, 0, 0],
    foyers: [P([-50, 1235, 0], 0.27), P([420, 1235, 0], 0.2), P([200, 1290, -330], 0.25), M([-600, 1235, 0], 0.3), [0, 0.45, 0, 0.45], P([200, 1000, 0], 0.36)],
    defaut: { creux: 0.9, dessus: 0.8, poussiere: 0x5f5342, fine: 0.4, encrasse: 0.5, graisse: 0.8, aretes: 0.6, eraflures: 0.5, ecailles: 0.28, sousPeinture: 0x4a3326, coulures: 0.85, lustre: 0.9, terni: 1, mains: 0.6 },
    pieces: {
      // Tête rouge vif : poussière aux plis et sur les dessus, quelques coulures de graisse (60901, 60902).
      9: { encrasse: 0.3, creux: 0.9, dessus: 0.6, fine: 0.34, poussiere: 0x6b6152, ecailles: 0.12, coulures: 0.9, eraflures: 0.3, aretes: 0.5, graisse: 0.85, mains: 0.6 }, 11: { dessus: 0.85, eraflures: 0.8, aretes: 0.8 }, 2: { dessus: 0.85, coulures: 1, graisse: 0.7, mains: 0.8 },
      1: { boue: 0.95, hautBoue: 0.36, teinteBoue: 0x584a37, dessus: 0.8, poussiere: 0x51452f, aretes: 0.9, mains: 0 }, 4: { boue: 0.8, hautBoue: 0.4, teinteBoue: 0x584a37, dessus: 0.8, poussiere: 0x51452f, mains: 0 }, 5: { boue: 0.75, hautBoue: 0.8, teinteBoue: 0x584a37, mains: 0 }, 18: { boue: 0.6, hautBoue: 0.6, teinteBoue: 0x584a37 },
      10: { ecailles: 0.5, sousPeinture: 0x6a3f1e, dessus: 0.6 }, 3: { ecailles: 0.36, sousPeinture: 0x5e3b25 },
    },
    matieres: { '2884-moteur': { fine: 0.6, encrasse: 0.85 } },   // moteur beige taché de graisse (60901)
    sauf: /^(chrome|boue)/,
  };
};
export const PATINE_PLACE = {
  cle: '2884-place', defaut: { creux: 0.95, dessus: 0.9, poussiere: 0x685c4a, fine: 0.9, encrasse: 0.6, boue: 0.9, hautBoue: 0.28, teinteBoue: 0x584a37, aretes: 0.7, eraflures: 0.55, ecailles: 0.34, sousPeinture: 0x432f25, coulures: 0.9, lustre: 0.85, terni: 0.6, mains: 0.8 },
  pieces: { 3: { ecailles: 0.14, dessus: 0.75, fine: 0.5 } }, sauf: /^chrome/,
};
/** Larges madriers brun-roux, mouillés, à miettes de boue écrasées (60900 à 60902). */
export const BOIS = { nom: 'planches-2884', teinte: 0x84694a, roux: 0x674d33, use: 0xa18a64, crasse: 0x4a3b28, ocre: 0x8a7148, contraste: 0.26, usure: 0.42, boue: 0.85, eau: 0.75, pieds: [[0.1, 0, 1.2, 0.34], [3.9, -3.6, 0.8, 0.6]] };
