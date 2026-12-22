// Niveau à degrés à fiole pivotante, refait à neuf par Opus 5.6 d'après les deux photos du client (P01 de près, P03 collé
// au poteau du rack) et la planche de cotes P02. Relevé et écarts : RELEVE.md.
//
// Contrat avec le panneau « Mesurer un angle » (src/ui/features/niveau-degres.js) : cotes fonctionnelles, réglage du
// tambour, place de la bulle et lecture viennent de src/models/niveau-a-degres/index.js ; les pièces mobiles portent
// userData.mobile ('tambour', 'fiole', 'molette') et la fiole userData.bulle.
//
// Repère (mm) : x le long de la règle de base depuis le bout du cadran, y depuis la face de mesure, z = 0 au milieu de
// l'épaisseur, cadran vers +z. Modèle en mètres.
import * as THREE from 'three';
import { L, H, T, CADRAN, TAMBOUR, FIOLE, MOLETTE, PENTES, graduation, bulle, placerBulle, niveler } from '../../models/niveau-a-degres/index.js';
import { outil as matiere, avecPatine, preparer } from '../../models/patine-outils.js';
import { grain as surface } from '../_racks/grain.js';
import { withFinish } from '../../viewer/materials.js';
import { creaseNormals, facesPlanes } from '../../viewer/shapes.js';

const MM = 0.001, RAD = Math.PI / 180, ZF = T / 2;
const P = (x, y, z) => [x * MM, y * MM, z * MM];

// ------------------------------------------------------------------ cotes propres à ce modèle (mm)
/** Règles d'aluminium : elles s'arrêtent avant les coins, qui sont en ABS noir (les deux photos). */
const REGLE = { ep: 8.5, base: [8.6, 221.5], bout: [8.6, 104], rainures: [1.5, 2.7, 3.9], creux: 0.5 };
const AIMANT = { large: 6, ep: 1.5, retrait: 0.2 };
/** Cerclage du couvercle : biseau blanc translucide, de 49,6 à 54 mm de rayon, méplat au ras de la règle de base. */
const CERCLE = { r: 54, large: 4.4, plat: 9.1 };
/** Trou de main (photo redressée) : large au cadran, il finit en rond et mord un peu vers la règle de base. */
const TROU = { x0: 131, y0: 38, coin: [13, 11], rond: [196, 45, 17.5], pente: 0.4 };
const MARQUE = { x0: 128, x1: 180, y0: 14.5, y1: 27.5, r: 2.4 };

// ------------------------------------------------------------------ matières
const divers = new Map();
const une = (nom, f) => { if (!divers.has(nom)) { const m = f(); m.name = nom; divers.set(nom, m); } return divers.get(nom); };
/** ABS moulé, noir : grain fin, plages un peu lustrées par la main, raies rares ; film de poussière là où la photo le montre. */
const plastique = (nom, p, fini, code) => une(nom, () => surface(withFinish(new THREE.MeshPhysicalMaterial({ metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }), 'plastic', fini), nom, code));
const abs = () => plastique('nivn-abs', { color: 0x232528, roughness: 0.52 }, { env: 1.35, tint: 0, rough: 0, fine: 0, wave: 0, tache: 0 }, /* glsl */`
  vec2 oQ = gQ + ( gX ? 3.7 : gY ? 7.1 : 0.0 ) + step( 0.0, sP.z ) * 1.9;
  float g0 = gFbm( oQ * 21.0 ) - 0.5, g1 = gFbm( oQ * 130.0 + 5.0 ) - 0.5;
  vec2 gr = vec2( gVal( oQ * 2100.0 ), gVal( oQ * 2100.0 + 57.0 ) ) - 0.5;   // grain du moule, un demi-millimètre
  sDelta += vSurfM * ( ( gU * gr.x + gV * gr.y ) * 0.09 * ( 1.0 - smoothstep( 0.00025, 0.0007, gPx ) ) );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.5 * g0 + 0.18 * g1 ), 0.2, 1.0 );
  float ra = max( gRaies( oQ, 0.5, 0.07, 0.00005, vec2( 30.0, 60.0 ), gPx ), gRaies( oQ, -0.9, 0.05, 0.00005, vec2( 42.0, 75.0 ), gPx ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.1, 0.1, 0.105 ), 0.4 * ra );
  // Poussière de roc : film mince autour de la molette et au pied de la face, dépôt sur ce qui regarde vers le haut.
  float film = 0.0;
  if ( ! gX && ! gY && sP.z > 0.0 ) {
    vec2 a = ( sP.xy - vec2( ${MOLETTE.x.toFixed(1)}, ${MOLETTE.y.toFixed(1)} ) * 0.001 - vec2( -0.008, -0.016 ) ) / vec2( 0.021, 0.018 );
    film = 0.3 * exp( - dot( a, a ) ) + 0.3 * exp( - ( sP.y - 0.0085 ) / 0.005 ) * step( 0.0085, sP.y );
  }
  film += 0.42 * smoothstep( 0.55, 0.98, sN.y );
  film *= clamp( 0.62 + 2.1 * g0 + 1.5 * g1, 0.0, 1.0 ) * ( 0.75 + 0.5 * gVal( oQ * 1500.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.24, 0.2, 0.135 ), 0.34 * film );
  roughnessFactor = mix( roughnessFactor, 0.95, 0.6 * film );`);
