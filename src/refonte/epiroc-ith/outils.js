// Outils divers du catalogue Epiroc ITH, d'après les planches P054, P096 (raccords de verrouillage), P060 (avance-tubage),
// P061 (coupe-tubage et coupe-tiges) et P094 (outils de chargement, extracteur de bague). Relevé : RELEVE-outils.md.
// Millimètres dans les profils (mm() convertit) ; axe X, bas du trou à gauche.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import * as O from '../_ith/outils.js';

const { M, MM, PI, S, TAU, VUE, adoucir, bille, decoupe, eclate, ecrou, filet, fondre, lumiere, maille, perce, pose, radial, ressort, sixpans, tourner, trou } = O;

export const mm = (l) => l.map(([x, r, c]) => (c == null ? [x * MM, r * MM] : [x * MM, r * MM, c * MM]));
/**
 * tour() d'outils.js oublie l'angle du sommet dans la normale des segments non lissés (3e valeur prise pour l'angle) : normale
 * remise dans le plan du sommet et sens du triangle refait. Sans effet si la normale est déjà bonne.
 */
export function juste(g) {
  g.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), V = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      const m = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2)); V.set(0, 0, 0);
      let nt = 0; for (let k = i; k < i + 3; k++) nt = Math.max(nt, Math.abs(n.getX(k)) + Math.hypot(n.getY(k), n.getZ(k)));
      if (!nt) continue;
      for (let k = i; k < i + 3; k++) {
        const y = p.getY(k), z = p.getZ(k), a = Math.hypot(y, z) < 1e-9 ? m : Math.atan2(z, y), ny = n.getY(k), nz = n.getZ(k), r = ny * Math.cos(a) + nz * Math.sin(a), h = Math.hypot(ny, nz);
        if (h - Math.abs(r) > 1e-6) { const s = Math.sign(ny) * h; n.setY(k, s * Math.cos(a)); n.setZ(k, s * Math.sin(a)); }
        V.x += n.getX(k); V.y += n.getY(k); V.z += n.getZ(k);
      }
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A);
      if (B.cross(C).dot(V) < 0) for (const q of [p, n]) for (let k = 0; k < 3; k++) { const v = q.array[(i + 1) * 3 + k]; q.array[(i + 1) * 3 + k] = q.array[(i + 2) * 3 + k]; q.array[(i + 2) * 3 + k] = v; }
    }
  });
  return g;
}
export const tour = (...a) => juste(O.tour(...a)), tube = (...a) => juste(O.tube(...a)), goupille = (r, L, m) => tourner(juste(O.goupille(r, L, m, { axe: 'x' })), 'z');
const matiere = (color, metalness, roughness, fin, o) => { const m = withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness }), fin, o); m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; };
const LOC = {}, loc = (n, f) => () => (LOC[n] ??= f());
/** Teintes propres à ces planches. */
export const T = {
  jaune: loc('jaune', () => { const m = withFinish(new THREE.MeshPhysicalMaterial({ color: 0xb8a206, roughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.5 }), 'paint', { fine: 0.035, tint: 0.2, rough: 0.3, large: 0.34, craie: 0.2 }); m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; }), // peinture mate du tricône
  couronne: loc('couronne', () => matiere(0x9a9b99, 0.6, 0.56, 'cast', { fine: 0.05, tint: 0.16 })), // matrice claire de la couronne du sabot
  outil: loc('outil', () => matiere(0xb4b6b5, 0.84, 0.42, 'machined', { fine: 0.007, tint: 0.07, rough: 0.12, wave: 0.0006, large: 0.16, tache: 0.4 })), // corps P094, satiné, sans stries sur les faces
  goupille: loc('goupille', () => matiere(0xc6c8c8, 0.72, 0.5, 'machined', { fine: 0.004, tint: 0.04, rough: 0.08, wave: 0.0004 })), // goupilles P094, satinées : pas d'éclats dans le tube roulé
  raccord: loc('raccord', () => matiere(0xc6c7c6, 0.92, 0.36, 'machined', { tint: 0.07, rough: 0.2, wave: 0.001 })), // corps clairs P054
  bande: loc('bande', () => matiere(0x77797a, 0.8, 0.5, 'cast', { fine: 0.05 })), // bande de matrice grise
  vernis: loc('vernis', () => matiere(0x2c2d2f, 0.55, 0.36, 'oxide', { tint: 0.1, rough: 0.22, wave: 0.001, fine: 0.012, env: 2.4 })), // corps noirs brillants
  soudure: loc('soudure', () => matiere(0xb7b6b1, 0.92, 0.36, 'machined', { tint: 0.14, rough: 0.3 })), // cordons de rechargement meulés
  cliquet: loc('cliquet', () => matiere(0x8f8d76, 0.8, 0.42, 'machined', { tint: 0.1, rough: 0.2, wave: 0.001 })), // cliquets kaki P094
  pistolet: loc('pistolet', () => matiere(0x808184, 0.75, 0.45, 'machined', { tint: 0.08, rough: 0.2, wave: 0.001 })), // masse coulissante
  zinc: loc('zinc', () => matiere(0xc6c878, 0.85, 0.34, 'machined', { tint: 0.08, rough: 0.2, wave: 0.001 })), // écrous zingués jaune-vert
  tige: loc('tige', () => matiere(0x8ea0ac, 0.9, 0.34, 'machined', { tint: 0.06, rough: 0.2, wave: 0.001 })), // tige bleutée P061
  tube: loc('tube', () => matiere(0x505356, 0.7, 0.4, 'machined', { tint: 0.3, rough: 0.42, wave: 0.0012, fine: 0.035, fs: 6, stretch: 11, env: 2.3, large: 0.4, tache: 0.7 })), // noir satiné d'étirage, comme sur la planche
};

