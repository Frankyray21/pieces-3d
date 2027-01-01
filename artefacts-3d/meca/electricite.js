// Alimentation 600 V d'une foreuse électrique : câble à six conducteurs, coffret (disjoncteur à boîtier moulé, tore, démarreur, commande 120 V)
// et moteur à cage ouvert. Aussi : l'appareillage électrique dont coffrets.js remplit les coffrets détaillés.
// Principe d'après le schéma du panneau de la STM-1500 (page P095) ; les couleurs des fils sont celles du dessin, pas celles des vrais fils
// (le rouge et le bleu restent à l'huile), et la disposition dans ce coffret-ci est schématique.
// Repère du coffret : X vers la droite, Y vers le haut, Z vers la porte ; 0,62 × 0,82 × 0,26 m. Sur une foreuse, options.lieu donne la place
// du vrai coffret et du vrai moteur (placeElectrique). Dans le coffret, les cotes des tracés sont en centimètres.
import * as THREE from 'three';
import { M, TAU, RAD, groupe, maille, en, barre, bague, revol, souder, plaque, part, borne } from './outils.js';
import { billes, clavette, couronneVis, vis } from './quincaillerie.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const COULEURS = { phases: ['#ff9640', '#ffd23a', '#b98aff'], terre: '#46c56b', controle: '#f2f5f8' };
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };

// ------------------------------------------------------------------ une pièce d'appareillage : une seule maille
// Chaque morceau garde sa couleur aux sommets (r, g, b) ; a dit la matière : de 0 (plastique) à 0,4 (métal), 0,6 témoin de marche, 0,8 témoin de défaut.
export const TEINTES = {
  noir: [0x25292e, 0], boitier: [0x3a4149, 0], gris: [0x808a93, 0], clair: [0xcfd4d8, 0], blanc: [0xf2f3f4, 0], beige: [0xd9d0b8, 0], jaune: [0xf2bb1d, 0], rouge: [0xc8231d, 0], vert: [0x2f9a5b, 0], sarcelle: [0x2f8f8a, 0], ambre: [0x9a5f24, 0], vide: [0x0d0f11, 0], tole: [0xc4c9cd, 0.06], platine: [0xaeb6bc, 0.14], goulotte: [0xa9b1b8, 0], carte: [0x1f6b46, 0],
  acier: [0xb4bac0, 0.4], sombre: [0x5b6269, 0.34], zingue: [0xc8cac2, 0.34], alu: [0xc3c9ce, 0.3], cuivre: [0xc8743a, 0.34], laiton: [0xd2ad4a, 0.34],
  ledVert: [0x3fe07a, 0.6], ledJaune: [0xffc63d, 0.6], ledRouge: [0xff4134, 0.8], ecran: [0x9fe6c8, 0.6],
};
const T = TEINTES, BLANC = [0.004, 0.996]; // BLANC : coin blanc de l'image des étiquettes
const lineaires = new Map(), rgb = (c) => { let q = lineaires.get(c); if (!q) { const k = new THREE.Color(c); lineaires.set(c, (q = [k.r, k.g, k.b])); } return q; };
const cadre = (x0, x1, y0, y1, c = 0) => (c > 0 ? [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const rond = (x, y, r, n = 14, a = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a + (i / n) * TAU), y + r * Math.sin(a + (i / n) * TAU)]);
/** Ligne brisée aux coins arrondis (rayon r), pour un fil ou un câble. Un point marqué « cache » le reste : il est dans une gaine fermée. */
export function plier(pts, r, n = 3) {
  const marque = (q, c) => { q.cache = !!c; return q; }, v = pts.map((p) => marque(p.isVector3 ? p.clone() : V(...p), p.cache)).filter((p, i, l) => !i || p.distanceTo(l[i - 1]) > 1e-4), out = [v[0]]; if (!(r > 0)) return v;
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), la = a.length(), lb = b.length();
    const e = out.at(-1).clone().sub(v[i]), { cache } = v[i]; if (cache === v[i - 1].cache && cache === v[i + 1].cache && e.dot(b) / (e.length() * lb || 1) < -0.9995) continue; // droit depuis le dernier point gardé
    if (a.dot(b) / (la * lb) < -0.998) { out.push(v[i]); continue; } // courbe douce, déjà découpée
    const q = Math.min(r, la * 0.48, lb * 0.48), A = v[i].clone().addScaledVector(a, q / la), B = v[i].clone().addScaledVector(b, q / lb);
    for (let j = 0; j <= n; j++) { const t = j / n; out.push(marque(A.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(v[i], 2 * t * (1 - t)).addScaledVector(B, t * t), cache)); }
  }
  out.push(v.at(-1)); return out;
}
/** Rassemble des morceaux de toutes couleurs en une maille. e : unité des cotes (0,01 : le centimètre). */
export function lot(e = 0.01) {
  const P = [], N = [], C = [], U = [], F = [], I = [], v = V(), w = V(), n3 = new THREE.Matrix3(); let m = null, of = 0, og = 0;
  const som = (x, y, z, a, b, c, t, u = BLANC[0], q = BLANC[1], f = of, g = og) => {
    if (m) { v.set(x, y, z).applyMatrix4(m); w.set(a, b, c).applyMatrix3(n3).normalize(); P.push(v.x * e, v.y * e, v.z * e); N.push(w.x, w.y, w.z); } else { P.push(x * e, y * e, z * e); N.push(a, b, c); }
    const k = rgb(t[0]); C.push(k[0], k[1], k[2], t[1]); U.push(u, q); F.push(f, g); return P.length / 3 - 1;
  };
  const quad = (i) => I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  const sous = (q, f) => { const avant = m; m = avant ? avant.clone().multiply(q) : q; n3.getNormalMatrix(m); f(); m = avant; if (m) n3.getNormalMatrix(m); return L; };
  const L = {
    vide: () => !I.length,
    /** Genre (0 ou 1) et phase (0 à 1) de la lueur des morceaux qui suivent : matOnde. */
    onde(f, g) { of = f; og = g; return L; },
    /** Trace f dans un repère déplacé (x, y, z) et tourné (degrés). */
    pose: (x, y, z, rx, ry, rz, f) => sous(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx * RAD, ry * RAD, rz * RAD)).setPosition(x, y, z), f),
    /** Prisme droit le long de Z, de contour S (sens direct) ; ch : arête de devant cassée ; tf : teinte de la face de devant. */
    prisme(S, z0, z1, t, ch = 0, tf = t, dos = false) {
      const K = S.length, z = z1 - ch, r = Math.SQRT1_2, ne = S.map((p, i) => { const q = S[(i + 1) % K], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
      const devant = ch ? S.map((p, i) => { const a = ne[(i + K - 1) % K], b = ne[i], d = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] - ((a[0] + b[0]) / d) * ch, p[1] - ((a[1] + b[1]) / d) * ch]; }) : S;
      const doux = (i, j) => { const a = ne[i], b = ne[j]; if (a[0] * b[0] + a[1] * b[1] < 0.8) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
      for (let i = 0; i < K; i++) {
        const j = (i + 1) % K, p = S[i], q = S[j], a = doux(i, (i + K - 1) % K), b = doux(i, j);
        const s = som(p[0], p[1], z0, a[0], a[1], 0, t); som(q[0], q[1], z0, b[0], b[1], 0, t); som(q[0], q[1], z, b[0], b[1], 0, t); som(p[0], p[1], z, a[0], a[1], 0, t); quad(s);
        if (ch) { const g = devant[i], h = devant[j], k = som(p[0], p[1], z, a[0] * r, a[1] * r, r, t); som(q[0], q[1], z, b[0] * r, b[1] * r, r, t); som(h[0], h[1], z1, b[0] * r, b[1] * r, r, t); som(g[0], g[1], z1, a[0] * r, a[1] * r, r, t); quad(k); }
      }
      const d = P.length / 3; for (const p of devant) som(p[0], p[1], z1, 0, 0, 1, tf); for (let i = 1; i < K - 1; i++) I.push(d, d + i, d + i + 1);
      if (dos) { const b = P.length / 3; for (const p of S) som(p[0], p[1], z0, 0, 0, -1, t); for (let i = 1; i < K - 1; i++) I.push(b, b + i + 1, b + i); }
      return L;
    },
    boite: (x0, x1, y0, y1, z0, z1, t, ch = 0, tf = t, dos = false) => L.prisme(cadre(x0, x1, y0, y1, ch * 0.7), z0, z1, t, ch, tf, dos),
    /** Prisme le long de X, de contour [[y, z], ...]. */
    prismeX: (S, x0, x1, t) => sous(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1), () => L.prisme(S, x0, x1, t, 0, t, true)),
    quadri(a, b, c, d, n, t) { const s = som(...a, ...n, t); som(...b, ...n, t); som(...c, ...n, t); som(...d, ...n, t); const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2]; if (k > 0) quad(s); else I.push(s, s + 2, s + 1, s, s + 3, s + 2); return L; },
    rond: (x, y, r, z0, z1, t, n = 14, ch = 0, tf = t) => L.prisme(rond(x, y, r, n), z0, z1, t, ch, tf),
    /** Cylindre de A à B. */
    cyl(A, B, r, t, n = 10, ch = 0) { const a = V(...A), d = V(...B).sub(a), l = d.length(); return sous(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.divideScalar(l))).setPosition(a), () => L.prisme(rond(0, 0, r, n), 0, l, t, ch, t, true)); },
    plat(x0, x1, y0, y1, z, t) { const s = som(x0, y0, z, 0, 0, 1, t); som(x1, y0, z, 0, 0, 1, t); som(x1, y1, z, 0, 0, 1, t); som(x0, y1, z, 0, 0, 1, t); quad(s); return L; },
    /** Étiquette gravée, au plus lx × ly ; q : case de la planche ({ u0, v0, u1, v1, a : largeur sur hauteur }). */
    etiquette(q, x, y, z, lx, ly) { if (!q) return L; const h = Math.min(ly, lx / q.a), l = h * q.a, t = T.blanc, s = som(x - l / 2, y - h / 2, z, 0, 0, 1, t, q.u0, q.v0); som(x + l / 2, y - h / 2, z, 0, 0, 1, t, q.u1, q.v0); som(x + l / 2, y + h / 2, z, 0, 0, 1, t, q.u1, q.v1); som(x - l / 2, y + h / 2, z, 0, 0, 1, t, q.u0, q.v1); quad(s); return L; },
    vis(x, y, z, r = 0.3, t = T.zingue) { L.rond(x, y, r, z, z + r * 0.55, t, 8); return L.plat(x - r * 0.75, x + r * 0.75, y - r * 0.15, y + r * 0.15, z + r * 0.56, T.vide); },
    /** Vis à tête hexagonale creuse d'une cosse. */
    chc(x, y, z, r = 0.45, t = T.sombre) { L.rond(x, y, r, z, z + r * 0.5, t, 12); return L.prisme(rond(x, y, r * 0.5, 6), z + r * 0.5, z + r * 0.51, T.vide); },
    boulon(x, y, z, r = 0.5, t = T.zingue) { L.rond(x, y, r * 1.25, z, z + r * 0.18, t, 14); return L.prisme(rond(x, y, r, 6), z + r * 0.18, z + r * 0.9, t, r * 0.12); },
    /** Morceau déjà fait (géométrie de three) ; q : sa place. */
    geo(g, t, q = null) { const f = () => { const p = g.attributes.position, n = g.attributes.normal, x = g.index, s = P.length / 3; for (let i = 0; i < p.count; i++) som(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), t); const c = x ? x.count : p.count; for (let i = 0; i < c; i++) I.push(s + (x ? x.getX(i) : i)); }; if (q) sous(q, f); else f(); return L; },
    /** Secteur d'anneau (rayons r0 à r1, angles a0 à a1 en degrés, 0 : vers haut) balayé le long de pts ; r0 = 0 et un tour complet : fil plein.
     *  lam : longueur d'une onde de lumière ; ph : décalage de la phase (0 à 1) ; sens : du début à la fin (1) ou l'inverse. */
    fil(pts, r, t, { r0 = 0, a0 = 0, a1 = 360, n = 6, lam = 7, ph = 0, sens = 1, s0 = 0, pli = 0.8, plis = 3, haut = null, bouts = 0, tc = t, onde = null } = {}) {
      const Q = plier(pts, pli, plis), K = Q.length, tours = a1 - a0 >= 360, pas = tours ? n : n + 1, D = Q.map((p, i) => Q[Math.min(K - 1, i + 1)].clone().sub(Q[Math.max(0, i - 1)]).normalize()); let s = s0;
      const u = (haut ? V(...haut) : Math.abs(D[0].y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0)), a = V(), b = V(), anneaux = [];
      u.addScaledVector(D[0], -u.dot(D[0])).normalize();
      for (let i = 0; i < K; i++) {
        if (i) { s += Q[i].distanceTo(Q[i - 1]); u.addScaledVector(D[i], -u.dot(D[i])).normalize(); }
        b.crossVectors(D[i], u); const rang = [];
        for (const [R, k] of r0 > 0 ? [[r, 1], [r0, -1]] : [[r, 1]]) { const d = P.length / 3; for (let j = 0; j < pas + (tours ? 1 : 0); j++) { const g = (a0 + ((a1 - a0) * (tours ? j % n : j)) / n) * RAD; a.copy(u).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)); som(Q[i].x + a.x * R, Q[i].y + a.y * R, Q[i].z + a.z * R, a.x * k, a.y * k, a.z * k, k > 0 ? t : tc, BLANC[0], BLANC[1], onde ?? (sens * s) / lam, ph); } rang.push(d); }
        anneaux.push(rang);
      }
      const nj = tours ? n : pas - 1;
      for (let i = 1; i < K; i++) for (let c = 0; c < anneaux[i].length && !(Q[i - 1].cache && Q[i].cache); c++) { const A = anneaux[i - 1][c], B = anneaux[i][c]; for (let j = 0; j < nj; j++) if (c) I.push(A + j, B + j, A + j + 1, B + j, B + j + 1, A + j + 1); else I.push(A + j, A + j + 1, B + j, B + j, A + j + 1, B + j + 1); }
      if (!tours && r0 > 0) for (const [j, k] of [[0, -1], [n, 1]]) { // tranches de la gaine ouverte
        const g = (a0 + ((a1 - a0) * j) / n) * RAD, d = P.length / 3; u.copy(haut ? V(...haut) : Math.abs(D[0].y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0));
        for (let i = 0; i < K; i++) { u.addScaledVector(D[i], -u.dot(D[i])).normalize(); b.crossVectors(D[i], u); a.copy(b).multiplyScalar(Math.cos(g)).addScaledVector(u, -Math.sin(g)).multiplyScalar(k); for (const R of [r, r0]) som(Q[i].x + (u.x * Math.cos(g) + b.x * Math.sin(g)) * R, Q[i].y + (u.y * Math.cos(g) + b.y * Math.sin(g)) * R, Q[i].z + (u.z * Math.cos(g) + b.z * Math.sin(g)) * R, a.x, a.y, a.z, tc); }
        for (let i = 1; i < K; i++) { const o = d + 2 * i; if (k > 0) I.push(o - 2, o - 1, o, o, o - 1, o + 1); else I.push(o - 2, o, o - 1, o, o + 1, o - 1); }
      }
      if (bouts) for (const [i, k] of [[0, -1], [K - 1, 1]]) { if (!(bouts & (k > 0 ? 2 : 1))) continue; const d = D[i].clone().multiplyScalar(k), c = P.length / 3, f = onde ?? (sens * (i ? s : s0)) / lam, l = anneaux[i], total = tours ? n + 1 : pas; // faces des deux bouts
        for (const q of l) for (let j = 0; j < total; j++) { const o = (q + j) * 3; P.push(P[o], P[o + 1], P[o + 2]); N.push(d.x, d.y, d.z); const h = rgb(tc[0]); C.push(h[0], h[1], h[2], tc[1]); U.push(...BLANC); F.push(f, ph); }
        if (l.length > 1) for (let j = 0; j < total - 1; j++) { const x = c + j, y = c + total + j; if (k > 0) I.push(x, y + 1, y, x, x + 1, y + 1); else I.push(x, y, y + 1, x, y + 1, x + 1); } else for (let j = 1; j < n - 1; j++) I.push(c, k > 0 ? c + j : c + j + 1, k > 0 ? c + j + 1 : c + j);
      }
      return s;
    },
    fini(mat) { const g = new THREE.BufferGeometry(), A = (l, k) => new THREE.Float32BufferAttribute(l, k); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('color', A(C, 4)); g.setAttribute('uv', A(U, 2)); g.setAttribute('aFil', A(F, 2)); g.setIndex(I); const o = maille(g, mat); o.userData.net = true; return o; },
  };
  return L;
}

// ------------------------------------------------------------------ matières : appareils (nets ou en retrait, témoins allumés ou non), fils, ondes
const RETRAIT = 'vec3(0.40, 0.445, 0.48)'; // gris de la platine : ce qui n'est pas le sujet de l'étape s'y fond
/** Matières des appareils d'un coffret : m(pale, marche, defaut). map : image des étiquettes. */
export function peintures(map = null) {
  const L = new Map(), faire = (pale, a, b) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 1, metalness: 1 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uMarche: { value: a }, uDefaut: { value: b } });
      s.fragmentShader = `uniform float uMarche, uDefaut;\n${s.fragmentShader}`
        .replace('#include <color_fragment>', `#include <color_fragment>\n float verrine = step(0.5, vColor.a), lampe = verrine * mix(uMarche, uDefaut, step(0.7, vColor.a)), metal = min(vColor.a, 0.4) * 2.5 * (1.0 - verrine); diffuseColor.rgb *= 1.0 - 0.72 * verrine * (1.0 - lampe);${pale ? ` diffuseColor.rgb = mix(diffuseColor.rgb, ${RETRAIT}, 0.66 - 0.4 * lampe);` : ''}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = ${pale ? '0.75' : 'mix(0.56, 0.3, metal) - 0.3 * verrine'};`).replace('#include <metalnessmap_fragment>', `float metalnessFactor = ${pale ? '0.1' : 'metal * 0.85'};`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * lampe * ${pale ? '0.35' : '1.5'};`);
    };
    m.customProgramCacheKey = () => `appareil${pale ? '-retrait' : ''}`; return m;
  };
  const q = (pale = 0, a = 0, b = 0) => { const k = 4 * !!pale + 2 * !!a + !!b; if (!L.has(k)) L.set(k, faire(!!pale, +!!a, +!!b)); return L.get(k); };
  q.toutes = () => { for (let k = 0; k < 8; k++) q(k & 4, k & 2, k & 1); return [...L.values()]; }; return q;
}
const uT = { value: 0 }, uAngle = { value: 0 };
/** Fils : hors tension (gris), sous tension (lumière fixe), en charge (impulsions de lumière qui courent dans le sens de l'énergie). */
const matFil = (etat, pale) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 }), k = pale ? 0.35 : 1;
  const corps = [`diffuseColor.rgb = ${pale ? 'vec3(0.16, 0.19, 0.22)' : 'vec3(0.09, 0.112, 0.14)'};`,
    `${pale ? `diffuseColor.rgb = mix(${RETRAIT}, vColor.rgb, 0.45);` : ''} totalEmissiveRadiance += vColor.rgb * ${(0.4 * k).toFixed(3)};`,
    pale ? `diffuseColor.rgb = mix(${RETRAIT}, vColor.rgb, 0.45); totalEmissiveRadiance += vColor.rgb * 0.14;` : 'float o = fract(vFil.x - uT - vFil.y), p = smoothstep(0.0, 0.14, o) * (1.0 - smoothstep(0.34, 0.5, o)); diffuseColor.rgb *= 0.3 + 0.7 * p; totalEmissiveRadiance += vColor.rgb * (0.1 + 1.05 * p) + vec3(0.3) * p * p;', pale ? `diffuseColor.rgb = mix(${RETRAIT}, vColor.rgb, 0.3);` : 'diffuseColor.rgb *= 0.72;'][etat];
  m.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = `attribute vec2 aFil; varying vec2 vFil;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFil = aFil;')}`; s.fragmentShader = `uniform float uT; varying vec2 vFil;\n${s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n ${corps}`)}`; };
  m.customProgramCacheKey = () => `fil-${etat}${pale ? '-retrait' : ''}`; return m;
};
export const FIL = [0, 1, 2, 3].map((e) => [matFil(e, false), matFil(e, true)]);
/** Met un fil dans son état : 0 hors tension, 1 sous tension, 2 en charge, 3 au repos (terre) ; pale : pas le sujet de l'étape. */
export const allumer = (o, etat, pale = false) => { const m = FIL[etat][pale ? 1 : 0]; if (o.material !== m) o.material = m; };
export const pulser = (t) => { uT.value = (t * 1.5) % 4096; };
/** Lueur qui suit l'angle électrique : aFil.y, sa phase (0 à 1) ; aFil.x, 1 : deux alternances, 0 : une seule (thyristor). gain.value : sa force. */
function matOnde(roughness = 0.45) {
  const gain = { value: 0 }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0.1 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uAngle, uGain: gain }); s.vertexShader = `attribute vec2 aFil; varying vec2 vFil;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFil = aFil;')}`; s.fragmentShader = `uniform float uAngle, uGain; varying vec2 vFil;\n${s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float o = cos(6.2831853 * (uAngle - vFil.y)), q = vFil.x > 0.5 ? abs(o) : max(o, 0.0); q = smoothstep(0.25, 1.0, q) * uGain; diffuseColor.rgb *= 0.5 + 0.5 * q; totalEmissiveRadiance += vColor.rgb * q * 1.15 + vec3(0.18) * q * q;')}`; };
  m.customProgramCacheKey = () => 'onde'; return { m, gain };
}
/** Porte des matières qui ne sont pas encore à l'écran : la page les prépare avec les autres (passer devant la foreuse). */
export const reserve = (...m) => { const o = new THREE.Object3D(); o.material = m.flat(); return o; };

