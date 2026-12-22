// Pince pour tube intérieur, à mâchoires rondes, refaite à neuf d'après la page du produit (P01), la photo d'atelier du
// client (P02) et la planche du mécanisme (P03). Relevé : RELEVE.md. Demandes de François gardées : patins ronds au
// lieu des patins carrés, couleur d'acier nu au lieu de l'orange, arêtes arrondies.
//
// Repère de l'outil, en mm : x le long de la pince, des becs vers la vis ; y vers la mâchoire mobile ; z le long du
// tube. Pince couchée sur le bout de ses coquilles. Modèle en mètres.
import * as THREE from 'three';
import { MM, hyp, RAD, borne, doux, unir, couper, epaissir, disque, fuseau, conges, courbe, long, bruit, mailler, piece, filet, molete, martelee } from '../_tubes/champ.js';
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
  const l = hyp(D[0] - B0[0], D[1] - B0[1]), u = [(D[0] - B0[0]) / l, (D[1] - B0[1]) / l], a = Math.sqrt(BC * BC - SUR * SUR);
  return [B0[0] + a * u[0] + SUR * u[1], B0[1] + a * u[1] - SUR * u[0]];
})();
const CD = hyp(D[0] - C0[0], D[1] - C0[1]), AB = hyp(B0[0] - A[0], B0[1] - A[1]);

// ------------------------------------------------------------------ mécanisme : quatre barres A–B–C–D
const cap = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
/** Biellette tournée de t (rad) autour du bout de la vis → place de B et de C, angles de la mâchoire et de la poignée. */
export function etat(t) {
  const g = cap(D, C0) - t, C = [D[0] + CD * Math.cos(g), D[1] + CD * Math.sin(g)];
  const l = hyp(C[0] - A[0], C[1] - A[1]), c = (AB * AB + l * l - BC * BC) / (2 * AB * l);
  if (Math.abs(c) > 1) return null;
  const b = cap(A, C) + Math.acos(c), B = [A[0] + AB * Math.cos(b), A[1] + AB * Math.sin(b)];
  return { B, C, theta: cap(A, B0) - b, psi: cap(B, C) - cap(B0, C0) };
}
/** Biellette de la pince ouverte : la mâchoire a tourné de 24° (valeur de P03). */
const OUVERTE = (() => { let a = 3 * RAD, b = 80 * RAD; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, e = etat(m); if (e && e.theta < 24 * RAD) a = m; else b = m; } return a; })();

// ------------------------------------------------------------------ champs
const table = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x < pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * doux(a[0], b[0], x); } return pts[pts.length - 1][1]; };
const profil = (n, z, h, w, r) => { const a = Math.abs(n) - h + r, b = Math.abs(z) - w + r; return Math.min(Math.max(a, b), 0) + hyp(Math.max(a, 0), Math.max(b, 0)) - r; };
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
  if (x < 110) v = couper(v, hyp(Math.min(0, x - 97), Math.max(0, Math.abs(n) - 3)) - 10.5, 1.2);
  if (x > 215) {
    // Fond refermé, col et bague taraudée.
    v = couper(v, x - 243, 3);
    v = unir(v, Math.max(hyp(y - VY, z) - 6.9, 238 - x), 1.5);
    v = couper(v, x - 252, 1.2);
    v = couper(v, 5.05 - hyp(y - VY, z), 0.4);
  }
  if (x < 140) { v = trou(v, x, y, A); for (const f of FIXES) v = trou(v, x, y, f); }
  return v;
}

/** Chants forgés : à peine ondulés, marqués de quelques coups. */
const coups = (x, y, z) => 0.7 * (bruit(x, y, 2, 24) - 0.5) + 1.1 * Math.max(0, bruit(x + 40, y, z, 6.5) - 0.74);

/** Bras en C : bande de 17 mm le long d'une ligne coudée, plat de 8 mm à arêtes forgées. */
const bras = (pts) => long(conges(pts, 7));
const lFixe = bras([[25, T[1] - RE + 1], [25, -47, 13], [100, -47, 13], [100, -8]]);
const lMobile = bras([[25, T[1] + RE - 1], [25, 88, 15], [112, 38, 13], [119, 12]]);
export function fFixe(x, y, z) {
  const [s, , d] = lFixe(x, y);
  let v = d - 8.5 + 1.6 * doux(18, 3, s); // bec un peu aminci
  v = unir(v, fuseau(x, y, [100, -20], 8.5, [100.5, -3], 9.3), 2);
  if (x < 60) v = Math.max(v, y - T[1] + RE - 1.3);
  v = epaissir(v + coups(x, y, z), z, 4, 2.4);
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
  v = epaissir(v + coups(x, y, z), z, 4, 2.4);
  v = trou(trou(v, x, y, A), x, y, B0);
  return trou(v, x, y, ACCROCHE[0], 1.4);
}

