// Pince pour tube intérieur, à mâchoires rondes, refaite à neuf d'après la page du produit (P01), la photo d'atelier du
// client (P02) et la planche du mécanisme (P03). Relevé : RELEVE.md. Demandes de François gardées : patins ronds au
// lieu des patins carrés, couleur d'acier nu au lieu de l'orange, arêtes arrondies.
//
// Repère de l'outil, en mm : x le long de la pince, des becs vers la vis ; y vers la mâchoire mobile ; z le long du
// tube. Pince couchée sur le bout de ses coquilles. Modèle en mètres.
import * as THREE from 'three';
import { MM, RAD, borne, doux, unir, couper, epaissir, disque, fuseau, conges, courbe, long, bruit, mailler, piece, filet, molete } from '../_tubes/champ.js';
import { acierNu, forgeGris, visserie, matiere } from '../_tubes/matieres.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'page du produit (P01), photo d\'atelier du client (P02) et planche du mécanisme (P03)',
};

// ------------------------------------------------------------------ cotes (P03, longueur de 280 mm supposée)
const T = [25, 13], RI = 28.3, RE = RI + 4.8, LONG = 70;
const A = [120, 1], B0 = [120.5, 27], D = [207, -1], FIXES = [[104, -8], [97, 1]], LEV = [204, 15];
const BC = 29.5, SUR = 1.5, HAUT = LONG / 2;
const VY = D[1], TOLE = 2.5, LARGE = 7; // demi-largeur du profilé
/** Articulation poignée-biellette, pince verrouillée : 1,5 mm au-delà de la droite B–D. */
const C0 = (() => {
  const l = Math.hypot(D[0] - B0[0], D[1] - B0[1]), u = [(D[0] - B0[0]) / l, (D[1] - B0[1]) / l], a = Math.sqrt(BC * BC - SUR * SUR);
  return [B0[0] + a * u[0] + SUR * u[1], B0[1] + a * u[1] - SUR * u[0]];
})();
const CD = Math.hypot(D[0] - C0[0], D[1] - C0[1]), AB = Math.hypot(B0[0] - A[0], B0[1] - A[1]);

// ------------------------------------------------------------------ mécanisme : quatre barres A–B–C–D
const cap = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
/** Biellette tournée de t (rad) autour du bout de la vis → place de B et de C, angles de la mâchoire et de la poignée. */
export function etat(t) {
  const g = cap(D, C0) - t, C = [D[0] + CD * Math.cos(g), D[1] + CD * Math.sin(g)];
  const l = Math.hypot(C[0] - A[0], C[1] - A[1]), c = (AB * AB + l * l - BC * BC) / (2 * AB * l);
  if (Math.abs(c) > 1) return null;
  const b = cap(A, C) + Math.acos(c), B = [A[0] + AB * Math.cos(b), A[1] + AB * Math.sin(b)];
  return { B, C, theta: cap(A, B0) - b, psi: cap(B, C) - cap(B0, C0) };
}
/** Biellette de la pince ouverte : la mâchoire a tourné de 24° (valeur de P03). */
const OUVERTE = (() => { let a = 3 * RAD, b = 80 * RAD; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, e = etat(m); if (e && e.theta < 24 * RAD) a = m; else b = m; } return a; })();

// ------------------------------------------------------------------ champs
const table = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * doux(a[0], b[0], x); } return pts[pts.length - 1][1]; };
const profil = (n, z, h, w, r) => { const a = Math.abs(n) - h + r, b = Math.abs(z) - w + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; };
const trou = (v, x, y, c, r = 3.2) => couper(v, -disque(x, y, c, r), 0.4);

