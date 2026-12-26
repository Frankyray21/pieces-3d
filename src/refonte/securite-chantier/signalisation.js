// Barricade (ruban, nœuds, carte d'identification) et affiches.
import * as THREE from 'three';
import { Lot, M, RAD, V, arc, arrondi, bande, bruit, chant, crasse, face, fbm, grossier, hasard, imprime, lignes, lisse, matiere, plast, rampe, rect, rectR, rond, surface, texte, tole, tour, tuyau, boite } from '../_racks/securite.js';

export const RUBAN = { demi: 78.74, haut: 47.24, fleche: 5.51, large: 3 };      // 4,0 m, 1,2 m, 140 mm
export const AFF = { w: 12, h: 18, e: 0.04 };

/** Ce qui pend au ruban : [x, poids] ; la carte seule sur sa page, trois affiches de plus dans la vue d'ensemble. */
export const CARTE = [21.7, 0.07], PENDUES = [-34, -4, 44], CHARGES = [CARTE, ...PENDUES.flatMap((x) => [[x - 5.5, 0.5], [x + 5.5, 0.5]])];
const profils = new Map();
/** Hauteur du ruban (po) à l'abscisse x : polygone de la corde tendue sous son poids et sous ce qui y pend, à la flèche donnée ;
 *  chaque attache y fait en plus un creux en V. */
export function yRuban(x, charges = [CARTE]) {
  const cle = charges.length, D = RUBAN.demi, N = 1200;
  if (!profils.has(cle)) {
    const dx = (2 * D) / N, w = new Float64Array(N + 1).fill((0.5 * dx) / (2 * D)), y = new Float64Array(N + 1);
    for (const [c, p] of charges) w[Math.round((c + D) / dx)] += p;
    let pente = 0; for (let i = 1; i <= N; i++) { y[i] = y[i - 1] + pente; pente += w[i]; }
    let bas = 0; for (let i = 0; i <= N; i++) { y[i] -= (y[N] * i) / N; bas = Math.min(bas, y[i]); }
    profils.set(cle, y.map((v) => v * (RUBAN.fleche / -bas)));
  }
  const y = profils.get(cle), t = Math.min(N - 1e-6, Math.max(0, ((x + D) / (2 * D)) * N)), i = Math.floor(t);
  let creux = 0; for (const [c, p] of charges) creux = Math.max(creux, Math.min(0.75, 0.25 + p) * Math.exp(-Math.abs(x - c) / 1.9));
  return RUBAN.haut + y[i] * (1 - t + i) + y[i + 1] * (t - i) - creux;
}

const matRuban = () => imprime('ruban-danger', 0xc4161d, [1024, 130], (x, w, h) => {
  x.fillStyle = '#c9151d'; x.fillRect(0, 0, w, h);
  for (const k of [0.25, 0.75]) texte(x, 'DANGER', w * k, h * 0.5, h * 0.56, w * 0.36, { couleur: '#f6f3ec', etire: 1 });
  crasse(x, w, h, { seed: 41, voile: 0.14, bas: 0.12, points: 40, traits: 12, coul: 0 });
}, { roughness: 0.34, side: THREE.DoubleSide }, 'plastic', { fine: 0.02, wave: 0.02 });

/** Ruban de polyéthylène : tendu d'une attache à l'autre, pincé et froncé dans chaque attache, plis de tension en long, froncé près
 *  des nœuds. charges : ce qui y pend (voir yRuban). */