// ------------------------------------------------------------------ formes locales
/** Plaque découpée dans le plan XY (pts en mm), épaisseur ep selon Z, arêtes cassées ; trous : [x, y, r] ou contours. */
export function plaque(pts, trous, ep, m, bis = 0.5) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const t of trous) { const h = new THREE.Path(); if (Array.isArray(t[0])) h.setFromPoints(t.map(([x, y]) => new THREE.Vector2(x, y))); else h.absarc(t[0], t[1], t[2], 0, TAU, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: ep - 2 * bis, bevelEnabled: true, bevelThickness: bis, bevelSize: bis, bevelOffset: -bis, bevelSegments: 1, curveSegments: 20 });
  return maille(g.translate(0, 0, -ep / 2 + bis).scale(MM, MM, MM), m);
}
const symetrique = (o) => { const g = new THREE.Group(); g.add(o); g.rotation.x = PI; return g; }; // pièce opposée
/** Points supplémentaires sur un profil entre x0 et x1 (mm), pour les pièces entaillées après coup. */
export function noeuds(pr, xs) {
  const out = [];
  pr.forEach((p, i) => { out.push(p); const q = pr[i + 1]; if (q && q[0] > p[0]) for (const x of [...xs].sort((a, b) => a - b)) if (x > p[0] + 1e-4 && x < q[0] - 1e-4) out.push([x, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])]); });
  return out;
}
export const suite = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Retouche chaque triangle : f(x, r, a, n) → [r, a] ; facettes modifiées ressorties à plat. */
function retoucher(g, f, tourne = false) {
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, n = o.geometry.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      let touche = false, tangent = false, plat = false; const da = [0, 0, 0];
      N.set(0, 0, 0);
      for (let k = 0; k < 3; k++) {
        const j = i + k, y = p.getY(j), z = p.getZ(j), r = Math.hypot(y, z), a = Math.atan2(z, y);
        const nt = -n.getY(j) * Math.sin(a) + n.getZ(j) * Math.cos(a);
        if (Math.abs(nt) > 0.3) tangent = true;
        N.add(A.set(n.getX(j), n.getY(j), n.getZ(j)));
        const [r1, a1] = f(p.getX(j), r, a);
        if (Math.abs(r1 - r) + Math.abs(a1 - a) * r > 1e-7) { touche = true; if (Math.abs(r1 - r) > 1e-7) plat = true; da[k] = a1 - a; p.setY(j, r1 * Math.cos(a1)); p.setZ(j, r1 * Math.sin(a1)); }
      }
      if (!touche) continue;
      if ((tourne || !plat) && !tangent) { for (let k = 0; k < 3; k++) { const j = i + k, y = n.getY(j), z = n.getZ(j), c = Math.cos(da[k]), s = Math.sin(da[k]); n.setY(j, y * c - z * s); n.setZ(j, y * s + z * c); } continue; }
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A);
      B.cross(C); if (B.lengthSq() < 1e-24) continue;
      B.normalize(); if (B.dot(N) < 0) B.negate();
      for (let k = 0; k < 3; k++) n.setXYZ(i + k, B.x, B.y, B.z);
    }
  });
  return g;
}
/** Coupe en deux les triangles à cheval sur l'arête d'une entaille : arête nette, sans dents de scie. */
function fendre(g, c) {
  g.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position.array, N = o.geometry.attributes.normal.array, p = [], n = [];
    const val = (v) => { const r = Math.hypot(v[1], v[2]), k = (v[1] * Math.cos(c.a) + v[2] * Math.sin(c.a)); return r < 1e-9 ? -1 : k - c.d(v[0] / MM) * MM; };
    const met = (...l) => l.forEach(([a, b]) => { p.push(...a); n.push(...b); });
    for (let i = 0; i < P.length; i += 9) {
      const v = [0, 3, 6].map((k) => [[P[i + k], P[i + k + 1], P[i + k + 2]], [N[i + k], N[i + k + 1], N[i + k + 2]]]), f = v.map((q) => val(q[0])), s = f.map((q) => q > 1e-8);
      const nb = s.filter(Boolean).length;
      if (nb === 0 || nb === 3) { met(...v); continue; }
      const k = s.findIndex((q) => q === (nb === 1)), A = v[k], B = v[(k + 1) % 3], C = v[(k + 2) % 3];
      const zero = (U, W) => { let a = 0, b = 1; const su = val(U[0]) > 1e-8, at = (t) => [0, 1].map((j) => U[j].map((q, i) => q + (W[j][i] - q) * t)); for (let j = 0; j < 22; j++) { const m = (a + b) / 2; if ((val(at(m)[0]) > 1e-8) === su) a = m; else b = m; } return at((a + b) / 2); };
      const D = zero(A, B), E = zero(A, C); met(A, D, E, D, B, C, D, C, E);
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); q.userData = o.geometry.userData; o.geometry = q;
  });
}
/** Plats et entailles planes : cuts = [{ a, d: (x mm) → distance du plan à l'axe, en mm }]. */
export const creuser = (g, cuts) => { cuts.forEach((c) => fendre(g, c)); return retoucher(g, (x, r, a) => { let m = r; for (const c of cuts) { const k = Math.cos(a - c.a); if (k > 0.05) m = Math.min(m, (c.d(x / MM) * MM) / k); } return [m > r - 2e-7 ? r : m, a]; }); };
/** Fentes à joues parallèles : n fentes de largeur w (mm), centrées sur a0 + k·2π/n, percées dans une paroi de rayon R (mm). */
export const parallele = (g, n, w, R, a0 = 0) => retoucher(g, (x, r, a) => {
  const p = TAU / n, h = w / 2 / R, h1 = Math.asin(Math.min(0.97, (w / 2) * MM / r)), k = Math.round((a - a0) / p), c = a0 + k * p, d = a - c, s = Math.sign(d) || 1, u = Math.abs(d);
  return [r, c + s * (u <= h ? (u / h) * h1 : h1 + ((u - h) / (p / 2 - h)) * (p / 2 - h1))];
}, true);
/** Vis à tête cylindrique à six pans creux : dessous de tête en x = 0, tige vers -X. */
export function visCHC(d, L, m = 'inox') {
  const r = d / 2, R = d * 0.75, h = d, pr = d * 0.07, a = d * 0.42;
  const tete = tour(mm([[0, r], [0, R - 0.4], [0.4, R], [h - 0.5, R], [h, R - 0.5], [h, a * 1.1], [h - 0.4, a], [h * 0.45, a], [h * 0.38, 0]]), m, { seg: 36 });
  const g = [tete, tour(mm([[-L, 0], [-L, r - pr * 1.8], [-L + pr, r - pr], [-L * 0.2, r - pr], [-L * 0.2 + pr, r], [0, r]]), m, { seg: 28 }), filet((-L + pr) * MM, -L * 0.2 * MM, r * MM, { pas: d * 0.15 * MM, prof: pr * MM, forme: 'v', m, seg: 28 })];
  const pan = []; for (let i = 0; i < 6; i++) pan.push([(a * 0.93) / Math.cos(PI / 6) * Math.cos((i * PI) / 3), (a * 0.93) / Math.cos(PI / 6) * Math.sin((i * PI) / 3)]);
  // empreinte : fond six-pans foncé sous l'ouverture de la tête
  g.push(sixpans(h * 0.4 * MM, h * 0.42 * MM, a * 1.7 * MM, 0, 'noir', { chanfrein: [false, false] }));
  return fondre(g);
}
const debout = (o) => { const g = new THREE.Group(); g.add(o); g.rotation.z = PI / 2; const h = new THREE.Group(); h.add(g); return h; }; // X → Y
const alea = (s) => { let v = s * 9301 + 49297; return () => { v = (v * 9301 + 49297) % 233280; return v / 233280; }; };

