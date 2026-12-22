// Cordons de soudure posés sur les tôles du modèle CAO (tracés : soudures.calcul.mjs, d'après les contacts des tôles).
import * as THREE from 'three';
import { peau } from './peau.js';

/** Lignes du modèle CAO faites de tôles et de profilés soudés (ni boulonnerie, ni pièces achetées, ni pièces mobiles). */
export const TOLES = /^(Frame0001|PlaqueFrameTop|PL|Pl |Pl\.|Raidiss?e|Plaque|AISC|HSS|TigePlie|PetitFB|CylindreAvecTrou|Shin|Braquette|braquette|Beam|63240-0[1-58]|63240-05|68895-0[135]|68895-SB|FlatBar|Shim|SupportAChenille|Traction|ReservoirFab|TankRod|SupportCompresseur|SlideOver)/;

let TRACES = null;
/** Tracés, chargés avec la géométrie (fichier à part : il n'alourdit pas l'ouverture du site). */
export async function prechargerSoudures() { TRACES ??= (await import('./soudures-traces.js')).TRACES; }

// Écailles du cordon (une tous les 5 mm environ), en relief seulement.
let ecailles = null;
function relief() {
  if (ecailles) return ecailles;
  const W = 128, H = 16, d = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (y / (H - 1) - 0.5) * 2, i = Math.floor((x / W) * 8), j = 0.35 * Math.sin(i * 2.4) * 0.12, u = (((x / W) * 8 + 0.42 * v * v + j) % 1 + 1) % 1;
    d[y * W + x] = 255 * (0.25 + 0.75 * Math.sqrt(Math.max(0, 1 - u * u)) * (0.85 + 0.15 * Math.sin(i * 5.1)));
  }
  ecailles = new THREE.DataTexture(d, W, H, THREE.RedFormat);
  ecailles.wrapS = THREE.RepeatWrapping; ecailles.magFilter = THREE.LinearFilter; ecailles.minFilter = THREE.LinearMipmapLinearFilter; ecailles.generateMipmaps = true; ecailles.unpackAlignment = 1; ecailles.needsUpdate = true;
  return ecailles;
}
const FAITES = new Map();
function matiere(nom) {
  if (!FAITES.has(nom)) { const m = peau(nom, 1).clone(); m.name = `cx-soudure-${nom}`; m.bumpMap = relief(); m.bumpScale = 0.9; FAITES.set(nom, m); }
  return FAITES.get(nom);
}
const GEOS = new Map();
const COTE = { mat: 0.0072, support: 0.0068, chenille: 0.0075 }; // apothème côté (m) : 5 mm sur la tôle mince

/** Cordons d'une ligne (rang 1, 2, …) d'un groupe : un maillage par peinture ; de(k) = matière du maillage k de la ligne. */
export function cordons(gid, rang, de) {
  const parNom = new Map();
  for (const [k, l] of Object.entries(TRACES?.[gid]?.[rang] ?? {})) { const n = de(+k); if (!parNom.has(n)) parNom.set(n, []); parNom.get(n).push(...l); }
  return [...parNom].map(([nom, l]) => {
    const cle = `${gid}/${rang}/${nom}`;
    if (!GEOS.has(cle)) GEOS.set(cle, cordon(l, gid, rang));
    const m = new THREE.Mesh(GEOS.get(cle), matiere(nom));
    m.name = 'soudures';
    m.userData.noEdges = true;
    return m;
  });
}
function cordon(l, gid, rang) {
  const pos = [], nor = [], uv = [], a = new THREE.Vector3(), b = new THREE.Vector3(), s = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const c = COTE[gid] ?? 0.0052;
  let al = (rang * 7919 + gid.length * 104729) >>> 0;
  const alea = () => { al = (al * 1664525 + 1013904223) >>> 0; return al / 4294967296; };
  for (const [ax, ay, az, bx, by, bz, sx, sy, sz, tx, ty, tz] of l) {
    a.set(ax, ay, az).multiplyScalar(0.001); b.set(bx, by, bz).multiplyScalar(0.001); s.set(sx, sy, sz).normalize(); t.set(tx, ty, tz).normalize();
    const L = a.distanceTo(b), n = Math.max(1, Math.round(L / 0.05)), sens = p.subVectors(b, a).cross(q.subVectors(t, s)).dot(s) + p.dot(t) > 0 ? 1 : -1, u0 = alea();
    const nn = [s.clone().multiplyScalar(0.45).addScaledVector(t, 0.9).normalize(), s.clone().add(t).normalize(), s.clone().multiplyScalar(0.9).addScaledVector(t, 0.45).normalize()];
    const rang_ = (i) => { const w = c * (0.86 + 0.28 * alea()), m = a.clone().lerp(b, i / n); return [m.clone().addScaledVector(s, w), m.clone().addScaledVector(s, 0.6 * w).addScaledVector(t, 0.6 * w), m.clone().addScaledVector(t, w)]; };
    let A = rang_(0);
    for (let i = 0; i < n; i++) {
      const B = rang_(i + 1), u1 = u0 + ((i / n) * L) / 0.04, u2 = u0 + (((i + 1) / n) * L) / 0.04;
      for (let k = 0; k < 2; k++) {
        const Q = [[A[k], k, u1], [B[k], k, u2], [B[k + 1], k + 1, u2], [A[k + 1], k + 1, u1]];
        for (const j of sens > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const [v, kk, u] = Q[j]; pos.push(v.x, v.y, v.z); nor.push(nn[kk].x, nn[kk].y, nn[kk].z); uv.push(u, kk / 2); }
      }
      A = B;
    }
  }
  const g = new THREE.BufferGeometry(), nv = pos.length / 3, us = new Uint16Array(nv * 4).fill(65535);
  for (let i = 0; i < nv; i++) us[4 * i + 3] = Math.min(65535, Math.max(0, ((pos[3 * i + 1] + 0.01) / 8) * 65535));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aUsure', new THREE.BufferAttribute(us, 4, true)); // pas d'arête vive sur un cordon
  g.userData.usure = true;
  return g;
}
