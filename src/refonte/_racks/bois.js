// Commun du groupe « bois » (table à carottes, rack de transport du bois, rack à carottes, blocs) : tôle pliée d'un
// seul tenant à arêtes cassées, avec sa peinture de surface (atlas dessiné sur canevas), et bois débité dans un tronc
// (cernes calculés dans l'espace : la même coupe se lit sur toutes les faces). Dans Node : même géométrie, sans image.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';

export const NAVIGATEUR = typeof document !== 'undefined';
export const PO = 0.0254;
const V3 = THREE.Vector3;

// ------------------------------------------------------------------ hasard et bruit
/** Tirage reproductible (0 à 1). */
export const alea = (a, b = 0, c = 0) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 3.3) * 43758.5453; return h - Math.floor(h); };
/** Suite de tirages reproductible. */
export const suite = (g) => { let k = 0; return (a = 0, b = 1) => a + (b - a) * alea(g, ++k); };
export const rampe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TB = 256;
const TABLE = Float32Array.from({ length: TB * TB }, (_, k) => alea(k % TB, Math.floor(k / TB), 5));
/** Bruit de valeur à deux dimensions (période 256 cases). */
export function bruit(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), M = TB - 1;
  const j0 = (iy & M) * TB, j1 = ((iy + 1) & M) * TB, i0 = ix & M, i1 = (ix + 1) & M;
  const a = TABLE[j0 + i0], b = TABLE[j0 + i1], c = TABLE[j1 + i0], d = TABLE[j1 + i1];
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export const nuage = (x, y, n = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * bruit(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; } return s / t; };

export const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function texture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Remplit un rectangle d'un canevas, pixel par pixel : fn(x, y) → [r, g, b] (x, y de 0 à 1). */
export function peindre(ctx, x0, y0, w, h, fn) {
  const im = ctx.createImageData(w, h), d = im.data;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
    const c = fn((i + 0.5) / w, (j + 0.5) / h);
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  ctx.putImageData(im, x0, y0);
}
/** Matière standard du site : léger recul en profondeur (contours nets) et finition de la bibliothèque. */
export function matiere(nom, params, fin, reglages) {
  const m = new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...params });
  m.name = nom;
  return withFinish(m, fin, reglages);
}

/**
 * Cordon sans patine d'arête : la patine prend chaque vaguelette pour un angle rentrant et la noircit. Le cordon garde
 * la peinture et la poussière des faces voisines. À appeler avant appreter.
 */
export function cordonNet(m) {
  const g = m.geometry, n = g.attributes.position.count * 3;
  for (const k of ['aVif', 'aCreux']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n).fill(-9), 3));
  g.userData.patine = true;
  return m;
}

// ------------------------------------------------------------------ profils plans
export const aire = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);
export const arc = (x, y, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const a = ((a0 + (k / n) * (a1 - a0)) * Math.PI) / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const rectRond = (x0, y0, x1, y1, r, n = 5) => [...arc(x1 - r, y0 + r, r, -90, 0, n), ...arc(x1 - r, y1 - r, r, 0, 90, n), ...arc(x0 + r, y1 - r, r, 90, 180, n), ...arc(x0 + r, y0 + r, r, 180, 270, n)];
export const rond = (x, y, r, n = 24) => arc(x, y, r, 0, 360 - 360 / n, n - 1);
export const fente = (x, y, l, h, vertical = false, n = 7) => { const r = h / 2, d = l / 2 - r; return vertical ? [...arc(x, y + d, r, 0, 180, n), ...arc(x, y - d, r, 180, 360, n)] : [...arc(x + d, y, r, -90, 90, n), ...arc(x - d, y, r, 90, 270, n)]; };

/** Contour rentré de mb vers la matière (à gauche du parcours), sauf le long des arêtes pliées. */
function rentrer(p, mb, plis) {
  const n = p.length, dir = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  return p.map((q, i) => {
    const k = (i + n - 1) % n, a = dir[k], b = dir[i], da = plis[k] ? 0 : mb, db = plis[i] ? 0 : mb, det = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(det) < 0.05) { const d = (da + db) / 2; return [q[0] - b[1] * d, q[1] + b[0] * d]; }
    const w = solution(a, b, da, db, det);
    return [q[0] + w[0], q[1] + w[1]];
  });
}
/** Vecteur w tel que w·na = da et w·nb = db (na, nb : normales à gauche de a et de b). */
function solution(a, b, da, db, det) {
  const na = [-a[1], a[0]], nb = [-b[1], b[0]];
  return [(da * nb[1] - db * na[1]) / det, (na[0] * db - nb[0] * da) / det];
}

