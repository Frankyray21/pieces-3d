// Poignée d'homme mort (interrupteur de validation à 3 positions) Tormach 51213, refaite à neuf par Opus 5.6 d'après
// les deux photos du dossier (P01 tenue en main, P02 de côté avec son câble). Relevé et part supposée : RELEVE.md.
//
// Repère de la poignée (mm) : y du bas du boîtier vers la tête, z vers les doigts (z = 0 au joint des deux coques),
// x vers le flanc de l'étiquette. Modèle : couchée sur la table, tête vers −X, étiquette vers le haut, câble lové
// côté paume comme sur P02.
import * as THREE from 'three';
import { MM, palier, droite, courbe, peau, balayage, rond, image } from '../_niveaux/forme.js';
import { sale } from '../_niveaux/surface.js';

const COUCHE = 20;                                // demi-largeur de la tête et de la base : hauteur de l'axe, couchée
const AXE_Z = -11;                                // axe du presse-étoupe
const PE = 27, SPIRALE = 53, FIL = 5.5, LONGUEUR = 4000, M12 = 44;

// ------------------------------------------------------------------ matières
/** Puits de vis des flancs jaunes (P02) : fond profond et franc du côté du joint, évasé en rampe vers le dos.
 *  [y, demi-hauteur, z du fond, z du bout de la rampe, profondeur]. */
const EMPREINTES = [[138.2, 3.7, -14, -24.5, 6.2], [58, 3, -13.6, -22.8, 5.4], [9.6, 2.9, -5.4, -21.5, 5.6]];
// Repère des champs : celui de la poignée (M.x en travers, M.y du bas vers la tête, M.z vers les doigts), en mm.
const JOINT = 'exp( - abs( M.z ) / 0.45 )';
const jaune = () => sale('dead-man-jaune', { color: 0xe6c224, roughness: 0.5, specularIntensity: 0.75 }, {
  champ: `float nX = abs( M.x );
  creux = 0.9 * ${JOINT} + 0.7 * exp( - max( M.y, 0.0 ) / 0.7 ) * step( - 0.4, sN.y );
  // Puits de vis : la lumière n'atteint pas le fond, la crasse y reste.
  float puits = 0.0;
  ${EMPREINTES.map(([y, h, a, b]) => `{ float k = ( - M.z - ${(-a).toFixed(1)} ) / ${(a - b).toFixed(1)}, v = M.y - mix( ${penche(y, a).toFixed(2)}, ${penche(y, b).toFixed(2)}, k ), hh = ${(penche(y + h / 2, (a + b) / 2) - penche(y - h / 2, (a + b) / 2)).toFixed(2)} * ( 0.55 + 0.45 * clamp( k * 1.8, 0.0, 1.0 ) ); if ( nX > 6.0 && k > 0.0 && k < 1.0 ) puits = max( puits, pow( 1.0 - k, 0.8 ) * smoothstep( 0.0, 0.12, k ) * smoothstep( hh * 1.0, hh * 0.74, abs( v ) ) ); }`).join('\n  ')}
  diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.16, 0.115, 0.05 ), puits ); roughnessFactor = mix( roughnessFactor, 0.95, puits );
  if ( nX > 7.0 && M.x > 0.0 ) creux = max( creux, 0.5 * exp( - abs( max( abs( M.y - 27.0 ) - 13.0, abs( - M.z - 20.0 ) - 11.2 ) ) / 0.35 ) );
  poli = smoothstep( 50.0, 66.0, M.y ) * ( 1.0 - smoothstep( 108.0, 120.0, M.y ) ) * smoothstep( - 14.0, - 21.0, M.z );
  raie = 1.0 + 0.8 * smoothstep( - 20.0, - 27.0, M.z );`,
  dessus: 0.07, creux: 0.75, relief: 0.10, grains: 2.0, teinte: 0.04, rugosite: 0.3, rayures: 0.08 }, 1);
const NOIR = { color: 0x36373b, roughness: 0.56, specularIntensity: 0.85 };
const MOULE = { dessus: 0.05, creux: 0.7, relief: 0.12, grains: 1.9, teinte: 0.08, rugosite: 0.25, rayures: 0.05 };
const noir = () => sale('dead-man-noir', NOIR, { ...MOULE, champ: `float nX = abs( M.x );
  creux = 0.9 * ${JOINT};
  if ( M.y > 48.0 && M.y < 121.0 && M.z > 3.0 ) creux = max( creux, 0.35 * exp( - abs( max( nX - 9.4, 0.0 ) ) / 0.6 ) );
  if ( nX > 12.0 && M.z > 0.5 && M.z < 7.5 ) { float a = mod( M.y - 57.5 + 6.0, 12.0 ) - 6.0; if ( M.y > 52.0 && M.y < 111.0 ) creux = max( creux, 0.55 * exp( - abs( a + 1.1 ) / 0.4 ) ); }
  poli = max( smoothstep( 17.0, 23.0, M.z ), 0.6 * smoothstep( 50.0, 60.0, M.y ) * ( 1.0 - smoothstep( 108.0, 118.0, M.y ) ) );` }, 1.25);
