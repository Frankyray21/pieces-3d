// Niveau à bulle de 4 pi (48 po), profilé caisson, refait à neuf par Opus 5.6 d'après la page de cotes du dossier et les
// données publiées. Ni photo ni plan : ce qui est publié et ce qui est supposé est séparé dans RELEVE.md.
// Repère (mm) : x le long du niveau (0 au milieu), y vers le haut (0 sous la face de mesure), z en travers.
import * as THREE from 'three';
import { MM, peau, matiere, rond } from '../_niveaux/forme.js';
import { sale } from '../_niveaux/surface.js';
import { jaune, fraise, plastique, caoutchouc, embouts, plaque, tube } from './matiere.js';

const L = 1219.2, H = 60, B = 30, EMB = 25, LP = L - 2 * EMB;
const FLANC = 2, SEMELLE = 2.5, AME = 1.5;
const APLOMB = L / 2 - 87;
/** Fenêtres traversantes : centre, longueur, hauteur, rayon des coins. */
const FEN = [
  { x: -APLOMB, l: 46, h: 40, r: 6 }, { x: -300, l: 120, h: 32, r: 16 }, { x: 0, l: 96, h: 34, r: 6 },
  { x: 300, l: 120, h: 32, r: 16 }, { x: APLOMB, l: 46, h: 40, r: 6 },
];

// ------------------------------------------------------------------ matières (voir matiere.js)
const alu = () => matiere('niveau-alu', { color: 0xc9cbcb, metalness: 0.9, roughness: 0.4 }, 'machined', { fine: 0.02, wave: 0, fs: 14, stretch: 6, tint: 0.03, rough: 0.07, cs: 3, env: 1.3 });
const simple = (nom, o) => () => (simple.c ||= {})[nom] || (simple.c[nom] = Object.assign(new THREE.MeshPhysicalMaterial(o), { name: nom }));
const CLAIR = { dessus: 0, creux: 0, rayures: 0, relief: 0, teinte: 0, rugosite: 0 };
const FACE = 'float f = abs( dot( normalize( vSurfM * sN ), normalize( vViewPosition ) ) );';
/** Liquide teinté, transparent : jaune-vert clair au milieu où l'on voit au travers, dense au bord où l'épaisseur augmente. */
const liquide = () => sale('niveau-liquide', { color: 0xffffff, roughness: 0.12, transparent: true, depthWrite: false, clearcoat: 0.6, clearcoatRoughness: 0.02 }, { ...CLAIR,
  // Épaisseur jugée autour de l'axe de la fiole : de biais, le liquide garde sa teinte au lieu de virer au gris.
  apres: `vec3 A = normalize( vSurfM * vec3( 1.0, 0.0, 0.0 ) ), W = normalize( vViewPosition ); float f = abs( dot( normalize( vSurfM * sN ), normalize( W - A * dot( W, A ) ) ) ), k = 1.0 - f;
    diffuseColor.rgb = mix( vec3( 0.66, 0.80, 0.02 ), vec3( 0.20, 0.30, 0.004 ), smoothstep( 0.15, 0.95, k ) );
    diffuseColor.a = mix( 0.72, 0.97, smoothstep( 0.15, 0.85, k ) );
    // Foyer : la lumière du dessus se concentre en un filet au bas du tube, et un reflet étroit court sur le haut.
    float fo = smoothstep( 0.45, 0.8, - haut ) * f, re = smoothstep( 0.05, 0.0, abs( haut - 0.62 ) );
    totalEmissiveRadiance += diffuseColor.rgb * 0.22 + vec3( 0.32, 0.36, 0.05 ) * fo + vec3( 0.5 ) * re;` });
/** Bulle d'air : vide clair, cerné du ménisque sombre là où la paroi fuit le regard. */
const air = () => sale('niveau-bulle', { color: 0xffffff, roughness: 0.05, transparent: true, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02 }, { ...CLAIR,
  apres: `${FACE} float bo = 1.0 - smoothstep( 0.42, 0.68, f );
    diffuseColor.rgb = mix( vec3( 0.86, 0.95, 0.62 ), vec3( 0.03, 0.08, 0.004 ), bo ); diffuseColor.a = mix( 0.72, 0.92, bo );
    totalEmissiveRadiance += vec3( 0.20, 0.22, 0.13 ) * ( 1.0 - bo );` });
