// Organes communs du compresseur simple R-55 et du surcompresseur R-55 Booster : mêmes vérins (3112815), mêmes moyeux
// (35270204-2), moteurs à carcasse ventilée, cylindres à ailettes, cuves, robinetterie. Cotes en pouces.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { M, PO, imprime, rect, arrondi, cintre } from './lot.js';

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ instruments, plaques
/** Manomètre encastré (lunette chromée), face vers +Z ; val : 0 à 1. r = rayon. */
export function manometre(L, r, val, unite = 'psi', max = 200) {
  L.t('chrome', [[0, -0.6], [r * 0.9, -0.6], [r * 0.9, 0], [r * 1.12, 0], [r * 1.12, 0.12], [r * 1.05, 0.4], [r * 0.94, 0.4], [r * 0.92, 0.18], [0, 0.18]], 'z', 0, 0, 0, 40);
  L.c('blanc', r * 0.93, 0.05, 'z', 0, 0, 0.2, { seg: 36 });
  const a = (t) => (-225 + 270 * t) * (-Math.PI / 180);
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, g = i % 5 === 0, l = r * (g ? 0.17 : 0.09), q = a(t), R = r * 0.86 - l / 2;
    L.b(t > 0.8 ? 'rougeVif' : 'plastique', r * (g ? 0.04 : 0.02), l, 0.012, Math.cos(q) * R, Math.sin(q) * R, 0.235, 0, [0, 0, q - Math.PI / 2]);
  }
  L.libre(imprime(r * 1.24, r * 1.24, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#17181a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `600 ${w * 0.115}px Arial, sans-serif`;
    for (let i = 0; i <= 4; i++) { const q = a(i / 4); x.fillText(String((max * i) / 4), w / 2 + Math.cos(q) * w * 0.43, h / 2 - Math.sin(q) * h * 0.43); }
    x.font = `${w * 0.1}px Arial, sans-serif`; x.fillText(unite, w / 2, h * 0.74);
  }, { px: 256, transparent: true }), [0, 0, 0.245]);
  const q = a(val);
  L.b('plastique', r * 0.05, r * 0.88, 0.02, Math.cos(q) * r * 0.3, Math.sin(q) * r * 0.3, 0.27, 0, [0, 0, q - Math.PI / 2]);
  L.c('plastique', r * 0.09, 0.08, 'z', 0, 0, 0.28, { seg: 16 });
}

/** Plaque signalétique rivetée, face +Z : lignes de texte (aucun numéro de série). */
export function plaqueSignal(L, w, h, lignes) {
  L.b('inox', w, h, 0.05, 0, 0, 0.025);
  L.libre(imprime(w * 0.94, h * 0.9, (x, W, H) => {
    x.fillStyle = '#c9c9c4'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1b1c1e'; x.fillRect(0, 0, W, H * 0.27);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e4e4df';
    x.font = `700 ${H * 0.15}px Arial, sans-serif`; x.fillText(lignes[0], W / 2, H * 0.14, W * 0.94);
    x.fillStyle = '#1b1c1e'; x.textAlign = 'left';
    x.font = `${H * 0.105}px Arial, sans-serif`;
    lignes.slice(1).forEach((l, i) => { const y = H * (0.39 + i * 0.16); x.fillText(l, W * 0.05, y, W * 0.9); x.fillRect(W * 0.05, y + H * 0.075, W * 0.9, 1); });
  }, { rugosite: 0.45, metal: 0.4 }), [0, 0, 0.052]);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) L.obj(S.at(S.ball(0.09 * PO, M('acier')), [0, 0, 0]), [sx * (w / 2 - 0.13), sy * (h / 2 - 0.13), 0.05]);
}