/** Repère 1 : corps. Tôle pliée en U à dos rond, joues plates devant, refermée en tube derrière, bague au bout. */
const Yc = table([[90, -3.5], [150, -2.5], [205, -1]]), Hc = table([[88, 13], [122, 12.5], [165, 9.4], [226, 8.3]]), Wc = table([[128, LARGE], [180, 8.2]]), Rc = table([[112, 2.6], [160, 7.4], [226, 8]]);
export function fCorps(x, y, z) {
  const n = y - Yc(x), h = Hc(x), w = Wc(x), r = Rc(x);
  const dehors = profil(n, z, h, w, r), dedans = profil(n, z, h - TOLE, w - TOLE, Math.max(0.6, r - TOLE));
  const creux = Math.min(dedans, Math.max(Math.abs(z) - w + TOLE, x < 108 ? -99 : -n));
  let v = couper(dehors, -creux, 0.9);
  // Lèvres du U : hautes devant (joues), plus basses derrière.
  const levre = 5 + 4.5 * (1 - doux(126, 152, x));
  v = couper(v, Math.min(n - levre - 3, 226 - x), 0.9);
  // Devant, les joues finissent en arrondi.
  if (x < 110) v = couper(v, Math.hypot(Math.min(0, x - 97), Math.max(0, Math.abs(n) - 3)) - 10.5, 1.2);
  if (x > 215) {
    // Fond refermé, col et bague taraudée.
    v = couper(v, x - 243, 3);
    v = unir(v, Math.max(Math.hypot(y - VY, z) - 6.9, 238 - x), 1.5);
    v = couper(v, x - 252, 1.2);
    v = couper(v, 5.05 - Math.hypot(y - VY, z), 0.4);
  }
  if (x < 140) { v = trou(v, x, y, A); for (const f of FIXES) v = trou(v, x, y, f); }
  return v;
}

/** Bras en C : bande de 17 mm le long d'une ligne coudée, plat de 8 mm à arêtes forgées. */
const bras = (pts) => long(conges(pts, 7));
const lFixe = bras([[25, T[1] - RE + 1], [25, -47, 13], [100, -47, 13], [100, -8]]);
const lMobile = bras([[25, T[1] + RE - 1], [25, 88, 15], [112, 38, 13], [119, 12]]);
export function fFixe(x, y, z) {
  const [s, , d] = lFixe(x, y);
  let v = d - 8.5 + 1.6 * doux(18, 3, s); // bec un peu aminci
  v = unir(v, fuseau(x, y, [100, -20], 8.5, [100.5, -3], 9.3), 2);
  if (x < 60) v = Math.max(v, y - T[1] + RE - 1.3);
  v = epaissir(v, z, 4, 2.4);
  for (const f of FIXES) v = trou(v, x, y, f);
  return v;
}
const ACCROCHE = [[136, 13], [166, 1.5]]; // ressort : mâchoire, corps
export function fMobile(x, y, z) {
  const [s, , d] = lMobile(x, y);
  let v = d - 8.5 + 1.6 * doux(18, 3, s);
  v = unir(v, disque(x, y, A, 9.2), 4);
  v = unir(v, fuseau(x, y, B0, 8.5, [118, 14], 9), 4);
  v = unir(v, fuseau(x, y, [122, 12], 7, ACCROCHE[0], 3.4), 4); // patte du ressort
  v = Math.max(v, T[1] + RE - 1.3 - y > 0 && x < 60 ? T[1] + RE - 1.3 - y : -99);
  v = epaissir(v, z, 4, 2.4);
  v = trou(trou(v, x, y, A), x, y, B0);
  return trou(v, x, y, ACCROCHE[0], 1.4);
}