const moule = () => sale('dead-man-moule', NOIR, { ...MOULE, champ: '' }, 1.25);
const gomme = () => sale('dead-man-gomme', { color: 0x29292c, roughness: 0.76, specularIntensity: 0.6 }, { dessus: 0.08, creux: 0.7, relief: 0.14, grains: 1.8, teinte: 0.1, rayures: 0.1 }, 1.3);
const barre = () => sale('dead-man-barre', { color: 0x2c2d30, roughness: 0.7, specularIntensity: 0.7 }, { dessus: 0.05, creux: 0.8, relief: 0.13, grains: 1.9, teinte: 0.08, rayures: 0.08,
  champ: 'creux = 1.0 - smoothstep( 8.8, 11.2, M.z ); poli = 0.9 * smoothstep( 19.0, 21.0, M.z );' }, 1.3);
const nylon = () => sale('dead-man-nylon', { color: 0x232427, roughness: 0.45 }, { dessus: 0.08, creux: 0.8, relief: 0.05, grains: 2.4, teinte: 0.08, rayures: 0.2,
  champ: 'creux = exp( - abs( M.y + 8.3 ) / 0.35 ) + exp( - max( - M.y, 0.0 ) / 0.4 );' }, 1.4);
const nickel = () => sale('dead-man-nickel', { color: 0xc9c5ba, metalness: 1, roughness: 0.3 }, { dessus: 0.14, creux: 0.8, relief: 0.012, grains: 3, teinte: 0.05, rugosite: 0.5, rayures: 1 }, 1.7);
/** Gaine : noire, satinée, presque propre ; impression à peine visible, usée (P02 n'en montre que quelques taches pâles). vFil = longueur, tour (mm). */
const gaine = () => sale('dead-man-gaine', { color: 0x1b1c1e, roughness: 0.5, specularIntensity: 0.8 }, { fil: true, dessus: 0.06, creux: 0, relief: 0.05, grains: 2.6, teinte: 0.1, rugosite: 0.3, rayures: 0.06,
  apres: `{ float s = mod( vFil.x, 640.0 ), t = abs( vFil.y ) / 0.55;
    float encre = smoothstep( 0.42, 0.62, nB( vec3( vFil.x * 1.9, vFil.y * 2.4, 4.0 ) ) ) * smoothstep( 0.30, 0.42, nB( vec3( vFil.x * 0.32, 1.0, 8.0 ) ) );
    float zone = smoothstep( 1.0, 0.75, t ) * step( 60.0, s ) * step( s, 118.0 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.20 ), 0.5 * zone * mix( 0.35, encre, nVu( 1.9, px ) ) * ( 0.3 + 0.7 * smoothstep( 0.3, 0.7, nB( MT * 0.4 ) ) ) * ( 1.0 - p ) ); }` }, 1.35);

// ------------------------------------------------------------------ profils relevés sur P02
const LARGE = courbe([[0, 20], [36, 20], [48, 16.6], [58, 16], [106, 16], [122, 18.7], [132, 20], [150, 20]]);
const DOS = courbe([[0, 29.6], [36, 29.2], [40, 28.8], [47.5, 25.2], [54, 24.4], [110, 23.6], [118, 23.9], [122, 27], [126, 28], [150, 28]]);
const NEZ = courbe([[0, 24], [5, 27.4], [11, 28.2], [27, 26.8], [36.4, 22.6], [43, 14.8], [49, 10.4], [54, 9.5], [116, 9.5], [119, 11.6], [122.5, 18.6], [127, 22.7], [132, 23.6], [150, 23.6]]);
const ROND = courbe([[0, 2.4], [40, 2.4], [50, 2], [116, 2], [126, 7], [150, 7]]);      // arrondi des arêtes : doux à la tête
const FACE = [[0, 11.5], [32, 11.5], [44, 12.2], [118, 12.2], [124, 12], [150, 12]];        // demi-largeur du devant
const PAN = [[0, 7], [30, 7], [44, 5], [54, 7.6], [116, 7.6], [124, 6], [150, 6]];          // fin du flanc droit, début du pan
/** Dessus de la tête, en pente vers la paume et arrondi vers les doigts. */
const DESSUS = courbe([[-28.2, 137.2], [-27, 140.6], [-23, 143.7], [-10.4, 147.9], [0, 150], [9.3, 148.4], [16.6, 143.8], [20.6, 139.2], [23, 133.6], [23.7, 130]]);
const CUIR = 126;                                  // au-dessus, les tranches suivent la pente du dessus
const penche = (y, z) => (y <= CUIR ? y : CUIR + (y - CUIR) * (DESSUS(z) - CUIR) / (150 - CUIR));

/** Congé de coin entre a-b et b-c, trait de t mm, en n points. */
function conge(a, b, c, t, n) {
  const va = Math.hypot(a[0] - b[0], a[1] - b[1]), vc = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const ta = Math.min(t, va * 0.49), tc = Math.min(t, vc * 0.49);
  const p = [b[0] + (a[0] - b[0]) * ta / va, b[1] + (a[1] - b[1]) * ta / va], q = [b[0] + (c[0] - b[0]) * tc / vc, b[1] + (c[1] - b[1]) * tc / vc];
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, m = 1 - k; return [m * m * p[0] + 2 * k * m * b[0] + k * k * q[0], m * m * p[1] + 2 * k * m * b[1] + k * k * q[1]]; });
}
const entre = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);