/** Repère 4 : poignée mobile, emboutie en U ouvert vers le corps, bout en cuiller. */
const lPoignee = long(courbe([B0, [134, 22.8], [148, 19.6], [181, 17.6], [215, 18.8], [244, 25.2], [266, 34]], 40));
const Hp = table([[0, 8.3], [26, 6.6], [60, 5.4], [110, 5.4], [150, 3.6]]), Wp = table([[24, LARGE], [70, 7.6], [112, 7.8], [146, 10]]), Rp = table([[18, 2.2], [45, 5.2], [120, 5], [146, 3.4]]);
const OREILLES = [[C0, LARGE], [LEV, 7.6]];
export function fPoignee(x, y, z) {
  const [s, n0] = lPoignee(x, y), L = lPoignee.L;
  const n = s < 0 ? hyp(s, n0) : n0, h = Hp(s), w = Wp(s), r = Math.min(Rp(s), h - 0.05);
  let v = profil(n, z, h, w, r);
  const plein = doux(8, 20, s); // dos plein après la chape
  const creux = Math.min(profil(n, z, h - 2.3, w - 2.3, Math.max(0.5, r - 2.3)), Math.max(Math.abs(z) - w + 2.3, n0 - (1 - plein) * 30));
  v = couper(v, -creux, 0.9);
  // Oreilles des flancs : la tôle entoure chaque rivet, la tête y porte sur tout son tour (photo d'atelier).
  if (s < 95) for (const [c, e] of OREILLES) { const o = epaissir(couper(disque(x, y, c, 7.4), n0 - 0.5, 2), Math.abs(z) - e + 1.35, 1.25, 1); if (o < 6) v = unir(v, o, 2.2); }
  // Bout rond de la cuiller, lèvre retournée.
  const f = 11, q = hyp(Math.max(0, s - (L - f)) * (Wp(L) / f), z) - Wp(L);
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
  v = couper(v, hyp(Math.max(0, s - L + 8.4), z) - 8.4, 0.8);
  v = couper(v, -s - 1.5, 1);
  v = unir(v, Math.max(disque(x, y, LEV, 5), Math.abs(z) - 4), 1);
  return trou(v, x, y, LEV);
}
/** Repère 5 : biellette découpée, deux bouts ronds, taille creusée. */
const cU = [(D[0] - C0[0]) / CD, (D[1] - C0[1]) / CD], BOUT = [D[0] - 3.6 * cU[0], D[1] - 3.6 * cU[1]];
const fBiellette = (x, y, z) => trou(epaissir(unir(fuseau(x, y, C0, 5.2, BOUT, 3.6), disque(x, y, C0, 5.6), 3), z, 1.9, 0.7), x, y, C0);

/** Repère 10 : demi-coquille (120° de tuyau), coins arrondis. */
export function fCoquille(x, y, z) {
  const r = hyp(x, y), a = Math.abs(Math.atan2(x, y)) * RE;
  const u = a - 60 * RAD * RE + 7, w = Math.abs(z) - LONG / 2 + 7;
  const bord = Math.min(Math.max(u, w), 0) + hyp(Math.max(u, 0), Math.max(w, 0)) - 7;
  // Chants usés : la tôle s'amincit et se mâche un peu aux bouts et le long des bords (photo d'atelier).
  const pres = doux(-9, 0, bord), use = pres * (0.2 + 0.1 * bruit(a * Math.sign(x), 4, z, 16));
  return epaissir(bord + 0.05 * pres * (bruit(x, 60, z, 5) - 0.2), r - (RI + RE) / 2 + use * 0.5, (RE - RI) / 2 - use * 0.5, 0.9);
}