// ------------------------------------------------------------------ P054 / P096 : raccords de verrouillage, taille NO
// Photo P054 : diamètre 190 px = 73 mm (raccord N) → 0,384 mm/px. Du bas : femelle 0, épaulement du mâle 231, bout du filet 275.
const RC = { R: 36.5, ep: 231, bout: 275, alesage: 30.15, crete: 32.7, prof: 1.25, pas: 8.47 };
function raccord(style, { langue = false } = {}) {
  const c = RC, noir = style === 'soude' || style === 'hex', corps = noir ? T.vernis() : T.raccord(), fil = style === 'hex' ? T.vernis() : T.raccord();
  const g = [], ame = c.crete - c.prof, f0 = 32.0, L = 46; // femelle : fond de filet à f0 + prof, sommet à f0
  // paroi intérieure commune : filet femelle dégagé, cône, alésage de passage
  const dedans = [[c.bout, c.alesage + 0.8], [c.bout - 1, c.alesage], [L + 8, c.alesage], [L + 3, f0 + c.prof], [1.5, f0 + c.prof], [0, f0 + c.prof + 1.2]];
  const tete = [[c.ep, c.R - 1], [c.ep, ame], [c.bout - 1.2, ame - 0.35], [c.bout, ame - 1.4]];
  if (style === 'hex') {
    // six plats longs à raccord fraisé entre le collet et le bas rond (photo : arêtes plus larges que le collet)
    const Rh = 37.7, plat = 34.9, x0 = 52, x1 = 192, xs = [...suite(x0 - 7, x0 + 5, 12), ...suite(x1 - 1.6, x1, 2)];
    const ext = noeuds([[0, c.R - 1], [1, c.R], [x0 - 8, c.R], [x0 - 7, Rh], [x1, Rh], [x1 + 0.6, c.R], [c.ep - 1, c.R], ...tete], xs);
    const d = (x) => (x < x0 - 7 || x > x1 ? 99 : x < x0 + 5 ? plat + (3.2 * (x0 + 5 - x) ** 2) / 144 : x > x1 - 1.6 ? plat + (x - x1 + 1.6) * 1.7 : plat);
    g.push(creuser(tour(mm([...ext, ...dedans]), corps, { creux: true, seg: 180 }), Array.from({ length: 6 }, (_, k) => ({ a: PI / 2 + PI / 6 + (k * PI) / 3, d }))));
  } else g.push(tour(mm([[0, c.R - 1], [1, c.R], [c.ep - 0.8, c.R], ...tete, ...dedans]), corps, { creux: true, seg: 96 }));
  g.push(filet((c.ep + 2) * MM, (c.bout - 1.5) * MM, c.crete * MM, { pas: c.pas * MM, prof: c.prof * MM, cone: -0.008, m: fil, seg: 72 }));
  g.push(filet(2 * MM, L * MM, f0 * MM, { pas: c.pas * MM, prof: c.prof * MM, cone: 0, interne: true, m: noir ? 'acierFonce' : 'usine', seg: 64 }));
  if (style === 'carbure' || style === 'diamant') { // bande rapportée, rainures obliques, pastilles
    const x0 = 137, x1 = 202, R = c.R + 0.9, n = 4, lar = 12.5, dev = 19, fentes = [];
    const a = (k) => 0.95 + (k * TAU) / n;
    for (let k = 0; k < n; k++) fentes.push(decoupe(mm([[x0 - 1, -dev / 2 - lar / 2], [x1 + 1, dev / 2 - lar / 2], [x1 + 1, dev / 2 + lar / 2], [x0 - 1, -dev / 2 + lar / 2]]), a(k), R * MM));
    g.push(tube((x0 + 0.2) * MM, (x1 - 0.2) * MM, (c.R + 0.12) * MM, (c.R - 0.5) * MM, T.bande(), { c: 0.00005, seg: 96 }));
    g.push(perce(mm([[x0, R - 0.25], [x0 + 0.25, R], [x1 - 0.25, R], [x1, R - 0.25]]), mm([[x0, c.R - 0.4], [x1, c.R - 0.4]]), fentes, T.bande(), { seg: 96 }));
    const rnd = alea(7), diam = style === 'diamant', px = diam ? 2.6 : 4.6, ps = diam ? 2.6 : 3.1, larg = (TAU * R) / n - lar, grain = new THREE.BoxGeometry(diam ? 0.55 : 3.1, diam ? 0.34 : 0.75, diam ? 0.55 : 1.75);
    const pas = []; const o = new THREE.Object3D();
    for (let i = 0; x0 + 3 + i * px < x1 - 2; i++) for (let k = 0; k < n; k++) {
      const x = x0 + 3 + i * px, glisse = ((x - (x0 + x1) / 2) / (x1 - x0)) * dev;
      for (let j = -9; j < 40; j++) {
        const s = (j + (i % 2) / 2) * ps - glisse; if (s < lar / 2 + 1.5) continue; if (s > lar / 2 + larg - 1.5) break;
        const an = a(k) + (s + glisse) / R + (diam ? (rnd() - 0.5) * 0.05 : 0);
        o.position.set(x + (diam ? (rnd() - 0.5) * 2 : 0), (R + (diam ? 0.02 : 0.05)) * Math.cos(an), (R + (diam ? 0.02 : 0.05)) * Math.sin(an));
        o.rotation.set(an, 0, 0); if (diam) o.rotateX(rnd() * 3), o.rotateZ(rnd() * 3); o.updateMatrix();
        pas.push(grain.clone().applyMatrix4(o.matrix).toNonIndexed());
      }
    }
    const q = new THREE.Group(); pas.forEach((p) => q.add(new THREE.Mesh(p.scale(MM, MM, MM), M(diam ? 'poli' : 'carbure')))); g.push(fondre(q));
  }
  if (style === 'soude') { // trois rangs de six cordons de carbure soudés puis meulés
    const m = T.soudure();
    [67, 130, 195].forEach((x, i) => { for (let k = 0; k < 6; k++) g.push(cordon(x, PI / 2 - 0.35 + (k * PI) / 3 + i * 0.02, 34, 12.5, 1.7, c.R, m, i * 6 + k + 1)); });
  }
  if (langue) { // languette d'arrêt : bande de paroi laissée lisse, qui dépasse le filet de 14 mm
    const R0 = c.crete + 0.12, x0 = c.ep - 0.3, x1 = c.bout + 14, la = 0.62, a = style === 'carbure' ? -0.55 : -0.35; // côté gauche de la photo
    const b = a + TAU / 4 - 0.2;
    g.push(perce(mm([[x0, R0], [x1 - 0.6, R0], [x1, R0 - 0.6]]), mm([[x0, c.alesage + 0.05], [x1, c.alesage + 0.05]]), [[[x0 * MM - 0.01, b + la / 2], [x1 * MM + 0.01, b + la / 2], [x1 * MM + 0.01, b - la / 2 + TAU], [x0 * MM - 0.01, b - la / 2 + TAU]]], fil, { seg: 72 }));
  }
  return debout(fondre(g));
}
/** Cordon de rechargement meulé : pastille allongée au contour irrégulier, posée sur la paroi (mm). */
function cordon(x, a, L, W, h, R, m, seme) {
  const n = 40, rnd = alea(seme), ph = [rnd() * 6, rnd() * 6, rnd() * 6], anneaux = [[1.06, -0.25], [1, h * 0.35], [0.93, h * 0.8], [0.82, h], [0.45, h * 1.03], [0, h * 1.04]], pos = [], idx = [];
  anneaux.forEach(([k, z]) => { for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU, ct = Math.cos(t), st = Math.sin(t), l = L / 2 - W / 2;
    const w = 1 + 0.05 * Math.sin(2 * t + ph[0]) + 0.05 * Math.sin(3 * t + ph[1]) + 0.025 * Math.sin(7 * t + ph[2]);
    const u = (Math.sign(ct) * l * Math.min(1, Math.abs(ct) * 3) + (W / 2) * ct * w) * k, v = (W / 2) * st * w * k + 0.6 * Math.sin((u / L) * 5 + ph[0]) * k, q = a + v / R, r = R + z;
    pos.push((x + u) * MM, r * Math.cos(q) * MM, r * Math.sin(q) * MM);
  } });
  for (let j = 0; j + 1 < anneaux.length; j++) for (let i = 0; i < n; i++) { const p = j * n + i, q = j * n + ((i + 1) % n); idx.push(p, q, p + n, q, q + n, p + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // sens des faces : vers l'extérieur
  const c = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), nn = g.attributes.normal; if (nn.getY(3 * n) * c.y + nn.getZ(3 * n) * c.z < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return new THREE.Mesh(g, m);
}
const rangee = (api, liste, pas) => { liste.forEach(([style, langue], i) => { const o = raccord(style, { langue }); o.position.x = (i - (liste.length - 1) / 2) * pas; api.part(i + 1, o, [(i - (liste.length - 1) / 2) * 0.03, 0, 0]); }); return { view: { dir: [0, 0.16, 1] } }; };
const P054 = (api) => rangee(api, [['carbure'], ['carbure', true], ['diamant', true], ['soude'], ['soude', true], ['hex'], ['hex', true]], 0.13);
const P096 = (api) => rangee(api, [['carbure'], ['diamant'], ['soude'], ['hex']], 0.135);

// ------------------------------------------------------------------ P060 : avance-tubage, taille HW (tubage 114,3 × 101,6)
/** Molette de tricône : axe local +X de la base vers la pointe ; rangs de dents en coin. */
function molette(m) {
  const g = [tour(mm(adoucir([[0, 0], [0, 17], [1.5, 21.5], [6, 22], [31, 6.5], [35, 0]], 1.5)), m, { seg: 48 })];
  const dent = (l, e, h) => { // coin : base l × e, arête l·0,7 × 0,8
    const s = new THREE.BoxGeometry(l, h, e), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.72); p.setZ(i, Math.sign(p.getZ(i)) * 0.5); }
    s.translate(0, h / 2 - 0.8, 0); s.computeVertexNormals(); const q = s.toNonIndexed(); q.computeVertexNormals(); return q.scale(MM, MM, MM);
  };
  for (const [x, n, l, e, h, dec] of [[5.5, 15, 8.5, 5.2, 6.2, 0], [16, 11, 7.5, 5, 6.4, 0.2], [25.5, 6, 6.5, 4.6, 5.6, 0.1]]) {
    const r = 22 - (x - 6) * 0.62, gd = dent(l, e, h);
    for (let k = 0; k < n; k++) { const t = new THREE.Group(), d = new THREE.Mesh(gd, m); d.position.set(x * MM, (x < 6 ? 22 : r) * MM, 0); d.rotation.z = x < 6 ? -0.12 : -0.55; t.add(d); t.rotation.x = dec + (k * TAU) / n; g.push(t); }
  }
  return fondre(g);
}
function tricone() { // bout coupant en x = 0, corps 98,4 mm (3 7/8 po), filet conique 2 3/8 REG vers le haut
  const m = T.jaune(), g = [], R = 48.6, ai = (k) => PI / 2 + 0.25 + (k * TAU) / 3;
  // jupe en cloche d'un seul tenant, découpée en trois arches entre les bras (dessin : arche de 48 mm de haut, 45 mm d'ouverture)
  const demi = [[2, 27], [10, 26], [12, 23.4], [16, 21.5], [30, 15], [42, 10.5], [47, 8], [50.5, 4], [51.5, 0]], arche = [...demi, ...demi.slice(0, -1).reverse().map(([x, s]) => [x, -s])];
  const trous = [];
  for (let k = 0; k < 3; k++) trous.push(decoupe(mm(arche), ai(k) + PI / 3, R * MM), trou(0.068, ai(k), 0.0036, R * MM, 24));
  g.push(perce(noeuds(mm(adoucir([[10, 46.6], [12, 48.6, 1.5], [32, 48.9, 6], [70, 47.2], [111.6, 44.2], [112.6, 43.2]], 0)), []), mm([[10, 41.2], [22, 38.6], [45, 31], [112.6, 31]]), trous, m, { seg: 96 }));
  g.push(tour(mm([[50, 0], [46, 20], [52, 31.6], [112, 31.6], [112, 14], [150, 14], [149, 0]].slice(0, 4).concat([[112, 0]])), m, { seg: 72 }));
  for (let k = 0; k < 3; k++) g.push(radial(tour(mm([[-1, 0], [-1, 3.9], [0.4, 3.9], [0.4, 2.6], [0, 2.2], [0, 0]]), 'acier', { seg: 24 }), 0.068, 0.0448, ai(k))); // bouchon du réservoir de graisse
  g.push(tour(mm([[112.6, 31], [112.6, 42.8], [113.6, 42.6], [115, 41], [115, 35.6], [116.4, 34.9], [119, 34.9], [208.4, 26.4], [211.4, 24.8], [211.4, 14.2], [205, 13.7], [112.6, 13.7]]), 'noir', { creux: true, seg: 84 }));
  g.push(filet(0.121, 0.207, 0.0347, { pas: 0.00508, prof: 0.0014, cone: -0.0952, forme: 'v', m: 'noir', seg: 34 }));
  const j = 33 * PI / 180;
  for (let k = 0; k < 3; k++) {
    const a = ai(k), b = new THREE.Group();
    // tourillon et molette
    const t = new THREE.Group(); t.position.set(22.6 * MM, 0, 0);
    const pt = new THREE.Group(); pt.add(pose(molette(m), [0, 0, 0]), tour(mm([[-6, 0], [-6, 19], [0.2, 19], [0.2, 0]]), m, { seg: 32 }));
    // axe local X → vers le centre et vers le bas (-X)
    pt.rotation.z = PI + (PI / 2 - j); // (-sin j, -cos j)
    pt.position.y = 33.5 * MM; t.add(pt); t.rotation.x = a; b.add(t);
    // buse entre deux bras
    const z = a + PI / 3, bu = tour(mm([[34, 5], [34, 8.4], [36, 9.4], [62, 9.4], [62, 5]]), m, { creux: true, seg: 28 }), nb = tour(mm([[33.4, 3.4], [33.4, 5.2], [40, 5.2], [40, 3.4]]), 'carbure', { creux: true, seg: 24 });
    b.add(pose(S.group(bu, nb), [0, 30 * Math.cos(z) * MM, 30 * Math.sin(z) * MM]));
    g.push(b);
  }
  return fondre(g);
}
function sabot() { // sabot de tubage diamanté : vis femelle sur le raccord d'entraînement, couronne en x = 184
  const x0 = 184, x1 = 329, seg = [], n = 60, R = 59.2; // dessin : bande claire crénelée de traits sombres jusqu'aux deux tiers de sa hauteur, une saignée d'eau plus haute de loin en loin
  for (let k = 0; k < n; k++) { const e = k % 6 ? 0.95 : 1.5, h = k % 6 ? 6.8 : 10; seg.push(decoupe(mm([[x0 - 2, -e], [x0 + h, -e], [x0 + h + e, 0], [x0 + h, e], [x0 - 2, e]]), ((k + 0.5) * TAU) / n, R * MM)); }
  const corps = tour(mm([[x0 + 13, R - 0.7], [x1 - 1.8, 58.4], [x1, 56.6], [x1, 54.6], [x1 - 1.5, 53.6], [x1 - 78, 53.6], [x1 - 80, 51], [x0 + 13, 51]]), T.vernis(), { creux: true, seg: 96 });
  const cour = perce(mm([[x0, R - 1.4], [x0 + 1.4, R], [x0 + 13, R], [x0 + 13.01, R - 0.5]]), mm([[x0, 51.6], [x0 + 1, 50.6], [x0 + 13.01, 50.6]]), seg, T.couronne(), { seg: 108 });
  return fondre(corps, cour, filet(0.251, 0.328, 0.0525, { pas: 0.00635, prof: 0.0011, interne: true, m: 'noir', seg: 44 }));
}
/** Goupille selon Z en (x, y) mm, diamètre d, longueur L. */
export const gz = (x, y, d, L, m = 'acierFonce') => pose(goupille((d / 2) * MM, L * MM, m), [x * MM, y * MM, 0]);

