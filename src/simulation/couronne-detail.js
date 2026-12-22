// Coupe du trou (coupe.js), vue « Couronne » : formes affinées de la couronne imprégnée (impregnated bit), de l'alésoir
// (reaming shell) et de l'arrache-carotte (core lifter), et repères de ce que la couronne coupe (saignée, kerf ; carotte).
//
// Pour la coupe du trou seulement : le catalogue (src/models/epiroc-ith/barrels.js, bit et shell) ne change pas. Mêmes
// cotes : rayons, hauteurs, 8 passages d'eau aux mêmes angles et à la même hauteur (9 mm), 6 plages d'alésoir. Ce qui est
// ajouté (arrondis, chanfreins, fond arrondi des passages, filets qui s'emboîtent) : valeurs non validées, à l'œil.
//
//  - affinerBas(B, { basse }) : B = piecesCoupe().bas ; remplace la géométrie des pièces (avant que coupe.js leur donne
//    leurs matières) ; rend les cotes utiles à la matière (coupe-couronne.js) ;
//  - creerReperes(ctx) : { groupe, maj(etat), dessiner(tex), liberer() } : bout de la carotte dans la couronne, cercles de
//    la saignée au fond du trou, roc autour (vue de face).
import * as THREE from 'three';
import { geometrieAretes } from './lisere.js';

const TOUR = 2 * Math.PI;
// Couronne du catalogue (barrels.js:114) : passages tous les π/4, 0,18 rad de large, 9 mm de haut ; matrice de 22 mm.
export const PASSAGES = { n: 8, demi: 0.09, haut: 0.009, matrice: 0.022, arrondi: 0.003 };
const PIN = 0.025; // longueur des filets (barrels.js)

// ---------------------------------------------------------------- petite fabrique de maillages (axe y, comme shapes.js)
function maille() {
  const pos = [], nor = [], idx = [];
  const s = (x, y, z, a, b, c) => { pos.push(x, y, z); nor.push(a, b, c); return pos.length / 3 - 1; };
  return {
    s,
    /** point de rayon r, d'angle t (repère de shapes.js : r sin t, y, r cos t), normale (nr le long du rayon, ny) */
    p: (r, t, y, nr, ny) => s(r * Math.sin(t), y, r * Math.cos(t), nr * Math.sin(t), ny, nr * Math.cos(t)),
    quad: (a, b, c, d) => idx.push(a, b, c, a, c, d),
    fin() {
      // sens des triangles d'après les normales des sommets
      for (let i = 0; i < idx.length; i += 3) {
        const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const k = nx * (nor[a] + nor[b] + nor[c]) + ny * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + nz * (nor[a + 2] + nor[b + 2] + nor[c + 2]);
        if (k < 0) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setIndex(idx);
      return g;
    },
  };
}

/** Pièce tournée : profil fermé [[r, y], …], arêtes franches (comme lathe de shapes.js), seg côtés. */
function tournee(profil, seg) {
  const M = maille(), pts = [...profil, profil[0]];
  // sens du profil (aire) : normales vers le dehors de la matière
  let aire = 0;
  for (let i = 0; i < pts.length - 1; i++) aire += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
  const sg = aire > 0 ? 1 : -1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], l = Math.hypot(r1 - r0, y1 - y0);
    if (l < 1e-7) continue;
    const nr = (sg * (y1 - y0)) / l, ny = (-sg * (r1 - r0)) / l;
    let avant = null;
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * TOUR, v = [M.p(r0, t, y0, nr, ny), M.p(r1, t, y1, nr, ny)];
      if (avant) M.quad(avant[0], v[0], v[1], avant[1]);
      avant = v;
    }
  }
  return M.fin();
}

/** Filet trapézoïdal suggéré (anneaux, comme thread de shapes.js) de y0 à y1, autour du rayon r ; le même tracé sert au
 *  mâle (jeu < 0) et au femelle (jeu > 0) : en coupe, ils s'emboîtent. */