/** Repère 4 : poignée mobile, emboutie en U ouvert vers le corps, bout en cuiller. */
const lPoignee = long(courbe([B0, [134, 22.8], [148, 19.6], [181, 17.6], [215, 18.8], [244, 25.2], [266, 34]], 40));
const Hp = table([[0, 8.3], [26, 6.6], [60, 5.4], [110, 5.4], [150, 3.6]]), Wp = table([[24, LARGE], [70, 7.6], [112, 7.8], [146, 10]]), Rp = table([[18, 2.2], [45, 5.2], [120, 5], [146, 3.4]]);
export function fPoignee(x, y, z) {
  const [s, n0] = lPoignee(x, y), L = lPoignee.L;
  const n = s < 0 ? Math.hypot(s, n0) : n0, h = Hp(s), w = Wp(s), r = Math.min(Rp(s), h - 0.05);
  let v = profil(n, z, h, w, r);
  const plein = doux(8, 20, s); // dos plein après la chape
  const creux = Math.min(profil(n, z, h - 2.3, w - 2.3, Math.max(0.5, r - 2.3)), Math.max(Math.abs(z) - w + 2.3, n0 - (1 - plein) * 30));
  v = couper(v, -creux, 0.9);
  // Bout rond de la cuiller, lèvre retournée.
  const f = 11, q = Math.hypot(Math.max(0, s - (L - f)) * (Wp(L) / f), z) - Wp(L);
  if (s > L - f - 6) v = couper(v, q * 0.8, 1.2);
  if (s < 40) { v = trou(v, x, y, B0); v = trou(v, x, y, C0); }
  if (s > 60 && s < 110) v = trou(v, x, y, LEV);
  return v;
}

/** Repère 6 : levier de déverrouillage ; son doigt dépasse sous le bout de la poignée. */
const lLevier = long(courbe([[184, 11], [193, 13.4], LEV, [226, 13.6], [246, 17.2], [262, 25]], 30));
const Wl = table([[50, 4], [74, 8.4]]), Hl = table([[0, 1.6], [22, 4], [50, 2.6], [80, 1.7]]);
export function fLevier(x, y, z) {
  const [s, n] = lLevier(x, y), L = lLevier.L, w = Wl(s), h = Hl(s);
  let v = profil(n, z, h, w, Math.min(1.5, h - 0.1));
  v = couper(v, Math.hypot(Math.max(0, s - L + 8.4), z) - 8.4, 0.8);
  v = couper(v, -s - 1.5, 1);
  v = unir(v, Math.max(disque(x, y, LEV, 5), Math.abs(z) - 4), 1);
  return trou(v, x, y, LEV);
}
/** Repère 5 : biellette découpée, deux bouts ronds, taille creusée. */
const cU = [(D[0] - C0[0]) / CD, (D[1] - C0[1]) / CD], BOUT = [D[0] - 3.6 * cU[0], D[1] - 3.6 * cU[1]];
const fBiellette = (x, y, z) => trou(epaissir(unir(fuseau(x, y, C0, 5.2, BOUT, 3.6), disque(x, y, C0, 5.6), 3), z, 1.9, 0.7), x, y, C0);

/** Repère 10 : demi-coquille (120° de tuyau), coins arrondis. */
export function fCoquille(x, y, z) {
  const r = Math.hypot(x, y), a = Math.abs(Math.atan2(x, y)) * RE;
  const u = a - 60 * RAD * RE + 7, w = Math.abs(z) - LONG / 2 + 7;
  const bord = Math.min(Math.max(u, w), 0) + Math.hypot(Math.max(u, 0), Math.max(w, 0)) - 7;
  return epaissir(bord, r - (RI + RE) / 2, (RE - RI) / 2, 0.9);
}

/** Cordon de soudure autour du bec : gouttes qui se recouvrent, sur la coquille. */
const GOUTTES = (() => {
  const c = conges([[-8, -5, 3], [8, -5, 3], [8, 5, 3], [-8, 5, 3]], 4), l = long([...c, c[0]]), n = 32;
  return Array.from({ length: n }, (_, i) => { const [x, z] = l.point((i / n) * l.L, 0); return [x, Math.sqrt(RE * RE - x * x) + 0.4, z, 2.55 + 0.5 * bruit(i * 1.7, 3, 8)]; });
})();
const cordon = (x, y, z) => { let d = 99; for (const [a, b, c, r] of GOUTTES) d = unir(d, Math.hypot(x - a, (y - b) * 1.1, z - c) - r, 0.5); return d; };