/**
 * Tôlerie : une pièce faite de panneaux plans et de plis, en un seul maillage, avec un atlas de surface à elle.
 * Unité de longueur : u (mètres par unité, 1 po par défaut).
 */
export class Tole {
  constructor({ u = PO, px = 14, casse = 0.035, largeur = 1024, tranche = null } = {}) {
    Object.assign(this, { u, px, casse, largeur, panneaux: [], tris: [], tranche: null });
    // tranche : longueur (unités) de la bande où se peignent les chants découpés, propre à la pièce (stries du laser).
    if (tranche) this.panneaux.push(this.tranche = { x0: 0, x1: tranche, y0: 0, y1: 1, py: 24, trous: [], contour: rect(0, 0, tranche, 1), chant: true });
  }

  /**
   * Panneau plan : contour et trous dans le plan (U, V), origine O ; la tôle va de 0 à ep le long de U × V.
   * pli(a, b) → vrai si l'arête se prolonge dans un pli (ni chanfrein ni tranche). peint(ctx, pan) : saleté propre.
   */
  panneau({ contour, trous = [], O, U, V, ep, pli = () => false, casse = this.casse, peint = null }) {
    const sens = (p, s) => (aire(p) * s < 0 ? [...p].reverse() : p);
    const boucles = [sens(contour, 1), ...trous.map((t) => sens(t, -1))];
    const plis = boucles.map((p) => p.map((a, i) => pli(a, p[(i + 1) % p.length])));
    const dedans = boucles.map((p, k) => rentrer(p, casse, plis[k]));
    const xs = contour.map((p) => p[0]), ys = contour.map((p) => p[1]);
    const pan = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), peint, trous, contour };
    const o = new V3(...O), ux = new V3(...U), vy = new V3(...V), n = new V3().crossVectors(ux, vy);
    const pt = ([x, y], w) => ({ p: o.clone().addScaledVector(ux, x).addScaledVector(vy, y).addScaledVector(n, w), pan, t: [x, y] });
    const v2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
    const plat = dedans.flat(), faces = THREE.ShapeUtils.triangulateShape(v2(dedans[0]), dedans.slice(1).map(v2));
    for (const [a, b, c] of faces) {
      this.tris.push([pt(plat[a], ep), pt(plat[b], ep), pt(plat[c], ep)], [pt(plat[a], 0), pt(plat[c], 0), pt(plat[b], 0)]);
    }
    const quad = (a, b, c, d) => this.tris.push([a, b, c], [a, c, d]), ch = this.tranche;
    boucles.forEach((p, k) => p.forEach((a, i) => {
      if (plis[k][i]) return;
      const j = (i + 1) % p.length, b = p[j], A = dedans[k][i], B = dedans[k][j];
      if (ch) {
        // Chant : place au hasard dans la bande, chanfreins sur ses deux rives.
        const l = Math.min(ch.x1, Math.hypot(b[0] - a[0], b[1] - a[1])), s0 = (ch.x1 - l) * alea(this.tris.length, 8);
        const q = (m, w, t, s) => ({ ...pt(m, w), pan: ch, t: [s0 + s, t] });
        quad(q(A, 0, 0, 0), q(B, 0, 0, l), q(b, casse, 0.2, l), q(a, casse, 0.2, 0));
        quad(q(a, casse, 0.2, 0), q(b, casse, 0.2, l), q(b, ep - casse, 0.8, l), q(a, ep - casse, 0.8, 0));
        quad(q(a, ep - casse, 0.8, 0), q(b, ep - casse, 0.8, l), q(B, ep, 1, l), q(A, ep, 1, 0));
        return;
      }
      quad(pt(A, 0), pt(B, 0), pt(b, casse), pt(a, casse));
      quad(pt(a, casse), pt(b, casse), pt(b, ep - casse), pt(a, ep - casse));
      quad(pt(a, ep - casse), pt(b, ep - casse), pt(B, ep), pt(A, ep));
    }));
    this.panneaux.push(pan);
    return pan;
  }

  /**
   * Pli : quart de tour (ou angle) autour de C, du rayon ri à re, de la direction a vers b, sur la longueur L le long de W.
   * bord(s) : point du panneau voisin (dans son plan) d'où vient la couleur, s de 0 à L.
   */
  pli({ C, a, b, W, L, ri, re, pan, bord, n = 7, angle = 90 }) {
    const c = new V3(...C), A = new V3(...a), B = new V3(...b), w = new V3(...W), at = (angle * Math.PI) / 180;
    const pt = (k, r, s) => { const t = (k / n) * at; return { p: c.clone().addScaledVector(A, r * Math.cos(t)).addScaledVector(B, r * Math.sin(t)).addScaledVector(w, s), pan, t: bord(s) }; };
    const dir = new V3().crossVectors(A, B).dot(w) > 0;
    const quad = (p, q, r, s) => { if (dir) this.tris.push([p, q, r], [p, r, s]); else this.tris.push([p, r, q], [p, s, r]); };
    for (let k = 0; k < n; k++) {
      quad(pt(k, re, 0), pt(k + 1, re, 0), pt(k + 1, re, L), pt(k, re, L));
      quad(pt(k, ri, 0), pt(k, ri, L), pt(k + 1, ri, L), pt(k + 1, ri, 0));
      quad(pt(k, re, L), pt(k + 1, re, L), pt(k + 1, ri, L), pt(k, ri, L));
      quad(pt(k, re, 0), pt(k, ri, 0), pt(k + 1, ri, 0), pt(k + 1, re, 0));
    }
  }

  /** Géométrie finie ; range les panneaux dans l'atlas (this.W × this.H pixels). */
  geometrie(lisse = 0.55) {
    const marge = 6, W = this.largeur;
    let x = 0, y = 0, h = 0;
    for (const p of [...this.panneaux].sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0))) {
      const l = Math.ceil((p.x1 - p.x0) * this.px), k = Math.ceil((p.y1 - p.y0) * (p.py || this.px));
      p.w = l; p.h = k;
      if (x + l + 2 * marge > W) { x = 0; y += h; h = 0; }
      p.ax = x + marge; p.ay = y + marge; x += l + 2 * marge; h = Math.max(h, k + 2 * marge);
    }
    this.H = Math.max(1, y + h);
    const n = this.tris.length * 3, P = new Float32Array(n * 3), T = new Float32Array(n * 2);
    let i = 0;
    for (const t of this.tris) for (const s of t) {
      P.set([s.p.x * this.u, s.p.y * this.u, s.p.z * this.u], i * 3);
      const q = s.pan;
      T.set([(q.ax + (s.t[0] - q.x0) * this.px) / W, 1 - (q.ay + (q.y1 - s.t[1]) * (q.py || this.px)) / this.H], i * 2);
      i++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    const f = creaseNormals(g, lisse);
    f.userData.edgeAngle = 75;
    return f;
  }

  /** Atlas : couleur, et rugosité (vert) / métal (bleu). fond(ctx, m, pan, px) peint le métal ; puis la saleté du panneau. */
  cartes(fond) {
    const c = toile(this.largeur, this.H), m = toile(this.largeur, this.H), x = c.getContext('2d'), y = m.getContext('2d');
    this.panneaux.forEach((p, k) => {
      for (const t of [x, y]) { t.save(); t.beginPath(); t.rect(p.ax - 6, p.ay - 6, p.w + 12, p.h + 12); t.clip(); t.translate(p.ax, p.ay + p.h); t.scale(this.px, -(p.py || this.px)); t.translate(-p.x0, -p.y0); }
      const pin = new Pinceau(x, y, p, k * 13.7 + this.H);
      fond(pin, p);
      p.peint?.(pin, p);
      x.restore(); y.restore();
    });
    const rm = texture(m, false);
    return { map: texture(c), roughnessMap: rm, metalnessMap: rm };
  }
}