function filet(r, y0, y1, pas, jeu) {
  const n = Math.max(1, Math.round((y1 - y0) / pas)), p = (y1 - y0) / n, d = p * 0.17, out = [];
  for (let i = 0; i < n; i++) {
    const y = y0 + i * p;
    for (const [f, k] of [[0.06, -0.5], [0.4, -0.5], [0.56, 0.5], [0.9, 0.5]]) out.push([r + k * d + jeu, y + f * p]);
  }
  return out;
}

// ---------------------------------------------------------------- couronne : matrice diamantée
/** Matrice : anneau à face semi-ronde, 8 passages à flancs parallèles et fond arrondi (même angle, même hauteur). */
function geoMatrice({ rI, rE, basse }) {
  const { n, demi, haut, matrice, arrondi: q } = PASSAGES;
  const M = maille(), w0 = demi * ((rI + rE) / 2), yC = haut - w0, NA = basse ? 4 : 6, NF = basse ? 5 : 8, NT = basse ? 5 : 9;
  const demiLarg = (y) => (y <= yC ? w0 : y < haut ? Math.sqrt(Math.max(0, w0 * w0 - (y - yC) * (y - yC))) : 0);
  const paliers = [yC]; // hauteurs du fond arrondi
  for (let i = 1; i <= NF; i++) paliers.push(yC + w0 * Math.sin((i / NF) * (Math.PI / 2)));
  paliers.push(haut + 0.004, matrice);
  // profil, de l'alésage (haut) à la face, puis au dehors (haut) : r, y, normale
  const prof = [...paliers].reverse().map((y) => [rI, y, -1, 0]);
  for (let i = 0; i <= NA; i++) { const a = (i / NA) * (Math.PI / 2); prof.push([rI + q - q * Math.cos(a), q - q * Math.sin(a), -Math.cos(a), -Math.sin(a)]); }
  for (let i = 0; i <= NA; i++) { const a = (i / NA) * (Math.PI / 2); prof.push([rE - q + q * Math.sin(a), q - q * Math.cos(a), Math.sin(a), -Math.cos(a)]); }
  prof.push(...paliers.map((y) => [rE, y, 1, 0]));
  for (let k = 0; k < n; k++) {
    let avant = null;
    for (const [r, y, nr, ny] of prof) {
      const w = Math.asin(demiLarg(y) / r), t0 = (k * TOUR) / n + w, t1 = ((k + 1) * TOUR) / n - w, L = [];
      for (let i = 0; i <= NT; i++) L.push(M.p(r, t0 + ((t1 - t0) * i) / NT, y, nr, ny));
      if (avant) for (let i = 0; i < NT; i++) M.quad(avant[i], avant[i + 1], L[i + 1], L[i]);
      avant = L;
    }
    // passage k : flanc, fond arrondi, flanc
    const a = (k * TOUR) / n, sa = Math.sin(a), ca = Math.cos(a), chemin = [];
    const ys = [];
    for (let i = 0; i <= NA; i++) ys.push(q - q * Math.cos((i / NA) * (Math.PI / 2)));
    for (const y of ys) chemin.push([-w0, y, 1, 0]);
    for (let i = 0; i <= 2 * NF; i++) { const f = Math.PI - (i / (2 * NF)) * Math.PI; chemin.push([w0 * Math.cos(f), yC + w0 * Math.sin(f), -Math.cos(f), -Math.sin(f)]); }
    for (const y of ys.reverse()) chemin.push([w0, y, -1, 0]);
    let pr = null;
    for (const [c, y, nc, ny] of chemin) {
      const e = y < q ? q - Math.sqrt(Math.max(0, q * q - (q - y) * (q - y))) : 0, L = [];
      for (const r of [rI + e, rE - e]) { const l = Math.sqrt(r * r - c * c); L.push(M.s(l * sa + c * ca, y, l * ca - c * sa, nc * ca, ny, -nc * sa)); }
      if (pr) M.quad(pr[0], pr[1], L[1], L[0]);
      pr = L;
    }
  }
  // dessus (contre l'acier)
  let av = null;
  for (let i = 0; i <= n * NT; i++) { const t = (i / (n * NT)) * TOUR, v = [M.p(rI, t, matrice, 0, 1), M.p(rE, t, matrice, 0, 1)]; if (av) M.quad(av[0], av[1], v[1], v[0]); av = v; }
  return M.fin();
}

