// Poste de premiers soins et d'extincteur pendu au grillage de la cage, refait à neuf par Opus 5.6 d'après l'unique photo
// du poste installé (P01). Relevé des cotes : RELEVE.md. Repère de travail, en pouces : x depuis le bord gauche du cadre,
// y depuis le bas du cadre, z vers l'avant (0 = face avant de la tôle). Le bas du grillage est posé à y = 0.
import * as THREE from 'three';
import { Lot, M, NAV, PO, RAD, V, arc, arrondi, boite, crasse, cyl, face, hasard, hexa, imprime, lignes, matiere, plast, pose, poseur, rect, rectR, rond, salir, surface, texte, tole, tour, tuyau, bruit, fbm, rampe } from '../_racks/securite.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Photo du poste installé sur le grillage de la cage (P01) ; échelle tirée du ruban réfléchissant de 2 po et du cylindre de 4 1/4 po ; aucune cote écrite',
  usure: { vue: 'P01', options: { neuve: true, poussiere: 0.25, solY: -1.2 } },
};

// ------------------------------------------------------------------ cotes (po, estimées sur la photo)
const L = 34, H = 24, EP = 3 / 16;                          // cadre
const GX = -L / 2, GY = 3;                                   // origine du modèle
const G = { x0: 21.5, x1: 31.5, haut: 21.4, bas: 2.5, m0: 15.5, m1: 16.4, poin: 1.15 };   // panneau ajouré
const A = { x0: 3.5, x1: 19.5, y0: 1.5, p: 8, dos: 19, dev: 15.5, e: 0.25 };              // armoire
const EXT = { x: 26.5, y: 2.3, z: 2.35 };

const lot = (fn) => { const l = new Lot(); l.dans([GX, GY, 0], null, fn); return l.fin(); };
/** Tôle d'aluminium brute : laminage en long à peine visible, ternie, poussière grasse au bas, rares longues éraflures. Une image
 *  couvre le cadre entier : rien ne se répète. */
const RAIES = ((h) => Array.from({ length: 12 }, () => { const X = 36 * h(), Y = 3 + 24 * h(), a = (h() - 0.5) * 1.1; return [X, Y, Math.cos(a), Math.sin(a), 0.004 * (h() - 0.5), 1.2 + 6 * h() ** 2, 0.4 + 0.6 * h()]; }))(hasard(9));
const aluCadre = () => { const m = surface('zinc-cadre', 0xb9bcbd, 1024, (u, v) => {
  const x = ((u * 36 + 17) % 36 + 36) % 36, y = (v * 36) % 36, lam = 0.6 * fbm(x * 0.35, y * 7, 3) + 0.4 * bruit(x * 1.1, y * 17), f = fbm(x * 0.16 + 3, y * 0.16, 5), g = bruit(x * 13, y * 13);
  let l = 190 + 12 * (lam - 0.5) + 26 * (f - 0.5) + 5 * (g - 0.5), r = 0;
  for (const [X0, Y0, co, si, k, L, f0] of RAIES) { const X = x - X0, Y = y - Y0, p = X * co + Y * si, q = Math.abs(-X * si + Y * co + k * p * p); if (q < 0.045) r = Math.max(r, f0 * rampe(0.045, 0.012, q) * rampe(L, L * 0.4, Math.abs(p))); }
  const s = Math.min(0.7, 0.45 * rampe(9, 2.8, y + 5 * (f - 0.5)) * (0.55 + 0.6 * g) + 0.14 * rampe(0.5, 0.7, f) + 0.5 * rampe(0.95, 0.985, bruit(x * 6.1, y * 6.1)) * rampe(16, 4, y)); l += 30 * r;
  return [l + (112 - l) * s, l + 1 + (107 - l) * s, l + 2 + (98 - l) * s, 0.5 + 0.08 * (lam - 0.5) - 0.12 * r, 0.42 + 0.12 * f + 0.4 * s];
}, { metalness: 0.32, bumpScale: 0.4 }); m.userData.tuile = 36; return m; };

// ------------------------------------------------------------------ cadre et ruban

function cadre() {
  const { x0, x1, haut, bas, m0, m1, poin } = G, xc = (x0 + x1) / 2, r = 0.35, vides = [];
  for (const s of [-1, 1]) {
    const X = (d) => xc + s * d, w = 5, xi = poin, h = haut - m1, l = Math.hypot(w - xi, h), dx = 0.42 * l / h, dy = 0.42 * l / (w - xi);
    vides.push(arrondi([[X(w), haut], [X(xi + dx), haut], [X(w), m1 + dy]], r));
    vides.push(arrondi([[X(xi), m1], [X(xi), haut - dy], [X(w - dx), m1]], r));
  }
  const w = x1 - x0, h = m0 - bas, l = Math.hypot(w, h), dx = 0.5 * l / h, dy = 0.5 * l / w, yc = (m0 + bas) / 2;
  vides.push(arrondi([[x0 + dx, m0], [x1 - dx, m0], [xc, yc + dy]], r), arrondi([[x0 + dx, bas], [x1 - dx, bas], [xc, yc - dy]], r),
    arrondi([[x0, m0 - dy], [x0, bas + dy], [xc - dx, yc]], r), arrondi([[x1, m0 - dy], [x1, bas + dy], [xc + dx, yc]], r));
  return lot((o) => {
    o.a(aluCadre(), tole(arrondi(rect(L, H, 0, L / 2, H / 2), 0.25), EP, vides, 0.02), [0, 0, -EP / 2]);
    // Trois languettes repliées par-dessus le fil du grillage : visibles sur la photo au bord du haut.
    for (const x of [10.7, 22.9, 33]) {
      const c = [[0, 0], [0, 0.42], [-0.12, 0.55], [-0.55, 0.55], [-0.66, 0.42], [-0.66, -0.55], [-0.56, -0.55], [-0.56, 0.36], [-0.5, 0.43], [-0.17, 0.43], [-0.11, 0.36], [-0.11, 0]];
      o.a(aluCadre(), tole(c, 1.3, [], 0.015), [x, H, 0], [0, -90, 0], [1, 1, 1]);
    }
  });
}