/** Demi-section de la coque jaune, du joint au milieu du dos ; e = retrait (bouts arrondis). */
function demiJaune(y, e = 0) {
  const w = LARGE(y) - e, d = DOS(y) - e;
  const A = [w - 0.55, -0.01], B = [w, -0.75], C = [w - 0.7, -d], D = [0, -d - 0.9];
  const c = conge(B, C, D, 11.5, 12);
  return [A, ...entre(B, c[0], 34), ...c, ...entre(c[12], D, 6).slice(1), D];
}
/** Demi-section de la coque noire, du joint au milieu du devant. */
function demiNoire(y, e = 0) {
  const w = LARGE(y) - e, n = NEZ(y) - e, f = palier(FACE, y) - e, p = Math.min(palier(PAN, y), n - 3);
  const A = [w - 0.55, 0.01], B = [w, 0.75], C = [w - 0.3, p], D = [f, n], E = [0, n + 0.5];
  const c1 = conge(B, C, D, ROND(y) + 1, 6), c2 = conge(C, D, [7, n], ROND(y), 6);
  const x = c2[6][0];
  return [A, ...entre(B, c1[0], 12), ...c1, ...entre(c1[6], c2[0], 6).slice(1), ...c2, [Math.min(x, 9.8) - 0.02, n + 0.02], [9.58, n + 0.05], [7, n + 0.2], [3.5, n + 0.4], E];
}
/** Section entière : le demi-tour, puis son miroir. */
const entiere = (d) => [...d, ...d.slice(0, -1).reverse().map(([x, z]) => [-x, z])];

/** Hauteurs des tranches, avec bouts arrondis de rayon r : [y, retrait]. */
function tranches(y0, y1, pas, r, exactes = []) {
  const t = [];
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; t.push([y0 + r * (1 - Math.sin(a)), r * (1 - Math.cos(a))]); }
  t.reverse(); // du bord vers le plein
  const bas = t.map(([y, e]) => [y, e]).sort((a, b) => a[0] - b[0]);
  const haut = bas.map(([y, e]) => [y1 - (y - y0), e]).reverse();
  const milieu = [];
  for (let y = y0 + r + pas; y < y1 - r - pas / 2; y += pas) milieu.push(y);
  for (const e of exactes) milieu.push(e);
  milieu.sort((a, b) => a - b);
  return [...bas, ...milieu.map((y) => [y, 0]), ...haut];
}

const creux = (a, b, x, m) => Math.min(1, Math.max(0, Math.min((x - a) / m, (b - x) / m)));
/** Ouverture du puits : étroite au fond, pleine largeur à mi-rampe. k = 0 au bord franc, 1 au bout de la rampe. */
const evase = (k) => 0.55 + 0.45 * Math.min(1, Math.max(0, k * 1.8));
const RANGS = [-1.02, -1, -0.86, -0.72, -0.4, 0, 0.4, 0.72, 0.86, 1, 1.02];

function coqueJaune() {
  const libre = (y) => EMPREINTES.every(([yc, h]) => Math.abs(y - yc) > 1.06 * h);
  const rangs = tranches(0, 150, 0.95, 1.3).filter(([y]) => libre(y));
  for (const [yc, h] of EMPREINTES) for (const r of RANGS) rangs.push([yc + r * h, 0]);
  rangs.sort((a, b) => a[0] - b[0]);
  const an = rangs.map(([y, e]) => entiere(demiJaune(y, e)).map(([x, z]) => {
    let Y = y, p = 0;
    if (Math.abs(x) > 6) for (const [yc, h, z0, z1, prof] of EMPREINTES) {
      const r = (y - yc) / h, u = Math.abs(r), k = (z0 - z) / (z0 - z1), s = evase(k);
      if (u >= 2) continue;
      // Les rangs suivent le bord évasé, puis reprennent leur place : aucune marche au bord du puits.
      Y = yc + Math.sign(r) * h * (u <= 1 ? u * s : s + (u - 1) * (2 - s));
      if (u < 1 && k > 0 && k < 1) p = prof * Math.min(1, k / 0.12) * (1 - k) ** 1.1 * Math.min(1, (1 - u) / 0.28);
    }
    return [x - Math.sign(x) * p, penche(Y, z), z];
  }));
  // Dessus fermé par des anneaux resserrés : il suit la pente du dessus sans facettes.
  const bord = an[an.length - 1];
  for (let i = 1; i <= 12; i++) { const c = 1 - i / 12 * 0.995; an.push(bord.map(([x, , z]) => [x * c, DESSUS(z * c), z * c])); }
  return new THREE.Mesh(peau(an, { angle: 0.55 }), jaune());
}

/** Tête noire (P01, P02) : bossage plein, bombé d'un flanc à l'autre, gorge arrondie dessous, facette en pente dessus.
 *  Anneaux de la gorge au sommet, depuis la section du haut de la prise ; chaque point a sa propre hauteur. */