/** Plages diamantées de l'alésoir : 6 coussins bombés, bords adoucis et bouts en rampe. */
function geoPlages({ r0, r1, y0, y1, basse }) {
  const M = maille(), n = 6, demi = (TOUR / n - 0.32) / 2, bord = 0.0011, rampe = 0.004;
  const pas = basse ? [0, 0.35, 1] : [0, 0.12, 0.35, 0.65, 1], f = (u) => Math.sin(Math.min(1, u) * (Math.PI / 2));
  const NT = basse ? 6 : 12, dt = bord / r1;
  const ts = [...pas.map((u) => -demi + u * dt), ...Array.from({ length: NT - 1 }, (_, i) => -demi + dt + ((i + 1) / NT) * 2 * (demi - dt)), ...[...pas].reverse().map((u) => demi - u * dt)];
  const yy = [...pas.map((u) => y0 + u * rampe), ...[...pas].reverse().map((u) => y1 - u * rampe)];
  const h = (t, y) => f((demi - Math.abs(t)) / dt) * f(Math.min(y - y0, y1 - y) / rampe);
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) * TOUR) / n;
    let avant = null, bas = null;
    for (const y of yy) {
      const L = [], B = [];
      for (const t of ts) {
        const r = r0 + (r1 - r0) * h(t, y), e = 1e-5;
        // normale de la surface r(t, y)
        const dr = ((r1 - r0) * (h(t + e, y) - h(t - e, y))) / (2 * e * r), dy = ((r1 - r0) * (h(t, y + e) - h(t, y - e))) / (2 * e);
        const l = Math.hypot(1, dr, dy), T = a + t;
        L.push(M.s(r * Math.sin(T), y, r * Math.cos(T), (Math.sin(T) - dr * Math.cos(T)) / l, -dy / l, (Math.cos(T) + dr * Math.sin(T)) / l));
        B.push(M.p(r0 - 0.0004, T, y, -1, 0));
      }
      if (avant) for (let i = 0; i < L.length - 1; i++) { M.quad(avant[i], avant[i + 1], L[i + 1], L[i]); M.quad(bas[i], bas[i + 1], B[i + 1], B[i]); }
      avant = L; bas = B;
    }
  }
  return M.fin();
}

// fente de l'arrache-carotte (rad) à l'échelle 1 ; tournée de BIAIS autour de l'axe : de face ou coupée en deux, une fente au
// milieu faisait lire deux blocs, pas une bague (valeurs non validées, à l'œil)
const FENTE = 0.28, BIAIS = 0.55;
/** Ouvre ou referme la fente d'une bague (geoArrache) pour son échelle radiale s : le métal garde sa longueur, seule la fente
 *  change (environ 0,40 rad levée, 0,19 rad serrée sur la carotte). Ne fait rien si s n'a pas changé. */
export function fendre(geo, s) {
  const d = geo.userData.bague;
  if (!d || Math.abs(d.s - s) < 2e-4) return;
  d.s = s;
  const p = geo.attributes.position, n = geo.attributes.normal, f = Math.max(0.02, TOUR - (TOUR - FENTE) / s), k = (TOUR - f) / (TOUR - FENTE);
  for (let i = 0; i < p.count; i++) {
    const t = f / 2 + (d.t[i] - FENTE / 2) * k, si = Math.sin(t), co = Math.cos(t);
    p.setX(i, d.r[i] * si); p.setZ(i, d.r[i] * co);
    n.setX(i, d.nr[i] * si + d.nt[i] * co); n.setZ(i, d.nr[i] * co - d.nt[i] * si);
  }
  p.needsUpdate = n.needsUpdate = true;
}
/** Garde, pour fendre, le rayon, l'angle et la normale (rayon, tour) de chaque sommet. */
function souple(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, N = p.count, d = { s: 1, r: new Float32Array(N), t: new Float32Array(N), nr: new Float32Array(N), nt: new Float32Array(N) };
  for (let i = 0; i < N; i++) {
    const x = p.getX(i), z = p.getZ(i), t = (Math.atan2(x, z) + TOUR) % TOUR, si = Math.sin(t), co = Math.cos(t);
    d.r[i] = Math.hypot(x, z); d.t[i] = t; d.nr[i] = n.getX(i) * si + n.getZ(i) * co; d.nt[i] = n.getX(i) * co - n.getZ(i) * si;
  }
  geo.userData.bague = d;
  return geo;
}