/** Cordon de soudure autour du bec : large, à vagues inégales qui se recouvrent (photo d'atelier), couché sur la coquille. */
const VAGUES = (() => {
  const c = conges([[-9, -5.6, 4], [9, -5.6, 4], [9, 5.6, 4], [-9, 5.6, 4]], 4), l = long([...c, c[0]]), n = 38, out = [];
  for (let i = 0, t = 0; i < n; i++) {
    t += (l.L / n) * (0.75 + 0.5 * bruit(i * 1.7, 3, 8));
    const ec = 0.8 * (bruit(i * 0.9, 20, 5) - 0.5), [x, z] = l.point(t % l.L, ec), [x1, z1] = l.point((t + 0.5) % l.L, ec), d = hyp(x1 - x, z1 - z) || 1;
    out.push([x, Math.sqrt(RE * RE - x * x) - 0.1, z, (x1 - x) / d, (z1 - z) / d, 3.9 + 1 * bruit(i * 2.3, 9, 1)]);
  }
  return out;
})();
const cordon = (x, y, z) => {
  let d = 99;
  // Une vague : lentille large en travers du cordon, courte dans le sens de l'avance, bord arrière plus haut.
  for (const [a, b, c, tx, tz, r] of VAGUES) {
    const e = hyp(x - a, y - b, z - c) - r; if (e > 3) { d = Math.min(d, e * 0.72); continue; }
    const u = (x - a) * tx + (z - c) * tz, w = (z - c) * tx - (x - a) * tz, v = y - b + 0.22 * u; d = unir(d, (hyp(u * 1.35, w, v * 1.65) - r) * 0.65, 0.5);
  }
  return d;
};

// ------------------------------------------------------------------ teintes (le grain, la crasse et l'usure des arêtes : grain.js)
const nu = (g0, poli = () => 0) => ({ p }) => { const v = g0 + 0.16 * (bruit(p[0], p[1] + 50, p[2], 55) - 0.5); return [v, v, v, poli(p)]; };
/** Coquille : calamine bleutée, bleuie puis brunie autour de la soudure du bec ; dedans, frottée par les tubes. */
const calamine = ({ p }) => {
  const onde = 3 * bruit(p[0], p[1], p[2], 5), d = hyp(p[0] * 0.85, p[2]) + onde, r = hyp(p[0], p[1]);
  const chaud = doux(24, 13, d), paille = doux(20, 25, d) * doux(34, 27, d), dehors = doux(RI + 0.8, RI + 2, r), v = 0.94 + 0.12 * bruit(p[0], p[1], p[2], 40);
  return [0, 1, 2].map((i) => v * (1 - dehors * (chaud * [0.34, 0.29, 0.2][i] + paille * [0.03, 0.07, 0.15][i]))).concat(0.62 * (1 - dehors) * (0.7 + 0.6 * bruit(p[0], p[1], p[2] / 6, 4)));
};
const ondes = { fine: 0.004, wave: 0.008, fs: 26, cs: 12, stretch: 1, rough: 0.05, tint: 0.03, env: 1.75, tache: 0.5 };
const tolebleue = () => matiere('tubes-calamine', 0x8f9396, 0.9, 0.4, 'machined', ondes, { vertexColors: true }, { grain: 0.38, relief: 0.03, crasse: 0.9, arete: 1, raies: 0.8, piq: 0.35, tache: 0.35, nu: 0xb2b2b1, rouille: 0xb59a7e });
const soudure = () => matiere('tubes-soudure', 0x85817a, 0.88, 0.44, 'cast', ondes, { vertexColors: true }, { grain: 0.45, relief: 0.05, crasse: 0.4, arete: 0.9, raies: 0.1, piq: 0.5, tache: 0.45, nu: 0xaeaaa2, rouille: 0xa88a6c });

// ------------------------------------------------------------------ pièces
const corps = () => piece('pti-corps', () => mailler(fCorps, [85, -14, -8.3], [253, 13, 8.3], [1.1, 1, 0.95], nu(1, (p) => 0.4 * doux(150, 215, p[0])), (x, n, z) => [x, n + Yc(x), z]), acierNu());
const machoire = (k) => (k < 0
  ? piece('pti-fixe', () => mailler(fFixe, [15, -57, -4], [113, 9, 4], [1.15, 1.15, 1], nu(1)), forgeGris())
  : piece('pti-mobile', () => mailler(fMobile, [15, -10, -4], [141, 98, 4], [1.25, 1.25, 1.1], nu(1)), forgeGris()));
