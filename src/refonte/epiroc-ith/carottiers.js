// Carottiers complets du catalogue Epiroc ITH (20 planches moins l'accueil) : du bas du trou (couronne, à gauche) au câble (à droite).
// Tout est emboîté pour vrai : couronne ⟵ alésoir ⟵ tube extérieur ⟵ raccord d'adaptation ⟵ raccord de verrouillage ⟵ tige, filets
// mâles et femelles en hélice décalés d'un demi-pas ; la bague d'atterrissage serrée au fond de la boîte du tube extérieur porte
// l'épaulement de la tête, dont les cliquets butent sous le raccord de verrouillage. La longueur du raccord d'adaptation et celle
// du tube extérieur découlent donc de la tête (view.anchors). Les pièces sont ensuite présentées comme sur la page : le train
// extérieur, le train intérieur et les outils côte à côte, désemboîtés (`planche`). Cotes et sources : RELEVE-carottiers.md.
import { THREE, S, PI, TAU, M, maille, bouts, perce, filet, lumiere, trou, decoupe, rupture, marque, pose, fondre, adoucir, tourner, TAILLES, CORPS, EPAULEMENT } from '../_ith/outils.js';
import { withFinish } from '../../viewer/materials.js';

// ------------------------------------------------------------------ cotes par série (m)
const J = 0.00012; // jeu radial d'un filet monté
const K = { // longueurs supposées ou mesurées sur les planches (rapport au diamètre)
  B: { couronne: 0.080, alesoir: 0.105, Lext: 0.036, Lint: 0.022, boitier: 0.058, verrou: 0.185, tigeV: 0.36, triple: 0.045 },
  N: { couronne: 0.095, alesoir: 0.130, Lext: 0.043, Lint: 0.026, boitier: 0.070, verrou: 0.235, tigeV: 0.40, triple: 0.058 },
  H: { couronne: 0.105, alesoir: 0.150, Lext: 0.050, Lint: 0.030, boitier: 0.082, verrou: 0.280, tigeV: 0.44, triple: 0.068 },
  P: { couronne: 0.115, alesoir: 0.170, Lext: 0.055, Lint: 0.034, boitier: 0.092, verrou: 0.320, tigeV: 0.50, triple: 0.075 },
};
const LOCAL = { P: { int: [95.3, 88.9], tige: [114.3, 101.6] } }; // PQ : tube intérieur 95,3 / 88,9, tige 114,3 / 101,6
const TRIPLE = { N: { carotte: 45.1, fendu: [49.4, 46.4] }, H: { carotte: 61.1, fendu: [65.9, 62.4] }, P: { carotte: 83.0, fendu: [88.1, 84.3] } };
function cotes(serie, triple, haut) {
  const T = { ...TAILLES[serie], ...LOCAL[serie] }, r = (p) => p.map((d) => d / 2000), k = K[serie];
  const c = { serie, ...k, trou: T.trou / 2000, carotte: (triple ? TRIPLE[serie].carotte : T.carotte) / 2000, ext: r(T.ext), int: r(T.int), tige: r(T.tige) };
  if (triple) c.fendu = r(TRIPLE[serie].fendu);
  c.bague = c.stab = haut * c.ext[0] * 1.86; // hauteur mesurée au dessin, en part du diamètre de la bague
  const joint = ([ro, ri], prof, pas, L) => ({ R: (ro + ri) / 2 + prof / 2, prof, pas, L });
  c.JE = joint(c.ext, 0.0009, 0.00847, k.Lext); // tubes extérieurs, 3 filets au pouce
  c.JT = joint(c.tige, 0.0008, 0.00847, k.Lext); // tiges
  c.JI = joint(c.int, serie === 'B' ? 0.0004 : 0.0005, 0.0042, k.Lint); // tube intérieur, 6 filets au pouce
  return c;
}