/** Pellicule réfléchissante : petits alvéoles en quinconce sous un vernis, poussière et rayures. */
function pellicule(rouge) {
  const nom = `ruban-reflechissant-${rouge ? 'rouge' : 'blanc'}`;
  return surface(nom, rouge ? 0xb01420 : 0xc4ccd2, 512, (u, v) => {
    const n = 24, b = v * n, k = Math.floor(b), a = u * 16 + (k % 2) * 0.5, fa = a - Math.floor(a), fb = b - k;
    const joint = Math.min(rampe(0, 0.13, Math.min(fa, 1 - fa)), rampe(0, 0.2, Math.min(fb, 1 - fb))), h = bruit(Math.floor(a) * 7.3 + 0.5, k * 5.1 + 0.5);
    const sale = 0.22 * rampe(0.45, 0.85, fbm(u * 5, v * 5, 5)) + 0.4 * rampe(0.9, 0.97, bruit(u * 130, v * 130)) * rampe(0.4, 0.6, fbm(u * 4 + 9, v * 4));
    const c = rouge ? [172 + 20 * h - 22 * (1 - joint), 14 + 10 * h, 26 + 8 * h] : [178 + 34 * h - 6 * joint, 188 + 32 * h - 6 * joint, 196 + 30 * h - 6 * joint];
    if (!rouge && joint < 0.5) { c[0] += 34; c[1] += 32; c[2] += 30; }
    return [c[0] + (128 - c[0]) * sale, c[1] + (124 - c[1]) * sale, c[2] + (118 - c[2]) * sale, 0.5, 0.36 + 0.4 * sale];
  }, { metalness: 0.12, bumpScale: 0 });
}
function ruban() {
  return lot((o) => {
    let k = 0;
    // Tronçon de a à b, bouts coupés un peu en biais ; vert : montant, sinon longueur.
    const t = (rouge, a, b, c, vert) => {
      const h = hasard(++k * 31), d = () => (h() - 0.5) * 0.14, p = [[a, -1], [b, -1], [b + d(), 1], [a + d(), 1]].map(([u, v]) => (vert ? [c + v, u] : [u, c + v]));
      const g = face(vert ? p.reverse() : p), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) uv.setXY(i, (vert ? P.getY(i) : P.getX(i)) / 3 + k * 0.37, (vert ? P.getX(i) : P.getY(i)) / 3);
      o.a(pellicule(rouge), g, [0, 0, 0.012]);
    };
    const b = 1.05, d = H - 1.05;
    [[0, 0.08, 6.5], [1, 6.5, 18.4], [0, 18.4, 25.2], [1, 25.2, L - 2.08]].forEach(([r, x, y]) => t(r, x, y, d));
    [[1, H - 5, H - 0.05], [0, H - 10.9, H - 5], [1, 4.8, H - 10.9], [0, 0.05, 4.8]].forEach(([r, x, y]) => t(r, x, y, L - b, 1));
    [[0, 0.08, 1.4], [1, 1.4, 9.5], [0, 9.5, 14], [1, 14, 18.8], [0, 18.8, 27.4]].forEach(([r, x, y]) => t(r, x, y, b));
    t(1, 27.4, L - 2.08, b);
    [[1, 2.05, 10.6], [0, 10.6, 16.6], [1, 16.6, H - 2.05]].forEach(([r, x, y]) => t(r, x, y, b, 1));
  });
}

// ------------------------------------------------------------------ armoire

const melange = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const BLANC = [212, 219, 225];    // blanc froid : la lumière du visualiseur le réchauffe
const pvc = () => { const m = surface('panneau-pvc', 0xdfe4e8, 1024, (u, v) => {
  // Caisson de plastique blanc : à peine sali, points de boue plus nombreux en bas, gris de frottement au pied (photo).
  const y = v * 24, f = fbm(u * 5, v * 5, 5), g = bruit(u * 210, v * 210), pt = rampe(0.95, 0.99, bruit(u * 130 + 5, v * 130)) * rampe(0.5, 0.7, fbm(u * 7 + 3, v * 7)) * rampe(14, 2, y);
  const t = Math.min(0.85, 0.1 * rampe(0.45, 0.75, f) + 0.6 * pt + 0.5 * rampe(3.4, 1.5, y + 1.6 * (f - 0.5)) * (0.4 + 0.8 * g));
  return [...melange(BLANC, [108, 103, 94], t), 0.5, 0.4 + 0.35 * t];
}, { bumpScale: 0 }); m.userData.tuile = 24; return m; };
/** Toit, image du panneau entier (20 × 12,5 po ; v = 1 devant) : coulures et griffure au coin gauche du devant, coups isolés,
 *  gris de frottement où la main le prend ; dessus de la feuille seulement. */
const GRIFFES = ((h) => Array.from({ length: 14 }, (_, k) => { const X = k ? 20 * h() : 3.75, Y = k ? 12.5 * h() : 11.6, a = k ? 6.3 * h() : 1; return [X, Y, Math.cos(a), Math.sin(a), k ? 0.12 + 0.3 * h() * h() : 0.75, k ? 0.4 : 0.7]; }))(hasard(77));
const ECLATS = ((h) => Array.from({ length: 16 }, () => [20 * h(), 12.5 * h(), 0.02 + 0.035 * h() ** 2, 0.5 + 1.6 * h()]))(hasard(78));
const pvcToit = () => surface('toit-pvc', 0xe2e6e9, 1024, (u, v) => {
  const x = u * 20, y = v * 12.5, f = fbm(x * 0.35, y * 0.35, 5), g = bruit(x * 11, y * 11), bal = fbm(x * 0.22 + 4, y * 1.5, 4);
  let c = melange([199, 206, 213], [166, 170, 172], 0.14 * rampe(0.35, 0.8, f) + 0.12 * rampe(0.45, 0.8, bal) + 0.05 * g);
  // Deux coulures brunes nées un peu au-dessus du bord, de largeur inégale.
  let t = 0; for (const [X, l, w, k] of [[1.25, 1.75, 0.05, 0.75], [1.62, 1.35, 0.028, 0.5], [2.9, 0.7, 0.02, 0.35]]) { const d = 12.5 - y; if (d > l || Math.abs(x - X) > 0.6) continue; const X1 = X + 0.16 * (fbm(d * 1.1, X * 9, 3) - 0.5) + 0.03 * d; t = Math.max(t, k * rampe(w * (1.5 + fbm(d * 3, X, 2)), w * 0.3, Math.abs(x - X1)) * rampe(l, l * 0.45, d) * (0.45 + 0.7 * bruit(d * 5, X))); }
  t = Math.max(t, 0.5 * rampe(0.35, 0, 12.5 - y + 0.25 * (f - 0.5)) * rampe(8, 1, x), 0.22 * rampe(0.3, 0, 12.5 - y) * g);
  c = melange(c, [104, 86, 58], t);
  // Griffure courbe à côté, éraflures courtes, petits éclats sombres, deux points de peinture rouge.
  let r = 0; for (const [X0, Y0, co, si, L, f0] of GRIFFES) { const X = x - X0, Y = y - Y0, p = X * co + Y * si, q = Math.abs(-X * si + Y * co - 0.12 * p * p); if (q < 0.03) r = Math.max(r, f0 * rampe(0.03, 0.008, q) * rampe(L, L * 0.6, Math.abs(p))); }
  for (const [X0, Y0, s, e] of ECLATS) { const X = x - X0, Y = y - Y0; if (Math.abs(X) < 0.15 && Math.abs(Y) < 0.3) r = Math.max(r, 0.75 * rampe(s, s * 0.5, Math.hypot(X, Y * e) + 0.05 * (bruit(x * 24, y * 24) - 0.4))); }
  c = melange(c, [74, 70, 62], r);
  for (const [X, Y] of [[11.7, 11.3], [7.1, 12.3]]) if (Math.abs(x - X) < 0.2 && Math.abs(y - Y) < 0.2) c = melange(c, [140, 44, 40], 0.8 * rampe(0.06, 0.03, Math.hypot(x - X, (y - Y) * 0.7) + 0.08 * (bruit(x * 20, y * 20) - 0.4)));
  return [...c, 0.5 - 0.1 * r, 0.4 + 0.3 * t + 0.08 * f];
}, { bumpScale: 0 });
/** Chant scié du toit : jauni, noirci par endroits où les doigts et l'eau passent. u = 20 po. */
const chantToit = () => surface('toit-chant', 0xc9c2ab, 512, (u, v) => {
  const x = u * 20, y = v * 20, f = 0.5 * fbm(x * 0.7, y * 1.5 + 3, 4) + 0.5 * fbm(x * 3, y * 4, 3), g = bruit(x * 14, y * 14), s = Math.min(0.8, 0.5 * rampe(0.42, 0.68, f) * (0.5 + 0.7 * g) + 0.6 * rampe(4, 0.2, x) * (0.4 + 0.6 * g));
  return [...melange([212, 208, 192], [92, 78, 56], s), 0.4 + 0.3 * g, 0.75];
}, { bumpScale: 0.6 });