function P060(api) {
  const N = T.vernis(), E = eclate(api), H = PI / 2;
  // rotation d'un cliquet : dessin en mm autour du pivot, côté extérieur = +Y
  const place = (o, x, y, rz = 0) => { const g = new THREE.Group(); o.rotation.z = rz; g.add(o); g.position.set(x * MM, y * MM, 0); return S.group(g); };
  E.part('23', tricone(), { rang: 'A' });
  // adaptateur de tricône : filet conique femelle, col percé d'un trou d'eau de part en part, tourillon fileté
  {
    const ext = mm([[115, 40], [123, 49], [205, 49], [227, 33], [283, 33], [283, 28], [326, 28], [327, 27]]), int = mm([[115, 37.4], [117, 36.4], [211, 27.4], [214, 16], [327, 16]]);
    E.part('19', fondre(perce(ext, int, [trou(0.250, H, 0.011, 0.033), trou(0.250, -H, 0.011, 0.033)], N, { seg: 84 }), filet(0.117, 0.208, 0.035, { pas: 0.00508, prof: 0.0014, cone: -0.0957, interne: true, forme: 'v', m: 'noir', seg: 34 }), filet(0.297, 0.326, 0.0291, { pas: 0.004, prof: 0.0011, m: 'noir', seg: 34 })), { rang: 'A' });
  }
  E.part('18', fondre([0, 1, 2, 3].map((i) => tube((283.05 + i * 2.95) * MM, (285.95 + i * 2.95) * MM, 0.0345, 0.0283, N, { c: 0.0003 }))), { rang: 'A' });
  { // corps d'entraînement : deux fentes de lame, logement en travers du ressort, trous des goupilles 13 et 15
    const x = (v) => v * MM, ext = mm([[295, 35], [323, 49.7], [530, 49.7], [553, 36], [568, 35]]);
    const int = mm([[295, 29.2], [328, 29.2], [331, 33.5], [500, 33.5], [506, 22], [534, 22], [536, 23.7], [568, 23.7]]);
    const tr = [];
    for (const a of [0, PI]) tr.push(lumiere(x(390), x(504), a, 0.013, 0.0497, 0.004), trou(x(427), a, 0.0122, 0.0497));
    for (const f of [H, -H]) for (const s of [1, -1]) { tr.push(trou(x(492), f + s * Math.asin(37 / 49.7), 0.0033, 0.0497, 20), trou(x(399), f + s * Math.asin(35.5 / 49.7), 0.0022, 0.0497, 16)); }
    E.part('16', fondre(parallele(perce(ext, int, tr, N, { seg: 96 }), 2, 13, 49.7), filet(0.296, 0.327, 0.0281, { pas: 0.004, prof: 0.0011, interne: true, m: 'noir', seg: 34 }), filet(0.537, 0.566, 0.0226, { pas: 0.004, prof: 0.0011, interne: true, m: 'noir', seg: 29 })), { rang: 'A' });
  }
  const lame = [[5, 4], [5.5, -3], [1, -7], [-32, -10.5], [-54, -10.5], [-54, -4], [-77, -4], [-79, -10], [-97, -9.5], [-97, -4.5], [-89, -4], [-85.5, 14.5], [-53, 15], [-24, 9.5], [2, 5.5]];
  const lm = () => plaque(lame, [[0, -0.8, 3.3]], 12, 'acierFonce', 0.6);
  E.part('14', place(lm(), 492, 37), { rang: 'H', ordre: 1 });
  E.part('14', symetrique(place(lm(), 492, 37)), { rang: 'B', ordre: 1 });
  for (const s of [1, -1]) {
    E.part('13', gz(492, 36.2 * s, 6.4, 51), { rang: s > 0 ? 'H2' : 'B2', ordre: 2 });
    E.part('15', gz(399, 36.5 * s, 4, 51), { rang: s > 0 ? 'H2' : 'B2', ordre: 1 });
  }
  E.part('17', pose(S.group(tourner(ressort(-0.0318, 0.0318, 0.0095, 0.0013, 8), 'y')), [0.427, 0, 0]), { rang: 'B', ordre: 0 });
  { // corps supérieur des cliquets : fente traversante, deux trous de goupille, deux lumières de course, collerette, tourillon fileté
    const ext = mm(adoucir([[537, 23], [538, 24], [563, 24], [566, 22], [568, 22], [568, 36.2, 1], [583, 36.2, 1], [583, 32], [590, 31.5], [592, 29], [698.6, 29, 1], [698.6, 17], [742, 17], [744, 20.2], [799, 20.2], [800, 19.2]], 0));
    const int = mm([[537, 8], [768, 8], [770, 4.1], [800, 4.1]]), tr = [];
    for (const a of [0, PI]) tr.push(lumiere(0.624, 0.712, a, 0.0102, 0.029, 0.002));
    for (const f of [H, -H]) { tr.push(lumiere(0.590, 0.627, f, 0.0072, 0.029), lumiere(0.737, 0.776, f, 0.0102, 0.0202)); for (const s of [1, -1]) tr.push(trou(0.655, f + s * Math.asin(17 / 29), 0.0049, 0.029)); }
    E.part('10', fondre(parallele(perce(ext, int, tr, N, { seg: 90 }), 2, 10.2, 29), filet(0.539, 0.562, 0.0249, { pas: 0.004, prof: 0.0011, m: 'noir', seg: 29 })), { rang: 'A' });
  }
  const bras = [[-14, 7], [-14, -7], [-5, -12], [18, -10.5], [52, -4], [78, 3], [92, 8.5], [92, 30], [86, 34.5], [73, 34], [58, 24], [30, 12.5], [2, 11.5], [-9, 11]];
  const cl = () => plaque(bras, [[0, 0, 4.9]], 9.5, 'acierFonce', 0.6);
  E.part('11', place(cl(), 655, 17, 0.012), { rang: 'H', ordre: 2 });
  E.part('11', symetrique(place(cl(), 655, 17, 0.012)), { rang: 'B', ordre: 2 });
  for (const s of [1, -1]) E.part('12', gz(655, 17 * s, 9.5, 31.75), { rang: s > 0 ? 'H2' : 'B2', ordre: 3 });
  // piston de cliquet : coupelle du ressort, goupille 4 en travers
  E.part('9', perce(mm([[735, 23.3], [736, 24], [746, 24], [746, 28], [747, 29], [779, 29], [780, 28]]), mm([[735, 20.6], [765, 20.6], [765, 26], [780, 26]]), [trou(0.7563, H, 0.0049, 0.029), trou(0.7563, -H, 0.0049, 0.029)], N, { seg: 72 }), { rang: 'A' });
  E.part('8', ressort(0.7651, 0.7999, 0.0234, 0.0012, 4), { rang: 'A' });
  E.part('7', tube(0.8, 0.8035, 0.029, 0.0051, N, { c: 0.0004 }), { rang: 'A' });
  { const b = S.group(sixpans(0, 0.0056, 0.01429, 0, N, { chanfrein: [false, true] }), tour(mm([[-38, 0], [-38, 3.6], [-37, 4.1], [-10, 4.1], [-9.4, 4.76], [0, 4.76]]), N, { seg: 28 }), filet(-0.037, -0.01, 0.00476, { pas: 0.00159, prof: 0.00066, forme: 'v', m: N, seg: 24 })); E.part('6', fondre(pose(b, [0.8035, 0, 0])), { rang: 'A' }); }
  { // boîtier de rétraction : fourche en haut, deux fenêtres de cliquet, trous des goupilles 3, 4, 5 et trous d'accès des 12
    const ext = mm(adoucir([[602, 31], [603, 32], [632, 32], [633, 36.5], [692, 36.5], [692, 35.4], [697, 35.4], [697, 36.5], [933, 36.5], [934, 35.5]], 0)), int = mm([[602, 30.6], [603, 30], [934, 30]]), tr = [];
    for (const a of [0, PI]) tr.push(lumiere(0.641, 0.752, a, 0.0104, 0.0365, 0.003));
    for (const f of [H, -H]) {
      tr.push(trou(0.8715, f, 0.0065, 0.0365), trou(0.7563, f, 0.0049, 0.0365), trou(0.6085, f, 0.0033, 0.032, 20));
      for (const s of [1, -1]) tr.push(trou(0.655, f + s * Math.asin(17 / 36.5), 0.0055, 0.0365));
      tr.push(decoupe(mm([[905, -26], [940, -26], [940, 26], [905, 26]]), f, 0.0365));
    }
    E.part('2', perce(ext, int, tr, N, { seg: 96 }), { rang: 'A' });
  }
  E.part('3', gz(871.5, 0, 12.7, 69.85), { rang: 'B', ordre: 5 });
  E.part('4', gz(756.3, 0, 9.5, 69.85), { rang: 'B', ordre: 4 });
  E.part('5', gz(608.5, 0, 6.35, 62), { rang: 'B', ordre: 3 });
  { // lance à harpon (repère 1A)
    const p = mm(adoucir([[836, 6.7], [836, 28.8, 1.2], [896, 28.8, 1.2], [896, 15.4, 1.5], [945, 15.4, 3], [960, 6.2, 3], [975, 6.2, 1], [975, 11], [977, 11.4], [997, 2.6, 2], [999.5, 0]], 0));
    const c = perce(mm([[836, 28], [836.8, 28.8], [895, 28.8], [896, 27.8]]), mm([[836, 6.6], [896, 6.6]]), [trou(0.8715, H, 0.0065, 0.0288), trou(0.8715, -H, 0.0065, 0.0288)], N, { seg: 72 });
    const i = p.findIndex(([x, r]) => x >= 0.8959 && r < 0.0288);
    E.part('1A', fondre(c, tour([[0.8955, 0], [0.8955, 0.0282], ...p.slice(i)], N, { seg: 64 })), { rang: 'A' });
  }
  { // adaptateur DiscovOre (repère 1B), variante de la lance 1A : jamais montée avec elle : couchée à côté du tube, parallèle, comme pièce au choix
    const a = perce(mm(adoucir([[0, 25.4], [1, 26.4], [84, 26.4], [84, 33], [85, 33.4], [127, 33.4], [128, 32.4]], 0)), mm([[0, 20], [84, 20], [86, 27], [128, 27.4]]), [trou(0.029, H, 0.0065, 0.0264), trou(0.029, -H, 0.0065, 0.0264), trou(0.0815, H + 0.55, 0.0032, 0.0264, 18), trou(0.0815, H + 0.55 + PI, 0.0032, 0.0264, 18)], N, { seg: 72 });
    E.part('1B', pose(fondre(a), [0.846, -0.17, 0]), { rang: 'A', ordre: 90 });
  }
  { // raccord d'entraînement : tubage et manchon intérieur à deux fentes où logent les lames
    const c = mm([[249, 53.2], [250, 54], [331.4, 54], [331.4, 55.4], [333.2, 57.15], [824.2, 57.15], [826, 55.4], [826, 55], [824, 54.6], [747, 54.6], [745, 53.6], [640, 53.6], [637, 50.8], [502, 50.8], [500, 54], [380, 54], [378, 50.8], [249, 50.8]]);
    const man = perce(mm([[380, 54.05], [500, 54.05]]), mm([[380, 50.85], [500, 50.85]]), [0, PI].map((a) => lumiere(0.392, 0.47, a, 0.0135, 0.054, 0.003)), T.tube(), { seg: 96 });
    E.part('20', fondre(tour(c, T.tube(), { creux: true, seg: 120 }), man, filet(0.251, 0.325, 0.0549, { pas: 0.00635, prof: 0.0011, m: 'noir', seg: 52 }), filet(0.748, 0.824, 0.0535, { pas: 0.00635, prof: 0.0011, interne: true, m: 'noir', seg: 44 })), { rang: 'T' });
  }
  // entonnoir de chargement : s'emboîte dans le haut du raccord, bouche évasée
  E.part('21', fondre(tour(mm([[747, 51.5], [748, 53.4], [828.2, 53.4], [828.2, 55.4], [830, 57.15], [983, 57.15], [984, 56.2], [984, 54.5], [955, 50.8], [752, 50.8], [747, 51.4]]), T.tube(), { creux: true, seg: 120 })), { rang: 'T' });
  E.part('22', sabot(), { rang: 'T' });
  E.poser(['T', 'H2', 'H', 'A', 'B', 'B2'], { ecart: 0.022 });
  return { view: { ...VUE, section: { axis: 'z', pos: 0.5 } } };
}