// ------------------------------------------------------------------ l'appareillage : chaque appareil se trace dans un lot, en centimètres, dos à la platine (z = 0)
// et rend { w, h, d, n, e, z, et } : taille ; n bornes par rangée, espacées de e, à la profondeur z ; et : place de l'étiquette [x, y, z, largeur, hauteur]. Formes des séries nommées aux manuels, sans marque.
const bornier = (L, n, e, y, z, r = 0.3, t) => { for (let i = 0; i < n; i++) L.vis((i - (n - 1) / 2) * e, y, z, r, t); };
/** Patte de conducteur : bloc d'aluminium d'un disjoncteur de puissance, avec sa vis. */
const cosse = (L, x, y, s, r = 1.05) => { L.boite(x - r, x + r, Math.min(y, y - s * 2.2), Math.max(y, y - s * 2.2), 1, 3.5, T.alu, 0.15); L.chc(x, y - s * 1.1, 3.5, r * 0.55); };
const disjoncteur = (L, { w = 10.5, h = 17, d = 7.2, levier = true } = {}) => { // boîtier moulé à trois pôles
  const a = w / 2, b = h / 2, p = w / 3, c = h * 0.135;
  L.boite(-a, a, -b + c, b - c, 0, d - 1.1, T.noir, 0.35).boite(-a + 0.5, a - 0.5, -b * 0.5, b * 0.52, d - 1.1, d, T.boitier, 0.3);
  for (const s of [-1, 1]) { L.boite(-a, a, s > 0 ? b - c : -b, s > 0 ? b : -b + c, 0, 0.9, T.noir); for (let i = -1; i < 2; i++) cosse(L, i * p, s * (b + 0.1), s, p * 0.33); for (const x of [-a + 0.12, -p / 2, p / 2, a - 0.12]) L.boite(x - 0.12, x + 0.12, s > 0 ? b - c : -b - 0.5, s > 0 ? b + 0.5 : -b + c, 0, d * 0.56, T.noir); }
  for (let i = -1; i < 2; i++) for (let j = 0; j < 4; j++) L.plat(i * p - p * 0.32, i * p + p * 0.32, b - c - 0.5 - j * 0.36, b - c - 0.32 - j * 0.36, d - 1.09, T.vide);
   for (const x of [-1, 0, 1]) { L.rond(x * p * 0.8, -b * 0.56 - 0.5, 0.34, d - 1.1, d - 0.85, T.beige, 10); L.plat(x * p * 0.8 - 0.05, x * p * 0.8 + 0.05, -b * 0.56 - 0.75, -b * 0.56 - 0.4, d - 0.84, T.vide); }
  L.boite(-1.15, 1.15, -1.9, 2.3, d, d + 0.25, T.vide);
  if (levier) L.boite(-0.85, 0.85, 0.5, 1.9, d, d + 2.2, T.clair, 0.2); else L.boite(-2.7, 2.7, -2.2, 2.9, d + 0.2, d + 1.5, T.zingue, 0.15).rond(0, 0, 1.5, d + 1.5, d + 2.2, T.noir, 18, 0.12);
  return { w, h, d, n: 3, e: p, z: 2.3, et: [0, levier ? -b * 0.4 : b * 0.43, d + 0.03, w * 0.66, levier ? 1.6 : 1.5] };
};
const modulaire = (L, n, haut, x0 = 0) => { for (let i = 0; i < n; i++) { const x = x0 + (i - (n - 1) / 2) * 1.78; haut(x); } };
export const APPAREILS = {
  disj: (L, q) => disjoncteur(L, { levier: false, ...q }), disj2: (L, q) => disjoncteur(L, { w: 9, h: 13, d: 6.4, ...q }),
  mcb: (L, { n = 1 } = {}) => { // petit disjoncteur sur rail
    modulaire(L, n, (x) => { L.boite(x - 0.86, x + 0.86, -4.3, 4.3, 0.8, 4.6, T.clair, 0.1).boite(x - 0.86, x + 0.86, -2.3, 2.3, 4.6, 6.6, T.clair, 0.12).boite(x - 0.42, x + 0.42, 0.2, 1.5, 6.6, 7.7, T.boitier, 0.12).plat(x - 0.55, x + 0.55, -0.5, -0.1, 6.61, T.ledJaune); for (const s of [-1, 1]) L.vis(x, s * 3.3, 4.6, 0.36); });
    return { w: 1.78 * n, h: 8.6, d: 7.7, n, e: 1.78, z: 3, et: [0, -1.45, 6.62, 1.78 * n - 0.16, 1] };
  },
  fus: (L, { n = 1 } = {}) => { // porte-fusible à tiroir
    modulaire(L, n, (x) => { L.boite(x - 0.86, x + 0.86, -4.1, 4.1, 0.8, 4, T.beige, 0.1).boite(x - 0.74, x + 0.74, -2.5, 2.5, 4, 5.9, T.boitier, 0.18).boite(x - 0.62, x + 0.62, 1.5, 2.4, 5.9, 6.7, T.boitier, 0.15).plat(x - 0.3, x + 0.3, 0.75, 1.15, 5.92, T.ledJaune); for (const s of [-1, 1]) L.vis(x, s * 3.3, 4, 0.36); });
    return { w: 1.78 * n, h: 8.2, d: 6.7, n, e: 1.78, z: 2.6, et: [0, -1.1, 5.93, 1.78 * n - 0.2, 1] };
  },
  ssw: (L, { ouvert = true, puces = true } = {}) => { // démarreur progressif de 130 à 200 A : 277 × 224 mm
    const a = 11.2, b = 13.85, d = 15;
    for (let i = 0; i < 15; i++) L.boite(-10.4 + i * 1.45, -10 + i * 1.45, -b, b, 0, 4.4, T.alu);
    L.boite(-a, a, -b + 3.3, b - 3.3, 4.4, d, T.boitier, 0.8).boite(-a, a, b - 3.3, b - 0.3, 4.4, 8.6, T.noir, 0.3).boite(-a, a, -b + 0.3, -b + 3.3, 4.4, 8.6, T.noir, 0.3);
    for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { const x = i * 6.4; L.boite(x - 1.3, x + 1.3, s > 0 ? b - 2.6 : -b - 0.6, s > 0 ? b + 0.6 : -b + 2.6, 8.6, 9.1, T.cuivre, 0.1).boulon(x, s * (b - 1), 9.1, 0.62); }
    L.boite(-a + 1, a - 1, 2.9, b - 4.2, d, d + 0.5, T.gris, 0.3).boite(-3.6, 3.6, 3.6, 8.8, d + 0.5, d + 1, T.noir, 0.2).plat(-2.9, 2.9, 6.5, 8.2, d + 1.01, T.ecran);
    for (let i = 0; i < 6; i++) L.rond(-2.2 + (i % 3) * 2.2, 5.6 - Math.floor(i / 3) * 1.2, 0.42, d + 1, d + 1.25, i === 2 ? T.vert : i === 5 ? T.rouge : T.clair, 10);
    if (ouvert) { // façade coupée : trois paires de thyristors entre leurs barres
      L.boite(-9.4, 9.4, -b + 3.9, 2.2, d - 0.1, d + 0.03, T.vide); for (const [x0, x1, y0, y1] of [[-9.8, 9.8, 2.2, 2.6], [-9.8, 9.8, -b + 3.5, -b + 3.9], [-9.8, -9.4, -b + 3.5, 2.6], [9.4, 9.8, -b + 3.5, 2.6]]) L.boite(x0, x1, y0, y1, d, d + 0.35, T.zingue);
      for (let i = -1; i < 2; i++) { const x = i * 6.1; L.boite(x - 1.2, x + 1.2, -b + 4, 2.1, d, d + 0.3, T.cuivre, 0.1); if (puces) for (const s of [-1, 1]) L.rond(x, -4 + s * 2.75, 1.9, d + 0.3, d + 1, T.blanc, 20, 0.2).rond(x, -4 + s * 2.75, 1.25, d + 1, d + 1.15, T.ledJaune, 16); }
    }
    return { w: 22.4, h: 27.7, d: 16, n: 3, e: 6.4, z: 8.85, et: [-7, 7.9, d + 0.52, 5.6, 2.2] };
  },
  cont: (L, { w = 5.5, h = 11.5, pont = false } = {}) => { // contacteur à trois pôles ; son témoin de position est une pièce mobile
    const a = w / 2, b = h / 2, p = w / 3;
    L.boite(-a, a, -b, b, 0, 5, T.noir, 0.2).boite(-a + 0.2, a - 0.2, -b + 2.1, b - 2.1, 5, 8.6, T.boitier, 0.3).boite(-a + 0.5, a - 0.5, -b + 2.6, -b + 3.9, 8.6, 8.75, T.clair);
    for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { L.vis(i * p, s * (b - 1.05), 5, 0.5, T.laiton); if (i < 1) L.boite((i + 0.5) * p - 0.07, (i + 0.5) * p + 0.07, s > 0 ? b - 2.1 : -b, s > 0 ? b : -b + 2.1, 5, 5.9, T.noir); }
    if (pont) { L.boite(-p - 0.5, p + 0.5, b + 0.1, b + 0.8, 4, 4.5, T.cuivre, 0.06); for (let i = -1; i < 2; i++) L.boite(i * p - 0.3, i * p + 0.3, b - 1.6, b + 0.2, 4.9, 5.4, T.cuivre).boite(i * p - 0.3, i * p + 0.3, b + 0.1, b + 0.4, 4.2, 5.4, T.cuivre); }
    L.boite(-1.3, 1.3, -0.4, 2.6, 8.6, 8.7, T.vide); for (const [x, y] of [[-a + 0.75, b - 2.9], [a - 0.75, b - 2.9]]) L.vis(x, y, 8.6, 0.28);
    return { w, h, d: 9.5, n: 3, e: p, z: 3.2, et: [0, -b + 3.25, 8.77, w - 1.2, 1.2], nez: 8.1 };
  },
  ol: (L, { w = 5.5, h = 7.6 } = {}) => { // relais de surcharge accroché sous son contacteur
    const a = w / 2, b = h / 2, p = w / 3;
    for (let i = -1; i < 2; i++) L.boite(i * p - 0.28, i * p + 0.28, b - 1.5, b + 1.4, 2.4, 3, T.cuivre);
    L.boite(-a, a, -b, b - 0.7, 0, 5.6, T.noir, 0.2).boite(-a + 0.2, a - 0.2, -b + 2, b - 0.9, 5.6, 7.4, T.boitier, 0.25);
    L.rond(-a + 1.55, 1.15, 0.95, 7.4, 7.9, T.clair, 16, 0.1).plat(-a + 1.49, -a + 1.61, 1.15, 2, 7.91, T.vide).boite(0.35, 1.25, 1.3, 2, 7.4, 8, T.sarcelle, 0.1).boite(1.45, 2.2, 1.3, 2, 7.4, 7.8, T.rouge, 0.1).boite(0.4, 2.2, 0.2, 0.8, 7.4, 7.5, T.ledRouge);
    bornier(L, 3, p, -b + 1, 5.6, 0.48, T.laiton); return { w, h, d: 8, n: 3, e: p, z: 3.2, et: [0, -b + 2.75, 7.42, w - 1.2, 1.1] };
  },
  rel: (L, { w = 2.7, h = 7.6 } = {}) => { // relais embrochable, capot transparent réduit à ses arêtes ; l'armature est une pièce mobile
    const a = w / 2, b = h / 2, c = a - 0.12, y0 = -1.7, y1 = 2.5;
    L.boite(-a, a, -b, b, 0.8, 2.6, T.noir, 0.12).boite(-a, a, b - 1.25, b, 2.6, 3.3, T.noir, 0.1).boite(-a, a, -b, -b + 2, 2.6, 3.3, T.noir, 0.1); for (const s of [-1, 1]) for (const x of [-a * 0.52, a * 0.52]) L.vis(x, s * (b - 0.62), 3.3, 0.28);
    L.boite(-c, c, y0, y1, 2.6, 2.9, T.boitier); for (const x of [-c, c]) for (const y of [y0, y1]) L.boite(x - 0.05, x + 0.05, y - 0.05, y + 0.05, 2.9, 6.6, T.blanc); for (const y of [y0, y1]) L.boite(-c, c, y - 0.06, y + 0.06, 6.5, 6.62, T.blanc); for (const x of [-c, c]) L.boite(x - 0.06, x + 0.06, y0, y1, 6.5, 6.62, T.blanc);
    L.cyl([0, -1.35, 4.2], [0, 0.35, 4.2], Math.min(0.85, a * 0.62), T.cuivre, 14).cyl([0, -1.5, 4.2], [0, -1.35, 4.2], a * 0.72, T.blanc, 14).cyl([0, 0.35, 4.2], [0, 0.5, 4.2], a * 0.72, T.blanc, 14).boite(-0.3, 0.3, 0.5, 0.72, 2.9, 4.5, T.acier).boite(-0.28, 0.28, 1.9, 2.3, 2.9, 5, T.cuivre).rond(0, 1.9, 0.2, 5, 5.15, T.zingue, 8);
    L.boite(a * 0.2, a * 0.78, 1.95, 2.35, 6.5, 6.75, T.ledVert); return { w, h, d: 7, n: 2, e: w * 0.5, z: 2, et: [0, -b + 1.1, 3.32, w - 0.1, 1.7], armature: true };
  },
  min: (L) => { // minuterie sur rail
    L.boite(-1.1, 1.1, -4.4, 4.4, 0.8, 4.6, T.clair, 0.1).boite(-1.1, 1.1, -2.5, 2.5, 4.6, 6.6, T.clair, 0.12).rond(0, 1.35, 0.72, 6.6, 7, T.blanc, 16, 0.08).plat(-0.06, 0.06, 1.35, 2, 7.01, T.vide).rond(0, -0.2, 0.55, 6.6, 7, T.blanc, 14, 0.08).plat(-0.05, 0.05, -0.2, 0.3, 7.01, T.vide).boite(-0.8, -0.3, -1, -0.75, 6.6, 6.75, T.ledVert);
    for (const s of [-1, 1]) for (const x of [-0.5, 0.5]) L.vis(x, s * 3.4, 4.6, 0.3); return { w: 2.2, h: 8.8, d: 7, n: 2, e: 1, z: 3, et: [0, -1.75, 6.62, 2.1, 1.1] };
  },
  trans: (L, { w = 14, h = 13, d = 10 } = {}) => { // transformateur : tôles empilées, deux bobines sous papier verni, borniers
    const a = w / 2, b = h / 2 - 1.2; for (let i = 0; i < 9; i++) { const z0 = 1 + (i * (d - 2.5)) / 9, z1 = z0 + (d - 2.5) / 9, t = i % 2 ? T.sombre : T.acier; L.boite(-a, a, b - 2.2, b, z0, z1, t).boite(-a, a, -b, -b + 2.2, z0, z1, t).boite(-a, -a + 2, -b + 2.2, b - 2.2, z0, z1, t).boite(a - 2, a, -b + 2.2, b - 2.2, z0, z1, t); }
    for (const s of [-1, 1]) { const x = s * (a - 2) * 0.5, r = (a - 2) * 0.46, y = b - 2.5; L.boite(x - r, x + r, -y, y, 0.4, d, T.beige, 0.9); for (let j = 0; j < 9; j++) L.boite(x - r + 0.5, x + r - 0.5, -y + 0.75 + (j * (2 * y - 1.5)) / 8.6, -y + 1.1 + (j * (2 * y - 1.5)) / 8.6, d - 0.2, d + 0.12, T.cuivre); }
    for (const s of [-1, 1]) { L.boite(-a + 0.6, a - 0.6, s > 0 ? b - 0.3 : -b - 1.6, s > 0 ? b + 1.6 : -b + 0.3, 2, 5, T.noir, 0.15); for (let i = 0; i < 4; i++) L.vis((i - 1.5) * (w / 5), s * (b + 0.65), 5, 0.42, T.laiton); for (const x of [-a + 0.9, a - 0.9]) L.boite(x - 0.9, x + 0.9, s > 0 ? b + 0.2 : -b - 1.4, s > 0 ? b + 1.4 : -b - 0.2, 0, 0.35, T.zingue); }
    return { w, h, d, n: 4, e: w / 5, z: 3.4, et: [0, b - 1.1, d - 1.48, 4, 1.4] };
  },
  tore: (L, { r = 5.4 } = {}) => { // tore de détection : les trois phases passent dedans
    L.geo(revol([[-1.3, r * 0.68], [-1.3, r * 0.94], [-0.95, r], [0.95, r], [1.3, r * 0.94], [1.3, r * 0.68]], M.noir, { n: 40 }).geometry, T.boitier, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0, 0, 3.1 + r * 0.35));
    L.boite(r * 0.74, r * 0.74 + 2, -0.9, 0.9, r * 0.35 + 4.4, r * 0.35 + 6.2, T.clair, 0.12); for (const y of [-0.45, 0.45]) L.vis(r * 0.74 + 1, y, r * 0.35 + 6.2, 0.26); for (const s of [-1, 1]) L.boite(s * r * 0.72 - 0.7, s * r * 0.72 + 0.7, -1.5, 1.5, 0, 0.5, T.zingue).boite(s * r * 0.72 - 0.3, s * r * 0.72 + 0.3, -1.1, 1.1, 0.5, 3, T.noir);
    return { w: 2 * r, h: 3, d: r * 1.4, n: 2, e: 0.9, z: r * 0.35 + 5.2, x: r * 0.74 + 1, et: [0, 0, r * 1.35 + 3.14, 5, 1.5] };
  },
  tc: (L, { e = 3.4 } = {}) => { // trois transformateurs de courant, un par phase
    for (let i = -1; i < 2; i++) { const y = i ? 0.9 : -2.1, x = i * e; L.geo(revol([[-1.1, 0.95], [-1.1, 1.6], [-0.8, 1.9], [0.8, 1.9], [1.1, 1.6], [1.1, 0.95]], M.noir, { n: 24 }).geometry, T.noir, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, y, 2.3)); L.boite(x - 1.9, x + 1.9, y - 0.25, y + 0.25, 0, 0.35, T.zingue).vis(x - 1.1, y + 0.4, 4.1, 0.2).vis(x + 1.1, y + 0.4, 4.1, 0.2); }
    return { w: 2 * e + 3.8, h: 5.4, d: 4.3, n: 3, e, z: 2.3, et: [e, -2.3, 2.6, 3.4, 1.2] };
  },
  trd: (L, { w = 6.5, h = 6 } = {}) => { const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, 0, 3.2, T.boitier, 0.2).boite(-a + 0.25, a - 0.25, -b + 1.5, b - 1.5, 3.2, 3.4, T.clair, 0).boite(a * 0.55, a * 0.75, -0.35, 0.1, 3.4, 3.5, T.ledVert); for (const s of [-1, 1]) { const n = Math.round(w / 1.2); L.boite(-a + 0.3, a - 0.3, s > 0 ? b - 1.35 : -b + 0.15, s > 0 ? b - 0.15 : -b + 1.35, 3.2, 4.3, T.vert, 0.08); bornier(L, n, 1.15, s * (b - 0.75), 4.3, 0.26); } return { w, h, d: 4.3, n: Math.round(w / 1.2), e: 1.15, z: 3.7, et: [-w * 0.1, 0, 3.42, w * 0.6, 1.4] }; },
  det: (L) => { // surveillance des trois phases
    L.boite(-1.25, 1.25, -4.9, 4.9, 0.8, 4.6, T.clair, 0.1).boite(-1.25, 1.25, -3, 3, 4.6, 7, T.clair, 0.12); for (const y of [1.9, 0.5]) L.rond(0, y, 0.5, 7, 7.35, T.blanc, 12, 0.06).plat(-0.05, 0.05, y, y + 0.45, 7.36, T.vide); L.boite(-0.8, -0.3, -0.75, -0.5, 7, 7.12, T.ledVert).boite(0.3, 0.8, -0.75, -0.5, 7, 7.12, T.ledJaune); for (const s of [-1, 1]) for (const x of [-0.6, 0.6]) L.vis(x, s * 4, 4.6, 0.3);
    return { w: 2.5, h: 9.8, d: 7.3, n: 2, e: 1.2, z: 3, et: [0, -1.9, 7.02, 2.4, 1.1] };
  },
  bender: (L) => { // relais de fuite à la terre : écran, voyants, touches d'essai et de réarmement
    L.boite(-1.8, 1.8, -4.5, 4.5, 0.8, 4.6, T.gris, 0.1).boite(-1.8, 1.8, -2.9, 2.9, 4.6, 7, T.gris, 0.15).boite(-1.35, 1.35, 0.35, 1.75, 7, 7.06, T.ecran); [T.ledVert, T.ledRouge, T.ledRouge].forEach((t, i) => L.rond(-0.9 + i * 0.9, 2.3, 0.2, 7, 7.12, t, 8)); [T.clair, T.sarcelle].forEach((t, i) => L.rond(-0.7 + i * 1.4, -0.4, 0.36, 7, 7.3, t, 12)); for (const s of [-1, 1]) bornier(L, 3, 1.1, s * 3.7, 4.6, 0.3);
    return { w: 3.6, h: 9, d: 7.3, n: 3, e: 1.1, z: 3, et: [0, -1.9, 7.03, 3.4, 1.15] };
  },
  zener: (L) => { // diode de fin de boucle, sur sa plaque isolante
    L.boite(-2.3, 2.3, -2.6, 2.6, 0, 0.5, T.carte, 0.1).boite(-1.5, 1.5, -0.3, 1.5, 0.5, 1, T.alu); for (let i = 0; i < 6; i++) L.boite(-1.45 + i * 0.56, -1.25 + i * 0.56, -0.3, 1.5, 1, 2.1, T.alu); L.cyl([-1.9, 0.6, 2.7], [1.9, 0.6, 2.7], 0.09, T.acier, 6).cyl([-0.85, 0.6, 2.7], [0.85, 0.6, 2.7], 0.55, T.noir, 14, 0.1).cyl([0.35, 0.6, 2.7], [0.58, 0.6, 2.7], 0.57, T.blanc, 14);
    for (const s of [-1, 1]) { L.boite(s * 1.75 - 0.35, s * 1.75 + 0.35, 0.2, 1, 0.5, 2.8, T.laiton).vis(s * 1.75, 0.6, 2.8, 0.3); } return { w: 4.6, h: 5.2, d: 3.3, n: 2, e: 3.5, z: 1.6, et: [0, -1.65, 0.52, 4.3, 1.25] };
  },
  ps: (L, { w = 11.5, h = 12.7, d = 9 } = {}) => { // alimentation à courant continu, capot perforé
    const a = w / 2, b = h / 2, n = Math.max(4, Math.round((h - 5) / 0.9)); L.boite(-a, a, -b + 1.6, b - 0.2, 0.6, d, T.tole, 0.25).boite(-a + 0.3, a - 0.3, -b, -b + 1.7, 0.6, 3.6, T.noir, 0.1); for (let i = 0; i < n; i++) L.plat(-a + 1, a - 1, b - 1.3 - i * 0.9, b - 0.95 - i * 0.9, d + 0.01, T.boitier); for (let i = 0; i < 7; i++) L.vis((i - 3) * ((w - 1.6) / 7), -b + 0.8, 3.6, 0.36);
    L.boite(a - 1.5, a - 1, -b + 2.1, -b + 2.5, d, d + 0.15, T.ledVert); return { w, h, d, n: 7, e: (w - 1.6) / 7, z: 2.2, bas: true, et: [-0.5, -b + 2.95, d + 0.02, w * 0.66, 2] };
  },
  plc: (L, { w = 15, h = 17 } = {}) => { // automate : boîtier d'aluminium nervuré et connecteurs
    const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, 0, 3.4, T.boitier, 0.3).boite(-a + 0.8, a - 0.8, -b + 4, b - 0.8, 3.4, 4.2, T.noir, 0.2); for (let i = 0; i < 6; i++) L.boite(-a + 1.6, a - 1.6, b - 4.2 - i * 0.9, b - 3.8 - i * 0.9, 4.2, 4.6, T.boitier); for (const s of [-1, 1]) { L.boite(s * w * 0.25 - w * 0.2, s * w * 0.25 + w * 0.2, -b + 0.4, -b + 3.4, 3.4, 5.4, T.noir, 0.2); for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) L.plat(s * w * 0.25 - w * 0.16 + j * w * 0.058, s * w * 0.25 - w * 0.16 + j * w * 0.058 + 0.4, -b + 1 + i * 1, -b + 1.4 + i * 1, 5.41, T.laiton); }
    for (let i = 0; i < 8; i++) L.boite(-a + 1.4 + i * 1, -a + 1.9 + i * 1, b - 1.9, b - 1.5, 4.2, 4.35, i < 4 ? T.ledVert : T.ledJaune); return { w, h, d: 5.4, n: 10, e: w / 12, z: 4.4, bas: true, et: [0, b - 2.95, 4.62, Math.min(w - 1.8, 7), 1.6] };
  },
  radio: (L, { w = 11, h = 16 } = {}) => { const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, 0, 6.2, T.gris, 0.5).boite(-a + 0.9, a - 0.9, -b + 3, b - 1.4, 6.2, 6.6, T.boitier, 0.2).cyl([-a + 1.6, b, 3.2], [-a + 1.6, b + 1, 3.2], 0.55, T.laiton, 10).cyl([-a + 1.6, b + 1, 3.2], [-a + 1.6, b + 4.6, 3.2], 0.36, T.noir, 8, 0.1); for (let i = 0; i < 4; i++) L.boite(-a + 1.6 + i * 1.1, -a + 2.1 + i * 1.1, b - 2.6, b - 2.2, 6.6, 6.72, T.ledVert); for (let i = 0; i < 3; i++) L.cyl([(i - 1) * 3, -b - 0.7, 3], [(i - 1) * 3, -b, 3], 0.9, T.noir, 12); return { w, h, d: 6.7, n: 3, e: 3, z: 3, bas: true, et: [0, 0.4, 6.62, w - 2.4, 1.8] }; },
  born: (L, { n = 22 } = {}) => { // bornes numérotées sur rail ; les deux dernières, vert et jaune, sont à la terre
    const e = 0.62, a = (n * e) / 2; for (const s of [-1, 1]) L.boite(s * (a + 0.4) - 0.4, s * (a + 0.4) + 0.4, -1.7, 1.7, 0.8, 4, T.boitier, 0.1);
    for (let i = 0; i < n; i++) { const x = -a + (i + 0.5) * e, t = i > n - 3 ? T.vert : i % 6 === 5 ? T.gris : T.beige; L.boite(x - 0.28, x + 0.28, -2.6, 2.6, 0.8, 3, t).boite(x - 0.28, x + 0.28, -1.3, 1.3, 3, 4.5, t, 0.06).plat(x - 0.2, x + 0.2, 0.55, 1.1, 4.51, T.blanc); for (const s of [-1, 1]) L.rond(x, s * 1.95, 0.2, 3, 3.1, T.zingue, 6); } return { w: n * e + 1.6, h: 5.2, d: 4.5, n, e, z: 2.2, et: [0, -0.5, 4.53, Math.min(6, n * e), 0.95] };
  },
  col: (L, { h = 30, e = 1 } = {}) => { // colonne de bornes à étage, fils à gauche et à droite
    const n = Math.floor((h - 1.4) / e), b = (n * e) / 2; L.boite(-1.75, 1.75, -h / 2, h / 2, 0, 0.8, T.zingue); for (const s of [-1, 1]) L.boite(-2.2, 2.2, s * (b + 0.35) - 0.35, s * (b + 0.35) + 0.35, 0.8, 4.4, T.boitier);
    for (let i = 0; i < n; i++) { const y = b - (i + 0.5) * e, t = i % 7 === 6 ? T.gris : i > n - 3 ? T.vert : T.beige; L.boite(-3.6, 3.6, y - e * 0.45, y + e * 0.45, 0.8, 2.8, t).boite(-2, 2, y - e * 0.45, y + e * 0.45, 2.8, 4.4, t).plat(-0.9, 0.9, y - e * 0.28, y + e * 0.28, 4.41, T.blanc); for (const x of [-2.8, 2.8]) L.plat(x - 0.28, x + 0.28, y - 0.2, y + 0.2, 2.82, T.sombre); }
    return { w: 7.4, h, d: 4.5, n, e, z: 2.2, lat: 3.6, et: [0, h / 2 + 1, 1, 7, 1.6] };
  },
  fb: (L) => { L.boite(-3.5, 3.5, -0.68, 0.68, 0.8, 2.9, T.beige).boite(-1.7, 1.9, -0.68, 0.68, 2.9, 5.2, T.boitier, 0.12).boite(-1.4, -1, -0.25, 0.25, 5.2, 5.35, T.ledVert); for (const x of [-2.7, 2.7]) L.vis(x, 0, 2.9, 0.3); return { w: 7, h: 1.4, d: 5.4, n: 1, e: 1, z: 2.1, lat: 3.5, et: [0.5, 0, 5.22, 2.4, 1.1] }; }, // borne à fusible
  tc1: (L, { haut = 3 } = {}) => { L.geo(revol([[-1.2, 1], [-1.2, 2], [-0.9, 2.3], [0.9, 2.3], [1.2, 2], [1.2, 1]], M.noir, { n: 24 }).geometry, T.boitier, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0, 0, haut)); L.boite(1.9, 4.5, -1.1, 1.1, haut - 1.4, haut + 1.6, T.clair, 0.12).vis(2.7, 0.75, haut + 1.6, 0.22).vis(3.7, 0.75, haut + 1.6, 0.22).boite(2.9, 3.5, -0.5, 0.5, 0, haut - 1.4, T.zingue).boite(2.4, 4, -0.9, 0.9, 0, 0.3, T.zingue); return { w: 6.8, h: 2.6, d: haut + 2.3, n: 2, e: 0.9, z: haut, x: 3.2, et: [3.2, -0.25, haut + 1.62, 2.4, 1.1] }; }, // transformateur de courant, un seul fil
  res: (L) => { L.boite(-2.3, 2.3, -2.6, 2.6, 0, 0.5, T.carte, 0.1).cyl([-2, 0.6, 1.4], [2, 0.6, 1.4], 0.09, T.acier, 6).cyl([-1, 0.6, 1.4], [1, 0.6, 1.4], 0.5, T.beige, 14, 0.15); [T.cuivre, T.rouge, T.cuivre].forEach((t, i) => L.cyl([-0.6 + i * 0.45, 0.6, 1.4], [-0.42 + i * 0.45, 0.6, 1.4], 0.52, t, 14)); for (const s of [-1, 1]) L.boite(s * 1.85 - 0.3, s * 1.85 + 0.3, 0.25, 0.95, 0.5, 1.5, T.laiton).vis(s * 1.85, 0.6, 1.5, 0.26); return { w: 4.6, h: 5.2, d: 2, n: 2, e: 3.7, z: 1.3, et: [0, -1.65, 0.52, 4.3, 1.25] }; }, // résistance de bout de ligne
  chauf: (L, { w = 9, h = 7 } = {}) => { const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, 0, 1.2, T.boitier, 0.15); for (let i = 0; i < 9; i++) L.boite(-a + 0.4 + i * (w - 1.1) / 8, -a + 0.7 + i * (w - 1.1) / 8, -b + 1.9, b - 0.3, 1.2, 4.4, T.alu); L.boite(-a + 0.3, a - 0.3, -b + 0.1, -b + 1.8, 1.2, 3, T.noir, 0.1); for (const x of [-1, 1]) L.vis(x, -b + 0.5, 3, 0.25); return { w, h, d: 4.4, n: 2, e: 2, z: 2.4, et: [0, -b + 1.25, 3.02, w - 1.6, 1] }; }, // élément chauffant à ailettes
  clav: (L, { w = 7, h = 11 } = {}) => { const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, -0.3, 0.8, T.boitier, 0.4).plat(-a + 1, a - 1, b - 3.6, b - 1.6, 0.81, T.ecran); for (let i = 0; i < 8; i++) L.rond(-1.7 + (i % 3) * 1.7, 0.6 - Math.floor(i / 3) * 1.35, 0.5, 0.8, 1.05, i === 2 ? T.vert : i === 5 ? T.rouge : T.clair, 10); return { w, h, d: 1, n: 2, e: 1, z: -1.2, dos: true, et: [0, -b + 1, 0.82, w - 1.2, 1.3] }; }, // clavier du démarreur, sur la porte
  repart: (L, { w = 7.5, h = 8 } = {}) => { const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, 0, 2.2, T.noir, 0.15); for (let i = -1; i < 2; i++) { const x = (i * w) / 3.1; L.boite(x - 0.85, x + 0.85, -b + 0.5, b - 0.5, 2.2, 3.4, T.laiton, 0.1).chc(x, b - 1.3, 3.4, 0.5); for (let j = 0; j < 3; j++) L.vis(x, -b + 1 + j * 1.15, 3.4, 0.34); if (i < 1) L.boite(x + w / 6.2 - 0.1, x + w / 6.2 + 0.1, -b, b, 2.2, 4.6, T.noir); } return { w, h, d: 4.6, n: 3, e: w / 3.1, z: 2.8, et: [0, 1, 3.72, w * 0.55, 1.2] }; },
  prise: (L) => { // prise protégée : deux sorties, touches d'essai et de réarmement
    L.boite(-3.5, 3.5, -5.7, 5.7, 0, 0.5, T.blanc, 0.15).boite(-1.7, 1.7, -3.4, 3.4, 0.5, 1.1, T.clair, 0.2); for (const s of [-1, 1]) L.plat(-0.75, -0.55, s * 2.25 - 0.2, s * 2.25 + 0.6, 1.12, T.vide).plat(0.5, 0.7, s * 2.25 - 0.2, s * 2.25 + 0.6, 1.12, T.vide).rond(0, s * 2.25 - 0.75, 0.24, 1.1, 1.12, T.vide, 8); L.vis(0, 4.7, 0.5, 0.25); L.boite(-0.9, 0.9, 0.12, 0.62, 1.1, 1.4, T.noir, 0.05).boite(-0.9, 0.9, -0.62, -0.12, 1.1, 1.4, T.rouge, 0.05).boite(1.15, 1.4, -0.15, 0.1, 1.1, 1.2, T.ledVert);
    return { w: 7, h: 11.4, d: 1.4, n: 2, e: 2, z: -2, dos: true, et: [0, -4.6, 0.52, 6, 1.35] };
  },
  boite: (L, { w = 12, h = 11 } = {}) => { const a = w / 2, b = h / 2; L.boite(-a, a, -b, b, 0, 6.5, T.tole, 0.4).boite(-a + 0.25, a - 0.25, -b + 0.25, b - 0.25, 6.5, 7.1, T.tole, 0.25).boite(a - 2.2, a - 1.5, b - 2, b - 1.6, 7.1, 7.25, T.ledVert); for (const x of [-a + 1, a - 1]) for (const y of [-b + 1, b - 1]) L.vis(x, y, 7.1, 0.36); return { w, h, d: 7.1, n: 3, e: 2.5, z: 3.2, et: [0, 0, 7.12, w * 0.72, 2] }; },
  // ---- sur la porte : z = 0 est la face de la tôle, le bloc de contacts est derrière
  pb: (L, { bloc = true, le = 7 } = {}) => { L.rond(0, 0, 1.45, 0, 0.45, T.zingue, 20, 0.12).rond(0, 0, 1.18, 0.45, 0.6, T.noir, 18); if (bloc) L.boite(-1.3, 1.3, -2.2, 2.2, -5, -1, T.boitier, 0, T.boitier).boite(-0.9, 0.9, -1.2, 1.2, -1, -0.2, T.gris); return { w: 3, h: 4.4, d: 0.6, n: 2, e: 1.2, z: -3.4, dos: true, et: [0, -2.95, 0.06, le, 2.1] }; },
  led: (L, { t = T.ledVert, le = 7 } = {}) => { APPAREILS.pb(L); L.rond(0, 0, 1.12, 0.45, 1.35, t, 18, 0.35); return { w: 3, h: 4.4, d: 1.4, n: 2, e: 1.2, z: -3.4, dos: true, et: [0, -2.95, 0.06, le, 2.1] }; },
  au: (L) => { L.rond(0, 0, 3.1, 0, 0.12, T.jaune, 30).rond(0, 0, 1.45, 0.12, 0.6, T.zingue, 20, 0.1).boite(-1.5, 1.5, -2.4, 2.4, -6, -1, T.boitier).boite(-0.9, 0.9, -1.3, 1.3, -1, -0.2, T.gris); return { w: 6.2, h: 6.2, d: 4, n: 4, e: 0.9, z: -4, dos: true, et: [0, -4.45, 0.06, 7, 2.1] }; },
  dpb: (L, { le = 7 } = {}) => { L.rond(0, 0, 1.25, 0, 0.5, T.zingue, 6, 0.1).rond(0, 0, 0.95, 0.5, 1.5, T.noir, 14, 0.25).rond(0, 0, 0.5, 1.5, 1.52, T.blanc, 10).boite(-0.9, 0.9, -1.9, 1.9, -4.2, -0.2, T.boitier); return { w: 3, h: 4.4, d: 1.5, n: 2, e: 1, z: -3.6, dos: true, et: [0, -2.95, 0.06, le, 2.1] }; }, // petit disjoncteur à poussoir, sous son capuchon étanche
  sel: (L, { a = -40, le = 7 } = {}) => { APPAREILS.pb(L); L.pose(0, 0, 0, 0, 0, a, () => L.rond(0, 0, 1.1, 0.45, 0.9, T.noir, 16).boite(-0.35, 0.35, -1.05, 1.05, 0.9, 2, T.noir, 0.15).plat(-0.1, 0.1, 0.2, 1, 2.01, T.blanc)); return { w: 3, h: 4.4, d: 2, n: 2, e: 1.2, z: -3.4, dos: true, et: [0, -2.95, 0.06, le, 2.1] }; },
  pot: (L) => { APPAREILS.pb(L); for (let i = 0; i < 9; i++) { const g = (225 - i * 33.75) * RAD; L.pose(1.85 * Math.cos(g), 1.85 * Math.sin(g), 0, 0, 0, (225 - i * 33.75), () => L.plat(-0.2, 0.2, -0.05, 0.05, 0.03, T.vide)); } L.rond(0, 0, 1.05, 0.45, 1.9, T.noir, 14, 0.15).plat(-0.07, 0.07, 0.1, 0.95, 1.91, T.blanc); return { w: 3.6, h: 4.4, d: 2, n: 3, e: 0.9, z: -3.4, dos: true, et: [0, -3.2, 0.06, 7, 2.1] }; },
  sirene: (L) => { L.rond(0, 0, 1.6, 0, 0.5, T.noir, 20, 0.15).boite(-1.4, 1.4, -1.6, 1.6, -4, -0.4, T.boitier); for (let i = 0; i < 4; i++) L.plat(-0.9, 0.9, 0.55 - i * 0.4, 0.72 - i * 0.4, 0.51, T.gris); return { w: 3.2, h: 3.2, d: 0.6, n: 2, e: 1.2, z: -3, dos: true, et: [0, -2.75, 0.06, 7, 1.5] }; },
  // ---- appareils du chantier, hors du coffret
  moteur: (L, { chaud = false } = {}) => { // moteur fermé ventilé, ailettes, boîte à bornes ; l'arbre et le ventilateur tournent. chaud : carcasse rougie, pour montrer la surcharge
    const gris = chaud ? [0xd4532e, 0.2] : T.gris, ax = new THREE.Matrix4().makeTranslation(0, 0, 8); L.geo(revol([[-9.5, 0], [-9.5, 6.4], [9.5, 6.4], [9.5, 0]], M.gris, { n: 28 }).geometry, gris, ax); for (let i = 0; i < 26; i++) L.pose(0, 0, 8, i * (360 / 26), 0, 0, () => L.boite(-9, 9, 6.3, 7.4, -0.14, 0.14, gris, 0, gris, true)); for (const s of [-1, 1]) L.geo(revol([[s * 9.5, 1.6], [s * 9.5, 7.2], [s * 10.6, 6.6], [s * 11.4, 3], [s * 11.4, 1.6]].map(([x, r]) => [x, r]), M.gris, { n: 28 }).geometry, gris, ax);
    L.geo(revol([[-14.6, 1.2], [-14.6, 5.6], [-13.8, 6.9], [-9.8, 7.1], [-9.8, 6.9], [-13.7, 6.6], [-14.3, 5.5], [-14.3, 1.2]], M.noir, { n: 28 }).geometry, T.boitier, ax); L.boite(-3.5, 3.5, 7.2, 11.4, 4.4, 11.6, T.boitier, 0.35).vis(-2.6, 10.4, 11.6, 0.35).vis(2.6, 10.4, 11.6, 0.35).cyl([-4.5, 9.4, 8], [-3.5, 9.4, 8], 2, T.zingue, 6, 0.15).cyl([-6.2, 9.4, 8], [-4.5, 9.4, 8], 1.7, T.zingue, 18).cyl([-7.3, 9.4, 8], [-6.2, 9.4, 8], 1.85, T.zingue, 6, 0.15); for (const s of [-1, 1]) L.boite(s * 7 - 1.8, s * 7 + 1.8, -9.6, -5, 2, 14, gris, 0.2); L.boite(-9.6, 9.6, -10.6, -9.6, 1, 15, T.sombre, 0.1);
    return { w: 30, h: 22, d: 16, n: 3, e: 1.6, z: 8, x: -3.5, y: 9.4, et: [0, -2, 15.5, 9, 3] };
  },
  valve: (L) => { // section de distributeur coupée : deux bobines, un tiroir, deux orifices ; le tiroir est une pièce mobile
    L.boite(-5, 5, -3.6, 3.6, 0, 4.2, T.sombre, 0.3).boite(-5, 5, -2.1, 2.1, 4.2, 4.25, T.vide).boite(-5, 5, 2.1, 3.6, 4.2, 7.4, T.sombre, 0.3).boite(-5, 5, -3.6, -2.1, 4.2, 7.4, T.sombre, 0.3); for (const s of [-1, 1]) { L.cyl([s * 5, 0, 4.4], [s * 9.4, 0, 4.4], 2.1, T.noir, 18, 0.2).cyl([s * 9.4, 0, 4.4], [s * 10.2, 0, 4.4], 0.8, T.zingue, 10).boite(s * 7.2 - 1.3, s * 7.2 + 1.3, 2, 4.2, 3.2, 5.6, T.boitier, 0.15).boite(s * 7.2 - 0.4, s * 7.2 + 0.4, 4.2, 4.5, 4, 4.8, s > 0 ? T.ledJaune : T.gris); L.cyl([s * 2.4, 3.6, 4.4], [s * 2.4, 5, 4.4], 1.2, T.zingue, 12); }
    return { w: 20, h: 9, d: 7.4, n: 2, e: 14, z: 4.4, et: [0, -2.85, 7.42, 6.5, 1.3] };
  },
  capteur: (L) => { L.cyl([-3.4, 0, 3], [2, 0, 3], 1.3, T.acier, 18, 0.15).cyl([2, 0, 3], [4.4, 0, 3], 1.05, T.laiton, 16).cyl([-4.6, 0, 3], [-3.4, 0, 3], 1, T.noir, 14).boite(-0.8, 0.8, -1.9, 1.9, 2, 4, T.zingue, 0.2).boite(-2.6, -2.1, 0.9, 1.25, 3.6, 4.35, T.ledVert); return { w: 9, h: 4, d: 4.4, n: 1, e: 1, z: 3, x: -4.6, y: 0, et: [-0.2, -3, 3, 7, 1.5] }; },
  lampe: (L) => { L.rond(0, 0, 4.2, 0, 4.4, T.boitier, 26, 0.5); for (let i = 0; i < 7; i++) { const g = (i / 6) * TAU, r = i < 6 ? 2.3 : 0; L.rond(r * Math.cos(g), r * Math.sin(g), 0.95, 4.4, 4.7, T.ledJaune, 12, 0.15); } L.boite(-0.5, 0.5, -6.2, -4, 0.6, 2, T.zingue); return { w: 8.4, h: 10, d: 4.7, n: 1, e: 1, z: 2, et: [0, -7.1, 2, 8, 1.7] }; },
  ecran: (L) => { L.boite(-8, 8, -6.5, 6.5, 0, 3.4, T.boitier, 0.5).plat(-6.2, 6.2, -2.4, 5.2, 3.41, T.ecran); for (let i = 0; i < 6; i++) L.boite(-6.2 + i * 2.2, -4.7 + i * 2.2, -4.9, -3.6, 3.4, 3.8, T.gris, 0.15); return { w: 16, h: 13, d: 3.8, n: 2, e: 3, z: 1.6, et: [0, -5.75, 3.43, 8, 1.3] }; },
  plaqueG: (L) => { L.boite(-7.2, 7.2, -10, 10, 0, 0.4, T.zingue, 0.1); for (let i = 0; i < 10; i++) { const x = -4.2 + (i % 2) * 5.8 + (Math.floor(i / 2) % 2) * 2.9, y = 4.4 - Math.floor(i / 2) * 2.9; L.cyl([x, y, 0.4], [x, y, 2], 1.25, T.zingue, 6, 0.1).cyl([x, y, 2], [x, y, 5.5], 0.75, T.noir, 10); } return { w: 14.4, h: 20, d: 5.5, n: 1, e: 1, z: 3, et: [0, 8.6, 0.42, 9, 1.4] }; }, // plaque de presse-étoupes
  ventil: (L) => { L.geo(revol([[-0.5, 7.2], [-0.5, 8], [2.6, 8], [2.6, 7.2]], M.noir, { n: 36 }).geometry, T.noir, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, 1)); for (const r of [2.4, 4, 5.6]) L.geo(revol([[0, r], [0, r + 0.16], [0.16, r + 0.16], [0.16, r]], M.noir, { n: 30 }).geometry, T.gris, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, 3.5)); for (let i = 0; i < 4; i++) L.pose(0, 0, 0, 0, 0, i * 45, () => L.boite(-7.4, 7.4, -0.09, 0.09, 3.5, 3.66, T.gris)); for (const s of [-1, 1]) for (const q of [-1, 1]) L.boite(s * 6.9 - 0.9, s * 6.9 + 0.9, q * 6.9 - 0.9, q * 6.9 + 0.9, 0.4, 1, T.noir, 0.1); L.boite(-7.9, -5.9, -8.2, -6, 1, 3, T.boitier, 0.2).cyl([-6.9, -9.2, 2], [-6.9, -8.2, 2], 0.6, T.zingue, 6); return { w: 16, h: 16, d: 3.7, n: 1, e: 1, z: 2, x: -6.9, y: -9.2, et: [0.6, -9.2, 2, 9, 1.7] }; },
  batterie: (L) => { L.boite(-9, 9, -5.5, 5, 0, 9, T.noir, 0.5).boite(-9, 9, 3.4, 5, 9, 9.3, T.boitier, 0.1); for (const s of [-1, 1]) L.cyl([s * 6, 5, 4.5], [s * 6, 6.4, 4.5], 0.8, T.acier, 12).boite(s * 6 - 1.2, s * 6 + 1.2, 5.3, 6.1, 3.4, 5.6, s > 0 ? T.rouge : T.sombre, 0.15); L.plat(-5, 5, -2.6, 2.2, 9.01, T.beige).boite(5.8, 6.6, -3.6, -3, 9, 9.15, T.ledVert); return { w: 18, h: 13, d: 9.3, n: 2, e: 12, z: 4.5, et: [0, -0.2, 9.03, 8, 2.4] }; },
  corde: (L) => { // interrupteur à câble : on tire la corde, le contact s'ouvre ; réarmement à la main
    L.boite(-2.1, 2.1, -4.6, 3.4, 0, 4.2, T.jaune, 0.3).boite(-1.3, 1.3, 1.2, 2.8, 4.2, 5, T.sombre, 0.2).rond(0, -0.6, 0.9, 4.2, 5, T.sarcelle, 16, 0.12).boite(0.9, 1.5, -2.2, -1.8, 4.2, 4.35, T.ledRouge).cyl([2.1, 1.9, 2.2], [4, 1.9, 2.2], 0.9, T.zingue, 12).cyl([0, -5.6, 2.1], [0, -4.6, 2.1], 1, T.noir, 12); L.cyl([4, 1.9, 2.2], [5.2, 1.9, 2.2], 0.42, T.acier, 8); return { w: 17, h: 10, d: 5, n: 1, e: 1, z: 2.1, x: 0, y: -5.6, et: [0, -3.5, 4.22, 4, 1.5] }; },
  auc: (L) => { L.boite(-4, 4, -4, 4, 0, 5.4, T.jaune, 0.5).rond(0, 0, 1.45, 5.4, 6, T.zingue, 20, 0.1).cyl([0, -5, 2.6], [0, -4, 2.6], 1, T.noir, 12); return { w: 8, h: 10, d: 9, n: 1, e: 1, z: 2.6, x: 0, y: -5, et: [0, -3.1, 5.42, 6, 1.2], saillie: 5.4 }; },
};
/** Parties mobiles ou allumées des appareils, tracées à part : lot → lot. */
export const MOBILES = {
  tige: (L) => L.boite(-0.42, 0.42, -0.42, 0.42, 9, 19, T.acier, 0.08).boite(-1.1, 1.1, -0.3, 0.3, 9, 9.8, T.zingue, 0.08),
  nez: (L) => L.boite(-1.15, 1.15, -0.25, 2.45, 0, 1.4, T.beige, 0.15).boite(-0.5, 0.5, 0.6, 1.6, 1.4, 1.5, T.rouge),
  armature: (L) => L.boite(-0.5, 0.5, 0, 0.16, -1.3, 0.4, T.acier).boite(-0.16, 0.16, 0.1, 1.75, 0.2, 0.34, T.cuivre).boite(-0.24, 0.24, 1.35, 1.75, 0.02, 0.5, T.laiton),
  poussoir: (L, { t = T.noir } = {}) => L.rond(0, 0, 1.08, 0, 0.8, t, 18, 0.15),
  champignon: (L) => L.rond(0, 0, 0.8, 0.5, 2.2, T.noir, 14).rond(0, 0, 2.15, 2.2, 3.7, T.rouge, 28, 0.55).rond(0, 0, 0.95, 3.7, 3.72, T.blanc, 18),
  poignee: (L) => L.rond(0, 0, 1.9, 0.5, 1.5, T.noir, 24, 0.2).boite(-0.9, 0.9, -1.6, 4.3, 1.5, 3.6, T.noir, 0.35).plat(-0.3, 0.3, 2.3, 3.9, 3.61, T.blanc),
  arbre: (L) => { L.cyl([11.4, 0, 8], [15.5, 0, 8], 1.5, T.acier, 16, 0.15).boite(11.8, 15.2, 1.3, 1.9, 7.6, 8.4, T.laiton); for (let i = 0; i < 6; i++) L.pose(0, 0, 8, i * 60, 0, 0, () => L.boite(-14.25, -14.15, 1, 5.3, -0.9, 0.9, T.gris, 0, T.gris, true)); return L; },
  tiroir: (L) => { L.cyl([-4.9, 0, 4.4], [4.9, 0, 4.4], 0.75, T.acier, 14); for (const x of [-3.6, 0, 3.6]) L.cyl([x - 0.95, 0, 4.4], [x + 0.95, 0, 4.4], 1.75, T.acier, 20, 0.12); return L; },
  helice: (L) => { L.rond(0, 0, 1.7, 0.6, 3, T.noir, 18, 0.3); for (let i = 0; i < 7; i++) L.pose(0, 0, 1.7, 0, 0, (i * 360) / 7, () => L.pose(4.2, 0, 0, 34, 0, 0, () => L.boite(-2.9, 2.8, -1.25, 1.25, -0.08, 0.08, T.noir, 0, T.noir, true))); return L; },
};