function caisson() {
  const { x0, x1, y0, p, dos, dev, e } = A, m = pvc(), w = x1 - x0;
  return lot((o) => {
    o.a(m, boite(w, dos, e, 0.03), [(x0 + x1) / 2, y0 + dos / 2, e / 2]);
    o.a(m, boite(w, e, p - 0.02, 0.03), [(x0 + x1) / 2, y0 + e / 2, p / 2]);
    for (const x of [x0 + e / 2, x1 - e / 2]) o.a(m, tole([[-p, 0], [0, 0], [0, dos], [-p, dev]], e, [], 0.02), [x, y0, 0], [0, 90, 0]);
    // Filets de colle aux angles du fond, et dépôt de boue au bas de l'arête avant (photo).
    const colle = plast('colle-joint', 0xb9b5a6, 0.6);
    o.a(colle, tuyau([[x0 + e, y0 + e, e], [x1 - e, y0 + e, e]], 0.07, { seg: 2, radial: 6 })).a(colle, tuyau([[x1 - e, y0 + e, e], [x1 - e, y0 + e, p - 0.2]], 0.07, { seg: 2, radial: 6 })).a(colle, tuyau([[x0 + e, y0 + e, e], [x0 + e, y0 + e, p - 0.2]], 0.07, { seg: 2, radial: 6 }));
  });
}
function toit() {
  const { x0, x1, y0, p, dos, dev } = A, a = Math.atan2(dos - dev, p) / RAD, c = Math.cos(a * RAD), s = Math.sin(a * RAD), l = 12.5, e = 0.375;
  return lot((o) => {
    // La sous-face passe par les hauts du dos et du devant ; débord de 3 po devant, un rien derrière.
    const zc = l / 2 * c - 0.02, yc = y0 + dos - zc * Math.tan(a * RAD) + e / 2 / c;
    // Dessus et dessous d'un côté, chants de l'autre, chacun avec son image.
    const g = boite(20, e, l, 0.05), p = g.attributes.position, n = g.attributes.normal, tri = [[], []];
    for (let i = 0; i < p.count; i += 3) tri[Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) > 1.8 ? 0 : 1].push(i, i + 1, i + 2);
    [pvcToit(), chantToit()].forEach((m, k) => {
      const G = new THREE.BufferGeometry(), I = tri[k], uv = []; for (const q of ['position', 'normal']) G.setAttribute(q, new THREE.Float32BufferAttribute(I.flatMap((i) => [g.attributes[q].getX(i), g.attributes[q].getY(i), g.attributes[q].getZ(i)]), 3));
      for (const i of I) { const X = p.getX(i) / 20 + 0.5, Z = p.getZ(i) / l + 0.5; uv.push(...(k ? [Math.abs(n.getX(i)) > 0.7 ? 0.62 * (1 - Z) : X, p.getY(i) / 20 + 0.1] : [X, Z])); }
      G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.a(m, G, [(x0 + x1) / 2, yc, zc + e / 2 * s], [a, 0, 0]);
    });
  });
}
function facade() {
  const { x0, x1, y0, p, dev } = A, t = 0.19, w = x1 - x0, xc = (x0 + x1) / 2;
  const verre = matiere('plexi-facade', { color: 0xeaf0f4, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.12, transparent: true, opacity: 0.3, depthWrite: false });
  const chant = matiere('plexi-chant', { color: 0xdfe6e4, roughness: 0.25, transparent: true, opacity: 0.7, depthWrite: false });
  // Voile de saleté : bas de la vitre et frottements (image à transparence).
  const voile = matiere('plexi-sale', { color: 0x8f8a80, roughness: 0.8, transparent: true, opacity: NAV ? 1 : 0.02, depthWrite: false }, null, null, () => {
    const c = document.createElement('canvas'); c.width = c.height = 512; crasse(c.getContext('2d'), 512, 512, { seed: 23, voile: 0.12, bas: 0.42, points: 90, traits: 34, coul: 2, teinte: [150, 147, 140] });
    const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return { map: q };
  });
  return lot((o) => {
    const y = y0 + dev / 2, c = rect(w, dev, 0.06);
    o.a(verre, face(c), [xc, y, p + t]);
    const q = (a, b, ww, hh) => o.a(chant, boite(ww, hh, t, 0.03, 1), [a, b, p + t / 2]);
    q(x0 + 0.05, y, 0.1, dev); q(x1 - 0.05, y, 0.1, dev); q(xc, y0 + 0.05, w - 0.2, 0.1); q(xc, y0 + dev - 0.05, w - 0.2, 0.1);
    o.a(voile, face(c), [xc, y, p + t + 0.012]);
    // Croix d'un seul morceau de vinyle, posée un peu de travers.
    const a = 4.5, b = 1.5, croix = [[-a, -b], [-b, -b], [-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b]];
    const vinyle = matiere('vinyle-croix', { color: 0xd8120f, roughness: 0.42 }, 'plastic', { fine: 0.01, tint: 0.05 });
    o.a(vinyle, tole(croix, 0.03, [], 0.004), [xc + 0.45, y - 0.55, p + t + 0.035], [0, 0, 1.2]);
  });
}

/** Étiquette d'inventaire : code matriciel de fantaisie (illisible) et champ de numéro laissé en lignes. */
function etiquetteQR(w, h, s) {
  const m = imprime(`etiquette-qr-${s}`, 0xeceeea, [512, Math.round(512 * h / w)], (x, W, Hh) => {
    x.fillStyle = '#f3f3ef'; x.fillRect(0, 0, W, Hh);
    const q = Math.min(Hh * 0.72, W * 0.3), X = W - q - Hh * 0.12, Y = Hh * 0.12, n = 17, c = q / n, r = hasard(s); x.fillStyle = '#161616';
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (r() < 0.48) x.fillRect(X + i * c, Y + j * c, c + 0.4, c + 0.4);
    for (const [i, j] of [[0, 0], [n - 5, 0], [0, n - 5]]) { x.fillStyle = '#f3f3ef'; x.fillRect(X + i * c - c / 2, Y + j * c - c / 2, 6 * c, 6 * c); x.fillStyle = '#161616'; x.fillRect(X + i * c, Y + j * c, 5 * c, 5 * c); x.fillStyle = '#f3f3ef'; x.fillRect(X + (i + 1) * c, Y + (j + 1) * c, 3 * c, 3 * c); x.fillStyle = '#161616'; x.fillRect(X + (i + 1.6) * c, Y + (j + 1.6) * c, 1.8 * c, 1.8 * c); }
    texte(x, "N° D'ÉQUIPEMENT", W * 0.33, Hh * 0.24, Hh * 0.13, W * 0.5, { couleur: '#222' });
    lignes(x, W * 0.1, Hh * 0.46, W * 0.46, 1, 9, Hh * 0.16, '#222', s); lignes(x, W * 0.08, Hh * 0.76, W * 0.5, 2, Hh * 0.1, Hh * 0.045, '#333', s + 1);
    crasse(x, W, Hh, { seed: s, voile: 0.1, bas: 0.12, points: 14, traits: 4, coul: 0 });
  }, { roughness: 0.55 });
  const l = new Lot(); l.a(m, face(rect(w, h, 0.09)), [0, 0, 0]); return l;
}