// ------------------------------------------------------------------ outils propres aux carottiers
/** Profil aux longs segments recoupés à 3 cm de leurs bouts : la distance aux arêtes (dépôts, arêtes polies) reste juste sur un long tube. */
const recoupe = (pr) => pr.flatMap((p, i) => { const q = pr[i + 1], d = q ? q[0] - p[0] : 0; if (Math.abs(d) < 0.075) return [p]; const u = (0.03 * Math.sign(d)) / d, a = (t) => [p[0] + d * t, p[1] + (q[1] - p[1]) * t]; return [p, a(u), a(1 - u)]; });
/** Pièce tournée, même contrat que tour() d'outils.js, dont les normales vives sont fausses (longueur du segment prise pour l'angle). */
function tour(contour, m = 'acier', { seg = 72, creux = false } = {}) {
  const pr = recoupe(creux ? [...contour, contour[0]] : contour), pos = [], nor = [], sg = [];
  for (let i = 0; i + 1 < pr.length; i++) { const dx = pr[i + 1][0] - pr[i][0], dr = pr[i + 1][1] - pr[i][1], l = Math.hypot(dx, dr); sg.push(l < 1e-9 ? null : [-dr / l, dx / l]); }
  const mix = (n, q) => { if (!q || n[0] * q[0] + n[1] * q[1] < 0.913) return n; const v = [n[0] + q[0], n[1] + q[1]], l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
  sg.forEach((n, i) => {
    if (!n) return;
    const a = pr[i], b = pr[i + 1], na = mix(n, sg[i - 1]), nb = mix(n, sg[i + 1]);
    for (let k = 0; k < seg; k++) {
      const [c, s, d, t] = [Math.cos((k * TAU) / seg), Math.sin((k * TAU) / seg), Math.cos(((k + 1) * TAU) / seg), Math.sin(((k + 1) * TAU) / seg)];
      const q = [[a, na, c, s], [b, nb, c, s], [b, nb, d, t], [a, na, d, t]];
      for (const e of [0, 2, 1, 0, 3, 2]) { const [p, v, u, w] = q[e]; pos.push(p[0], p[1] * u, p[1] * w); nor.push(v[0], v[1] * u, v[1] * w); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return maille(g, m, creux);
}
const tube = (x0, x1, ro, ri, m, { c = 0.0006 } = {}) => tour([[x0, ro - c], [x0 + c, ro], [x1 - c, ro], [x1, ro - c], [x1, ri + c], [x1 - c, ri], [x0 + c, ri], [x0, ri + c]], m, { creux: true });
const barre = (x0, x1, r, m, c = 0.0006) => tour([[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], m);
const creuxDe = (ext, int, m, o) => { const [e, i] = bouts(ext, int); return tour([...e, ...i.reverse()], m, { creux: true, ...o }); };
/** Bout mâle vers le bas : contour extérieur du filet jusqu'à l'épaulement F, et son filet. */
const maleBas = (F, j) => [[F - j.L, j.R - j.prof - 0.0012], [F - j.L + 0.0012, j.R - j.prof], [F, j.R - j.prof]];
const filetBas = (F, j, m = 'filetHuile') => filet(F - j.L + 0.0015, F - 0.0025, j.R, { pas: j.pas, prof: j.prof, m: filetDe(m) });
/** Boîte (femelle) ouverte vers le haut en F : alésage du fond jusqu'à F, et son filet décalé d'un demi-pas. fond : surprofondeur. */
const boiteHaut = (F, j, ri, fond = 0.001) => [[F - j.L - fond, ri], [F - j.L - fond, j.R + J], [F - 0.001, j.R + J], [F, j.R + J + 0.001]];
/** Alésage d'un tronçon qui part de x et finit par cette boîte ; fond plus bas que x : c'est l'épaulement du tronçon d'avant qui le fait. */
const alesageHaut = (x, F, j, ri, fond) => { const b = boiteHaut(F, j, ri, fond); return b[1][0] < x ? [[x, b[1][1]], ...b.slice(2)] : [[x, ri], ...b]; };
const filetFem = (F, j, m = 'filetHuile') => filet(F - j.L + 0.0015 + j.pas / 2, F - 0.0012, j.R - j.prof + J, { pas: j.pas, prof: j.prof, interne: true, m: filetDe(m) });
/** Symétriques, pour un bout mâle vers le haut dans une boîte ouverte vers le bas (tube intérieur dans le chapeau). */
const maleHaut = (F, j) => { const r = j.R - j.prof, b = r + j.L * (j.cone || 0); return [[F, r], [F + j.L - 0.0012, b], [F + j.L, b - 0.0012]]; };
const filetHaut = (F, j, m = 'filetHuile') => { const d = j.d ?? 0.0025, k = j.cone || 0; return filet(F + d, F + j.L - 0.0015, j.R + d * k, { pas: j.pas, prof: j.prof, cone: k, m: filetDe(m) }); };
const boiteBas = (F, j, ri, fond = 0.001) => [[F, j.R + J + 0.001], [F + 0.001, j.R + J], [F + j.L + fond, j.R + J], [F + j.L + fond, ri]];
const filetFemBas = (F, j, m = 'filetHuile') => filet(F + 0.0025 + j.pas / 2, F + j.L - 0.001, j.R - j.prof + J, { pas: j.pas, prof: j.prof, interne: true, m: filetDe(m) });
const bordBas = (F, r, c = 0.0016) => [[F, r - c], [F + c, r]];
const bordHaut = (F, r, c = 0.0016) => [[F - c, r], [F, r - c]];

/**
 * Paroi à section variable : re(a, x) et ri(a, x) rayons extérieur et intérieur, xs abscisses, as angles (0 à 2 pi, premier
 * et dernier confondus), torsion(x) décale les angles (hélices). Arêtes vives au-delà de 35 degrés.
 */
function paroi(xs, as, re, ri, m, torsion = () => 0) {
  const pos = [], nor = [], V = THREE.Vector3;
  const nappe = (f, sens) => {
    const g = xs.map((x, i) => as.map((a) => { const b = a + torsion(x), r = f(a, x, i); return new V(x, r * Math.cos(b), r * Math.sin(b)); }));
    const N = [];
    for (let i = 0; i + 1 < xs.length; i++) {
      N.push([]);
      for (let k = 0; k + 1 < as.length; k++) {
        const n = g[i + 1][k + 1].clone().sub(g[i][k]).cross(g[i][k + 1].clone().sub(g[i + 1][k]));
        N[i].push(n.lengthSq() < 1e-24 ? new V() : n.normalize().multiplyScalar(-sens)); // parcouru ainsi (x, puis le tour), un carreau regarde l'axe
      }
    }
    const kn = as.length - 1, coin = (i, k, n, i0, k0) => { const s = n.clone(); for (const di of [-1, 0]) for (const dk of [-1, 0]) { const a = i0 + di, b = (k0 + dk + kn) % kn; if (a < 0 || a >= N.length || (a === i && b === k)) continue; const q = N[a][b]; if (q.dot(n) > 0.82) s.add(q); } return s.normalize(); };
    for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k < kn; k++) {
      const n = N[i][k]; if (n.lengthSq() < 0.5) continue;
      const c = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([a, b]) => [g[a][b], coin(i, k, n, a, b)]);
      if (sens > 0) { tri(c[0], c[2], c[1]); tri(c[0], c[3], c[2]); } else { tri(c[0], c[1], c[2]); tri(c[0], c[2], c[3]); }
    }
    return g;
  };
  const tri = (a, b, c) => { if (b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0])).lengthSq() < 1e-26) return; for (const [p, v] of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(v.x, v.y, v.z); } };
  const E = nappe(re, 1), I = nappe(ri, -1);
  for (const [i, s] of [[0, -1], [xs.length - 1, 1]]) for (let k = 0; k + 1 < as.length; k++) { const n = new V(s, 0, 0), q = (s > 0 ? [E[i][k], E[i][k + 1], I[i][k + 1], I[i][k]] : [E[i][k], I[i][k], I[i][k + 1], E[i][k + 1]]).map((p) => [p, n]); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return maille(geo, m, true);
}
/** Angles pour n motifs : bords nets de chaque motif [f0, f1] (fraction du pas), plus un remplissage régulier dedans et dehors. */
function angles(n, f0, f1, plein = 5) {
  const out = [], e = 0.012, nd = Math.max(1, Math.ceil((84 / n) * (1 - f1)));
  for (let i = 0; i < n; i++) for (const f of [...Array.from({ length: plein }, (_, k) => ((k + 0.5) / plein) * f0), f0, f0 + e, ...Array.from({ length: plein }, (_, k) => f0 + e + ((k + 0.5) / plein) * (f1 - f0 - 2 * e)), f1 - e, f1, ...Array.from({ length: nd }, (_, k) => f1 + ((k + 0.5) / nd) * (1 - f1))].filter((f) => f < 1)) out.push(((i + f) / n) * TAU);
  return [...new Set(out.map((a) => +a.toFixed(6)))].sort((a, b) => a - b).concat(out.reduce((m, a) => Math.min(m, a), 9) + TAU);
}
const dansMotif = (a, n, f0, f1) => { const f = (((a / TAU) * n) % 1 + 1) % 1; return f > f0 + 0.004 && f < f1 - 0.004; };
/** Contours des cassures de la vue rompue. DiscovOre : grande dent ; Excore : éclair oblique. */
function cassure(x, sens, R, genre) {
  if (genre === 'dent') return rupture(x, sens, { n: 3, h: R * 0.42 });
  const h = R * 0.5, f = (c) => (c < -0.22 ? -h + ((c + 1) / 0.78) * h * 1.35 : c > 0.22 ? h - ((1 - c) / 0.78) * h * 1.35 : (-c / 0.22) * h * 0.35), pts = [];
  for (let i = 0; i <= 72; i++) pts.push([x + f(Math.cos((i * TAU) / 72)), -0.001 + (i * (TAU + 0.002)) / 72]);
  return [...pts, [x + sens * 10, TAU + 0.001], [x + sens * 10, -0.001]];
}
/** Tube en deux tronçons séparés par la cassure, d'écart e autour de xc. ext et int : profils complets. */
function rompu(ext, int, xc, e, genre, m) {
  const R = ext.reduce((t, p) => Math.max(t, p[1]), 0), H = 0.6 * R + e;
  const at = (pr, x) => { for (let i = 0; i + 1 < pr.length; i++) if (x >= pr[i][0] && x <= pr[i + 1][0] && pr[i + 1][0] > pr[i][0]) return pr[i][1] + ((pr[i + 1][1] - pr[i][1]) * (x - pr[i][0])) / (pr[i + 1][0] - pr[i][0]); return pr[pr.length - 1][1]; };
  const bas = (pr, x) => recoupe([...pr.filter((p) => p[0] < x), [x, at(pr, x)]]), haut = (pr, x) => recoupe([[x, at(pr, x)], ...pr.filter((p) => p[0] > x)]);
  return [perce(bas(ext, xc + H), bas(int, xc + H), [cassure(xc - e / 2, 1, R, genre)], m), perce(haut(ext, xc - H), haut(int, xc - H), [cassure(xc + e / 2, -1, R, genre)], m)];
}

// ------------------------------------------------------------------ pièces du train extérieur
let grille = null; // matrice imprégnée : gris bronze, du même grain que la planche
/**
 * Aciers des planches d'ensemble. La patine commune du lot lit sa crasse dans un plan oblique : sur un tube d'un mètre et demi elle
 * dessinait des traînées en spirale à pas régulier. Ici tout est lu sur la paroi déroulée (x, angle × rayon), à des échelles sans
 * commune mesure : grain, éraflures fines dans l'axe, dépôt net contre les épaulements, coulures, arêtes polies par les clés.
 */
const SALE = /* glsl */`
float pSale = 0.0;
{
  float pR = max( length( sP.yz ), 0.004 );
  vec2 q = vec2( sP.x, atan( - sP.y, sP.z ) * pR );
  float dB = min( min( vPl.x, vPl.y ), vPl.z ) * 0.13333; // mètres (LOUPE d'outils.js)
  if ( max( max( vPl.x, vPl.y ), vPl.z ) <= 0.0 ) dB = 1.0;
  vec4 a1 = texture2D( uSurfTex, mat2( 0.8, 0.6, -0.6, 0.8 ) * q * 2.3 + 0.31 ), a2 = texture2D( uSurfTex, mat2( 0.6, -0.8, 0.8, 0.6 ) * q * 6.7 + 0.12 );
  float nA = 0.5 * ( a1.b + a2.b ), nF = texture2D( uSurfTex, mat2( 0.9, 0.43, -0.43, 0.9 ) * q * 41.0 ).b, gr = texture2D( uSurfTex, q * 83.0 + 0.5 ).a;
  float rA = texture2D( uSurfTex, vec2( q.x * 1.7, q.y * 61.0 ) + 0.2 ).a, rB = texture2D( uSurfTex, vec2( q.x * 0.83 + 0.4, q.y * 27.0 + q.x * 0.6 ) ).a;
  float cote = 1.0 - smoothstep( 0.5, 0.9, abs( sN.x ) ), face = gl_FrontFacing ? 1.0 : 0.0;
  float dedans = smoothstep( 0.25, 0.8, - dot( normalize( sN.yz + 1e-5 ), normalize( sP.yz + 1e-5 ) ) ) * ( 1.0 - smoothstep( 0.6, 0.9, abs( sN.x ) ) );
  diffuseColor.rgb *= 1.0 - 0.45 * dedans; // alésage : presque pas de ciel
  diffuseColor.rgb *= 1.0 + uGrain * ( ( gr - 0.5 ) * 0.9 + ( rA - 0.5 ) * 0.8 * cote );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.5 * ( rA - 0.5 ) * cote + 0.35 * ( gr - 0.5 ) ), 0.05, 1.0 );
  float erafl = smoothstep( 0.74, 0.8, rB ) * smoothstep( 0.5, 0.58, nA ) * cote * face;
  float poli = ( 1.0 - smoothstep( 0.0003, 0.0009 + 0.0008 * nF, dB ) ) * face;
  diffuseColor.rgb = mix( diffuseColor.rgb, max( diffuseColor.rgb * 1.35, min( diffuseColor.rgb * 5.0, vec3( 0.3, 0.3, 0.31 ) ) ), max( erafl * 0.3, poli * 0.55 ) );
  float pres = 1.0 - smoothstep( 0.0015, 0.011 + 0.016 * nA, dB );
  float depot = pres * smoothstep( 0.4, 0.52, nF * 0.6 + gr * 0.4 ) * ( 1.0 - poli );
  float filets = texture2D( uSurfTex, vec2( q.x * 0.61 + 0.2, q.y * 23.0 ) ).b;
  float coul = smoothstep( 0.58, 0.68, filets + ( gr - 0.5 ) * 0.12 ) * smoothstep( 0.44, 0.72, nA ) * cote;
  pSale = clamp( max( depot * 0.6, coul * 0.28 ), 0.0, 1.0 ) * uSaleP;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.05, 0.043, 0.034 ), pSale );
  roughnessFactor = mix( roughnessFactor, 0.8, pSale );
}
#include <metalnessmap_fragment>
metalnessFactor *= 1.0 - 0.4 * pSale;`;
const cloneM = new Map();
/** Matière d'une planche : couleur, métal, rugosité ; grain : force du grain et des traits ; sale : force des dépôts. */
function teinte(nom, color, metalness, roughness, { grain = 0.22, sale = 1, env = 2.1 } = {}) {
  if (!cloneM.has(nom)) {
    const m = withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'machined', { tint: 0.06, rough: 0.12, wave: 0, fine: 0.016, stretch: 9, cs: 3.1, tache: 0.1, env });
    const avant = m.onBeforeCompile, g = { value: grain }, p = { value: sale };
    m.onBeforeCompile = (sh) => {
      avant(sh); sh.uniforms.uGrain = g; sh.uniforms.uSaleP = p;
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec4 aUsure;\nvarying vec3 vPl;\nvoid main() {\n  vPl = aUsure.xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vPl;\nuniform float uGrain;\nuniform float uSaleP;\nvoid main() {').replace('#include <metalnessmap_fragment>', SALE);
    };
    m.customProgramCacheKey = () => 'surf-planche-ith2';
    m.name = nom; m.userData.usee = true; cloneM.set(nom, m); // déjà salie : la patine commune passe son tour
  }
  return cloneM.get(nom);
}
const tubeGris = () => teinte('tubeGrisOWL', 0x92979c, 0.72, 0.28); // tubes OWL : gris bleuté, deux reflets nets sur toute la longueur
const corpsGris = () => teinte('manchonGrisOWL', 0x8f8f8d, 0.6, 0.46); // raccord de verrouillage OWL
const noirMat = () => teinte('noirMatOWL', 0x2b2c31, 0.55, 0.42), noirOWL = () => teinte('noirOWL', 0x2c2d2f, 0.7, 0.34); // alésoir, raccord ; petites pièces
const laitonBague = () => teinte('laitonStabilisateur', 0xe0ab52, 0.86, 0.3, { sale: 0.6 }); // P043 : bague de laiton clair
/** Filets des pièces OWL claires : même gris, satiné et plus sombre ; en acier brillant ils éclataient en points blancs. */
const filetDe = (m) => {
  if (m?.name !== 'tubeGrisOWL' && m?.name !== 'manchonGrisOWL') return m;
  const f = m.name === 'tubeGrisOWL' ? teinte('filetTubeOWL', 0x7e8388, 0.62, 0.55) : teinte('filetManchonOWL', 0x7f7f7d, 0.56, 0.56);
  f.polygonOffsetFactor = -1; f.polygonOffsetUnits = -2; return f; // le filet passe devant son âme, toute proche
};
const segment = () => (grille ??= (() => { const m = M('matrice').clone(); m.color.set(0x9d988c); m.metalness = 0.75; m.roughness = 0.52; m.name = 'matriceImpregnee'; m.onBeforeCompile = M('matrice').onBeforeCompile; m.customProgramCacheKey = M('matrice').customProgramCacheKey; return m; })());
let peauM = null; // plaquettes de l'alésoir : même matrice, plus sombre (dessins gris foncé)
const peau = () => (peauM ??= (() => { const b = segment(), m = b.clone(); m.color.set(0x77736a); m.name = 'matriceAlesoir'; m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; return m; })());
/** Couronne imprégnée : face de coupe à x = 0, boîte filetée ouverte vers le haut en x = c.couronne. */
function couronne(c, { m = 'noir', etiquette = false } = {}) {
  const F = c.couronne, hc = c.trou * 0.42, ro = c.trou - 0.00015, rm = c.ext[0], n = c.serie === 'B' ? 8 : c.serie === 'P' ? 12 : 10, ep = ro - c.carotte;
  const g = [], lv = 0.0042 + c.trou * 0.03, rc = c.int[0] + 0.0006, fond = c.xBoitier - 0.0028;
  // matrice : lèvres arrondies, voies d'eau ouvertes sur la face, rigoles extérieures plus hautes
  const ext = adoucir([[0, ro - ep * 0.16], [0, ro - 0.0012, 0.001], [0.0012, ro, 0.001], [hc, ro]], 0.001), int = adoucir([[0, c.carotte + ep * 0.16], [0, c.carotte + 0.0012, 0.001], [0.0012, c.carotte, 0.001], [hc, c.carotte]], 0.001);
  const fentes = Array.from({ length: n }, (_, i) => lumiere(-0.02, hc * 0.72, (i * TAU) / n + 0.2, lv, ro, lv * 0.42));
  g.push(perce(ext, int, fentes, segment(), { seg: 96 }));
  // sertissage de la matrice sur l'acier, cordon de brasure cuivré
  g.push(tube(hc - 0.0002, hc + 0.0012, ro - 0.0002, c.carotte + 0.0002, 'bronze', { c: 0.0002 }));
  // corps d'acier, alésé pour le boîtier d'extracteur, rigoles dans le prolongement des voies d'eau
  const xb = hc + 0.0012;
  const rig = Array.from({ length: n }, (_, i) => (i * TAU) / n + 0.2), as = angles(n, 0.0001, lv / ((TAU / n) * ro), 4), a0 = 0.2 - (lv / ro) / 2;
  const x1 = hc + c.trou * 0.3, creux = (a, x) => (dansMotif(a, n, 0.0001, lv / ((TAU / n) * ro)) ? Math.max(0, 1 - ((x - xb) / (x1 - xb)) ** 2) * 0.0013 : 0);
  void rig;
  g.push(paroi([xb, xb + (x1 - xb) * 0.35, xb + (x1 - xb) * 0.7, x1], as, (a, x) => rm + (ro - 0.0002 - rm) * Math.max(0, 1 - (x - xb) / (x1 - xb)) - creux(a, x), (a, x) => (x < fond ? c.carotte + 0.0004 : rc), m, () => a0));
  g.push(creuxDe([[x1, rm], ...bordHaut(F, rm)], [[x1, Math.min(rc, c.JE.R)], ...boiteHaut(F, c.JE, rc, 0.0015)], m), filetFem(F, c.JE, m));
  // portée intérieure où s'arrête la veine d'eau
  // diamants affleurants
  g.push(diamants(c, ro, n));
  if (etiquette) for (const a of [PI * 0.38, PI * 1.38]) g.push(marque('', x1 + (F - x1) * 0.5, rm, a, rm * 2.05, { l: rm * 0.6, dessin: (k, w, h) => { const d = k.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#e8b21e'); d.addColorStop(0.5, '#fbe9b0'); d.addColorStop(1, '#eab526'); k.fillStyle = '#d9a014'; k.fillRect(0, 0, w, h); k.fillStyle = d; k.fillRect(w * 0.06, h * 0.03, w * 0.88, h * 0.94); } }));
  return fondre(g);
}
function diamants(c, ro, n) {
  const o = new THREE.OctahedronGeometry(1), P = [], N = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647, lv = 0.0042 + c.trou * 0.03;
  for (let i = 0; i < 300; i++) {
    const a = al() * TAU, f = (((a - 0.2) / TAU) * n % 1 + 1.5) % 1 - 0.5;
    if (Math.abs(f) * (TAU / n) * ro < lv * 0.7) continue;
    const face = al() < 0.55, r = face ? c.carotte + 0.0015 + al() * (ro - c.carotte - 0.003) : ro, x = face ? 0 : 0.002 + al() * c.trou * 0.36, t = 0.0002 + al() * 0.00025;
    m4.compose(v.set(x, r * Math.cos(a), r * Math.sin(a)), q.setFromEuler(e.set(al() * 6, al() * 6, al() * 6)), new THREE.Vector3(t, t, t));
    const g = o.clone().applyMatrix4(m4); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return maille(g, 'carbure');
}
/** Alésoir : épaulement bas en F0 (mâle dans la couronne), boîte en F1. genre : 'uni' (DiscovOre, OWL), 'stries' ou 'spires' (Excore). */
function alesoir(c, F0, F1, { m, genre }) {
  const [R, Ri] = c.ext, L = F1 - F0, rd = c.trou, xa = F0 + L * (genre === 'uni' ? 0.012 : 0.16), xb = F0 + L * (genre === 'uni' ? 0.4 : genre === 'stries' ? 0.38 : 0.52), g = [];
  if (genre === 'uni') { // P018, P043 : corps lisse, bande basse à peine plus grosse, raccordée par un petit cône
    const a = F1 - 0.0022;
    g.push(creuxDe([...maleBas(F0, c.JE), [F0, R - 0.001], [F0 + 0.0022, rd], [xb - 0.0035, rd], [xb, R], [a, R], [F1, R - 0.0018]], [[F0 - c.JE.L, Ri + 0.001], [F0 - c.JE.L + 0.001, Ri], ...boiteHaut(F1, c.JE, Ri, c.stab + 0.001)], m, { seg: 96 }), filetBas(F0, c.JE, m), filetFem(F1, c.JE, m));
    return fondre(g);
  }
  g.push(creuxDe([...maleBas(F0, c.JE), ...bordBas(F0, R), [xa, R]], [[F0 - c.JE.L, Ri + 0.001], [F0 - c.JE.L + 0.001, Ri], [xa, Ri]], m), filetBas(F0, c.JE, m));
  g.push(creuxDe([[xb, R], ...bordHaut(F1, R)], alesageHaut(xb, F1, c.JE, Ri, c.stab + 0.001), m), filetFem(F1, c.JE, m));
  const n = { stries: 40, spires: 6 }[genre], w = { stries: 0.6, spires: 0.66 }[genre], t = { stries: 0.55, spires: 0.75 }[genre];
  const pas = 0.0016, xs = [xa, xa + pas, xa + pas, ...Array.from({ length: 12 }, (_, i) => xa + pas + ((xb - xa - 2 * pas) * (i + 1)) / 13), xb - pas, xb - pas, xb];
  const haut = (x) => (x <= xa || x >= xb ? 0 : 1);
  const base = R - (genre === 'stries' ? 0 : 0.0004);
  const as = angles(n, 0.0001, w, genre === 'stries' ? 1 : 4);
  g.push(paroi(xs, as, (a, x) => (haut(x) ? (dansMotif(a, n, 0.0001, w) ? rd : base) : R), () => Ri, m, (x) => ((x - xa) / R) * t));
  // plaquettes : peau imprégnée de diamant sur le dessus de chaque plot
  const pl = [], r1 = rd + 0.00008;
  for (let i = 0; i < n && genre !== 'stries'; i++) { const a0 = ((i + 0.05) / n) * TAU, a1 = ((i + w - 0.05) / n) * TAU, x0 = xa + pas * 2, x1 = xb - pas * 2, p = [], q = [], id = [];
    for (let u = 0; u <= 10; u++) for (let v = 0; v <= 10; v++) { const x = x0 + ((x1 - x0) * u) / 10, a = a0 + ((a1 - a0) * v) / 10 + ((x - xa) / R) * t; p.push(x, r1 * Math.cos(a), r1 * Math.sin(a)); q.push(0, Math.cos(a), Math.sin(a)); if (u < 10 && v < 10) { const z = u * 11 + v; id.push(z, z + 11, z + 1, z + 1, z + 11, z + 12); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); G.setIndex(id);
    const A = new THREE.Vector3().fromArray(p, 0), B = new THREE.Vector3().fromArray(p, 33), C = new THREE.Vector3().fromArray(p, 3); if (B.sub(A).cross(C.sub(A)).dot(new THREE.Vector3(0, q[1], q[2])) < 0) G.setIndex(id.map((_, k) => id[k - (k % 3) + [0, 2, 1][k % 3]]));
    pl.push(maille(G, peau())); }
  return fondre(g, pl);
}
/** Stabilisateur du tube intérieur : bague rainurée au fond de la boîte de l'alésoir, serrée par le bout du tube extérieur. */
function stabilisateur(c, x0, m) {
  const x1 = x0 + c.stab, R = c.JE.R - 0.0001, ri = c.int[0] + 0.0002, rg = ri + (R - ri) * 0.8, n = 16, xs = [x0, x0 + 0.0008, x1 - 0.0008, x1], as = angles(n, 0.0001, 0.6, 3);
  return fondre(paroi(xs, as, (a, x) => R - (x === x0 || x === x1 ? 0.0007 : 0), (a, x) => (dansMotif(a, n, 0.0001, 0.6) ? ri + (x === x0 || x === x1 ? 0.0007 : 0) : rg), m));
}
/** Bague d'atterrissage : siège trempé en x1 (face haute), chanfrein d'appui et gorge d'extraction. */
function bagueAtterrissage(c, x1, m) {
  const x0 = x1 - c.bague, R = c.JE.R - 0.0001, ri = c.rBague;
  return fondre(creuxDe([[x0, R - 0.0008], [x0 + 0.0008, R], [x1 - 0.0008, R], [x1, R - 0.0008]], [[x0, ri + 0.0016], [x0 + c.bague * 0.3, ri + 0.0016], [x0 + c.bague * 0.3 + 0.0006, ri], [x1 - 0.0006, ri], [x1, ri + 0.0006]], m, { seg: 96 }));
}
function tubeExterieur(c, F0, F1, { m, genre, xc }) {
  const [R, Ri] = c.ext, ext = [...maleBas(F0, c.JE), ...bordBas(F0, R), ...bordHaut(F1, R)], int = [[F0 - c.JE.L, Ri + 0.001], [F0 - c.JE.L + 0.001, Ri], ...boiteHaut(F1, c.JE, Ri, c.bague + 0.0002)];
  return fondre(genre ? rompu(ext, int, xc, 0.03, genre, m) : creuxDe(ext, int, m, { seg: 96 }), filetBas(F0, c.JE, m), filetFem(F1, c.JE, m));
}
/** Raccord d'adaptation : la chambre des cliquets, entre la bague d'atterrissage et le bout du raccord de verrouillage. */
function adaptation(c, F0, F1, xch, { m, rLatch = 0 }) { // rLatch : cliquets sortis, la chambre s'élargit au besoin sous le filet
  const [R, Ri] = c.ext, rc = Math.min(R - 0.0012, Math.max(c.JE.R + J, rLatch + 0.0003));
  return fondre(creuxDe([...maleBas(F0, c.JE), ...bordBas(F0, R), ...bordHaut(F1, R)], [[F0 - c.JE.L, Ri + 0.0008], [F0 - c.JE.L + 0.0008, Ri], [Math.max(xch, F0 + 0.006), Ri], [Math.max(xch, F0 + 0.006) + 0.002, rc], [F1 - c.JE.L - 0.0006, rc], [F1 - c.JE.L, c.JE.R + J], ...boiteHaut(F1, c.JE, Ri).slice(2)], m, { seg: 80 }), filetBas(F0, c.JE, m), filetFem(F1, c.JE, m));
}
/** Raccord de verrouillage : bout mâle où butent les cliquets, languette d'entraînement (tang) en surface, boîte de tige en haut. */
function verrouillage(c, F0, F1, { m, genre, languette }) {
  const [R0, Ri] = c.ext, R = genre === 'pleine' ? R0 + (c.trou - R0) * 0.45 : R0, L = F1 - F0, g = [], xa = F0 + L * 0.14, xb = F1 - L * 0.12;
  const Lt = c.Lext * 0.38, da = 0.42, aT = c.aTang ?? PI * 0.75;
  // bout mâle : languette découpée dans la paroi du filet
  const p0 = F0 - c.JE.L - (languette ? Lt : 0), rr = c.JE.R - c.JE.prof;
  const ext = [[p0, rr - 0.0008], [p0 + 0.0008, rr], [F0, rr], ...bordBas(F0, R), [xa, R]], int = [[p0, Ri + 0.0008], [p0 + 0.0008, Ri], [xa, Ri]];
  const X = F0 - c.JE.L, coupe = [[p0 - 0.05, aT - da / 2 + TAU], [X, aT - da / 2 + TAU], [X, aT + da / 2], [p0 - 0.05, aT + da / 2]];
  g.push(languette ? perce(ext, int, [coupe], m) : creuxDe(ext, int, m), filetBas(F0, c.JE, m));
  g.push(creuxDe([[xb, R], ...bordHaut(F1, R)], alesageHaut(xb, F1, c.JT, Ri), m), filetFem(F1, c.JT, m));
  if (genre === 'pleine' || genre === 'cannelee') { // corps plein trou : longues cannelures peu profondes, raccordées en sifflet
    const franc = genre === 'pleine', n = franc ? 4 : 6, w = franc ? 0.12 : 0.2, as = angles(n, 0.0001, w, 5), pr = franc ? 0.003 : 0.0009, sf = franc ? 0.004 : L * 0.1, // P018 : longue rainure droite à flancs vifs ; elle fait face au dessin
      xs = [...Array.from({ length: 7 }, (_, i) => xa + (sf * i) / 6), ...Array.from({ length: 7 }, (_, i) => xb - sf + (sf * i) / 6)];
    g.push(paroi(xs, as, (a, x) => { const f = ((a / TAU) * n) % 1; if (!(f > 0.004 && f < w - 0.004)) return R; const t = Math.min(1, Math.min(x - xa, xb - x) / sf); return R - pr * Math.max(0, Math.sin((t * PI) / 2)); }, () => Ri, m, () => (franc ? -0.36 : 0.55)));
  } else if (genre === 'lignes') { // deux filets de repère au tour
    const q = 0.0009, xl = [F0 + L * 0.19, F1 - L * 0.17];
    g.push(creuxDe([[xa, R], ...xl.flatMap((x) => [[x - q, R], [x, R - 0.0007], [x + q, R]]), [xb, R]], [[xa, Ri], [xb, Ri]], m));
  } else { // P043 et P054 (« Welded ») : patins oblongs soudés au diamètre du trou, trois étages espacés, une colonne sur deux décalée
    const Rk = R - 0.0011; // corps à peine dégagé entre les deux collets : les patins ressortent de 3 mm, comme sur la silhouette dessinée
    g.push(creuxDe([[xa, R], [xa + 0.002, Rk], [xb - 0.002, Rk], [xb, R]], [[xa, Ri], [xb, Ri]], m));
    const n = 6, l = c.trou * 0.72, w = c.trou * 0.3, e = (xb - xa - l * 0.9) / 3;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) g.push(patin(xa + l * 0.45 + e * (k + 0.5) + (i % 2 ? 1 : -1) * l * 0.16, (i * TAU) / n + 0.35, l, w, Rk, c.trou - 0.0002, m));
  }
  return fondre(g);
}
/** Patin oblong soudé sur un corps de rayon R : dessus bombé au rayon rp, flanc droit, puis cordon de soudure en congé. */
function patin(x, a, l, w, R, rp, m) {
  const N = 40, h = rp - R, lim = (d) => Array.from({ length: N }, (_, i) => { const t = (i * TAU) / N, s = Math.sin(t), q = Math.cos(t), r = w / 2 + d; return [Math.sign(q) * (l / 2 - w / 2) + r * q, r * s]; });
  // du bord du cordon vers le centre : [débord, rayon]
  const cr = [[h * 0.75, R - 0.0001], [h * 0.4, R + h * 0.12], [h * 0.18, R + h * 0.3], [h * 0.04, R + h * 0.45], [0, R + h * 0.47], [-0.0002, rp - 0.0004], [-0.0008, rp], [-w * 0.2, rp], [-w * 0.38, rp], [-w * 0.499, rp]];
  const G = cr.map(([d, r]) => lim(d).map(([u, v]) => { const b = a + v / R; return new THREE.Vector3(x + u, r * Math.cos(b), r * Math.sin(b)); })), pos = [], nor = [];
  const F = G.slice(1).map((c1, i) => c1.map((p, k) => { const o = G[i], k1 = (k + 1) % N, n = c1[k1].clone().sub(o[k]).cross(p.clone().sub(o[k1])); const e = new THREE.Vector3(0, Math.cos(a), Math.sin(a)); if (n.dot(e) < 0) n.negate(); return n.normalize(); }));
  F.forEach((l0, i) => l0.forEach((n, k) => {
    const k1 = (k + 1) % N, km = (k - 1 + N) % N, coin = (di, dk) => { const s = n.clone(); for (const [y, z] of [[i, dk ? k1 : km], [i + (di ? 1 : -1), k], [i + (di ? 1 : -1), dk ? k1 : km]]) { const q = F[y]?.[z]; if (q && q.dot(n) > 0.75) s.add(q); } return s.normalize(); };
    const q = [[G[i][k], coin(0, 0)], [G[i][k1], coin(0, 1)], [G[i + 1][k1], coin(1, 1)], [G[i + 1][k], coin(1, 0)]];
    for (let t of [[0, 1, 2], [0, 2, 3]]) { const c1 = q[t[1]][0].clone().sub(q[t[0]][0]).cross(q[t[2]][0].clone().sub(q[t[0]][0])); if (c1.lengthSq() < 1e-22) continue; if (c1.dot(n) < 0) t = [t[0], t[2], t[1]]; for (const z of t) { pos.push(...q[z][0].toArray()); nor.push(...q[z][1].toArray()); } }
  }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return maille(g, m);
}
function tigeRompue(c, F0, F1, { m, genre }) {
  const [R, Ri] = c.tige, ext = [...maleBas(F0, c.JT), ...bordBas(F0, R), ...bordHaut(F1, R)], int = [[F0 - c.JT.L, Ri + 0.0008], [F0 - c.JT.L + 0.0008, Ri], ...boiteHaut(F1, c.JT, Ri)];
  return fondre(rompu(ext, int, F0 + (F1 - F0) * 0.55, 0.03, genre, m), filetBas(F0, c.JT, m), filetFem(F1, c.JT, m));
}
/** Adaptateur de tige : mâle de tige en bas (épaulement F0), mâle réduit rh en haut (AW, BW ou NW). */
const JR = { // filets réduits (rayon au sommet), 3 ou 4 filets au pouce
  // AW et BW : complément du filet femelle des émerillons P056 et P058 (cône et phase compris)
  AW: { R: 0.01745, prof: 0.0011, pas: 0.00847, L: 0.029, ri: 0.0085, ro: 0.0222, cone: -1 / 28, d: 0.0012 + 0.004235 }, BW: { R: 0.0219, prof: 0.00115, pas: 0.00847, L: 0.037, ri: 0.0110, ro: 0.0270, cone: -1 / 32, d: 0.001 + 0.004235 }, NW: { R: 0.0286, prof: 0.0010, pas: 0.0085, L: 0.042, ri: 0.0150, ro: 0.0334 },
};
function adaptateurTige(c, F0, L, j, { m }) {
  const R = c.tige[0], Rb = c.JT.R - c.JT.prof, F1 = F0 + L, ri = Math.min(j.ri, Rb - 0.008);
  const ext = [...maleBas(F0, c.JT), ...bordBas(F0, R), ...(j.ro < R - 0.002 ? [[F1 - (R - j.ro) - 0.001, R], [F1, j.ro]] : bordHaut(F1, Math.max(R, j.ro))), ...maleHaut(F1, j)];
  return fondre(creuxDe(ext, [[F0 - c.JT.L, Rb - 0.0055], [F0 - c.JT.L * 0.3, Rb - 0.0055], [F0 + L * 0.2, ri], [F1 + j.L - 0.001, ri], [F1 + j.L, ri + 0.001]], m), filetBas(F0, c.JT, m), filetHaut(F1, j));
}

// ------------------------------------------------------------------ train intérieur
function boitier(c, x0, m) { // boîtier d'extracteur : cône, gorge d'arrêtoir, boîte filetée ; bout bas en x0
  const F = x0 + c.boitier, R = c.int[0], p = c.pos, ri = c.carotte + 0.0009;
  return fondre(creuxDe([[x0, R - 0.0016], [x0 + 0.0016, R], [x0 + 0.004, R], [x0 + 0.0046, R - 0.0005], [x0 + 0.0056, R - 0.0005], [x0 + 0.0062, R], ...bordHaut(F, R, 0.0005)],
    [[x0, ri + 0.0008], [x0 + 0.0008, ri], [p.cone0, ri], [p.cone0, p.rc0], [p.cone1, p.rc1], [p.g0, p.rc1], [p.g0, p.rg], [p.g1, p.rg], [p.g1, Math.min(p.rc1, c.JI.R)], ...boiteHaut(F, c.JI, Math.min(p.rc1, c.JI.R)).slice(1)], m, { seg: 80 }), filetFem(F, c.JI, m));
}
/** Extracteur de carotte : bague conique fendue, dents intérieures en long ; 'crans' : créneaux par le haut (type slotted). */
function extracteur(c, m, crans) {
  const p = c.pos, x0 = p.cone0 + 0.002, x1 = p.cone1 - 0.0004, e0 = p.rc0 + ((p.rc1 - p.rc0) * (x0 - p.cone0)) / (p.cone1 - p.cone0) - 0.0001, e1 = p.rc1 - 0.0001, ri = c.carotte + 0.0004, L = x1 - x0;
  const f = [lumiere(x0 - 0.05, x1 + 0.05, PI * 0.36, 0.0045, e0, 0.0001)], n = 8;
  if (crans) for (let i = 1; i < n; i++) f.push(lumiere(x0 + L * 0.45, x1 + 0.05, PI * 0.36 + (i * TAU) / n, crans === 'large' ? e0 * 0.36 : 0.004, e0, 0.0008));
  const g = [perce([[x0, e0 - 0.0006], [x0 + 0.0008, e0], [x1 - 0.0006, e1], [x1, e1 - 0.0005]], [[x0, ri + 0.0008], [x0 + 0.0014, ri], [x1 - 0.0014, ri], [x1, ri + 0.0008]], f, m, { seg: 96 })];
  const d = 40; for (let i = 0; i < d; i++) { const a = PI * 0.36 + ((i + 0.5) * TAU) / d, l = crans ? L * 0.4 : L * 0.86, o = maille(new THREE.BoxGeometry(l, 0.0007, 0.0009), m); o.position.set(x0 + L * 0.06 + l / 2, (ri - 0.0001) * Math.cos(a), (ri - 0.0001) * Math.sin(a)); o.rotation.x = a; if (Math.abs(i + 0.5) > 0.9 && i < d - 1) g.push(o); }
  return fondre(g);
}
function arretoir(c, m) { // jonc fendu logé dans sa gorge
  const p = c.pos, R = p.rg - 0.0001, ri = c.carotte + 0.0009;
  return fondre(perce([[p.g0 + 0.0002, R - 0.0003], [p.g0 + 0.0005, R], [p.g1 - 0.0005, R], [p.g1 - 0.0002, R - 0.0003]], [[p.g0 + 0.0002, ri + 0.0002], [p.g0 + 0.0005, ri], [p.g1 - 0.0005, ri], [p.g1 - 0.0002, ri + 0.0002]], [lumiere(p.g0 - 0.02, p.g1 + 0.02, PI * 0.62, 0.006, R, 0.0001)], m, { seg: 96 }));
}
const filetGlisse = (c, F1, h) => (h.L && c.int[1] - h.R > 0.0001 ? filet(F1 - h.L + 0.001, F1 - 0.001, h.R, { pas: 0.0042, prof: c.int[1] - h.R, interne: true }) : null);
function tubeInterieur(c, F0, F1, { m, genre, xc, h }) { // h : filet du haut, dans le chapeau de la tête (ou l'adaptateur)
  const [R, Ri] = c.int, ext = [...maleBas(F0, c.JI), ...bordBas(F0, R, 0.0005), ...bordHaut(F1, R, 0.0005), ...(h.male ? [] : maleHaut(F1, h))], ih = Math.min(Ri, Math.max(h.R - h.prof - 0.0022, (h.noyau || 0) + 0.0003)), int = [[F0 - c.JI.L, Ri + 0.0005], [F0 - c.JI.L + 0.0008, Ri], ...(h.male ? [...(h.L && h.R > Ri ? [[F1 - h.L - 0.001, Ri], [F1 - h.L - 0.001, h.R]] : []), [F1 - 0.0008, Math.max(Ri, h.L ? h.R : 0)], [F1, Math.max(Ri, h.L ? h.R : 0) + 0.0008]] : [[F1 - 0.012, Ri], [F1 - 0.003, ih], [F1 + h.L - 0.0008, ih], [F1 + h.L, ih + 0.0005]])];
  return fondre(genre ? rompu(ext, int, xc, 0.024, genre, m) : creuxDe(ext, int, m, { seg: 96 }), filetBas(F0, c.JI, m), h.male ? filetGlisse(c, F1, h) : filetHaut(F1, h, m));
}
function tubeFendu(c, x0, x1, { m, genre, xc }) { // deux demi-coquilles : fentes fines aux deux joints
  const [R, Ri] = c.fendu, fente = (a) => lumiere(x0 - 0.05, x1 + 0.05, a, 0.0004, R, 0.0001), cou = (l) => l;
  const pr = (r, s) => [[x0, r - s * 0.0004], [x0 + 0.0005, r], [x1 - 0.0005, r], [x1, r - s * 0.0004]], H = 0.05;
  const at = (l, a, b) => [[Math.max(x0, a), l[1][1]], [Math.min(x1, b), l[1][1]]];
  return fondre([[x0, xc + H, cassure(xc - 0.012, 1, R, genre)], [xc - H, x1, cassure(xc + 0.012, -1, R, genre)]].map(([a, b, k]) => perce(at(pr(R, 1), a, b), at(pr(Ri, -1), a, b), [k, fente(PI / 2 + 0.25), fente(-PI / 2 + 0.25)], cou(m))));
}
function adaptateurTriple(c, F0, F1, m, h) { // manchon : boîte sur le tube intérieur, mâle dans le chapeau
  const [R, Ri] = c.int, ih = Math.min(Ri, Math.max(h.R - h.prof - 0.0022, (h.noyau || 0) + 0.0003));
  return fondre(creuxDe([...bordBas(F0, R, 0.0005), ...bordHaut(F1, R, 0.0005), ...(h.male ? [] : maleHaut(F1, h))], [...boiteBas(F0, c.JI, Ri), ...(h.male ? [...(h.L && h.R > Ri ? [[F1 - h.L - 0.001, Ri], [F1 - h.L - 0.001, h.R]] : []), [F1 - 0.0008, Math.max(Ri, h.L ? h.R : 0)], [F1, Math.max(Ri, h.L ? h.R : 0) + 0.0008]] : [[F1 - 0.006, Ri], [F1 - 0.001, ih], [F1 + h.L - 0.0006, ih], [F1 + h.L, ih + 0.0006]])], m), filetFemBas(F0, c.JI, m), h.male ? filetGlisse(c, F1, h) : filetHaut(F1, h, m));
}
/** Piston d'éjection posé sur le tube fendu (jupe dedans), joint torique, et bouchon enfilé dans son trou. x : haut du tube fendu. */
function piston(c, x) {
  const R = c.int[1] - 0.0004, rj = c.fendu[1] - 0.0002, h = c.int[0] * 0.42, t = 0.0011, rt = 0.0055;
  const corps = fondre(tour([[x - h * 0.8, rj - 0.003], [x - h * 0.8, rj - 0.0008], [x - h * 0.8 + 0.0008, rj], [x + 0.0001, rj], [x + 0.0001, R - 0.0005], [x + 0.0006, R], [x + h * 0.32 - t, R], [x + h * 0.32 - t, R - 1.5 * t], [x + h * 0.32 + t, R - 1.5 * t], [x + h * 0.32 + t, R], [x + h * 0.7 - 0.0006, R], [x + h * 0.7, R - 0.0006], [x + h * 0.7, R - 0.004], [x + h * 0.25, R - 0.0055], [x + h * 0.25, rt], [x - h * 0.05, rt], [x - h * 0.05, rj - 0.003]], argent(), { creux: true, seg: 72 }));
  const tore = fondre(maille(new THREE.TorusGeometry(R - t * 0.75 + 0.0002, t, 14, 90).rotateY(PI / 2).translate(x + h * 0.32, 0, 0), 'joint'));
  const L = c.triple * 0.86, xt = x + h * 0.25 + L * 0.55, bouchon = fondre(tour(adoucir([[x - h * 0.62, 0], [x - h * 0.62, 0.0078, 0.0008], [x - h * 0.07, 0.0078, 0.0004], [x - h * 0.07, 0.0036], [xt, 0.0036], [xt, 0.0058, 0.0006], [xt + 0.004, 0.0058, 0.0006], [xt + 0.0055, 0.0036, 0.0008], [xt + 0.0065, 0.005, 0.002], [xt + 0.013, 0.0066, 0.005], [xt + 0.018, 0.003, 0.002], [xt + 0.0185, 0]], 0), 'inox', { seg: 40 }));
  return { corps, tore, bouchon };
}

// ------------------------------------------------------------------ bouchon de levage et trousse de presse-étoupe
/** Bouchon de levage BNHP : boîte NW ouverte vers le bas en x = 0, corps tournant, anneau plat vers +X. */
function bouchonLevage(genre) {
  const j = JR.NW, R = 0.0385, L = 0.165, g = [], as = angles(4, 0.0001, 0.16, 6);
  g.push(creuxDe([[0, R - (genre === 'dent' ? 0.006 : 0.001)], [genre === 'dent' ? 0.009 : 0.001, R], [0.03, R]], [...boiteBas(0, { ...j, L: 0.026 }, j.R + J).slice(0, 3)], argent()));
  g.push(paroi(Array.from({ length: 15 }, (_, i) => 0.03 + (i * 0.09) / 14), as, (a, x) => { const f = ((a / TAU) * 4) % 1; return genre === 'dent' && f > 0.004 && f < 0.156 ? R - 0.0035 * Math.min(1, Math.min(x - 0.03, 0.12 - x) / 0.006) : R; }, (a, x) => (x < 0.05 ? j.R + J : 0.02), argent(), () => 0.9));
  g.push(filetFemBas(0, j));
  g.push(tour(adoucir([[0.12, 0], [0.12, R], [L - 0.004, R, 0.002], [L, R - 0.0045, 0.0015], [L, 0]], 0), argent()));
  // patte épaisse d'une pièce avec le corps (P018) : gros anneau rond percé, dont le pied s'évase et se fond dans le dessus
  const rx = 0.045, ry = 0.0425, xo = L + 0.0375, e = 0.03, ch = 0.0035, s = new THREE.Shape(), t = new THREE.Path();
  s.absellipse(xo, 0, rx - ch, ry - ch, 0, TAU, false); t.absellipse(xo + 0.002, 0, 0.0195 + ch, 0.0185 + ch, 0, TAU, true); s.holes.push(t);
  g.push(maille(new THREE.ExtrudeGeometry(s, { depth: e - 2 * ch, bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelSegments: 5, curveSegments: 72 }).translate(0, 0, -(e / 2 - ch)), argent()));
  const h = 0.015, cote = (u) => 1 - Math.sqrt(Math.max(0, 1 - (1 - u) ** 2)), xs = Array.from({ length: 13 }, (_, i) => L - 0.0005 + ((h + 0.0005) * i) / 12), rond = Array.from({ length: 121 }, (_, i) => (i * TAU) / 120);
  g.push(paroi(xs, rond, (a, x) => { // section en rectangle arrondi : épaisseur selon Z, largeur selon Y
    const u = Math.max(0, (x - L) / h), dx = (x - xo) / rx, T = e / 2 + 0.013 * cote(u) - 0.0002, W = Math.max(ry * Math.sqrt(Math.max(0, 1 - dx * dx)) - 0.0004, 0.0325 * (1 - u)), n = 7;
    return (Math.abs(Math.cos(a) / W) ** n + Math.abs(Math.sin(a) / T) ** n) ** (-1 / n);
  }, () => 0.0005, argent()));
  const o = new THREE.Group(); o.add(...g); o.rotation.x = 0.5; // anneau de trois quarts, comme au dessin : son épaisseur se voit
  return fondre(o);
}
/**
 * Émerillon des planches DiscovOre de surface (P006, P018, P034, P049) : corps argenté d'une pièce, taillé en sifflet vers un œil plat à
 * lumière oblongue, prise d'eau oblique à droite, boîte de tige courte dessous (j : AW ou BW). Son bout bas est en x = 0.
 * Proportions mesurées sur la P018, à l'échelle du bouchon de levage voisin ; ce n'est pas l'émerillon jaune de la P056.
 */
function emerillonPlanche(j) {
  const A = argent(), R = 0.041, h = 0.044, b = h + 0.082, e = h + 0.142, o = h + 0.186, W = 0.031, t = 0.011, g = [], rb = j.ro, ch = 0.0015;
  // boîte de tige et corps tournant, à deux filets de séparation
  g.push(creuxDe([[0, rb - 0.0012], [0.0012, rb], [h, rb]], [...boiteBas(0, j, 0.012).slice(0, 3), [h, 0.012]], A), filetFemBas(0, j));
  const gorge = (x) => [[x - 0.0009, R], [x - 0.0004, R - 0.0008], [x + 0.0004, R - 0.0008], [x + 0.0009, R]];
  g.push(tour([[h, 0], [h, R - 0.0055], [h + 0.0055, R], ...gorge(h + 0.036), ...gorge(h + 0.046), [b - 0.012, R], [b - 0.012, 0]], A, { seg: 96 }));
  // sifflet : le cylindre passe au plat de l'œil
  const xs = Array.from({ length: 57 }, (_, i) => b - 0.012 + ((e - b + 0.012) * i) / 56), as = Array.from({ length: 217 }, (_, i) => (i * TAU) / 216);
  const lisse = (u) => { const q = Math.max(0, Math.min(1, u)); return q * q * (3 - 2 * q); };
  g.push(paroi(xs, as, (a, x) => { // a : 0 = +Y (tranche), pi/2 = +Z (face)
    const u = (x - b) / (e - b), T = u <= 0 ? R : R + (t - R) * Math.min(1, u * 1.12), w = R + (W - R) * lisse(u), c1 = Math.abs(Math.cos(a)), s1 = Math.abs(Math.sin(a));
    const plat = Math.min(T / Math.max(s1, 1e-3), w / Math.max(c1, 1e-3), (T + w - ch) / (c1 + s1)), k = 0.0035, q = Math.max(0, k - Math.abs(R - plat)) / k; // bord du sifflet adouci
    return Math.min(R, plat) - (u > 0 ? q * q * k * 0.25 * Math.min(1, u * 8) : 0);
  }, () => 0.0005, A));
  // œil : plat arrondi, lumière oblongue
  const s = new THREE.Shape(), tr = new THREE.Path(), rw = W - ch;
  s.moveTo(e, -rw); s.lineTo(o, -rw); s.absarc(o, 0, rw, -PI / 2, PI / 2, false); s.lineTo(e, rw); s.closePath();
  tr.moveTo(o - 0.012, 0.0115); tr.absarc(o - 0.012, 0, 0.0115, PI / 2, PI * 1.5, false); tr.lineTo(o + 0.007, -0.0115); tr.absarc(o + 0.007, 0, 0.0115, -PI / 2, PI / 2, false); tr.closePath(); s.holes.push(tr);
  const oeil = new THREE.ExtrudeGeometry(s, { depth: 2 * (t - ch), bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, -(t - ch));
  g.push(maille(oeil, A));
  // prise d'eau : bossage oblique et embout, vers -Y (à droite, planche debout), sortie vers le bas
  const p = tour([[0, 0], [0, 0.0185], [0.0555, 0.0185], [0.057, 0.017], [0.057, 0.0145], [0.059, 0.0135], [0.0835, 0.0135], [0.085, 0.0122], [0.085, 0.0095], [0.04, 0.0095], [0.04, 0]], A, { seg: 64 });
  p.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -(PI / 2 + 0.88)); p.position.set(h + 0.116, -0.024, 0); g.push(p);
  const T = new THREE.Group(); T.add(...g); T.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.42); // œil tourné vers la gauche, prise d'eau à droite et un peu vers l'avant
  return fondre(T);
}
/** Trousse de dimension du presse-étoupe (réduction, joint, rondelle, jonc), autour du nez du corps P100 (rayon 14,05 mm) : épaulement en x = F. */
function trousse(c, F, m) {
  const R = c.tige[0] + 0.0006, h = 0.0225, L = 0.0435, j = { ...c.JT, L }, rt = 0.01415, x0 = F - L;
  return fondre(perce([...maleBas(F, j), ...bordBas(F, R, 0.001), ...bordHaut(F + h, R, 0.0012)], [[x0, rt + 0.0008], [x0 + 0.0008, rt], [F + h - 0.0008, rt], [F + h, rt + 0.0008]], [trou(F + h * 0.5, PI * 0.35, 0.0035, R), trou(F + h * 0.5, PI * 1.35, 0.0035, R)], m, { seg: 96 }), filetBas(F, j, m),
    tube(x0 - 0.0016, x0 - 0.0001, 0.017, 0.0141, 'usine', { c: 0.0002 }), tube(x0 - 0.0034, x0 - 0.0018, 0.0165, 0.0131, 'ressort', { c: 0.0002 }));
}
/** Adaptateur dessiné entre l'émerillon Pro 18+ et la tige : six-pans, filet de tige, boîte conique pour le bout mâle de l'émerillon (P098). */
function adaptateurPro(c, F0, m) {
  const R = c.tige[0], L = R * 1.55, F1 = F0 + L, rf = 0.01735, sp = R * 1.78, Rb = c.JT.R - c.JT.prof, xb = F1 - 0.0345, a6 = angles(6, 0.0001, 0.5, 8), xh = F0 + L * 0.3;
  const hex = (a) => Math.min(R, sp / 2 / Math.cos((((a / TAU) * 6 + 0.5) % 1 - 0.5) * (TAU / 6)));
  return { L, o: fondre(creuxDe([...maleBas(F0, c.JT), ...bordBas(F0, R), [xh - 0.002, R], [xh, sp / 2]], [[F0 - c.JT.L, 0.0095], [xh, 0.0095]], m), filetBas(F0, c.JT, m),
    paroi([xh, xb, xb, F1 - 0.0025, F1 - 0.0025, F1], a6, (a, x) => (x > F1 - 0.001 ? Math.min(hex(a), sp / 2 * 0.98) : hex(a)), (a, x, i) => (i < 2 ? 0.0095 : rf - (F1 - x) / 32), m),
    filet(F1 - 0.031 + 0.002115, F1 - 0.0012, rf - 0.0014 - 0.0289 / 32, { pas: 0.00423, prof: 0.0013, cone: 1 / 32, interne: true })) };
}

// ------------------------------------------------------------------ assemblage d'une planche
const sousAss = (api, id, secours) => { try { const o = api.sub(id); return { o, a: o.userData.view?.anchors || {} }; } catch (e) { if (!/introuvable/.test(e.message)) throw e; return secours ? { o: secours(), a: {}, gabarit: true } : null; } };
const boite = (o) => new THREE.Box3().setFromObject(o);
/** Coupe d'un objet par des plans x = cste : pour chaque x, [rayon libre, rayon hors tout, points extérieurs, rayon du noyau]. noyau : ce qui est plus près de l'axe que ce rayon ne compte pas dans le rayon libre. */
export function jauge(o, xs, noyau = -1) {
  const res = xs.map(() => [Infinity, 0, [], 0]), rang = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]), tri = rang.map((i) => xs[i]), M = tri.length;
  const premier = (x) => { let a = 0, b = M; while (a < b) { const m = (a + b) >> 1; if (tri[m] < x) a = m + 1; else b = m; } return a; }; // première coupe au-delà de x
  o.updateMatrixWorld(true);
  o.traverse((q) => {
    if (!q.isMesh) return;
    const p = q.geometry.attributes.position, I = q.geometry.index?.array, n = I ? I.length : p.count, e = q.matrixWorld.elements, P = p.array, W = new Float64Array(p.count * 3);
    for (let i = 0, k = 0; i < p.count; i++, k += 3) {
      const x = P[k], y = P[k + 1], z = P[k + 2];
      W[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    for (let i = 0; i < n; i += 3) {
      const v = [(I ? I[i] : i) * 3, (I ? I[i + 1] : i + 1) * 3, (I ? I[i + 2] : i + 2) * 3];
      const lo = Math.min(W[v[0]], W[v[1]], W[v[2]]), hi = Math.max(W[v[0]], W[v[1]], W[v[2]]);
      if (hi - lo < 1e-9) continue;
      for (let m = premier(lo); m < M && tri[m] <= hi; m++) {
        const x = tri[m], s = [];
        for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((W[a] - x) * (W[b] - x) <= 0 && W[a] !== W[b]) { const t = (x - W[a]) / (W[b] - W[a]); s.push([W[a + 1] + (W[b + 1] - W[a + 1]) * t, W[a + 2] + (W[b + 2] - W[a + 2]) * t]); } }
        if (s.length < 2) continue;
        const [a, b] = s, dMax = Math.max(Math.hypot(...a), Math.hypot(...b)), d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = l ? Math.max(0, Math.min(1, -(a[0] * d[0] + a[1] * d[1]) / l)) : 0, r = res[rang[m]];
        const pres = Math.hypot(a[0] + d[0] * t, a[1] + d[1] * t);
        if (pres > noyau) r[0] = Math.min(r[0], pres); else r[3] = Math.max(r[3], dMax);
        for (const f of [a, b]) { const h = Math.hypot(...f); r[1] = Math.max(r[1], h); r[2].push([h, Math.atan2(f[1], f[0])]); }
      }
    }
  });
  return res;
}
/** Écart de la cassure au tour (même tracé que cassure()) ; dent : trois grandes dents, éclair : pas oblique. */
const ecartCassure = (R, genre) => { if (genre === 'dent') { const l = rupture(0, 1, { n: 3, h: R * 0.42 }).slice(0, 7); return (a) => { const u = ((a + 0.001) / (TAU + 0.002)) * 6, i = Math.min(5, Math.floor(u)); return l[i][0] + (l[i + 1][0] - l[i][0]) * (u - i); }; } const l = cassure(0, 1, R, genre); return (a) => { const u = (a / TAU) * 72, i = Math.min(71, Math.floor(u)); return l[i][0] + (l[i + 1][0] - l[i][0]) * (u - i); }; };
/**
 * Rompt un sous-assemblage long comme au dessin (P009 : deux traits de cassure par tronçon) : on enlève du milieu de ses plus longs
 * fûts de section constante de quoi le ramener à la longueur visée. Les pièces gardent leur diamètre et leurs bouts ; seul le milieu
 * d'un tube manque. Planches DiscovOre (P018, P034) : le repêcheur y est dessiné d'un seul tenant, donc les bouts se rejoignent sans cassure. À appeler avant repeindre ; o est construit le long de X, à sa place d'origine.
 */
function rompre(o, vise, genre) {
  o.updateMatrixWorld(true);
  const b = boite(o), L = b.max.x - b.min.x, pas = 0.004, uni = genre === 'dent', ecart = uni ? 0 : 0.022; if (L < vise * 1.12) return;
  const xs = Array.from({ length: Math.floor(L / pas) - 1 }, (_, i) => b.min.x + (i + 0.5) * pas), J1 = jauge(o, xs), sig = J1.map((q) => { const l = q[2].map((e) => e[0]).sort((u, v) => u - v), r = []; for (const h of l) if (!r.length || h - r[r.length - 1] > 0.0004) r.push(h); else r[r.length - 1] = h; return r; });
  const pareil = (u, v) => u.length === v.length && u.every((h, i) => Math.abs(h - v[i]) < 0.0002), futs = [];
  for (let i = 0, k = 0; i <= xs.length; i++) if (i === xs.length || !pareil(sig[i], sig[k])) { futs.push({ x0: xs[k], x1: xs[i - 1], l: xs[i - 1] - xs[k], sig: sig[k] }); k = i; }
  let reste = L - vise; const coupes = [], marge = (f) => f.sig[f.sig.length - 1] * 2.6 + 0.02, utiles = futs.filter((f) => f.sig.length && f.l > 0.12).sort((u, v) => v.l - u.l).slice(0, 3), dispo = utiles.reduce((t, f) => t + Math.max(0, f.l - 2 * marge(f)), 0);
  for (const f of utiles) { const q = Math.max(0, f.l - 2 * marge(f)), d = Math.min(q, (reste * q) / dispo); if (d > 0.04) coupes.push({ a: (f.x0 + f.x1 - d) / 2, b: (f.x0 + f.x1 + d) / 2, sig: f.sig }); }
  coupes.sort((u, v) => v.a - u.a); // du haut vers le bas : les abscisses du bas ne bougent pas
  const inv = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const c of coupes) {
    const R = c.sig[c.sig.length - 1], f = uni ? () => 0 : ecartCassure(R, genre), dx = c.b - c.a - ecart, sec = (p) => p[0] - f((Math.atan2(p[2], p[1]) + TAU) % TAU);
    let hote = null, rh = 0;
    o.traverse((q) => {
      if (!q.isMesh) return;
      const g0 = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry, P = g0.attributes.position, N = g0.attributes.normal, U = g0.attributes.aUsure, V = g0.attributes.uv, pos = [], nor = [], us = [], uv = [];
      inv.copy(q.matrixWorld).invert(); const nm = new THREE.Matrix3().getNormalMatrix(q.matrixWorld), nmi = new THREE.Matrix3().getNormalMatrix(inv);
      const emet = (poly, s) => { for (let i = 1; i + 1 < poly.length; i++) for (const e of [poly[0], poly[i], poly[i + 1]]) { v.set(e[0] - s, e[1], e[2]).applyMatrix4(inv); pos.push(v.x, v.y, v.z); v.set(e[3], e[4], e[5]).applyMatrix3(nmi).normalize(); nor.push(v.x, v.y, v.z); us.push(e[6], e[7], e[8], e[9]); uv.push(e[10], e[11]); } };
      const taille = (poly, x, sens) => { // garde sens * (sec - x) < 0
        const out = [], d = poly.map((e) => sens * (sec(e) - x));
        poly.forEach((e, i) => { const j = (i + 1) % poly.length, w = poly[j]; if (d[i] < 0) out.push(e); if (d[i] < 0 !== d[j] < 0) { let lo = 0, hi = 1; const mi = (t) => e.map((z, n) => z + (w[n] - z) * t); for (let n = 0; n < 16; n++) { const t = (lo + hi) / 2; if (sens * (sec(mi(t)) - x) < 0 === d[i] < 0) lo = t; else hi = t; } out.push(mi((lo + hi) / 2)); } });
        return out;
      };
      let coupe = false; const h = R * 0.6, m = q.matrixWorld.elements, X = (i) => m[0] * P.getX(i) + m[4] * P.getY(i) + m[8] * P.getZ(i) + m[12];
      const pousse = new THREE.Vector3(-dx, 0, 0).applyMatrix3(new THREE.Matrix3().setFromMatrix4(inv)); // recul des triangles du haut, dans le repère de la pièce
      const copier = (i, d) => { for (let k = i; k < i + 3; k++) { pos.push(P.getX(k) + d * pousse.x, P.getY(k) + d * pousse.y, P.getZ(k) + d * pousse.z); nor.push(N.getX(k), N.getY(k), N.getZ(k)); if (U) us.push(U.getX(k), U.getY(k), U.getZ(k), U.getW(k)); else us.push(1, 1, 1, 1); if (V) uv.push(V.getX(k), V.getY(k)); else uv.push(0, 0); } };
      for (let i = 0; i < P.count; i += 3) {
        { const x0 = X(i), x1 = X(i + 1), x2 = X(i + 2); if (Math.max(x0, x1, x2) < c.a - h) { copier(i, 0); continue; } if (Math.min(x0, x1, x2) > c.b + h) { copier(i, 1); continue; } }
        const poly = [0, 1, 2].map((k) => { v.fromBufferAttribute(P, i + k).applyMatrix4(q.matrixWorld); const e = [v.x, v.y, v.z]; v.fromBufferAttribute(N, i + k).applyMatrix3(nm).normalize(); return [...e, v.x, v.y, v.z, ...(U ? [U.getX(i + k), U.getY(i + k), U.getZ(i + k), U.getW(i + k)] : [1, 1, 1, 1]), ...(V ? [V.getX(i + k), V.getY(i + k)] : [0, 0])]; });
        const lo = Math.min(poly[0][0], poly[1][0], poly[2][0]), hi = Math.max(poly[0][0], poly[1][0], poly[2][0]);
        if (hi < c.a - h) { emet(poly, 0); continue; } if (lo > c.b + h) { emet(poly, dx); continue; }
        coupe = true; rh = Math.max(rh, ...poly.map((e) => Math.hypot(e[1], e[2])));
        const bas = taille(poly, c.a, 1), haut = taille(poly, c.b, -1); if (bas.length > 2) emet(bas, 0); if (haut.length > 2) emet(haut, dx);
      }
      const g = new THREE.BufferGeometry(); g.userData = { ...q.geometry.userData };
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('aUsure', new THREE.BufferAttribute(new Uint16Array(us.map((z) => Math.round(Math.max(0, Math.min(1, z)) * 65535))), 4, true));
      q.geometry = g; if (coupe && rh >= R - 0.0005 && !hote) hote = q;
    });
    // tranches de la cassure, posées dans la pièce qui porte le fût
    if (hote && !uni) {
      const pos = [], nor = [], r = [...c.sig]; if (r.length % 2) r.unshift(0);
      for (let k = 0; k < r.length; k += 2) for (const [x, s] of [[c.a, 1], [c.b - dx, -1]]) for (let i = 0; i < 96; i++) {
        const [a0, a1] = [(i * TAU) / 96, ((i + 1) * TAU) / 96], q = [[r[k], a0], [r[k + 1] - 0.00005, a0], [r[k + 1] - 0.00005, a1], [r[k], a1]].map(([h, a]) => new THREE.Vector3(x + f(a), h * Math.cos(a), h * Math.sin(a)));
        for (const t of s > 0 ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]]) { const n = q[t[1]].clone().sub(q[t[0]]).cross(q[t[2]].clone().sub(q[t[0]])); if (n.lengthSq() < 1e-20) continue; n.normalize(); for (const z of t) { pos.push(...q[z].toArray()); nor.push(n.x, n.y, n.z); } }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const t = fondre(maille(g, argent())); inv.copy(hote.parent.matrixWorld).invert(); t.applyMatrix4(inv); hote.parent.add(t); t.updateMatrixWorld(true);
    }
    o.updateMatrixWorld(true);
  }
}
/** Ajustement au modèle de la tête : filet du chapeau, haut des cliquets sortis, angle libre pour la languette, passage dans la bague. */
function ajuster(c, t, a, p) {
  const suite = (x0, x1, d) => Array.from({ length: Math.max(1, Math.round((x1 - x0) / d)) }, (_, i) => x0 + i * d), h = { ...c.JI };
  const xb = suite(0.0031, 0.045, 0.0017), jb = jauge(t.o, xb, c.int[0] * 0.55), r0 = Math.min(...jb.slice(0, 4).map((q) => q[0]));
  const lim = c.int[0] - 0.0018, re = jb.map((q) => q[1]);
  let m = 0; while (m < xb.length && re[m] < lim) m++;
  let k = 0; while (k < xb.length && jb[k][0] > r0 - 0.0004) k++;
  const noyau = Math.max(0, ...jb.slice(0, k).map((q) => q[3])), rh = Math.min(...jb.slice(0, k).map((q) => q[0])) - 0.00008;
  if (m > 3 && m < xb.length) { // chapeau à bout mâle : le tube intérieur (ou l'adaptateur) l'emboîte jusqu'à son épaulement
    h.male = true; h.L = xb[m]; while (h.L > 0.002 && jauge(t.o, [h.L])[0][1] > lim) h.L -= 0.0003;
    h.R = Math.max(...re.slice(0, m)) + 0.0001;
  } else if (r0 < c.int[0] - 0.0012 && rh - h.prof - noyau > 0.0016) { // boîte du chapeau : le bout du tube intérieur s'y loge
    h.R = rh; h.L = Math.min(c.JI.L, xb[k - 1] - 0.001); h.ok = true; h.noyau = noyau;
  } else { h.male = true; h.L = 0; h.R = c.int[1]; } // chapeau à face plate (Excore) : le tube s'appuie dessous, la soupape descend dedans
  const xl = suite(a.shoulder + 0.012, a.top, 0.002), jl = jauge(t.o, xl), sorti = xl.filter((x, i) => jl[i][1] > c.ext[1] + 0.0004 && Math.abs(x - a.latch) < 0.09);
  const out = { h, latchTop: sorti.length ? Math.max(...sorti) + 0.002 : a.latch + CORPS[p.serie] * 0.45, latchBas: sorti.length ? Math.min(...sorti) - 0.002 : a.latch - CORPS[p.serie] * 0.45, sorti: sorti.length };
  out.rLatch = Math.max(0, ...jl.filter((_, i) => sorti.includes(xl[i])).map((q) => q[1]));
  const occ = jl.filter((_, i) => xl[i] > out.latchTop - 0.03 && xl[i] < out.latchTop + 0.002).flatMap((q) => q[2]).filter((q) => q[0] > c.ext[1] - 0.0004).map((q) => q[1]);
  let best = [-1, PI * 0.75];
  for (let k = 0; k < 24; k++) { const b = (k * TAU) / 24, d = Math.min(PI, ...occ.map((q) => Math.abs(Math.atan2(Math.sin(b - q), Math.cos(b - q))))); if (d > best[0] + 0.05) best = [d, b]; }
  out.aTang = best[1]; out.dTang = best[0];
  // bague d'atterrissage : laisse passer tout ce qui est sous l'épaulement et porte sur lui ; portee : où l'épaulement la touche
  const sous = Math.max(...jauge(t.o, suite(0.002, a.shoulder - 0.0006, 0.003)).map((q) => q[1]).filter((r) => r < EPAULEMENT[p.serie] / 2 - 0.0004)), port = Math.max(...jauge(t.o, suite(a.shoulder + 0.0006, a.shoulder + 0.026, 0.0015)).map((q) => q[1]).filter((r) => r < c.ext[1]));
  out.sous = sous; out.port = port;
  if (sous < port - 0.0004) c.rBague = (sous + port) / 2;
  const xs = suite(a.shoulder - 0.006, a.shoulder + 0.026, 0.0003), js = jauge(t.o, xs), kp = js.findIndex((q) => q[1] > c.rBague);
  out.portee = kp < 0 ? a.shoulder : xs[kp];
  return out;
}

/** Teintes des planches d'ensemble : têtes, overshots et émerillons y sont argentés (P018, P076), même s'ils sont bruns ou jaunes à leur page. */
const argent = () => teinte('argentPlanche', 0xd6d7da, 0.8, 0.34, { grain: 0.16, sale: 0.6 });
const GARDE = /^(ressort|poli|filetHuile|bronze|matrice|fonte|argentPlanche)/, JAUNE = /^(jaune|raccordZingueJaune|zingueJaune)/, CAOUT = /^caoutchouc(?!Noir)/;
const jointGris = () => teinte('jointGris', 0x9b9da2, 0.3, 0.5, { sale: 0.5 });
/** Pièces d'un sous-assemblage aux teintes de la planche ; gris : ses joints et bagues de couleur y sont gris aussi (tout sauf Excore souterrain). */
const repeindre = (o, gris = false) => o.traverse((q) => {
  if (!q.isMesh) return;
  const f = (m) => ((m.map && m.name !== 'boitierGrave') || GARDE.test(m.name) ? m : m.name === 'cuivre' ? M('inox') : m.metalness >= 0.5 || JAUNE.test(m.name) ? argent() : gris && CAOUT.test(m.name) ? jointGris() : m.name === 'caoutchoucCitron' ? M('jauneJoint') : m);
  q.material = Array.isArray(q.material) ? q.material.map(f) : f(q.material);
  const g = q.geometry; // la matière des planches lit la distance aux arêtes
  if (!g.attributes.aUsure) g.setAttribute('aUsure', new THREE.BufferAttribute(new Uint16Array(g.attributes.position.count * 4).fill(65535), 4, true));
});

/**
 * Pose des pièces comme sur la page : des files parallèles, chaque file du bas (couronne) vers le haut. Tout est construit le long
 * de X ; portrait : la planche est redressée (X vers le haut), comme au catalogue. files : { voie, cale: 'bas' | 'haut' | 'centre'
 * ou repère à longer, pieces: [[repère, objet], …] }. L'éclaté écarte encore les pièces et les files.
 */
function planche(api, files, { portrait, jeu, marge }) {
  const lots = files.map((f) => ({ ...f, pieces: f.pieces.filter(([r, o]) => r && o).map(([ref, o]) => { o.updateMatrixWorld(true); return { ref, o, b: boite(o) }; }) })).filter((f) => f.pieces.length);
  const place = (g, mg) => {
    for (const f of lots) f.L = f.pieces.reduce((t, e) => t + e.b.max.x - e.b.min.x, 0) + g * (f.pieces.length - 1);
    const Lm = Math.max(...lots.map((f) => f.L)), ou = new Map(), voies = [...new Set(lots.map((f) => f.voie))].sort((a, b) => a - b), Y = {};
    let y = 0;
    voies.forEach((v, i) => {
      const e = lots.filter((f) => f.voie === v).flatMap((f) => f.pieces), h = Math.max(...e.map((q) => q.b.max.y)), b = Math.min(...e.map((q) => q.b.min.y));
      if (i) y -= mg + h;
      Y[v] = y; y += b;
    });
    for (const f of lots) {
      let x = f.cale === 'haut' ? Lm - f.L : f.cale === 'centre' ? (Lm - f.L) / 2 : 0;
      const v = ou.get(f.cale); if (v) x = v.c - f.L / 2;
      for (const e of f.pieces) { const l = e.b.max.x - e.b.min.x; ou.set(e.ref, { c: x + l / 2 }); e[g === jeu ? 'p0' : 'p1'] = [x - e.b.min.x, Y[f.voie], 0]; x += l + g; }
    }
  };
  place(jeu, marge); place(jeu * 3.2, marge * 1.7);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), portrait ? PI / 2 : 0), V = (a) => new THREE.Vector3(...a);
  for (const f of lots) for (const e of f.pieces) {
    const d = V(e.p1).sub(V(e.p0)).applyQuaternion(q);
    e.o.position.add(V(e.p0)).applyQuaternion(q); e.o.quaternion.premultiply(q);
    api.part(e.ref, e.o, [d.x, d.y, d.z]);
  }
  return lots.flatMap((f) => f.pieces.map((e) => e.o));
}

function carottier(p) {
  const vue = (api, { portrait = false } = {}) => {
    const c = cotes(p.serie, p.triple, p.style.hBague), r = p.reps, st = Object.fromEntries(Object.entries(p.style).map(([k, v]) => [k, typeof v === 'function' ? v() : v])), owl = !!p.long, grisJ = !(st.etiquette && r.sb), ext = [], int = [], fend = [], leve = [], over = [];
    // position du boîtier dans la couronne et logement de l'extracteur
    c.xBoitier = c.trou * 0.42 + 0.0085;
    { const x = c.xBoitier, R = c.int[0], ro = R - 0.0016, F = x + c.boitier, g1 = F - c.JI.L - 0.0045, L = c.boitier - c.JI.L - 0.0045 - 0.0018;
      const rmax = Math.min(ro, c.JI.R - 0.0002), rc1 = rmax - 0.0007;
      c.pos = { cone0: x + L * 0.2, cone1: g1 - 0.0018 - 0.0004, rc0: rc1 - Math.min(0.0016, (rc1 - c.carotte) * 0.42), rc1, g0: g1 - 0.0018, g1, rg: rmax }; }
    c.rBague = (CORPS[p.serie] + EPAULEMENT[p.serie]) / 4;
    // tête : épaulement sur la bague, bas du chapeau sur le haut du tube intérieur
    const t = sousAss(api, p.tete, () => fondre(barre(0, 0.44, CORPS[p.serie] / 2, 'acier'), barre(0.44, 0.46, EPAULEMENT[p.serie] / 2, 'acier'), barre(0.46, 0.9, CORPS[p.serie] / 2, 'acier')));
    const a = { shoulder: 0.44, latch: 0.62, top: 0.9, ...t.a }, j = ajuster(c, t, a, p), hLatch = j.latchTop;
    c.aTang = j.aTang; api.jauge?.(c, a, j);
    const F1c = c.xBoitier + c.boitier, Ltube = p.long ?? 0.42, F1i = F1c + Ltube, xT = F1i + (p.triple && p.reps.fenduAda ? c.triple : 0) - (j.h.male ? j.h.L : 0);
    // Le tube extérieur OWL (dessiné entier) a la longueur que lui donne la tête ; les tubes rompus, la longueur du dessin (5,5 diamètres).
    const F0 = c.couronne, Fa = F0 + c.alesoir, Lr = c.ext[0] * 11, Fo = owl ? xT + j.portee + c.JE.L : Fa + Lr, xe = Fo - j.portee - c.JE.L; // xe : origine de la tête posée dans ce train
    const Fv = Math.max(xe + hLatch + 0.0012 + c.JE.L, Fo + c.JE.L * 2.2), Fr = Fv + c.verrou, Ft = Fr + Lr, met = (file, ref, o) => { if (ref) file.push([ref, o]); return o; };
    // train extérieur, de la couronne à l'émerillon
    if (r.bit) met(ext, r.bit, couronne(c, { m: st.couronne, etiquette: st.etiquette }));
    met(ext, r.ales, alesoir(c, F0, Fa, { m: st.alesoir, genre: st.genreAles }));
    met(ext, r.stab, stabilisateur(c, Fa - c.JE.L - c.stab - 0.0002, st.stab));
    met(ext, r.ext, tubeExterieur(c, Fa, Fo, { m: st.tubeExt, genre: owl ? null : st.cassure, xc: Fa + (Fo - Fa) * 0.5 }));
    met(ext, r.bague, bagueAtterrissage(c, Fo - c.JE.L, st.bague));
    met(ext, r.adapt, adaptation(c, Fo, Fv, xe + j.latchBas - 0.012, { m: st.adapt, rLatch: j.rLatch }));
    met(ext, r.verrou, verrouillage(c, Fv, Fr, { m: st.verrou, genre: st.genreVerrou, languette: st.languette }));
    if (r.tige) met(ext, r.tige, tigeRompue(c, Fr, Ft, { m: st.tige, genre: st.cassure }));
    // émerillon et son adaptateur, vissés l'un sur l'autre dans l'ordre du dessin
    if (r.ws) {
      if (r.sb && !st.etiquette) met(ext, r.ws, adaptateurPro(c, 0, st.adaptateur).o); // dessiné sur les planches DiscovOre seulement
      if (r.wsa) met(ext, r.wsa, adaptateurTige(c, 0, c.tige[0] * 2.0, JR[p.filetWS], { m: st.adaptateur }));
      if (r.hp && !st.etiquette) met(ext, r.ws, emerillonPlanche(JR[p.filetWS]));
      else { const w = sousAss(api, p.ws, () => fondre(tube(0, 0.16, 0.045, 0.02, 'usine'))); repeindre(w.o, grisJ); if (p.ws === 'P056') { w.o.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.9); } met(ext, r.ws, w.o); } // P009 : coude à gauche, anse de trois quarts
    }
    // train intérieur
    met(int, r.boitier, boitier(c, c.xBoitier, st.boitier));
    met(int, r.extr, extracteur(c, st.extr, st.crans));
    met(int, r.arret, arretoir(c, st.arret));
    met(int, r.int, tubeInterieur(c, F1c, F1i, { m: st.tubeInt, genre: owl ? null : st.cassure, xc: F1c + Ltube * 0.5, h: r.fendu ? c.JI : j.h }));
    if (r.fendu) {
      const x1 = F1i + 0.002, ps = piston(c, x1);
      met(fend, r.fendu, tubeFendu(c, x1 - (F1i - F1c), x1, { m: st.tubeInt, genre: st.cassure, xc: x1 - (F1i - F1c) / 2 }));
      met(int, r.piston, ps.corps); met(int, r.joint, ps.tore); met(int, r.bouchon, ps.bouchon);
      met(int, r.fenduAda, adaptateurTriple(c, F1i, xT, argent(), j.h));
    }
    // goupille de sûreté de la tête DiscovOre : à gauche de son trou, pointe vers la tête, comme sur le dessin
    if (p.goupille) for (const q of t.o.userData.parts || []) if (q.userData.partRef === p.goupille) { q.position.y += CORPS[p.serie] / 2 + 0.034; q.userData.basePos?.copy(q.position); }
    if (!owl) repeindre(t.o, grisJ);
    met(int, r.tete, t.o);
    // outils : bouchon de levage ou presse-étoupe, outil de chargement, repêcheur
    if (r.hp) {
      met(leve, r.hpa, adaptateurTige(c, 0, c.tige[0] * 2.0, JR.NW, { m: st.adaptateur }));
      met(leve, r.hp, bouchonLevage(st.cassure));
    }
    if (r.sb) {
      const w = sousAss(api, 'P100', () => fondre(barre(-0.009, 0.25, 0.014, 'usine')));
      // la trousse de dimension (repères 10 à 14 de la P100) est ici une ligne à part, à la taille de la tige
      if (w.o.userData.parts) { const ote = w.o.userData.parts.filter((q) => +q.userData.partRef >= 10); w.o.userData.parts = w.o.userData.parts.filter((q) => !ote.includes(q)); w.o.remove(...ote); }
      repeindre(w.o, grisJ);
      met(leve, r.dk, trousse(c, 0, st.adaptateur)); met(leve, r.sb, w.o);
    }
    if (r.charge) { const w = sousAss(api, p.charge, () => fondre(barre(0, 0.3, 0.03, 'acier'))); w.o.quaternion.premultiply(new THREE.Quaternion(0, 0, 1, 0)); w.o.position.applyAxisAngle(new THREE.Vector3(0, 0, 1), PI); int.unshift([r.charge, w.o]); } // cloche vers le bas, comme sur la P064
    if (r.over) {
      const w = sousAss(api, p.over, () => fondre(barre(0, 0.9, CORPS[p.serie] / 2, 'acier'))), sauf = OVER[p.over] || {}, P = w.o.userData.parts;
      if (P) {
        const ote = P.filter((q) => q.userData.partRef === sauf.ote); // adaptateur de série P, non dessiné sur les planches N et H
        w.o.userData.parts = P.filter((q) => !ote.includes(q)); w.o.remove(...ote);
        for (const q of w.o.userData.parts) if (q.userData.partRef === sauf.outil) outilEngage(q, CORPS[p.serie] / 2, w.a.mouth || 0); else repeindre(q, grisJ);
      } else repeindre(w.o, grisJ);
      if (r.hp) rompre(w.o, (boite(t.o).max.x - boite(t.o).min.x) * 1.04, st.cassure);
      met(over, r.over, w.o);
    }
    const D = c.ext[0] * 2, files = owl
      ? [{ voie: 0, cale: 'centre', pieces: int }, { voie: 1, cale: 'centre', pieces: ext }]
      : [{ voie: 0, cale: 'bas', pieces: ext }, { voie: 1, cale: 'haut', pieces: leve }, { voie: 1, cale: r.int, pieces: fend }, { voie: 2, cale: 'bas', pieces: int }, { voie: 3, cale: 'haut', pieces: over }];
    files.sort((a, b) => (a.cale === r.int) - (b.cale === r.int)); // la file qui longe un repère se pose en dernier
    const objets = planche(api, files, { portrait, jeu: D * 0.36, marge: owl ? D * 1.5 : D * 0.6 });
    // coupe du site exactement dans l'axe (raccords latéraux des émerillons : boîte pas toujours centrée)
    const z = objets.reduce((q, o) => q.union(boite(o)), new THREE.Box3());
    return { view: { dir: [0.1, 0.36, 1], section: { axis: 'z', pos: +(-z.min.z / (z.max.z - z.min.z)).toFixed(4) } } };
  };
  vue.responsive = true;
  return vue;
}
/** Overshots Arrow : repère de l'adaptateur P à retirer (planches N et H) et repère de l'outil de déblocage. */
const OVER = { P016: { outil: '21' }, P030: { ote: '23', outil: '22' }, P047: { ote: '23', outil: '22' }, P051: { outil: '22' } };
/** Outil de déblocage engagé en travers du corps, sa poignée à gauche et un peu plus bas, comme sur la P018. */
function outilEngage(q, R) {
  q.updateMatrixWorld(true);
  const b = boite(q), y = (b.min.y + b.max.y) / 2, z = (b.min.z + b.max.z) / 2, g = new THREE.Vector3(-b.min.x, -y, -z); // pointe ramenée à l'origine
  const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), PI / 2 + 0.22);
  q.position.add(g).applyQuaternion(rot).add(new THREE.Vector3(0.17, R * 0.15, 0)); q.quaternion.premultiply(rot);
  q.userData.basePos?.copy(q.position);
}

// ------------------------------------------------------------------ styles des planches
const gris = () => teinte('grisPlanche', 0x77797f, 0.78, 0.36), sombre = () => teinte('sombrePlanche', 0x5f6164, 0.76, 0.38); // tubes DiscovOre (P018) et Excore (P009)
const DISCO = { hBague: 0.38, cassure: 'dent', couronne: gris, alesoir: gris, genreAles: 'uni', stab: argent, bague: argent, tubeExt: gris, adapt: gris, verrou: gris, genreVerrou: 'pleine', languette: true, tige: gris, adaptateur: gris, boitier: argent, extr: argent, arret: argent, tubeInt: gris, crans: null };
const DISCO_U = { ...DISCO, genreVerrou: 'cannelee', languette: false };
const EXCORE = { hBague: 0.42, cassure: 'eclair', etiquette: true, couronne: sombre, alesoir: sombre, genreAles: 'stries', stab: argent, bague: argent, tubeExt: sombre, adapt: sombre, verrou: sombre, genreVerrou: 'lignes', languette: true, tige: sombre, adaptateur: sombre, boitier: argent, extr: argent, arret: argent, tubeInt: sombre, crans: 'fin' };
const EXCORE_U = { ...EXCORE, genreAles: 'spires', genreVerrou: 'cannelee', languette: false, adaptateur: argent };
const OWL = { hBague: 0.5, cassure: 'dent', alesoir: noirMat, genreAles: 'uni', stab: laitonBague, bague: noirOWL, tubeExt: tubeGris, adapt: noirMat, verrou: corpsGris, genreVerrou: 'carbure', languette: true, boitier: noirOWL, extr: noirOWL, arret: argent, tubeInt: tubeGris, crans: 'large' };
// repères par famille de planches
const R_DISCO = (triple) => ({ bit: 'Bit', ales: 'Rshell', ext: '4', bague: '3', adapt: '2', verrou: '1', tige: 'Rod', tete: 'B', over: 'C', int: '5', ws: 'WS', wsa: 'WSA', hp: 'HP', hpa: 'HPA', ...(triple ? { stab: '11', fendu: '6', fenduAda: '7', bouchon: '8', piston: '9', joint: '10', arret: '12', extr: '13', boitier: '14' } : { stab: '6', arret: '7', extr: '8', boitier: '9' }) });
const R_DISCO_U = { bit: 'Bit', ales: 'Rshell', stab: '6', ext: '4', bague: '3', adapt: '2', verrou: '1', tige: 'Rod', tete: 'B', over: 'C', charge: 'D', int: '5', arret: '7', extr: '8', boitier: '9', ws: 'WS', sb: 'SB', dk: 'DK' };
const R_EXCORE = (triple) => ({ bit: 'Bit', ales: 'Rshell', ext: '11', bague: '10', adapt: '9', verrou: '8', tige: '7', tete: '1', over: '2', ws: '3', wsa: '4', hp: '5', hpa: '6', int: '12', ...(triple ? { fendu: '13', fenduAda: '14', bouchon: '15', piston: '16', joint: '16A', arret: '17', extr: '18', boitier: '19', stab: '20' } : { stab: '13', arret: '14', extr: '15', boitier: '16' }) });
const R_EXCORE_U = { bit: 'Bit', ales: 'Rshell', stab: '12', ext: '10', bague: '9', adapt: '8', verrou: '7', tige: '6', tete: '1', over: '2', ws: '3', sb: '4', dk: '5', int: '11', arret: '13', extr: '14', boitier: '15' };
const R_OWL = { ales: 'Rshell', stab: '10', ext: '9', bague: '8', adapt: '7', verrou: '6', tete: '1', int: '2', arret: '3', extr: '4', boitier: '5' };

const disco = (serie, triple, tete, over, ws, filetWS) => carottier({ serie, triple, reps: R_DISCO(triple), style: DISCO, tete, over, ws, filetWS, goupille: { B: '24', N: '26', H: '26' }[serie] });
const discoU = (serie, tete, over, charge) => carottier({ serie, reps: R_DISCO_U, style: DISCO_U, tete, over, ws: 'P098', charge, goupille: serie === 'B' ? '27' : null });
const excore = (serie, triple, tete, over, ws, filetWS) => carottier({ serie, triple, reps: R_EXCORE(triple), style: EXCORE, tete, over, ws, filetWS });
const excoreU = (serie, tete, over) => carottier({ serie, reps: R_EXCORE_U, style: EXCORE_U, tete, over, ws: 'P098' });
const owl = (serie, tete) => carottier({ serie, reps: R_OWL, style: OWL, tete, long: 1.5 });

export default {
  P006: disco('B', false, 'P007', 'P016', 'P056', 'AW'),
  P009: excore('B', false, 'P010', 'P017', 'P056', 'AW'),
  P012: owl('B', 'P013'),
  P014: owl('B', 'P015'),
  P018: disco('N', true, 'P019', 'P030', 'P056', 'AW'),
  P021: excore('N', true, 'P022', 'P032', 'P058', 'BW'),
  P024: owl('N', 'P025'),
  P026: owl('N', 'P027'),
  P034: disco('H', true, 'P035', 'P047', 'P058', 'BW'),
  P038: excore('H', true, 'P039', 'P048', 'P058', 'BW'),
  P041: owl('H', 'P042'),
  P043: owl('H', 'P044'),
  P049: disco('P', true, 'P050', 'P051', 'P058', 'BW'),
  P064: discoU('B', 'P065', 'P070', 'P094'),
  P067: excoreU('B', 'P068', 'P069'),
  P073: discoU('N', 'P074', 'P079', 'P094-NH'),
  P076: excoreU('N', 'P077', 'P080'),
  P082: discoU('H', 'P083', 'P089', 'P094-NH'),
  P085: excoreU('H', 'P086', 'P088'),
};