// ------------------------------------------------------------------ roues
const profilPneu = (R, W, rj) => {
  const h = W / 2, pts = [[rj, -h * 0.7], [rj + 0.35, -h * 0.84], [rj + 1, -h * 0.95], [rj + (R - rj) * 0.45, -h * 1.0], [R - 1.1, -h * 0.97], [R - 0.5, -h * 0.86], [R - 0.22, -h * 0.6], [R - 0.12, 0]];
  const tout = [...pts, ...pts.slice(0, -1).reverse().map(([r, z]) => [r, -z])];
  return new THREE.CatmullRomCurve3(tout.map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal').getPoints(34).map((p) => [p.x, p.y]);
};
/** Crampon : bande qui part du milieu de la bande de roulement, file en biais et redescend sur le flanc. */
function crampon(R, W, cote, larg, haut, biais) {
  const n = 6, sec = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = cote * W * (0.02 + 0.485 * Math.min(1, t * 1.12)), epaule = Math.max(0, t - 0.8) / 0.2;
    const r = R - 0.15 - epaule * epaule * 1.35, a = (biais * t) / R, l = (larg * (0.8 + 0.35 * t)) / R;
    const pt = (rr, aa) => [Math.sin(aa) * rr, Math.cos(aa) * rr, z];
    const h = haut * (1 - epaule * 0.75);
    sec.push([pt(r - 0.5, a - l / 2 - 0.02), pt(r + h, a - l * 0.4), pt(r + h, a + l * 0.4), pt(r - 0.5, a + l / 2 + 0.02)]);
  }
  const pos = [];
  // Faces vers le dehors : la bande file vers +Z d'un côté du pneu et vers -Z de l'autre, l'ordre des sommets suit.
  const quad = (a, b, c, d) => { const T = cote > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]; T.forEach((p) => pos.push(...p)); };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) quad(sec[i][k], sec[i][k + 1], sec[i + 1][k + 1], sec[i + 1][k]);
  quad(sec[0][3], sec[0][2], sec[0][1], sec[0][0]);
  quad(sec[n][0], sec[n][1], sec[n][2], sec[n][3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** Roue d'axe Z, face extérieure vers +Z, centrée à l'origine : pneu à crampons, jante peinte, moyeu à goujons. */
export function roue(L, R, W, rj, { n = 26, goujons = 6, plein = false } = {}) {
  // plein : pneu plein industriel, pavés courts et droits ; sinon crampons en biais.
  const h = W / 2, [Rb, lg, ht, bi] = plein ? [R - 0.25, ((R * TAU) / n) * 0.76, 0.25, 0.35] : [R - 0.55, 1.65, 0.55, 2.3];
  L.doux('gomme', profilPneu(Rb, W, rj), 'z', 0, 0, 0, 72);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const g = crampon(Rb, W, s, lg, ht, bi);
    g.rotateZ((i + (s > 0 ? 0.5 : 0)) * (TAU / n));
    L.geo('gomme', g);
  }
  for (const s of [-1, 1]) for (const d of [0.9, 1.5]) L.tore('gomme', rj + (R - rj) * 0.12 + d, 0.07, 'z', 0, 0, s * h * (d > 1 ? 0.985 : 0.945));
  // Jante : cercle à creux central, rebords roulés, voile embouti percé, cordon voile / cercle.
  const j = rj + 0.05;
  L.t('rouge', [[j - 0.25, -h * 0.82], [j + 0.75, -h * 0.86], [j + 0.8, -h * 0.79], [j + 0.1, -h * 0.72], [j, -h * 0.4], [j - 0.7, -h * 0.25], [j - 0.7, h * 0.25], [j, h * 0.4], [j + 0.1, h * 0.72], [j + 0.8, h * 0.79], [j + 0.75, h * 0.86], [j - 0.25, h * 0.82], [j - 0.35, h * 0.4], [j - 1, h * 0.24], [j - 1, -h * 0.24], [j - 0.35, -h * 0.4], [j - 0.25, -h * 0.82]], 'z', 0, 0, 0, 56);
  const zv = h * 0.3, rv = j - 0.85, main = [];
  for (let k = 0; k < goujons; k++) { const a = ((k + 0.5) / goujons) * TAU; main.push([Math.cos(a) * rv * 0.77, Math.sin(a) * rv * 0.77, rv * 0.1]); }
  const disque = Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * TAU) * rv, Math.sin((i / 48) * TAU) * rv]);
  L.tole('rouge', disque, 0.32, 0, 0, zv, null, main);
  L.soudeRond(rv, 0.26, 'z', 0, 0, zv + 0.16);
  L.t('rouge', [[0, zv], [rv * 0.62, zv], [rv * 0.56, zv + 0.5], [rv * 0.5, zv + 0.62], [0, zv + 0.62]], 'z', 0, 0, 0, 40);
  // Moyeu 35270204-2 : flasque, fusée graissée, chapeau, goujons et écrous.
  L.t('fonte', [[0, -h * 0.6], [1.9, -h * 0.6], [2.1, zv - 0.3], [0, zv - 0.3]], 'z', 0, 0, 0, 28);
  L.t('fonte', [[0, zv + 0.6], [1.75, zv + 0.6], [1.6, zv + 1.7], [0, zv + 1.7]], 'z', 0, 0, 0, 28);
  L.t('galvaPeint', [[0, zv + 1.7], [1.45, zv + 1.7], [1.45, zv + 1.85], [1.3, zv + 1.9], [1.25, zv + 2.5], [1.0, zv + 2.75], [0, zv + 2.8]], 'z', 0, 0, 0, 28);
  for (let k = 0; k < goujons; k++) {
    const a = (k / goujons) * TAU, x = Math.cos(a) * rv * 0.4, y = Math.sin(a) * rv * 0.4;
    L.obj(S.stud(0.5 * PO, 1.05 * PO, M('boulon'), { axis: 'z' }), [x, y, zv + 0.62]);
  }
}

