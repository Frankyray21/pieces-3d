// Ce que partagent les plastiques moulés, les étiquettes et les papiers refaits à neuf : peau par sections, matières mises
// en cache, saleté dessinée (canevas) et étiquettes nettes. Unités des fonctions de forme : millimètres ; maillages en mètres.
import * as THREE from 'three';
import { creaseNormals } from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';

export const MM = 0.001;
const enPage = () => typeof document !== 'undefined';

/** Tirage reproductible (0 à 1). */
export function hasard(graine) {
  let s = graine >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const cache = new Map();
/** Une matière ou une texture par nom. */
export function unique(nom, creer) {
  let m = cache.get(nom);
  if (m === undefined) {
    m = creer();
    if (m?.isMaterial) { m.name = nom; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; }
    cache.set(nom, m);
  }
  return m;
}

/** Plastique moulé : satiné, relief très fin, couleurs de sommet (creux et parois minces). */
export const moule = (nom, params, reglages = {}) => unique(nom, () => {
  const p = { metalness: 0, roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.42, vertexColors: true, ...params };
  for (const k of Object.keys(p)) if (p[k] == null) delete p[k]; // pas de texture dans Node
  return withFinish(new THREE.MeshPhysicalMaterial(p), 'plastic', { fine: 0.018, wave: 0.012, cs: 2.4, rough: 0.2, tint: 0.04, ...reglages });
});

// ------------------------------------------------------------------ formes

const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { lisse };

/** Arrondit les coins d'un polygone fermé [[x, z], …] : r (mm), n segments par coin ; même nombre de points pour deux polygones semblables. */
export function arrondir(poly, r, n = 3) {
  const out = [], N = poly.length;
  for (let i = 0; i < N; i++) {
    const A = poly[(i + N - 1) % N], B = poly[i], C = poly[(i + 1) % N], ri = B[2] ?? r;
    const vers = (q) => { const l = Math.hypot(q[0] - B[0], q[1] - B[1]) || 1, k = Math.min(ri, l * 0.49) / l; return [B[0] + (q[0] - B[0]) * k, B[1] + (q[1] - B[1]) * k]; };
    const p = vers(A), q = vers(C);
    for (let k = 0; k <= n; k++) { const t = k / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; out.push([a * p[0] + b * B[0] + c * q[0], a * p[1] + b * B[1] + c * q[1]]); }
  }
  return out;
}

/** Rectangle L × P centré, sens trigonométrique vu de dessous (x puis z) : [[x, z], …]. */
export const rect = (L, P) => [[-L / 2, -P / 2], [L / 2, -P / 2], [L / 2, P / 2], [-L / 2, P / 2]];

/**
 * Peau par sections : lignes de points { pts: [[x, y, z], …], v }, de même nombre, refermées sur elles-mêmes (ferme) ;
 * chaque ligne est jointe à la suivante. ton(p, i, j) : couleur du sommet (gris 0 à 1 ou [r, v, b]). Pli : angle au-delà
 * duquel une arête reste vive. Les lignes tournent de sorte que la face regarde dehors quand le profil monte par l'extérieur.
 */
export function peau(lignes, { ferme = true, ton = null, pli = 0.6, inverse = false, u0 = 0, reference = null } = {}) {
  const N = lignes[0].pts.length, M = ferme ? N + 1 : N, pos = [], uv = [], col = [], idx = [];
  let l = [0];
  const longueur = (q) => q.reduce((t, b, i) => { const c = q[(i || q.length) - 1]; return t + Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]); }, 0);
  const ref = reference || lignes.reduce((m, { pts }) => { const t = longueur(pts); return t > m[0] ? [t, pts] : m; }, [0, lignes[0].pts])[1]; // la plus longue ligne donne u
  for (let i = 1; i < M; i++) { const a = ref[i - 1], b = ref[i % N]; l.push(l[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  const tot = l[M - 1] || 1;
  lignes.forEach(({ pts, v }, j) => {
    for (let i = 0; i < M; i++) {
      const p = pts[i % N];
      pos.push(p[0] * MM, p[1] * MM, p[2] * MM);
      uv.push(u0 + l[i] / tot, v ?? j / (lignes.length - 1));
      const c = ton ? ton(p, i % N, j) : 1;
      if (Array.isArray(c)) col.push(...c); else col.push(c, c, c);
    }
    if (j) for (let i = 1; i < M; i++) {
      const a = (j - 1) * M + i - 1, b = a + 1, c = a + M, d = c + 1;
      if (inverse) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return nettoyer(creaseNormals(g, pli));
}

/** Retire les triangles sans aire (pôles, points confondus) d'une géométrie non indexée. */
export function nettoyer(g) {
  const p = g.attributes.position.array, garde = [];
  for (let t = 0; t < p.length / 9; t++) {
    const o = t * 9, a = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]], b = [p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2]];
    if (Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) > 1e-12) garde.push(t);
  }
  if (garde.length * 9 === p.length) return g;
  const out = new THREE.BufferGeometry();
  for (const [k, at] of Object.entries(g.attributes)) {
    const s = at.itemSize * 3, d = new Float32Array(garde.length * s);
    garde.forEach((t, i) => d.set(at.array.subarray(t * s, t * s + s), i * s));
    out.setAttribute(k, new THREE.BufferAttribute(d, at.itemSize));
  }
  return out;
}

/** Pièce de révolution : profil [[r, y, v?], …] (mm) du pied vers le haut par l'extérieur ; dr(a, k, r, y) déforme [dr, dy]. */
export function tour(profil, { seg = 96, dr = null, ton = null, pli = 0.6, u0 = 0 } = {}) {
  let L = 0; const v = profil.map(([r, y], i) => (i ? (L += Math.hypot(r - profil[i - 1][0], y - profil[i - 1][1])) : 0));
  return peau(profil.map(([r, y, vv], k) => ({
    v: vv ?? v[k] / L,
    pts: Array.from({ length: seg }, (_, i) => { const a = (-i / seg) * Math.PI * 2, d = dr ? dr(a, k, r, y) : [0, 0], R = Math.max(0, r + d[0]); return [R * Math.sin(a), y + d[1], R * Math.cos(a)]; }),
  })), { ton: ton && ((p, i, j) => ton(p, (-i / seg) * Math.PI * 2, j)), pli, u0 });
}

/** Arrondit un profil [r, y, rayon?] : les points donnés avec un rayon deviennent des congés de n segments. */
export function conges(profil, n = 4) {
  const out = [];
  profil.forEach((B, i) => {
    if (!B[2] || !i || i === profil.length - 1) { out.push([B[0], B[1]]); return; }
    const vers = (q) => { const l = Math.hypot(q[0] - B[0], q[1] - B[1]) || 1, k = Math.min(B[2], l * 0.48) / l; return [B[0] + (q[0] - B[0]) * k, B[1] + (q[1] - B[1]) * k]; };
    const p = vers(profil[i - 1]), q = vers(profil[i + 1]);
    for (let k = 0; k <= n; k++) { const t = k / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; out.push([a * p[0] + b * B[0] + c * q[0], a * p[1] + b * B[1] + c * q[1]]); }
  });
  return out;
}

/** Retourne une forme fermée non indexée dont les faces regardent dedans. */
export function versDehors(g) {
  const p = g.attributes.position.array; let v = 0;
  for (let i = 0; i < p.length; i += 9) v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (v >= 0) return g;
  for (const a of Object.values(g.attributes)) { const n = a.itemSize, d = a.array; for (let i = 0; i < d.length; i += 3 * n) for (let k = 0; k < n; k++) { const t = d[i + n + k]; d[i + n + k] = d[i + 2 * n + k]; d[i + 2 * n + k] = t; } }
  const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}

/** Maillage d'une peau. */
export function maille(geo, matiere, sansArete = true) {
  if (matiere.vertexColors && !geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
  const m = new THREE.Mesh(geo, matiere);
  if (sansArete) m.userData.noEdges = true;
  return m;
}

/**
 * Forme pleine d'après un champ de distance f(x, y, z) (mm, négatif dedans), par surfaces de réseau (« surface nets »),
 * maille de `pas` mm dans la boîte [min, max]. Normales tirées du champ : surface lisse.
 */
export function corpsChamp(f, min, max, pas, { ton = null } = {}) {
  const n = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / pas) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(min[0] + i * pas, min[1] + j * pas, min[2] + k * pas);
  const V = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = [0, 0, 0], c = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) {
      if (a & b) continue;
      const A = [a & 1, (a >> 1) & 1, a >> 2], B = [(a | b) & 1, ((a | b) >> 1) & 1, (a | b) >> 2];
      const u = F[id(i + A[0], j + A[1], k + A[2])], w = F[id(i + B[0], j + B[1], k + B[2])];
      if ((u < 0) === (w < 0)) continue;
      const t = u / (u - w); c++;
      for (let q = 0; q < 3; q++) s[q] += A[q] + (B[q] - A[q]) * t;
    }
    if (!c) continue;
    const p = [min[0] + (i + s[0] / c) * pas, min[1] + (j + s[1] / c) * pas, min[2] + (k + s[2] / c) * pas], e = pas * 0.5;
    const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)];
    const l = Math.hypot(...g) || 1;
    V[id(i, j, k)] = pos.length / 3;
    pos.push(...p.map((x) => x * MM)); nor.push(...g.map((x) => x / l));
    const t = ton ? ton(p) : 1; col.push(t, t, t);
  }
  const quad = (a, b, c, d, s) => { if (Math.min(a, b, c, d) < 0) return; if (s) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[id(i, j, k)] < 0;
    if (s !== F[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], s);
    if (s !== F[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], s);
    if (s !== F[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ dessin

/** Texture dessinée sur un canevas L × H (px) par dessin(g, L, H) ; rien dans Node. */
export function toile(nom, L, H, dessin, { repete = false, couleur = true } = {}) {
  if (!enPage()) return null;
  return unique(`toile:${nom}`, () => {
    const c = document.createElement('canvas');
    c.width = L; c.height = H;
    dessin(c.getContext('2d'), L, H);
    const t = new THREE.CanvasTexture(c);
    if (couleur) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}

/** Bruit de valeur (0 à 1) périodique en u, `p` × `q` cases, `o` octaves. */
export function bruit(graine, p, q, o = 4) {
  const h = hasard(graine);
  const T = Array.from({ length: o }, (_, k) => { const n = p << k, m = (q << k) + 1; return { n, m, t: Float32Array.from({ length: n * m }, h) }; });
  const l = (x) => x * x * (3 - 2 * x);
  return (u, v) => {
    let r = 0, w = 0, a = 1;
    for (const { n, m, t } of T) {
      const x = (u - Math.floor(u)) * n, y = Math.min(0.9999, Math.max(0, v)) * (m - 1), i = Math.floor(x) % n, j = Math.floor(y), i1 = (i + 1) % n, fx = l(x - Math.floor(x)), fy = l(y - j);
      r += a * ((t[j * n + i] * (1 - fx) + t[j * n + i1] * fx) * (1 - fy) + (t[(j + 1) * n + i] * (1 - fx) + t[(j + 1) * n + i1] * fx) * fy);
      w += a; a *= 0.56;
    }
    return r / w;
  };
}

/**
 * Voile de saleté : couleur [r, v, b] posée avec l'opacité force(u, v, n) (0 à 1), n étant un bruit ; u, v comme les
 * coordonnées de texture (v = 0 en bas). Calculé en petit puis agrandi en douceur.
 */
export function voile(g, L, H, rvb, force, { graine = 1, p = 8, q = 4, o = 5, l = 384, h = 192 } = {}) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(l, h), n = bruit(graine, p, q, o);
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
    const u = (i + 0.5) / l, v = 1 - (j + 0.5) / h, k = (j * l + i) * 4;
    im.data[k] = rvb[0]; im.data[k + 1] = rvb[1]; im.data[k + 2] = rvb[2];
    im.data[k + 3] = 255 * Math.min(1, Math.max(0, force(u, v, n(u, v))));
  }
  x.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, L, H);
}

/** Grains et petites projections : n points de rayon jusqu'à r px, densité(u, v) entre 0 et 1. */
export function grains(g, L, H, n, r, couleur, densite = () => 1, graine = 3) {
  const h = hasard(graine);
  for (let i = 0; i < n; i++) {
    const u = h(), v = h(), t = h() ** 4;
    if (h() > densite(u, v)) continue;
    g.fillStyle = `rgba(${couleur},${0.25 + 0.6 * h()})`;
    g.beginPath(); g.ellipse(u * L, (1 - v) * H, 0.4 + r * t, 0.4 + r * t * (0.5 + 0.5 * h()), h() * 3, 0, 7); g.fill();
  }
}

/** Éraflures fines : n traits de longueur l px, autour de l'angle a. */
export function eraflures(g, L, H, n, l, couleur, { a = 0, jeu = 0.5, zone = () => 1, e = 1, graine = 5 } = {}) {
  const h = hasard(graine);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = h(), v = h(), t = a + (h() - 0.5) * 2 * jeu, d = l * (0.15 + h() ** 2);
    if (h() > zone(u, v)) continue;
    g.strokeStyle = `rgba(${couleur},${0.15 + 0.5 * h()})`; g.lineWidth = e * (0.4 + h());
    const x = u * L, y = (1 - v) * H, b = (h() - 0.5) * d * 0.2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * 0.5 * Math.cos(t) - b * Math.sin(t), y + d * 0.5 * Math.sin(t) + b * Math.cos(t), x + d * Math.cos(t), y + d * Math.sin(t)); g.stroke();
  }
}