// ------------------------------------------------------------------ teintes
const nu = (g0) => ({ p, vif, creux }) => {
  const g = bruit(p[0], p[1], p[2], 14), h = bruit(p[0] + 90, p[1], p[2], 4), q = bruit(p[0], p[1] + 50, p[2], 45);
  const arete = doux(0.2, 0.8, vif * (0.45 + 0.9 * h)) * 0.6, sale = borne(creux * 0.8), roux = doux(0.55, 0.85, g * 0.55 + q * 0.45);
  const v = (g0 + 0.3 * g * h + 0.26 * (q - 0.5) + arete) * (1 - 0.6 * sale);
  return [v * (1 + 0.05 * roux), v * (1 - 0.05 * roux), v * (1 - 0.17 * roux - 0.08 * sale)];
};
/** Coquille : calamine bleutée, bleuie puis brunie autour de la soudure du bec, frottée dedans et sur les chants. */
const calamine = ({ p, vif, creux }) => {
  const c = nu(0.8)({ p, vif: vif * 1.2, creux: creux * 0.3 }), d = Math.hypot(p[0] * 0.8, p[2]);
  const chaud = doux(26, 13, d), paille = doux(18, 24, d) * doux(33, 25, d), dedans = doux(RI + 1, RI + 0.2, Math.hypot(p[0], p[1]));
  const m = (v, i) => (v * (1 - 0.42 * chaud) + paille * [0.06, 0.0, -0.1][i]) * (1 - dedans) + dedans * (0.85 + 0.45 * bruit(p[0], p[1], p[2] / 5, 3));
  return c.map(m);
};
const tolebleue = () => matiere('tubes-calamine', 0xa5a8aa, 0.9, 0.38, 'machined', { fine: 0.022, wave: 0.01, fs: 26, cs: 12, stretch: 1, rough: 0.3, tint: 0.14, env: 1.7, tache: 0.9 }, { vertexColors: true });
const soudure = () => matiere('tubes-soudure', 0x6f6a63, 0.9, 0.42, 'cast', { fine: 0.06, fs: 60, cs: 20, env: 1.9, tint: 0.2 });

// ------------------------------------------------------------------ pièces
const corps = () => piece('pti-corps', () => mailler(fCorps, [85, -14, -8.3], [253, 13, 8.3], [1.1, 1, 0.95], nu(0.86), (x, n, z) => [x, n + Yc(x), z]), acierNu());
const machoire = (k) => (k < 0
  ? piece('pti-fixe', () => mailler(fFixe, [15, -57, -4], [113, 9, 4], [1.15, 1.15, 1], nu(0.82)), forgeGris())
  : piece('pti-mobile', () => mailler(fMobile, [15, -10, -4], [141, 98, 4], [1.25, 1.25, 1.1], nu(0.82)), forgeGris()));
