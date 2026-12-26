// Formes fines de la tête du tube intérieur, de l'overshot et des raccords (vue « Tête » et coupe du trou) : François,
// 2026-12-21, « améliore aussi les graphiques, réalisme et détail », « montrer vue intérieure avec vrais matériaux ».
//
// Les modèles restent ceux du catalogue (src/models/epiroc-ith : mêmes pièces, mêmes cotes, mêmes repères) ; seule la
// bibliothèque de formes que ces modèles appellent (api.S, src/viewer/shapes.js) est remplacée ici, pour ces vues
// seulement, par des formes plus fines : petits congés et chanfreins aux arêtes (ils accrochent la lumière), filets en
// hélice dont le mâle et la femelle s'emboîtent, ressorts aux bouts fermés et meulés, roulements de butée avec leur cage,
// contre-écrou chanfreiné comme un vrai six-pans, rondelles de caoutchouc bombées. Le catalogue lui-même n'est pas changé.
//
// Repère d'une forme : axe de révolution Y (comme shapes.js), tournée ensuite vers l'axe demandé. Attribut aArete (0 à 1) :
// 1 sur les congés et les chanfreins (arête usée, plus claire : tete-matieres.js ; trait net du verre : coupe-verre.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../viewer/shapes.js';
import { mat } from '../viewer/materials.js';
import { profilIndicateur } from './tete-bille.js';
import { differer } from './tete-etale.js'; // (une forme donnée par une fonction n'est calculée qu'à sa première lecture)

const PI = Math.PI, TAU = 2 * PI, TAN30 = Math.tan(PI / 6), COS30 = Math.cos(PI / 6);
const JEU_FILET = 0.0001; // jeu entre un filet mâle et sa femelle (m, valeur non validée : un trait fin dans la coupe)

/** Géométrie à partir de tampons (position, normale, arête) ; index facultatif. */
function geometrie(pos, nor, are, idx = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aArete', new THREE.Float32BufferAttribute(are, 1));
  if (idx) g.setIndex(idx);
  return g;
}
/** Ne garde que position, normale et arête (0 si la forme n'en a pas), sans index : prêt à fusionner. */
function nue(g) {
  const x = g.index ? g.toNonIndexed() : g;
  if (!x.attributes.aArete) x.setAttribute('aArete', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count), 1));
  for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'aArete'].includes(k)) x.deleteAttribute(k);
  return x;
}
const fondre = (l) => mergeGeometries(l.map(nue), false);
const poser = (g, x, y, z) => g.translate(x, y, z);

// ------------------------------------------------------------------ pièces tournées

/**
 * Filets d'un profil (S.thread : dents de scie de pas et de hauteur constants) : [i0, i1, mâle] (points du profil).
 * Le catalogue les « suggère » par des ondulations sans pas ; ici, elles deviennent des dents en hélice (à droite).
 */
function filetsDe(P) {
  const out = [];
  const seg = (i) => [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]];
  for (let i = 0; i < P.length - 6;) {
    const [dr, dy] = seg(i);
    let j = i + 1;
    if (Math.abs(dr) > 1e-6 && Math.abs(dy) > 1e-6) {
      while (j < P.length - 1) {
        const [er, ey] = seg(j), s = (j - i) % 2 ? -1 : 1;
        if (Math.abs(er - s * dr) > 0.03 * Math.abs(dr) || Math.abs(ey - dy) > 0.03 * Math.abs(dy)) break;
        j++;
      }
    }
    if (j - i >= 5) { out.push([i, j, dy > 0]); i = j; } else i++;
  }
  return out;
}

/** Dent d'un filet : trapèze (part du pas, part de la hauteur). */
const DENT = [[0.14, 0], [0.32, 1], [0.64, 1], [0.82, 0]];
const rampe = (t, n) => { const k = Math.max(0, Math.min(1, t / 0.6, (n - t) / 0.6)); return k * k * (3 - 2 * k); };

/**
 * Révolution autour de Y du profil [[r, y], …] (shapes.js lathe : du bas vers le haut par l'extérieur, retour par
 * l'alésage). conge : longueur (m) prise de part et d'autre de chaque arête (au plus part × le côté le plus court),
 * arrondie en nC segments aux normales continues ; les faces restent franches.
 */