// ------------------------------------------------------------------ vérin à manivelle 3112815
/**
 * Vérin debout à l'origine ; sol : hauteur du sol ; haut : dessus du tube ; la manivelle part vers +X et son bout est
 * à portee. mt : peinture du fût.
 */
export function verin(L, { sol, bas = -6, haut = 16, mt = 'charbon', portee = 8, manivelle = 'charbon', tour = 0 }) {
  const h = haut - bas;
  L.b(mt, 3, h, 3, 0, bas + h / 2, 0, 0.3);
  L.b(mt, 3.5, 0.3, 3.5, 0, haut + 0.15, 0, 0.1);
  // Carter du renvoi d'angle et son couvercle vissé, graisseur.
  L.b(mt, 3.3, 2.4, 3.3, 0, haut + 1.4, 0, 0.45);
  L.vis([[-1.1, haut + 2.6, -1.1], [1.1, haut + 2.6, -1.1], [-1.1, haut + 2.6, 1.1], [1.1, haut + 2.6, 1.1]], 0.25, 'y');
  L.obj(S.fitting(0.3 * PO, 0.7 * PO, M('laiton'), { axis: 'z' }), [0, haut + 1.2, 1.7]);
  L.b(mt, 3.36, 0.7, 3.36, 0, bas + 0.35, 0, 0.12);
  // Tube coulissant galvanisé, percé de trous de goupille ; goupille en place dans le fût.
  const y0 = sol + 0.75;
  L.b('galva', 2.45, bas + 3 - y0, 2.45, 0, (bas + 3 + y0) / 2, 0, 0.26);
  for (let y = y0 + 2.4; y < bas - 1.2; y += 2.6) for (const [ax, dx, dz] of [['x', 1, 0], ['z', 0, 1]]) L.c('creux', 0.31, 2.47, ax, 0 * dx, y, 0 * dz, { seg: 16 });
  L.c('boulon', 0.27, 4.4, 'z', 0, bas + 2.4, 0, { seg: 14 });
  L.tore('boulon', 0.55, 0.07, 'x', 0, bas + 2.0, 2.35);
  // Semelle à bords relevés, manchon et goussets.
  L.b('charbon', 7, 0.42, 7, 0, sol + 0.21, 0, 0.12);
  L.b('charbon', 3, 1.3, 3, 0, sol + 1.0, 0, 0.18);
  for (let k = 0; k < 4; k++) L.dans([0, sol + 0.42, 0], [0, (k * Math.PI) / 2, 0], () => L.tole('charbon', [[1.4, 0], [3, 0], [1.4, 1.15]], 0.25, 0, 0, 0));
  // Manivelle : axe, bras cintré, poignée tournante.
  L.dans([0, haut + 1.4, 0], [0, 0, 0], () => {
    L.c('acier', 0.62, 0.7, 'x', 1.9, 0, 0, { seg: 20 });
    L.dans([2.2, 0, 0], [tour, 0, 0], () => {
      L.tuyau(manivelle, [[0, 0, 0], [portee - 5.4, 0, 0], [portee - 5.4, 5.6, 0], [portee - 2.2, 5.6, 0]], 0.33, 0.9, 12);
      L.t('plastique', [[0, -1.9], [0.5, -1.9], [0.62, -1.6], [0.58, 0], [0.62, 1.6], [0.5, 1.9], [0, 1.9]], 'x', portee - 4.1, 5.6, 0, 20);
      L.c('boulon', 0.42, 0.14, 'x', portee - 2.12, 5.6, 0, { seg: 12 });
    });
  });
}