// ------------------------------------------------------------------ le coffret lui-même
/** Coffret de tôle coupé : fond, platine, côtés. murs : profondeur gardée des côtés { g, d, h, b } (cm depuis la platine) ; un côté coupé montre sa tranche hachurée. */
export function caisson(l, h, { murs = { g: 18.5, d: 3, h: 3, b: 18.5 }, glandes = [], plein = 18.5 } = {}) {
  const L = lot(), C = [], a = l / 2, b = h / 2, e = 0.25, arr = -3;
  L.boite(-a, a, -b, b, arr - e, arr, T.tole, 0, T.tole, true).boite(-a + 1.6, a - 1.6, -b + 1.6, b - 1.6, -0.3, 0, T.platine);
  for (const x of [-a + 2.6, a - 2.6]) for (const y of [-b + 2.6, b - 2.6]) L.cyl([x, y, arr], [x, y, -0.3], 0.5, T.zingue, 10).boulon(x, y, 0, 0.55);
  const cote = (x0, x1, y0, y1, z) => { L.boite(x0, x1, y0, y1, arr, z, T.tole, 0, T.tole, true); if (z < plein - 0.1) C.push([x0 - 0.06, x1 + 0.06, y0 - 0.06, y1 + 0.06, z - 0.02, z + 0.05]); };
  cote(-a, -a + e, -b, b, murs.g); cote(a - e, a, -b, b, murs.d); cote(-a, a, b - e, b, murs.h); cote(-a, a, -b, -b + e, murs.b);
  for (const [x, r, n = 1] of glandes) for (let i = 0; i < n; i++) gland(L, x + (i - (n - 1) / 2) * r * 3.1, -b, 4.2, r);
  return [L.fini(peinturesSans()), ...(C.length ? [tranche(C)] : [])];
}
const tranche = (C) => net(souder(...C.map(([x0, x1, y0, y1, z0, z1]) => en(maille(new THREE.BoxGeometry((x1 - x0) * 0.01, (y1 - y0) * 0.01, (z1 - z0) * 0.01), M.coupe), (x0 + x1) * 0.005, (y0 + y1) * 0.005, (z0 + z1) * 0.005))));
/** Presse-étoupe dans la tôle du bas : écrou dedans, corps et chapeau dehors. r : rayon du câble. */
const gland = (L, x, y, z, r) => { const g = (y0, y1, R, n, t) => L.cyl([x, y0, z], [x, y1, z], R, t, n, R * 0.08); g(y + 0.2, y + 0.9, r * 1.55, 6, T.zingue); g(y - 1.1, y, r * 1.6, 6, T.zingue); g(y - 2.9, y - 1.1, r * 1.3, 18, T.zingue); g(y - 4, y - 2.9, r * 1.42, 6, T.zingue); };
let sansEtiquette = null; const jeuSans = () => (sansEtiquette ||= peintures()), peinturesSans = () => jeuSans()();
/** Goulottes à fentes, couvercle retiré : [[x0, y0, x1, y1, largeur?]]. */
export function goulottes(L, G, lg = 3, hg = 4.4) {
  const B = G.map(([a, b, c, d, l = lg]) => [Math.min(a, c) - (a === c ? l / 2 : 0), Math.max(a, c) + (a === c ? l / 2 : 0), Math.min(b, d) - (b === d ? l / 2 : 0), Math.max(b, d) + (b === d ? l / 2 : 0)]);
  G.forEach(([xa, ya, xb], i) => {
    const [x0, x1, y0, y1] = B[i], v = xa === xb; L.boite(x0, x1, y0, y1, 0, 0.18, T.goulotte);
    const dans = (x, y) => B.some((q, j) => j !== i && x > q[0] - 0.05 && x < q[1] + 0.05 && y > q[2] - 0.05 && y < q[3] + 0.05), n = Math.floor((v ? y1 - y0 : x1 - x0) / 1.25);
    for (const s of [0, 1]) for (let k = 0; k < n; k++) { const q = (v ? y0 : x0) + 0.12 + k * 1.25, r = q + 0.78; if (v) { const x = s ? x1 : x0; if (!dans(x, (q + r) / 2)) L.boite(x - 0.09, x + 0.09, q, r, 0.18, hg, T.goulotte, 0, T.goulotte); } else { const y = s ? y1 : y0; if (!dans((q + r) / 2, y)) L.boite(q, r, y - 0.09, y + 0.09, 0.18, hg, T.goulotte); } }
  });
  return L;
}
/** Rail normalisé de 35 mm, de x0 à x1. */
export const rail = (L, x0, x1, y) => L.boite(x0, x1, y - 1.35, y + 1.35, 0, 0.1, T.zingue).boite(x0, x1, y + 1.25, y + 1.75, 0.68, 0.8, T.zingue).boite(x0, x1, y - 1.75, y - 1.25, 0.68, 0.8, T.zingue).boite(x0, x1, y + 1.25, y + 1.35, 0.1, 0.7, T.zingue).boite(x0, x1, y - 1.35, y - 1.25, 0.1, 0.7, T.zingue);
/** Barre de terre en cuivre, sur ses deux plots, avec n vis. */
export const barreTerre = (L, x, y, l, n) => { for (const s of [-1, 1]) L.boite(x + s * (l / 2 - 0.9) - 0.5, x + s * (l / 2 - 0.9) + 0.5, y - 0.9, y + 0.9, 0, 1.2, T.zingue); L.boite(x - l / 2, x + l / 2, y - 0.9, y + 0.9, 1.2, 1.9, T.cuivre, 0.08); for (let i = 0; i < n; i++) L.vis(x + ((i + 0.5) / n - 0.5) * (l - 1), y, 1.9, 0.42, T.laiton); return L; };
/** Plus court chemin dans les goulottes G, d'une borne A à une borne B : { x, y, s } (s : 1, sort vers le haut ; -1, vers le bas). Rend la suite des goulottes, ou null. */
export function reseau(G, haut = 1e3) {
  const D = G.map(([a, b, c, d]) => ({ h: b === d, x0: Math.min(a, c), x1: Math.max(a, c), y0: Math.min(b, d), y1: Math.max(b, d) })), noeuds = [];
  D.forEach((p, i) => D.forEach((q, j) => { if (p.h && !q.h && q.x0 > p.x0 - 2 && q.x0 < p.x1 + 2 && p.y0 > q.y0 - 2 && p.y0 < q.y1 + 2) noeuds.push({ x: q.x0, y: p.y0, d: [i, j] }); }));
  const entrees = ({ x, y, s, voie }) => voie != null ? [{ x: D[voie].h ? x : D[voie].x0, y: D[voie].h ? D[voie].y0 : y, d: [voie], c: D[voie].h ? Math.abs(D[voie].y0 - y) : Math.abs(D[voie].x0 - x) }] : D.map((d, i) => ({ d, i })).filter(({ d }) => d.h && (d.y0 > haut) === (y > haut) && x > d.x0 - 1.6 && x < d.x1 + 1.6 && (d.y0 - y) * s > -0.4).sort((p, q) => Math.abs(p.d.y0 - y) - Math.abs(q.d.y0 - y)).slice(0, 1).map(({ d, i }) => ({ x, y: d.y0, d: [i], c: Math.abs(d.y0 - y) }));
  return (A, B) => {
    const a = entrees(A)[0], b = entrees(B)[0]; if (!a || !b) return null;
    const N = [a, ...noeuds, b], cout = N.map(() => 1e9), de = N.map(() => -1), fait = N.map(() => false); cout[0] = a.c;
    for (;;) { let k = -1; N.forEach((_, i) => { if (!fait[i] && cout[i] < 1e9 && (k < 0 || cout[i] < cout[k])) k = i; }); if (k < 0 || k === N.length - 1) break; fait[k] = true;
      N.forEach((n, i) => { if (fait[i] || !n.d.some((d) => N[k].d.includes(d))) return; const c = cout[k] + Math.abs(n.x - N[k].x) + Math.abs(n.y - N[k].y) + 0.4; if (c < cout[i]) { cout[i] = c; de[i] = k; } }); }
    if (cout.at(-1) >= 1e9) return null;
    const suite = []; for (let i = N.length - 1; i >= 0; i = de[i]) suite.unshift(N[i]);
    const voies = []; for (let i = 1; i < suite.length; i++) { const d = suite[i - 1].d.find((q) => suite[i].d.includes(q)); if (voies.at(-1) !== d) voies.push(d); }
    return { voies, cout: cout.at(-1) + b.c, D };
  };
}
/** Câbleur d'un coffret : donne à chaque borne sa place et à chaque fil son rang dans les goulottes. poses : repère → { x, y, z0, q } (q : ce que rend l'appareil),
 *  ou { voie, avant } : un fil qui arrive en l'air (points avant) à la goulotte de rang voie. haut : au-dessus, c'est la porte ; on n'y va que par une goulotte verticale. */