/**
 * Coulures d'un liquide sale sous un bord (v0) : filets de largeur, de longueur et de force toutes différentes, par paquets,
 * qui s'effacent vers le bas ; tirés d'un bruit, sans forme répétée. long : longueur au plus (part de la hauteur).
 */
export function ruissellement(g, L, H, rvb, v0, { graine = 1, long = 0.2, force = 0.5, seuil = 0.55, paquets = 7, fins = 130, l = 2048, h = 512 } = {}) {
  const gros = bruit(graine, paquets, 1, 2), fin = bruit(graine + 1, fins, 1, 2), lg = bruit(graine + 2, fins >> 1, 1, 2), grain = bruit(graine + 3, fins, 14, 2), derive = bruit(graine + 4, 24, 5, 2);
  voile(g, L, H, rvb, (u, v) => {
    const q = u + 0.004 * (derive(u, v) - 0.5), t = (v0 - v) / (long * (0.12 + 0.88 * lg(q, 0) ** 1.6) * (0.35 + 0.65 * gros(q, 0)));
    if (t < 0 || t > 1) return 0;
    return force * lisse(seuil, seuil + 0.22, fin(q, 0) * 0.62 + gros(q, 0) * 0.38) * (1 - t) ** 0.8 * lisse(0, 0.06, t) * (0.45 + 0.9 * grain(q, v));
  }, { graine, p: 2, q: 2, o: 1, l, h });
}
/** Frottements : groupes de petites marques inégales et brisées, là où un objet a raclé (zone : 0 à 1). d : étendue d'un groupe (px). */
export function frottis(g, L, H, n, d, couleur, { graine = 1, zone = () => 1, force = 0.4, e = 1.6, penche = 0.35 } = {}) {
  const h = hasard(graine); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let u = h(), v = h(); for (let k = 0; k < 12 && h() > zone(u, v); k++) { u = h(); v = h(); }
    const a = (h() < 0.7 ? 0 : Math.PI / 2) + (h() - 0.5) * 2 * penche, m = 3 + Math.floor(20 * h() ** 2), D = d * (0.3 + h()), c = Math.cos(a), s = Math.sin(a);
    for (let k = 0; k < m; k++) {
      const p = (h() + h() - 1) * D * 0.4, q = (h() + h() - 1) * D * 0.7, l = D * (0.05 + 0.5 * h() ** 3), f = force * (0.25 + 0.75 * h()), b = (h() - 0.5) * 0.12;
      let x = u * L + q * c - p * s, y = (1 - v) * H + q * s + p * c;
      const pas = 3 + 3 * h(); for (let t = 0; t < l; t += pas) {
        const o = Math.sin(Math.PI * Math.min(1, (t + pas) / l)) * (h() < 0.2 ? 0 : 1);
        g.strokeStyle = `rgba(${couleur},${f * o})`; g.lineWidth = e * (0.35 + 0.9 * h()); g.beginPath(); g.moveTo(x, y); x += pas * Math.cos(a + b * t / l); y += pas * Math.sin(a + b * t / l); g.lineTo(x, y); g.stroke();
      }
    }
  }
}