/** Arrache-carotte : bague fendue, dehors en cône continu (les trois gradins du catalogue, reliés). */
function geoArrache({ rIn, rOut, y0, y1, basse }) {
  const M = maille(), fente = FENTE, seg = basse ? 28 : 56, n = rOut.length, h = (y1 - y0) / n, c = 0.0004;
  const pr = [[rIn, y0 + c], [rIn + c, y0], [rOut[0] - c, y0], [rOut[0], y0 + c]];
  for (let j = 1; j < n; j++) pr.push([rOut[j], y0 + j * h]);
  pr.push([rOut[n - 1], y1 - c], [rOut[n - 1] - c, y1], [rIn + c, y1], [rIn, y1 - c]);
  const m = pr.length;
  // normales : une par morceau du profil ; aux raccords entre les gradins du cône (4 à 2 + n), leur moyenne : un cône lisse,
  // pas trois bagues
  const nor = pr.map(([ra, ya], i) => { const [rb, yb] = pr[(i + 1) % m], l = Math.hypot(rb - ra, yb - ya) || 1; return [(yb - ya) / l, -(rb - ra) / l]; });
  const normaleA = (k, i) => { if (k < 4 || k > 2 + n) return nor[i]; const a = nor[k - 1], b = nor[k], l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  for (let i = 0; i < m; i++) {
    const [ra, ya] = pr[i], [rb, yb] = pr[(i + 1) % m], l = Math.hypot(rb - ra, yb - ya);
    if (l < 1e-8) continue;
    const na = normaleA(i, i), nb = normaleA((i + 1) % m, i);
    let av = null;
    for (let j = 0; j <= seg; j++) {
      const t = fente / 2 + (j / seg) * (TOUR - fente), v = [M.p(ra, t, ya, na[0], na[1]), M.p(rb, t, yb, nb[0], nb[1])];
      if (av) M.quad(av[0], v[0], v[1], av[1]);
      av = v;
    }
  }
  // joues de la fente (éventail, profil convexe ou presque)
  for (const [t, sg] of [[fente / 2, -1], [TOUR - fente / 2, 1]]) {
    const nx = sg * Math.cos(t), nz = -sg * Math.sin(t), v = pr.map(([r, y]) => M.s(r * Math.sin(t), y, r * Math.cos(t), nx, 0, nz));
    for (let i = 1; i < m - 1; i++) M.quad(v[0], v[i], v[i + 1], v[i + 1]);
  }
  return M.fin();
}

const bornes = (geo) => {
  const p = geo.attributes.position, b = { r0: Infinity, r1: 0, y0: Infinity, y1: -Infinity };
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i); b.r0 = Math.min(b.r0, r); b.r1 = Math.max(b.r1, r); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }
  return b;
};
const parMatiere = (o, nom) => { let m = null; o?.traverse((c) => { if (!m && c.isMesh && c.material.name === nom) m = c; }); return m; };
const remplacer = (m, geo) => { m.geometry.dispose(); m.geometry = geo; };

/** Affine la couronne, l'alésoir et les arrache-carottes de B (piecesCoupe().bas). Rend les cotes de la couronne (m,
 *  vraie grandeur), ou null si une pièce manque (les formes du catalogue restent). */