export function cableur(G, poses, { larg = 3, haut } = {}) {
  const route = reseau(G, haut), pris = new Map(), rangs = G.map(() => 0), D = G.map(([a, b, c, d]) => ({ h: b === d, x0: Math.min(a, c), y0: Math.min(b, d), y1: Math.max(b, d) }));
  const lat = (p, s) => { const x = p.x + s * p.q.lat; let v = -1; D.forEach((d, i) => { if (!d.h && (d.x0 - x) * s > -0.5 && p.y > d.y0 - 3 && p.y < d.y1 + 3 && (v < 0 || Math.abs(d.x0 - x) < Math.abs(D[v].x0 - x))) v = i; }); return v; }; // goulotte verticale la plus proche, de ce côté
  const bout = (rep, s, yd) => { // borne suivante d'une rangée : du milieu vers les bords
    const p = poses.get(rep), { q } = p; if (p.avant) return { x: p.avant.at(-1)[0], y: p.avant.at(-1)[1], pts: p.avant };
    const k = `${rep}${s}`, i = pris.get(k) || 0; pris.set(k, i + 1);
    if (q.lat) { const j = q.n > 1 ? (i * 5 + 2) % q.n : 0, y = p.y + (q.n / 2 - j - 0.5) * q.e, x = p.x + s * (q.lat - 0.6), z = (p.z0 || 0) + q.z; return { x: x + s * 1.5, y, pts: [[x, y, z], [x + s * 1.5, y, z]] }; }
    const j = i % q.n, r = (j % 2 ? -1 : 1) * Math.ceil(j / 2), x = p.x + (q.x ?? 0) + (r + (q.n % 2 ? 0 : 0.5)) * q.e, g = q.dos ? Math.sign(yd - p.y) || -1 : s, y = p.y + (q.y ?? (q.dos ? g * 1.7 : s * (q.h / 2 - 0.35))), z = (p.z0 || 0) + q.z;
    return { x, y, pts: [[x, y, z], [x, y + g * 1, z]] };
  };
  const libre = (rep, s) => { const p = poses.get(rep); return p.avant ? { x: p.avant.at(-1)[0], y: p.avant.at(-1)[1], voie: p.voie } : p.q.lat ? { x: p.x + s * p.q.lat, y: p.y, voie: lat(p, s) } : { x: p.x + (p.q.x ?? 0), y: p.y + (p.q.dos ? 0 : p.q.y ?? (s * p.q.h) / 2), s: p.q.dos ? 0 : s }; };
  const cotes = (rep, s) => { const p = poses.get(rep); if (!p) throw new Error(`Composant inconnu : ${rep}`); return p.avant ? [1] : p.q.lat ? [1, -1].filter((c) => (!s || c === s) && lat(p, c) >= 0) : s ? [s] : p.q.bas || p.q.dos ? [-1] : [1, -1]; };
  /** Fil de a vers b : ses points, en cm. sa, sb : rangée de bornes imposée (1 : du haut, -1 : du bas). */
  return (a, b, sa = 0, sb = 0) => {
    let mieux = null; for (const u of cotes(a, sa)) for (const v of cotes(b, sb)) { const r = route(libre(a, u), libre(b, v)); if (r && (!mieux || r.cout < mieux.cout)) mieux = { ...r, u, v }; }
    if (!mieux) throw new Error(`Aucune goulotte entre ${a} et ${b}`);
    const yd = (i) => (mieux.D[i].h ? mieux.D[i].y0 : 0), A = bout(a, mieux.u, yd(mieux.voies[0])), B = bout(b, mieux.v, yd(mieux.voies.at(-1))), n = Math.floor((larg - 0.9) / 0.34), pts = [...A.pts]; let x = A.x, y = A.y, z = 1, d = null;
    for (const i of mieux.voies) { d = mieux.D[i]; const k = rangs[i]++, c = k % n, e = (c % 2 ? 1 : -1) * Math.ceil(c / 2) * 0.34; z = 0.6 + (Math.floor(k / n) % 9) * 0.36; if (d.h) y = d.y0 + e; else x = d.x0 + e; pts.push([x, y, z]); }
    pts.push(d.h ? [B.x, y, z] : [x, B.y, z], ...[...B.pts].reverse()); return pts;
  };
}
/** Étiquettes gravées d'un coffret : une seule image ; rend { map, case(texte) }. */
export function planche(textes) {
  if (typeof document === 'undefined') return { map: null, case: () => null };
  const H = 72, L = 1024, c = document.createElement('canvas'), x = c.getContext('2d'), police = '700 50px "Arial Narrow", Arial, sans-serif', T0 = [...new Set(textes)]; x.font = police;
  const P = new Map(); let u = 24, r = 0; for (const t of T0) { const l = Math.min(L - 4, Math.ceil(x.measureText(t).width) + 26); if (u + l > L) { u = 0; r++; } P.set(t, [u, r, l]); u += l + 4; }
  const HT = 2 ** Math.ceil(Math.log2((r + 1) * (H + 4))); c.width = L; c.height = HT; x.fillStyle = '#ffffff'; x.fillRect(0, 0, L, HT); x.font = police; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [t, [X, R, l]] of P) { const Y = R * (H + 4); x.fillStyle = '#f7f7f2'; x.fillRect(X, Y, l, H); x.strokeStyle = '#2a2f35'; x.lineWidth = 4; x.strokeRect(X + 2, Y + 2, l - 4, H - 4); x.fillStyle = '#14181c'; x.fillText(t, X + l / 2, Y + H / 2 + 3, l - 16); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return { map, case: (t) => { const q = P.get(t); return q && { u0: q[0] / L, u1: (q[0] + q[2]) / L, v1: 1 - (q[1] * (H + 4)) / HT, v0: 1 - (q[1] * (H + 4) + H) / HT, a: q[2] / H }; } };
}
/** Porte de démonstration : la tôle en verre, son pli et ses charnières restent ; on voit les blocs de contacts et les fils derrière. */
export const VITRE = new THREE.MeshStandardMaterial({ color: 0xbfd3df, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false });
export function porte(l, h, { charnieres = -1, battants = 1, fond = null, dessus = null } = {}) {
  const a = l / 2, b = h / 2, L = lot(); for (const [x0, x1, y0, y1] of [[-a, a, b - 0.9, b], [-a, a, -b, -b + 0.9], [-a, -a + 0.9, -b + 0.9, b - 0.9], [a - 0.9, a, -b + 0.9, b - 0.9]]) L.boite(x0, x1, y0, y1, -1.6, 0, T.tole, 0.12, T.tole, true);
  for (const s of [-1, 1]) L.cyl([charnieres * (a + 0.35), s * b * 0.62 - 2.2, -1], [charnieres * (a + 0.35), s * b * 0.62 + 2.2, -1], 0.5, T.zingue, 10, 0.1);
  if (battants > 1) { L.boite(-0.95, -0.1, -b + 0.9, b - 0.9, -1.6, 0, T.tole, 0.12, T.tole, true).boite(0.1, 0.95, -b + 0.9, b - 0.9, -1.6, 0, T.tole, 0.12, T.tole, true); for (const s of [-1, 1]) L.cyl([-charnieres * (a + 0.35), s * b * 0.62 - 2.2, -1], [-charnieres * (a + 0.35), s * b * 0.62 + 2.2, -1], 0.5, T.zingue, 10, 0.1); }
  if (fond != null) L.boite(-a, a, -b, b, fond - 0.25, fond, T.platine); dessus?.(L);
  const v = maille(new THREE.PlaneGeometry((l - 1.6) * 0.01, (h - 1.6) * 0.01), VITRE); v.position.z = -0.001; v.userData.net = true; return [L.fini(peinturesSans()), v];
}

