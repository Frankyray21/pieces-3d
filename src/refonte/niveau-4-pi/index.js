// Niveau à bulle de 4 pi (48 po), profilé caisson, refait à neuf par Opus 5.6 d'après la page de cotes du dossier et les
// données publiées. Ni photo ni plan : ce qui est publié et ce qui est supposé est séparé dans RELEVE.md.
// Repère (mm) : x le long du niveau (0 au milieu), y vers le haut (0 sous la face de mesure), z en travers.
import * as THREE from 'three';
import { MM, peau, matiere, rond } from '../_niveaux/forme.js';
import { sale } from '../_niveaux/surface.js';

const L = 1219.2, H = 60, B = 30, EMB = 25, LP = L - 2 * EMB;
const FLANC = 2, SEMELLE = 2.5, AME = 1.5;
const APLOMB = L / 2 - 87;
/** Fenêtres traversantes : centre, longueur, hauteur, rayon des coins. */
const FEN = [
  { x: -APLOMB, l: 46, h: 40, r: 6 }, { x: -300, l: 120, h: 32, r: 16 }, { x: 0, l: 96, h: 34, r: 6 },
  { x: 300, l: 120, h: 32, r: 16 }, { x: APLOMB, l: 46, h: 40, r: 6 },
];

// ------------------------------------------------------------------ matières
/** Distance (mm) au bord de la fenêtre la plus proche, dans le repère du flanc. */
const FENETRES = `float nX = abs( M.x );
  float fen = min( nArr( vec2( nX, M.y ), vec2( 48.0, 17.0 ), 6.0 ), min( nArr( vec2( nX - 300.0, M.y ), vec2( 60.0, 16.0 ), 16.0 ), nArr( vec2( nX - ${APLOMB.toFixed(1)}, M.y ), vec2( 23.0, 20.0 ), 6.0 ) ) );`;
const JAUNE = { color: 0xf3c00e, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.3, emissive: 0x3a2500, emissiveIntensity: 0.5 };
const CUITE = { dessus: 0.2, creux: 0.8, usure: 0.16, rayures: 1.5, relief: 0.05, grains: 1.9, teinte: 0.07, rugosite: 0.3, fond: 0xa9abab, metal: 1 };
// Poudre cuite : crasse au pied des cadres et contre les embouts, coups le long des arêtes, rayures près des poignées.
const poudre = () => sale('niveau-jaune', JAUNE, { ...CUITE, champ: `${FENETRES}
  creux = exp( - max( fen - 2.5, 0.0 ) / 0.45 ) + 0.22 * exp( - max( fen - 2.5, 0.0 ) / 4.0 ) + 0.8 * exp( - ( ${(LP / 2).toFixed(1)} - nX ) / 0.9 );
  raie = 1.0 + 0.8 * exp( - max( fen, 0.0 ) / 14.0 );` });
const poudreAngle = () => sale('niveau-jaune-angle', JAUNE, { ...CUITE, champ: `bord = min( M.y, ${H.toFixed(1)} - M.y );
  creux = exp( - ( ${(LP / 2).toFixed(1)} - abs( M.x ) ) / 1.1 );` });
const alu = () => matiere('niveau-alu', { color: 0xc9cbcb, metalness: 0.9, roughness: 0.4 }, 'machined', { fine: 0.02, wave: 0, fs: 14, stretch: 6, tint: 0.03, rough: 0.07, cs: 3, env: 1.3 });
// Face de mesure : traits en arc laissés par la fraise (rayon de 45 mm, avance de 0,55 mm), usure de pose en long.
const fraise = () => sale('niveau-fraise', { color: 0xc4c6c6, metalness: 0.92, roughness: 0.4 }, {
  dessus: 0.06, creux: 0.8, rayures: 1, relief: 0, grains: 3, teinte: 0.03, rugosite: 0.05,
  champ: `creux = exp( - ( ${(LP / 2).toFixed(1)} - abs( M.x ) ) / 1.1 );
  { float t = ( M.x + sqrt( 2025.0 - M.z * M.z ) ) / 0.55, v1 = nVu( 1.8, px ), v2 = nVu( 0.28, px );
    float a = floor( t ), f = fract( t ), h = nH( vec3( a, 2.0, 4.0 ) ) - 0.5, l = nB( vec3( t * 0.17, 3.0, 5.0 ) ) - 0.5;
    float pente = ( f < 0.8 ? - 0.35 : 1.4 ) * ( 0.7 + h );
    sDelta += vSurfM * vec3( pente * 0.075 * v1 + l * 0.05 * v2, 0.0, - pente * 0.075 * v1 * M.z / 45.0 );
    diffuseColor.rgb *= 1.0 + 0.09 * h * v1 + 0.07 * l * v2;
    roughnessFactor += 0.09 * ( 1.0 - v1 ) + 0.1 * l * v2;
    // Pose et glissement : traits fins en long, par paquets.
    float g = nB( vec3( M.x * 0.02, M.z * 7.0, 1.0 ) ), q = nB( vec3( M.x * 0.011, M.z * 0.35, 9.0 ) );
    float s = smoothstep( 0.74, 0.9, g ) * smoothstep( 0.45, 0.75, q ) * nVu( 3.5, px );
    diffuseColor.rgb *= 1.0 - 0.2 * s; roughnessFactor -= 0.1 * s; }` }, 1.35);