// ------------------------------------------------------------------ P061 : coupe-tubage et coupe-tiges, taille NW / H
// Dessin : tube pilote 199 px (×3) = 73,8 mm. Le haut du dessin (tube pilote) est le bas du trou.
function P061(api) {
  const N = T.vernis(), G = T.tube(), E = eclate(api), R = 36.9, A = [PI / 2 + 0.42, PI / 2 + 0.42 + TAU / 3, PI / 2 + 0.42 - TAU / 3];
  // tube pilote : lisse, vissé sur le corps
  E.part('1', fondre(tour(mm([[0, 34.6], [1.5, R], [303.6, R], [304, R - 0.4], [304, 33.6], [302, 33.4], [244, 33.4], [241, 30.5], [2, 30.5], [0, 32]]), G, { creux: true, seg: 96 }), filet(0.246, 0.302, 0.0322, { pas: 0.00635, prof: 0.0012, interne: true, m: 'noir', seg: 39 })), { rang: 'A', ordre: 0 });
  { // corps : trois niches à rampe, trois fentes de couteau, logements des vis
    const xs = [...suite(326, 366, 14), 366.15], fond = (x) => (x < 326 || x > 366.1 ? 99 : Math.max(20.5, R - ((x - 326) / 36) * 16.4));
    const ext = noeuds([[243, 30.6], [244.5, 31.9], [299, 31.9], [301, 31], [304, 31], [304, R - 0.4], [304.5, R], [489.5, R], [490, R - 0.4]], xs);
    const int = [[243, 24], [262, 24], [270, 5.2], [328, 5.2], [331, 14], [408, 14], [412, 21], [426, 21], [428, 33.4], [488, 33.4], [490, 34.5]], tr = [];
    for (const a of A) {
      tr.push(lumiere(0.340, 0.4125, a, 0.0104, R * MM, 0.004));
      tr.push(trou(0.350, a, 0.0125, R * MM, 32)); // arrondi de fraise de la niche
      const l = 21, t = 25.5; tr.push(trou(0.391, a + Math.atan2(t, l), 0.0078, R * MM)); // chambrage de la tête
      tr.push(trou(0.391, a - Math.atan2(29, l), 0.0044, R * MM, 20)); // débouché de la vis
    }
    tr.push(trou(0.318, A[0] + PI / 3, 0.0076, R * MM));
    const o = creuser(parallele(perce(mm(ext), mm(int), tr, N, { seg: 108 }), 3, 10.4, R, A[0]), A.map((a) => ({ a, d: fond })));
    E.part('10', fondre(o, filet(0.246, 0.298, 0.0331, { pas: 0.00635, prof: 0.0012, m: 'noir', seg: 39 }), filet(0.430, 0.487, 0.0322, { pas: 0.00635, prof: 0.0012, interne: true, m: 'noir', seg: 39 })), { rang: 'A', ordre: 2 });
  }
  // couteaux : pointe à R 45 (plage 76 à 95 mm), pivot sur les vis 3, talon poussé par le piston
  const couteau = [[-9, -14.6], [3, -13.8], [9.5, -10], [10, 6], [3, 12.5], [-7, 15.6], [-17, 24.6], [-27.5, 23.2], [-26, 17], [-17.5, 8], [-12.5, -1]];
  A.forEach((a, k) => {
    const c = pose(plaque(couteau, [[0, 0, 4.9]], 9.5, 'acierFonce', 0.5), [0.391, 0.021, 0]);
    const taillant = pose(plaque([[-17.2, 24.4], [-27.3, 23.1], [-26.2, 18.4], [-20.5, 17]], [], 9.9, 'carbure', 0.3), [0.391, 0.021, 0]);
    const g = new THREE.Group(); g.add(fondre(c, taillant)); g.rotation.x = a; E.part('5', S.group(g), { rang: k ? 'B' : 'H', ordre: 1 + k });
    const v = new THREE.Group(), w = visCHC(9.52, 38.1); w.rotation.y = -PI / 2; w.position.set(0.391, 0.021, 0.0145); v.add(w); v.rotation.x = a; E.part('3', S.group(v), { rang: k === 2 ? 'B' : 'H', ordre: 4 + k });
  });
  { const o = radial(visCHC(9.52, 19), 0.318, 0.0235, A[0] + PI / 3); E.part('4', S.group(o), { rang: 'B', ordre: 6 }); }
  { // tige de dégagement de la bille : méplat de 49 mm sous la vis 4
    const xs = [310, 310.1, 359, 359.1];
    E.part('2', creuser(tour(mm(noeuds([[222, 0], [222, 4], [222.6, 4.6], [519.4, 4.6], [520, 4], [520, 0]], xs)), T.tige(), { seg: 72 }), [{ a: A[0] + PI / 3, d: (x) => (x > 310.05 && x < 359.05 ? 3.1 : 9) }]), { rang: 'H', ordre: 0 });
  }
  E.part('6', ressort(0.4122, 0.4888, 0.0172, 0.0015, 8), { rang: 'A', ordre: 3 });
  { // piston : tige creuse, corps à gorges, siège de la bille, goupille de retenue
    const gorge = (x) => [[x, 24.5], [x + 0.3, 23.2], [x + 2.6, 23.2], [x + 2.9, 24.5]];
    const ext = mm([[400, 11.2], [401, 12.2], [489, 12.2], [489, 23.5], [490, 24.5], ...gorge(498), ...gorge(511), ...gorge(524), ...gorge(537), ...gorge(550), [570.5, 24.5], [571.5, 23.5]]);
    const int = mm([[400, 5.4], [527, 5.4], [534.5, 11], [571.5, 11]]);
    E.part('7', perce(ext, int, [trou(0.563, PI / 2, 0.0033, 0.0245, 20), trou(0.563, -PI / 2, 0.0033, 0.0245, 20)], G, { seg: 72 }), { rang: 'A', ordre: 4 });
  }
  E.part('9', bille(0.009525, 'inox', [0.5388, 0, 0]), { rang: 'A', ordre: 5 });
  E.part('8', gz(563, 0, 6.35, 47.5, 'usine'), { rang: 'B', ordre: 7 });
  E.part('11', fondre(tour(mm([[431, 30.6], [432, 31.9], [486, 31.9], [487, 31], [490, 31], [490, R - 0.4], [490.5, R], [648.5, R], [650, R - 1.5], [650, 32], [648, 31], [602, 28.7], [598, 25], [432, 25], [431, 26]]), G, { creux: true, seg: 96 }), filet(0.433, 0.485, 0.0331, { pas: 0.00635, prof: 0.0012, m: 'noir', seg: 39 }), filet(0.604, 0.647, 0.0278, { pas: 0.00847, prof: 0.0013, cone: 0.045, interne: true, m: 'noir', seg: 39 })), { rang: 'A', ordre: 6 });
  E.poser(['H', 'A', 'B'], { ecart: 0.022 });
  return { view: { ...VUE, section: { axis: 'z', pos: 0.5 } } };
}