// ------------------------------------------------------------------ contenu

/** Repère 6 : trousse de plastique blanc, debout sur son petit côté ; centrée, face vers +Z. Exportée (lot de sécurité). */
export function trousse() {
  const o = new Lot(), w = 9.5, h = 13.5, d = 3.5, r = 1.1, m = plast('trousse-plastique', 0xe9e9e4, 0.38), c = (k, rr = r) => rect(w - 2 * k, h - 2 * k, rr - k * 0.8);
  // Coque arrière et couvercle à dépouille, lèvres de fermeture qui débordent, joint creux entre les deux.
  const coque = (z0, z1, s) => { const g = tole(c(0.1), z1 - z0, [], 0.34, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = ((p.getZ(i) * s) / (z1 - z0) + 0.5) * 0.02; p.setX(i, p.getX(i) * (1 - k)); p.setY(i, p.getY(i) * (1 - k)); } return g; };
  o.a(m, coque(-d / 2, 0.55, -1), [0, 0, (-d / 2 + 0.55) / 2]).a(m, coque(0.5, d / 2, 1), [0, 0, (0.5 + d / 2) / 2]);
  o.a(m, tole(c(-0.06), 0.17, [], 0.05, 2), [0, 0, 0.4]).a(m, tole(c(-0.06), 0.17, [], 0.05, 2), [0, 0, 0.62]).a(M.creux, tole(c(0.02), 0.08), [0, 0, 0.51]);
  // Panneau en relief du couvercle.
  o.a(m, tole(rect(w - 2.2, h - 2.4, 0.9), 0.12, [], 0.05, 2), [0, 0, d / 2 + 0.01]);
  // Charnières moulées à droite : trois groupes de jointures ; axe.
  for (const y of [-4.3, 0, 4.3]) { for (let k = -2; k <= 2; k++) o.a(m, boite(0.42, 0.36, 0.5, 0.1), [w / 2 + 0.12, y + k * 0.46, 0.5 + (k % 2 ? 0.05 : -0.05)]); o.a(m, tuyau([[w / 2 + 0.2, y - 1.1, 0.5], [w / 2 + 0.2, y + 1.1, 0.5]], 0.12, { seg: 1, radial: 10 })); }
  // Deux fermoirs rouges à gauche, poignée repliée entre les deux.
  const rg = plast('fermoir-rouge', 0xc0202c, 0.4);
  for (const y of [-3.6, 3.6]) o.a(rg, tole(arrondi([[-0.5, -0.62], [0.42, -0.62], [0.42, 0.62], [-0.5, 0.62]], 0.16), 0.24, [], 0.07, 2), [-w / 2 - 0.16, y, 0.5], [0, 90, 0]).a(rg, boite(0.12, 0.9, 0.18, 0.05), [-w / 2 - 0.32, y, 0.86]);
  o.a(m, tuyau([[-w / 2, -1.9, 0], [-w / 2 - 0.5, -1.7, 0], [-w / 2 - 0.62, -1, 0], [-w / 2 - 0.62, 1, 0], [-w / 2 - 0.5, 1.7, 0], [-w / 2, 1.9, 0]], 0.17, { seg: 30, plat: 1.8 }));
  const lw = w - 2.6, lh = h - 2.8;
  o.a(imprime('trousse-etiquette', 0xdadde0, [768, Math.round(768 * lh / lw)], (x, W, Hh) => {
    x.fillStyle = '#dfe2e4'; x.fillRect(0, 0, W, Hh);
    const g = x.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(190,198,206,.35)'); g.addColorStop(1, 'rgba(255,255,255,.4)'); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
    // Inscription lue de bas en haut, à gauche ; pastille rouge en haut à droite ; petite croix au centre.
    x.save(); x.translate(W * 0.17, Hh / 2); x.rotate(-Math.PI / 2); texte(x, 'Trousse de premiers soins', 0, 0, W * 0.072, Hh * 0.86, { couleur: '#33373b', gras: '600' }); x.restore();
    x.fillStyle = '#c33544'; x.beginPath(); x.arc(W * 0.82, Hh * 0.1, W * 0.13, 0, 7); x.fill();
    texte(x, '+', W * 0.82, Hh * 0.1, W * 0.13, W, { couleur: '#fff' });
    x.fillStyle = '#b21f2d'; x.fillRect(W * 0.47, Hh * 0.41, W * 0.09, Hh * 0.18); x.fillRect(W * 0.515 - Hh * 0.09, Hh * 0.5 - W * 0.045, Hh * 0.18, W * 0.09);
    x.save(); x.translate(W * 0.8, Hh * 0.5); x.rotate(-Math.PI / 2); lignes(x, -Hh * 0.32, 0, Hh * 0.62, 5, W * 0.035, W * 0.014, '#4a4f55', 5); x.restore();
    crasse(x, W, Hh, { seed: 5, voile: 0.06, bas: 0.08, points: 20, traits: 10, coul: 0 });
  }, { roughness: 0.35 }), face(rect(lw, lh, 0.7)), [0, 0, d / 2 + 0.076]);
  return o.fin();
}

/** Repère 7 : bouteille de rince-œil translucide, bouchon vert foncé ; posée à y = 0. */
function flacon(vert) {
  const o = new Lot(), r = 1.3, p = matiere('flacon-pehd', { color: 0xc9d8cd, roughness: 0.3, transparent: true, opacity: 0.82 }, 'plastic', { fine: 0.02 });
  o.a(p, tour([[0, 0.12], [r - 0.35, 0.08], [r - 0.25, 0], [r - 0.06, 0.08], [r, 0.28], [r, 5.5], [r - 0.05, 5.8], [r - 0.2, 6.15], [r - 0.5, 6.45], [0.72, 6.62], [0.72, 6.8], [0, 6.8]], 40, 0.9));
  const v = plast('bouchon-vert', 0x1d4a40, 0.42);
  // Œillère : bouchon large à capuchon bombé, un côté plat, cannelures de préhension.
  o.a(v, tour([[0, 6.7], [0.95, 6.7], [1.0, 6.76], [1.0, 7.5], [0.92, 8.15], [0.72, 8.5], [0.4, 8.62], [0, 8.65]], 56, 0.9));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI; o.a(v, boite(0.05, 0.62, 0.09, 0.02, 1), [1.0 * Math.cos(a), 7.12, 1.0 * Math.sin(a)], [0, -a / RAD, 0]); }
  const g = new THREE.CylinderGeometry(r + 0.012, r + 0.012, 4.1, 40, 1, true, -1.9, 3.8);
  o.a(imprime('flacon-etiquette', 0x2c8f66, [1024, 880], (x, W, Hh) => {
    x.fillStyle = '#23875c'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#e9efe9'; x.fillRect(0, 0, W * 0.3, Hh * 0.2);
    const cx = W * 0.5; x.fillStyle = '#fff'; x.fillRect(cx - 22, 50, 44, 140); x.fillRect(cx - 70, 98, 140, 44);
    texte(x, 'RINCE-ŒIL', cx, 262, 62, W * 0.36, { couleur: '#fff' }); texte(x, 'Solution stérile', cx, 334, 34, W * 0.34, { couleur: '#fff', gras: '500' });
    rectR(x, cx - 130, 390, 260, 300, 18); x.fillStyle = '#eef3ee'; x.fill();
    x.strokeStyle = '#23875c'; x.lineWidth = 12; x.beginPath(); x.moveTo(cx - 95, 540); x.quadraticCurveTo(cx, 440, cx + 95, 540); x.quadraticCurveTo(cx, 640, cx - 95, 540); x.stroke(); x.fillStyle = '#23875c'; x.beginPath(); x.arc(cx, 540, 32, 0, 7); x.fill();
    lignes(x, W * 0.06, 230, W * 0.2, 16, 36, 11, '#e4efe8', 8); lignes(x, W * 0.74, 130, W * 0.2, 19, 36, 11, '#e4efe8', 9);
    lignes(x, cx - 120, 730, 240, 2, 40, 16, '#fff', 4); crasse(x, W, Hh, { seed: vert, voile: 0.08, bas: 0.1, points: 20, traits: 6, coul: 1 });
  }, { roughness: 0.4, side: THREE.DoubleSide }), g, [0, 3.3, 0]);
  return o.fin();
}