const menisque = simple('niveau-menisque', { color: 0x1c3a04, roughness: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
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

const CASSE = 0.5;                                  // arête des faces de mesure, cassée à la lime
/** Caisson : semelles d'aluminium nu sur toute la largeur, flancs peints entre les deux, comme sur la section du manuel. */
function profile(S) {
  const g = S.group(), i = B / 2 - FLANC, h = H / 2 - SEMELLE;
  const forme = new THREE.Shape(m([[-LP / 2, -h], [LP / 2, -h], [LP / 2, h], [-LP / 2, h]]).map(([x, y]) => new THREE.Vector2(x, y)));
  for (const f of FEN) forme.holes.push(new THREE.Path(m(arrondi(f.l, f.h, f.r, 14)).map(([x, y]) => new THREE.Vector2(x + f.x * MM, y))));
  for (const s of [-1, 1]) {
    const f = new THREE.ExtrudeGeometry(forme, { depth: FLANC * MM, bevelEnabled: false });
    f.translate(0, H / 2 * MM, (s > 0 ? i : -B / 2) * MM); g.add(new THREE.Mesh(f, jaune()));
  }
  const e = B / 2, sem = [[CASSE - e, 0], [e - CASSE, 0], [e, CASSE], [e, SEMELLE], [-e, SEMELLE], [-e, CASSE]];
  for (const haut of [false, true]) {
    const an = [-LP / 2, LP / 2].map((x) => sem.map(([z, y]) => [x, haut ? H - y : y, z]));
    g.add(new THREE.Mesh(peau(an, { angle: 0.3, inverse: !haut }), fraise()));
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

/** Manchon de plastique d'une fenêtre : paroi de 2 mm, rebords de 2,5 mm en saillie de 0,8 mm sur les deux flancs, bords ronds. */
function manchon(f, mat, saillie = 0.8) {
  const z = B / 2, t = z + saillie, RI = 1.4, RE = 0.6;     // arrondis du bord intérieur et du bord extérieur (supposés)
  const quart = (n0, w0, r, a0, k = 5) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 - i / k * Math.PI / 2; return [n0 + r * Math.cos(a), w0 + r * Math.sin(a)]; });
  const demi = [...quart(RI - 2, t - RI, RI, Math.PI), ...quart(2.5 - RE, t - RE, RE, Math.PI / 2, 4), [2.5, z + 0.02], [0, z + 0.02]];
  const coupe = [...demi, ...demi.slice().reverse().map(([n, q]) => [n, -q])];
  const c = arrondi(f.l, f.h, f.r, 14), ann = c.map((p, i) => {
    const q = Math.floor(i / 15), a = (q + (i % 15) / 14) * Math.PI / 2;
    return coupe.map(([n, w]) => [f.x + p[0] + Math.cos(a) * n, H / 2 + p[1] + Math.sin(a) * n, w]);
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
  const liq = new THREE.Mesh(peau(profil.map(([r, x]) => rond(r, 48).map(([y, z]) => [x, y, z])), { angle: 0.6 }), liquide());
  liq.renderOrder = 1; g.add(liq);
  // Bulle : lentille allongée contre la paroi du haut (fiole couchée), calotte au bout du haut (fiole d'aplomb).
  const an = [], N = 22, M = 40;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI / 2 + Math.PI * (0.02 + 0.96 * i / N), c = Math.cos(a), x = 7.1 * Math.sin(a);
    if (debout) an.push(rond(5.1 * c ** 0.6, M).map(([y, z]) => [d - 5.6 + 3.6 * Math.sin(a), y, z]));
    else {
      const e = 3.3 * c ** 0.8, w = 4.55 * c ** 0.65;          // demi-épaisseur, demi-largeur
      an.push(rond(1, M).map(([u, v]) => { const z = w * v, toit = Math.sqrt(Math.max(0, 5.38 ** 2 - z * z)); return [x, toit - e * (1 - u) * (1 - 0.72 * Math.abs(v)), z]; }));
    }
  }
  const b = new THREE.Mesh(peau(an, { angle: 1.2 }), air()); b.renderOrder = 2; g.add(b);
  // Ménisque : ourlet sombre du liquide qui remonte au bord de la bulle.
  const co = [], K = 64;
  for (let i = 0; i < K; i++) {
    const a = i / K * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), sc = Math.sign(c) * Math.abs(c) ** 0.8, ss = Math.sign(s) * Math.abs(s) ** 0.8;
    const p = debout ? [d - 6.2 - 0.5 * c * c, 5.3 * Math.cos(a), 5.3 * s] : [7.15 * sc, 0, 4.62 * ss];
    if (!debout) p[1] = Math.sqrt(5.5 ** 2 - p[2] ** 2) - 0.12;
    co.push(new THREE.Vector3(...p).multiplyScalar(MM));
  }
  const me = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(co, true), 96, 0.17 * MM, 6, true), menisque());
  me.renderOrder = 2; g.add(me);
  // Bagues de lecture : cerclages noirs sur le tube, lisibles aussi au travers du liquide.
  for (const s of [-1, 1]) tour([[5.55, s * 8.5 - 0.45], [6.62, s * 8.5 - 0.45], [6.62, s * 8.5 + 0.45], [5.55, s * 8.5 + 0.45]], trait());
  // Bouchons collés aux bouts du tube.
  for (const s of [-1, 1]) tour(s < 0 ? [[0, -d], [6.2, -d], [6.2, -d + 1.5], [0, -d + 1.5]] : [[0, d - 1.5], [6.2, d - 1.5], [6.2, d], [0, d]], tube());
  tour([[5.8, -d], [6.5, -d], [6.5, d], [5.8, d]], tube()).renderOrder = 3;
  return g;
}