/** Griffes isolées : traits courbes, effilés aux deux bouts, de longueurs et de sens tous différents ; jamais en paquet. lmax en px. */
export function griffes(g, L, H, n, lmax, couleur, { graine = 1, zone = () => 1, force = 0.45, e = 1.6 } = {}) {
  const h = hasard(graine);
  for (let i = 0; i < n; i++) {
    let u = h(), v = h(); for (let k = 0; k < 16 && h() > zone(u, v); k++) { u = h(); v = h(); }
    const l = lmax * (0.12 + 0.88 * h() ** 2.5), a = (h() < 0.65 ? 0.25 : 1.35) * (h() < 0.5 ? -1 : 1) * (0.2 + 1.2 * h()), b = (h() - 0.5) * 1.1, w = e * (0.5 + h()), m = 14, A = [], B = [];
    let x = u * L, y = (1 - v) * H;
    for (let k = 0; k <= m; k++) { const t = k / m, q = a + b * t, d = w * Math.sin(Math.PI * t) ** 0.7 * (0.7 + 0.5 * h()) / 2; A.push([x - d * Math.sin(q), y + d * Math.cos(q)]); B.unshift([x + d * Math.sin(q), y - d * Math.cos(q)]); x += (l / m) * Math.cos(q); y += (l / m) * Math.sin(q); }
    g.fillStyle = `rgba(${couleur},${force * (0.4 + 0.6 * h())})`; g.beginPath(); for (const p of [...A, ...B]) g.lineTo(...p); g.fill();
  }
}
/**
 * Taches franches : plaques à bord net et découpé, plus denses sur leur pourtour, tirées d'un seuil sur un bruit rond (px, py
 * cases en u et v). quantite(u, v) : 0 rien, 1 presque tout couvert ; bord : douceur du contour.
 */