// ------------------------------------------------------------------ extincteur

const flamme = (x, cx, cy, s, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - s); x.bezierCurveTo(cx + s * 0.2, cy - s * 0.4, cx + s * 0.8, cy, cx + s * 0.5, cy + s * 0.6); x.bezierCurveTo(cx + s * 0.3, cy + s, cx - s * 0.3, cy + s, cx - s * 0.5, cy + s * 0.6); x.bezierCurveTo(cx - s * 0.75, cy + s * 0.1, cx - s * 0.2, cy - s * 0.1, cx, cy - s); x.fill(); };
function bonhomme(x, a, b, s, geste) {
  x.save(); x.translate(a, b); x.strokeStyle = x.fillStyle = '#151515'; x.lineWidth = s * 0.13; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.arc(s * 0.1, -s * 0.82, s * 0.14, 0, 7); x.fill();
  const l = (...p) => { x.beginPath(); p.forEach(([u, v], i) => (i ? x.lineTo(u * s, v * s) : x.moveTo(u * s, v * s))); x.stroke(); };
  l([0.06, -0.6], [-0.08, -0.1]); l([-0.08, -0.1], [0.14, 0.18], [0.1, 0.55]); l([-0.08, -0.1], [-0.2, 0.22], [-0.38, 0.55]); l([0.04, -0.52], [-0.28, -0.35], [-0.5, geste === 3 ? -0.3 : -0.42]);
  x.fillStyle = '#c5161c'; rectR(x, -s * 0.72, -s * 0.46, s * 0.2, s * 0.46, s * 0.07); x.fill();
  x.restore();
}
/** Développé de l'étiquette : tour complet du cylindre ; milieu de l'image = devant. */
function dessinEtiquette(x, W, Hh) {
  x.fillStyle = '#f2f2ec'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#efd60f'; x.fillRect(0, 0, W, Hh * 0.022); x.fillRect(0, Hh * 0.965, W, Hh * 0.035);
  const cx = W * 0.56, lw = W * 0.36, x0 = cx - lw / 2, e = W * 0.007;
  // Cadre jaune du mode d'emploi, puis bandeau des classes de feu.
  x.fillStyle = '#efd60f'; x.fillRect(x0 - e, 0, lw + 2 * e, Hh); x.fillStyle = '#f7f7f3'; x.fillRect(x0 + e, Hh * 0.115, lw - 2 * e, Hh * 0.545); x.fillRect(x0 + e, Hh * 0.69, lw - 2 * e, Hh * 0.26);
  texte(x, 'INSTRUCTIONS', cx, Hh * 0.062, Hh * 0.066, lw * 0.9, { couleur: '#101010' });
  const pas = [['1', 'TIREZ', 'LA GOUPILLE'], ['2', 'VISEZ LA BASE', 'DES FLAMMES'], ['3', 'SERREZ LA POIGNÉE', 'ET BALAYEZ']];
  pas.forEach(([n, a, b], i) => {
    const y = Hh * (0.2 + i * 0.178), s = Hh * 0.062;
    x.fillStyle = '#c5161c'; x.beginPath(); x.arc(x0 + lw * 0.09, y, s * 0.6, 0, 7); x.fill(); texte(x, n, x0 + lw * 0.09, y, s * 0.72, s, { couleur: '#fff' });
    texte(x, a, x0 + lw * 0.17, y - s * 0.42, s * 0.5, lw * 0.4, { align: 'left' }); texte(x, b, x0 + lw * 0.17, y + s * 0.42, s * 0.5, lw * 0.4, { align: 'left' });
    bonhomme(x, x0 + lw * 0.88, y + s * 0.15, s * 1.5, i); if (i) { flamme(x, x0 + lw * 0.64, y + s * 0.45, s * 0.6, '#d8301a'); flamme(x, x0 + lw * 0.64, y + s * 0.62, s * 0.3, '#f2b21c'); }
    if (i < 2) { x.fillStyle = '#c9c9c2'; x.fillRect(x0 + lw * 0.05, y + Hh * 0.088, lw * 0.9, 3); }
  });
  ['A', 'B', 'C'].forEach((c, i) => { const a = x0 + lw * (0.2 + i * 0.3), b = Hh * 0.79, s = Hh * 0.066; x.fillStyle = '#17181a'; rectR(x, a - s, b - s, 2 * s, 2 * s, s * 0.2); x.fill(); texte(x, c, a, b, s * 1.15, s * 2, { couleur: '#fff' }); });
  texte(x, 'POUDRE   •   5 lb', cx, Hh * 0.91, Hh * 0.036, lw * 0.8);
  // Colonnes de petits caractères, de part et d'autre et au dos.
  for (const [a, w, s] of [[W * 0.03, W * 0.13, 11], [W * 0.19, W * 0.16, 12], [W * 0.77, W * 0.19, 13]]) { texte(x, s === 12 ? 'MISE EN GARDE' : s === 11 ? 'ENTRETIEN' : 'INSPECTION MENSUELLE', a + w / 2, Hh * 0.075, Hh * 0.036, w); lignes(x, a, Hh * 0.13, w, 32, Hh * 0.0245, Hh * 0.008, '#3c3d40', s); }
  crasse(x, W, Hh, { seed: 9, voile: 0.08, bas: 0.1, points: 130, traits: 16, coul: 3 });
}
const rougeCyl = () => surface('peinture-cylindre', 0xb80e17, 1024, (u, v) => {
  // Émail rouge : éclaboussures de poussière de roc, voile au bas et sur l'épaule, petits coups.
  const f = fbm(u * 9, v * 7, 5), g = bruit(u * 170, v * 150), pt = rampe(0.87, 0.95, bruit(u * 110 + 7, v * 100)) * rampe(0.42, 0.6, fbm(u * 6 + 3, v * 5 + 1)) ;
  const s = Math.min(0.75, 0.38 * rampe(0.3, 0, v) * rampe(0.3, 0.65, f) + 0.5 * rampe(0.78, 0.95, v) * rampe(0.35, 0.7, f) + 0.5 * pt + 0.05 * g);
  return [172 + (150 - 172) * s, 11 + (140 - 11) * s, 22 + (130 - 22) * s, 0.5, 0.2 + 0.6 * s];
}, { clearcoat: 0.5, clearcoatRoughness: 0.18, bumpScale: 0 });