/** Demi-coquille et son cordon autour du bec (k = 1 : mâchoire mobile). */
function coquille(S, k) {
  const g = new THREE.Group(), c = piece('pti-coquille', () => mailler(fCoquille, [-60 * RAD * RE, RI, -35], [60 * RAD * RE, RE, 35], [2, 0.95, 2.4], calamine, (u, r, z) => [r * Math.sin(u / RE), r * Math.cos(u / RE), z]), tolebleue());
  g.add(c, piece('pti-cordon', () => mailler(cordon, [-13, RE - 5, -9.5], [13, RE + 5, 9.5], 0.72, ({ vif, creux, p }) => { const v = 0.8 + 0.5 * vif - 0.5 * creux + 0.3 * bruit(...p, 3); return [v, v * 0.98, v * 0.95]; }), soudure()));
  g.position.set(T[0] * MM, T[1] * MM, 0);
  if (k < 0) g.rotation.z = Math.PI;
  return g;
}
const poignee = () => piece('pti-poignee', () => mailler(fPoignee, [-8.5, -8.5, -10], [lPoignee.L, 8.5, 10], [1.4, 0.95, 1], nu(0.88), (s, n, z) => [...lPoignee.point(s, n), z]), acierNu());
const levier = () => piece('pti-levier', () => mailler(fLevier, [-2, -5.2, -8.5], [lLevier.L, 5.2, 8.5], [1.3, 0.9, 1.1], nu(0.8), (s, n, z) => [...lLevier.point(s, n), z]), acierNu());
const biellette = () => piece('pti-biellette', () => mailler(fBiellette, [142, -6, -2], [208, 23, 2], [1.1, 1.1, 0.8], nu(0.8)), acierNu());
/** Repère 7 : vis à filet en hélice, bouton moleté en losanges et sa collerette. */
function vis() {
  const g = new THREE.Group(), m = visserie();
  const f = piece('pti-filet', () => filet(4.75, 25.4 / 16, D[0], 268), m);
  const b = piece('pti-bouton', () => molete(8, 267, 280), matiere('tubes-molette', 0xb4b3ae, 0.95, 0.36, 'machined', { stretch: 1, fs: 40, rough: 0.3, tint: 0.18, env: 1.9 }));
  for (const o of [f, b]) { o.rotation.y = Math.PI / 2; o.position.y = VY * MM; g.add(o); }
  return g;
}
/** Repère 9 : rivet bouterollé, têtes basses et larges. */
function rivet(S, [x, y], e = LARGE) {
  const demi = [[5.3, e - 0.1], [5.3, e + 0.5], [4.9, e + 1.2], [3.9, e + 1.75], [2.4, e + 2.05], [0, e + 2.1]];
  const pr = [...demi.map(([r, z]) => [r, -z]).reverse(), [3, -e + 0.1], [3, e - 0.1], ...demi];
  return S.lathe(pr.map((p) => p.map((v) => v * MM)), visserie(), { axis: 'z', seg: 36, pos: [x * MM, y * MM, 0] });
}

// ------------------------------------------------------------------ montage
const COUCHE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
const tourner = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const RES = Math.hypot(ACCROCHE[0][0] - ACCROCHE[1][0], ACCROCHE[0][1] - ACCROCHE[1][1]);

/** Pose les pièces ; rend poser(t), t : rotation de la biellette (rad), 0 = pince verrouillée. */
function monter(api) {
  const S = api.S, mob = [], vus = new Set();
  const put = (ref, obj, ecl, suit = null) => {
    const pose = S.group(obj), g = S.group(pose);
    g.quaternion.copy(COUCHE); g.position.y = HAUT * MM;
    if (suit) mob.push({ g, pose, suit });
    api.part(ref, g, ecl, { noLabel: vus.has(ref) });
    vus.add(ref);
  };
  put('1', corps(), [0.03, 0, 0.05]);
  put('2', machoire(-1), [-0.03, 0, 0.09]);
  put('10', coquille(S, -1), [-0.08, 0, 0.13]);
  put('3', machoire(1), [-0.04, 0, -0.06], 'machoire');
  put('10', coquille(S, 1), [-0.09, 0, -0.1], 'machoire');
  put('4', poignee(), [0.05, 0, -0.1], 'poignee');
  put('6', levier(), [0.13, 0, -0.15], 'poignee');
  put('5', biellette(), [0.05, 0.05, -0.02], 'biellette');
  put('7', vis(), [0.1, 0, 0.05]);
  put('8', S.group(S.spring(2.3 * MM, 0.55 * MM, (RES - 4) * MM, 19, visserie(), { axis: 'x', perTurn: 14, radial: 6, pos: [(RES / 2) * MM, 0, 0] }),
    ...[0, RES].map((x) => S.torus(1.7 * MM, 0.5 * MM, visserie(), { axis: 'z', pos: [x * MM, 0, 0] }))), [0, 0.085, 0.01], 'ressort');
  for (const c of [...FIXES, A]) put('9', rivet(S, c), [0.03, 0.12, 0.05]);
  put('9', rivet(S, B0), [0.05, 0.12, -0.1], 'B');
  put('9', rivet(S, C0), [0.05, 0.12, -0.1], 'C');
  put('9', rivet(S, LEV, 7.6), [0.05, 0.12, -0.1], 'poignee');

  /** Le point p de la pièce va en q, la pièce tourne de a. */
  const placer = (o, p, q, a) => { const r = tourner(p, a); o.rotation.z = a; o.position.set((q[0] - r[0]) * MM, (q[1] - r[1]) * MM, 0); };
  const poser = (t) => {
    const e = etat(t);
    for (const { g, pose, suit } of mob) {
      // La bulle de repère posée par la visionneuse suit la pièce.
      for (const c of g.children.filter((b) => b.isCSS2DObject)) pose.add(c);
      if (suit === 'machoire') placer(pose, A, A, -e.theta);
      else if (suit === 'poignee') placer(pose, B0, e.B, e.psi);
      else if (suit === 'biellette') placer(pose, D, D, -t);
      else if (suit === 'B') placer(pose, B0, e.B, -e.theta);
      else if (suit === 'C') placer(pose, C0, e.C, e.psi);
      else {
        const v = tourner([ACCROCHE[0][0] - A[0], ACCROCHE[0][1] - A[1]], -e.theta), h = [A[0] + v[0], A[1] + v[1]], b = ACCROCHE[1];
        pose.position.set(b[0] * MM, b[1] * MM, 0);
        pose.rotation.z = cap(b, h);
        pose.scale.x = Math.hypot(h[0] - b[0], h[1] - b[1]) / RES;
        for (const c of pose.children) if (c.isCSS2DObject) c.position.set((RES / 2) * MM, 0, 0);
      }
    }
  };
  poser(0);
  return poser;
}

