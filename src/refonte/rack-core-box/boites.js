// Boîtes à carottes de bois, neuves il y a longtemps : bouts ocre sales à trois grandes ouvertures arrondies, dessus gris-brun de
// poussière, couvercle de contreplaqué de 6 mm cloué, qui déborde de la caisse de 60 mm (photo P01). Millimètres : x en travers,
// y vers le haut, z le long de la boîte.
import * as THREE from 'three';
import { NAVIGATEUR, Tole, alea, bruit, essence, matiere, peindre, rampe, rect, suite, texture, toile } from '../_racks/bois.js';
import { mat } from '../../viewer/materials.js';

export const BOITE = { long: 1500, large: 197, haut: 60, paroi: 13, fond: 6, latte: 9, couvercle: 6 };
const MM = 0.001, X = [1, 0, 0], Y = [0, 1, 0], mZ = [0, 0, -1], DEBORD = 2.5;
const RANG = (BOITE.large - 2 * BOITE.paroi - 2 * BOITE.latte) / 3, PAS = RANG + BOITE.latte;

// ------------------------------------------------------------------ image commune
// 4 planches larges (fonds et couvercles), 6 minces (côtés, lattes), 8 bouts, une bande de bois de bout, une de chant de contreplaqué.
const A = { w: 1152, large: 176, mince: 68, bout: 112, bande: 24 };
const Y0 = { mince: 4 * A.large, bout: 4 * A.large + 6 * A.mince }; Y0.debout = Y0.bout + 2 * A.bout; Y0.pli = Y0.debout + A.bande; A.h = Y0.pli + A.bande;
/** Fond une couleur vers une autre, sur place (deux millions de points : aucune copie). */
const vers = (o, c, t) => { o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; return o; };
const fois = (o, k) => { o[0] *= k; o[1] *= k; o[2] *= k; return o; };
const GRIS = [150, 143, 130], EAU = [84, 73, 58], BOUE = [176, 172, 162], ROUILLE = [70, 50, 38], PLANCHER = [96, 87, 74], CRASSE = [74, 56, 38], ROC = [150, 144, 130];
/** Clous du couvercle, propres à chaque planche large : [x, z] ; mêmes places sur l'image (auréole de rouille) et en relief. */
const clousDe = (k) => { const r = suite(k * 7.7 + 31), L = []; for (const s of [-1, 1]) { for (const x of [-78, 0, 78]) L.push([x + r(-7, 7), s * (738 + r(-5, 4))]); for (const z of [-430, 20, 440]) L.push([s * (91.5 + r(-1.5, 1.5)), z + r(-40, 40)]); } return L; };
let CARTE = null;
function atlas() {
  if (CARTE) return CARTE;
  const c = toile(A.w, A.h), x = c.getContext('2d');
  /** Bois qui a vieilli : gris inégal en longues plages, veines qui ressortent plus sombres, eau brune, boue séchée dans le fil. */
  const vieux = (o, [pale, ete], u, y, g, gris) => {
    const veine = Math.min(1, Math.max(0, (pale[0] - o[0]) / (pale[0] - ete[0]))), n = 0.6 * bruit(u * 5 + g * 7, y * 0.021 + g) + 0.4 * bruit(u * 19 + g, y * 0.09 + g * 3), a = Math.min(0.9, gris * (0.66 + 0.5 * rampe(0.3, 0.72, n)));
    const eau = rampe(0.6, 0.82, bruit(u * 3.3 + g * 5 + 40, y * 0.06 + g)), fil = rampe(0.62, 0.95, bruit(u * 38 + g, y * 1.25 + g * 9)), sec = rampe(0.7, 0.92, bruit(u * 26 + g * 3, y * 0.8 + 9));
    fois(vers(o, GRIS, a), 1 - 0.26 * a * veine);
    return vers(vers(o, EAU, 0.34 * eau + 0.26 * fil * a), BOUE, 0.38 * sec * a);
  };
  // Débits différents d'une planche à l'autre : sur dosse, sur quartier, rapide ou serré, avec ou sans nœud.
  const L = [[5.8, 62, 1.57, 0.7], [6.2, 150, 0.9, 0.4], [7.4, 44, 1.2, 1.5], [5.2, 96, 2.1, 0.6]]; // cernes d'au moins quatre pixels : pas de moiré
  L.forEach(([cerne, coeur, angle, onde], k) => {
    const T = [[[208, 180, 136], [150, 108, 66]], [[196, 166, 122], [138, 96, 60]], [[214, 190, 150], [160, 118, 76]], [[190, 158, 116], [130, 92, 58]]][k];
    const E = essence(k + 60, { cerne, coeur, angle, onde, pas: 0.0025, pale: T[0], ete: T[1], noeud: k === 1 ? null : { z: 210 + 260 * k, a: angle + Math.PI, r: 6 + k } }), C = clousDe(k);
    peindre(x, 0, k * A.large, A.w, A.large, (u, v) => {
      const z = (u - 0.5) * 1500, w = (v - 0.5) * 200, b = Math.min(100 - Math.abs(w), 750 - Math.abs(z));
      const q = fois(vieux(E(w, 0, z), T, u * 1.15, w + 300, k + 2, 0.92), 1 - 0.32 * (1 - rampe(0, 6, b))); // rives noircies par les mains
      for (const [cx, cz] of C) { const dx = w - cx, dz = z - cz; if (Math.abs(dx) > 14 || Math.abs(dz) > 60) continue; const d = Math.hypot(dx, dz * (dz * (k % 2 ? 1 : -1) > 0 ? 0.24 : 0.8)); vers(q, ROUILLE, 0.62 * rampe(11, 2.6, d + 5 * bruit(dx * 0.5, dz * 0.12 + k))); }
      return q;
    });
  });
  const M = [[4.8, 58, 0.1, 1.4], [4.4, 130, 1.3, 0.3], [6.6, 36, -0.5, 1.8], [5, 90, 0.8, 0.5], [8.2, 52, 0.2, 2.2], [5.4, 74, -0.9, 0.9]];
  M.forEach(([cerne, coeur, angle, onde], k) => {
    const T = [[[206, 168, 112], [148, 100, 56]], [[196, 164, 118], [142, 104, 66]], [[212, 178, 124], [160, 110, 62]], [[182, 150, 108], [124, 90, 58]], [[204, 162, 100], [142, 92, 48]], [[190, 166, 130], [136, 108, 78]]][k];
    const E = essence(k + 80, { cerne, coeur, angle, onde, pas: 0.004, pale: T[0], ete: T[1], noeud: k % 2 ? null : { z: 240 + 330 * k, a: angle + Math.PI, r: 5 + k } });
    // Bas des côtés plus sale : boue du plancher et de la plate-forme.
    peindre(x, 0, Y0.mince + k * A.mince, A.w, A.mince, (u, v) => { const y = v * 60; return vers(vieux(E(y - 30 + 6 * (bruit(u * 9 + k, 3) - 0.5), 0, u * 1500), T, u * 1.15, y + 300, k + 9, [0.5, 0.66, 0.42, 0.72, 0.5, 0.8][k]), PLANCHER, 0.5 * rampe(0.55, 1, v + 0.4 * (bruit(u * 30 + k, 5) - 0.5))); });
  });
  // Bouts : ocre jaune, orangé, quelques-uns gris (photo) ; crasse mouillée sous les ouvertures et aux rives.
  const B = [[[226, 176, 92], [172, 108, 42]], [[214, 152, 80], [156, 90, 38]], [[190, 182, 166], [142, 131, 112]], [[222, 182, 106], [168, 114, 52]], [[180, 140, 92], [122, 86, 50]], [[230, 186, 100], [180, 120, 48]], [[206, 160, 92], [148, 98, 50]], [[198, 172, 128], [146, 114, 74]]];
  B.forEach((T, k) => {
    const E = essence(k + 100, { cerne: 2.6 + 0.8 * (k % 4), coeur: 46 + 22 * (k % 4), angle: k * 1.1, onde: 0.7, pas: 0.012, pale: T[0], ete: T[1] }), l = A.w / 4;
    peindre(x, (k % 4) * l, Y0.bout + (k >> 2) * A.bout, l, A.bout, (u, v) => {
      const X0 = (u - 0.5) * 197, y = (1 - v) * 60, b = Math.min(98.5 - Math.abs(X0), (60 - y) * 1.4, y * 1.6), o = vieux(E(y - 30, 0, X0 + 40 * k), T, u * 3 + k, y * 1.4 + 90, k + 20, k === 2 ? 0.6 : 0.24);
      const j = X0 - PAS * Math.round(Math.max(-1, Math.min(1, X0 / PAS))), sous = rampe(24, 6, Math.abs(j)) * rampe(24, 8, y), sale = 0.6 * bruit(X0 * 0.12 + k * 5, y * 0.1) + 0.4 * bruit(X0 * 0.4, y * 0.35 + k);
      return fois(vers(vers(o, CRASSE, 0.62 * rampe(0.42, 0.8, 0.55 * sale + 0.42 * sous)), ROC, 0.5 * rampe(0.62, 0.85, sale + 0.12 * (y / 60))), 1 - 0.3 * (1 - rampe(0, 8, b)));
    });
  });
  const E = essence(133, { cerne: 3, coeur: 60, pale: [186, 152, 104], ete: [128, 88, 52] });
  peindre(x, 0, Y0.debout, A.w, A.bande, (u, v) => fois(E(u * 800, v * 20, 0, true), u > 0.9 ? 0.13 : 0.92)); // à droite : fond noir des ouvertures
  // Chant de contreplaqué : trois plis, le pli du milieu en bois de bout, plus sombre ; collé de poussière.
  peindre(x, 0, Y0.pli, A.w, A.bande, (u, v) => { const m = rampe(0.29, 0.36, v) * (1 - rampe(0.64, 0.71, v)), f = bruit(u * 420, v * 9), n = bruit(u * 24, 3), t = 0.8 + 0.3 * f; return vers(fois(vers([150, 124, 88], [92, 65, 42], m), t), [128, 120, 106], 0.3 + 0.45 * n); });
  return (CARTE = texture(c));
}
/** Coordonnées dans l'image : ligne de pixels de départ, hauteur, u et v de 0 à 1. */
const uvA = (y0, h, u, v) => [Math.min(0.999, Math.max(0.001, u)), 1 - (y0 + 1 + Math.min(1, Math.max(0, v)) * (h - 2)) / A.h];