// ------------------------------------------------------------------ alimentation 600 V, du câble au moteur
/** Instants de la démonstration (s). Avant REPART, la foreuse tourne ; puis on repart de zéro : fermer le disjoncteur, tenir le bouton du contrôle de terre,
 *  la mine donne la tension, le relais tient, démarrer, passage en pleine marche, défaut, coupure, ouvrir et cadenasser. */
const REPART = 4, FERME = 5, APPUIE = 5.7, MINE = 6.5, TIENT = 7.1, LACHE = 7.6, DEPART = 8.8, PASSE = 13.8, DEFAUT = 20.2, COUPE = 21.5, OUVRE = 26.4, FIN = 31;
const DUREE = { progressif: 4.6, etoile: 4.2, contacteur: 1.2 }, TOURS = 0.6; // le champ fait 0,6 tour par seconde à l'écran : au vrai, trente ou soixante
const ZP = -8.5, PORTE = 18.6; // platine du coffret ; porte, devant la platine (cm)

/** Place dans la vue isolée. */
const SEUL = { coffret: { c: V(-0.45, 0.62, 0), X: V(1), Z: V(0, 0, 1), k: 1 }, moteur: { c: V(0.72, 0.36, 0), axe: V(1), R: 0.2, L: 0.42 }, sol: 0.05, fuite: V(-0.5, 0, 0.9) };
/** Cadrages des étapes : { cadres, regards }. */
export function visees(lieu = SEUL) {
  const { c, X, Z, k } = lieu.coffret, m = lieu.moteur, dans = (x0, y0, x1, y1, z0 = -8, z1 = 8) => new THREE.Box3().setFromPoints([[x0, y0, z0], [x1, y1, z1]].map(([x, y, z]) => c.clone().addScaledVector(X, x * 0.01 * k).addScaledVector(Z, z * 0.01 * k).setY(c.y + y * 0.01 * k)));
  const coffret = dans(-31, -46, 31, 42, -11, 10), moteur = new THREE.Box3().setFromCenterAndSize(m.c, V(...[0, 1, 2].map((i) => (Math.abs(m.axe.getComponent(i)) > 0.5 ? m.L * 1.2 : m.R * 1.6)))).expandByPoint(m.c.clone().add(V(0, m.axe.y > 0.5 ? 0 : m.R * 1.3, 0)));
  const cote = m.axe.y > 0.5 ? Z.clone() : V(-m.axe.z, 0, m.axe.x); if (cote.dot(Z) < 0) cote.negate();
  const face = Z.clone().addScaledVector(X, 0.34).add(V(0, 0.3)), tout = coffret.clone().union(moteur), cable = dans(-27, -46, 25, -10, -8, 2).expandByPoint(V(c.x, lieu.sol, c.z).addScaledVector(X, -0.2 * k).addScaledVector(lieu.fuite, Math.max(0.32, 0.4 * k))), defaut = moteur.clone().union(dans(-15, -34, 2, 24, -8, 2));
  const biais = Z.clone().addScaledVector(X, 0.95).add(V(0, 0.42));
  return { cadres: { coffret, moteur, tout, cable, disjoncteur: dans(-24, 8, 25, 36), demarreur: dans(-19, -33, 5, 12, -8, 7), defaut, cadenas: dans(-20, 13, 0, 35) },
    regards: { coffret: face, moteur: cote.clone().addScaledVector(m.axe, 0.62).add(V(0, 0.5)), tout: face.clone().add(V(0, 0.22)), cable: face.clone().addScaledVector(X, -0.12).add(V(0, 0.18)), disjoncteur: face.clone().addScaledVector(X, 0.3), demarreur: face.clone(), defaut: face.clone().add(V(0, 0.22)), cadenas: biais.addScaledVector(X, -0.35) } };
}

// ---------------------------------------------------------------- disjoncteur à boîtier moulé, un pôle ouvert
const PIVOT = [3.5, -0.6, 3];
function disjoncteurOuvert() {
  const L = lot(), b = 8.5, c = 2.3, x = PIVOT[0]; // deux pôles fermés à gauche, le troisième sans couvercle
  L.boite(-5.25, 1.75, -b + c, b - c, 0, 6.1, T.noir, 0.3).boite(-4.8, 1.45, -4.2, 4.4, 6.1, 7.2, T.boitier, 0.25).boite(-1.75, 1.45, -2.7, 3, 7.2, 8.7, T.zingue, 0.12).rond(0, 0, 1.25, 8.7, 9.3, T.noir, 18, 0.1);
  for (let i = -1; i < 1; i++) for (let j = 0; j < 4; j++) L.plat(i * 3.5 - 1.1, i * 3.5 + 1.1, b - c - 0.5 - j * 0.36, b - c - 0.32 - j * 0.36, 6.12, T.vide);
  L.plat(-4.4, -2, -3.8, -2.6, 7.22, T.clair).boite(1.75, 5.25, -b + c, b - c, 0, 0.5, T.noir).boite(1.75, 5.25, b - c - 0.4, b - c, 0.5, 5.8, T.noir).boite(1.75, 5.25, -b + c, -b + c + 0.4, 0.5, 5.8, T.noir);
  for (const s of [-1, 1]) { L.boite(-5.25, 5.25, s > 0 ? b - c : -b, s > 0 ? b : -b + c, 0, 0.9, T.noir); for (let i = -1; i < 2; i++) cosse(L, i * 3.5, s * (b + 0.1), s, 1.15); for (const q of [-5.13, -1.75, 1.75, 5.13]) L.boite(q - 0.12, q + 0.12, s > 0 ? b - c : -b - 0.5, s > 0 ? b + 0.5 : -b + c, 0, 4, T.noir); }
  const argent = [0xe9ecef, 0.4], tole = [0x9aa1a8, 0.3];
  L.boite(x - 0.6, x + 0.6, 3.1, b - c, 0.9, 1.5, T.cuivre).boite(x - 0.5, x + 0.5, 2.9, 3.6, 1.5, 2, T.cuivre).boite(x - 0.4, x + 0.4, 2.95, 3.5, 2, 2.35, argent); // contact fixe
  L.boite(2, 2.15, 2.3, 5.8, 1.6, 5.8, T.beige); for (let i = 0; i < 8; i++) { const z = 2.5 + i * 0.44; L.boite(2.2, 4.9, 4.4, 5.7, z, z + 0.14, tole, 0, tole, true).boite(2.2, 2.8, 2.6, 4.4, z, z + 0.14, tole, 0, tole, true).boite(4.3, 4.9, 2.6, 4.4, z, z + 0.14, tole, 0, tole, true); } // chambre de coupure
  L.fil([[x, -1, 3.3], [x, -1.9, 4.1], [x, -2.7, 3.9], [x, -3.2, 2.9]], 0.32, T.cuivre, { n: 8, pli: 0.6 });
  L.cyl([x - 0.2, -5.5, 2.7], [x - 0.2, -3.5, 2.7], 0.95, T.cuivre, 18).boite(2.3, 4.7, -3.5, -3.2, 1.3, 3.9, T.sombre).boite(2.2, 2.5, -5.8, -3.2, 1.3, 3.9, T.sombre).boite(4.35, 4.55, -5.8, -2.7, 2.2, 4.6, T.laiton).boite(x - 0.6, x + 0.6, -b + c, -5.5, 0.9, 1.5, T.cuivre).rond(x, -5.1, 0.42, 3.65, 4.9, T.beige, 12); // déclencheur : bobine, culasse, bilame, réglage
  const tr = (x0, x1, y0, y1, z0, z1) => [x0, x1, y0, y1, z0, z1];
  return [L.fini(peinturesSans()), tranche([tr(1.72, 1.8, -b + c, b - c, 0.5, 6.12), tr(1.75, 5.25, b - c - 0.42, b - c + 0.02, 5.8, 5.86), tr(1.75, 5.25, -b + c - 0.02, -b + c + 0.42, 5.8, 5.86), tr(1.4, 1.5, -4.2, 4.4, 6.1, 7.22)])];
}
const bras = () => lot().boite(-0.34, 0.34, -0.5, 3.95, -0.25, 0.35, T.cuivre, 0.06).boite(-0.4, 0.4, 3.4, 3.95, -0.62, -0.25, [0xe9ecef, 0.4]).cyl([-1.7, 0, 0.4], [1.7, 0, 0.4], 0.8, T.noir, 16, 0.1).boite(-0.14, 0.14, 0.2, 1.7, 1, 2.7, T.zingue).fini(peinturesSans());
/** Poignée rotative de la porte, sa plaque (I : fermé, O : ouvert) et le trou du cadenas. */
export const plaquePoignee = (L) => { L.boite(-4, 4, -4, 4, 0, 0.35, T.boitier, 0.2).boite(-5.6, -3.8, -1, 1, 0.1, 0.5, T.zingue, 0.1).plat(-0.16, 0.16, 2.55, 3.55, 0.37, T.blanc).boite(-5.1, -4.7, -0.2, 0.2, 0.5, 0.52, T.vide); for (let i = 0; i < 12; i++) { const g = i * 30; L.pose(-3.1, 0, 0, 0, 0, g, () => L.plat(0.34, 0.5, -0.15, 0.15, 0.37, T.blanc)); } return L; };
const cadenas = () => { const L = lot(); L.boite(-1.9, 1.9, -4.9, -1.5, -0.9, 0.9, T.jaune, 0.3, T.jaune, true).plat(-1.4, 1.4, -4.2, -2.4, 0.92, T.blanc).rond(0, -4.55, 0.22, 0.9, 0.93, T.vide, 8); L.fil([[-1.15, -1.7, 0], [-1.15, 0, 0], [-0.9, 0.75, 0], [0, 1.15, 0], [0.9, 0.75, 0], [1.15, 0, 0], [1.15, -1.7, 0]], 0.3, T.acier, { n: 8, pli: 0.5 }); return L.fini(peinturesSans()); };