/** Buse : pied et inclinaison (degrés) ; bornes du boyau : bout de la douille du robinet et haut de la buse, axe sortant. */
const BUSE = { p: [-2.68, 5.5, 0.35], r: 1, l: 1.7 };
export function bornesBoyau() {
  const s = Math.sin(BUSE.r * RAD), c = Math.cos(BUSE.r * RAD);
  return [{ p: [-1.98, 13.1, 0], d: [-1, 0, 0] }, { p: [BUSE.p[0] - s * BUSE.l, BUSE.p[1] + c * BUSE.l, BUSE.p[2]], d: [-s, c, 0] }];
}
/** Repère 8 : extincteur à poudre de 5 lb, debout, bas à y = 0, manomètre vers +Z. Exporté (lot de sécurité). */
export function extincteur() {
  const o = new Lot(), R = 2.125, n = M.noirAlu, c = tour([[0, 0.34], [1.35, 0.3], [1.75, 0.04], [1.9, 0], [2.02, 0.05], [R, 0.24], [R, 9.7], [2.09, 10.2], [1.97, 10.7], [1.74, 11.15], [1.42, 11.5], [1.04, 11.74], [0.78, 11.84], [0.72, 11.9], [0.72, 12.15], [0, 12.15]], 64, 0.7);
  o.a(rougeCyl(), c);
  // Cordon de soudure du culot.
  o.a(M.rouge, tuyau(arc(0, 0, R - 0.02, 0, 360, 64).slice(0, -1).map(([a, b]) => [a, 0.42, b]), 0.045, { ferme: true, brut: true, radial: 6 }));
  const e = new THREE.CylinderGeometry(R + 0.02, R + 0.02, 5.6, 72, 1, true, 0.12 - 0.56 * 2 * Math.PI, 2 * Math.PI);
  o.a(imprime('extincteur-etiquette', 0xeeeee8, [2048, 860], dessinEtiquette, { roughness: 0.34 }), e, [0, 5.75, 0]);
  // Écusson neutre au bas du cylindre.
  const q = new THREE.CylinderGeometry(R + 0.02, R + 0.02, 1.5, 10, 1, true, 0.05, 0.52);
  o.a(imprime('extincteur-ecusson', 0xe7e6e0, [256, 340], (x, W, Hh) => { x.fillStyle = '#f0f0ea'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#17181a'; x.fillRect(W * 0.12, Hh * 0.08, W * 0.76, Hh * 0.52); flamme(x, W / 2, Hh * 0.36, Hh * 0.2, '#d01f1a'); flamme(x, W / 2, Hh * 0.43, Hh * 0.09, '#f3f3ee'); texte(x, 'EXTINCTEUR', W / 2, Hh * 0.71, Hh * 0.075, W * 0.8); texte(x, 'À POUDRE', W / 2, Hh * 0.84, Hh * 0.075, W * 0.7); crasse(x, W, Hh, { seed: 3, points: 25, coul: 0 }); }), q, [0, 1.55, 0]);
  // Robinet : écrou de col, corps, bossage du manomètre, bossage de sortie.
  o.a(M.alu, tour([[0, 11.95], [0.86, 11.95], [0.9, 12], [0.9, 12.2], [0.8, 12.28], [0, 12.28]], 32));
  o.a(n, tour([[0, 12.2], [0.64, 12.2], [0.66, 12.6], [0.56, 12.78], [0.56, 13.6], [0.44, 13.75], [0, 13.75]], 28)).a(n, boite(1.35, 0.8, 0.86, 0.14, 3), [0.02, 13.1, 0]).a(n, cyl(0.36, 0.75, 20), [0, 13.0, 0.5], [90, 0, 0]);
  // Manomètre : boîtier chromé, cadran rouge à zone verte, aiguille, verre bombé.
  o.dans([0.05, 13.0, 0.86], [0, 0, 0], () => {
    o.a(M.chrome, tour([[0, 0], [0.6, 0], [0.68, 0.06], [0.68, 0.3], [0.62, 0.36], [0.57, 0.34], [0.57, 0.24], [0, 0.24]], 40), [0, 0, 0], [90, 0, 0]);
    o.a(imprime('extincteur-cadran', 0xb32420, [256, 256], (x, W) => {
      const k = W / 2; x.fillStyle = '#bf1f1c'; x.fillRect(0, 0, W, W); x.lineWidth = 44; x.strokeStyle = '#1f9a4b'; x.beginPath(); x.arc(k, k, 82, -2.05, -1.09); x.stroke(); x.fillStyle = '#efece4'; x.beginPath(); x.arc(k, k, 56, 0, 7); x.fill();
      texte(x, '195', k, k + 22, 24, 60); texte(x, 'lb/po²', k, k + 44, 12, 60); texte(x, 'RECHARGER', k - 72, k + 52, 11, 70, { couleur: '#fff' }); texte(x, 'EXCÈS', k + 76, k + 52, 11, 60, { couleur: '#fff' });
      x.strokeStyle = '#111'; x.lineWidth = 9; x.beginPath(); x.moveTo(k + 4, k + 24); x.lineTo(k - 14, k - 92); x.stroke(); x.fillStyle = '#111'; x.beginPath(); x.arc(k, k, 13, 0, 7); x.fill();
    }, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), face(rond(0, 0, 0.57, 32)), [0, 0, 0.25]);
  });
  // Poignées en tôle pliée en U : levier du haut, poignée de port inclinée du bas (photo).
  const levier = (p, h, w, ep = 0.075) => {
    const cote = [...p.map(([a, b]) => [a, b]), ...[...p].reverse().map(([a, b], i, t) => [a, b - h * (i === 0 ? 0.45 : i === t.length - 1 ? 1 : 1)])];
    for (const s of [-1, 1]) o.a(n, tole(arrondi(cote, 0.12, 3), ep, [], 0.02), [0, 0, s * (w / 2 - ep / 2)]);
    const dos = [...p, ...[...p].reverse().map(([a, b]) => [a, b - ep])]; o.a(n, tole(dos, w - 0.02, [], 0.03, 2));
  };
  levier([[-0.62, 14.12], [0.1, 14.3], [1.2, 14.26], [3.1, 14.36], [4.1, 14.62], [4.35, 14.62]], 0.42, 0.86);
  levier([[0.2, 13.42], [1.05, 13.26], [2.2, 12.6], [3.15, 11.78], [3.35, 11.55]], 0.32, 0.8);
  o.a(M.acier, cyl(0.09, 1.0, 12), [-0.36, 13.9, 0], [90, 0, 0]).a(n, boite(0.75, 0.8, 0.6, 0.08), [-0.3, 13.85, 0]).a(M.acier, cyl(0.12, 0.7, 14), [0.55, 13.85, 0]);
  // Goupille : tige, deux spires d'anneau ; scellé de plastique bleu.
  o.a(M.chrome, tuyau([[0.95, 13.72, -0.62], [0.95, 13.72, 0.66]], 0.055, { seg: 1, radial: 10 })).a(M.acier, cyl(0.09, 1.0, 12), [0.95, 13.72, 0], [90, 0, 0]);
  const an = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * 4.1 * Math.PI + Math.PI / 2; an.push([0.98 + 0.42 * Math.cos(a) * 0.75, 13.3 + 0.42 * Math.sin(a), 0.68 + 0.06 * (i / 60) + 0.3 * Math.cos(a) * 0.3]); }
  o.a(M.chrome, tuyau(an, 0.035, { brut: true, radial: 8 }));
  o.a(plast('scelle-bleu', 0x2243b8, 0.35), tuyau([[0.98, 13.62, 0.72], [0.5, 14.05, 0.6], [-0.1, 14.36, 0.3], [0.1, 14.4, -0.3], [0.9, 14.1, -0.55], [1.7, 13.78, 0.1], [2.6, 13.42, 0.5], [1.7, 13.62, 0.66], [0.98, 13.6, 0.72]], 0.024, { seg: 60, radial: 6 }));
  // Boyau : embout serti sur la sortie gauche, courbe serrée, descente contre le cylindre, buse dans sa sangle.
  o.a(n, cyl(0.34, 0.5, 20), [-0.78, 13.1, 0], [0, 0, 90]).a(M.alu, hexa(0.66, 0.24), [-1.1, 13.1, 0], [0, 0, 90]).a(M.alu, tour([[0, 0], [0.3, 0], [0.32, 0.04], [0.32, 0.72], [0.27, 0.78], [0, 0.78]], 24), [-1.2, 13.1, 0], [0, 0, 90]);
  for (const k of [0.2, 0.38, 0.56]) o.a(M.alu, tour([[0.26, -0.03], [0.335, -0.02], [0.335, 0.02], [0.26, 0.03]], 24), [-1.2 - k, 13.1, 0], [0, 0, 90]);
  // Le boyau entre dans la douille et dans la buse sur leur axe (deux bouts droits), voir bornesBoyau.
  const [S0, S1] = bornesBoyau(), le = (b, d) => b.p.map((x, i) => x + b.d[i] * d);
  const bo = [le(S0, -0.3), le(S0, 0), le(S0, 0.16), [-2.62, 12.84, 0.06], [-2.86, 12.3, 0.14], [-2.92, 11.4, 0.22], [-2.86, 9.8, 0.3], [-2.77, 8.4, 0.34], le(S1, 0.3), le(S1, 0), le(S1, -0.3)];
  o.a(M.gomme, tuyau(bo, 0.27, { seg: 70, radial: 20 }));
  const blanc = imprime('boyau-marque', 0x232425, [512, 64], (x, W, Hh) => { x.fillStyle = '#1c1d1e'; x.fillRect(0, 0, W, Hh); lignes(x, 10, 26, W - 20, 1, 1, 12, '#b9b9b2', 6); }, { roughness: 0.65 });
  { const g = tuyau(bo, 0.2715, { seg: 70, radial: 40 }), p = g.attributes.uv, P = g.attributes.position, uv = [], ps = [], ns = [], N = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) { const v = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, u = p.getX(i); if (v > 0.2 && v < 0.3 && u > 1.6 && u < 4.4) for (let k = i; k < i + 3; k++) { uv.push((p.getX(k) - 1.6) / 2.8, (p.getY(k) - 0.2) * 10); ps.push(P.getX(k), P.getY(k), P.getZ(k)); ns.push(N.getX(k), N.getY(k), N.getZ(k)); } }
    if (ps.length) { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.a(blanc, f); } }
  o.a(n, tour([[0, 0], [0.24, 0], [0.3, 0.05], [0.32, 0.5], [0.4, 0.7], [0.42, 1.2], [0.36, 1.35], [0.33, 1.7], [0, 1.7]], 24), BUSE.p, [0, 0, BUSE.r]);
  // Sangle de caoutchouc autour du cylindre, pince de la buse.
  const sang = arc(0, 0, R + 0.12, 0, 360, 72).slice(0, -1).map(([a, b]) => [a, 5.93 - 0.02 * Math.sin(a), b]);
  o.a(M.noir, tuyau(sang, 0.19, { ferme: true, brut: true, radial: 12, plat: 0.42 }));
  o.a(M.noir, boite(0.6, 0.5, 0.5, 0.1), [-2.32, 5.95, 0.33]).a(M.noir, tour([[0.4, -0.24], [0.5, -0.2], [0.5, 0.2], [0.4, 0.24]], 26), [-2.68, 5.95, 0.35]);
  // Patte d'accrochage au dos du robinet.
  o.a(M.acier, tole(rect(0.9, 1.1, 0.12), 0.09, [[0, 0.1, 0.24]]), [0, 13.2, -0.62]).a(n, boite(0.5, 0.5, 0.3, 0.05), [0, 13.0, -0.45]);
  return salir(o.fin(), { poussiere: 0.25, solY: -1 });
}

function crochet() {
  return lot((o) => {
    const x = EXT.x, z = M.galva, y0 = 14.95, y1 = 18.7, r = 0.65;
    o.a(z, tole([[-r, 0], [r, 0], ...arc(0, y1 - y0 - r, r, 0, 180, 16).map(([a, b]) => [a, b])], 0.14, [[0, 2.95, 0.17], [0, 0.7, 0.17]]), [x, y0, 0.08]);
    // Bec relevé qui passe dans la patte de l'extincteur.
    o.a(z, tole(arrondi([[0, 0], [1.55, 0], [1.75, 0.62], [1.61, 0.66], [1.45, 0.14], [0, 0.14]], 0.05, 3), 0.44, [], 0.03), [x, y0 + 0.2, 0.12], [0, -90, 0]);
    for (const y of [2.95, 0.7]) o.a(M.zinc, tour([[0, 0], [0.36, 0], [0.36, 0.06], [0, 0.06]], 24), [x, y0 + y, 0.15], [90, 0, 0]).a(M.zinc, hexa(0.44, 0.2), [x, y0 + y, 0.31], [90, 12, 0]).a(M.zinc, cyl(0.12, 0.62, 12), [x, y0 + y, 0.12], [90, 0, 0]).a(M.zinc, hexa(0.44, 0.24), [x, y0 + y, -EP - 0.12], [-90, 0, 0]);
  });
}

// ------------------------------------------------------------------ étiquettes d'inspection

function etiquetteInspection(jaune) {
  const [w, h] = jaune ? [2.3, 2.75] : [3.0, 5.2], o = new Lot(), f = jaune ? 'jaune' : 'bleue', enc = jaune ? '#17170f' : '#173a63';
  // Carton un peu cintré : la face suit la courbe.
  const plie = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.035 * p.getX(i) ** 2 + 0.012 * (p.getY(i) - h / 2) ** 2 * (jaune ? 1.2 : 0.7)); g.computeVertexNormals(); return g; };
  const grille = () => { const g = new THREE.PlaneGeometry(w, h, 12, 16); return plie(g); };
  const carton = matiere(`carton-${f}`, { color: jaune ? 0xe8c81a : 0x4f8fd4, roughness: 0.8, side: THREE.DoubleSide });
  const dessin = imprime(`inspection-${f}`, jaune ? 0xefd21c : 0x5a9bdc, [512, Math.round(512 * h / w)], (x, W, Hh) => {
    x.fillStyle = jaune ? '#f0d41c' : '#5a9ce0'; x.fillRect(0, 0, W, Hh); x.strokeStyle = enc; x.lineWidth = 3;
    const l = (a, b, d, e) => { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
    if (jaune) {
      texte(x, 'INSPECTION', W / 2, Hh * 0.075, Hh * 0.055, W * 0.8, { couleur: enc }); texte(x, 'MENSUELLE', W / 2, Hh * 0.145, Hh * 0.045, W * 0.7, { couleur: enc });
      const y0 = Hh * 0.2, y1 = Hh * 0.96; for (let i = 0; i <= 13; i++) l(W * 0.06, y0 + (y1 - y0) * i / 13, W * 0.94, y0 + (y1 - y0) * i / 13); for (const k of [0.06, 0.3, 0.52, 0.73, 0.94]) l(W * k, y0, W * k, y1);
      ['MOIS', 'JOUR', 'AN', 'INIT.'].forEach((t, i) => texte(x, t, W * [0.18, 0.41, 0.625, 0.835][i], y0 + (y1 - y0) / 26, Hh * 0.024, W * 0.18, { couleur: enc }));
      // Marques au crayon, volontairement illisibles.
      const r = hasard(8); x.strokeStyle = '#2b2f55'; x.lineWidth = 4; for (let i = 1; i < 8; i++) for (const k of [0.1, 0.34, 0.77]) { let a = W * k, b = y0 + (y1 - y0) * (i + 0.6) / 13; x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 5; q++) { a += W * 0.028; x.lineTo(a, b + (r() - 0.5) * Hh * 0.03); } x.stroke(); }
    } else {
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, W, Hh * 0.2);
      texte(x, 'FICHE DE', W / 2, Hh * 0.13, Hh * 0.032, W * 0.6, { couleur: enc }); texte(x, "VÉRIFICATION", W / 2, Hh * 0.185, Hh * 0.036, W * 0.8, { couleur: enc });
      for (let i = 0; i <= 9; i++) l(W * 0.06, Hh * (0.56 + i * 0.045), W * 0.94, Hh * (0.56 + i * 0.045)); for (const k of [0.06, 0.32, 0.62, 0.94]) l(W * k, Hh * 0.56, W * k, Hh * 0.965);
      ['DATE', 'TYPE', 'PAR'].forEach((t, i) => texte(x, t, W * [0.19, 0.47, 0.78][i], Hh * 0.583, Hh * 0.02, W * 0.2, { couleur: enc })); lignes(x, W * 0.1, Hh * 0.27, W * 0.8, 9, Hh * 0.03, Hh * 0.009, enc, 12);
    }
    crasse(x, W, Hh, { seed: jaune ? 41 : 42, voile: 0.1, bas: 0.12, points: 26, traits: 6, coul: 0 });
  }, { roughness: 0.75 });
  o.a(carton, grille(), [0, 0, 0]).a(dessin, grille(), [0, 0, 0.014]);
  if (!jaune) o.a(M.zinc, tour([[0.09, -0.03], [0.17, -0.025], [0.17, 0.025], [0.09, 0.03]], 20), [0, h / 2 - 0.3, 0.02], [90, 0, 0]);
  return o;
}