const cadre = `creux = exp( - max( abs( M.z ) - 15.0, 0.0 ) / 0.25 ) * step( 14.9, abs( M.z ) ); bord = 0.9 - min( 0.9, abs( abs( M.z ) - 15.0 ) ) + 0.12;`;
const plastique = () => sale('niveau-plastique', { color: 0x26272a, roughness: 0.52 }, { champ: cadre, dessus: 0.32, creux: 0.8, relief: 0.09, grains: 2.2, teinte: 0.15, rayures: 0.6 });
const caoutchouc = () => sale('niveau-caoutchouc', { color: 0x222225, roughness: 0.8, specularIntensity: 0.55 }, { champ: `${cadre} poli = smoothstep( 14.0, 10.0, abs( M.z ) ) * 0.4;`, dessus: 0.36, creux: 0.8, relief: 0.16, grains: 1.7, teinte: 0.2, rayures: 0.35 });
const gommeEmbout = () => sale('niveau-embout', { color: 0x242427, roughness: 0.8, specularIntensity: 0.6 }, {
  champ: `float nE = abs( M.x ) - ${(LP / 2).toFixed(1)};
  creux = exp( - abs( nE - 2.9 ) / 0.35 ) + exp( - max( nE, 0.0 ) / 0.25 ); poli = smoothstep( 20.0, 24.0, nE ) * 0.8; raie = 1.0 + smoothstep( 16.0, 23.0, nE );`,
  dessus: 0.34, creux: 0.9, relief: 0.17, grains: 1.6, teinte: 0.22, rayures: 0.6 });
const simple = (nom, o) => () => (simple.c ||= {})[nom] || (simple.c[nom] = Object.assign(new THREE.MeshPhysicalMaterial(o), { name: nom }));
const acrylique = simple('niveau-acrylique', { color: 0xeaf4f2, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03 });
/** Liquide vu à travers le tube : clair au milieu, vert profond au bord, foyer de lumière en bas ; la bulle est un vide clair
 *  cerné d'un ménisque sombre, plus épais à ses deux bouts. */
const liquide = (debout) => {
  const bulle = debout ? 'float k = ( 9.6 - M.x ) / 1.0 + 0.045 * dot( M.yz, M.yz ); k = 1.0 + k * 0.28; float bout = 1.0;'
    : 'float nPhi = atan( M.z, M.y ), kx = M.x / 7.1, kp = nPhi / 1.02; float k = sqrt( kx * kx + kp * kp ); float bout = abs( kx ) / max( k, 0.01 );';
  return sale(`niveau-liquide-${debout ? 'debout' : 'long'}`, { color: 0xffffff, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }, {
    dessus: 0, creux: 0, rayures: 0, relief: 0, teinte: 0, rugosite: 0,
    apres: `vec3 nN = normalize( vSurfM * sN ); float f = abs( dot( nN, normalize( vViewPosition ) ) );
    vec3 liq = mix( vec3( 0.13, 0.27, 0.004 ), vec3( 0.55, 0.80, 0.03 ), smoothstep( 0.1, 1.0, f ) );
    liq += vec3( 0.28, 0.24, 0.05 ) * smoothstep( 0.35, 0.9, - haut ) * f;
    ${bulle}
    float ep = 0.07 + 0.13 * bout * bout, w = max( fwidth( k ), 0.015 );
    float dans = 1.0 - smoothstep( 1.0 - w, 1.0 + w, k ), men = dans * smoothstep( 1.0 - ep - w, 1.0 - ep * 0.45, k );
    vec3 vide = mix( vec3( 0.66, 0.84, 0.30 ), vec3( 0.90, 0.97, 0.72 ), smoothstep( 0.9, 0.2, k ) );
    vide += 0.12 * ( 1.0 - smoothstep( 0.0, 0.10, abs( k - ( 1.0 - ep - 0.08 ) ) ) );
    liq = mix( mix( liq, vide, dans ), vec3( 0.05, 0.11, 0.004 ), men * 0.92 );
    diffuseColor.rgb = liq; totalEmissiveRadiance += liq * 0.4;` });
};
const trait = simple('niveau-trait', { color: 0x141516, roughness: 0.5, metalness: 0.3 });