function teteNoire() {
  const Y0 = LOGE[1] + 0.05, brut = demiNoire(Y0), w0 = LARGE(Y0), n0 = NEZ(Y0) + 0.5, l = [0];
  brut.forEach((p, i) => { if (i) l.push(l[i - 1] + Math.hypot(p[0] - brut[i - 1][0], p[1] - brut[i - 1][1])); });
  const M = 52, t = Array.from({ length: M + 1 }, (_, i) => i / M);
  const le_long = (pts, cum, v) => { const s = v * cum[cum.length - 1]; let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const k = Math.min(1, Math.max(0, (s - cum[i - 1]) / (cum[i] - cum[i - 1]))); return [0, 1].map((q) => pts[i - 1][q] + (pts[i][q] - pts[i - 1][q]) * k); };
  const d0 = t.map((v) => le_long(brut, l, v));
  // Plan de la tête : flancs droits près du joint, puis large arc jusqu'au devant ; points répartis comme sur la gorge.
  const fin = Array.from({ length: 401 }, (_, i) => { const a = i / 400 * Math.PI / 2; return [Math.cos(a) ** 0.72, Math.sin(a) ** 0.86]; }), lf = [0];
  fin.forEach((p, i) => { if (i) lf.push(lf[i - 1] + Math.hypot((p[0] - fin[i - 1][0]) * 20, (p[1] - fin[i - 1][1]) * 23.6)); });
  const plan = t.map((v) => le_long(fin, lf, v));
  const an = [], VENTRE = 132, doux = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const joint = (j, x) => (j === 0 ? x - 0.4 : x);
  for (let i = 0; i <= 16; i++) {                      // gorge et dessous arrondi
    const y = Y0 + (VENTRE - Y0) * (1 - Math.cos(i / 16 * Math.PI / 2)) ** 0.8, h = doux((y - Y0) / 6);
    an.push(d0.map(([x, z], j) => [joint(j, LARGE(y) * (x / w0 * (1 - h) + plan[j][0] * h)), y, Math.max(0.01, (NEZ(y) + 0.5) * (z / n0 * (1 - h) + plan[j][1] * h))]));
  }
  const L = 20, N = NEZ(VENTRE) + 0.5;
  const rayon = (j) => 1.3 + 3.2 * doux(plan[j][1] * 1.6);           // arête du dessus : vive au joint, douce devant
  const penche_ = (j, k) => 1 - 0.075 * k * k * plan[j][1];
  const bord = plan.map(([u, v], j) => { const r = rayon(j), f = penche_(j, 1), z = N * v * f, zi = z * Math.max(0, 1 - r / Math.hypot(L * u, z)); return { r, x: L * u, z, y: DESSUS(zi) - r }; });
  for (let i = 1; i <= 10; i++) { const k = i / 10; an.push(plan.map(([u, v], j) => [joint(j, L * u), VENTRE + (bord[j].y - VENTRE) * k, Math.max(0.01, N * v * penche_(j, k))])); }
  for (let i = 1; i <= 7; i++) {
    const a = i / 7 * Math.PI / 2;
    an.push(bord.map(({ r, x, z, y }) => { const c = 1 - r * (1 - Math.cos(a)) / Math.hypot(x, z); return [x * c, y + r * Math.sin(a), Math.max(0.01, z * c)]; }));
  }
  for (let i = 1; i <= 12; i++) an.push(bord.map(({ r, x, z }) => { const c = (1 - r / Math.hypot(x, z)) * (1 - i / 12 * 0.995), Z = Math.max(0.01, z * c); return [x * c, DESSUS(Z), Z]; }));
  return an;
}

const NERVURES = [57.5, 69.5, 81.5, 93.5, 105.5];
const LOGE = [50.2, 119];                          // logement du bouton dans la coque noire
function coqueNoire(S) {
  const exactes = [LOGE[0], LOGE[0] + 0.05, LOGE[1], LOGE[1] + 0.05, ...NERVURES.flatMap((y) => [y - 0.9, y - 0.35, y + 0.2, y + 2.6])];
  const an = tranches(0, 150, 1.2, 1.1, exactes).filter(([y]) => y <= LOGE[1] + 0.051).map(([y, e]) => entiere(demiNoire(y, e)).map(([x, z]) => {
    let X = x, Z = z;
    if (y > LOGE[0] && y <= LOGE[1] && Math.abs(x) <= 9.6) Z = 4;  // logement creusé
    // Nervures du flanc : arête vive vers le bas, qui se fond vers la tête (la lumière de P02 souligne le bas).
    for (const n of NERVURES) if (y > n - 0.95 && y < n + 2.7 && z > 0.9 && z < 7.2 && Math.abs(x) > 12) {
      const k = y < n ? Math.max(0, (y - n + 0.9) / 0.55) : 1 - (y - n) / 2.6;
      X += Math.sign(x) * 0.85 * Math.min(1, Math.max(0, k)) * creux(0.9, 7.2, z, 1.2);
    }
    return [X, y, Z];
  }));
  const g = S.group(new THREE.Mesh(peau(an, { angle: 0.7, inverse: true }), noir()));
  const tete = teteNoire().map((d) => [...d, ...d.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])]);
  g.add(new THREE.Mesh(peau(tete, { angle: 0.7, inverse: true }), noir()));
  // Pied sous la garde : cadre mince ouvert vers le bas, flancs échancrés, où brillent les deux pièces métalliques.
  const mur = (l, p, x, z, h = 6.4) => S.box(l * MM, h * MM, p * MM, moule(), { r: 0.45 * MM, pos: [x * MM, (1.4 - h / 2) * MM, z * MM] });
  g.add(mur(25, 1.2, 0, 21), mur(25, 1.2, 0, 6.4), mur(1.2, 15.4, 11.9, 13.7, 2.6), mur(1.2, 15.4, -11.9, 13.7, 2.6), mur(1.2, 15.4, 0, 13.7, 5.6));
  // Petit trou noir au bas du flanc, vu sur les deux photos.
  const t = S.cyl(1 * MM, 0.5 * MM, gomme(), { axis: 'x', seg: 16, pos: [14.5 * MM, 9 * MM, 20 * MM] });
  t.rotation.y = -0.37; g.add(t);
  return g;
}