// ------------------------------------------------------------------ P094 : outils de chargement DiscovOre (B, NH)
function chargement(api, c) {
  const E = eclate(api), H = PI / 2, m = T.outil(), w = c.ep + 0.4;
  const tr = [0, PI].map((a) => lumiere(c.fente[0] * MM, c.fente[1] * MM, a, w * MM, c.Rf * MM, 0.0015));
  for (const f of [H, -H]) { tr.push(trou(c.xa * MM, f, (c.d / 2 + 0.1) * MM, c.ra * MM, 24)); for (const s of [1, -1]) tr.push(trou(c.xp * MM, f + s * Math.asin(c.yp / c.rp), (c.d / 2 + 0.1) * MM, c.rp * MM, 24)); }
  E.part('1', parallele(perce(mm(c.ext), mm(c.int), tr, m, { seg: 120 }), 2, w, c.Rf), { rang: 'A' });
  const cl = () => {
    const g = [plaque(c.cliquet, [[0, c.yp, c.d / 2 + 0.1], ...c.jours], c.ep, T.cliquet(), 0.35)];
    // logement borgne du ressort dans le chant intérieur
    g.push(pose(tourner(tour(mm([[0, 0], [0, 2.9], [0.06, 2.9], [0.06, 0]]), 'noir', { seg: 28 }), 'y'), [c.xr * MM, (c.bord - 0.05) * MM, 0]));
    return S.group(pose(fondre(g), [c.xp * MM, 0, 0]));
  };
  E.part('2', cl(), { rang: 'H' });
  E.part('2', symetrique(cl()), { rang: 'B', ordre: 1 });
  E.part('3', pose(tourner(ressort(-0.012, 0.012, 0.0022, 0.00035, 10, 'inox'), 'y'), [(c.xp + c.xr) * MM, 0, 0]), { rang: 'B', ordre: 2 });
  E.part('4', gz(c.xa, 0, c.d, 2 * c.ra + 0.8, T.goupille()), { rang: 'G', ordre: 0 });
  for (const s of [1, -1]) E.part('4', gz(c.xp, c.yp * s, c.d, 2 * Math.sqrt(c.rp ** 2 - c.yp ** 2) + 2.4, T.goupille()), { rang: 'G', ordre: 1 - s * 0.1 });
  E.poser(['G', 'H', 'A', 'B'], { ecart: 0.014 });
  return { view: { dir: [-0.42, 0.42, 1] } };
}
const demiRond = (x, r, y) => suite(0, PI, 8).map((t) => [x + r * Math.cos(t), y + r * Math.sin(t)]); // encoche de la goupille avant, de +x vers -x
const P094 = (api) => chargement(api, {
  ep: 8, d: 5, fente: [62, 157], Rf: 15.6, xa: 94, ra: 13, xp: 146, yp: 9, rp: 15.6, xr: -35, bord: 1,
  ext: adoucir([[0, 11.8], [1.2, 13], [104, 13], [109, 23.5], [109.6, 26], [110.4, 26.6], [114, 26.6], [114.8, 26], [114.8, 24], [118, 15.6], [149.4, 15.6], [156, 24.5], [156.4, 27], [157.2, 27.6], [161, 27.6], [161.8, 26.8]], 0),
  int: [[0, 9.4], [1.2, 8.2], [160.6, 8.2], [161.8, 9.4]],
  cliquet: [[8, 1], [8, 18], [5, 20.8], [-23, 20.8], [-42, 11.4], [-57, 9.2], [-61, 9.6], [-65.4, 12.6], [-62, 18.2], [-63, 19.4], [-65.6, 19.2], [-82, 9.4], [-82, 5.6], [-74.5, 1], [-55, 1], ...demiRond(-52, 2.9, 0).reverse().filter((p) => p[1] > 0.9), [-49, 1]].reverse(),
  jours: [],
});
const P094NH = (api) => chargement(api, {
  ep: 9.5, d: 6, fente: [82, 187], Rf: 22, xa: 111, ra: 19, xp: 170, yp: 11, rp: 21.5, xr: -52, bord: 1,
  ext: adoucir([[0, 11.4], [1.6, 13], [92, 13], [104, 19], [118, 19], [136, 27], [137, 28.4], [144, 28.4], [146, 28.4], [150, 33], [151, 33.6], [157, 33.6], [158, 33], [159, 29], [161, 21.5], [181, 21.5], [193, 34.4], [194, 35.2], [197, 35.2], [198, 34.2]], 0),
  int: [[0, 9.6], [1.6, 8], [196.4, 8], [198, 9.6]],
  cliquet: [[9, 1], [9, 24], [-1, 32.5], [-9, 30], [-10, 27.4], [-19, 28.4], [-23, 26.4], [-50, 15.5], [-68, 10.2], [-70, 10.8], [-74, 13], [-70.8, 18.6], [-71.8, 19.8], [-74, 19.6], [-88, 10.4], [-88, 6], [-81, 1], [-63, 1], ...demiRond(-59, 3.4, 0).reverse().filter((p) => p[1] > 0.9), [-55.5, 1]].reverse(),
  jours: [adoucir([[-6, 15], [-6, 24], [-20, 22], [-22, 11], [-7, 11], [-6, 13]], 1.6, 3).map(([x, y]) => [x, y]), adoucir([[-29, 10], [-29, 17.5], [-46, 11.2], [-46, 8], [-31, 8], [-29, 9]], 1.4, 3)],
});