const absLisse = () => plastique('nivn-abs-lisse', { color: 0x17181a, roughness: 0.32 }, { env: 1.6, tint: 0, rough: 0, fine: 0, wave: 0, tache: 0 }, /* glsl */`
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.5 * ( gFbm( gQ * 60.0 + 3.0 ) - 0.5 ) ), 0.1, 1.0 );`);
const alu = () => matiere('nivn-alu', 'steel', { color: 0xe6e7e6, roughness: 0.42, metalness: 0.72 }, 'machined', null,
  { arete: 0.0001, eclats: 0, eraflures: 0.25, poussiere: 0.05, crasse: 0.35, f: 14, fond: 0xf0f0ee, fondMetal: 0.8 });
const bleu = () => matiere('nivn-bleu', 'plastic', { color: 0x2c6cae, roughness: 0.46 }, 'plastic', { env: 1.1, tint: 0.03, tache: 0 },
  { arete: 0.0002, eclats: 0, eraflures: 0.3, poussiere: 0.3, crasse: 0.3, f: 30, fond: 0x7fa3c4, fondMetal: 0, terre: 0xa79b80 });
const aimantNoir = () => une('nivn-aimant', () => withFinish(new THREE.MeshStandardMaterial({ color: 0x2b2a29, roughness: 0.8 }), 'rubber'));
const rouge = () => une('nivn-rouge', () => new THREE.MeshStandardMaterial({ color: 0xd9201c, emissive: 0x4a0604, emissiveIntensity: 0.5, roughness: 0.45 }));
const trait = () => une('nivn-trait', () => new THREE.MeshStandardMaterial({ color: 0x0c0f0a, roughness: 0.5 }));
const liquide = () => une('nivn-liquide', () => new THREE.MeshPhysicalMaterial({ // vert sombre au milieu, plus jaune vers les bouts (P01)
  color: 0xffffff, vertexColors: true, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.76, depthWrite: false }));
const air = () => une('nivn-air', () => new THREE.MeshPhysicalMaterial({ color: 0xf2fbdc, emissive: 0xd8ecb0, emissiveIntensity: 0.9, roughness: 0.06, clearcoat: 1 }));
/** Bord de la bulle : la lumière y est renvoyée ailleurs, il paraît presque noir. */
const bordBulle = () => une('nivn-bord-bulle', () => new THREE.MeshBasicMaterial({ color: 0x16301a, side: THREE.BackSide }));
const grain = () => une('nivn-grain', () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0 }));
const terre = () => une('nivn-terre', () => withFinish(new THREE.MeshStandardMaterial({ color: 0x9c8b68, roughness: 0.96, metalness: 0 }), 'cast', { fine: 0.3, fs: 90, tint: 0.25 }));
const filet = () => une('nivn-filet', () => new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: 0.6, metalness: 0.2 }));
const glace = () => une('nivn-glace', () => new THREE.MeshPhysicalMaterial({
  color: 0xf2f6f6, roughness: 0.06, transparent: true, opacity: 0.12, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.04 }));
const cercleClair = () => une('nivn-cercle', () => new THREE.MeshPhysicalMaterial({
  color: 0xe4e6dd, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12 }));
const chant = () => une('nivn-chant', () => new THREE.MeshStandardMaterial({ color: 0xe2e3dc, roughness: 0.55 }));