export function ruban(charges = [CARTE]) {
  const o = new Lot(), D = RUBAN.demi - 0.4, pts = [], n = [], N = 440, pres = (x) => { let e = 99, p = 0; for (const [c, q] of charges) if (Math.abs(x - c) < e) { e = Math.abs(x - c); p = q; } return [e, Math.min(1, 0.25 + 1.6 * p)]; };
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = -D + 2 * D * t, bord = Math.sin(Math.PI * t), [e] = pres(x), l = 1 - Math.exp(-e / 5);
    pts.push(V(x, yRuban(x, charges), 0.5 * Math.sin(t * 9) * bord * l)); const a = (9 * Math.sin(t * 7.3) + 11 * Math.sin(t * 17 + 1) + 5 * Math.sin(t * 41)) * bord * l * RAD; n.push(V(0, Math.sin(a), Math.cos(a)));
  }
  const L = (t) => { const x = -D + 2 * D * t, d = D - Math.abs(x), [e, p] = pres(x); return (0.75 + (RUBAN.large - 0.75) * Math.min(1, d / 5.5) ** 0.7) * (1 - 0.52 * p * Math.exp(-((e / 1.5) ** 1.3))); };
  o.a(matRuban(), bande(pts, n, L, 0.012, { nv: 16, pas: 23.6, bombe: (v, t) => {
    const x = -D + 2 * D * t, d = D - Math.abs(x), f = Math.exp(-d / 5), [e, p] = pres(x), s = Math.sign(Math.sin(x * 3.7)) || 1, q = p * Math.exp(-e / 3.4);
    // Fronces en éventail à chaque attache, plis obliques entre deux attaches, ondulation légère ailleurs.
    return f * 0.16 * Math.cos(v * 25) + q * 0.2 * Math.cos(v * (21 + 0.9 * e) + 1.3 * s) + 0.07 * p * Math.exp(-e / 9) * Math.sin(v * 9 - x * 0.75) + 0.05 * Math.sin(v * 6 + t * 22) + 0.03 * Math.sin(v * 13 - t * 60);
  } }));
  return o.fin();
}
/** Nœud autour d'un fil : deux tours froncés, demi-nœud serré, bouts libres qui pendent. s = +1 : le ruban part vers +X. */
export function noeud(x0, s, k) {
  const o = new Lot(), m = matRuban(), h = hasard(k * 17), y = RUBAN.haut;
  o.dans([x0, y, 0], [0, s > 0 ? 0 : 180, 0], () => {
    const tourne = (r, dy, l, ph) => { const p = [], n = []; for (let i = 0; i <= 36; i++) { const a = (i / 36) * 2 * Math.PI + ph; p.push(V(r * Math.cos(a), dy + 0.16 * Math.sin(a * 1), r * Math.sin(a))); n.push(V(Math.cos(a), 0, Math.sin(a))); } o.a(m, bande(p, n, l, 0.03, { nv: 10, pas: 23.6, bombe: (v, t) => 0.045 * Math.cos(v * 24 + t * 9) })); };
    tourne(0.24, 0.32, 0.85, 0); tourne(0.27, -0.3, 0.8, 1); tourne(0.34, 0, 0.62, 2);
    // Demi-nœud : boucle courte par-dessus les tours.
    const c = lisse([[0.15, 0.1, 0.3], [0.62, 0.42, 0.42], [0.95, 0.05, 0.2], [0.62, -0.42, 0.05], [0.3, -0.1, 0.35], [0.55, 0.25, 0.5]], 40);
    o.a(m, bande(c, c.map((p) => p.clone().sub(V(0.55, 0, 0.15)).normalize()), 0.55, 0.04, { nv: 8, pas: 23.6, bombe: (v, t) => 0.05 * Math.cos(v * 20 + t * 6) }));
    // Bouts libres : ils s'ouvrent en tombant et se vrillent.
    for (const [dx, l, a, z] of [[0.45, 9.5, -14, 0.4], [0.75, 6.2, 22, 0.55]]) {
      const p = [], n = []; for (let i = 0; i <= 44; i++) { const t = i / 44, w = (a + 70 * t * (h() * 0.02 + 0.6) * Math.sign(a)) * RAD; p.push(V(dx + Math.sin(t * 2.6) * 0.9 * Math.sign(a) * 0.6, -0.15 - l * t, z + 0.5 * Math.sin(t * 3))); n.push(V(Math.sin(w), 0.05, Math.cos(w))); }
      o.a(m, bande(p, n, (t) => 0.5 + 2.45 * Math.min(1, t * l / 4) ** 0.8, 0.012, { nv: 12, pas: 23.6, bombe: (v, t) => 0.13 * Math.exp(-t * l / 2.4) * Math.cos(v * 22) + 0.09 * Math.sin(v * 4 + t * 5) }));
    }
  });
  return o.fin();
}
/** Fils du grillage où le ruban est noué : un vertical, deux horizontaux courts, soudés. */
export function fil(x) {
  const o = new Lot(), g = M.galva, r = 0.118;
  o.a(g, tuyau([[x, RUBAN.haut - 8, 0], [x + 0.05, RUBAN.haut, 0], [x, RUBAN.haut + 8, 0]], r, { seg: 6, radial: 12 }));
  return o.fin();
}
/** Collier de nylon : boucle étroite, tête carrée, bout coupé. */
export function collier(o, p, h, w = 0.35, noir = false) {
  const m = noir ? M.noir() : plast('collier-nylon', 0xd9d8cf, 0.45), pts = lisse([[0, 0, w], [0, -h / 2, w * 0.95], [0, -h, 0.1], [0, -h, -0.12], [0, -h / 2, -w * 0.8], [0, 0, -w * 0.8], [0, 0.16, 0]], 40, true), c = V(0, -h / 2, 0);
  o.dans(p, null, () => { o.a(m, bande(pts, pts.map((q) => q.clone().sub(c).setX(0).normalize()), 0.14, 0.05, { nv: 2 })); o.a(m, boite(0.24, 0.24, 0.2, 0.05), [0, -h * 0.4, w + 0.05]).a(m, boite(0.13, 0.42, 0.045, 0.015, 1), [0.03, -h * 0.4 - 0.28, w + 0.1], [14, 0, 0]); });
}