export function revolution(profil, { seg = 72, conge = 0.0004, part = 0.3, nC = 2, dents = true } = {}) {
  let P = [];
  for (const [r, y] of profil) {
    const q = P[P.length - 1];
    if (!q || Math.hypot(q[0] - r, q[1] - y) > 1e-7) P.push([Math.max(0, r), y]);
  }
  const ferme = P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-7;
  if (ferme) P.pop();
  // anneaux : { r, y, nr, ny, a (arête), f (filet : { r0, pas, k, n }), lie (relié à l'anneau d'avant) }
  const A = [];
  const F = dents ? filetsDe(P) : [];
  // points hors filets, et filets, dans l'ordre du profil
  const L = []; // { r, y } ou { filet }
  for (let i = 0; i < P.length; i++) {
    const f = F.find(([i0, i1]) => i >= i0 && i <= i1);
    if (!f) { L.push({ r: P[i][0], y: P[i][1] }); continue; }
    const [i0, i1, male] = f;
    const Q = P.slice(i0, i1 + 1), rs = Q.map((q) => q[0]), rMin = Math.min(...rs), rMax = Math.max(...rs), h = rMax - rMin;
    // crête du mâle : rayon maxi du mâle, mini de la femelle du catalogue (son profil est l'image du mâle) ; les dents
    // finissent sur une crête, comme S.thread : le mâle et la femelle de mêmes bornes ont donc les mêmes pas
    const crete = male ? rMax : rMin, pas = 2 * Math.abs(Q[1][1] - Q[0][1]);
    const yCr = Q.filter((q) => Math.abs(q[0] - crete) < 0.1 * h).map((q) => q[1]), yHaut = Math.max(...yCr);
    const yBas = Math.min(...Q.map((q) => q[1]));
    const n = Math.max(2, Math.floor((yHaut - yBas) / pas + 0.01)); // tours
    const fond = male ? rMin : rMin - h + JEU_FILET, haut = fond + h, y0 = yHaut - n * pas;
    const D = [];
    for (let k = 0; k < n - 1; k++) for (const [u, v] of DENT) D.push({ r: v ? haut : fond, y: y0 + (k + u) * pas, f: { r0: fond, pas, k: k + u, n } });
    const bas = { r: fond, y: y0 }, bout = { r: fond, y: yHaut };
    const T = [bas, ...D, bout];
    L.push({ filet: male ? T : T.reverse() });
    i = i1;
  }
  // points au milieu d'une droite : retirés (un profil fermé peut commencer par l'un d'eux)
  const bouts = (e, fin) => (e.filet ? e.filet[fin ? e.filet.length - 1 : 0] : e);
  for (let i = 0; i < L.length && L.length > 3; i++) {
    if (L[i].filet || (!ferme && (i === 0 || i === L.length - 1))) continue;
    const a = bouts(L[(i - 1 + L.length) % L.length], true), b = bouts(L[(i + 1) % L.length], false), e = L[i];
    const x1 = e.r - a.r, y1 = e.y - a.y, x2 = b.r - e.r, y2 = b.y - e.y, l1 = Math.hypot(x1, y1), l2 = Math.hypot(x2, y2);
    if (l1 < 1e-9 || l2 < 1e-9 || (x1 * x2 + y1 * y2) / (l1 * l2) > 0.99995) { L.splice(i, 1); i--; }
  }
  const N = L.length;
  const pt = (e, bout) => (e.filet ? e.filet[bout ? e.filet.length - 1 : 0] : e);
  const nrm = (a, b) => { const dr = b.r - a.r, dy = b.y - a.y, l = Math.hypot(dr, dy) || 1; return { nr: dy / l, ny: -dr / l, l, dr: dr / l, dy: dy / l }; };
  const jeter = (r, y, n, a, lie, f = null) => A.push({ r, y, nr: n.nr, ny: n.ny, a, lie, f });
  const nTour = ferme ? N + 1 : N;
  let premier = true;
  for (let m = 0; m < nTour; m++) {
    const e = L[m % N], avant = m > 0 || ferme ? L[(m - 1 + N) % N] : null, apres = m < N - 1 || ferme ? L[(m + 1) % N] : null;
    if (e.filet) {
      if (m === N && ferme) { const q = e.filet[0], n = nrm(pt(avant, true), q); jeter(q.r, q.y, n, 0, true); break; }
      // dents : faces franches (deux anneaux par arête)
      const T = e.filet;
      if (avant) { const n = nrm(pt(avant, true), T[0]); jeter(T[0].r, T[0].y, n, 0, !premier); }
      for (let i = 0; i < T.length - 1; i++) {
        const n = nrm(T[i], T[i + 1]);
        jeter(T[i].r, T[i].y, n, T[i].f && T[i].r !== T[i].f.r0 ? 0.6 : 0, false, T[i].f);
        jeter(T[i + 1].r, T[i + 1].y, n, T[i + 1].f && T[i + 1].r !== T[i + 1].f.r0 ? 0.6 : 0, true, T[i + 1].f);
      }
      if (apres) { const n = nrm(T[T.length - 1], pt(apres, false)); jeter(T[T.length - 1].r, T[T.length - 1].y, n, 0, false); }
      premier = false;
      continue;
    }
    const n0 = avant && nrm(pt(avant, true), e), n1 = apres && nrm(e, pt(apres, false));
    if (n0 && n1) {
      const cos = n0.nr * n1.nr + n0.ny * n1.ny;
      const t = Math.min(conge, part * n0.l, part * n1.l);
      if (cos > 0.9999) { if (m < N) continue; jeter(e.r, e.y, n0, 0, true); continue; }
      if (e.r > 1e-6 && t > 2e-6) {
        const ax = e.r - n0.dr * t, ay = e.y - n0.dy * t, bx = e.r + n1.dr * t, by = e.y + n1.dy * t;
        const fin = m === N ? 0 : nC; // (profil fermé : le dernier point ne fait que rejoindre le premier)
        if (m === N) { jeter(ax, ay, n0, 0, !premier); continue; }
        const debut = m === 0 && ferme;
        for (let i = 0; i <= fin; i++) {
          const u = i / nC, v = 1 - u;
          const r = v * v * ax + 2 * u * v * e.r + u * u * bx, y = v * v * ay + 2 * u * v * e.y + u * u * by;
          const nr = v * n0.nr + u * n1.nr, ny = v * n0.ny + u * n1.ny, l = Math.hypot(nr, ny) || 1;
          const n = { nr: nr / l, ny: ny / l };
          // un seul segment : anneaux doublés, l'arête reste sur le chanfrein et ne déborde pas sur les faces voisines
          if (nC === 1 && i === 1) jeter(r, y, n, 1, true);
          jeter(r, y, n, i === 0 || i === nC ? 0 : 1, nC === 1 && i === 1 ? false : !(debut && i === 0) && !premier);
          if (nC === 1 && i === 0) jeter(r, y, n, 1, false);
          premier = false;
        }
        continue;
      }
      jeter(e.r, e.y, n0, 0, !premier && !(m === 0 && ferme)); jeter(e.r, e.y, n1, 0, false); premier = false;
      continue;
    }
    jeter(e.r, e.y, n0 || n1, 0, !premier); premier = false;
  }
  // anneaux → triangles (congé d'un seul segment : son milieu n'existe pas, l'arête est marquée aux deux bords)
  const pos = [], nor = [], are = [], idx = [];
  for (const a of A) {
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * TAU, s = Math.sin(t), c = Math.cos(t);
      const k = a.f ? a.f.k - (a.f.k % 1) + j / seg : 0;
      const r = a.f ? a.f.r0 + (a.r - a.f.r0) * rampe(k, a.f.n - 1) : a.r;
      pos.push(r * s, a.y + (a.f ? a.f.pas * (j / seg) : 0), r * c);
      const ny = a.f ? a.ny * rampe(k, a.f.n - 1) : a.ny, ln = a.f ? Math.hypot(a.nr, ny) || 1 : 1; // (départ du filet : le flanc s'efface avec sa hauteur)
      nor.push((a.nr / ln) * s, ny / ln, (a.nr / ln) * c);
      are.push(a.a);
    }
  }
  for (let i = 1; i < A.length; i++) {
    if (!A[i].lie) continue;
    const u = (i - 1) * (seg + 1), v = i * (seg + 1);
    for (let j = 0; j < seg; j++) {
      if (A[i - 1].r > 1e-9) idx.push(u + j, u + j + 1, v + j);
      if (A[i].r > 1e-9) idx.push(u + j + 1, v + j + 1, v + j);
    }
  }
  return geometrie(pos, nor, are, idx);
}

/** Tube percé de fenêtres (shapes.js slotted : [{ a, w, y0, y1 }]), arêtes des bouts et des fenêtres chanfreinées (ch).
 *  joints : bouts qui se raccordent à une autre partie de la même pièce (1 : bas, 2 : haut, 3 : les deux ; entiere) : ni face
 *  ni chanfrein, et le polygone de base (seg côtés) pour bord, le même que celui d'une révolution. */