/** Demi-coquille et son cordon autour du bec (k = 1 : mâchoire mobile). */
function coquille(S, k) {
  const g = new THREE.Group(), c = piece('pti-coquille', () => mailler(fCoquille, [-60 * RAD * RE, RI, -35], [60 * RAD * RE, RE, 35], [1.7, 0.9, 2], calamine, (u, r, z) => [r * Math.sin(u / RE), r * Math.cos(u / RE), z]), tolebleue());
  g.add(c, piece('pti-cordon', () => mailler(cordon, [-14.5, RE - 6, -11], [14.5, RE + 4, 11], 0.85, nu(1)), soudure()));
  g.position.set(T[0] * MM, T[1] * MM, 0);
  if (k < 0) g.rotation.z = Math.PI;
  return g;
}
const poignee = () => piece('pti-poignee', () => mailler(fPoignee, [-8.5, -12, -10], [lPoignee.L, 8.5, 10], [1.25, 0.9, 0.8], nu(1, (p) => 0.45 * doux(170, 250, p[0])), (s, n, z) => [...lPoignee.point(s, n), z]), acierNu());
const levier = () => piece('pti-levier', () => mailler(fLevier, [-2, -5.2, -8.5], [lLevier.L, 5.2, 8.5], [1.3, 0.9, 1.1], nu(0.95), (s, n, z) => [...lLevier.point(s, n), z]), acierNu());
const biellette = () => piece('pti-biellette', () => mailler(fBiellette, [142, -6, -2], [208, 23, 2], [1.1, 1.1, 0.8], nu(0.95)), acierNu());
/** Repère 7 : vis à filet en hélice, bouton moleté en losanges et sa collerette. Acier zingué clair (photo d'atelier). */
function vis() {
  const g = new THREE.Group(), zinc = (n, c) => matiere(n, c, 0.95, 0.34, 'machined', ondes, {}, { grain: 0.2, relief: 0.006, crasse: 0.45, arete: 0.9, raies: 0.4, piq: 0.4, tache: 0.25, nu: 0xcbc9c4, rouille: 0xb59c80 });
  const f = piece('pti-filet', () => filet(4.75, 25.4 / 16, D[0], 268, 32), zinc('tubes-vis', 0xa9a69f));
  const b = piece('pti-bouton', () => molete(8, 267, 280), zinc('tubes-molette', 0xb4b3ae));
  for (const o of [f, b]) { o.rotation.y = Math.PI / 2; o.position.y = VY * MM; g.add(o); }
  return g;
}
/** Repère 9 : rivet à têtes bombées, matées : bord posé sur la tôle, dessus un peu écrasé, aucune pareille. */
function rivet([x, y], e = LARGE) {
  const m = piece(`pti-rivet-${x}-${y}`, () => {
    const g = (k) => bruit(x, y, k * 7.3, 1), tete = (k) => {
      const R0 = 4.8 + 0.6 * g(k), H0 = 1.35 + 0.5 * g(k + 1), p = 2.1 + 0.9 * g(k + 2);
      return [[R0 - 0.25, e - 0.15, 0, 0.9], [R0, e + 0.1, 0, 0.8], ...Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 8, q = R0 * t * (1 - 0.02 * i); return [q, e + 0.25 + H0 * (1 - Math.max(0, q / R0) ** p) ** 0.62, i ? 0.42 * Math.exp(-((t - 0.55) ** 2) * 9) + 0.2 : 0, i ? 0 : 0.5]; })];
    };
    const haut = tete(1), bas = tete(5).map(([r, z, ...q]) => [r, -z, ...q]).reverse();
    return martelee([...bas, [3, -e + 0.15, 0, 0.9], [3, e - 0.15, 0, 0.9], ...haut], 30, (a, r) => (r > 3.1 ? r * (0.035 * Math.sin(a + 6 * g(9)) + 0.022 * Math.sin(3 * a + 9 * g(4))) : 0));
  }, visserie());
  const g = new THREE.Group(); m.position.set(x * MM, y * MM, 0); g.add(m);
  return g;
}

// ------------------------------------------------------------------ montage
const COUCHE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
const tourner = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const RES = hyp(ACCROCHE[0][0] - ACCROCHE[1][0], ACCROCHE[0][1] - ACCROCHE[1][1]);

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
  for (const c of [...FIXES, A]) put('9', rivet(c), [0.03, 0.12, 0.05]);
  put('9', rivet(B0), [0.05, 0.12, -0.1], 'B');
  put('9', rivet(C0), [0.05, 0.12, -0.1], 'C');
  put('9', rivet(LEV, 7.6), [0.05, 0.12, -0.1], 'poignee');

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
        pose.scale.x = hyp(h[0] - b[0], h[1] - b[1]) / RES;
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