// ------------------------------------------------------------------ grillage

/** Grillage soudé de 2 po : verticaux devant, horizontaux derrière, bouts dépassants, soudures écrasées. */
function grillage() {
  return lot((o) => {
    const g = M.galva, r = 0.08, h = hasard(4), x0 = -3, x1 = 37, y0 = -3, y1 = 27, zf = -EP - 0.24;
    for (let i = 0; i <= 20; i++) { const x = x0 + i * 2 + (h() - 0.5) * 0.06, y = y0 - 0; o.a(g, tuyau([[x, y + 0.01, zf], [x + (h() - 0.5) * 0.08, 12, zf], [x, y1, zf]], r, { seg: 3, radial: 8 })); }
    for (let j = 0; j <= 14; j++) { const y = y0 + 0.9 + j * 2 + (h() - 0.5) * 0.06; o.a(g, tuyau([[x0 - 0.25, y, zf - 0.13], [17, y + (h() - 0.5) * 0.08, zf - 0.13], [x1 + 0.25, y, zf - 0.13]], r, { seg: 3, radial: 8 })); }
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 14; j++) { const q = 0.92 + 0.16 * h(); o.a(g, new THREE.SphereGeometry(0.077, 10, 7), [x0 + i * 2, y0 + 0.9 + j * 2, zf - 0.065], [0, 0, 90 * h()], [q * 1.12, q, 0.95]); }
  });
}