function fendu(rO, rI, ya, yb, fenetres, { seg = 64, ch = 0.0004, joints = 0 } = {}) {
  const W = [];
  for (const w of fenetres) {
    const y0 = Math.max(ya, w.y0), y1 = Math.min(yb, w.y1);
    if (y1 <= y0 || w.w <= 0) continue;
    const t0 = (((w.a - w.w / 2) % TAU) + TAU) % TAU, t1 = t0 + Math.min(w.w, TAU - 1e-4), o = { y0, y1, rond: !!w.rond, trou: w.trou };
    if (t1 > TAU) W.push({ t0, t1: TAU, ...o }, { t0: 0, t1: t1 - TAU, ...o }); else W.push({ t0, t1, ...o });
  }
  const c = Math.min(ch, 0.25 * (rO - rI), 0.2 * (yb - ya)), d = c / rO;
  const q = (v) => Math.round(v * 1e7) / 1e7, tour = (t) => ((t % TAU) + TAU) % TAU;
  const T = [...new Set([...Array.from({ length: seg }, (_, k) => q((k * TAU) / seg)), ...W.flatMap((w) => [q(tour(w.t0)), q(tour(w.t1)), ...(w.rond ? [] : [q(tour(w.t0 - d)), q(tour(w.t1 + d))])])])].sort((a, b) => a - b);
  const Y = [...new Set([ya, ya + c, yb - c, yb, ...W.flatMap((w) => [w.y0, w.y1, ...(w.rond ? [] : [w.y0 - c, w.y1 + c].filter((y) => y > ya && y < yb))])].map(q))].sort((a, b) => a - b);
  const nT = T.length, nB = Y.length - 1;
  const cell = (i) => [T[i], i + 1 < nT ? T[i + 1] : T[0] + TAU];
  // plein[b][i] : 1 plein, 0 fenêtre, −1 petit trou rond (sans chanfrein)
  const plein = Array.from({ length: nB }, (_, b) => Array.from({ length: nT }, (_, i) => {
    const ym = (Y[b] + Y[b + 1]) / 2, [a0, a1] = cell(i), am = ((a0 + a1) / 2) % TAU;
    const w = W.find((f) => f.y0 <= ym && f.y1 >= ym && am > f.t0 && am < f.t1);
    return w ? (w.rond ? -1 : 0) : 1;
  }));
  // trous ronds : les sommets de leur bord sont posés sur le cercle, à chaque ligne (sinon : des marches d'escalier). Pas un
  // triangle de plus : les marches se referment en un point.
  const A = Array.from({ length: nB + 1 }, () => [...T, T[0] + TAU]);
  for (const H of new Set(fenetres.map((w) => w.trou).filter(Boolean))) for (let k = 0; k <= nB; k++) {
    const dy = Y[k] - H.y, l = H.bandes.filter((b) => b.y0 < Y[k] + 1e-6 && b.y1 > Y[k] - 1e-6).map((b) => b.w / 2);
    if (!l.length) continue;
    const grand = Math.max(...l) + 1e-6, petit = Math.abs(dy) > H.rh - 1e-6 ? 0 : Math.min(...l) - 1e-6, h = Math.sqrt(Math.max(0, H.rh ** 2 - dy * dy)) / H.r;
    for (let i = 0; i <= nT; i++) {
      const t = i < nT ? T[i] : T[0] + TAU, dt = Math.atan2(Math.sin(t - H.a), Math.cos(t - H.a)), e = Math.abs(dt);
      if (e <= grand && e >= petit) A[k][i] = t - dt + Math.sign(dt) * h;
    }
  }
  /** Normale de la paroi d'un trou rond au point (t, y) : vers son axe ; null hors d'un trou. */
  const versAxe = (t, y) => {
    for (const w of W) if (w.trou) { const { a, y: yc, rh, r } = w.trou, dt = Math.atan2(Math.sin(t - a), Math.cos(t - a)) * r, dy = y - yc, l = Math.hypot(dt, dy); if (Math.abs(l - rh) < 0.02 * rh) return [(-dt / l) * Math.cos(t), -dy / l, (dt / l) * Math.sin(t)]; }
    return null;
  };
  const P = (b, i) => (b < 0 ? joints & 1 : b >= nB ? (joints >> 1) & 1 : plein[b][(i + nT) % nT]);
  const corde = (k, t) => { if (!(k === 0 ? joints & 1 : k === nB && joints & 2)) return 1; const u = TAU / seg; return Math.cos(u / 2) / Math.cos((((t % u) + u) % u) - u / 2); };
  // sommet (ligne k, colonne i) au bord d'une fenêtre ou d'un bout : rayon rentré de c
  const bord = (k, i) => P(k - 1, i - 1) === 0 || P(k - 1, i) === 0 || P(k, i - 1) === 0 || P(k, i) === 0;
  const B = Array.from({ length: nB + 1 }, (_, k) => Array.from({ length: nT }, (_, i) => bord(k, i)));
  const pos = [], nor = [], are = [], ind = [];
  const pt = (r, t, y) => [r * Math.sin(t), y, r * Math.cos(t)];
  const quad = (p, n, a, sens) => { // p : 4 points ; n : normales (ou null : à plat) ; sens : direction voulue
    const [p0, p1, p2, p3] = p, dx = p2[0] - p0[0], dy = p2[1] - p0[1], dz = p2[2] - p0[2], ex = p3[0] - p1[0], ey = p3[1] - p1[1], ez = p3[2] - p1[2];
    let x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex;
    const l = Math.hypot(x, y, z) || 1;
    x /= l; y /= l; z /= l;
    const inv = x * sens[0] + y * sens[1] + z * sens[2] < 0;
    if (inv) { x = -x; y = -y; z = -z; }
    const b0 = are.length;
    for (let k = 0; k < 4; k++) { const q = p[k]; pos.push(q[0], q[1], q[2]); if (n) nor.push(n[k][0], n[k][1], n[k][2]); else nor.push(x, y, z); are.push(a); }
    if (inv) ind.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2); else ind.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  };
  const rad = (t, s) => [s * Math.sin(t), 0, s * Math.cos(t)];
  for (let b = 0; b < nB; b++) {
    const y0 = Y[b], y1 = Y[b + 1];
    for (let i = 0; i < nT; i++) {
      if (plein[b][i] !== 1) continue;
      const [t0, t1] = cell(i), i1 = (i + 1) % nT, tm = (t0 + t1) / 2;
      const v = [[b, i], [b, i1], [b + 1, i1], [b + 1, i]].map(([k, j]) => B[k][j]);
      const plat = v.some(Boolean);
      const re = v.map((x) => (x ? rO - c : rO)), ri = v.map((x) => (x ? rI + c : rI));
      const a0 = A[b][i], a1 = A[b][i + 1], h0 = A[b + 1][i], h1 = A[b + 1][i + 1]; // angles du bas et du haut (bord d'un trou rond : sur le cercle)
      if (a1 - a0 < 1e-7 && h1 - h0 < 1e-7) continue;
      if (joints) [corde(b, a0), corde(b, a1), corde(b + 1, h1), corde(b + 1, h0)].forEach((f, q) => { re[q] *= f; ri[q] *= f; });
      quad([pt(re[0], a0, y0), pt(re[1], a1, y0), pt(re[2], h1, y1), pt(re[3], h0, y1)], plat ? null : [rad(a0, 1), rad(a1, 1), rad(h1, 1), rad(h0, 1)], plat ? 1 : 0, rad(tm, 1));
      quad([pt(ri[0], a0, y0), pt(ri[1], a1, y0), pt(ri[2], h1, y1), pt(ri[3], h0, y1)], plat ? null : [rad(a0, -1), rad(a1, -1), rad(h1, -1), rad(h0, -1)], 0, rad(tm, -1));
      // chants des fenêtres
      for (const [t, j, s, col] of [[t0, i - 1, -1, 0], [t1, i + 1, 1, 1]]) {
        if (P(b, j) === 1) continue;
        const k = col ? [1, 2] : [0, 3], n = [s * Math.cos(t), 0, -s * Math.sin(t)], tb = col ? a1 : a0, th = col ? h1 : h0;
        const nb = (P(b, j) === -1 && versAxe(tb, y0)) || n, nh = (P(b, j) === -1 && versAxe(th, y1)) || n;
        quad([pt(ri[k[0]], tb, y0), pt(re[k[0]], tb, y0), pt(re[k[1]], th, y1), pt(ri[k[1]], th, y1)], [nb, nb, nh, nh], 0, n);
      }
      // bouts du tube, fonds et plafonds des fenêtres
      for (const [bb, y, k, s] of [[b - 1, y0, [0, 1], -1], [b + 1, y1, [3, 2], 1]]) {
        if (P(bb, i) === 1) continue;
        const n = [0, s, 0], [u0, u1] = s < 0 ? [a0, a1] : [h0, h1];
        if (u1 - u0 < 1e-7) continue; // (marche refermée d'un trou rond)
        quad([pt(ri[k[0]], u0, y), pt(re[k[0]], u0, y), pt(re[k[1]], u1, y), pt(ri[k[1]], u1, y)], [n, n, n, n], 0, n);
      }
    }
  }
  return geometrie(pos, nor, are, ind);
}

