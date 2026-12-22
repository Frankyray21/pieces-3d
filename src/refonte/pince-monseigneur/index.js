// Pince-monseigneur Garant CB60PC, 60 po, pointe en biseau, refaite à neuf d'après la photo du produit (P01) et le
// relevé des cotes (P02). Relevé : RELEVE.md. Demandes de François gardées : pas d'étiquette ; une barre qui a servi
// (peinture partie aux arêtes, au bout de la poignée et près de la pointe, un peu de rouille).
//
// Barre forgée d'une seule pièce ; les repères 1 à 4 sont ses zones. s (mm) va du bout de la poignée au tranchant, u et
// v en travers ; la face v = +h file à plat jusqu'au tranchant. Barre couchée, pointe vers −X, face plate en haut.
import * as THREE from 'three';
import { MM, borne, doux, couper, bruit } from '../_tubes/champ.js';
import { matiere } from '../_tubes/matieres.js';

export const refonte = { date: '2026-12-22', sources: 'photo du produit (P01) et relevé des cotes (P02)' };

// ------------------------------------------------------------------ cotes (mm)
const PO = 25.4, L = 60 * PO, H = (1.125 * PO) / 2; // longueur et lame publiées
const RP = (0.875 * PO) / 2, S1 = 22.75 * PO, S2 = S1 + 23.375 * PO, S3 = L - 2.75 * PO; // fins de la poignée, du fût, du pied
const TR = 2; // tranchant émoussé

// ------------------------------------------------------------------ forme : distance signée de la section à l'abscisse s
const carre = (u, v, h, r) => { const a = Math.abs(u) - h + r, b = Math.abs(v) - h + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; };
const K = Math.SQRT1_2;
function forme(s, u, v) {
  // Le fût grossit un peu vers le pied (10,4 à 11,7 pixels sur la photo) ; léger relief de forge.
  const fh = H - 0.7 * doux(S2, S1 + 60, s), relief = 0.16 * (bruit(s, u, v, 26) - 0.5);
  const rond = Math.hypot(u, v) - RP;
  const oct = Math.max(carre(u, v, fh, 1.2), carre((u + v) * K, (u - v) * K, fh, 1.2));
  const pied = carre(u, v, H, 2.1);
  const a = doux(S1 - 9, S1 + 0.5, s), b = doux(S2 - 7, S2 + 0.5, s);
  let d = b > 0 ? oct + (pied - oct) * b : rond + (oct - rond) * a;
  d += relief * (1 - doux(S3 - 20, S3, s));
  if (s > S3 - 4) { // biseau meulé, tranchant et arêtes à peine cassés
    const p = ((s - S3) * (2 * H - TR)) / (L - S3) - H, n = (L - S3) / Math.hypot(L - S3, 2 * H - TR);
    d = couper(d, (p - v) * n, 0.7);
  }
  return d;
}