/** P01 : la pince verrouillée. La coupe proposée, à mi-épaisseur, montre la genouillère dans le corps. */
function P01(api) {
  monter(api);
  return { view: { dir: [-0.3, 1, 0.8], section: { axis: 'y', pos: 0.5 } } };
}

export const STEPS = [
  { label: 'Départ', title: 'Pince verrouillée sur le tube', text: 'Les deux coquilles rondes enveloppent le tube intérieur (NQ, Ø 55,6 mm sur le modèle) : l\'effort se répartit sur le tour du tube au lieu de l\'écraser. La biellette a passé de 1,5 mm l\'alignement de ses deux articulations : la pince reste serrée sans qu\'on la tienne.' },
  { title: 'Déverrouiller et ouvrir', text: 'Le levier logé dans la poignée mobile fait repasser la biellette par son point mort ; le ressort ouvre alors la mâchoire mobile. Sur le modèle, elle tourne de 24° et la poignée de 44° : le jour entre les coquilles passe de 56,6 à 95 mm, de quoi dégager le tube.' },
  { title: 'Refermer : la genouillère verrouille', text: 'En refermant la poignée, la biellette se réaligne entre la poignée et le bout de la vis de réglage : l\'effort de serrage est maximal au point mort, juste avant le verrouillage. La vis moletée du bout du corps déplace l\'appui de la biellette : c\'est elle qui règle la pince à la grandeur du tube et la force du serrage.' },
];

/** P02 : la même pince, animée (verrouillée, ouverte, refermée). */
function P02(api) {
  const poser = monter(api), k = [0, 0];
  k.forEach((_, i) => {
    const g = api.S.group();
    g.userData.stepAnim = { step: i + 1, delay: 300, dur: 2600, update: (v) => { k[i] = v; poser(OUVERTE * (doux(0, 1, k[0]) - doux(0, 1, k[1]))); } };
    api.add(g);
  });
  const tgt = [0.14, HAUT * MM, -0.045], cam = { pos: [0.16, HAUT * MM + 0.4, 0.095], tgt };
  return { view: { dir: [0.05, 1, 0.4], steps: STEPS.map((s) => ({ ...s, cam })), stepsAuto: true } };
}

export default { P01, P02 };