/** Carte d'identification de la barricade, dans sa pochette de plastique ; haut de la carte à y = 0. */
export function carte() {
  const o = new Lot(), w = 3.25, h = 5.5;
  const cintre = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.05 * p.getX(i) ** 2 - 0.006 * (p.getY(i)) ** 2); return g; };
  o.a(imprime('carte-barricade', 0xf0eee4, [650, 1100], (x, W, H) => {
    x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, W, H); x.fillStyle = '#c9151d'; x.fillRect(0, 0, W, H * 0.25); x.fillStyle = '#f4f2ea'; x.beginPath(); x.arc(W / 2, H * 0.055, 24, 0, 7); x.fill();
    texte(x, 'BARRICADE', W / 2, H * 0.135, 62, W * 0.86, { couleur: '#fff' }); texte(x, 'CARTE D\'IDENTIFICATION', W / 2, H * 0.21, 30, W * 0.86, { couleur: '#fff' });
    ['NOM', 'DATE', 'HEURE', 'RAISON'].forEach((t, i) => { const y = H * (0.32 + i * 0.13); texte(x, t, W * 0.07, y, 26, 200, { align: 'left' }); x.fillStyle = '#333'; x.fillRect(W * 0.07, y + 66, W * 0.86, 3); });
    x.fillStyle = '#333'; x.fillRect(W * 0.07, H * 0.84, W * 0.86, 3); x.fillRect(W * 0.07, H * 0.915, W * 0.86, 3);
    const r = hasard(5); x.strokeStyle = '#26336e'; x.lineWidth = 7; x.lineJoin = x.lineCap = 'round';
    for (const [y, n] of [[0.367, 9], [0.497, 6], [0.627, 4], [0.757, 12], [0.825, 10]]) { let a = W * 0.12; x.beginPath(); x.moveTo(a, H * y); for (let i = 0; i < n * 3; i++) { a += 11 + r() * 10; x.lineTo(a, H * y + (r() - 0.6) * 46); if (r() < 0.12) { a += 22; x.moveTo(a, H * y); } } x.stroke(); }
    crasse(x, W, H, { seed: 12, voile: 0.1, bas: 0.25, points: 60, traits: 8, coul: 2 });
  }, { roughness: 0.4, side: THREE.DoubleSide }), cintre(new THREE.PlaneGeometry(w, h, 12, 8)), [0, -h / 2, 0.012]);
  o.a(plast('pochette', 0xe3e2da, 0.3, { side: THREE.DoubleSide }), cintre(new THREE.PlaneGeometry(w + 0.16, h + 0.16, 12, 8)), [0, -h / 2, -0.01]);
  o.a(M.zinc, tour([[0.12, -0.03], [0.2, -0.025], [0.2, 0.025], [0.12, 0.03]], 24), [0, -0.3, -0.03], [90, 0, 0]);
  collier(o, [0, 2.72, 0], 3.02, 0.24);
  return o.fin();
}

// ------------------------------------------------------------------ affiches