/** Contour d'un rectangle arrondi, sens direct ; n points par coin. */
function arrondi(l, h, r, n = 10) {
  const p = [];
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
    for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; p.push([sx * (l / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); }
  });
  return p;
}
const m = (pts) => pts.map(([a, b]) => [a * MM, b * MM]);

const RA = 1.6, YA = 1.4;                           // arrondi d'extrusion des arêtes, entamé de 0,2 mm par la fraise
function profile(S) {
  const g = S.group(), y0 = 1.7;
  const trous = FEN.map((f) => m(arrondi(f.l, f.h, f.r, 14).map(([x, y]) => [x + f.x, y])));
  const h = H / 2 - y0, rect = m([[-LP / 2, -h], [LP / 2, -h], [LP / 2, h], [-LP / 2, h]]);
  for (const s of [-1, 1]) {
    const f = S.extrude(rect, FLANC * MM, poudre(), { holes: trous, bevel: 0 });
    f.position.set(0, H / 2 * MM, s * (B - FLANC) / 2 * MM); g.add(f);
  }
  // Arêtes : l'arrondi peint file jusqu'à la face de mesure, que la fraise a mise à nu d'un trait net.
  const e = B / 2, i = e - FLANC, a0 = Math.asin(YA / RA), zf = e - RA + RA * Math.cos(a0);
  const angle = [...Array.from({ length: 11 }, (_, k) => { const a = a0 * (1 - k / 10); return [e - RA + RA * Math.cos(a), YA - RA * Math.sin(a)]; }), [e, y0], [i, y0], [i, SEMELLE - 0.9]];
  const sem = [[-zf, 0], [zf, 0], [i, SEMELLE - 0.9], [i, SEMELLE], [-i, SEMELLE], [-i, SEMELLE - 0.9]];
  for (const haut of [false, true]) {
    const tire = (c, mat, a) => { const an = [-LP / 2, LP / 2].map((x) => c.map(([z, y]) => [x, haut ? H - y : y, z])); g.add(new THREE.Mesh(peau(an, { angle: a, inverse: !haut }), mat)); };
    tire(sem, fraise(), 0.3);
    tire(angle, poudreAngle(), 0.5);
    tire(angle.map(([z, y]) => [-z, y]).reverse(), poudreAngle(), 0.5);
  }
  // Âme centrale, coupée au droit des fenêtres.
  let x = -LP / 2;
  for (const f of [...FEN, { x: LP / 2 + 23, l: 46 }]) {
    const fin = f.x - f.l / 2;
    g.add(S.box((fin - x) * MM, AME * MM, 2 * i * MM, alu(), { pos: [(x + fin) / 2 * MM, H / 2 * MM, 0] }));
    x = f.x + f.l / 2;
  }
  return g;
}

/** Manchon de plastique d'une fenêtre : paroi de 2 mm, rebords de 2,5 mm sur les deux flancs, bords doux. */
function manchon(f, mat, saillie = 0.8) {
  const z = B / 2, t = z + saillie;
  const demi = [[-2, z - 1.6], [-1.85, z - 0.5], [-1.4, t - 0.25], [-0.6, t], [1.6, t], [2.25, t - 0.2], [2.5, z + 0.02], [0, z + 0.02]];
  const coupe = [...demi, ...demi.slice().reverse().map(([n, q]) => [n, -q])];
  const c = arrondi(f.l, f.h, f.r, 14), ann = c.map((p, i) => {
    const q = Math.floor(i / 15), a = (q + (i % 15) / 14) * Math.PI / 2;
    return coupe.map(([n, w]) => [p[0] + Math.cos(a) * n, H / 2 + p[1] + Math.sin(a) * n, w]);
  });
  ann.push(ann[0]);
  return new THREE.Mesh(peau(ann, { bouts: false, angle: 0.9 }), mat);
}