// ------------------------------------------------------------------ saleté au pinceau
/** Pinceau d'un panneau : dessine en même temps la couleur et la carte rugosité / métal (unités du panneau). */
export class Pinceau {
  constructor(x, y, pan, graine) { Object.assign(this, { x, y, pan, r: suite(graine) }); }

  /** Pose un voile calculé pixel par pixel : f(s, d) → opacité (s le long de U, d le long de V, unités du panneau). */
  voile(O, U, V, L, l, f, coul = [122, 107, 86], res = 11) {
    const w = Math.max(2, Math.min(1400, Math.round(L * res))), h = Math.max(2, Math.round(l * res));
    for (const [q, c] of [[this.x, coul], [this.y, [0, 235, 70]]]) {
      const t = toile(w, h), k = t.getContext('2d'), im = k.createImageData(w, h);
      for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n += 4) { im.data[n] = c[0]; im.data[n + 1] = c[1]; im.data[n + 2] = c[2]; im.data[n + 3] = 255 * Math.min(0.9, Math.max(0, f(((i + 0.5) / w) * L, ((j + 0.5) / h) * l))); }
      k.putImageData(im, 0, 0);
      q.save(); q.transform(U[0], U[1], V[0], V[1], O[0], O[1]); q.drawImage(t, 0, 0, L, l); q.restore();
    }
  }
  /** Poussière retenue le long d'une ligne (pli, soudure, bas de tôle) : filet serré contre elle, puis voile qui s'éteint en l. */
  bord([x0, y0], [x1, y1], l = 1.5, force = 0.4, cote = 1) {
    const L = Math.hypot(x1 - x0, y1 - y0), U = [(x1 - x0) / L, (y1 - y0) / L], V = [-U[1] * cote, U[0] * cote], g = this.r(0, 200);
    this.voile([x0, y0], U, V, L, l * 1.6, (s, d) => {
      const n = nuage(s * 0.11 + g, d * 0.16 + g, 5), haut = l * (0.2 + 0.75 * n), gr = 0.72 + 0.56 * bruit(s * 4.7 + g, d * 4.3);
      return 1.6 * force * gr * (0.8 * Math.exp(-((d / haut) ** 1.5)) + 0.55 * Math.exp(-d / 0.14) * (0.4 + n)) * rampe(0, 0.6, Math.min(s, L - s) + 0.25);
    });
  }
  /** Poussière d'un dessus : voile mince, chassé par plages dans le sens où l'on essuie (u). */
  poussiere(force) {
    const p = this.pan, g = this.r(0, 200);
    this.voile([p.x0, p.y0], [1, 0], [0, 1], p.x1 - p.x0, p.y1 - p.y0, (s, d) => force * (0.55 + 0.4 * rampe(0.3, 0.8, nuage(s * 0.07 + g, d * 0.12 + g, 5))) * (0.55 + 0.9 * bruit(s * 4.3, d * 4.9 + g)), [158, 147, 128], 9);
  }
  /** Coulures d'eau sale sous un bord y : filets minces qui s'éteignent vers le bas (−y). */
  coulures(n, y, l, a, x0 = this.pan.x0, x1 = this.pan.x1) {
    for (let i = 0; i < n; i++) { const h = l * this.r(0.3, 1.2), e = this.r(0.12, 0.45), g = this.r(0, 99), f = a * this.r(0.35, 1); this.voile([this.r(x0, x1), y], [1, 0], [0, -1], e, h, (s, d) => f * Math.sin((Math.PI * s) / e) * (1 - d / h) * (0.5 + bruit(d * 0.6, g)), [120, 113, 102], 14); }
  }
  /** Éraflures fines, claires ou sombres. */
  eraflures(n, lmax, couleurs, ang = null) {
    const p = this.pan, t = this.x;
    for (let i = 0; i < n; i++) {
      const x = this.r(p.x0, p.x1), y = this.r(p.y0, p.y1), a = (ang ?? 0) + this.r(-1, 1) * (ang == null ? 3.14 : 0.35), l = lmax * this.r(0.1, 1) ** 2, c = this.r(-0.15, 0.15) * l;
      t.globalAlpha = this.r(0.08, 0.4); t.strokeStyle = couleurs[Math.floor(this.r() * couleurs.length)]; t.lineWidth = this.r(0.02, 0.06);
      t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(a) * l / 2 - Math.sin(a) * c, y + Math.sin(a) * l / 2 + Math.cos(a) * c, x + Math.cos(a) * l, y + Math.sin(a) * l); t.stroke();
    }
    t.globalAlpha = 1;
  }
}