export function affinerBas(B, { basse = false } = {}) {
  const [pC] = B?.couronne?.parts || [], [pA] = B?.alesoir?.parts || [];
  const matrice = parMatiere(pC, 'charcoal'), corps = parMatiere(pC, 'yellow'), fut = parMatiere(pA, 'darkSteel'), plages = parMatiere(pA, 'charcoal');
  if (!matrice || !corps || !fut || !plages) return null;
  const c = bornes(matrice.geometry), k = bornes(corps.geometry), f = bornes(fut.geometry), g = bornes(plages.geometry);
  const rI = c.r0, rE = c.r1, seg = basse ? 48 : 96, bit1 = k.y1, h = PASSAGES.matrice;
  const otO = f.r1 / 0.98, otI = f.r0, pinO = otO * 0.93, rs1 = f.y1; // (barrels.js)
  remplacer(matrice, geoMatrice({ rI, rE, basse }));
  // corps d'acier : profil du catalogue, chanfrein au joint, filet femelle qui reçoit l'alésoir, épaulement intérieur
  const rB = rI * 1.02;
  remplacer(corps, tournee([[rB, h], [rE * 0.99 - 0.0005, h], [rE * 0.99, h + 0.0007], [rE * 0.97, bit1 - 0.004], [rE * 0.955, bit1 - 0.0004], [rE * 0.95, bit1],
    ...filet(pinO, bit1 - PIN, bit1, 0.004, 0.00006).reverse(), [pinO + 0.0002, bit1 - PIN], [otI, bit1 - PIN], [rB, 0.03]], seg));
  // alésoir : filet mâle au même tracé (jeu de 0,1 mm), fût, filet femelle du haut (catalogue)
  const haut = [];
  for (let i = 0, a = rs1 - PIN - 0.012, n = 9, p = (rs1 - a) / n; i < n; i++) haut.push([pinO, a + i * p], [pinO + Math.min(p * 0.17, pinO * 0.06), a + (i + 0.5) * p]);
  haut.push([pinO, rs1]);
  remplacer(fut, tournee([[otI, bit1 - PIN + 0.0003], [pinO - 0.0009, bit1 - PIN + 0.0003], ...filet(pinO, bit1 - PIN, bit1, 0.004, -0.00006), [pinO, bit1 + 0.0002],
    [otO * 0.98 - 0.0005, bit1 + 0.0002], [otO * 0.98, bit1 + 0.0007], [otO * 0.98, rs1], ...haut.reverse(), [otI, rs1 - PIN - 0.012]], seg));
  remplacer(plages, geoPlages({ r0: otO * 0.97, r1: g.r1, y0: g.y0, y1: g.y1, basse }));
  // arrache-carottes (tube plein, tube vide : une géométrie chacun, leur fente bouge) : un seul maillage à la place des trois gradins
  const P = B.prise?.arrache, fentes = [];
  if (P && P.rOut?.length === 3) {
    const vide = new THREE.BufferGeometry();
    vide.setAttribute('position', new THREE.Float32BufferAttribute([0, P.bas, 0, 0, P.bas, 0, 0, P.bas, 0], 3));
    vide.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    vide.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2));
    for (const x of B.fixes) {
      const ms = [];
      x.parts[1]?.traverse((o) => { if (o.isMesh) ms.push(o); });
      if (ms.length !== 3) continue;
      ms[0].geometry.dispose(); ms[1].geometry.dispose(); ms[2].geometry.dispose();
      ms[0].geometry = souple(geometrieAretes(geoArrache({ rIn: P.rIn, rOut: P.rOut, y0: P.bas, y1: P.bas + P.long, basse }))); // (ses arêtes : trait orange de l'étape 10, lisere.js)
      ms[0].rotateY(BIAIS);
      ms[1].geometry = ms[2].geometry = vide;
      fentes.push(ms[0]);
    }
  }
  return { rI, rE, bit1, fentes };
}

// ---------------------------------------------------------------- repères : ce que la couronne coupe
const ORANGE = new THREE.Color(0xff8a00), PALE = new THREE.Color(0xe6ebf0); // (cercles de la saignée : la bit coupe ; elle ne tourne pas : l'orange dit ce qui bouge)