/** Planches assemblées en un maillage ; chaque planche donne ses coordonnées de texture à partir du point et de la normale. */
class Planches extends Tole {
  constructor() { super({ u: MM, casse: 0.8 }); }
  planche(x0, x1, y0, y1, z0, z1, uv, casse = 0.8) { this.panneau({ contour: rect(x0, y0, x1, y1), O: [0, 0, z0], U: X, V: Y, ep: z1 - z0, casse }).uv = uv; }
  /** Maillage couché : fil le long de x (le grain fin de la matière suit x), puis remis le long de z par le groupe. */
  fini() {
    const g = this.geometrie(0.4), n = this.tris.length * 3, T = new Float32Array(n * 2), a = new THREE.Vector3(), b = new THREE.Vector3();
    let i = 0;
    for (const t of this.tris) { a.subVectors(t[1].p, t[0].p).cross(b.subVectors(t[2].p, t[0].p)).normalize(); for (const s of t) T.set(s.pan.uv(s.p, a), 2 * i++); }
    g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
    g.rotateY(Math.PI / 2);
    return g;
  }
}
// Boîtes d'âges différents (photo).
const TONS = [0xf6efe2, 0xe4dccd, 0xd2cabc, 0xeadfc9, 0xc4bcaf, 0xf2deb8, 0xd8cfc0, 0xdfd6c4];
const COUV = [0xd9d9d6, 0xcacac8, 0xbababa, 0xd6d1c6, 0xb2b1ae, 0xd0cbc1];
const debout = (m) => { m.rotation.y = -Math.PI / 2; return m; };
const MATS = [];
const bois = (t) => (MATS[t] ??= matiere('woodLight', { color: NAVIGATEUR ? [...TONS, ...COUV][t] : 0xb39b75, roughness: 0.9, metalness: 0, map: NAVIGATEUR ? atlas() : null }, 'wood', { grain: 0, tint: 0.16, fine: 0.07, wave: 0, fs: 26, stretch: 0.09, tache: 0, large: 0, craie: 0 }));
/** Planche dont le fil suit z : faces dans une ligne de l'image, bouts en bois de bout, chants de contreplaqué si `pli`. */
const long = (genre, k, retourne, c0, large, pli = 0) => (p, n) => {
  if (Math.abs(n.z) > 0.6) return pli ? uvA(Y0.pli, A.bande, (p.x + 130 * alea(k, 4)) / 900 + 0.35, (p.y % pli) / pli) : uvA(Y0.debout, A.bande, (p.x + 200 * alea(k, 4)) / 800 + 0.3, (p.y % 20) / 20);
  let u = p.z / BOITE.long + 0.5;
  if (genre === 'mince') u = 0.02 + 0.82 * u + 0.14 * alea(k, 9); // autre départ dans le fil d'une planche à l'autre
  if (pli && Math.abs(n.x) > 0.6) return uvA(Y0.pli, A.bande, retourne ? 1 - u : u, (p.y % pli) / pli);
  const w = Math.abs(n.y) > Math.abs(n.x) ? p.x : p.y, i = k % (genre === 'large' ? 4 : 6);
  return uvA((genre === 'large' ? 0 : Y0.mince) + i * A[genre], A[genre], retourne ? 1 - u : u, (w - c0) / large);
};
/** Têtes de clous : disques de 5 mm, à peine sortis ; [x, y, z, axe], repère couché comme les planches. */
function clous(S, L) {
  const g = S.merged(L.map(([x, y, z, axe]) => S.cyl(0.0026, 0.0011, mat('steel'), { axis: axe === 'x' ? 'z' : 'y', seg: 9, pos: [z * MM, y * MM, -x * MM] })), CLOU());
  g.userData.noEdges = true;
  return g;
}
let clou = null;
const CLOU = () => (clou ??= matiere('clou-rouille', { color: 0x4a4039, roughness: 0.62, metalness: 0.55 }, 'cast', { tint: 0.4 }));