let LAMINE = null;
/** Aluminium laminé : filets de laminage le long de x, voile très léger ; tuile de 512 px. */
function lamine() {
  if (LAMINE) return LAMINE;
  const faire = (fn) => { const c = toile(1024, 512); peindre(c.getContext('2d'), 0, 0, 1024, 512, fn); return c; };
  const f = (u, v) => 0.4 * bruit(u * 3, v * 256) + 0.3 * bruit(u * 5 + 40, v * 170 + 3) + 0.3 * bruit(u * 9, v * 256 + 77);
  return (LAMINE = [
    faire((u, v) => { const l = 209 + 6 * (f(u, v) - 0.5) + 5 * (alea(u * 999, v * 777) - 0.5); return [l, l + 1, l + 2]; }),
    faire((u, v) => [0, 112 + 10 * (f(u, v) - 0.5), 240]),
  ]);
}
/** Fond d'une tôle d'aluminium nu : laminage, éraflures de service, traces de mains à peine visibles. */
export function fondAlu(pin, pan) {
  if (pan.chant) {
    // Chant coupé au laser : stries serrées dans l'épaisseur, plus mat que la face ; rives ébavurées, brillantes.
    for (let i = 0, n = (pan.x1 - pan.x0) * 16; i < n; i++) { const g = Math.round(150 + 52 * alea(i, 3)), x = pan.x0 + i / 16; pin.x.fillStyle = `rgb(${g},${g},${g + 2})`; pin.x.fillRect(x, 0, 1 / 15, 1); pin.y.fillStyle = `rgb(0,${150 + 40 * alea(i, 4)},215)`; pin.y.fillRect(x, 0, 1 / 15, 1); }
    pin.x.fillStyle = '#eceeef'; pin.y.fillStyle = 'rgb(0,70,250)';
    for (const y of [-0.3, 0.84]) for (const t of [pin.x, pin.y]) t.fillRect(pan.x0 - 1, y, pan.x1 - pan.x0 + 2, 0.46);
    return;
  }
  const l = lamine(), e = 1 / 14, ox = pin.r() * 200, oy = pin.r() * 200;
  [pin.x, pin.y].forEach((t, k) => { const m = t.createPattern(l[k], 'repeat'); m.setTransform(new DOMMatrix([e, 0, 0, e, ox, oy])); t.fillStyle = m; t.fillRect(pan.x0 - 1, pan.y0 - 1, pan.x1 - pan.x0 + 2, pan.y1 - pan.y0 + 2); });
  const A = (pan.x1 - pan.x0) * (pan.y1 - pan.y0);
  pin.eraflures(A * 0.12, 5, ['#fff', '#f4f6f8', '#8d9092']);
}