// ------------------------------------------------------------------ ressort, écrou, vis, roulement

/** Ressort de compression : fil rond, dernières spires fermées et meulées d'équerre (faces planes), même encombrement que
 *  shapes.js spring (longueur len entre les axes du fil aux bouts, fil compris en plus). */
function ressort(r, fil, len, tours, { parTour = 36, autour = 14 } = {}) {
  const H = len / 2 + fil, n = tours + 1, N = Math.max(24, Math.round(n * parTour));
  const y0 = -H + 0.35 * fil, dy = 2 * -y0; // axe du fil aux deux bouts : à 0,35 fil de la face meulée
  // pas : fil contre fil sur le premier et le dernier tour, régulier entre les deux (raccord doux)
  const ferme = 2.02 * fil, pasActif = Math.max(ferme, (dy - 2 * ferme) / Math.max(0.5, n - 2));
  const pas = (t) => { const k = Math.max(0, Math.min(1, (Math.min(t, n - t) - 0.75) / 0.5)); return ferme + (pasActif - ferme) * k * k * (3 - 2 * k); };
  const ys = [0];
  for (let i = 1; i <= N; i++) ys.push(ys[i - 1] + (pas(((i - 0.5) / N) * n) * n) / N);
  const kY = dy / ys[N];
  const pos = [], nor = [], are = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * n * TAU, ca = Math.cos(a), sa = Math.sin(a), yc = y0 + ys[i] * kY;
    for (let j = 0; j <= autour; j++) {
      const p = (j / autour) * TAU, cr = Math.cos(p), cy = Math.sin(p);
      let y = yc + fil * cy, plat = 0;
      if (y < -H) { y = -H; plat = -1; } else if (y > H) { y = H; plat = 1; }
      const R = r + fil * cr;
      pos.push(R * ca, y, R * sa);
      if (plat) nor.push(0, plat, 0); else nor.push(cr * ca, cy, cr * sa);
      are.push(plat ? 0.7 : 0);
    }
  }
  const M = autour + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < autour; j++) {
    const u = i * M + j, v = u + M;
    idx.push(u, u + 1, v, u + 1, v + 1, v); // (sens refait plus bas si besoin)
  }
  // bouts du fil
  for (const [i, s] of [[0, -1], [N, 1]]) {
    const a = (i / N) * n * TAU, b = pos.length / 3, tx = -Math.sin(a) * s, tz = Math.cos(a) * s;
    pos.push(r * Math.cos(a), y0 + ys[i] * kY, r * Math.sin(a)); nor.push(tx, 0, tz); are.push(0);
    for (let j = 0; j <= autour; j++) { const k = (i * M + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); nor.push(tx, 0, tz); are.push(0); }
    for (let j = 0; j < autour; j++) if (s > 0) idx.push(b, b + 1 + j, b + 2 + j); else idx.push(b, b + 2 + j, b + 1 + j);
  }
  return orienterFaces(geometrie(pos, nor, are, idx));
}
/** Remet chaque triangle dans le sens de ses normales. */
function orienterFaces(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, x = g.index.array;
  for (let t = 0; t < x.length; t += 3) {
    const [a, b, c] = [x[t] * 3, x[t + 1] * 3, x[t + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * (n[a] + n[b] + n[c]) + ny * (n[a + 1] + n[b + 1] + n[c + 1]) + nz * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const k = x[t + 1]; x[t + 1] = x[t + 2]; x[t + 2] = k; }
  }
  return g;
}

/**
 * Six-pans (écrou, tête de vis) : surplat af, hauteur h, chanfreins coniques à 30° des deux faces (l'arête de chaque pan
 * fait un arc, comme sur un écrou tourné), coins à peine cassés. trou : rayon du trou taraudé (0 : plein).
 */
function sixPans(af, h, { trou = 0, haut = true, bas = true, parPan = 8 } = {}) {
  const rf = (af / 2) * 0.97, H = h / 2, pos = [], nor = [], are = [];
  const tri = (...v) => { for (const [p, n, a] of v) { pos.push(...p); nor.push(...n); are.push(a); } };
  const pt = (r, t, y) => [r * Math.sin(t), y, r * Math.cos(t)];
  const q4 = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const cP = 0.045; // part du pan cassée au coin
  for (let f = 0; f < 6; f++) {
    const tF = (f * PI) / 3, nF = [Math.sin(tF), 0, Math.cos(tF)];
    const U = [-1, -1 + cP, ...Array.from({ length: parPan - 1 }, (_, i) => -1 + cP + ((2 - 2 * cP) * (i + 1)) / parPan), 1 - cP, 1];
    const col = U.map((u) => {
      const x = u * TAN30, t = tF + Math.atan(x), r = (af / 2) * Math.hypot(1, x);
      const e = Math.max(0, Math.abs(u) - (1 - cP)) / cP; // coin cassé : la normale tourne vers l'arête
      const n = [Math.sin(t) * e * 0.8 + nF[0] * (1 - e * 0.8), 0, Math.cos(t) * e * 0.8 + nF[2] * (1 - e * 0.8)], l = Math.hypot(...n);
      const y = H - Math.max(0, r - rf) * TAN30;
      return { t, r, n: n.map((k) => k / l), a: e, y1: haut ? y : H, y0: bas ? -y : -H };
    });
    for (let i = 0; i < col.length - 1; i++) {
      const A = col[i], B = col[i + 1];
      q4([pt(A.r, A.t, A.y0), A.n, A.a], [pt(B.r, B.t, B.y0), B.n, B.a], [pt(B.r, B.t, B.y1), B.n, B.a], [pt(A.r, A.t, A.y1), A.n, A.a]);
      for (const s of [1, -1]) {
        const ch = s > 0 ? haut : bas, yA = s > 0 ? A.y1 : A.y0, yB = s > 0 ? B.y1 : B.y0;
        const nc = (t) => [Math.sin(t) * 0.5, s * COS30, Math.cos(t) * 0.5], nf = [0, s, 0], tc = trou ? Math.min(trou * 0.14, h * 0.12) : 0;
        const v = (r, t, y, n, a) => [pt(r, t, y), n, a];
        const bande = (l) => { if (s > 0) q4(...l); else q4(l[0], l[3], l[2], l[1]); };
        if (ch) bande([v(A.r, A.t, yA, nc(A.t), 1), v(B.r, B.t, yB, nc(B.t), 1), v(rf, B.t, s * H, nc(B.t), 0.6), v(rf, A.t, s * H, nc(A.t), 0.6)]);
        const re = ch ? rf : null;
        if (trou) {
          bande([v(re ?? A.r, A.t, s * H, nf, 0), v(re ?? B.r, B.t, s * H, nf, 0), v(trou + tc, B.t, s * H, nf, 0), v(trou + tc, A.t, s * H, nf, 0)]);
          const nb = (t) => [-Math.sin(t) * 0.7, s * 0.7, -Math.cos(t) * 0.7];
          bande([v(trou + tc, A.t, s * H, nb(A.t), 1), v(trou + tc, B.t, s * H, nb(B.t), 1), v(trou, B.t, s * (H - tc), nb(B.t), 0.5), v(trou, A.t, s * (H - tc), nb(A.t), 0.5)]);
        } else if (s > 0) tri(v(re ?? A.r, A.t, H, nf, 0), v(re ?? B.r, B.t, H, nf, 0), v(0, 0, H, nf, 0)); else tri(v(re ?? B.r, B.t, -H, nf, 0), v(re ?? A.r, A.t, -H, nf, 0), v(0, 0, -H, nf, 0));
        if (trou && s > 0) {
          const ni = (t) => [-Math.sin(t), 0, -Math.cos(t)];
          q4(v(trou, B.t, -H + tc, ni(B.t), 0), v(trou, A.t, -H + tc, ni(A.t), 0), v(trou, A.t, H - tc, ni(A.t), 0), v(trou, B.t, H - tc, ni(B.t), 0));
        }
      }
    }
  }
  return geometrie(pos, nor, are);
}

/** Arrondit les coins d'un contour [[x, y], …] (t : longueur prise de chaque côté) en arcs de n segments. */
function arrondir(pts, t, n = 3) {
  const out = [], N = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(t, 0.3 * la, 0.3 * lb);
    const A = [p[0] + ((a[0] - p[0]) * k) / la, p[1] + ((a[1] - p[1]) * k) / la], B = [p[0] + ((b[0] - p[0]) * k) / lb, p[1] + ((b[1] - p[1]) * k) / lb];
    for (let j = 0; j <= n; j++) { const u = j / n, v = 1 - u; out.push([v * v * A[0] + 2 * u * v * p[0] + u * u * B[0], v * v * A[1] + 2 * u * v * p[1] + u * u * B[1]]); }
  });
  return out;
}