/** 6 : boîte ouverte : fond, deux côtés, deux lattes, deux bouts percés de trois grandes ouvertures arrondies, noires au fond. */
export function boite(S, n) {
  const r = suite(n * 3.1 + 2), t = new Planches(), w = BOITE.large / 2, l = BOITE.long / 2, { paroi: p, fond: f, haut: h, latte: e } = BOITE, C = [];
  const k = () => Math.floor(r(0, 240)), inv = () => r() > 0.5;
  t.planche(-w, w, 0, f, -l + r(0, 3), l + r(-3, 1.5), long('large', k(), inv(), -w, 200, f));
  // Côtés : leur rive entre d'un cheveu dans le couvercle (sinon son arête cassée brille dans le joint) ; jamais deux fois de suite la même planche.
  for (const s of [-1, 1]) t.planche(s > 0 ? w - p : -w, s > 0 ? w : -w + p, f, h + 1, -l + r(3, 9), l - r(3, 9), long('mince', (n * 5 + (s > 0 ? 2 : 0) + (n >> 3)) % 6 + 6 * k(), inv(), 0, 62));
  for (const s of [-1, 1]) t.planche(s * (PAS / 2) - e / 2, s * (PAS / 2) + e / 2, f, h - 4, -l + 26, l - 26, long('mince', k(), inv(), 0, 62));
  for (const s of [-1, 1]) {
    const q = k() % 8, i = w - p - 0.4, retrait = r(9, 14), z = s * (l - retrait), dedans = (P) => uvA(Y0.debout, A.bande, 0.95 + P.x / 4000, 0.5);
    const uv = (P, m) => (Math.abs(m.z) < 0.3 && Math.abs(P.x) < i - 1.5 && P.y > f + 1.5 && P.y < h - 2.5 ? uvA(Y0.debout, A.bande, 0.4 + P.x / 900, 0.5) : uvA(Y0.bout + (q >> 2) * A.bout, A.bout, ((q & 3) + 0.02 + 0.96 * (s * P.x / BOITE.large + 0.5)) / 4, 1 - P.y / 60));
    // Ouverture : plate en bas, coins à peine arrondis, dessus en demi-rond ; plus de la moitié de la hauteur du bout.
    const y0 = f + r(6, 9), H = r(29, 33), trous = [-1, 0, 1].map((j) => { const cx = j * PAS + r(-1.5, 1.5), a = r(19.5, 21.5), yb = y0 + r(-1, 1), yc = yb + H - a * 0.92, c = []; for (let g = 0; g <= 12; g++) { const v = (g / 12) * Math.PI; c.push([cx + a * Math.cos(v), yc + 0.92 * a * Math.sin(v)]); } c.push([cx - a, yb + 4], [cx - a + 1.4, yb + 1.2], [cx - a + 4, yb], [cx + a - 4, yb], [cx + a - 1.4, yb + 1.2], [cx + a, yb + 4]); return c; });
    t.panneau({ contour: rect(-i, f, i, h - r(0, 1.2)), trous, O: [0, 0, s > 0 ? z - 10 : z], U: X, V: Y, ep: 10 }).uv = uv;
    t.panneau({ contour: rect(-i, f, i, h - 2), O: [0, 0, s > 0 ? z - 13 : z + 10.05], U: X, V: Y, ep: 2.95 }).uv = dedans;
    for (const c of [-1, 1]) for (const y of [17, 44]) C.push([c * w, y + r(-3, 3), z - s * (6.5 + r(-1.5, 1.5)), 'x']); // côtés cloués au bout
  }
  return S.group(debout(new THREE.Mesh(t.fini(), bois(Math.floor(r(0, 7.99))))), debout(clous(S, C)));
}
/** 7 : couvercle de contreplaqué de 6 mm, un peu plus grand que la caisse ; arêtes sciées droites, un coin ou une rive ébréchés. */
export function couvercle(S, n, planche) {
  const r = suite(n * 5.3 + 9), t = new Planches(), w = BOITE.large / 2 + DEBORD, l = BOITE.long / 2 + 3;
  const rive = (a, b, N) => { // de a vers b ; N : vers l'intérieur
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], p = [], pt = (q, d) => p.push([a[0] + U[0] * q + N[0] * d, a[1] + U[1] * q + N[1] * d]);
    pt(r() < 0.25 ? r(4, 11) : 0.8, 0);
    if (r() < 0.45) { const q = r(0.15, 0.8) * L, e = r(9, 30), d = r(1.2, 3); pt(q, 0); pt(q + e * r(0.05, 0.15), d); pt(q + e * r(0.6, 0.8), d * r(0.4, 0.8)); pt(q + e, 0); }
    pt(L - 0.8, 0); return p;
  };
  const cont = [...rive([-w, -l], [w, -l], [0, 1]), ...rive([w, -l], [w, l], [-1, 0]), ...rive([w, l], [-w, l], [0, -1]), ...rive([-w, l], [-w, -l], [1, 0])], inv = (planche >> 2) % 2 === 1, k = planche % 4;
  t.panneau({ contour: cont, O: [0, 0.1, 0], U: X, V: mZ, ep: BOITE.couvercle - 0.1, casse: 0.4 }).uv = long('large', k, inv, -100, 200, BOITE.couvercle);
  const C = clousDe(k).map(([x, z]) => [x, BOITE.couvercle + 0.1, inv ? -z : z, 'y']);
  return S.group(debout(new THREE.Mesh(t.fini(), bois(TONS.length + Math.floor(r(0, COUV.length - 0.01))))), debout(clous(S, C)));
}