// ------------------------------------------------------------------ bois débité
/**
 * Bois d'une pièce prise dans un tronc : fn(x, y, z) → [r, g, b], z le long du fil (cotes en mm). Cernes : cylindres
 * autour d'un cœur à la distance donnée, qui ondulent un peu ; bois de printemps pâle, trait de bois d'été.
 */
export function essence(g, { cerne = 2.4, coeur = 60, pale = [231, 204, 160], ete = [188, 134, 78], angle = alea(g, 1) * 6.28, noeud = null, bleui = 0, printemps = 0.35, onde = 1.1, pas = 0.03 } = {}) {
  const cx = Math.cos(angle) * coeur, cy = Math.sin(angle) * coeur, o = g * 13.7;
  const { z: nz = 0, a: na = 0, r: nr = 2.5, de = 0 } = noeud || {}; // nœud : cote le long du fil, direction depuis le cœur, rayon, départ (mm)
  return (x, y, z, bout = false) => {
    let dx = x - cx + 1.6 * (bruit(z * 0.012 + o, 3) - 0.5) * coeur * 0.05, dy = y - cy + 1.6 * (bruit(z * 0.012 + o, 9) - 0.5) * coeur * 0.05;
    let r = Math.hypot(dx, dy) + onde * (bruit(z * pas + o, (x + y) * 0.1 + 5) - 0.5), n = 0;
    if (noeud) {
      const t = dx * -Math.sin(na) + dy * Math.cos(na), q = Math.hypot(t, z - nz), s = dx * Math.cos(na) + dy * Math.sin(na);
      if (s > 0) { r += cerne * 1.7 * Math.exp(-((q / (nr * 2.1)) ** 2)); n = (1 - rampe(nr * 0.75, nr, q)) * (de ? rampe(de, de + 5, s) : 1); if (n > 0) r = r * (1 - n) + q * 1.3 * n; }
    }
    const t = r / cerne + 0.5 * bruit(r / cerne * 0.7, o), f = t - Math.floor(t), force = 0.55 + 0.6 * alea(Math.floor(t), g);
    // Bois d'été : trait mince fondu des deux côtés (un dégradé d'un seul côté se lisait comme une cannelure).
    const ce = Math.floor(t), lt = (1 - printemps) * (0.16 + 0.16 * alea(ce, g + 3));
    let e = Math.exp(-(((f - 0.5) / lt) ** 2)) * force;
    const a = Math.atan2(dy, dx) * coeur;
    // Fibres : décalées d'une veine à l'autre, pour qu'aucune ligne ne se voie en travers du fil.
    const k1 = (x + y * 1.3) * 6 + o, k2 = (x - y) * 2.3 + o, d1 = 40 * bruit(k1 * 0.37, o), d2 = 40 * bruit(k2 * 0.41, o + 9);
    const fib = bout ? bruit(x * 7 + o, y * 7) : bruit(k1, z * 0.16 + d1), fib2 = bout ? bruit(x * 2.2, y * 2.2 + o) : bruit(k2, z * 0.05 + d2);
    e = Math.min(1, e * (bout ? 0.85 : 1));
    const l = 1 + 0.1 * (fib - 0.5) + 0.12 * (fib2 - 0.5) + 0.05 * (bruit(a * 0.05, z * 0.004 + o) - 0.5);
    const c = [0, 1, 2].map((i) => (pale[i] + (ete[i] - pale[i]) * e) * l);
    if (n > 0) for (let i = 0; i < 3; i++) c[i] += ([116, 70, 36][i] * (0.85 + 0.3 * fib) - c[i]) * n * 0.85;
    if (bleui) { const b = bleui * rampe(0.5, 0.75, nuage(x * 0.09 + o, z * 0.035 + y * 0.09, 3)); for (let i = 0; i < 3; i++) c[i] += ([164, 164, 158][i] * l - c[i]) * b; }
    return c;
  };
}