/** Repères au fond du trou (x = 0, repère du trou) : le bout de la carotte dans la couronne, les deux cercles de la
 *  saignée (kerf : bord de la carotte et paroi du trou), et le roc autour du trou (vue de face). */
export function creerReperes(ctx) {
  const { R } = ctx, groupe = new THREE.Group(), seg = ctx.basse ? 64 : 128;
  // bout de la carotte : encore attachée au roc (qui est transparent) ; granite scié, comme la face du roc
  const matBout = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, transparent: true });
  const plan = (g, tuile) => { // coordonnées de texture du granite, à l'échelle du roc
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tuile, p.getY(i) / tuile);
    return g.rotateY(Math.PI / 2); // face vers +X (vers le fond, là où regarde la vue de face)
  };
  const T = ctx.tuile || 1;
  const bout = new THREE.Mesh(plan(new THREE.CircleGeometry(R.carotte * 0.998, seg), T), matBout);
  bout.position.x = 0.001;
  // roc autour du trou, en coupe au fond : fondu vers le bord (vue de face seulement)
  const RE = R.trou * 3.4, gRoc = new THREE.RingGeometry(R.trou, RE, seg, 8), teintes = [], pr = gRoc.attributes.position;
  for (let i = 0; i < pr.count; i++) {
    const r = Math.hypot(pr.getX(i), pr.getY(i)), u = (r - R.trou) / (RE - R.trou), v = 0.5 + 0.5 * Math.min(1, u * 9); // (plus sombre au bord du trou)
    teintes.push(v, v, v, Math.min(1, 1.6 * Math.pow(1 - u, 1.3)));
  }
  gRoc.setAttribute('color', new THREE.Float32BufferAttribute(teintes, 4));
  const matRoc = new THREE.MeshStandardMaterial({ color: 0xf4f0ea, roughness: 0.75, metalness: 0, transparent: true, vertexColors: true, depthWrite: false });
  const roc = new THREE.Mesh(plan(gRoc, T), matRoc);
  // cercles de la saignée : deux traits de largeur constante à l'écran
  const uEp = { value: 0.002 }, uOp = { value: 0 }, uTourne = { value: 0 };
  const gAnneau = new THREE.RingGeometry(R.carotte * 0.97, R.trou * 1.02, seg, 1).rotateY(Math.PI / 2);
  const matAnneau = new THREE.ShaderMaterial({
    uniforms: { uEp, uOp, uTourne, uC: { value: PALE }, uR: { value: new THREE.Vector2(R.carotte * 1.0, R.trou * 0.997) } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.yz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uEp; uniform float uOp; uniform float uTourne; uniform vec3 uC; uniform vec2 uR; varying vec2 vP;
void main() {
  float r = length(vP), w = fwidth(r) + 1e-6;
  float ep = max(1.1 * w, uEp * 0.5);
  float t = max(1.0 - smoothstep(ep - w, ep + w, abs(r - uR.x)), 1.0 - smoothstep(ep - w, ep + w, abs(r - uR.y)));
  float a = t * 0.95 * uOp; // (les deux traits seulement : une bande teintée cachait la matrice et ses diamants)
  if (a < 0.004) discard;
  gl_FragColor = vec4(uC, a);
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const anneau = new THREE.Mesh(gAnneau, matAnneau);
  anneau.position.x = 0.004;
  anneau.renderOrder = 6;
  // sans la carotte : le tube est creux. Le dedans du tube intérieur s'assombrit derrière l'arrache-carotte (core lifter), jusqu'au
  // noir au fond (dans le trou, rien ne l'éclaire) ; sans cela, on voyait la tête, 3 m derrière, comme un disque de métal poli
  // (de NOIR[0] à NOIR[1], u derrière la face : valeurs non validées, à l'œil)
  const NOIR = [0.62, 2.6], gNuit = new THREE.CylinderGeometry(R.intI * 0.992, R.intI * 0.992, NOIR[1] - NOIR[0], seg, 8, true).rotateZ(-Math.PI / 2), pn = gNuit.attributes.position, ombres = [];
  for (let i = 0; i < pn.count; i++) { const q = 0.5 - pn.getX(i) / (NOIR[1] - NOIR[0]); ombres.push(1, 1, 1, 1 - (1 - q) * (1 - q)); } // (q : 0 près de la face, 1 au fond)
  gNuit.setAttribute('color', new THREE.Float32BufferAttribute(ombres, 4));
  const matNuit = new THREE.MeshBasicMaterial({ color: 0x030508, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const matNoir = new THREE.MeshBasicMaterial({ color: 0x030508, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const nuit = new THREE.Mesh(gNuit, matNuit), noir = new THREE.Mesh(new THREE.CircleGeometry(R.intI * 0.992, seg).rotateY(Math.PI / 2), matNoir);
  nuit.renderOrder = noir.renderOrder = 5;
  for (const o of [bout, roc, anneau, nuit, noir]) { o.visible = false; o.raycast = () => {}; groupe.add(o); }
  groupe.userData.entier = true;
  let textures = [];
  /** tex : textures du roc (coupe-roc.js) : le même granite, qui ne défile pas ici (copies). */
  function dessiner(tex) {
    if (textures.length || !tex?.carte) return;
    for (const m of [matBout, matRoc]) {
      m.map = tex.carte.clone(); m.map.offset.set(0, 0); m.map.repeat.set(1, 1);
      m.bumpMap = tex.relief.clone(); m.bumpMap.offset.set(0, 0); m.bumpMap.repeat.set(1, 1); m.bumpScale = 1;
      m.needsUpdate = true;
      textures.push(m.map, m.bumpMap);
    }
  }
  /** pres : vue de la couronne (0 à 1) ; face : vue de face (0 à 1) ; pleine : couronne entière (0 à 1) ; carotte :
   *  montrée et encore attachée ; arrive (0 à 1) : elle arrive devant la face, avant (u) : ce qu'il lui reste à faire ; coupe :
   *  la couronne tourne et coupe ; x : place de la face ; vide : sans la carotte, tube intérieur en place. */
  function maj({ pres, face, pleine, carotte, arrive = 1, avant = 0, coupe, x, vide = false }) {
    const o = vide ? pres * pleine : 0;
    nuit.visible = noir.visible = o > 0.01; matNuit.opacity = matNoir.opacity = o;
    nuit.position.x = x - (NOIR[0] + NOIR[1]) / 2; noir.position.x = x - NOIR[1] + 0.01;
    bout.visible = carotte && arrive > 0; // (toujours : vue de bout, la carotte paraissait creuse)
    bout.position.x = 0.001 + avant;
    matBout.opacity = arrive * arrive * (3 - 2 * arrive); // (elle se fond dans la bouche de la bit)
    roc.visible = face > 0.01;
    matRoc.opacity = face;
    const v = Math.max(coupe ? pres * pleine : 0, 0.9 * face);
    uOp.value = v; matAnneau.uniforms.uC.value = coupe ? ORANGE : PALE;
    anneau.visible = v > 0.01 && x > -0.02;
  }
  function liberer() {
    for (const o of [bout, roc, anneau, nuit, noir]) { o.geometry.dispose(); o.material.dispose(); }
    for (const t of textures) t.dispose();
    textures = [];
  }
  return { groupe, maj, dessiner, liberer };
}

// ---------------------------------------------------------------- choix du cadrage : Entière · Ouverte · De face
export const CADRAGES = [
  ['entiere', 'Entière', 'La bit (couronne) entière, de trois quarts'],
  ['ouverte', 'Ouverte', 'La bit (couronne) et le reaming shell (alésoir) ouverts en deux : l\'intérieur'],
  ['face', 'De face', 'La face de coupe, droit dans l\'axe du trou'],
];
/** Contenu du groupe de boutons (coupe.js). */
export const boutonsCadrage = () => CADRAGES.map(([id, nom, titre]) => `<button type="button" class="sm-btn sm-coupe-btn" data-bit="${id}" aria-pressed="${id === 'entiere'}" title="${titre}">${nom}</button>`).join('');