// ---------------------------------------------------------------- moteur à cage, ouvert d'un quartier
/** Repère du moteur : X l'arbre (bout d'arbre du côté +), Y la boîte à bornes, Z l'œil ; rayon 0,2 m, longueur 0,42 m. fils : 3 (barrettes en place) ou 6. */
function moteurOuvert(six) {
  const A0 = 25, A1 = 135, o = { a0: A1 * RAD, da: (360 - A1 + A0) * RAD, n: 64 }, dans = (a) => { const q = ((a % 360) + 360) % 360; return q < A0 - 0.01 || q > A1 + 0.01; }, ang = (r, a) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD)];
  // carcasse à ailettes, flasques, pattes, capot du ventilateur
  const ailettes = []; for (let a = A1 + 5; a < 360 + A0; a += 8.5) { const q = a % 360; if (q > 338 || q < 22 || (q > 152 && q < 208)) continue; const g = new THREE.BoxGeometry(0.34, 0.026, 0.0042); g.translate(0, 0.183, 0); ailettes.push(maille(g.applyMatrix4(new THREE.Matrix4().makeRotationX(q * RAD)), M.gris)); }
  const flasque = (s) => revol([[s * 0.188, 0.158], [s * 0.188, 0.176], [s * 0.2, 0.18], [s * 0.214, 0.172], [s * 0.226, 0.1], [s * 0.232, 0.074], [s * 0.232, 0.038], [s * 0.226, 0.038], [s * 0.226, 0.05], [s * 0.2205, 0.05], [s * 0.2205, 0.0625], [s * 0.19, 0.0625], [s * 0.19, 0.05], [s * 0.186, 0.05], [s * 0.186, 0.08], [s * 0.204, 0.11]], M.gris, o);
  const pattes = [-1, 1].flatMap((s) => [-1, 1].map((q) => en(maille(new THREE.BoxGeometry(0.09, 0.05, 0.07), M.gris), s * 0.12, -0.188, q * 0.1))).concat(en(maille(new THREE.BoxGeometry(0.35, 0.02, 0.29), M.gris), 0, -0.206, 0)), ecrous = [-1, 1].flatMap((s) => [-1, 1].map((q) => { const v = vis({ d: 0.014 }); v.rotation.z = Math.PI / 2; return en(v, s * 0.16, -0.196, q * 0.125); }));
  const fixe = souder(bague(-0.19, 0.19, 0.158, 0.171, M.gris, o), ...ailettes, flasque(1), flasque(-1), ...pattes, ...ecrous, couronneVis({ n: 8, r: 0.164, x: 0.214, a0: 22 * RAD, o, d: 0.009 }), ...[-1, 1].map((s) => bague(Math.min(s * 0.192, s * 0.2195), Math.max(s * 0.192, s * 0.2195), 0.0535, 0.0625, M.rectifie, o)));
  const capot = revol([[-0.305, 0.03], [-0.305, 0.14], [-0.292, 0.166], [-0.186, 0.178], [-0.186, 0.1755], [-0.29, 0.1635], [-0.302, 0.139], [-0.302, 0.03]], M.peinture, o);
  const grille = lot(1); for (let j = 0; j < 4; j++) for (let a = A1 + 4; a < 360 + A0 - 6; a += 15) { const r = 0.05 + j * 0.024, [y, z] = ang(r, a), [y1, z1] = ang(r, a + 10); grille.cyl([-0.3056, y, z], [-0.3056, y1, z1], 0.0055, T.vide, 5); }
  // tôles du stator : trente-six encoches (nombre supposé)
  const P = []; for (let a = A1; a <= 360 + A0 + 0.01; a += 5) P.push(ang(0.158, a));
  const enc = Array.from({ length: 36 }, (_, i) => i * 10 + 5).map((a) => (a < A1 ? a + 360 : a)).filter((a) => a - 3.2 > A1 && a + 3.2 < 360 + A0).sort((p, q) => q - p);
  P.push(ang(0.098, 360 + A0)); for (const a of enc) P.push(ang(0.098, a + 2), ang(0.102, a + 2.9), ang(0.129, a + 2.6), ang(0.129, a - 2.6), ang(0.102, a - 2.9), ang(0.098, a - 2)); P.push(ang(0.098, A1));
  const tolerie = plaque(P, -0.1, 0.1, M.sombre);
  // bobinage : six ceintures de soixante degrés, deux par phase ; la lueur de chacune suit son courant
  const B = lot(1), R = lot(1), ceinture = (a) => Math.floor((((a + 30) % 360) + 360) % 360 / 60), teinte = (k) => [new THREE.Color(COULEURS.phases[[0, 2, 1][k % 3]]).getHex(), 0];
  for (const a of enc) { const k = ceinture(a); B.onde(1, k / 6); for (const [r0, r1] of [[0.1035, 0.1145], [0.1165, 0.1275]]) { const l = [[-1, r0], [-1, r1], [1, r1], [1, r0]].map(([s, r]) => ang(r, a + s * (2.1 * 0.115) / r)); B.prismeX(l, -0.104, 0.104, teinte(k)); } }
  const tetes = (s) => { // chaque tête va d'une encoche à celle qui fait face, soixante degrés plus loin ; le plan de coupe la tranche net
    for (let i = 0; i < 36; i++) for (const tour of [0, 360]) { const a = i * 10 + 5, k = ceinture(a), u0 = Math.max(0, (A1 - tour - a) / 62), u1 = Math.min(1, (360 + A0 - tour - a) / 62); if (u1 - u0 < 0.02) continue; const n = Math.max(2, Math.ceil((u1 - u0) * 11)), Q = []; for (let j = 0; j <= n; j++) { const u = u0 + ((u1 - u0) * j) / n; Q.push([s * (0.102 + 0.046 * Math.sin(Math.PI * u) ** 0.7), ...ang(0.1225 - 0.0135 * u + 0.006 * Math.sin(TAU * u), a + 62 * u)]); } B.onde(1, k / 6).fil(Q, 0.0046, teinte(k), { n: 7, pli: 0, bouts: 3, ph: k / 6, onde: 1 }); }
  };
  tetes(1); tetes(-1);
  // plans de coupe : les tôles empilées et, dans l'encoche ouverte, les fils d'une bobine d'un bout à l'autre
  const tole = lot(1); for (const [a, sg] of [[A0, 1], [A1, -1]]) { const n = [0, sg * -Math.sin(a * RAD), sg * Math.cos(a * RAD)], p = (x, r) => { const [y, z] = ang(r, a); return [x, y + n[1] * 0.0006, z + n[2] * 0.0006]; }, k = ceinture(a); for (let i = 0; i < 40; i++) { const x = -0.1 + i * 0.005; for (const [r0, r1] of [[0.0982, 0.103], [0.1295, 0.158]]) tole.quadri(p(x, r0), p(x, r1), p(x + 0.005, r1), p(x + 0.005, r0), n, i % 2 ? [0xc9ced3, 0.2] : [0x8f979e, 0.2]); tole.quadri(p(x, 0.103), p(x, 0.1295), p(x + 0.005, 0.1295), p(x + 0.005, 0.103), n, T.vide); } B.onde(1, k / 6); for (const r of [0.1068, 0.1128, 0.1198, 0.1258]) B.cyl(p(-0.106, r), p(0.106, r), 0.0029, teinte(k), 8); } for (const s of [-1, 1]) for (const r of [0.101, 0.1285]) { const Q = []; for (let a = A1 + 2; a <= 360 + A0 - 2; a += 9) Q.push([s * 0.1265, ...ang(r, a)]); R.fil(Q, 0.0011, T.blanc, { n: 4, pli: 0 }); } // ligature des têtes de bobines
  const ondeB = matOnde(), bobines = B.fini(ondeB.m);
  // rotor : tôles, trente-deux barres d'aluminium en biais, deux anneaux, arbre ; une barre peinte montre qu'il prend du retard
  const C = lot(1); for (let i = 0; i < 32; i++) { const a = i * 11.25, Q = [0, 1, 2, 3].map((j) => [-0.1 + j * 0.0667, a + j * 3.6]), t = i ? T.alu : T.jaune, d = i ? 1.15 : 2.2; for (let j = 0; j < 3; j++) { const [x0, a0] = Q[j], [x1, a1] = Q[j + 1], r = 0.0952; C.quadri([x0, ...ang(r, a0 - d)], [x0, ...ang(r, a0 + d)], [x1, ...ang(r, a1 + d)], [x1, ...ang(r, a1 - d)], [0, ...ang(1, (a0 + a1) / 2)], t); } }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) C.pose(0, 0, 0, i * 30, 0, 0, () => C.boite(s > 0 ? 0.117 : -0.131, s > 0 ? 0.131 : -0.117, 0.072, 0.092, -0.0028, 0.0028, T.alu, 0, T.alu, true));
  const rotor = souder(barre(-0.1, 0.1, 0.095, M.sombre), ...[-1, 1].map((s) => bague(Math.min(s * 0.1, s * 0.118), Math.max(s * 0.1, s * 0.118), 0.06, 0.0945, M.alu)), revol([[-0.292, 0], [-0.292, 0.02], [-0.232, 0.022], [-0.232, 0.032], [-0.186, 0.032], [-0.186, 0.041], [0.186, 0.041], [0.186, 0.032], [0.236, 0.032], [0.236, 0.029], [0.33, 0.029], [0.333, 0.026], [0.333, 0]], M.acier, { n: 40 }), ...[-1, 1].map((s) => bague(Math.min(s * 0.192, s * 0.2195), Math.max(s * 0.192, s * 0.2195), 0.032, 0.041, M.rectifie)), clavette(0.262, 0.322, 0.029));
  const F = lot(1); F.cyl([-0.284, 0, 0], [-0.24, 0, 0], 0.034, T.noir, 20, 0.003); for (let i = 0; i < 7; i++) F.pose(0, 0, 0, (i * 360) / 7, 0, 0, () => F.boite(-0.284, -0.243, 0.03, 0.142, -0.0022, 0.0022, T.noir, 0, T.noir, true)); // ventilateur à pales droites
  const RB = lot(1), xb = [-0.2058, 0.2058]; for (const x of xb) for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(0.0085, 12, 8); g.translate(x, ...ang(0.0472, i * 40)); RB.geo(g, [0xe6eaee, 0.4]); if (!i) RB.cyl([x - 0.0055, 0, 0], [x + 0.0055, 0, 0], 0.0492, T.laiton, 28); } // billes et cages : neuf billes, nombre supposé
  // boîte à bornes ouverte devant : plaque à six bornes, barrettes ou non
  const bx = lot(1), e = 0.004, x0 = -0.078, x1 = 0.078, y0 = 0.17, y1 = 0.292, z0 = -0.062, z1 = 0.066;
  bx.boite(x0, x1, y0, y1, z0 - e, z0, T.gris, 0, T.gris, true).boite(x0, x0 + e, y0, y1, z0, z1, T.gris, 0, T.gris, true).boite(x1 - e, x1, y0, y1, z0, z1, T.gris, 0, T.gris, true).boite(x0, x1, y1 - e, y1, z0, z1, T.gris, 0, T.gris, true).boite(x0, x1, y0, y0 + e, z0, z1, T.gris, 0, T.gris, true).boite(x0 - 0.004, x1 + 0.004, y0 - 0.02, y0, z0, 0.05, T.gris).boite(-0.056, 0.056, 0.194, 0.272, z0, z0 + 0.016, T.beige, 0.003);
  const bornes = [-1, 0, 1].flatMap((i) => [0, 1].map((j) => [i * 0.036, 0.212 + j * 0.042, z0 + 0.016])); for (const [x, y, z] of bornes) bx.cyl([x, y, z], [x, y, z + 0.022], 0.0042, T.laiton, 10).boulon(x, y, z + 0.004, 0.0078, T.laiton);
  if (!six) for (const i of [-1, 0, 1]) bx.boite(i * 0.036 - 0.0068, i * 0.036 + 0.0068, 0.202, 0.264, z0 + 0.0195, z0 + 0.0225, T.cuivre, 0.0008);
  for (const [x, y] of [[x0 + 0.01, y0 + 0.01], [x1 - 0.01, y0 + 0.01], [x0 + 0.01, y1 - 0.01], [x1 - 0.01, y1 - 0.01]]) bx.cyl([x, y, z1 - 0.018], [x, y, z1 + 0.0004], 0.0052, T.zingue, 8); bx.boulon(0.058, 0.185, z0 + 0.002, 0.008, T.zingue); bx.cyl([x0 - 0.022, 0.222, 0], [x0, 0.222, 0], 0.026, T.zingue, 6).cyl([x0 - 0.046, 0.222, 0], [x0 - 0.022, 0.222, 0], 0.023, T.zingue, 18);
  // champ tournant : deux pôles, comme un aimant qui tournerait autour du rotor
  const H = lot(1), POLE = [[0xffe9a0, 1], [0x35cdbd, 1]], r = 0.0968; for (const [k, a0] of [[0, 90], [1, 270]]) for (let j = 0; j < 12; j++) { const g0 = a0 - 54 + j * 9, g1 = g0 + 9; H.quadri([-0.098, ...ang(r, g0)], [-0.098, ...ang(r, g1)], [0.098, ...ang(r, g1)], [0.098, ...ang(r, g0)], [0, ...ang(1, (g0 + g1) / 2)], POLE[k]); }
  const Lt = lot(1), trait = (u0, v0, u1, v1, c) => { const n = 5, w = 0.0042, l = Math.hypot(u1 - u0, v1 - v0), nx = (-(v1 - v0) / l) * w, ny = ((u1 - u0) / l) * w, r = 0.0974, p = (u, v) => [u, ...ang(r, c + (v / r) / RAD)]; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, ua = u0 + (u1 - u0) * a, va = v0 + (v1 - v0) * a, ub = u0 + (u1 - u0) * b, vb = v0 + (v1 - v0) * b; Lt.quadri(p(ua - nx, va - ny), p(ub - nx, vb - ny), p(ub + nx, vb + ny), p(ua + nx, va + ny), [0, ...ang(1, c)], T.vide); } };
  for (const x of [-0.055, 0.055]) { const d = (k, c) => (k ? [[0.018, -0.024, -0.014, -0.024], [-0.018, -0.024, -0.018, -0.002], [-0.014, 0, 0.014, 0], [0.018, 0.002, 0.018, 0.024], [0.014, 0.024, -0.018, 0.024]] : [[-0.018, -0.026, -0.018, 0.026], [0.018, -0.026, 0.018, 0.026], [-0.018, -0.022, 0.018, 0.022]]).forEach(([a, b, e1, f]) => trait(x + a, b, x + e1, f, c)); d(0, 90); d(1, 270); }
  // défaut à la terre : trois éclairs qui se relaient, de la bobine à la carcasse, et l'isolant brûlé qui reste
  const feu = new THREE.MeshBasicMaterial({ color: 0xeaf7ff }), eclairs = [0, 1, 2].map((n) => { const E = lot(1); for (let j = 0; j < 3; j++) { const Q = []; for (let i = 0; i <= 6; i++) { const h = Math.sin((n * 7 + j * 3 + i + 1) * 12.9898) * 437.585, d = i % 6 ? h - Math.floor(h) - 0.5 : 0; Q.push([0.128 + d * 0.016 + (j - 1) * 0.006, ...ang(0.126 + 0.0055 * i, A1 + 6 + (j - 1) * 4 + d * 9)]); } E.fil(Q, 0.0017, T.blanc, { n: 5, pli: 0 }); } return E.fini(feu); });
  const br = lot(1); for (const [r, e] of [[0.1262, 0.012], [0.1565, 0.016]]) { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(e, e * 0.75, e * 0.75); g.translate(0.128, ...ang(r, A1 + 6)); br.geo(g, T.vide); }
  const halo = maille(new THREE.SphereGeometry(0.026, 16, 10), new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.35, depthWrite: false })); halo.position.set(0.128, ...ang(0.143, A1 + 6));
  const verreChamp = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.5, emissive: 0x3a3a34, roughness: 0.4, depthWrite: false }), champ = groupe(H.fini(verreChamp), Lt.fini(peinturesSans())); verreChamp.side = THREE.DoubleSide;
  return { fixe, capot, grille: grille.fini(peinturesSans()), tolerie, bobines, ligature: R.fini(peinturesSans()), onde: ondeB, rotor, cage: C.fini(peinturesSans()), ventilateur: F.fini(peinturesSans()), billes: RB.fini(peinturesSans()), tranches: tole.fini(peinturesSans()), boite: bx.fini(peinturesSans()), bornes, champ, verre: verreChamp, entree: [x0 - 0.05, 0.222, 0], masse: [0.058, 0.185, z0 + 0.01], eclairs, halo, brule: br.fini(peinturesSans()) };
}