/** Bloc de fiole : manchon noir, plaque d'acrylique clair de 6 mm au milieu, fiole. */
function bloc(S, f, debout) {
  const g = S.group(manchon(f, plastique()));
  const pl = S.extrude(m(arrondi(f.l - 4, f.h - 4, f.r - 2, 8)), 6 * MM, plaque(), { bevel: 0.4 * MM });
  pl.position.set(f.x * MM, H / 2 * MM, 0); pl.renderOrder = 4; g.add(pl);
  const v = fiole(S, debout ? 35 : 50, debout);
  v.position.set(f.x * MM, H / 2 * MM, 0); if (debout) v.rotation.z = Math.PI / 2;
  g.add(v);
  return g;
}

/** Embout creux de caoutchouc : lèvre contre le profilé, gorge, corps à coins et bout arrondis ; cavité de 22 mm. */
function embout(s) {
  const h = H - 1, b = B + 2, an = [], R1 = 2.2, R2 = 3.6, RB = 5.2;      // coins de la lèvre, coins du corps, arrondi du bout
  const anneau = (x, e, r) => { an.push(arrondi(b - 2 * e, h - 2 * e, Math.max(0.4, r - e), 8).map(([z, y]) => [s * (LP / 2 + x), H / 2 + y, z])); };
  anneau(22, 3.4, 3.4); anneau(21.4, 3, 3.4); anneau(0.6, 3, 3.4); anneau(0.1, 2.6, 3.4);
  anneau(0.1, 0.5, R1); anneau(0.25, 0.12, R1); anneau(0.6, 0, R1); anneau(2.7, 0, R1); anneau(3.1, 0.12, R1); anneau(3.4, 0.5, R1 + 0.3);
  anneau(3.7, 0.85, R1 + 0.6); anneau(4.5, 0.85, R2); anneau(4.8, 0.5, R2); anneau(5.1, 0.12, R2); anneau(5.5, 0, R2);
  anneau(EMB - RB, 0, R2);
  for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; anneau(EMB - RB + RB * Math.sin(a), RB * (1 - Math.cos(a)), R2 + RB * (1 - Math.cos(a))); }
  return new THREE.Mesh(peau(an, { angle: 0.7, inverse: s > 0 }), embouts());
}

export function P01(api) {
  const S = api.S;
  api.part('1', profile(S), null);
  api.part('2', bloc(S, FEN[2], false), [0, 0.09, 0]);
  api.part('3', bloc(S, FEN[0], true), [0, 0.09, 0]);
  api.part('3', bloc(S, FEN[4], true), [0, 0.09, 0], { noLabel: true });
  [FEN[1], FEN[3]].forEach((f, i) => {
    api.part('4', manchon(f, caoutchouc()), [0, 0, 0.09], { noLabel: i > 0 });
  });
  [-1, 1].forEach((s, i) => api.part('5', embout(s), [s * 0.08, 0, 0], { noLabel: i > 0 }));
  return { view: { dir: [-0.35, 0.45, 1], section: { axis: 'x', pos: 0.42 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-26', sources: 'Page de cotes du dossier (aucune photo) ; données publiées du niveau Stabila 196-2 de 48 po ; forme des fioles, des fenêtres et des embouts supposée' };