// ------------------------------------------------------------------ moteur électrique à ailettes (axe Z, poulie vers -Z)
/** R : rayon de carcasse ; lg : longueur de carcasse ; hp : hauteur d'axe ; sortie : longueur d'arbre visible. */
export function moteur(L, mt, { R, lg, hp, ail = 1.7, sortie = 7, rp = 3.6, gorges = 3, zp }) {
  const z0 = -lg / 2, z1 = lg / 2, Re = R + ail;
  L.c(mt, R, lg, 'z', 0, 0, 0, { seg: 56 });
  const N = 44;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * TAU;
    if (Math.sin(a) < -0.86) continue;                                       // dessous plat, entre les pattes
    L.b(mt, ail + 0.3, 0.24, lg - 1.1, Math.cos(a) * (R + ail / 2), Math.sin(a) * (R + ail / 2), 0, 0.05, [0, 0, a]);
  }
  // Flasques : couronne, nervures, boîte de roulement boulonnée.
  for (const s of [-1, 1]) {
    L.t(mt, [[0, 0], [Re - 0.5, 0], [Re - 0.1, 0.25], [Re - 0.1, 0.95], [Re - 0.9, 1.25], [R * 0.62, 1.6], [R * 0.46, 1.65], [R * 0.44, 2.2], [0, 2.2]], s > 0 ? 'z' : '-z', 0, 0, s * (lg / 2 - 0.35), 56);
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * TAU;
      L.b(mt, R * 0.46, 0.36, 0.5, Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, s * (lg / 2 + 1.25), 0.1, [0, 0, a]);
    }
    L.vis([0, 1, 2, 3].map((k) => { const a = ((k + 0.5) / 4) * TAU; return [Math.cos(a) * (Re - 0.45), Math.sin(a) * (Re - 0.45), s * (lg / 2 + 0.72)]; }), 0.42, s > 0 ? 'z' : '-z');
    L.vis([0, 1, 2, 3].map((k) => { const a = (k / 4) * TAU; return [Math.cos(a) * R * 0.32, Math.sin(a) * R * 0.32, s * (lg / 2 + 1.85)]; }), 0.28, s > 0 ? 'z' : '-z');
  }
  // Capot du ventilateur (+Z) : tôle emboutie, grille à cercles et rayons, hélice sombre derrière.
  const c0 = z1 + 0.7, c1 = c0 + 4.6, Rc = Re + 0.12;
  L.t(mt, [[Rc - 0.2, c0], [Rc, c0], [Rc, c1 - 1.1], [Rc - 0.35, c1 - 0.4], [Rc - 1.1, c1], [Rc - 1.9, c1 + 0.05], [Rc - 1.9, c1 - 0.12], [Rc - 1.2, c1 - 0.15], [Rc - 0.55, c1 - 0.55], [Rc - 0.2, c1 - 1.15], [Rc - 0.2, c0]], 'z', 0, 0, 0, 56);
  L.c('creux', Rc - 0.6, 0.1, 'z', 0, 0, c1 - 1.7, { seg: 40 });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; L.b('plastique', Rc - 3, 1.7, 0.18, Math.cos(a) * (Rc - 1) * 0.5, Math.sin(a) * (Rc - 1) * 0.5, c1 - 1.1, 0.05, [0.5, 0, a]); }
  for (let r = 1.5; r < Rc - 1.7; r += 0.78) L.tore(mt, r, 0.095, 'z', 0, 0, c1);
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; L.b(mt, Rc - 2.9, 0.17, 0.17, Math.cos(a) * (Rc / 2 - 0.15), Math.sin(a) * (Rc / 2 - 0.15), c1 - 0.08, 0, [0, 0, a]); }
  L.c(mt, 1.25, 0.16, 'z', 0, 0, c1, { seg: 28 });
  L.vis([0.6, 2.54, 3.74, 5.68].map((a) => [Math.cos(a) * (Rc - 0.62), Math.sin(a) * (Rc - 0.62), c1 - 0.38]), 0.24, 'z', 'boulon', 'button');
  // Pattes en fonte et leurs boulons d'ancrage.
  for (const s of [-1, 1]) for (const z of [z0 + 2.6, z1 - 2.6]) {
    L.tole(mt, [[R * 0.36, -Math.sqrt(R * R - R * R * 0.13)], [R * 0.93, -R * 0.36], [R * 1.06, -hp + 0.75], [R * 1.06, -hp], [R * 0.45, -hp], [R * 0.45, -hp + 0.75]], 2.6, 0, 0, z, s < 0 ? [0, Math.PI, 0] : null, [], 0.08);
    L.b(mt, R * 0.62, 0.75, 3.6, s * R * 0.92, -hp + 0.375, z, 0.14);
    L.vis([[s * R * 1.06, -hp + 0.75, z]], 0.55, 'y');
  }
  // Boîte à bornes : socle, corps, couvercle vissé.
  const by = R + ail;
  L.b(mt, 4.4, 1.6, 5.4, 0, by - 0.2, 2.2, 0.2);
  L.b(mt, 6.4, 3.4, 7.2, 0, by + 2.1, 2.2, 0.35);
  L.b(mt, 6.8, 0.45, 7.6, 0, by + 3.95, 2.2, 0.16);
  L.vis([[-2.9, by + 4.17, -1.1], [2.9, by + 4.17, -1.1], [-2.9, by + 4.17, 5.5], [2.9, by + 4.17, 5.5]], 0.28, 'y');
  // Anneau de levage vissé.
  L.t('acier', [[0, R + 0.2], [1.1, R + 0.2], [1.1, R + ail + 0.3], [0.7, R + ail + 0.5], [0, R + ail + 0.5]], 'y', 0, 0, -4.4, 20);
  L.tore('acier', 1.15, 0.34, 'x', 0, R + ail + 1.75, -4.4);
  // Arbre, clavette et poulie à gorges.
  L.c('acier', 1.06, sortie + 2, 'z', 0, 0, z0 - sortie / 2 - 0.6, { seg: 24 });
  poulie(L, rp, gorges, zp, 2.0);
}