const TEXTES = {
  'acces-interdit': { tete: 'DANGER', l: [['ACCÈS', 0.44, 0.115], ['INTERDIT', 0.61, 0.115]], bas: ['PERSONNEL AUTORISÉ', 'SEULEMENT'] },
  'forage-en-cours': { tete: 'ATTENTION', l: [['FORAGE', 0.44, 0.115], ['EN COURS', 0.61, 0.115]], bas: ['AVISEZ LE FOREUR', "AVANT D'ENTRER"] },
  'forage-distance': { tete: 'DANGER', l: [['FORAGE', 0.44, 0.115], ['À DISTANCE', 0.61, 0.115]], bas: ['FOREUSE EN MARCHE', 'SANS OPÉRATEUR'] },
};
export const AFFICHES = Object.keys(TEXTES);
/** En-tête à la manière de la photo PH4 : ovale rouge cerné de blanc sur bandeau noir, texte rouge sur blanc. */
function dessin(id, seed) {
  const d = TEXTES[id], att = d.tete === 'ATTENTION';
  return (x, W, H) => {
    x.fillStyle = att ? '#f3c512' : '#f3f3ef'; x.fillRect(0, 0, W, H);
    const m = W * 0.028, hb = H * 0.27; x.fillStyle = '#121314'; rectR(x, m, m, W - 2 * m, hb, W * 0.03); x.fill();
    if (att) texte(x, 'ATTENTION', W / 2, m + hb * 0.5, H * 0.105, W * 0.84, { couleur: '#f3c512', etire: 1 });
    else {
      x.fillStyle = '#f5f5f2'; x.beginPath(); x.ellipse(W / 2, m + hb / 2, W * 0.45, hb * 0.41, 0, 0, 7); x.fill(); x.fillStyle = '#cf1a20'; x.beginPath(); x.ellipse(W / 2, m + hb / 2, W * 0.432, hb * 0.37, 0, 0, 7); x.fill();
      texte(x, 'DANGER', W / 2, m + hb / 2, H * 0.092, W * 0.62, { couleur: '#fafaf7', etire: 1 });
    }
    const enc = att ? '#141414' : '#c4171d'; for (const [t, y, h] of d.l) texte(x, t, W / 2, H * y, H * h, W * 0.88, { couleur: enc, etire: t.length > 7 ? 1 : 0 });
    x.fillStyle = enc; x.fillRect(W * 0.08, H * 0.735, W * 0.84, H * 0.006);
    d.bas.forEach((t, i) => texte(x, t, W / 2, H * (0.8 + i * 0.075), H * 0.043, W * 0.86, { couleur: '#151515' }));
    x.strokeStyle = att ? '#141414' : '#17181a'; x.lineWidth = W * 0.007; rectR(x, m * 0.55, m * 0.55, W - 1.1 * m, H - 1.1 * m, W * 0.036); x.stroke();
    crasse(x, W, H, { seed, voile: 0.1, bas: 0.42, points: 150, traits: 26, coul: 5 });
  };
}
/** Dos d'affiche : aluminium brut laminé en long, voile terne, traces de doigts au bord, eau sale descendue des trous, boue au bas. */
const RAIES = [0, 1, 2].map((i) => { const n = hasard(i * 23 + 3); return Array.from({ length: 9 }, () => { const a = -0.5 + n() + (n() < 0.3 ? 1.4 : 0); return [12 * n(), 18 * n(), Math.cos(a), Math.sin(a), 0.8 + 3 * n()]; }); });
const dosAffiche = (i) => { const F = grossier((u, v) => fbm((i % 2 ? 1 - u : u) * 5.4 + i * 23, v * 8.1, 5)); return surface(`affiche-dos-${i}`, 0xb4b7b8, 400, (u, v) => {
  const x = (i % 2 ? 1 - u : u) * 12, y = v * 18, D = i * 23, lam = fbm(x * 9 + D, y * 0.25, 3), f = F(u, v), g = bruit(x * 26, y * 26), bord = Math.min(x, 12 - x, y, 18 - y);
  let l = 206 + 16 * (lam - 0.5) + 15 * (f - 0.5) + 5 * (g - 0.5), s = 0;
  for (const X of [0.5, 11.5]) { const d = 17.5 - y, w = 0.1 + 0.02 * d + 0.12 * fbm(y * 0.6, X + D, 2); if (d > 0) s = Math.max(s, 0.62 * rampe(w, w * 0.3, Math.abs(x - X - 0.25 * (fbm(y * 0.35 + X, D, 3) - 0.5) * d * 0.4)) * rampe(6 + 3 * (i + X) % 7, 0, d)); s = Math.max(s, 0.55 * rampe(0.36, 0.16, Math.hypot(x - X, d))); }
  s = Math.max(s, 0.62 * rampe(4, 0, y + 3 * (f - 0.5) + 1.2 * (g - 0.5)) * (0.5 + 0.7 * g), 0.75 * rampe(0.9, 0.96, bruit(x * 7 + D, y * 7)) * rampe(9, 0, y), 0.3 * rampe(1.1, 0, bord) * rampe(0.4, 0.6, f));
  // Éraflures : longues et rares, orientées par la pile d'affiches.
  let ray = 0; for (const [X0, Y0, co, si, L] of RAIES[i]) { const X = x - X0, Y = y - Y0, p = X * co + Y * si, q = Math.abs(-X * si + Y * co + 0.02 * p * p); if (q < 0.035) ray = Math.max(ray, rampe(0.035, 0.008, q) * rampe(L, L * 0.5, Math.abs(p))); }
  l += 34 * ray; return [l + (104 - l) * s, l + 1 + (99 - l) * s, l + 2 + (90 - l) * s, 0.5 + 0.1 * (lam - 0.5) - 0.1 * ray, 0.42 + 0.14 * f + 0.4 * s];
}, { metalness: 0.15, bumpScale: 0.5 }, null); };
/** Affiche d'aluminium de 12 × 18 po ; bas à y = 0. Un coin du bas est plié (coin : +1 droite, −1 gauche). */
export function affiche(i, o = new Lot()) {
  const id = AFFICHES[i], { w, h, e } = AFF, coin = i === 1 ? -1 : 1, c = [1.9, 1.3, 2.3][i];
  const m = imprime(`affiche-${id}`, i === 1 ? 0xe9bd18 : 0xe9e8e3, [1024, 1536], dessin(id, 81 + i * 7), { roughness: 0.42, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }), dos = M.alu, env = dosAffiche(i);
  /** Même contour vu de derrière : image à l'endroit pour qui passe derrière l'affiche. */
  const envers = (pts, tr) => face(pts.map(([a, b]) => [-a, b]).reverse(), tr.map(([a, b, r]) => [-a, b, r]), cadre).rotateY(Math.PI).translate(0, 0, -e / 2 - 0.008);
  const trous = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * (w / 2 - 0.5), b * (h / 2 - 0.5), 0.1]);
  const A = [coin * w / 2, -h / 2 + c], B = [coin * (w / 2 - c), -h / 2], tri = coin > 0 ? [B, [w / 2, -h / 2], A] : [A, [-w / 2, -h / 2], B];
  const base = coin > 0 ? [[-w / 2, -h / 2], B, A, [w / 2, h / 2], [-w / 2, h / 2]] : [B, [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], A];
  const rg = coin > 0 ? [0.5, 0, 0, 0.5, 0.5] : [0, 0.5, 0.5, 0.5, 0], cadre = [-w / 2, -h / 2, w, h], garde = trous.filter(([a, b]) => !(b < 0 && a * coin > 0));
  // Bord des deux images, entre elles et l'aluminium.
  const bords = (pts, M4 = new THREE.Matrix4()) => o.a(m, chant(pts, e / 2, e / 2 + 0.012, cadre).applyMatrix4(M4)).a(env, chant(pts, -e / 2 - 0.008, -e / 2, [w / 2, -h / 2, -w, h]).applyMatrix4(M4));
  o.dans([0, h / 2, 0], null, () => {
    o.a(dos, tole(arrondi(base, rg, 5), e, garde, 0.004)).a(m, face(arrondi(base, rg, 5), garde, cadre).translate(0, 0, e / 2 + 0.012)).a(env, envers(arrondi(base, rg, 5), garde)); bords(arrondi(base, rg, 5));
    const u = V(A[0] - B[0], A[1] - B[1], 0).normalize(), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0], q = new THREE.Matrix4().makeTranslation(...mid).multiply(new THREE.Matrix4().makeRotationAxis(u, coin * (24 + 9 * i) * RAD)).multiply(new THREE.Matrix4().makeTranslation(-mid[0], -mid[1], 0));
    const pt = arrondi(tri, [0, 0.5, 0], 5);
    const T = [trous.find(([a, b]) => b < 0 && a * coin > 0)];
    o.a(dos, tole(pt, e, T, 0.004).applyMatrix4(q)).a(m, face(pt, T, cadre).translate(0, 0, e / 2 + 0.012).applyMatrix4(q)).a(env, envers(pt, T).applyMatrix4(q)); bords(pt, q);
  });
  return o;
}
/** Affiche pendue au ruban par deux colliers passés dans ses trous du haut : elle prend la pente du ruban, chaque collier en serre
 *  les fronces. */
export function affichePendue(i, x) {
  const o = new Lot(), [a, b] = [-5.5, 5.5].map((d) => yRuban(x + d, CHARGES)), incl = (Math.atan2(b - a, 11) * 180) / Math.PI, yh = (a + b) / 2 - 1.95;
  o.dans([x, yh, 0.35], [0, 0, incl], () => { o.dans([0, -AFF.h, 0], [-1.2, [2.5, -3, 1.5][i], 0], () => affiche(i, o)); for (const s of [-1, 1]) collier(o, [s * 5.5, 2.86, -0.18], 3.36, 0.42, true); });
  return o.fin();
}