/** Fiole d'axe x, centrée à l'origine : tube d'acrylique Ø 13, liquide en tonneau, deux traits de lecture à ±8,5 mm. */
function fiole(S, long, debout) {
  const g = S.group(), n = 16, R = (x) => 5.25 + 0.25 * (1 - (2 * x / long) ** 2);
  const tour = (pts, mat) => { const o = S.lathe(pts.map(([r, x]) => [r * MM, x * MM]), mat, { axis: 'x', seg: 40 }); g.add(o); return o; };
  const d = long / 2;
  const profil = [[1, -d + 1.5], [4.6, -d + 1.5], [5, -d + 1.7], ...Array.from({ length: n + 1 }, (_, i) => { const x = -d + 2 + (long - 4) * i / n; return [R(x), x]; }), [5, d - 1.7], [4.6, d - 1.5], [1, d - 1.5]];
  g.add(new THREE.Mesh(peau(profil.map(([r, x]) => rond(r, 48).map(([y, z]) => [x, y, z])), { angle: 0.6 }), liquide(debout)));
  for (const s of [-1, 1]) tour([[5.5, s * 8.5 - 0.3], [5.72, s * 8.5 - 0.3], [5.72, s * 8.5 + 0.3], [5.5, s * 8.5 + 0.3]], trait());
  // Bouchons collés aux bouts du tube.
  for (const s of [-1, 1]) tour(s < 0 ? [[0, -d], [6.2, -d], [6.2, -d + 1.5], [0, -d + 1.5]] : [[0, d - 1.5], [6.2, d - 1.5], [6.2, d], [0, d]], acrylique());
  tour([[5.8, -d], [6.5, -d], [6.5, d], [5.8, d]], acrylique());
  return g;
}

/** Bloc de fiole : manchon noir, plaque d'acrylique clair de 6 mm au milieu, fiole. */
function bloc(S, f, debout) {
  const g = S.group(manchon({ ...f, x: 0 }, plastique()));
  const pl = S.extrude(m(arrondi(f.l - 4, f.h - 4, f.r - 2, 8)), 6 * MM, acrylique(), { bevel: 0.4 * MM });
  pl.position.y = H / 2 * MM; g.add(pl);
  const v = fiole(S, debout ? 35 : 50, debout);
  v.position.y = H / 2 * MM; if (debout) v.rotation.z = Math.PI / 2;
  g.add(v); g.position.x = f.x * MM;
  return g;
}

/** Embout creux de caoutchouc : lèvre contre le profilé, gorge, corps à coins et bout arrondis ; cavité de 22 mm. */
function embout(s) {
  const h = H - 1, b = B + 2, an = [], RC = 2.8;
  const anneau = (x, e, r) => { an.push(arrondi(b - 2 * e, h - 2 * e, Math.max(0.4, r - e), 8).map(([z, y]) => [s * (LP / 2 + x), H / 2 + y, z])); };
  anneau(22, 3.4, 3.4); anneau(21.4, 3, 3.4); anneau(0.6, 3, 3.4); anneau(0.1, 2.6, 3.4);
  anneau(0.1, 0.45, RC); anneau(0.2, 0.1, RC); anneau(0.55, -0.1, RC); anneau(1.8, -0.1, RC); anneau(2.2, 0.05, RC); anneau(2.5, 0.45, RC); anneau(3.2, 0.5, RC); anneau(3.6, 0.15, RC); anneau(4.1, 0, RC);
  anneau(EMB - 3.4, 0, RC);
  for (let i = 1; i <= 9; i++) { const a = i / 9 * Math.PI / 2; anneau(EMB - 3.4 + 3.4 * Math.sin(a), 3.4 * (1 - Math.cos(a)), RC + 3.4 * (1 - Math.cos(a))); }
  return new THREE.Mesh(peau(an, { angle: 0.7, inverse: s > 0 }), gommeEmbout());
}

export function P01(api) {
  const S = api.S;
  api.part('1', profile(S), null);
  api.part('2', bloc(S, FEN[2], false), [0, 0.09, 0]);
  api.part('3', bloc(S, FEN[0], true), [0, 0.09, 0]);
  api.part('3', bloc(S, FEN[4], true), [0, 0.09, 0], { noLabel: true });
  [FEN[1], FEN[3]].forEach((f, i) => {
    const o = manchon(f, caoutchouc()); o.position.x = f.x * MM;
    api.part('4', o, [0, 0, 0.09], { noLabel: i > 0 });
  });
  [-1, 1].forEach((s, i) => api.part('5', embout(s), [s * 0.08, 0, 0], { noLabel: i > 0 }));
  return { view: { dir: [-0.35, 0.45, 1], section: { axis: 'x', pos: 0.42 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'Page de cotes du dossier (aucune photo) ; données publiées du niveau Stabila 196-2 de 48 po ; forme des fioles, des fenêtres et des embouts supposée' };