// ------------------------------------------------------------------ images (absentes hors navigateur)
function toile(l, h, dessine) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  dessine(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Hasard rejouable. */
const suite = (g) => () => { g = (g * 16807) % 2147483647; return g / 2147483647; };

const R_IMAGE = 51; // demi-côté de l'image du cadran (mm)
/** Cadran imprimé : degrés aux 2° vers le dedans, pente en pouces par pied vers le dehors, PLUMB aux 90, ANGLE / PITCH. */
function imageCadran(g, N) {
  const k = N / (2 * R_IMAGE), encre = '#3a3d40', A = CADRAN.rArc;
  g.fillStyle = '#dedfd6';
  g.fillRect(0, 0, N, N);
  // Un peu de saleté : voile inégal, plus marqué sous le cerclage, et poussière fine.
  const v = g.createRadialGradient(N / 2, N / 2, 40 * k, N / 2, N / 2, 51 * k);
  v.addColorStop(0, 'rgba(120,112,84,0)'); v.addColorStop(1, 'rgba(112,102,72,0.42)');
  g.fillStyle = v; g.fillRect(0, 0, N, N);
  const al = suite(4711);
  for (let i = 0; i < 40; i++) {
    const x = al() * N, y = al() * N, r = (3 + al() * 9) * k, t = g.createRadialGradient(x, y, 0, x, y, r);
    t.addColorStop(0, `rgba(130,124,104,${0.03 + al() * 0.06})`); t.addColorStop(1, 'rgba(130,124,104,0)');
    g.fillStyle = t; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // Traînées de chiffon, larges et pâles, puis taches brunes à bord déchiqueté, denses contre le cerclage (P01).
  for (let i = 0; i < 26; i++) {
    const a = al() * 7, r = (26 + al() * 22) * k, da = 0.15 + al() * 0.5;
    g.strokeStyle = al() < 0.5 ? `rgba(118,112,92,${0.04 + al() * 0.07})` : `rgba(246,247,240,${0.05 + al() * 0.09})`;
    g.lineWidth = (0.6 + al() * 3) * k; g.lineCap = 'round';
    g.beginPath(); g.arc(N / 2 + (al() - 0.5) * 8 * k, N / 2 + (al() - 0.5) * 8 * k, r, a, a + da); g.stroke();
  }
  const tache = (x, y, r, o) => {
    g.fillStyle = `rgba(${96 + al() * 30 | 0},${76 + al() * 24 | 0},${44 + al() * 18 | 0},${o})`;
    const n = 14, f = al() * 6; g.beginPath();
    for (let j = 0; j < n; j++) { const q = (j / n) * 2 * Math.PI, d = r * (0.7 + 0.3 * Math.sin(q * 2 + f) + 0.35 * (al() - 0.5)); g[j ? 'lineTo' : 'moveTo'](x + d * Math.cos(q) * 1.15, y + d * Math.sin(q)); }
    g.fill();
  };
  for (let i = 0; i < 620; i++) {
    const bord = al() < 0.45, a = al() * 2 * Math.PI, d = (bord ? 49.6 - 5 * al() ** 2 : 26 + 24 * al()) * k, gros = al() ** 9;
    tache(N / 2 + d * Math.cos(a), N / 2 + d * Math.sin(a), (0.05 + 0.13 * al() ** 2 + 0.75 * gros) * k, 0.25 + 0.45 * al() - 0.15 * gros);
  }
  for (let i = 0; i < 9; i++) { // égratignures du couvercle
    let x = N / 2, y = N / 2, a = al() * 7; const d = (32 + al() * 12) * k; x += d * Math.cos(a); y += d * Math.sin(a); a = al() * 7;
    g.strokeStyle = `rgba(84,78,62,${0.2 + al() * 0.25})`; g.lineWidth = (0.05 + al() * 0.07) * k;
    g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (al() - 0.5) * 0.7; x += 1.3 * k * Math.cos(a); y += 1.3 * k * Math.sin(a); g.lineTo(x, y); } g.stroke();
  }
  g.translate(N / 2, N / 2);
  const pt = (r, b) => [r * Math.cos(b * RAD) * k, -r * Math.sin(b * RAD) * k];
  const ligne = (b, r0, r1, e, c = encre) => { g.strokeStyle = c; g.lineWidth = e * k; g.beginPath(); g.moveTo(...pt(r0, b)); g.lineTo(...pt(r1, b)); g.stroke(); };
  const texte = (s, b, r, haut, { c = encre, dehors = true, gras = 400, serre = 0.8 } = {}) => {
    g.save();
    g.translate(...pt(r, b));
    g.rotate((90 - b) * RAD + (dehors ? 0 : Math.PI));
    g.scale(serre, 1);
    g.fillStyle = c;
    g.font = `${gras} ${haut * 1.38 * k}px Arial, Helvetica, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, 0, 0);
    g.restore();
  };
  const MOTS = 236;
  g.strokeStyle = encre; g.lineWidth = 0.18 * k;
  g.beginPath(); g.arc(0, 0, A * k, 0, 7); g.stroke();
  for (let b = 0; b < 360; b += 2) {
    if (Math.abs(b - MOTS) < 5) continue;
    const dix = Math.round(graduation(b)) % 10 === 0;
    ligne(b, A, A - (dix ? 2 : 1.25), dix ? 0.17 : 0.12);
  }
  for (let b = 0; b < 360; b += 10) {
    const q = Math.round(graduation(b));
    texte(String(q), b, CADRAN.rChiffres, 2.7, { c: q === 90 ? '#c0303a' : encre });
  }
  const lus = [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 20, 30, 40];
  for (const zero of [90, 270]) for (const s of [-1, 1]) for (const p of PENTES) {
    const b = zero + (s * Math.atan(p / 12)) / RAD;
    if (Math.abs(b - MOTS) < 5) continue;
    const lu = lus.includes(p);
    ligne(b, A, A + (lu ? 3.6 : 2.1), 0.11);
    if (lu) texte(String(p), b, 45.2, 1.55);
  }
  for (const b of [0, 180]) { ligne(b, A, A + 3.4, 0.16); texte('PLUMB', b, 45.4, 2.1); }
  texte('ANGLE', MOTS, A - 1.4, 1.55, { dehors: false });
  texte('PITCH', MOTS, A + 1.5, 1.55, { dehors: false });
}
/**
 * Logo argenté : cadre à coins coupés, « TaJima » en petit, « SLANT » en italique large (P01 : « TaJ », « SLA » ; P03 : le bas
 * de la ligne finit par « ANT »). Les lettres lues sur P01 sont nettes ; la suite est plus usée, sans jamais devenir un motif.
 */
function imageMarque(g, l, h) {
  const k = h / (MARQUE.y1 - MARQUE.y0), al = suite(97), arg = '#b4b6b3';
  g.clearRect(0, 0, l, h);
  g.strokeStyle = g.fillStyle = arg;
  g.lineWidth = 0.85 * k; g.lineJoin = 'round'; g.globalAlpha = 0.62;
  const m = 0.7 * k, c = 2 * k;
  g.beginPath(); g.moveTo(m + c, m); g.lineTo(l - m - c, m); g.lineTo(l - m, m + c); g.lineTo(l - m, h - m - c); g.lineTo(l - m - c, h - m); g.lineTo(m + c, h - m); g.lineTo(m, h - m - c); g.lineTo(m, m + c); g.closePath(); g.stroke();
  const mot = (t, x, y, haut, gras, inc, larg, espace) => {
    g.font = `${gras} ${haut * 1.39 * k}px Arial, Helvetica, sans-serif`; g.textBaseline = 'alphabetic';
    let X = x * k;
    [...t].forEach((q, i) => { g.globalAlpha = i < 3 ? 0.96 : 0.72; g.save(); g.translate(X, y * k); g.transform(larg, 0, -inc * larg, 1, 0, 0); g.fillText(q, 0, 0); g.restore(); X += g.measureText(q).width * larg + espace * k; });
  };
  mot('TaJima', 7.6, 4.9, 2.7, 700, 0, 1.12, 0.12);
  mot('SLANT', 3.6, 10.2, 4.2, 800, 0.28, 2.15, 0.6);
  g.globalAlpha = 1;
  // Usure : éraflures fines dans le sens du frottement et petites écailles, plus nombreuses vers le bout du cadre.
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) {
    const x = l * (1 - al() ** 1.7), y = al() * h, t = (1 + 5 * al()) * k, a = -0.25 + (al() - 0.5) * 0.5;
    g.globalAlpha = 0.35 + 0.6 * al(); g.lineWidth = (0.06 + 0.16 * al() ** 2) * k; g.strokeStyle = '#000';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + t * Math.cos(a), y + t * Math.sin(a)); g.stroke();
  }
  for (let i = 0; i < 170; i++) { g.globalAlpha = 0.5 + 0.5 * al(); g.beginPath(); g.ellipse(l * (1 - al() ** 1.5), al() * h, (0.05 + al() ** 3 * 0.5) * k, (0.05 + al() ** 3 * 0.35) * k, al() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
const face = () => une('nivn-cadran', () => { const map = toile(2048, 2048, imageCadran); return new THREE.MeshStandardMaterial({ color: map ? 0xffffff : 0xecede6, map, roughness: 0.55 }); });
const marque = () => une('nivn-marque', () => { const map = toile(1664, 416, imageMarque); return new THREE.MeshStandardMaterial({ color: map ? 0xffffff : 0x9a9d9c, map, transparent: true, roughness: 0.4, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); });

// ------------------------------------------------------------------ contours (mm)
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/** Polygone aux coins arrondis : sommets [x, y, r]. */
function conges(S, n = 9) {
  return S.flatMap(([x, y, r = 0], i) => {
    if (!r) return [[x, y]];
    const v = new THREE.Vector2(x, y), a = new THREE.Vector2(...S.at(i - 1)).sub(v), b = new THREE.Vector2(...S[(i + 1) % S.length]).sub(v);
    a.normalize(); b.normalize();
    const d = r / Math.tan(Math.acos(a.dot(b)) / 2), c = a.clone().add(b).normalize().multiplyScalar(Math.hypot(r, d)).add(v);
    const a0 = Math.atan2(y + a.y * d - c.y, x + a.x * d - c.x);
    let da = Math.atan2(y + b.y * d - c.y, x + b.x * d - c.x) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    return Array.from({ length: n + 1 }, (_, k) => [c.x + r * Math.cos(a0 + (da * k) / n), c.y + r * Math.sin(a0 + (da * k) / n)]);
  });
}
/** Disque du cadran (centre à l'origine) coupé par un méplat à la hauteur y de l'outil. */
function meplat(r, y, n = 120) {
  const a = Math.asin(Math.max(-1, (y - CADRAN.y) / r)) / RAD;
  return arc(0, 0, r, a, 180 - a, n);
}
function contourTrou() {
  const [cx, cy, r] = TROU.rond, p = TROU.pente, a = Math.atan(1 / p) / RAD; // tangente du côté du haut
  const haut = (x) => cy + r * Math.hypot(1, p) - p * (x - cx);
  const bas = 180 + Math.asin((cy - TROU.y0) / r) / RAD; // le rond quitte le côté du bas
  const xb = cx + r * Math.cos(bas * RAD), yb = cy + r * Math.sin(bas * RAD);
  const suite = bas + 34, ps = [cx + r * Math.cos(suite * RAD), cy + r * Math.sin(suite * RAD)];
  // côté du bas → raccord doux → rond (sens trigonométrique) → côté en pente → coins du côté du cadran
  const raccord = conges([[xb - 14, TROU.y0], [xb + 1, yb, 9], ps]).slice(1, -1);
  const coins = conges([[xb - 14, TROU.y0], [cx, haut(cx)], [TROU.x0, haut(TROU.x0), TROU.coin[0]], [TROU.x0, TROU.y0, TROU.coin[1]]]).slice(2);
  return [...raccord, ...arc(cx, cy, r, suite - 360, a, 34), ...coins];
}
/** Extrusion à arêtes arrondies (b, mm), centrée sur l'épaisseur e ; plus : autres contours de la même pièce. */
function plein(pts, e, m, { trous = [], plus = [], b = 0, n = 3 } = {}) {
  const f = (l) => l.map(([x, y]) => new THREE.Vector2(x * MM, y * MM));
  const s = new THREE.Shape(f(pts));
  for (const t of trous) s.holes.push(new THREE.Path(f(t)));
  const g = facesPlanes(new THREE.ExtrudeGeometry([s, ...plus.map((l) => new THREE.Shape(f(l)))], { depth: (e - 2 * b) * MM, bevelEnabled: b > 0, bevelSize: b * MM, bevelThickness: b * MM, bevelOffset: -b * MM, bevelSegments: n, curveSegments: 1 }));
  g.translate(0, 0, (-(e - 2 * b) / 2) * MM);
  return new THREE.Mesh(creaseNormals(g, 0.62), m);
}
/** Image à plat sur un contour. */
function aplat(pts, trous, m, uvDe) {
  const f = (l) => l.map(([x, y]) => new THREE.Vector2(x * MM, y * MM));
  const s = new THREE.Shape(f(pts));
  for (const t of trous) s.holes.push(new THREE.Path(f(t)));
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, ...uvDe(p.getX(i) / MM, p.getY(i) / MM));
  return new THREE.Mesh(g, m);
}

// ------------------------------------------------------------------ pièces
/** Rainures d'une face : creux en V, en deux points par bord. */
const rainure = (s, v, c) => [[s * ZF, v - 0.3], [s * (ZF - c), v - 0.08], [s * (ZF - c), v + 0.08], [s * ZF, v + 0.3]];
/** Section d'une règle : u en travers (z), v depuis la face de mesure ; logement d'aimant au besoin. */
function section(aimant) {
  const R = REGLE.rainures, a = AIMANT.large / 2, ch = 0.35;
  return [[-ZF + ch, 0], ...(aimant ? [[-a, 0], [-a, AIMANT.ep], [a, AIMANT.ep], [a, 0]] : []), [ZF - ch, 0], [ZF, ch], ...R.flatMap((v) => rainure(1, v, REGLE.creux)),
    [ZF, REGLE.ep - 0.2], [ZF - 0.2, REGLE.ep], [-ZF + 0.2, REGLE.ep], [-ZF, REGLE.ep - 0.2], ...R.flatMap((v) => rainure(-1, v, REGLE.creux)).reverse(), [-ZF, ch]];
}
/** Profil (section u, v) tiré de t0 à t1 le long de x (base) ou de y (bout). */
function regle(t0, t1, axe, aimant, m) {
  const o = plein(section(aimant), t1 - t0, m), V = (...a) => new THREE.Vector3(...a);
  // creaseNormals adoucirait les rainures : angle serré
  o.geometry = creaseNormals(o.geometry, 0.2);
  o.quaternion.setFromRotationMatrix(axe === 'x' ? new THREE.Matrix4().makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)) : new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
  const c = ((t0 + t1) / 2) * MM;
  o.position.set(axe === 'x' ? c : 0, axe === 'x' ? 0 : c, 0);
  return o;
}

/**
 * Grains de poussière de roc collés (P01) : petits éclats posés, un maillage par pièce. Ils se tiennent là où rien ne les
 * essuie : contre le cerclage, dans l'angle de la règle, autour de la molette, sur le chant du haut et le dessus des embouts.
 */
function poussiere(points) {
  const col = [], pos = [], nor = [], al = suite(8117), base = new THREE.OctahedronGeometry(1).attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [x, y, z, r] of points) {
    q.setFromEuler(e.set(al() * 6, al() * 6, al() * 6));
    const k = [0.7 + 0.7 * al(), 0.6 + 0.5 * al(), 0.7 + 0.6 * al()];
    // Teinte propre à chaque projection ; les grosses se sont écrasées sur la face.
    const t = 0.45 + 0.55 * al(), c = [0.4 * t, (0.31 + 0.03 * al()) * t, (0.17 + 0.06 * al()) * t], plat = r > 0.3 ? 0.35 : 1;
    for (let i = 0; i < base.count; i++) { v.fromBufferAttribute(base, i).multiply(n.set(...k)).applyQuaternion(q); v.z *= plat; col.push(...c); pos.push((x + v.x * r) * MM, (y + v.y * r) * MM, (z + v.z * r) * MM); v.normalize(); nor.push(v.x, v.y, v.z); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, grain());
  m.userData.noEdges = true;
  return m;
}
const GRAINS = (() => {
  const al = suite(5531), taille = () => 0.045 + 0.17 * al() ** 3, projection = () => (al() < 0.07 ? 0.2 + 0.36 * al() ** 2 : taille()), face = [], fiole = [], c = CADRAN, r1 = CERCLE.r;
  const gauss = () => (al() + al() + al() - 1.5) / 1.5;
  const libre = (x, y) => { // face plane du boîtier, hors du cerclage, du trou de main et des bords
    if (x < 2 || y < REGLE.ep + 1 || y > H - 2 || Math.hypot(x - c.x, y - c.y) < r1 + 0.2 || Math.hypot(x - MOLETTE.x, y - MOLETTE.y) < MOLETTE.d / 2 + 0.3) return false;
    if (x > L - 2 || (x > 136 && y > 118 - 1.36 * Math.max(0, x - 139)) || (x > 150 && y > 97 - (x - 151) * 0.357)) return false;
    const [cx, cy, rr] = TROU.rond;
    return !(x > TROU.x0 - 1 && x < cx && y > TROU.y0 - 1 && y < cy + rr * Math.hypot(1, TROU.pente) - TROU.pente * (x - cx) + 1.5) && Math.hypot(x - cx, y - cy) > rr + 1;
  };
  const pose = (x, y) => { if (libre(x, y)) face.push([x, y, ZF + 0.03, projection()]); };
  for (let i = 0; i < 420; i++) { const a = al() * 2 * Math.PI, d = r1 + 0.3 + 7 * al() ** 3; pose(c.x + d * Math.cos(a), c.y + d * Math.sin(a)); }
  for (let i = 0; i < 420; i++) pose(9 + al() * (L - 14), REGLE.ep + 1 + 9 * al() ** 3);
  for (let i = 0; i < 620; i++) pose(MOLETTE.x - 9 + 17 * gauss(), MOLETTE.y - 15 + 17 * gauss());
  for (let i = 0; i < 260; i++) pose(al() * L, al() * H);
  for (let i = 0; i < 240; i++) face.push([3 + al() * 130, H + 0.02, (al() - 0.5) * (T - 3), taille()]); // chant du haut
  const f = FIOLE, x0 = f.vue / 2, x1 = TAMBOUR.rInt - 0.6;
  for (let i = 0; i < 520; i++) { // dessus de la fiole et des embouts : tout ce qui regarde vers le haut
    const x = (al() * 2 - 1) * x1, bout = Math.abs(x) > x0 + 0.3, r = bout ? f.embout.d / 2 : f.d / 2, a = Math.PI / 2 + gauss() * 1.35;
    if (!bout && al() > 0.45) continue;
    if (Math.abs(x) > x1 - 4 && al() < 0.6) continue;
    fiole.push([x, r * Math.sin(a), r * Math.cos(a), taille() * 0.85]);
  }
  return { boitier: face, fiole };
})();

/** 1 : boîtier d'ABS, percé de part en part au tambour (P03 : on voit les tiges au travers) et au trou de main ; coins des règles. */
function boitier(S) {
  const e = REGLE.ep, g = S.group(), m = abs(), j = 0.05, [a0, a1] = REGLE.base, [, b1] = REGLE.bout;
  // D'une seule pièce avec les coins qui ferment les règles : le logement de chaque règle est creusé dans le contour. Le coin
  // du côté du cadran, entre les deux règles, ne touche le corps que par sa pointe : il a son contour (dans un même tracé,
  // les arêtes arrondies s'y croisaient et la face se repliait).
  const contour = conges([[e, e], [a1 + j, e], [a1 + j, 0], [L, 0, 2.2], [L, 70.5, 23], [151, 98.2, 7], [139, H, 5], [0, H, 6], [0, b1 + 0.1], [e, b1 + 0.1]]);
  const coin = conges([[0, 0, 1.2], [a0 - j, 0], [a0 - j, a0 - j], [0, a0 - j]]);
  g.add(plein(contour, T, m, { b: 0.8, plus: [coin], trous: [arc(CADRAN.x, CADRAN.y, TAMBOUR.rExt + 0.4, 0, 355, 71).reverse(), contourTrou().reverse()] }));
  // Coin du côté du cadran : les trois filets des règles s'y rejoignent d'équerre (P01), à fleur du plastique.
  for (const s of [-1, 1]) for (const v of REGLE.rainures) {
    const z = s * (ZF + 0.005);
    g.add(S.box(0.26 * MM, (e - v) * MM, 0.05 * MM, filet(), { pos: P(v, (e + v) / 2, z) }), S.box((e - v) * MM, 0.26 * MM, 0.05 * MM, filet(), { pos: P((e + v) / 2, v, z) }));
  }
  const q = MARQUE;
  const logo = aplat([[q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]], [], marque(), (x, y) => [(x - q.x0) / (q.x1 - q.x0), (y - q.y0) / (q.y1 - q.y0)]);
  logo.position.z = (ZF + 0.06) * MM;
  g.add(logo, poussiere(GRAINS.boitier));
  return g;
}
const regleBase = (S) => S.group(regle(...REGLE.base, 'x', true, alu()));
const regleBout = (S) => S.group(regle(...REGLE.bout, 'y', false, alu()));
function aimant(S) {
  const h = AIMANT.ep - AIMANT.retrait, [a, b] = REGLE.base;
  return S.group(S.box((b - a) * MM, h * MM, (AIMANT.large - 0.2) * MM, aimantNoir(), { pos: P((a + b) / 2, AIMANT.retrait + h / 2, 0) }));
}
/** 4 : plaque imprimée (origine au centre du cadran, sur la face du boîtier). */
function cadran(S) {
  const dehors = meplat(CERCLE.r - 2, CERCLE.plat + 2), trou = arc(0, 0, CADRAN.rTrou, 0, 355, 71).reverse();
  const f = aplat(dehors, [trou], face(), (x, y) => [x / (2 * R_IMAGE) + 0.5, y / (2 * R_IMAGE) + 0.5]);
  f.position.z = (CADRAN.epPlaque + 0.02) * MM;
  const corps = plein(dehors, CADRAN.epPlaque, chant(), { trous: [trou] });
  corps.position.z = (CADRAN.epPlaque / 2) * MM;
  return S.group(corps, f);
}
/** 5 : couvercle : glace, cerclage clair en biseau (P01), bord du dedans. */
function couvercle(S) {
  const k = CADRAN.couvercle, h = k.jour + k.ep, r = CERCLE.r, l = CERCLE.large;
  const g = S.group();
  const vitre = plein(meplat(r - l + 0.3, CERCLE.plat + l - 0.3), 1.2, glace(), { trous: [arc(0, 0, k.rTrou, 0, 355, 71).reverse()] });
  vitre.position.z = (h - 0.7) * MM;
  // Cerclage : profil en quatre lignes (pied, épaule, plat, gorge du dedans) tendu entre contours homothétiques à méplat.
  const profil = [[0, 0], [0, h - 1.6], [0.5, h - 0.6], [1.5, h - 0.05], [2.7, h - 0.05], [3.4, h - 0.7], [l, h - 1.5], [l, CADRAN.epPlaque]];
  const n = 160, pos = [], idx = [];
  for (const [d, z] of profil) for (const [x, y] of (() => { const a = meplat(r - d, CERCLE.plat + d, n); return [...a, a[0]]; })()) pos.push(x * MM, y * MM, z * MM);
  const w = n + 2;
  for (let i = 0; i < profil.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  let c = new THREE.BufferGeometry();
  c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  c.setIndex(idx);
  c = creaseNormals(c, 0.45);
  c.userData.edgeAngle = 80;
  g.add(vitre, new THREE.Mesh(c, cercleClair()));
  return g;
}
/** 6 : tambour : bague noire ouverte de part en part, collerette, aiguille rouge (vers +y au repos). */
function tambour(S) {
  const t = TAMBOUR, a = t.aiguille, z1 = t.saillie, z0 = -T + 0.3;
  const prof = [[t.rInt, z0 + 0.8], [t.rInt + 0.8, z0], [t.rExt - 0.4, z0], [t.rExt, z0 + 0.4], [t.rExt, z1 - 0.5], [t.rExt - 0.4, z1], [t.rExt - 1.3, z1], [t.rExt - 1.5, z1 - 0.7], [t.rInt + 0.9, z1 - 0.7], [t.rInt, z1 - 2], [t.rInt, z0 + 0.8]];
  const g = S.group(S.lathe(prof.map(([r, z]) => [r * MM, z * MM]), absLisse(), { axis: 'z', seg: 96 }));
  g.add(S.ring((t.rExt + 0.35) * MM, (t.rExt - 0.2) * MM, 0.5 * MM, absLisse(), { axis: 'z', seg: 96, pos: P(0, 0, CADRAN.epPlaque + 0.4) }));
  g.add(S.box(a.large * MM, (a.a - a.de) * MM, a.ep * MM, rouge(), { pos: P(0, (a.de + a.a) / 2, CADRAN.epPlaque + 0.5) }));
  return g;
}
/** 7 : fiole : tube vert, traits, embouts noirs à épaulement portés par la bague ; bulle déplacée par le panneau. */
function fiole(S) {
  const f = FIOLE, r = f.d / 2, d = f.embout.d / 2, x0 = f.vue / 2, x1 = TAMBOUR.rInt + 0.2, g = S.group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(r * MM, r * MM, (f.vue + 3) * MM, 48, 24, true).rotateZ(Math.PI / 2), liquide());
  const pt = tube.geometry.attributes.position, col = new Float32Array(pt.count * 3), milieu = new THREE.Color(0x2f7035), bout = new THREE.Color(0x7f9a1c), t = new THREE.Color();
  for (let i = 0; i < pt.count; i++) t.copy(milieu).lerp(bout, Math.min(1, Math.max(0, (Math.abs(pt.getX(i)) / MM - 7) / 7)) * 0.75).toArray(col, i * 3);
  tube.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(tube);
  for (const s of [-1, 1]) {
    for (const x of f.traits) g.add(S.torus(r * MM, 0.2 * MM, trait(), { axis: 'x', pos: P(s * x, 0, 0) }));
    // Embout : fond du logement (vu à travers le liquide), lèvre sur le verre, corps, fond un peu plus étroit vers la bague.
    const e = S.lathe([[0, x0 + 1.5], [r + 0.05, x0 + 1.5], [r + 0.05, x0], [d - 0.5, x0], [d, x0 + 0.5], [d, x1 - 4.2], [d - 0.35, x1 - 3.9], [d - 0.35, x1], [0, x1]].map(([a, b]) => [a * MM, b * MM]), absLisse(), { axis: s > 0 ? 'x' : '-x', seg: 48 });
    g.add(e);
  }
  const b = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), air());
  b.scale.set((f.bulle.long / 2) * MM, (f.bulle.haut / 2) * MM, (f.bulle.large / 2) * MM);
  b.name = 'bulle';
  const bord = new THREE.Mesh(b.geometry, bordBulle());
  bord.scale.setScalar(1.09);
  b.add(bord);
  g.add(b, poussiere(GRAINS.fiole));
  g.userData.bulle = b;
  g.userData.hasInterior = true;
  placerBulle(b, bulle([0, 1, 0], 0));
  return g;
}
/** 8 : molette bleue : crans profonds à la jupe, à peine de biais, qui se ferment en traits fins sur le dessus bombé ; centre creux à
 * fente, sous une croûte de boue séchée (P01). */
function molette(S) {
  const r = MOLETTE.d / 2, h = MOLETTE.saillie, dents = 24, nt = dents * 10;
  // [rayon, z, profondeur du cran, décalage en biais (rad)]
  const prof = [[r - 0.6, 0.2, 0.9, 0], [r, 0.9, 1.5, 0], [r, h - 3.4, 1.5, 0.02], [r - 0.4, h - 2.3, 1.35, 0.03], [r - 1.3, h - 1.4, 1, 0.045], [r - 3, h - 0.75, 0.5, 0.065], [r - 5, h - 0.35, 0.28, 0.085], [r - 7, h - 0.12, 0.2, 0.1], [r - 7.6, h - 0.15, 0, 0.105], [r - 8, h - 0.75, 0, 0.105], [r - 8.3, h - 1.1, 0, 0.105], [3, h - 1.25, 0, 0.105], [0.01, h - 1.3, 0, 0]];
  const pos = [], idx = [];
  for (const [rr, z, c, d] of prof) for (let j = 0; j <= nt; j++) {
    const a = (j / nt) * 2 * Math.PI, f = (((j % 10) + 0.5) / 10 - 0.5) * 2, creux = Math.abs(f) > 0.68 ? 1 : 0; // cran étroit entre deux dents bombées
    const q = rr - c * (creux + 0.14 * f * f), b = a + d;
    pos.push(q * Math.cos(b) * MM, q * Math.sin(b) * MM, (z - (creux && c ? c * 0.35 : 0)) * MM);
  }
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, w = nt + 1; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g = creaseNormals(g, 0.6);
  g.userData.edgeAngle = 80;
  // Boue séchée (P01) : croûte épaisse au centre, bords mangés, plaques qui débordent entre les crans. Nappe en hauteur posée
  // sur le dessus : là où l'épaisseur devient négative elle passe sous le plastique, d'où un contour irrégulier.
  const nr = 46, na = 200, p2 = [], i2 = [], haut = prof.filter(([rr]) => rr <= r - 0.4).map(([rr, z]) => [rr, z]).reverse();
  const zDe = (d) => { const i = Math.max(1, haut.findIndex(([q]) => q >= d)), [a, za] = haut[i - 1], [b, zb] = haut[i]; return za + ((zb - za) * (d - a)) / (b - a); };
  const has = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + 4.2) * 43758.5453; return s - Math.floor(s); };
  const val = (x, y) => { const i = Math.floor(x), j = Math.floor(y), l = (t) => t * t * (3 - 2 * t), u = l(x - i), v = l(y - j); return (has(i, j) * (1 - u) + has(i + 1, j) * u) * (1 - v) + (has(i, j + 1) * (1 - u) + has(i + 1, j + 1) * u) * v; };
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) {
    const a = ((j % na) / na) * 2 * Math.PI, d = 0.02 + (i / nr) * (r - 1.3), x = d * Math.cos(a), y = d * Math.sin(a);
    const large = val(x * 0.3 + 9, y * 0.3 + 3) - 0.5, moyen = val(x * 0.85 + 20, y * 0.85 + 31) - 0.5, fin = val(x * 1.9, y * 1.9 + 50) - 0.5;
    // du centre (croûte) au bord (plaques isolées), penchée d'un côté comme sur la photo
    const e = 0.62 - 0.105 * d - 0.035 * x + 1.15 * large + 0.75 * moyen + 0.32 * fin;
    const t = Math.max(-1.6, Math.min(0.42, e * 0.8)) + 0.1 * fin + 0.08 * moyen;
    const fente = Math.abs(x) < 0.75 && Math.abs(y) < 4.7; // la fente reste en creux, à demi bouchée
    p2.push(x * MM, y * MM, (fente ? h - 1.05 + 0.75 * moyen + 0.5 * large : Math.max(zDe(d), d < r - 7 ? h - 0.75 : -9) + t) * MM);
  }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, c = a + na + 1; i2.push(a, c, a + 1, a + 1, c, c + 1); }
  const t = new THREE.BufferGeometry();
  t.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p2.length / 3) * 2), 2)); t.setIndex(i2); t.computeVertexNormals();
  const galette = new THREE.Mesh(t, terre());
  galette.userData.noEdges = true;
  return S.group(new THREE.Mesh(g, bleu()), galette, S.box(1.5 * MM, 9.4 * MM, 1 * MM, absLisse(), { pos: P(0, 0, h - 1.5), r: 0.0002 }));
}

// ------------------------------------------------------------------ assemblage
function pieces(S) {
  const c = CADRAN, k = c.couvercle, pol = (r, a, z) => ({ labelAt: P(r * Math.cos(a * RAD), r * Math.sin(a * RAD), z) });
  const pose = (o, x, y, z, nom) => { o.position.set(x * MM, y * MM, z * MM); if (nom) o.userData.mobile = nom; return o; };
  return [
    { ref: '1', obj: boitier(S), eclate: [0, 0, 0], options: { labelAt: P(30, 113, ZF) } },
    { ref: '2', obj: regleBase(S), eclate: [0, -0.03, 0] },
    { ref: '3', obj: regleBout(S), eclate: [-0.03, 0, 0] },
    { ref: '9', obj: aimant(S), eclate: [0, -0.055, 0] },
    { ref: '4', obj: pose(cadran(S), c.x, c.y, ZF), eclate: [0, 0, 0.03], options: pol(43, 135, k.jour + k.ep + 0.3) },
    { ref: '5', obj: pose(couvercle(S), c.x, c.y, ZF), eclate: [0, 0, 0.095], options: pol(CERCLE.r - 2, 35, k.jour + k.ep) },
    { ref: '6', obj: pose(tambour(S), c.x, c.y, ZF, 'tambour'), eclate: [0, 0, 0.06], options: pol(30, -90, TAMBOUR.saillie) },
    { ref: '7', obj: pose(fiole(S), c.x, c.y, ZF - FIOLE.recul, 'fiole'), eclate: [0, 0, 0.14], options: pol(21, 0, FIOLE.embout.d / 2) },
    { ref: '8', obj: pose(molette(S), MOLETTE.x, MOLETTE.y, ZF, 'molette'), eclate: [0, 0.02, 0.05] },
  ];
}
export function P01(api) {
  for (const p of pieces(api.S)) api.part(p.ref, p.obj, p.eclate, p.options);
  return { view: { dir: [0.35, 0.3, 1], section: { axis: 'x', pos: CADRAN.x / L } } };
}
/** L'outil entier en un objet, pour une autre scène (rack à tiges, étape 5) ; niveler(objet) le règle une fois posé. */
export function outil(S) {
  const g = S.group();
  for (const p of pieces(S)) g.add(preparer(p.obj));
  return g;
}
export { niveler };

export const refonte = { date: '2026-12-22', sources: 'deux photos du client et planche de cotes (P01 à P03)' };
export default { P01: avecPatine(P01) };