/** Bouton : barre à bouts en biseau, arêtes vives à peine cassées, montrée relâchée. */
function bouton() {
  const PROFIL = [[51, 13], [53.5, 15.6], [57.6, 19.6], [61, 20.6], [67, 21.3], [95, 21], [106, 20.2], [108.5, 19], [118.2, 12.6]];
  const an = tranches(51, 118.2, 1.4, 0.5, [53.5, 57.45, 57.75, 60.9, 61.2, 105.85, 106.15, 108.35, 108.65]).map(([y, e]) => {
    const n = droite(PROFIL, y) - e, w = 9 - e;
    const A = [w, 4.4], C = [w - 0.5, n], D = [0, n + 0.35];
    const c = conge(A, C, D, 1.7, 7);
    return entiere([A, ...entre(A, c[0], 3).slice(1), ...c, [2.5, n + 0.31], D]).map(([x, z]) => [x, y, z]);
  });
  return new THREE.Mesh(peau(an, { angle: 0.3, inverse: true }), barre());
}

/** Étiquette noire : dessin générique (marque et type illisibles sur les photos). */
const ETIQ = { y0: 14, y1: 40 };
function etiquette() {
  const carte = image(1040, 1000, (c, l, h) => {
    c.fillStyle = '#141517'; c.fillRect(0, 0, l, h);
    let g = 7; const h1 = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    // Texte fin : mots de longueurs inégales, lettres serrées et encre bavée ; le contenu n'est pas lisible sur P02.
    const texte = (x, y, w, e, gras = 0.9) => {
      c.save(); c.fillStyle = c.strokeStyle = '#c3c8ca'; c.lineWidth = e * 0.15 * gras; c.lineCap = 'round'; c.filter = `blur(${(e * 0.17).toFixed(1)}px)`;
      for (let q = x; q < x + w - e;) {
        const mot = 2 + Math.floor(h1() * 8);
        for (let k = 0; k < mot && q < x + w - e * 0.5; k++) {
          const a = e * (0.34 + 0.2 * h1()), t = Math.floor(h1() * 5), haut = h1() < 0.35 ? e : e * 0.72;
          c.beginPath();
          if (t < 2) c.ellipse(q + a / 2, y + e - haut / 2, a / 2, haut / 2, 0, h1() * 2, h1() * 2 + 4.6);
          else { c.moveTo(q, y + e); c.lineTo(q, y + e - haut); if (t > 2) { c.lineTo(q + a, y + e - haut); if (t > 3) c.lineTo(q + a, y + e); else { c.moveTo(q, y + e - haut / 2); c.lineTo(q + a * 0.8, y + e - haut / 2); } } }
          c.stroke(); q += a + e * 0.2;
        }
        q += e * 0.42;
      }
      c.restore();
    };
    const bloc = (x, y, w, n, e, pas) => { for (let i = 0; i < n; i++) texte(x, y + i * pas, i === n - 1 ? w * 0.6 : w, e); };
    texte(45, 40, 420, 34, 1.7); texte(500, 46, 480, 24); bloc(45, 104, 600, 4, 18, 24); bloc(690, 104, 300, 4, 17, 24);
    c.strokeStyle = c.fillStyle = '#dfe2e3';                         // CE : arcs du marquage normalisé
    c.lineWidth = 27; c.beginPath(); c.arc(140, 312, 80, 0.27 * Math.PI, 1.73 * Math.PI); c.stroke();
    c.beginPath(); c.arc(325, 312, 80, 0.27 * Math.PI, 1.73 * Math.PI); c.stroke(); c.fillRect(255, 299, 104, 26);
    c.lineWidth = 20; c.beginPath(); c.arc(525, 312, 74, 0, 7); c.stroke();      // sigle rond à anneau
    c.fillStyle = '#8f9496'; c.beginPath(); c.arc(525, 312, 50, 0, 7); c.fill();
    bloc(645, 214, 345, 9, 17, 23);
    c.fillStyle = '#9ea3a5'; c.fillRect(40, 438, 640, 5); c.fillRect(690, 438, 4, 520);
    c.fillStyle = '#e2e5e6'; c.beginPath(); c.arc(195, 660, 135, 0, 7); c.fill();  // pastille claire, dessin intérieur non lu
    c.filter = 'blur(22px)'; c.strokeStyle = '#8b9092'; c.lineWidth = 26; c.beginPath(); c.moveTo(140, 600); c.lineTo(150, 700); c.lineTo(196, 690); c.moveTo(226, 625); c.lineTo(240, 722); c.stroke(); c.filter = 'none';
    bloc(365, 466, 305, 21, 17, 23);
    bloc(725, 466, 265, 8, 17, 23); texte(725, 772, 250, 36, 1.5); bloc(725, 860, 265, 4, 17, 23);
    bloc(45, 850, 290, 5, 17, 23);
  });
  const ny = 6, d0 = demiJaune(27).filter(([, z]) => z < -9 && z > -31).filter(([x]) => x > 7.5);
  const cum = [0]; d0.forEach((p, i) => { if (i) cum.push(cum[i - 1] + Math.hypot(p[0] - d0[i - 1][0], p[1] - d0[i - 1][1])); });
  const P = [], U = [], I = [], n = d0.length;
  for (let j = 0; j <= ny; j++) {
    const y = ETIQ.y0 + (ETIQ.y1 - ETIQ.y0) * j / ny;
    const k = (y > 36 ? DOS(y) / DOS(27) : 1), kx = LARGE(y) / 20;
    d0.forEach(([x, z], i) => {
      const a = d0[Math.max(i - 1, 0)], b = d0[Math.min(i + 1, n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      P.push((x * kx + nx * 0.22) * MM, y * MM, (z * k + nz * 0.22) * MM); U.push(cum[i] / cum[n - 1], j / ny);
    });
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ color: carte ? 0xffffff : 0x1b1c1e, map: carte, roughness: 0.52, side: THREE.DoubleSide });
  m.name = 'dead-man-etiquette';
  return new THREE.Mesh(g, m);
}

/** Pièce métallique sous la garde, vue comme une vis à tête cylindrique qui affleure le bord du cadre. */
function vis(S, x) {
  const g = S.group(), P = (l) => l.map(([r, y]) => [r * MM, y * MM]);
  g.add(S.lathe(P([[0, -4.7], [1.25, -4.7], [1.25, -3], [0, -3]]), 'darkSteel', { seg: 6 }));
  g.add(S.lathe(P([[1.25, -4.7], [2.7, -4.7], [3.05, -4.35], [3.05, -1.2], [1.6, -1.2], [1.6, 2], [0, 2]]), nickel(), { seg: 32 }));
  g.position.set(x * MM, 0, 15.2 * MM);
  return g;
}

/** Presse-étoupe : collerette crantée, grand six-pans, dôme. L'axe descend depuis le bas de la coque jaune. */
function presse(S) {
  const g = S.group(), m = nylon(), P = (l) => l.map(([r, y]) => [r * MM, -y * MM]).reverse();
  const R = 12 / Math.cos(Math.PI / 6);
  g.add(S.lathe(P([[0, -1], [12.9, -1], [13.2, 0.4], [13.2, 7.4], [12.4, 8], [12.2, 9.4], [0, 9.4]]), m, { seg: 48 }));
  for (let k = 0; k < 12; k++) {                                    // crans de la collerette
    const a = k / 12 * 2 * Math.PI, b = S.box(2.6 * MM, 6 * MM, 1.6 * MM, m, { r: 0.4 * MM, pos: [Math.sin(a) * 13.2 * MM, -4 * MM, Math.cos(a) * 13.2 * MM] });
    b.rotation.y = a; g.add(b);
  }
  // Six-pans : prisme chanfreiné par l'intersection avec un cône (comme un vrai écrou moulé).
  const pans = (y, max) => Array.from({ length: 72 }, (_, i) => {
    const a = i / 72 * 2 * Math.PI, f = ((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6, r = Math.min(12 / Math.cos(f), max);
    return [r * Math.sin(a), -y, r * Math.cos(a)];
  });
  const an = [[8.6, 12.3], [9.4, 13], [10, 13.5], [18.6, 13.5], [19.6, 12.9], [20.4, 12.1], [22, 11.7], [24, 10.8], [25.6, 9.6], [PE, 8]].map(([y, r]) => pans(y, r));
  g.add(new THREE.Mesh(peau(an, { angle: 0.35, inverse: true }), m));
  g.position.z = AXE_Z * MM;
  return g;
}

// ------------------------------------------------------------------ câble : trajet dans le repère du modèle (mm)
/** Suite de points tous les 2 mm environ : sortie, protecteur, boucles, bout droit du connecteur. Refait une seule fois. */
let TRAJET = null;
function trajet() {
  if (TRAJET) return TRAJET;
  const C = [14, -148], fin = (6 * 360 + 236) * Math.PI / 180;
  const plan = (R) => {
    const p = [[0, AXE_Z], [30, AXE_Z], [62, AXE_Z], [84, AXE_Z - 2.5], [103, AXE_Z - 14], [114, AXE_Z - 38]];
    for (let t = -0.30; t < fin; t += 0.16) {
      const k = Math.min(1, (t + 0.30) / 4), f = Math.min(1, (fin - t) / 1.6);   // la première boucle s'écarte, la dernière rentre
      const r = R + (1 - k) * 9 + f * (6.5 * Math.sin(0.83 * t + 0.6) + 4.5 * Math.sin(1.37 * t + 2)) - (1 - f) * 7;
      const cx = C[0] + 5 * Math.sin(0.21 * t), cz = C[1] + 5 * Math.cos(0.17 * t);
      p.push([cx + r * 0.94 * Math.cos(t), cz - r * Math.sin(t)]);
    }
    const a = p[p.length - 2], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (const q of [12, 24, 40, 56, 60 + 0]) p.push([b[0] + d[0] * q, b[1] + d[1] * q]);
    const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    c.arcLengthDivisions = 1500;
    return c;
  };
  let a = 70, b = 110;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (plan(m).getLength() < LONGUEUR + M12) a = m; else b = m; }
  const n = 2000, pts = plan(a).getSpacedPoints(n), pas = (LONGUEUR + M12) / n;
  // Hauteurs : le câble tombe de 20 mm sur la table, chaque brin passe par-dessus ceux déjà posés, pente limitée.
  const ray = pts.map((_, i) => (i * pas > LONGUEUR ? 7.6 : FIL / 2)), pente = 0.17, D = 0.05;
  const h = pts.map((_, i) => { const s = i * pas; return s < PE + 26 ? COUCHE : Math.max(ray[i], palier([[PE + 26, COUCHE], [190, FIL / 2]], s)); });
  const case_ = (p) => `${Math.floor(p.x / 16)},${Math.floor(p.z / 16)}`, bac = new Map();
  pts.forEach((p, i) => { const k = case_(p); if (!bac.has(k)) bac.set(k, []); bac.get(k).push(i); });
  for (let tour = 0; tour < 7; tour++) {
    for (let i = 60; i < n + 1; i++) {
      const p = pts[i], X = Math.floor(p.x / 16), Z = Math.floor(p.z / 16);
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const j of bac.get(`${X + u},${Z + v}`) || []) {
        if (j > i - 25) continue;
        const d = Math.hypot(p.x - pts[j].x, p.z - pts[j].z), R = ray[i] + ray[j] + D;
        if (d < R) h[i] = Math.max(h[i], h[j] + Math.sqrt(R * R - d * d));
      }
    }
    const deb = Math.ceil(LONGUEUR / pas), hm = Math.max(...h.slice(deb)); // le connecteur est rigide et à plat
    for (let i = deb - 6; i <= n; i++) h[i] = hm;
    for (let i = 1; i <= n; i++) h[i] = Math.max(h[i], h[i - 1] - pente * pas);
    for (let i = n - 1; i >= 100; i--) h[i] = Math.max(h[i], h[i + 1] - pente * pas);
  }
  const g = h.slice(); for (let k = 0; k < 36; k++) { const q = g.slice(); for (let i = 1; i < n; i++) g[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; }
  const V = pts.map((p, i) => new THREE.Vector3(p.x, g[i], p.z).multiplyScalar(MM));
  return (TRAJET = { pts: V, pas });
}
const surTrajet = (s) => { const { pts, pas } = trajet(), i = Math.min(pts.length - 2, Math.max(0, s / pas)), k = Math.floor(i); return pts[k].clone().lerp(pts[k + 1], i - k); };

/** Protecteur de courbure : ruban épais enroulé en cône autour du câble, collet au départ et bague au bout. */
function spirale(S) {
  const tours = 6.5, n = 26 * tours, y0 = PE - 0.6, g = S.group(), m = gomme();
  const axe = (s) => ({ c: surTrajet(s), t: surTrajet(s + 2).sub(surTrajet(s - 2)).normalize() });
  const R = (k) => 10.5 + (6.7 - 10.5) * k;
  const pts = [], hauts = [];
  const utile = [y0 + 3.2, y0 + SPIRALE - 5.4];
  for (let i = 0; i <= n; i++) {
    const k = i / n, { c, t } = axe(utile[0] + (utile[1] - utile[0]) * k), a = k * tours * 2 * Math.PI;
    const u = new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y).normalize(), v = new THREE.Vector3().crossVectors(t, u);
    const r = u.multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    hauts.push(r.clone()); pts.push(c.addScaledVector(r, (R(k) + 3.1) / 2 * MM));
  }
  // Section du ruban : spire plate, aussi mince que le vide qui la sépare de la suivante (P02) ; rectangle arrondi, de la gaine jusqu'au rayon extérieur, un peu plus mince vers le bord.
  const section = (i) => {
    const k = i / n, e = (R(k) - 3.1) / 2, h = 1.75 - 0.3 * k, q = 0.7;
    return [[-e, -h * 1.1], [e - q, -h * 0.95], [e - 0.2, -h * 0.75], [e, -h * 0.35], [e, h * 0.35], [e - 0.2, h * 0.75], [e - q, h * 0.95], [-e, h * 1.1]];
  };
  g.add(new THREE.Mesh(balayage(pts, section, { haut: (i) => hauts[i], angle: 0.75 }), m));
  const bague = (s0, s1, r0, r1) => {
    const p = Array.from({ length: 7 }, (_, i) => surTrajet(s0 + (s1 - s0) * i / 6));
    g.add(new THREE.Mesh(balayage(p, (i) => rond((r0 + (r1 - r0) * i / 6) - (i === 0 || i === 6 ? 0.6 : 0), 32)), m));
  };
  bague(y0, y0 + SPIRALE - 6, 6.7, 4.4);                            // âme pleine, sombre entre les spires (P02)
  bague(y0 - 0.5, y0 + 4.6, 9.4, 8.6);
  bague(y0 + SPIRALE - 8.2, y0 + SPIRALE, 6.4, 6);
  return g;
}

function cable() {
  const { pts, pas } = trajet(), b = Math.round((LONGUEUR + 2) / pas), l = [];
  for (let i = 2; i < b; i += 2) l.push(i); l.push(b);
  // Tube lisse, repère transporté sans torsion ; aFil = longueur et position autour de la gaine (mm), pour l'impression.
  const n = 16, r = FIL / 2, P = [], N = [], F = [], I = [], T = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Q = new THREE.Vector3();
  l.forEach((i, k) => {
    T.subVectors(pts[Math.min(i + 2, pts.length - 1)], pts[i - 2]).normalize(); U.addScaledVector(T, -U.dot(T)).normalize(); V.crossVectors(T, U);
    for (let j = 0; j <= n; j++) {
      const a = (j / n * 2 - 1) * Math.PI; Q.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(V, Math.sin(a));
      P.push(pts[i].x + Q.x * r * MM, pts[i].y + Q.y * r * MM, pts[i].z + Q.z * r * MM); N.push(Q.x, Q.y, Q.z); F.push(i * pas, a * r - 0.7);
      if (k && j < n) { const d = k * (n + 1) + j, c = d - n - 1; I.push(c, c + 1, d, c + 1, d + 1, d); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aFil', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I);
  return new THREE.Mesh(g, gaine());
}

/** Connecteur M12 : corps surmoulé qui s'évase, collerette moletée et fût fileté d'une seule pièce nickelée. */
function connecteur(S) {
  const g = S.group(), P = (l) => l.map(([r, y]) => [r * MM, y * MM]);
  g.add(S.lathe(P([[0, 0], [3.6, 0], [4, 0.4], [4.4, 5], [5.1, 9], [6.1, 14], [6.8, 18], [6.9, 27.2], [6.5, 27.8], [0, 27.8]]), moule(), { seg: 40 }));
  for (let k = 0; k < 4; k++) { // crans de prise moulés
    const a = k / 4 * 2 * Math.PI + 0.4, b = S.box(2.6 * MM, 8 * MM, 0.9 * MM, moule(), { r: 0.35 * MM, pos: [Math.sin(a) * 6.8 * MM, 22 * MM, Math.cos(a) * 6.8 * MM] });
    b.rotation.y = a; g.add(b);
  }
  g.add(S.gear(7.15 * MM, 7.5 * MM, 36, 5.4 * MM, nickel(), { axis: 'y', pos: [0, 31 * MM, 0] }));
  g.add(S.lathe(P([[0, 28], [7.2, 28], [7.2, 34], [6.2, 34.3], [5.3, 34.6], [5.3, 35.4]]), nickel(), { seg: 40 }));
  const filet = [[5.3, 35.2]]; for (let y = 35.6; y < 42.8; y += 1) filet.push([5.95, y + 0.35], [5.95, y + 0.5], [5.4, y + 0.95]);
  g.add(S.lathe(P([...filet, [5.4, M12], [4.6, M12], [4.6, 40], [0, 40]]), nickel(), { seg: 40 }));
  g.add(S.cyl(4.55 * MM, 1.4 * MM, nylon(), { pos: [0, 41 * MM, 0], seg: 28 }));
  const a = surTrajet(LONGUEUR), b = surTrajet(LONGUEUR + 40);
  g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return g;
}

// ------------------------------------------------------------------ assemblage
/** Couche la poignée : tête vers −X, flanc de l'étiquette vers le haut. */
function couche(S, o) { const g = S.group(o); g.rotation.z = Math.PI / 2; g.position.y = COUCHE * MM; return g; }

export function P01(api) {
  const S = api.S;
  api.part('1', couche(S, coqueJaune()), [0, 0, -0.05]);
  api.part('2', couche(S, coqueNoire(S)), [0, 0, 0.035]);
  api.part('3', couche(S, bouton()), [0, 0, 0.08]);
  api.part('4', couche(S, etiquette()), [0, 0.04, -0.05]);
  [-5.4, 5.4].forEach((x, i) => api.part('5', couche(S, vis(S, x)), [0.03, 0, 0.05], { noLabel: i > 0 }));
  api.part('6', couche(S, presse(S)), [0.035, 0, 0]);
  api.part('7', spirale(S), [0.075, 0, 0]);
  api.part('8', cable(), [0.115, 0, 0]);
  api.part('9', connecteur(S), [0.09, 0.03, 0.02]);
  return { view: { dir: [-0.25, 0.75, 1], section: { axis: 'y', pos: 0.5 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'Deux photos du produit (poignée tenue en main ; poignée de côté, câble et connecteur) ; câble de 4 m et connecteur M12 publiés par Tormach' };