/** Tronçon de s0 à s1 : sections de N points sur la surface, fermé par deux faces planes. */
const N = 104;
function troncon(rangs, teinte, [debut, fin]) {
  const P = [], nor = [], col = [], use = [], idx = [], milieu = (s) => (s > S3 ? (H + (((s - S3) * (2 * H - TR)) / (L - S3) - H)) / 2 : 0);
  const place = (s, u, v) => [(L / 2 - s) * MM, (v + H) * MM, u * MM];
  const ajoute = (s, u, v, n, t) => { P.push(...place(s, u, v)); nor.push(-n[0], n[2], n[1]); col.push(t[0], t[1], t[2]); use.push(t[3]); return P.length / 3 - 1; };
  const sections = rangs.map((s) => {
    const c = milieu(s), e = 0.15, casse = s < 1.6 ? 1.6 - s : 0, h = s > S3 ? (H - c) / H : 1;
    return Array.from({ length: N }, (_, j) => {
      const a = (j / N) * 2 * Math.PI + 1e-3, m = Math.hypot(Math.cos(a), h * Math.sin(a)), du = Math.cos(a) / m, dv = (h * Math.sin(a)) / m;
      let lo = 0, hi = 26;
      for (let k = 0; k < 22; k++) { const r = (lo + hi) / 2; if (forme(s + casse, du * r, c + dv * r) + casse < 0) lo = r; else hi = r; }
      const u = du * lo, v = c + dv * lo, q = s + casse;
      const f = (x, y, z) => forme(x, y, z), g = [(f(q + e, u, v) - f(q - e, u, v)), f(q, u + e, v) - f(q, u - e, v), f(q, u, v + e) - f(q, u, v - e)];
      if (casse) g[0] = -2 * e;
      const l = Math.hypot(...g) || 1, n = g.map((x) => x / l);
      // Arête : distance moyenne prise de part et d'autre, en travers.
      const t = 1.3, vif = borne((f(q, u - n[2] * t, v + n[1] * t) + f(q, u + n[2] * t, v - n[1] * t)) / 0.9);
      return { s, u, v, n, t: teinte(s, u, v, vif, n) };
    });
  });
  sections.forEach((sec) => sec.forEach((p) => ajoute(p.s, p.u, p.v, p.n, p.t)));
  for (let i = 0; i < rangs.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + ((j + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
  for (const [k, sens, gris] of [[0, -1, debut], [sections.length - 1, 1, fin]]) {
    const s = rangs[k], c = ajoute(s, 0, milieu(s), [sens, 0, 0], gris), o = sections[k].map((p) => ajoute(s, p.u, p.v, [sens, 0, 0], gris));
    o.forEach((v, j) => { const w = o[(j + 1) % N]; if (sens < 0) idx.push(c, w, v); else idx.push(c, v, w); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWear', new THREE.Float32BufferAttribute(use, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(idx);
  g.userData.edgeAngle = 80;
  return g;
}
/** Rangs de s0 à s1 au pas donné, resserrés autour des épaulements et des bouts. */
function rangs(s0, s1, pas, serre) {
  const r = [s0];
  while (r[r.length - 1] < s1) { const s = r[r.length - 1], d = Math.min(...serre.map((c) => Math.abs(s - c))); r.push(s + Math.min(pas, 0.75 + Math.max(0, d - 6) * 0.35)); }
  r[r.length - 1] = s1;
  return r;
}

// ------------------------------------------------------------------ usure
/** Peinture : teinte inégale, usure (0 à 1) aux arêtes, au bout de la poignée, sous les mains et près de la pointe. */
function peinture(s, u, v, vif) {
  const g = bruit(s, u, v, 40), h = bruit(s, u * 2, v * 2, 9), f = bruit(s, u + 40, v, 130);
  const main = 0.24 * doux(60, 160, s) * doux(470, 330, s), bout = 1.1 * doux(24, 4, s), pointe = 0.5 * doux(S3 - 130, S3, s) ** 2;
  const w = Math.max(0.02 + main * (0.4 + h), bout, pointe + 0.08) + vif * (0.22 + 0.62 * h * (0.62 + f) + 0.25 * doux(S2, S3, s));
  // Crasse aux épaulements.
  const sale = 0.35 * Math.max(doux(7, 1, Math.abs(s - S1 + 9)), doux(6, 1, Math.abs(s - S2 + 7)));
  const l = (0.86 + 0.24 * g + 0.12 * (f - 0.5)) * (1 - sale);
  return [l, l * (0.94 + 0.12 * f), l, borne(w)];
}
/** Acier nu du biseau : traits de meule en travers, tranchant et arêtes polis, brunissure vers la peinture. */
function nu(s, u, v, vif, n) {
  const meule = n[2] < -0.5 ? 0.24 * (bruit(s, 0, 7, 0.9) - 0.5) + 0.16 * (bruit(s, u, 3, 2.2) - 0.5) : 0;
  const l = 0.66 + 0.3 * bruit(s, u, v, 13) + meule + 0.45 * vif + 0.35 * doux(L - 16, L - 1, s) - 0.25 * doux(S3 + 9, S3, s);
  const r = doux(0.45, 0.8, bruit(s + 9, u, v, 20)) * doux(L - 8, L - 40, s);
  return [l * (1 + 0.08 * r), l * (1 - 0.1 * r), l * (1 - 0.26 * r), 0];
}
const rouge = () => matiere('pm-rouge', 0xb52b11, 0, 0.55, 'paintSatin', { wear: 0.47, rust: 0.1, rs: 55, rh: 0.5, rc: 0.4, fine: 0.03, wave: 0.02, fs: 34, cs: 5, tint: 0.14 }, { vertexColors: true, clearcoat: 0.35, clearcoatRoughness: 0.32, specularIntensity: 0.9 });
const acier = () => matiere('pm-acier', 0xa8a299, 0.92, 0.38, 'machined', { stretch: 1, fine: 0.03, fs: 34, cs: 9, rough: 0.35, tint: 0.14, env: 1.8, rust: 0.16, rs: 55, rh: 0.5, rc: 0.5 }, { vertexColors: true });

let geos = null;
const COUPE = [0.72, 0.72, 0.72, 0];
function geometries() {
  const c = [0, S1, S2, S3, L].map((v, k) => [v, S1 - 5, S2 - 3, v, v][k]);
  geos ||= [
    troncon(rangs(0, S1 - 9, 6, [c[0], c[1]]), peinture, [[1, 1, 1, 1], COUPE]),
    troncon(rangs(S1 - 9, S2 - 7, 6, [c[1], c[2]]), peinture, [COUPE, COUPE]),
    troncon(rangs(S2 - 7, S3, 5, [c[2], S3]), peinture, [COUPE, COUPE]),
    troncon(rangs(S3, L, 1.6, [S3, L]), nu, [COUPE, [1.35, 1.33, 1.3, 0]]),
  ];
  return geos;
}

/** P01 : la barre couchée. En vue éclatée, ses quatre zones s'écartent et montrent les sections ronde, octogonale, carrée. */
function P01(api) {
  geometries().forEach((g, i) => {
    const m = new THREE.Mesh(g, i < 3 ? rouge() : acier());
    m.userData.noEdges = true;
    api.part(String(i + 1), m, [[0.16, 0, 0], [0, 0, 0], [-0.16, 0, 0], [-0.26, 0, 0]][i]);
  });
  return { view: { dir: [-0.45, 0.5, 1], section: { axis: 'x', pos: 0.5 } } };
}

export default { P01 };