// ------------------------------------------------------------------ bibliothèque de formes

/**
 * Bibliothèque de formes fines : mêmes fonctions et mêmes arguments que shapes.js. fin : 1 (vue « Tête »),
 * 0,6 (téléphone, ou coupe du trou), 0,4 (coupe du trou sur téléphone) : moins de segments. matiere(nom, forme) : matière à poser (tete-matieres.js) ; sans elle, celle du catalogue.
 */
export function formesFines({ fin = 1, matiere = null } = {}) {
  const plein = fin >= 0.8;
  const tours = (seg, mini = 16) => Math.max(mini, 4 * Math.round((seg * fin) / 4)); // (multiple de 4 : méridiens dans le plan de coupe)
  const maille = (g, nom, forme) => { const m = mat(matiere ? matiere(nom, forme) : nom); return typeof g === 'function' ? differer(m, g) : new THREE.Mesh(g, m); };
  const orienter = (o, axe) => {
    if (axe === 'x') o.rotation.z = -PI / 2; else if (axe === '-x') o.rotation.z = PI / 2;
    else if (axe === 'z') o.rotation.x = PI / 2; else if (axe === '-z') o.rotation.x = -PI / 2; else if (axe === '-y') o.rotation.x = PI;
    return o;
  };
  const groupe = (l, axe, pos) => {
    const d = new THREE.Group(), g = new THREE.Group();
    d.add(...l);
    orienter(d, axe);
    g.add(d);
    if (pos) g.position.set(...(pos.isVector3 ? pos.toArray() : pos));
    return g;
  };
  // pièce tournée : le maillage est orienté, dans un groupe (comme shapes.js lathe : refaire et reformer y comptent)
  // C : contour [[r, y], …] de la pièce autour de son axe (ombres de contact : tete-matieres.js creerOmbrage) ; part : part
  // de matière sur un tour (tube percé de fenêtres, ressort)
  const seule = (geo, nom, forme, axe, pos, C = null, part = 1) => {
    const g = new THREE.Group(), m = orienter(maille(geo, nom, forme), axe);
    if (C) { m.userData.profilAxe = C.map(([r, y]) => [Math.max(0, r), y]); m.userData.profilPart = part; }
    g.add(m);
    if (pos) g.position.set(...(pos.isVector3 ? pos.toArray() : pos));
    return g;
  };
  const congeDe = (nom) => (nom === 'rubber' ? { conge: 0.004, part: 0.46, nC: plein ? 5 : 3 } : { nC: plein ? 2 : 1 });
  // segments d'un tour selon le rayon (multiples de 4 : méridiens dans le plan de coupe) : une petite pièce en demande moins
  const TOURS = plein ? [40, 60, 88] : fin >= 0.5 ? [24, 36, 52] : [16, 24, 36];
  const nTour = (r) => TOURS[r < 0.007 ? 0 : r < 0.014 ? 1 : 2];

  const lathe = (P0, nom = 'steel', { axis = 'y', seg = 32, pos } = {}) => {
    // profil d'une pièce creuse laissé ouvert : fermé (son alésage), pour que sa tranche existe
    const f = P0[P0.length - 1], profil = P0[0][0] > 0 && f[0] > 0 && Math.hypot(P0[0][0] - f[0], P0[0][1] - f[1]) > 1e-6 ? [...P0, P0[0]] : P0;
    if (seg <= 8) return S.lathe(profil, matiere ? matiere(nom, 'lathe') : nom, { axis, seg, pos });
    const ys = profil.map((q) => q[1]), long = Math.max(...ys) - Math.min(...ys), rm = Math.max(...profil.map((q) => q[0]));
    const g = seule(() => revolution(profil, { seg: nTour(rm), ...congeDe(nom) }), nom, long > 12 * rm ? 'tube' : 'lathe', axis, pos, profil);
    if (profil[0][0] > 0) g.userData.hasInterior = true;
    return g;
  };
  const slotted = (rO, rI, ya, yb, fen, nom = 'steel', { axis = 'y', seg = 48, pos } = {}) => {
    const vide = fen.reduce((a, w) => a + (Math.min(w.w, TAU) / TAU) * Math.max(0, (Math.min(yb, w.y1) - Math.max(ya, w.y0)) / (yb - ya)), 0);
    const g = seule(() => fendu(rO, rI, ya, yb, fen, { seg: seg <= 8 ? seg : tours(88, 40) }), nom, 'slotted', axis, pos, [[rI, ya], [rO, ya], [rO, yb], [rI, yb]], Math.max(0.2, 1 - vide));
    g.userData.hasInterior = true;
    return g;
  };
  /** Pièce d'un seul tenant : profils ouverts [[r, y], …] (leurs deux bouts sont des joints) et tubes percés [rO, rI, ya, yb,
   *  fenêtres, joints] mis bout à bout, sans arête à l'extérieur ni trait dans la tranche. contour : profil entier (ombres). */
  const entiere = (profils, tubes, nom, contour, { axis = 'y', part = 0.9 } = {}) => {
    const n = tours(88, 40), parties = [...profils.map((P) => () => revolution(P, { seg: n, ...congeDe(nom) })), ...tubes.map(([rO, rI, ya, yb, fen, joints]) => () => fendu(rO, rI, ya, yb, fen, { seg: n, joints }))], l = [];
    const faire = () => { while (faire.partie());
    for (const g of l) if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); // (toutes indexées : les parties tournées gardent leurs sommets communs)
    return mergeGeometries(l, false); };
    faire.partie = () => l.length < parties.length && !!l.push(parties[l.length]()); // (une partie à la fois : construction étalée, tete-etale.js)
    const g = seule(faire, nom, 'lathe', axis, null, contour, part);
    g.userData.hasInterior = true;
    return g;
  };
  // trou rond : bandes de même angle (polygone régulier de 2 n côtés, sommets sur le cercle : fendu)
  const roundHole = (a, y, rh, r, { through = false } = {}) => (through ? [a, a + PI] : [a]).flatMap((aa) => {
    const n = plein ? 10 : 6, trou = { a: aa, y, rh, r }, h = (i) => y - rh * Math.cos((PI * i) / n);
    return (trou.bandes = Array.from({ length: n }, (_, i) => ({ a: aa, w: (2 * rh * Math.sin((PI * (i + 0.5)) / n)) / r, y0: h(i), y1: h(i + 1), rond: true, trou })));
  });
  const ring = (rO, rI, ep, nom = 'steel', { axis = 'y', pos } = {}) => {
    const h = ep / 2;
    return seule(() => revolution([[rI, -h], [rO, -h], [rO, h], [rI, h], [rI, -h]], { seg: nTour(rO), conge: 0.0005, nC: plein ? 2 : 1 }), nom, 'ring', axis, pos, [[rI, -h], [rO, -h], [rO, h], [rI, h]]);
  };
  const washer = (rO, rI, ep, nom, o) => ring(rO, rI, ep, nom, o);
  const cyl = (r, len, nom = 'steel', { axis = 'y', r2, pos, open = false } = {}) => {
    if (open || r2 != null) return S.cyl(r, len, matiere ? matiere(nom, 'cyl') : nom, { axis, r2, pos, open });
    const h = len / 2;
    return seule(() => revolution([[0, -h], [r, -h], [r, h], [0, h]], { seg: tours(36, 20), conge: 0.0005, nC: plein ? 2 : 1 }), nom, 'cyl', axis, pos, [[0, -h], [r, -h], [r, h], [0, h]]);
  };
  const spring = (r, fil, len, t, nom = 'black', { axis = 'y', pos } = {}) => seule(() => ressort(r, fil, len, t, { parTour: plein ? 36 : fin >= 0.5 ? 28 : 20, autour: plein ? 12 : fin >= 0.5 ? 8 : 6 }), nom, 'spring', axis, pos, [[r - fil, -len / 2 - fil], [r + fil, -len / 2 - fil], [r + fil, len / 2 + fil], [r - fil, len / 2 + fil]], 0.45);
  const nut = (af, h, nom = 'steel', { axis = 'y', pos } = {}) => seule(() => sixPans(af, h, { trou: af * 0.29 }), nom, 'nut', axis, pos, [[af * 0.29, -h / 2], [af * 0.53, -h / 2], [af * 0.53, h / 2], [af * 0.29, h / 2]]);
  const ball = (r, nom = 'chrome', { pos } = {}) => seule(() => nue(new THREE.SphereGeometry(r, plein ? 56 : 32, plein ? 36 : 20)), nom, 'ball', 'x', pos, Array.from({ length: 17 }, (_, i) => [r * Math.sin((i / 16) * PI), -r * Math.cos((i / 16) * PI)]));
  const extrude = (pts, ep, nom = 'red', o = {}) => S.extrude(arrondir(pts, 0.0007, plein ? 3 : 2), ep, matiere ? matiere(nom, 'extrude') : nom, o);
  const bolt = (d, len, nom = 'steel', { axis = 'y', head = 'hex', pos, washer: rond = false } = {}) => {
    if (rond || (head !== 'hex' && head !== 'button')) return S.bolt(d, len, matiere ? matiere(nom, 'bolt') : nom, { axis, head, pos, washer: rond });
    const r = d / 2, l = [];
    if (head === 'hex') l.push(poser(sixPans(1.65 * d, 0.65 * d, { bas: false }), 0, 0.325 * d, 0));
    else {
      // tête bombée basse, à empreinte six-pans creuse
      const R = 0.95 * d, h = 0.6 * d, a = 0.34 * d, P = [[0, 0], [R, 0], [R, 0.1 * d]];
      for (let i = 1; i <= 6; i++) { const u = (i / 6) * 0.86 * (PI / 2); P.push([R * Math.cos(u), 0.1 * d + (h - 0.1 * d) * Math.sin(u)]); }
      P.push([a, P[P.length - 1][1]], [a, h - 0.38 * d], [0, h - 0.38 * d]);
      l.push(revolution(P, { seg: tours(48, 24), conge: 0.0005, nC: 2 }));
    }
    if (len > 0) {
      const lf = Math.min(len * 0.6, Math.max(d * 2.5, len * 0.4));
      const f = len > 1.5 * d ? S.thread(r, -len, -len + lf, { pitch: d * 0.2, maxTurns: 12 }) : [[r, -len]];
      l.push(revolution([[0, -len], ...f, [r, 0], [0, 0]], { seg: tours(40, 20), conge: 0.0004, nC: 2 }));
    }
    return groupe([maille(fondre(l), nom, 'bolt')], axis, pos);
  };
  /** Roulement de butée (rondelles à gorge, billes, cage de laiton à alvéoles) ou à billes étanche, comme shapes.js. */
  const bearing = (rO, rI, w, nom = 'steel', { axis = 'y', pos, thrust = false } = {}) => {
    const h = w / 2, l = [];
    if (thrust) {
      const t = 0.3 * w, rm = (rO + rI) / 2, rb = Math.min(w * 0.24, (rO - rI) * 0.32), n = Math.max(8, Math.round((TAU * rm) / (rb * 2.6)));
      const g = 0.45 * rb, e = h - t, billes = [], base = new THREE.SphereGeometry(rb, plein ? 16 : 10, plein ? 10 : 6);
      const o = { seg: nTour(rO), conge: 0.0005, nC: 1 };
      // gorge de roulement dans la face de chaque rondelle, sous les billes
      l.push(maille(() => fondre([1, -1].map((s) => {
        const P = [[rI, e], [rm - 1.1 * rb, e], [rm - 0.6 * rb, e + 0.6 * g], [rm, e + g], [rm + 0.6 * rb, e + 0.6 * g], [rm + 1.1 * rb, e], [rO, e], [rO, h], [rI, h], [rI, e]];
        return revolution(s > 0 ? P : P.map(([r, y]) => [r, -y]).reverse(), o);
      })), nom, 'bearing'));
      l.push(maille(() => {
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; billes.push(base.clone().translate(Math.sin(a) * rm, 0, Math.cos(a) * rm)); }
        return fondre(billes);
      }, 'chrome', 'ball'));
      const hc = Math.min(0.62 * e, 0.8 * rb);
      l.push(maille(() => fendu(rm + 0.92 * rb, rm - 0.7 * rb, -hc, hc, Array.from({ length: n }, (_, i) => ({ a: (i / n) * TAU, w: (1.95 * rb) / rm, y0: -0.74 * hc, y1: 0.74 * hc })), { seg: tours(60, 30), ch: 0.0002 }), 'brass', 'bearing'));
    } else {
      const t = (rO - rI) * 0.28, o = { seg: nTour(rO), conge: 0.0006, nC: 1 };
      const R = (a, b, k) => [[a, -k], [b, -k], [b, k], [a, k], [a, -k]];
      l.push(maille(() => fondre([revolution(R(rO - t, rO, h), o), revolution(R(rI, rI + t, h), o)]), nom, 'bearing'));
      l.push(maille(() => revolution(R(rI + t, rO - t, 0.43 * w), o), 'black', 'bearing'));
    }
    l[0].userData.profilAxe = [[rI, -h], [rO, -h], [rO, h], [rI, h]]; l[0].userData.profilPart = 0.85;
    return groupe(l, axis, pos);
  };
  // formes gardées telles quelles, avec la matière d'ici
  const M = (nom, forme) => (matiere ? matiere(nom, forme) : nom);
  const torus = (R, r, nom = 'rubber', o) => S.torus(R, r, M(nom, 'torus'), o);
  const box = (w, h, d, nom = 'red', o) => S.box(w, h, d, M(nom, 'box'), o);
  const fitting = (d, len, nom = 'steel', o) => S.fitting(d, len, M(nom, 'fitting'), o);
  return { ...S, fin, lathe, slotted, entiere, roundHole, ring, washer, cyl, spring, nut, ball, extrude, bolt, bearing, torus, box, fitting };
}