/** Poulie à gorges pour courroies 3V (axe Z). */
export function poulie(L, r, n, z, moyeu, pas = 0.62) {
  const l = n * pas + 0.3, prof = [[0, -l / 2], [r, -l / 2]];
  for (let k = 0; k < n; k++) { const c = (k - (n - 1) / 2) * pas; prof.push([r, c - 0.21], [r - 0.42, c - 0.09], [r - 0.42, c + 0.09], [r, c + 0.21]); }
  prof.push([r, l / 2], [0, l / 2]);
  L.t('fonte', prof, 'z', 0, 0, z, 48);
  L.c('fonte', moyeu, l + 0.9, 'z', 0, 0, z, { seg: 28 });
  L.vis([0, 1, 2].map((k) => { const a = (k / 3) * TAU; return [Math.cos(a) * moyeu * 0.72, Math.sin(a) * moyeu * 0.72, z - l / 2 - 0.45]; }), 0.28, '-z');
}

/** Volant à rayons et gorges (axe Z), centré à l'origine. */
export function volant(L, mt, R, n, z, pas = 0.62) {
  const l = n * pas + 0.5, ri = R - 1.7, prof = [[ri, -l / 2], [R, -l / 2]];
  for (let k = 0; k < n; k++) { const c = (k - (n - 1) / 2) * pas; prof.push([R, c - 0.21], [R - 0.42, c - 0.09], [R - 0.42, c + 0.09], [R, c + 0.21]); }
  prof.push([R, l / 2], [ri, l / 2], [ri - 0.25, 0.3], [ri - 0.25, -0.3], [ri, -l / 2]);
  L.t(mt, prof, 'z', 0, 0, z, 72);
  L.t(mt, [[0, -l * 0.75], [2.3, -l * 0.75], [2.5, 0], [2.3, l * 0.75], [0, l * 0.75]], 'z', 0, 0, z, 32);
  L.six('boulon', 1.9, 0.7, 'z', 0, 0, z - l * 0.75 - 0.35);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.26, lg = ri - 1.8;
    L.tole(mt, [[0, -0.95], [lg, -0.6], [lg, 0.6], [0, 0.95]], 0.85, Math.cos(a) * 1.9, Math.sin(a) * 1.9, z, [0, 0, a], [], 0.16);
  }
}