const ROSE = '#ff7ab8'; // 120 V : la couleur de coffrets.js
/** Câble en gaine : pts (m), le long desquels courent des conducteurs décalés ; rend la gaine et le tracé de chaque conducteur. ouverte : [de, à], part de la longueur où la gaine est ouverte ; nu : longueur dénudée au début. */
export function cable(pts, r, brins, { ouverte = null, nu = 0, pli = r * 4, vers = null } = {}) {
  const Q = plier(pts, pli, 6), K = Q.length, D = Q.map((p, i) => Q[Math.min(K - 1, i + 1)].clone().sub(Q[Math.max(0, i - 1)]).normalize()), u = vers ? V(...vers) : Math.abs(D[0].y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0), b = V(), S = [0], L = lot(1); u.addScaledVector(D[0], -u.dot(D[0])).normalize();
  const U = Q.map((p, i) => { if (i) S.push(S[i - 1] + p.distanceTo(Q[i - 1])); u.addScaledVector(D[i], -u.dot(D[i])).normalize(); return [u.clone(), b.crossVectors(D[i], u).clone()]; }), total = S.at(-1);
  const a = (s) => { let i = 1; while (i < K - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return { p: Q[i - 1].clone().lerp(Q[i], k), u: U[i - 1][0].clone().lerp(U[i][0], k), b: U[i - 1][1].clone().lerp(U[i][1], k) }; };
  const bande = (s0, s1, o) => { if (s1 - s0 < 1e-3) return; const A = a(s0), B = a(s1), l = [A.p]; for (let i = 0; i < K; i++) if (S[i] > s0 + 1e-4 && S[i] < s1 - 1e-4) l.push(Q[i]); l.push(B.p); L.fil(l, r, T.noir, { n: 16, pli: 0, haut: A.u.toArray(), bouts: 3, r0: r * 0.78, tc: T.boitier, ...o }); };
  if (ouverte) { const [s0, s1] = ouverte.map((q) => q * total); bande(nu, s0); bande(s0, s1, { a0: 78, a1: 282, n: 11 }); bande(s1, total); } else bande(nu, total);
  // conducteurs : dans la gaine fermée, ils ne se dessinent pas (points marqués « cache »)
  const m = r * 1.5, f = r * 0.3, e = r * 0.05, vus = [[-1, nu ? nu + m : f], [total - f, total + 1], ...(ouverte ? [[ouverte[0] * total - m, ouverte[1] * total + m]] : [])], vu = (s) => vus.some(([x, y]) => s >= x && s <= y);
  const points = [...Q.map((p, i) => [S[i], p, ...U[i]]), ...vus.flatMap(([x, y]) => [x - e, x, y, y + e]).filter((s) => s > e && s < total - e).map((s) => { const q = a(s); return [s, q.p, q.u, q.b]; })].sort((x, y) => x[0] - y[0]);
  return { L, total, traces: brins.map(([x, y]) => points.map(([s, p, u, b]) => Object.assign(p.clone().addScaledVector(u, y).addScaledVector(b, x), { cache: !vu(s) }))) };
}

/** Alimentation 600 V. demarreur : 'progressif', 'etoile' (étoile-triangle, six fils) ou 'contacteur' ; marche : toujours en route (vue d'ensemble) ;
 *  detail : { xe, xs }, le coffret détaillé de coffrets.js prend la place de celui-ci, qui ne garde que le câble et le moteur. */
export function alimentation({ P, T: bouger }, { demarreur = 'progressif', lieu = null, marche = false, tore: avecTore = lieu?.tore !== false, bouton = lieu?.bouton !== false, detail = null }) {
  const Lieu = lieu || SEUL, { c, X, Z } = Lieu.coffret, k = (detail && Lieu.coffret.kd) || Lieu.coffret.k, centre = (detail && Lieu.coffret.cd) || c, six = demarreur === 'etoile';
  const base = new THREE.Matrix4().makeBasis(X, V(0, 1), Z).scale(V(k, k, k)).setPosition(centre), dans = (...o) => { const g = groupe(...o); g.applyMatrix4(base); return net(g); };
  const poser = (o, x, y, z = 0) => { o.position.set(x * 0.01, y * 0.01, (ZP + z) * 0.01); return o; }, mon = (x, y, z) => V(x * 0.01, y * 0.01, (ZP + z) * 0.01).applyMatrix4(base); // cm devant la platine → monde
  const pr = peinturesSans(), ph = COULEURS.phases.map((q) => [new THREE.Color(q).getHex(), 0]), vertT = [new THREE.Color(COULEURS.terre).getHex(), 0], blancT = [new THREE.Color(COULEURS.controle).getHex(), 0], rose = [new THREE.Color(ROSE).getHex(), 0], LAM = 0.085 * k;
  const PC = detail ? () => {} : P, xe = detail ? detail.xe.map((x) => x * 100) : [-23.4, -22.5, -21.6], xs = detail ? detail.xs.map((x) => x * 100) : [-7.9, -7, -6.1], bas = detail ? Lieu.coffret.bas ?? -41 : -41, rc = 2.1 * 0.01 * k;
  const fils = new Map(), ligne = (nom) => { if (!fils.has(nom)) fils.set(nom, lot(1)); return fils.get(nom); }, suivre = (nom, pts, r, t, o = {}) => ligne(nom).fil(pts, r * 0.01 * k, t, { lam: LAM, pli: 0.012 * k, ...o });

  // ---- câble d'alimentation : trois phases, deux terres, un fil de contrôle dans la même gaine ; le bout coupé montre la section
  const g0 = mon(xe[1], bas, 4.2), sol = V(g0.x, Lieu.sol + rc, g0.z), f = Lieu.fuite, d0 = g0.y - sol.y, fin = Math.max(0.42, 0.5 * k);
  const trajet = [sol.clone().addScaledVector(f, fin), sol.clone().addScaledVector(f, 0.3 * k + 0.1), sol.clone().addScaledVector(f, 0.05 * k).add(V(0, Math.min(0.03, d0 * 0.2), 0)), g0.clone().add(V(0, -Math.min(0.09 * k, d0 * 0.5), 0)), g0];
  const q = 0.0092 * k, brins = [[-0.95 * q, 0.55 * q], [0.95 * q, 0.55 * q], [0, -1.1 * q], [-1.12 * q, -0.75 * q], [1.12 * q, -0.75 * q], [0, 1.45 * q]], C1 = cable(trajet, rc, brins, { nu: 0.07 * k, ouverte: [0.26, 0.62], pli: 0.1 * k });
  P("Câble d'alimentation", net(C1.L.fini(pr)));
  const RP = 0.66, RT = 0.4, RG = 0.34, bout = (i) => C1.traces[i];
  // ---- câble du moteur
  const { c: mc, axe, R, L: Lm } = Lieu.moteur, mk = Math.min(R / 0.2, (Lm / 0.42) * 1.15), debout = axe.y > 0.5, W = debout ? Z.clone() : V(-axe.z, 0, axe.x); if (!debout && W.dot(Z) < 0) W.negate();
  const Y = debout ? V().crossVectors(W, axe).normalize() : V(0, 1), Xm = V().crossVectors(Y, W), mb = new THREE.Matrix4().makeBasis(Xm, Y, W).scale(V(borne(Lm / 0.42, mk * 0.85, mk * 1.3), mk, mk)).setPosition(mc), auMoteur = (...o) => { const g = groupe(...o); g.applyMatrix4(mb); return net(g); }, mot = (x, y, z) => V(x, y, z).applyMatrix4(mb);
  const s0 = mon(xs[1], bas, 4.2), s1 = s0.clone().add(V(0, -Math.min(0.1 * k, (s0.y - Lieu.sol) * 0.45), 0)), m0 = mot(-0.124, 0.222, 0), m1 = mot(-0.2, 0.222, 0), long = s1.distanceTo(m1);
  const route = long < 1.6 ? [s0, s1, V(s1.x, Math.max(Lieu.sol + 0.03, s1.y - 0.05), s1.z).lerp(V(m1.x, Lieu.sol + 0.03, m1.z), 0.12), V(m1.x, Lieu.sol + 0.03, m1.z).lerp(s1, 0.25).setY(Lieu.sol + 0.03), m1.clone().addScaledVector(Y, -0.02).lerp(V(m1.x, Lieu.sol + 0.03, m1.z), 0.2), m1, m0] : [s0, s1, s1.clone().lerp(m1, 0.5), m1, m0];
  const C2 = cable(route, rc * (six ? 1.12 : 1), six ? [[-1.1 * q, 0.5 * q], [0, 1.05 * q], [1.1 * q, 0.5 * q], [-1.1 * q, -0.6 * q], [0, -0.25 * q], [1.1 * q, -0.6 * q], [0, -1.25 * q]] : [brins[0], brins[5].map((v) => v * 0.35), brins[1], brins[2]], { ouverte: [0.34, 0.66], pli: 0.1 * k, vers: Z.toArray() });
  P('Câble du moteur', net(C2.L.fini(pr)));

  // ================================================================ le coffret
  const Mo = {}, mat = (nom, o) => ((Mo[nom] ||= []).push(o), o), lampes = []; // pièces qui bougent ou s'allument
  let yDep = bas; // bas des bornes de départ
  const entree = detail ? null : { lx: [-10.5, -7, -3.5], ya: 30.05 };
  // phases d'arrivée : du bout coupé jusqu'au disjoncteur
  for (let i = 0; i < 3; i++) suivre('arrivee', [...bout(i), ...(detail ? [mon(xe[i], bas + 1, 3)] : [mon(-20.6 - 2 * i, -36.5, 2.3), mon(-20.6 - 2 * i, 32.1 + 1.25 * i, 2.3), mon(entree.lx[i], 32.1 + 1.25 * i, 2.3), mon(entree.lx[i], entree.ya - 1, 2.3)])], RP, ph[i], { ph: i / 3, n: 7, pli: 0.018 * k, bouts: 1, tc: T.cuivre });
  if (!detail) {
    // tôle, porte, goulottes, rails
    PC('Coffret', dans(...caisson(62, 82, { glandes: [[-22.5, 2.1], [-7, 2.1 * (six ? 1.12 : 1)]] }).map((o) => poser(o, 0, 0))));
    const VG = 2, G = [[-28.3, 37.2, 28.3, 37.2], [7.6, 13.4, 28.3, 13.4], [-28.3, -35, -28.3, 37.2], [7.6, -31, 7.6, 37.2], [28.3, -31, 28.3, 37.2], [7.6, -4.6, 28.3, -4.6], [7.6, -20.5, 28.3, -20.5]];
    const fond = goulottes(lot(), G); rail(fond, 9.6, 26.6, 24); rail(fond, 9.6, 26.6, -12.6); PC('Goulottes et rails', dans(poser(fond.fini(pr), 0, 0)));
    const terre = barreTerre(lot(), 17.5, -35.4, 17, 9); PC('Barre de terre', dans(poser(terre.fini(pr), 0, 0)));
    // appareils
    const poses = new Map(), app = (rep, type, x, y, nom, opt = {}, z = 0) => { const L = lot(), t = APPAREILS[type](L, opt), o = poser(L.fini(pr), x, y, z); poses.set(rep, { x, y, z0: z, q: t }); const g = dans(o); g.userData.o = o; PC(nom, g); return o; };
    const faire = (nom, type, x, y, z, opt) => { const o = poser(MOBILES[type](lot(), opt).fini(pr), x, y, z); mat(nom, o); return o; };
    const xd = entree.lx[1], yd = 21.5;
    { const [o, h] = disjoncteurOuvert(), a = bras(); PC('Disjoncteur principal', dans(poser(o, xd, yd), poser(h, xd, yd))); a.position.set((xd + PIVOT[0]) * 0.01, (yd + PIVOT[1]) * 0.01, (ZP + PIVOT[2]) * 0.01); mat('contact', a); PC('Contact mobile du disjoncteur', dans(a)); }
    const tige = poser(MOBILES.tige(lot()).fini(pr), xd, yd); mat('tige', tige); PC('Tige de la poignée', dans(tige));
    // porte en verre, ses boutons, sa poignée
    PC('Porte du coffret', dans(...porte(62, 82).map((o) => { o.position.z += (ZP + PORTE) * 0.01; return o; })));
    const poignee = poser(MOBILES.poignee(lot()).fini(pr), xd, yd, PORTE); mat('poignee', poignee); PC('Poignée du disjoncteur', dans(poser(plaquePoignee(lot()).fini(pr), xd, yd, PORTE), poignee));
    const cad = poser(cadenas(), xd - 4.75, yd - 1, PORTE + 1.1); mat('cadenas', cad); PC('Cadenas', dans(cad));
    const yp = 36.6, bouge = (rep, type, x, nom, t) => { app(rep, type === 'au' ? 'au' : 'pb', x, yp, nom, {}, PORTE); const o = poser(MOBILES[type === 'au' ? 'champignon' : 'poussoir'](lot(), { t }).fini(pr), x, yp, PORTE + (type === 'au' ? 0 : 0.6)); mat(rep, o); PC(nom, dans(o)); };
    bouge('AU', 'au', 25, "Arrêt d'urgence"); if (bouton) bouge('GC', 'pb', 18.2, 'Bouton du contrôle de terre', T.noir);
    lampes.push([app('LTV', 'led', 12.6, yp, 'Voyant vert : sous tension', { t: T.ledVert }, PORTE), 'v'], [app('LTR', 'led', 7.6, yp, 'Voyant rouge : défaut', { t: T.ledRouge }, PORTE), 'r']); bouge('MAR', 'pb', 2.6, 'Bouton de départ', T.vert); bouge('ARR', 'pb', -2.4, "Bouton d'arrêt", T.rouge);
    // commande 120 V
    app('FP', 'fus', 12.3, 24, 'Fusibles du transformateur', { n: 2 }); app('TX', 'trans', 18, 4.4, 'Transformateur : 600 à 120 V', { w: 14, h: 13.4, d: 9 }); app('D', 'mcb', 16.2, 24, 'Petit disjoncteur du 120 V'); app('B', 'born', 17.6, -12.6, 'Bornes numérotées', { n: 22 }); app('ZEN', 'zener', 21.4, -27, 'Diode du contrôle de terre');
    const arm = (rep, x) => { const o = poser(MOBILES.armature(lot()).fini(pr), x, 24.6, 4.5); mat(rep, o); return o; };
    if (bouton) { app('R1', 'rel', 19.5, 24, 'Relais de maintien'); PC('Relais de maintien', dans(arm('R1', 19.5))); }
    if (avecTore) lampes.push([app('BEN', 'bender', 23.9, 24, 'Relais de fuite à la terre'), 'b']); else if (six) lampes.push([app('BEN', 'min', 23.9, 24, 'Minuterie étoile-triangle'), 't']);
    poses.set('GCA', { voie: VG, avant: [[-25.2, -38.6, 2.6], [-26.4, -37, 1.6]] }); poses.set('L1', { voie: 3, avant: [[-10.5, 12.3, 1.5], [-10.5, 11.5, 0.7], [3, 11.5, 0.7]] }); poses.set('L3', { voie: 3, avant: [[-3.5, 12.3, 1.5], [-3.5, 10.9, 0.7], [3, 10.9, 0.7]] }); poses.set('TER', { voie: 3, avant: [[12.3, -35.4, 2.6], [12.3, -33.6, 2.2]] }); poses.set('SSW', { voie: 3, avant: [[4.3, -9, 9], [5.4, -9, 6]] }); poses.set('TOR', { voie: 3, avant: [[-2, 6.2, 8], [1.5, 6.2, 6], [4.6, 6.2, 3]] });
    const relier = cableur(G, poses), W = (nom, t, r, l, o = {}) => { for (const fl of l) { const n = fl.split('>'); for (let i = 1; i < n.length; i++) { const [a, sa] = n[i - 1].split('.'), [b, sb] = n[i].split('.'); ligne(nom).fil(relier(a, b, sa === 'h' ? 1 : sa === 'b' ? -1 : 0, sb === 'h' ? 1 : sb === 'b' ? -1 : 0).map((p) => mon(...p)), r * 0.01 * k, t, { lam: LAM * 0.8, pli: 0.007 * k, ...o }); } } };
    W('commande600', ph[0], 0.17, ['L1>FP.h']); W('commande600', ph[2], 0.17, ['L3>FP.h']); W('commande600', ph[0], 0.17, ['FP.b>TX.h']); W('commande600', ph[2], 0.17, ['FP.b>TX.h']);
    W('commande120', rose, 0.15, ['TX.b>D.h', 'D.b>LTV', ...(avecTore || six ? ['D.b>BEN.h'] : []), ...(bouton ? ['D.b>R1.b'] : []), 'D.b>B.h', 'D.b>MAR']); W('ordre', rose, 0.15, ['MAR>SSW']); if (avecTore) W('mesure', [0x9fb4c8, 0], 0.14, ['TOR>BEN.b']);
    // boucle du contrôle de terre : câble, arrêt d'urgence, bouton (ou contact du relais), diode, barre de terre
    for (const p of [bout(5)]) suivre('boucle', [...p, mon(-25.2, -38.6, 2.6)], RG, blancT, { n: 6, bouts: 1, tc: T.cuivre }); W('boucle', blancT, 0.22, ['GCA>AU', ...(bouton ? ['AU>GC', 'GC>ZEN.h'] : ['AU>ZEN.h']), 'ZEN.h>TER']); if (bouton) W('maintien', blancT, 0.18, ['GC>R1.h', 'R1.h>ZEN.h']);
    // terres
    for (const [i, x] of [[3, 10.2], [4, 14.4]]) suivre('terre', [...bout(i), mon(-22.5 + (i - 3.5) * 1.6, -37.9, 1), mon(x, -37.9, 1), mon(x, -35.4, 2.4)].reverse(), RT, vertT, { n: 7, bouts: 2, tc: T.cuivre, pli: 0.015 * k });
    // tore, disjoncteur de la pompe, démarreur
    const fond600 = (i, pts, o = {}) => suivre('coffret', pts.map((p) => mon(...p)), RP, ph[i], { ph: i / 3, n: 8, pli: 0.01 * k, ...o });
    if (avecTore) app('TORE', 'tore', xd, 7, 'Tore de détection');
    const lx = entree.lx, y0 = yd - 8.6;
    if (demarreur === 'progressif') {
      app('DEM', 'ssw', xd, -13.4, 'Démarreur progressif', { puces: false }); const px = xd, py = -13.4, th = lot(); for (let i = -1; i < 2; i++) for (const s of [-1, 1]) th.onde(0, (i + 1) / 3 + (s < 0 ? 0.5 : 0)).rond(i * 6.1, -4 + s * 2.75, 1.9, 15.3, 16, T.blanc, 20, 0.2).rond(i * 6.1, -4 + s * 2.75, 1.3, 16, 16.2, ph[i + 1], 18);
      Mo.onde = matOnde(0.35); PC('Thyristors', dans(poser(th.fini(Mo.onde.m), px, py)));
      const pt = lot(); for (let i = -1; i < 2; i++) pt.boite(i * 6.1 - 0.5, i * 6.1 + 0.5, -9.5, 1.5, 0.5, 1, T.cuivre, 0.08).boite(i * 6.1 - 0.7, i * 6.1 + 0.7, 0.5, 1.6, 0, 0.5, [0xe9ecef, 0.4]).boite(i * 6.1 - 0.7, i * 6.1 + 0.7, -9.6, -8.5, 0, 0.5, [0xe9ecef, 0.4]); pt.boite(-8, 8, -4.7, -3.3, 1, 1.9, T.noir, 0.15); const der = mat('derive', poser(pt.fini(pr), px, py, 15.4)); PC('Contact de dérivation', dans(der));
      for (let i = 0; i < 3; i++) { const x = px + (i - 1) * 6.4; fond600(i, [[lx[i], y0 + 1, 2.3], [lx[i], avecTore ? 4 : 6, avecTore ? 4.4 : 3], [lx[i], 2.2, 6.5], [x, 1.6, 9.2], [x, 0.2, 9.2]], { pli: 0.014 * k }); } yDep = py - 14.2;
      for (let i = 0; i < 3; i++) { const x = px + (i - 1) * 6.4; suivre('depart', [mon(x, yDep + 1, 9.2), mon(x, yDep - 1.5, 9.2), mon(xs[i], bas + 5, 4.5), ...C2.traces[[0, 1, 2][i]]], RP, ph[i], { ph: i / 3, n: 8, pli: 0.014 * k }); }
    } else if (six) {
      const yc = -15, xm = [-18, -10.4, -1.6], e3 = 5.5 / 3; app('CP', 'disj2', xd, 2.9, 'Disjoncteur de la pompe', { levier: true });
      [['Contacteur étoile', 'etoile'], ['Contacteur triangle', 'triangle'], ['Contacteur principal', 'principal']].forEach(([nom, q3], i) => { app(q3, 'cont', xm[i], yc, nom); const o = poser(MOBILES.nez(lot()).fini(pr), xm[i], yc, 8.1); mat(q3, o); PC(nom, dans(o)); }); lampes.push([app('OL', 'ol', xm[2], yc - 8.95, 'Relais de surcharge'), 's']);
      const vr = lot(); vr.boite(-0.7, 0.7, -3.2, 3.2, 0, 6.6, T.boitier, 0.2).boite(-0.5, 0.5, -2.2, 2.2, 6.6, 6.7, T.vide); PC('Verrou mécanique', dans(poser(vr.fini(pr), (xm[0] + xm[1]) / 2, yc + 1))); const bc = lot(); bc.boite(-1.5, 1.5, -0.32, 0.32, 0, 0.7, T.jaune, 0.1).rond(0, 0, 0.4, 0.7, 1, T.zingue, 12); const vb = poser(bc.fini(pr), (xm[0] + xm[1]) / 2, yc + 1, 6.7); mat('verrou', vb); PC('Verrou mécanique', dans(vb));
      const st = lot(); st.boite(-2.6, 2.6, 0.2, 1.3, 2.6, 3.4, T.cuivre, 0.08); for (let i = -1; i < 2; i++) st.boite(i * e3 - 0.35, i * e3 + 0.35, -1.2, 0.3, 2.7, 3.3, T.cuivre); PC('Pont de cuivre : point commun', dans(poser(st.fini(pr), xm[0], yc + 5.9)));
      const yb = (i) => -5.1 - 0.95 * i, zb = (i) => 2.1 + 1.15 * i, t = (m, i) => xm[m] + (i - 1) * e3, cl = [0, 1, 2].map((i) => xd + (i - 1) * 3);
      for (let i = 0; i < 3; i++) { fond600(i, [[lx[i], y0 + 1, 2.3], [lx[i], 11.6, 2.3], [cl[i], 10.9, 2.3], [cl[i], 9, 2.3]]); fond600(i, [[cl[i], -3, 2.3], [cl[i], -3.9, 2.3], [cl[i], yb(i), zb(i)], [t(2, i), yb(i), zb(i)], [t(2, i), -7.9, zb(i)], [t(2, i), yc + 5.2, 3.2]]); fond600(i, [[cl[i], yb(i), zb(i)], [t(1, i), yb(i), zb(i)], [t(1, i), -7.9, zb(i)], [t(1, i), yc + 5.2, 3.2]]); }
      const yo = yc - 8.95 - 3.5, fin3 = [0, 1, 2], de = [2, 0, 1]; // de : pôle i du triangle → bobine dont il tient le bout (T6, T4, T5)
      for (const i of fin3) suivre('depart', [mon(t(2, i), yo + 0.6, 3.2), mon(t(2, i), yo - 1.2, 3.2), mon(xs[1] + (i - 1) * 1.1 + 1, bas + 4.5, 4.4), ...C2.traces[i]], 0.5, ph[i], { ph: i / 3, n: 7, pli: 0.012 * k });
      const yj = (i) => yc - 7.6 - 1.1 * i, zj = (i) => 2 + 1.15 * i;
      for (const i of fin3) { const b = de[i], tour = [mon(t(1, i), yc - 5.2, 3.2), mon(t(1, i), yj(i), zj(i)), mon(t(1, i), yj(2) - 2.4, zj(i)), mon(xs[1] + (i - 1) * 1.1 - 1.4, bas + 4.5, 3.4), ...C2.traces[3 + b]], pont3 = [mon(t(1, i), yj(i), zj(i)), mon(t(0, i), yj(i), zj(i)), mon(t(0, i), yc - 6.6, 3.2), mon(t(0, i), yc - 5.2, 3.2)];
        suivre('triangle', tour, 0.5, ph[i], { ph: i / 3, n: 7, pli: 0.01 * k }); suivre('pontTriangle', pont3, 0.5, ph[i], { ph: i / 3, n: 7, pli: 0.01 * k }); suivre('etoile', tour, 0.5, ph[b], { ph: b / 3, n: 7, pli: 0.01 * k, sens: -1 }); suivre('etoile', pont3, 0.5, ph[b], { ph: b / 3, n: 7, pli: 0.01 * k }); }
    } else {
      const yc = -10.5, a = lot(), e3 = 4.2; a.boite(-6.8, 6.8, -9.2, 9.2, 0, 3.6, T.noir, 0.3).boite(-6.8, 6.8, -9.2, -6.4, 3.6, 7.4, T.boitier, 0.2).boite(-6.8, 6.8, 6.4, 9.2, 3.6, 7.4, T.boitier, 0.2); for (const x of [-6.6, -2.1, 2.1, 6.6]) a.boite(x - 0.16, x + 0.16, -6.4, 6.4, 3.6, 8, T.noir); // gros contacteur, chambres de coupure retirées
      for (let i = -1; i < 2; i++) for (const s of [-1, 1]) { const x = i * e3; a.boite(x - 1, x + 1, s > 0 ? 2.6 : -9.6, s > 0 ? 9.6 : -2.6, 4, 4.6, T.cuivre, 0.08).boite(x - 0.8, x + 0.8, s > 0 ? 2.6 : -3.8, s > 0 ? 3.8 : -2.6, 4.6, 5.1, [0xe9ecef, 0.4]).boulon(x, s * 7.9, 7.4, 0.62); }
      PC('Contacteur', dans(poser(a.fini(pr), xd, yc))); poses.set('CONT', { x: xd, y: yc });
      const p2 = lot(); for (let i = -1; i < 2; i++) p2.boite(i * e3 - 0.85, i * e3 + 0.85, -3.7, 3.7, 0.5, 1.05, T.cuivre, 0.08).boite(i * e3 - 0.75, i * e3 + 0.75, 2.7, 3.7, 0, 0.5, [0xe9ecef, 0.4]).boite(i * e3 - 0.75, i * e3 + 0.75, -3.7, -2.7, 0, 0.5, [0xe9ecef, 0.4]).boite(i * e3 - 0.35, i * e3 + 0.35, -0.6, 0.6, 1.05, 2.2, T.zingue); p2.boite(-5.9, 5.9, -0.9, 0.9, 2.2, 3.1, T.beige, 0.15); const br = mat('ponts', poser(p2.fini(pr), xd, yc, 5.15)); PC('Contacts mobiles du contacteur', dans(br));
      lampes.push([app('OL', 'ol', xd, yc - 15.2, 'Relais de surcharge', { w: 12.6, h: 9 }), 's']);
      for (let i = 0; i < 3; i++) { const x = xd + (i - 1) * e3; fond600(i, [[lx[i], y0 + 1, 2.3], [lx[i], avecTore ? 4 : 6, avecTore ? 4.4 : 3], [x, yc + 10.4, 4.3], [x, yc + 8.6, 4.3]]); suivre('depart', [mon(x, yc - 9.4, 4.3), mon(x, yc - 10.6, 4.3), mon(x, yc - 11, 3.2)], RP, ph[i], { ph: i / 3, n: 8 }); suivre('depart', [mon(x, yc - 19, 3.2), mon(x, yc - 20.6, 3.2), mon(xs[i], bas + 4.6, 4.3), ...C2.traces[i]], RP, ph[i], { ph: i / 3, n: 8, pli: 0.014 * k }); }
    }
  } else { // vue d'ensemble : les fils sortent du coffret détaillé
    for (let i = 0; i < 3; i++) suivre('depart', [mon(xs[i], bas + 1, 3), ...C2.traces[i]], RP, ph[i], { ph: i / 3, n: 8 }); if (six) for (let i = 0; i < 3; i++) suivre('triangle', [mon(xs[i] + 0.6, bas + 1, 2), ...C2.traces[3 + i]], 0.5, ph[i], { ph: i / 3, n: 7 });
    suivre('boucle', bout(5), RG, blancT, { n: 6, bouts: 1, tc: T.cuivre }); for (const i of [3, 4]) suivre('terre', [...bout(i)].reverse(), RT, vertT, { n: 7, bouts: 2, tc: T.cuivre });
  }

  // ================================================================ le moteur
  const moteur = !marche && moteurOuvert(six), caches = [], U = (v) => mot(...v);
  const aux = six ? [[0, 0], [1, 0], [2, 0], [2, 1], [0, 1], [1, 1]] : [[0, 0], [1, 0], [2, 0]]; // borne de chaque fil : rangée du bas T1 T2 T3, rangée du haut T6 T4 T5
  if (moteur) {
    aux.forEach(([i, j], n) => { const b = moteur.bornes[i * 2 + j], p = [mot(-0.12, 0.222 + (n % 3 - 1) * 0.008, n > 2 ? 0.01 : -0.006), mot(-0.07, 0.222 + (n % 3 - 1) * 0.006, 0.01), mot(b[0] - 0.012, b[1] + (j ? 0.016 : -0.018), b[2] + 0.03), mot(b[0], b[1], b[2] + 0.012)]; if (n < 3) suivre('depart', p, 0.5 / k * mk, ph[n], { ph: n / 3, n: 7, lam: LAM }); else { const q3 = n - 3, pole = [1, 2, 0][q3]; suivre('triangle', p, 0.5 / k * mk, ph[pole], { ph: pole / 3, n: 7 }); suivre('etoile', p, 0.5 / k * mk, ph[q3], { ph: q3 / 3, n: 7, sens: -1 }); } });
    const H = moteur, mettre = (nom, ...o) => { const g = auMoteur(...o); caches.push(g); P(nom, g); };
    mettre('Carcasse du moteur', H.fixe); mettre('Ventilateur', H.ventilateur); mettre('Capot du ventilateur', H.capot, H.grille); mettre('Tôles du stator', H.tolerie, H.tranches); mettre('Bobines du moteur', H.bobines, H.ligature); mettre('Rotor', H.rotor, H.cage); mettre('Roulements à billes', H.billes); mettre('Boîte à bornes', H.boite); mettre('Champ tournant', H.champ);
  }
  const nt = six ? 6 : 3, masse = moteur ? [mot(-0.12, 0.214, -0.014), mot(0.02, 0.19, -0.03), U(moteur.masse)] : []; // la terre du moteur revient à la barre du coffret
  suivre('terreMoteur', [...masse.reverse(), ...[...C2.traces[nt]].reverse(), ...(detail ? [mon(xs[1], bas + 1, 1)] : [mon(-4.4, -37.4, 1.6), mon(18.6, -37.4, 1.6), mon(18.6, -35.4, 2.4)])], RT, vertT, { n: 7, pli: 0.014 * k });
  const NOMS = { arrivee: 'Trois phases : arrivée', coffret: 'Trois phases : coffret', depart: 'Trois phases : vers le moteur', etoile: 'Trois autres fils du moteur', triangle: 'Trois autres fils du moteur', pontTriangle: 'Trois autres fils du moteur', commande600: 'Fils 600 V du transformateur', commande120: 'Fils du 120 V', ordre: 'Ordre de départ', mesure: 'Fils du tore', boucle: 'Contrôle de terre', maintien: 'Contrôle de terre', terre: 'Conducteurs de terre', terreMoteur: 'Conducteurs de terre' }, O = {};
  for (const [n, L] of fils) { O[n] = net(L.fini(FIL[0][0])); P(NOMS[n], O[n]); }
  P('Conducteurs de terre', reserve(...FIL.flat(), ...jeuSans().toutes())); // matières prêtes à passer devant la foreuse
  if (moteur) { const g = auMoteur(...moteur.eclairs, moteur.halo, moteur.brule); P('Défaut à la terre', g); caches.push(g); }

  // ================================================================ le mouvement
  const dur = DUREE[demarreur], elan = (t) => (t < REPART ? 1 : t < DEPART ? 0 : t < COUPE ? borne(1 - (1 - borne((t - DEPART) / dur)) ** (demarreur === 'progressif' ? 1.6 : 2.4)) : Math.exp(-(t - COUPE) / 1.3));
  const PAS = 0.05, table = [0]; for (let t = 0; t < FIN; t += PAS) table.push(table.at(-1) + elan(t) * PAS);
  const angle = (t) => { const i = Math.min(table.length - 2, Math.floor(t / PAS)); return table[i] + (table[i + 1] - table[i]) * (t / PAS - i); }, etat = (n, e) => O[n] && allumer(O[n], e);
  bouger((t0) => {
    const t = marche ? 2 : t0 % FIN, avant = t < REPART, sect = avant ? 1 : part(t, FERME - 0.45, FERME) - part(t, OUVRE - 0.45, OUVRE), lie = sect > 0.97, boucle = avant || (bouton ? t > APPUIE + 0.15 && t < OUVRE : true), mine = avant || (bouton ? t > MINE : true), v600 = lie && mine, v120 = v600 && (avant || t > Math.max(FERME, bouton ? MINE : 0) + 0.3), tourne = v600 && (avant || (t > DEPART && t < COUPE)), w = elan(t);
    pulser(t0); uAngle.value = (t0 * TOURS) % 1;
    const faute = t > DEFAUT && t < COUPE, vue = t > COUPE && t < OUVRE, etoile = tourne && !avant && t < PASSE - 0.8, triangle = tourne && (avant || t > PASSE - 0.5), derive = tourne && (avant || t > PASSE);
    etat('arrivee', tourne ? 2 : mine ? 1 : 0); etat('coffret', tourne ? 2 : v600 ? 1 : 0); etat('depart', tourne && (!six || etoile || triangle) ? 2 : 0);
    if (six && O.triangle) { const e = etoile; if (O.etoile) O.etoile.visible = e; O.triangle.visible = !e; if (O.pontTriangle) O.pontTriangle.visible = !e; etat('etoile', 2); etat('triangle', triangle ? 2 : 0); etat('pontTriangle', triangle ? 1 : 0); }
    etat('commande600', v600 ? 2 : 0); etat('commande120', v120 ? 2 : 0); etat('ordre', v120 && t > DEPART - 0.1 && t < DEPART + 0.5 ? 2 : 0); etat('mesure', v600 ? (faute ? 2 : 1) : 0); etat('boucle', boucle ? 2 : 0); etat('maintien', boucle && (avant || t > TIENT) ? 2 : 0); etat('terre', faute || (boucle && t < DEPART) ? 2 : 3); etat('terreMoteur', faute ? 2 : 3);
    if (moteur) {
      const force = !tourne ? 0 : avant ? 0.9 : demarreur === 'progressif' ? 0.45 + 0.45 * w : 1.25 - 0.35 * w; moteur.onde.gain.value = force; const tr = angle(t) * TOURS * 0.94; // le rotor prend un peu de retard sur le champ
      moteur.champ.visible = tourne; moteur.champ.rotation.x = -uAngle.value * TAU; moteur.verre.opacity = 0.5; const a = -tr * TAU; for (const o of [moteur.rotor, moteur.cage, moteur.ventilateur]) o.rotation.x = a; moteur.billes.rotation.x = a * 0.41;
      if (lieu) for (const o of caches) o.visible = t > 14.9 && t < 25.3; // sur la foreuse, le moteur est derrière le coffret : il ne se montre qu'à son tour
      const jet = Math.floor(t0 * 13) % 3; moteur.eclairs.forEach((o, i) => { o.visible = faute && i === jet; }); moteur.halo.visible = faute; moteur.halo.scale.setScalar(0.8 + 0.35 * Math.abs(Math.sin(t0 * 21))); moteur.brule.visible = t > DEFAUT && t < 25.3;
    }
    if (detail) return;
    Mo.contact[0].rotation.x = (1 - sect) * 36 * RAD; Mo.tige[0].rotation.z = (1 - sect) * Math.PI / 2; Mo.poignee[0].rotation.z = (1 - sect) * Math.PI / 2; Mo.cadenas[0].visible = t > OUVRE + 0.7;
    const presse = (nom, a, b, c0 = 0.55) => { const o = Mo[nom]?.[0]; if (o) { o.userData.z0 ??= o.position.z; o.position.z = o.userData.z0 - c0 * 0.01 * (avant ? 0 : part(t, a - 0.2, a) - part(t, b, b + 0.25)); } };
    presse('GC', APPUIE, LACHE); presse('MAR', DEPART - 0.15, DEPART + 0.35);
    if (Mo.R1) Mo.R1[0].rotation.x = (v120 && boucle && (avant || t > TIENT) ? 0 : 1) * 16 * RAD;
    for (const n of ['etoile', 'triangle', 'principal']) if (Mo[n]) { const o = Mo[n][0]; o.userData.z0 ??= o.position.z; const pris = n === 'etoile' ? etoile : n === 'triangle' ? triangle : etoile || triangle; o.position.z = o.userData.z0 - (pris ? 0.0075 : 0); }
    if (Mo.verrou) Mo.verrou[0].rotation.z = (etoile ? 1 : triangle ? -1 : 0) * 18 * RAD;
    if (Mo.derive) { const o = Mo.derive[0]; o.userData.z0 ??= o.position.z; o.position.z = o.userData.z0 + (derive ? 0 : 0.022); Mo.onde.gain.value = tourne && !derive ? 0.35 + 0.75 * w : 0; }
    if (Mo.ponts) { const o = Mo.ponts[0]; o.userData.z0 ??= o.position.z; o.position.z = o.userData.z0 + (tourne ? 0 : 0.016); }
    for (const [o, q] of lampes) { // v : sous tension, r : défaut, b : relais de fuite, s : surcharge, t : minuterie
      const m = jeuSans()(false, { v: v120, b: v120 && !vue, t: tourne }[q] || false, { r: vue, b: vue, s: vue }[q] || false); if (o.material !== m) o.material = m;
    }
  });
}
alimentation.vue = [0.34, 0.3, 1];

/** module : ensemble posé de biais sur le chantier ; face et axe sont alors les siens.
 *  Coffret 600 V et moteur électrique de chaque foreuse : repères sur la vue d'ensemble, sens de la porte, axe et part du moteur (le reste : pompes).
 *  tore : false, le schéma ne montre pas de relais de fuite ; bouton : false, la boucle du contrôle de terre se ferme sans bouton ; taille : coffret détaillé, en cm. */
export const ELECTRIQUES = {
  'stm-1500': { module: '2', coffret: '2>30', face: [0, 0, -1], moteur: '2>29>17', axe: [1, 0, 0], demarreur: 'progressif' },
  'dr1500-u': { module: '2', coffret: '2>3', face: [0, 0, -1], moteur: '2>10', axe: [1, 0, 0], demarreur: 'contacteur' },
  'dr600-mu': { coffret: 'A>8', face: [-1, 0, 0], moteur: 'A>3', axe: [1, 0, 0], demarreur: 'progressif', taille: [138, 72] },
  'lp12-4845': { coffret: '9', face: [0, 0, -1], moteur: '6', axe: [0, 0, 1], tranche: [0, 0.52], demarreur: 'progressif', taille: [122, 76] },
  'cubex-mri-5200': { coffret: '3>18', face: [-1, 0, 0], moteur: '4>F10>5', axe: [0, 0, 1], demarreur: 'contacteur', tore: false },
  'cubex-mri-6200': { coffret: '6', face: [-1, 0, 0], moteur: 'F10', axe: [0, 0, 1], tranche: [0, 0.58], demarreur: 'contacteur' },
  'epiroc-diamec-u6': { coffret: '3>A', face: [1, 0, 0], moteur: '3>B', axe: [1, 0, 0], k: 0.7, demarreur: 'contacteur' },
  du311: { coffret: '4>18>5', face: [-1, 0, 0], moteur: '4>9>4', axe: [0, 1, 0], demarreur: 'etoile', tore: false, bouton: false },
  'du311-std': { boite: [[-4.1, 1.02, -0.36], [-3.8, 1.92, 0.36]], face: [-1, 0, 0], moteur: '11>9>4', axe: [1, 0, 0], demarreur: 'etoile', tore: false, bouton: false },
};
/** Place de l'alimentation sur le modèle de la foreuse ; trouver : celui de placer.js. */
export function placeElectrique(root, id, trouver) {
  const q = ELECTRIQUES[id]; if (!q) return null;
  const module = q.module && trouver(root, q.module)[0], tour = module ? module.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(), droit = new THREE.Matrix4().makeRotationFromQuaternion(tour.clone().invert()), v = V(), m4 = new THREE.Matrix4();
  const boiteDe = (l) => { // dans les axes du module
    const b = new THREE.Box3(); if (!module) { for (const o of l) b.expandByObject(o, true); return b; }
    for (const o of l) o.traverse((e) => { if (!e.isMesh || e.userData.isEdges || e.isInstancedMesh) return; m4.multiplyMatrices(droit, e.matrixWorld); const p = e.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m4)); });
    return b;
  };
  const bc = q.boite ? new THREE.Box3(V(...q.boite[0]), V(...q.boite[1])) : boiteDe(trouver(root, q.coffret)), bm = boiteDe(trouver(root, q.moteur).slice(0, 1));
  if (bc.isEmpty() || bm.isEmpty()) throw new Error(`Alimentation 600 V : pièce introuvable sur ${id}`);
  const Z = V(...q.face), X = V(0, 1).cross(Z), t = bc.getSize(V()), c = bc.getCenter(V()), large = Math.abs(t.dot(X)), tenir = ([l, h]) => q.k || Math.min(large / (l * 0.01), t.y / (h * 0.01)) * 0.94, k = tenir([62, 82]), kd = tenir(q.taille || [62, 82]);
  c.addScaledVector(Z, Math.abs(t.dot(Z)) / 2); const cd = c.clone().addScaledVector(Z, -0.13 * kd); c.addScaledVector(Z, -0.13 * k); // kd, cd : le coffret détaillé de coffrets.js
  const axe = V(...q.axe), tm = bm.getSize(V()), i = q.axe.indexOf(1), [a, b] = q.tranche || [0, 1], cm = bm.getCenter(V()), Lm = tm.getComponent(i) * (b - a); cm.setComponent(i, bm.min.getComponent(i) + tm.getComponent(i) * ((a + b) / 2));
  const R = Math.min(...[0, 1, 2].filter((j) => j !== i).map((j) => tm.getComponent(j))) * 0.42;
  const fuite = V(...(q.fuite || q.face)); for (const o of [c, cd, X, Z, cm, axe, fuite]) o.applyQuaternion(tour);
  return { coffret: { c, X, Z, k, cd, kd, bas: -(q.taille || [62, 82])[1] / 2 }, moteur: { c: cm, axe, R, L: Lm * 0.7 }, sol: 0.05, fuite, demarreur: q.demarreur, tore: q.tore, bouton: q.bouton };
}