/** Modèles du catalogue (builders) construits avec les formes F (formesFines) au lieu de shapes.js ; bague indicatrice et
 *  alésage de sa bille aux cotes de tete-bille.js. */
export const avecFormes = (builders, F) => {
  const G = { ...F, lathe: (P, nom, o) => F.lathe(profilIndicateur(P, nom), nom, o) };
  return Object.fromEntries(Object.entries(builders).map(([id, b]) => [id, (api, o) => b({ ...api, S: G }, o)]));
};

// ------------------------------------------------------------------ tranche d'une pièce coupée

const BISEAU = 0.0004; // largeur du bord adouci de la tranche, où passe le trait de contour (m, valeur non validée, à l'œil)

/**
 * Tranche d'une pièce coupée par le plan z = 0 du repère racine (moitié enlevée) : une vraie face plane, au bord adouci (il
 * accroche la lumière et porte le trait de contour), dans le repère de la pièce. Section calculée sur ses triangles (plan pris à 1 µm : les
 * pièces de révolution ont des sommets juste dedans), segments mis bout à bout en contours fermés. racine : repère où le
 * plan est z = 0 (matrices à jour). Rend une géométrie (position, normale, aBord : distance au bord en m) ou null.
 */
export function trancheDe(mesh, racine) {
  const M = new THREE.Matrix4().copy(racine.matrixWorld).invert().multiply(mesh.matrixWorld), inv = M.clone().invert(), e = M.elements;
  const p = mesh.geometry.attributes.position, idx = mesh.geometry.index, nT = (idx ? idx.count : p.count) / 3;
  const v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], segs = [], A = p.array, I = idx?.array, cote = new Uint8Array(p.count);
  for (let i = 0, j = 0; i < p.count; i++, j += 3) cote[i] = e[2] * A[j] + e[6] * A[j + 1] + e[10] * A[j + 2] + e[14] > 1.3e-6 ? 1 : 0;
  for (let t = 0; t < nT; t++) {
    const i0 = I ? I[3 * t] : 3 * t, i1 = I ? I[3 * t + 1] : i0 + 1, i2 = I ? I[3 * t + 2] : i0 + 2;
    if (cote[i0] === cote[i1] && cote[i1] === cote[i2]) continue; // (presque tous les triangles : d'un seul côté du plan)
    for (let k = 0; k < 3; k++) {
      const i = 3 * (k ? (k > 1 ? i2 : i1) : i0), x = A[i], y = A[i + 1], z = A[i + 2];
      v[k][0] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k][1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k][2] = e[2] * x + e[6] * y + e[10] * z + e[14] - 1.3e-6;
    }
    const s = [cote[i0], cote[i1], cote[i2]];
    const c = [];
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
      if (s[i] === s[j]) continue;
      const [a, b] = s[i] ? [v[i], v[j]] : [v[j], v[i]], f = a[2] / (a[2] - b[2]); // (toujours du même bout : mêmes points)
      c.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    // sens : la matière à gauche (normale de la face, vers le dehors, à droite)
    const ux = v[1][0] - v[0][0], uy = v[1][1] - v[0][1], uz = v[1][2] - v[0][2], wx = v[2][0] - v[0][0], wy = v[2][1] - v[0][1], wz = v[2][2] - v[0][2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, dx = c[1][0] - c[0][0], dy = c[1][1] - c[0][1];
    if (Math.hypot(dx, dy) < 1e-8) continue;
    segs.push(dy * nx - dx * ny >= 0 ? c : [c[1], c[0]]);
  }
  if (!segs.length) return null;
  const cle = (q) => `${Math.round(q[0] * 2e6)},${Math.round(q[1] * 2e6)}`;
  const de = new Map();
  segs.forEach((g, i) => { const k = cle(g[0]); if (!de.has(k)) de.set(k, []); de.get(k).push(i); });
  const pris = new Uint8Array(segs.length), boucles = [];
  const suivant = (q) => { // segment libre qui part de q (case voisine comprise : arrondis)
    const cx = Math.round(q[0] * 2e6), cy = Math.round(q[1] * 2e6);
    for (let a = 0; a <= 1; a++) for (let i = -a; i <= a; i++) for (let j = -a; j <= a; j++) for (const n of de.get(`${cx + i},${cy + j}`) || []) if (!pris[n]) return n;
    return -1;
  };
  for (let i = 0; i < segs.length; i++) {
    if (pris[i]) continue;
    const B = []; let n = i;
    while (n >= 0) { pris[n] = 1; B.push(segs[n][0]); n = suivant(segs[n][1]); }
    // points presque alignés retirés (facettes d'un congé vu de profil : gardées)
    const C = B.filter((q, k) => { const a = B[(k - 1 + B.length) % B.length], b = B[(k + 1) % B.length]; const x = (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]); return Math.abs(x) > 1e-12; });
    if (C.length >= 3) boucles.push(C.map((q) => new THREE.Vector2(q[0], q[1])));
  }
  const aire = (b) => THREE.ShapeUtils.area(b);
  // (plan qui rase le bord d'une fenêtre : des lamelles de moins de 0,2 mm, qui ne feraient que des tirets)
  const mince = (b) => 2 * aire(b) < 0.0002 * b.reduce((l, q, i) => l + q.distanceTo(b[(i + 1) % b.length]), 0);
  const dehors = boucles.filter((b) => aire(b) > 1e-8 && !mince(b)), trous = boucles.filter((b) => aire(b) < -1e-8);
  if (!dehors.length) return null;
  const pos = [], nor = [], bor = [];
  const _a = new THREE.Vector3(), nL = new THREE.Matrix3().getNormalMatrix(inv);
  const jeter = (x, y, n, b) => { _a.set(x, y, 0).applyMatrix4(inv); pos.push(_a.x, _a.y, _a.z); _a.set(...n).applyMatrix3(nL).normalize(); nor.push(_a.x, _a.y, _a.z); bor.push(b); };
  // contour rentré de w : décalage de chaque point le long de sa bissectrice (borné)
  const rentrer = (b, w) => b.map((q, k) => {
    const a = b[(k - 1 + b.length) % b.length], c = b[(k + 1) % b.length];
    const n0 = new THREE.Vector2(-(q.y - a.y), q.x - a.x).normalize(), n1 = new THREE.Vector2(-(c.y - q.y), c.x - q.x).normalize();
    const m = n0.clone().add(n1), l2 = m.lengthSq();
    return l2 < 0.05 ? q.clone() : q.clone().addScaledVector(m, (2 * w) / Math.max(l2, 0.6));
  });
  const dans = (b, q) => { let o = false; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if ((b[i].y > q.y) !== (b[j].y > q.y) && q.x < ((b[j].x - b[i].x) * (q.y - b[i].y)) / (b[j].y - b[i].y) + b[i].x) o = !o; return o; };
  const Z = [0, 0, 1];
  for (const d of dehors) {
    const H = trous.filter((t) => dans(d, t[0]));
    const L = [d, ...H], R = L.map((b) => rentrer(b, BISEAU));
    for (const f of THREE.ShapeUtils.triangulateShape(R[0], R.slice(1))) { const T = R.flat(); for (const k of f) jeter(T[k].x, T[k].y, Z, 1); }
    L.forEach((b, k) => b.forEach((q, i) => {
      const j = (i + 1) % b.length, r = b[j], q1 = R[k][i], r1 = R[k][j], l = Math.hypot(r.x - q.x, r.y - q.y) || 1;
      const n = [(0.75 * (r.y - q.y)) / l, (-0.75 * (r.x - q.x)) / l, 1];
      for (const [s, o] of [[q, 0], [r, 0], [r1, 1], [q, 0], [r1, 1], [q1, 1]]) jeter(s.x, s.y, o ? Z : n, o);
    }));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aBord', new THREE.Float32BufferAttribute(bor, 1));
  return g;
}