// ------------------------------------------------------------------ assemblage

const P = (x, y, z = 0) => [(x + GX) * PO, (y + GY) * PO, z * PO];
export function P01(api) {
  const put = poseur(api), yF = A.y0 + A.e, zE = EXT.z + 2.125;
  put('12', grillage(), [0, 0, -0.16]);
  put('1', cadre(), [0, 0, 0]);
  put('2', ruban(), [0, 0, 0.07]);
  put('3', caisson(), [-0.06, 0, 0.14]);
  put('4', toit(), [-0.06, 0.2, 0.2]);
  put('5', facade(), [-0.06, 0, 0.72]);
  put('6', pose(trousse(), P(9.7, yF + 6.82, 4.4), [-4, 0, -0.8]), [-0.16, 0, 0.46]);
  put('7', pose(flacon(51), P(16.9, yF, 5.7), [0, 6, 0]), [0.02, 0, 0.46]);
  put('7', pose(flacon(52), P(17.4, yF, 2.7), [0, -14, 0]), [0.12, 0, 0.46]);
  put('11', pose(etiquetteQR(3.2, 1.15, 61).fin(), P(12.3, A.y0 + A.dev - 0.95, A.p + 0.21), [0, 0, 1]), [-0.06, 0.06, 0.78]);
  put('11', pose(etiquetteQR(2.9, 0.75, 62).fin(), P(18.4, 21.35, 0.014)), [0, 0.1, 0.1]);
  put('9', crochet(), [0, 0.06, 0.12]);
  put('8', pose(extincteur(), P(EXT.x, EXT.y, EXT.z)), [0.14, -0.02, 0.34]);
  const bleue = etiquetteInspection(false);
  // Attache de fil passée dans l'œillet, autour du col.
  bleue.a(M.acier, tuyau([[0, 2.28, 0.06], [0.02, 2.55, -0.05], [-0.25, 2.95, -0.7], [-0.5, 3.05, -1.4]], 0.02, { seg: 14, radial: 6 }));
  put('10', pose(bleue.fin(), P(EXT.x + 0.62, EXT.y + 9.35, zE + 0.14), [-1, 9, 5]), [0.3, 0, 0.5]);
  put('10', pose(etiquetteInspection(true).fin(), P(EXT.x + 0.32, EXT.y + 10.35, zE + 0.27), [-1, 8, 5]), [0.36, 0.06, 0.58]);
  return { view: { dir: [-0.22, 0.3, 1] } };
}

export default { P01 };