// ------------------------------------------------------------------ P094 : extracteur de bague indicatrice (marteau à inertie)
function P094LI(api) {
  const E = eclate(api), Z = T.zinc(), N = T.vernis(), r = 6.35, ec = (x, h = 11) => ecrou(x * MM, (x + h) * MM, 0.019, 0.0127, Z);
  // tige filetée d'un bout à l'autre (dessin : hachures sur toute la longueur)
  E.part('1', fondre(tour(mm([[17, 0], [17, 4.6], [18, 5.5], [365, 5.5], [366, 4.6], [366, 0]]), 'noir', { seg: 32 }), filet(0.018, 0.365, r * MM, { pas: 0.00195, prof: 0.00085, forme: 'v', m: 'acierFonce', seg: 24 })), { rang: 'T' });
  // masse coulissante : poignée renflée à deux collerettes
  E.part('2', fondre(tour(mm(adoucir([[142, 7.2], [142, 25], [143, 27, 1.5], [149, 27, 1.5], [150, 25], [152, 19.5, 5], [163, 16.5, 9], [186, 27, 10], [212, 27, 10], [235, 16.5, 9], [246, 19.5, 5], [248, 25], [249, 27, 1.5], [255, 27, 1.5], [256, 25], [256, 7.2]], 0, 8)), T.pistolet(), { creux: true, seg: 96 })), { rang: 'A', ordre: 3.5 });
  { // arbre : cage à quatre longues lumières, collerette évasée côté écrou
    const ext = mm(adoucir([[24, 12.6], [25, 13.6], [70, 13.6], [76, 14.6], [80, 18.4], [81, 18.6], [83.4, 18.6], [84, 18]], 0)), int = mm([[24, 11.2], [70, 11.2], [72, 6.5], [84, 6.5]]);
    const t = Array.from({ length: 4 }, (_, k) => lumiere(0.034, 0.064, PI / 4 + (k * PI) / 2, 0.0095, 0.0136, 0.0035));
    E.part('3', perce(ext, int, t, N, { seg: 80 }), { rang: 'A', ordre: 2 });
  }
  { // pince : six doigts fendus, trois bourrelets
    const ext = mm(adoucir([[0, 10.6], [1.2, 12.4], [4, 12.9], [6, 11.6], [8, 11.4], [10, 12.8], [13, 12.8], [15, 11.4], [17, 11.4], [19, 13.4], [23.9, 13.4], [23.95, 10.9], [30, 10.9]], 0)), int = mm([[0, 9.2], [1, 8.4], [18, 8.4], [20, 5.6], [30, 5.6]]);
    E.part('4', perce(ext, int, Array.from({ length: 6 }, (_, k) => lumiere(-0.004, 0.0215, (k * PI) / 3, 0.0018, 0.0128, 0.0008)), N, { seg: 84 }), { rang: 'A', ordre: 0 });
  }
  E.part('5', tube(0.3375, 0.3405, 0.0178, 0.0066, 'acierFonce', { c: 0.0003 }), { rang: 'A', ordre: 6 });
  [[84.1, 3], [304.4, 4], [315.4, 5], [326.4, 5.5], [340.6, 7]].forEach(([x, o]) => E.part('6', ec(x), { rang: 'A', ordre: o }));
  E.poser(['T', 'A'], { ecart: 0.014 });
  return { view: VUE };
}

export default { P054, P096, P060, P061, P094, 'P094-NH': P094NH, 'P094-LI': P094LI };