export function taches(g, L, H, rvb, quantite, { graine = 1, p = 9, q = 4, o = 6, force = 0.6, bord = 0.03, l = 2048, h = 1024 } = {}) {
  const fond = bruit(graine + 1, p * 3, q * 3, 3);
  voile(g, L, H, rvb, (u, v, n) => { const c = quantite(u, v), s = 0.78 - 0.45 * c, t = lisse(0, 0.08, c) * lisse(s, s + bord, n); return t && force * t * (0.35 + 0.65 * lisse(0.25, 0.75, fond(u, v)) + 0.3 * lisse(s + 2.5 * bord, s, n)); }, { graine, p, q, o, l, h });
}

/** Police des étiquettes. */
export const POLICE = '"Arial Black", "Helvetica Neue", Helvetica, Arial, sans-serif';
/** Texte centré qui tient dans la largeur `max` (px). */
export function texte(g, mots, x, y, corps, max, { graisse = 900, police = POLICE, couleur = '#111' } = {}) {
  g.fillStyle = couleur; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${graisse} ${corps}px ${police}`;
  const w = g.measureText(mots).width;
  if (w > max) g.font = `${graisse} ${(corps * max) / w}px ${police}`;
  g.fillText(mots, x, y);
}
/** Matière d'une étiquette ou d'un papier imprimé. */
export const imprime = (nom, map, params = {}) => unique(nom, () => new THREE.MeshPhysicalMaterial({ ...(map ? { map } : {}), color: 0xffffff, metalness: 0, roughness: 0.5, ...params }));