/** Courroies trapézoïdales 3V tendues entre deux poulies d'axe Z (centres et rayons), n brins au même pas. */
export function courroies(L, a, ra, b, rb, n, z, pas = 0.62) {
  const dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy), t0 = Math.atan2(dy, dx), f = Math.acos((ra - rb) / D);
  const P = [];                                                              // [x, y, direction vers l'extérieur]
  const arc = (c, r, q0, q1, m) => { for (let i = 0; i <= m; i++) { const q = q0 + ((q1 - q0) * i) / m; P.push([c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r, Math.cos(q), Math.sin(q)]); } };
  arc(a, ra, t0 + f, t0 + TAU - f, 40);
  arc(b, rb, t0 - f, t0 + f, 14);
  const sec = [[0.17, -0.19], [0.17, 0.19], [-0.14, 0.12], [-0.14, -0.12]];   // section : dos large, au ras de la jante
  const pos = [], nor = [], idx = [], N = P.length;
  sec.forEach((u, k) => {
    const w = sec[(k + 1) % 4], l = Math.hypot(w[0] - u[0], w[1] - u[1]), nr = (w[1] - u[1]) / l, nz = -(w[0] - u[0]) / l, base = pos.length / 3;
    P.forEach(([x, y, c, s]) => { for (const q of [u, w]) { pos.push(x + c * q[0], y + s * q[0], q[1]); nor.push(c * nr, s * nr, nz); } });
    for (let i = 0; i < N; i++) { const p = base + i * 2, q = base + ((i + 1) % N) * 2; idx.push(p, q, q + 1, p, q + 1, p + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  for (let k = 0; k < n; k++) L.geo('courroie', g.clone(), [0, 0, z + (k - (n - 1) / 2) * pas]);
}

// ------------------------------------------------------------------ cylindres de compresseur
/**
 * Cylindre à ailettes d'axe Y partant de l'axe du vilebrequin : r0 = départ, n ailettes au pas p, demi-côté d ;
 * rond : ailettes rondes. Renvoie la hauteur du dessus de culasse.
 */
export function cylindre(L, mt, { r0, n, p, d, alesage, rond = false, culasse = 2.2, fut = mt }) {
  L.b(mt, alesage * 2.3, 0.7, alesage * 2.3, 0, r0 + 0.2, 0, 0.2);
  L.vis([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * alesage * 0.94, r0 + 0.55, b * alesage * 0.94]), 0.42, 'y');
  L.c(fut, alesage, n * p + 0.8, 'y', 0, r0 + 0.4 + (n * p) / 2, 0, { seg: 32 });
  for (let i = 0; i < n; i++) {
    const y = r0 + 1.0 + i * p;
    if (rond) L.c(mt, d, 0.17, 'y', 0, y, 0, { seg: 40 }); else L.b(mt, d * 2, 0.17, d * 2, 0, y, 0, 0.08);
  }
  const yc = r0 + 1.0 + n * p;
  // Culasse : joint, corps, ailettes de tête en travers, boulons.
  L.b('acier', d * 1.9, 0.1, d * 1.9, 0, yc - 0.05, 0);
  L.b(mt, d * 1.92, culasse, d * 1.92, 0, yc + culasse / 2, 0, 0.35);
  for (let i = -4; i <= 4; i++) L.b(mt, 0.17, 0.95, d * 1.7, i * d * 0.17, yc + culasse + 0.35, 0, 0.05);
  L.vis([[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0]].map(([a, b]) => [a * d * 0.84, yc + culasse, b * d * 0.84]), 0.42, 'y');
  return yc + culasse;
}

// ------------------------------------------------------------------ réservoirs et robinetterie
/** Cuve horizontale d'axe X entre les cordons xa et xb, fonds bombés ; cordons, bossages de bout. */
export function cuve(L, mt, xa, xb, y, z, r) {
  const f = r * 0.42, m = 10, prof = [[0.001, xa - f]];
  for (let i = 1; i <= m; i++) { const a = (i / m) * (Math.PI / 2); prof.push([r * Math.sin(a), xa - f * Math.cos(a)]); }
  for (let i = 0; i <= m; i++) { const a = (i / m) * (Math.PI / 2); prof.push([Math.max(0.001, r * Math.cos(a)), xb + f * Math.sin(a)]); }
  L.doux(mt, prof.map(([a, b]) => [a, b]), 'x', 0, y, z, 64);
  for (const x of [xa, xb]) L.soudeRond(r + 0.02, 0.34, 'x', x, y, z, mt);
  L.soude([[xa + 0.2, y + r * 0.72, z - r * 0.7], [xb - 0.2, y + r * 0.72, z - r * 0.7]], 0.3, mt);
}
/** Berceau : semelle, âme découpée au rayon de la cuve, bandeau, goussets. */
export function berceau(L, mt, x, y, z, r, larg, sol = 0) {
  const pts = [[-larg / 2, sol], [larg / 2, sol]], a0 = Math.asin(larg / 2 / r);
  for (let i = 0; i <= 14; i++) { const a = a0 - (2 * a0 * i) / 14; pts.push([Math.sin(a) * (r + 0.05), y - Math.cos(a) * (r + 0.05)]); }
  L.tole(mt, pts, 0.25, x, 0, z, [0, Math.PI / 2, 0]);
  L.b(mt, 3.6, 0.3, larg + 1.6, x, sol + 0.15, z, 0.06);
  for (const d of [-1, 1]) L.tole(mt, [[-1.5, 0], [1.5, 0], [0.5, y - sol - r - 0.2], [-0.5, y - sol - r - 0.2]].map(([a, b]) => [a, Math.max(b, 0)]), 0.25, x, sol + 0.3, z + d * larg * 0.3);
  L.vis([[x + 1.1, sol + 0.3, z - larg / 2 - 0.1], [x + 1.1, sol + 0.3, z + larg / 2 + 0.1], [x - 1.1, sol + 0.3, z - larg / 2 - 0.1], [x - 1.1, sol + 0.3, z + larg / 2 + 0.1]], 0.45, 'y');
}
/** Soupape de sûreté en laiton, debout ; pied à l'origine. */
export function soupape(L) {
  L.c('galva', 0.72, 0.9, 'y', 0, 0.45, 0);
  L.six('laiton', 1.5, 0.7, 'y', 0, 1.2, 0);
  L.t('laiton', [[0, 1.55], [0.8, 1.55], [0.85, 2.6], [0.65, 2.9], [0.6, 4.4], [0.45, 4.6], [0, 4.6]], 'y', 0, 0, 0, 24);
  L.c('laiton', 0.5, 1.2, 'x', 1.1, 2.1, 0, { seg: 18 });
  L.c('creux', 0.36, 0.06, 'x', 1.7, 2.1, 0, { seg: 16 });
  L.c('laiton', 0.16, 0.7, 'y', 0, 4.9, 0, { seg: 10 });
  L.tore('acier', 0.52, 0.07, 'z', 0, 5.55, 0);
}
/** Vanne à bille (passage selon axe) à levier rouge ; d : diamètre du passage. */
export function vanne(L, d, axis, pos, rot = null, corps = 'laiton') {
  L.dans(pos, rot, () => L.obj(S.ballValve(d * PO, M(corps), { axis, handle: M('rougeVif') })));
}
/** Demi-raccord à griffes 2 po (axe X, ouvert vers -X), pied à l'origine. */
export function griffes(L) {
  L.six('galva', 2.9, 0.9, 'x', -0.45, 0, 0);
  L.t('galva', [[0, -2.2], [0.95, -2.2], [0.95, -2.0], [1.75, -2.0], [1.75, -1.5], [1.35, -1.2], [1.35, -0.85], [0, -0.85]], 'x', 0, 0, 0, 32);
  L.tore('caoutchouc', 1.02, 0.17, 'x', -2.18, 0, 0);
  L.c('creux', 0.85, 0.05, 'x', -2.2, 0, 0, { seg: 24 });
  for (const s of [-1, 1]) L.tole('galva', arrondi([[-3.1, 1.25, 0.2], [-1.3, 1.25], [-1.3, 2.1, 0.3], [-2.3, 2.1], [-2.5, 1.75], [-3.1, 1.75, 0.2]]), 1.15, 0, 0, 0, [s > 0 ? 0 : Math.PI, 0, 0], [], 0.08);
}
/** Manchon fileté, filets apparents de part et d'autre (axe X). */
export function manchon(L, r, axis, x, y, z, long = 2) {
  L.t('galva', [[0, -long / 2], [r * 1.28, -long / 2], [r * 1.36, -long / 2 + 0.2], [r * 1.3, -long / 2 + 0.35], [r * 1.3, long / 2 - 0.35], [r * 1.36, long / 2 - 0.2], [r * 1.28, long / 2], [0, long / 2]], axis, x, y, z, 28);
  const prof = [[0, -long / 2 - 0.9]];
  for (let k = 0; k <= 16; k++) prof.push([r * (k % 2 ? 1.0 : 1.045), -long / 2 - 0.9 + (k * (long + 1.8)) / 16]);
  prof.push([0, long / 2 + 0.9]);
  L.t('acier', prof, axis, x, y, z, 24);
}
/** Coude fileté en fonte malléable galvanisée au point p, entre les directions a et b (vers les tuyaux) ; r : rayon du tuyau. */
export function coude(L, p, a, b, r) {
  const P = new THREE.Vector3(...p), A = new THREE.Vector3(...a).normalize(), B = new THREE.Vector3(...b).normalize(), l = r * 2.1;
  const q = (d, k) => P.clone().addScaledVector(d, k).toArray();
  L.tuyau('galva', [q(A, l), p, q(B, l)], r * 1.3, r * 1.55, 24);
  for (const d of [A, B]) L._oriente(P, P.clone().add(d), () => {
    L.t('galva', [[r * 0.9, l * 0.66], [r * 1.3, l * 0.66], [r * 1.56, l * 0.74], [r * 1.6, l * 0.8], [r * 1.6, l * 1.14], [r * 1.52, l * 1.2], [r * 0.95, l * 1.2]], 'y', 0, 0, 0, 32);
    const f = [[r * 0.9, l * 1.18]]; for (let k = 0; k <= 8; k++) f.push([r * (k % 2 ? 1.0 : 1.055), l * 1.2 + k * r * 0.07]); f.push([r * 0.9, l * 1.2 + r * 0.58]);
    L.t('acier', f, 'y', 0, 0, 0, 24);                                       // filets apparents
  });
}
/** Ligne de tuyaux filetés : tuyaux droits, un coude vissé à chaque angle. */
export function ligneFiletee(L, pts, r) {
  const P = pts.map((p) => new THREE.Vector3(...p));
  for (let i = 1; i < P.length; i++) L.tuyau('galva', [P[i - 1].toArray(), P[i].toArray()], r, 1, 24);
  for (let i = 1; i < P.length - 1; i++) coude(L, pts[i], P[i - 1].clone().sub(P[i]).toArray(), P[i + 1].clone().sub(P[i]).toArray(), r);
}
/** Filtre d'air comprimé : tête, bague, cuve et purge ; passage selon X, origine au centre de la tête. */
export function filtre(L, { tete = 'jaune', cuve: mc = 'alu', r = 1.85, h = 12, marque = null }) {
  L.b(tete, r * 2.7, 3.2, r * 2.5, 0, 0, 0, 0.55);
  for (const s of [-1, 1]) L.six(tete, 2.6, 0.8, 'x', s * r * 1.5, 0, 0);
  L.t(tete, [[0, -2.6], [r * 1.12, -2.6], [r * 1.18, -2.4], [r * 1.18, -1.4], [0, -1.4]], 'y', 0, 0, 0, 36);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; L.b(tete, 0.16, 0.8, 0.3, Math.cos(a) * r * 1.2, -2.05, Math.sin(a) * r * 1.2, 0, [0, -a, 0]); }
  L.t(mc, [[0, -h - 2.5], [r * 0.45, -h - 2.5], [r * 0.6, -h - 2.2], [r * 0.95, -h - 1.4], [r, -h - 0.8], [r, -2.6], [0, -2.6]], 'y', 0, 0, 0, 40);
  L.t('laiton', [[0, -h - 3.5], [0.2, -h - 3.5], [0.2, -h - 3.1], [0.45, -h - 3.0], [0.45, -h - 2.5], [0, -h - 2.5]], 'y', 0, 0, 0, 16);
  L.b('plastique', 0.16, h * 0.5, 0.5, 0, -h * 0.55 - 2, r + 0.02, 0.05);       // niveau de la cuve
  if (marque) {
    L.libre(imprime(3.2, 0.95, (x, w, hh) => {
      x.fillStyle = '#f4c515'; x.fillRect(0, 0, w, hh); x.fillStyle = '#16171a'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `italic 800 ${hh * 0.72}px Arial, sans-serif`; x.fillText(marque, w / 2, hh * 0.54, w * 0.92);
    }, { px: 256 }), [0, 0.2, r * 1.25 + 0.02]);
  }
}

// ------------------------------------------------------------------ charpente
/** Tube carré debout, soudé au pied et en tête. */
export function poteau(L, x, z, y0, y1, p = 3, soudures = [y0]) {
  L.b('rougeTube', p, y1 - y0, p, x, (y0 + y1) / 2, z, 0.32);
  const e = p / 2 + 0.03;
  for (const y of soudures) L.soude([[x - e, y, z - e], [x + e, y, z - e], [x + e, y, z + e], [x - e, y, z + e], [x - e, y, z - e]], 0.3);
}
/** Oreille de levage à bout biseauté et trou arrondi, vers +X, pied à l'origine. */
export function oreille(L, mt, ep = 0.75) {
  L.tole(mt, arrondi([[-0.4, -2.3], [3.9, -2.3, 0.5], [5.2, -0.8, 0.5], [5.2, 0.8, 0.5], [3.9, 2.3, 0.5], [-0.4, 2.3]]), ep, 0, 0, 0, null, [rect(2.0, -1.1, 4.2, 1.1, 1.05)]);
  for (const s of [-1, 1]) L.soude([[0, -2.2, s * ep / 2], [0, 2.2, s * ep / 2]], 0.3, mt);
}
/** Œil d'attelage forgé au bout d'une tige (axe X), pied à l'origine ; o : centre de l'anneau. */
export function oeil(L, o, R = 2.45, r = 0.9) {
  L.t('fonte', [[0, 0], [1.6, 0], [1.45, 0.6], [1.0, 1.4], [1.0, o - R - 0.2], [0, o - R - 0.2]], 'x', 0, 0, 0, 28);
  L.obj(S.torus(R * PO, r * PO, M('fonte'), { axis: 'y' }), [o, 0, 0]);
}
/** Treillis de métal déployé dans un cercle de rayon R (plan XY). */
export function deploye(L, mt, R, x, y, z) {
  const t = 0.5, long = 1.05, court = 0.52;                                   // demi-pas des losanges
  for (const s of [-1, 1]) for (let k = -30; k <= 30; k++) {
    const nx = court, ny = -s * long, n = Math.hypot(nx, ny), d = (k * 2 * court * long) / n;
    if (Math.abs(d) >= R - 0.1) continue;
    const l = 2 * Math.sqrt(R * R - d * d);
    L.b(mt, l, 0.13, 0.07, x + (nx / n) * d, y + (ny / n) * d, z + s * 0.03, 0, [0, 0, Math.atan2(s * court, long)]);
  }
  return t;
}
/** Larmes d'une tôle larmée posées sur y, à l'intérieur du contour convexe [x, z] : 3 mm de relief à peine. */
export function larmes(L, mt, contour, y, pas = 1.55, sensIni = 0) {
  const pos = [], n = contour.length;
  let sens = 0;
  for (let i = 0; i < n; i++) { const a = contour[i], b = contour[(i + 1) % n]; sens += a[0] * b[1] - b[0] * a[1]; }
  const dedans = (x, z) => contour.every((a, i) => { const b = contour[(i + 1) % n], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); return Math.sign(sens) * c > 0.75 * Math.hypot(b[0] - a[0], b[1] - a[1]); });
  const xs = contour.map((p) => p[0]), zs = contour.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  for (let i = 0; x0 + i * pas < x1; i++) for (let j = 0; z0 + j * pas < z1; j++) {
    const cx = x0 + i * pas, cz = z0 + j * pas;
    if (!dedans(cx, cz)) continue;
    const a = (i + j + sensIni) % 2 ? 0.785 : -0.785, c = Math.cos(a), s = Math.sin(a), h = 0.075;
    const P = [[-0.62, 0, 0], [0, 0, 0.17], [0.62, 0, 0], [0, 0, -0.17], [-0.3, h, 0], [0.3, h, 0]].map(([u, v, w]) => [cx + u * c + w * s, y + v, cz - u * s + w * c]);
    for (const [p, q, r] of [[0, 1, 4], [1, 5, 4], [1, 2, 5], [2, 3, 5], [3, 4, 5], [3, 0, 4]]) pos.push(...P[p], ...P[q], ...P[r]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  L.geo(mt, g);
}
export { cintre, rect, arrondi };
