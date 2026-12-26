// Décor des foreuses au diamant : la « place de travail prête » de la Visite Plancher MRI (dépôt
// Visite-Plancher-MRI, version 247, projet 3D place de travail DD, étape 18) : galerie soutenue (treillis, sangles,
// plaques), plancher de forage et plancher secondaire, cage, table à carottes, racks, coffre, tuyauterie, câble 600 V,
// outils… La scène de la visite a été exportée sans la foreuse, sans le travailleur, sans l'eau animée et sans les
// fausses ombres de contact (la simulation a de vraies ombres) :
//   - place-travail.glb : ce qui est pareil avec les deux foreuses ;
//   - equipement-stm.glb, equipement-dr.glb : ce que la visite place selon la foreuse (console, groupe hydraulique,
//     plancher secondaire, boyaux, câble, dead-man, pine d'ancrage, rack d'outils…).
// Le roc et la boue du sol sont habillés ici, comme dans la visite (son nuanceur ne s'exporte pas) : relevé « Mine
// Rock Wall » pour les parois, le toit et le front, boue piétinée pour le sol, projetés en coordonnées de la visite,
// en pavage hexagonal (aucune répétition visible) ; le bois du plancher est encrassé (boue, huile, crasse) comme à
// l'étape 18 ; le treillis reçoit la lumière renvoyée par le roc (sans quoi ses fils sortent noirs).
// Ambiance de galerie (lot 3, sans rien ajouter au décor) : roc, treillis et sangles mouillés et plus sombres près du
// front (eau de forage), suintements le long des parois, flaques dans la boue de la galerie, film d'eau luisant sur
// l'avant du plancher sous la foreuse, faux halo des luminaires du toit dans l'air humide, brouillard de galerie où se
// perd le fond (couleur du fond de scène comprise).
//
// Repère de la visite : X le long de la galerie, front de taille vers X négatif (x ≈ −0,29), plancher de x = 0 à
// 9,9 m, dessus du plancher à 9 po (0,229 m). Repère de la simulation : front vers +X (comme les autres
// simulations, éclairage et vues compris) : un point (x, y, z) de la visite est en (X_VISITE − x, y, −z).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { fichier } from './outils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { retoucherRack } from './rack-tiges.js';
import { retoucherSeau } from './seau-graisse.js';
import { retoucherBuse } from './buse-boyau.js';
import { BRUME, geoCone, matFaisceau, horsOcclusion as faisceauHorsOcclusion } from './faisceaux.js';

export const X_VISITE = 2.0;
export const PONT = 9 * 0.0254; // dessus du plancher
// Surface du roc au front, devant les foreuses (repère de la simulation) : le relief du front de la visite est entre
// x = 2,23 et 2,26 de y 0,3 à 2 m et de z 0,5 à 1,7 m (relevé par rayons sur le maillage du roc), et non à 2,29
// (front annoncé de la visite, x = −0,29). Valeur là où l'axe des tiges de chaque foreuse perce le roc : le collet, le
// trou et l'eau qui coule s'y posent (les plaques de pied se règlent par le relevage ou l'avance du mât).
export const FRONT_ROC = { stm: 2.247, dr: 2.254 };
/** Point du repère de la visite → repère de la simulation. */
export const versSim = (x, y, z) => new THREE.Vector3(X_VISITE - x, y, -z);
const sim = (x, y, z) => [X_VISITE - x, y, -z];

async function glb(url) {
  await MeshoptDecoder.ready;
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;
}

export function image(url, couleur) {
  return new THREE.TextureLoader().loadAsync(url).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.flipY = false;
    t.colorSpace = couleur ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    return t;
  });
}

// ---------------------------------------------------------------- nuanceurs (repris de la visite)

// Position et normale dans le repère de la visite (les projections du roc et du sol y sont définies).
const V_PARS = 'varying vec3 vVw; varying vec3 vVn;';
const V_CODE = `{ vec4 w = modelMatrix * vec4(transformed, 1.0); vVw = vec3(${X_VISITE.toFixed(3)} - w.x, w.y, -w.z);
  vec3 n = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz); vVn = vec3(-n.x, n.y, -n.z); }`;
// (normale du monde tirée de la normale de vue : juste même si le nœud a une échelle non uniforme)
// Normale du repère de la visite → normale de vue
const F_NORMALE = 'normal = normalize((viewMatrix * vec4(-pdNw.x, pdNw.y, -pdNw.z, 0.0)).xyz);';

const F_COMMUN = `
varying vec3 vVw; varying vec3 vVn;
vec3 pdH3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float pdBruit(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = pdH3(i).x, b = pdH3(i + vec3(1, 0, 0)).x, c = pdH3(i + vec3(0, 1, 0)).x, d = pdH3(i + vec3(1, 1, 0)).x;
  float e = pdH3(i + vec3(0, 0, 1)).x, g = pdH3(i + vec3(1, 0, 1)).x, h = pdH3(i + vec3(0, 1, 1)).x, k = pdH3(i + vec3(1, 1, 1)).x;
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z); }
vec2 pdRot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
// pavage hexagonal (Mikkelsen 2022, « Practical Real-Time Hex-Tiling ») : trois sommets, poids barycentriques
void pdHex(vec2 st, out vec3 w, out vec2 a, out vec2 b, out vec2 c) {
  vec2 sk = vec2(st.x - 0.57735027 * st.y, 1.15470054 * st.y), i0 = floor(sk); vec3 t = vec3(fract(sk), 0.0); t.z = 1.0 - t.x - t.y;
  float s = step(0.0, -t.z), s2 = 2.0 * s - 1.0; w = vec3(-t.z * s2, s - t.y * s2, s - t.x * s2); a = i0 + vec2(s, s); b = i0 + vec2(s, 1.0 - s); c = i0 + vec2(1.0 - s, s); }
`;

// Roc : relevé Megascans (couleur, normales, occlusion-rugosité-relief), un tour = 2 m, cellules hexagonales de 0,9 m
// lues ailleurs dans le relevé, une sur deux en miroir ; trois projections (front, toit, parois) mêlées selon le relief.
// Couleur ramenée vers le gris (saturation 0,3, clarté 0,85), relief des normales × 1,35, occlusion sur la lumière.
export const F_ROC = `
uniform sampler2D rcC; uniform sampler2D rcN; uniform sampler2D rcO; uniform sampler2D pdBr; uniform float uHumid;
${F_COMMUN}
vec4 rcHexT(vec2 v) { vec3 h = pdH3(vec3(v, 13.0)); return vec4(h.xy, h.z < 0.5 ? -1.0 : 1.0, 0.0); }
void rcProj(vec2 q, vec2 gx, vec2 gy, out vec3 c, out vec2 n, out vec3 o) {
  vec3 w; vec2 v1; vec2 v2; vec2 v3; pdHex(q * ${(2.0 / 0.9).toFixed(5)}, w, v1, v2, v3);
  vec4 T1 = rcHexT(v1), T2 = rcHexT(v2), T3 = rcHexT(v3);
  vec2 q1 = vec2(q.x * T1.z, q.y) + T1.xy, q2 = vec2(q.x * T2.z, q.y) + T2.xy, q3 = vec2(q.x * T3.z, q.y) + T3.xy;
  vec2 a1 = vec2(gx.x * T1.z, gx.y), b1 = vec2(gy.x * T1.z, gy.y), a2 = vec2(gx.x * T2.z, gx.y), b2 = vec2(gy.x * T2.z, gy.y), a3 = vec2(gx.x * T3.z, gx.y), b3 = vec2(gy.x * T3.z, gy.y);
  vec3 o1 = textureGrad(rcO, q1, a1, b1).rgb, o2 = textureGrad(rcO, q2, a2, b2).rgb, o3 = textureGrad(rcO, q3, a3, b3).rgb;
  vec3 w2 = w * w, sc = w2 * w2 * w2 * (vec3(o1.b, o2.b, o3.b) + 0.25);
  vec3 f = max(sc / max(max(sc.x, sc.y), max(sc.z, 1e-7)) - 0.7, 0.0); f *= step(0.004, f / max(dot(f, vec3(1.0)), 1e-6)); f /= max(dot(f, vec3(1.0)), 1e-6);
  c = vec3(0.0); n = vec2(0.0); vec2 m;
  if (f.x > 0.0) { c += f.x * textureGrad(rcC, q1, a1, b1).rgb; m = textureGrad(rcN, q1, a1, b1).xy * 2.0 - 1.0; n += f.x * vec2(m.x * T1.z, m.y); }
  if (f.y > 0.0) { c += f.y * textureGrad(rcC, q2, a2, b2).rgb; m = textureGrad(rcN, q2, a2, b2).xy * 2.0 - 1.0; n += f.y * vec2(m.x * T2.z, m.y); }
  if (f.z > 0.0) { c += f.z * textureGrad(rcC, q3, a3, b3).rgb; m = textureGrad(rcN, q3, a3, b3).xy * 2.0 - 1.0; n += f.z * vec2(m.x * T3.z, m.y); }
  o = f.x * o1 + f.y * o2 + f.z * o3; }
// X : front (U = -z), Y : toit (U = x), Z : parois (U = x) ; V = haut de l'image
void rcMega(vec3 p, vec3 N, vec3 dx, vec3 dy, out vec3 col, out vec3 nW, out vec3 ord) {
  float sx = N.x < 0.0 ? -1.0 : 1.0, sz = N.z < 0.0 ? -1.0 : 1.0, it = 0.5; vec3 wp = abs(N); wp *= wp; wp *= wp; wp *= wp; wp /= dot(wp, vec3(1.0));
  vec3 cX = vec3(0.0), cY = vec3(0.0), cZ = vec3(0.0); vec2 nX = vec2(0.0), nY = vec2(0.0), nZ = vec2(0.0); vec3 oX = vec3(1.0, 0.8, 0.0), oY = oX, oZ = oX;
#ifdef RC_FIN
  if (wp.x > 0.03) rcProj(vec2(-sx * p.z, -p.y) * it, vec2(-sx * dx.z, -dx.y) * it, vec2(-sx * dy.z, -dy.y) * it, cX, nX, oX);
  if (wp.y > 0.03) rcProj(p.xz * it, dx.xz * it, dy.xz * it, cY, nY, oY);
  if (wp.z > 0.03) rcProj(vec2(sz * p.x, -p.y) * it, vec2(sz * dx.x, -dx.y) * it, vec2(sz * dy.x, -dy.y) * it, cZ, nZ, oZ);
  vec3 sc = wp * (vec3(oX.b, oY.b, oZ.b) + 0.3) * step(0.03, wp); vec3 f = max(sc / max(max(sc.x, sc.y), max(sc.z, 1e-7)) - 0.5, 0.0); f /= max(dot(f, vec3(1.0)), 1e-6);
#else
  vec3 f = (wp.x > wp.y && wp.x > wp.z) ? vec3(1.0, 0.0, 0.0) : (wp.y > wp.z ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0));
  if (f.x > 0.5) rcProj(vec2(-sx * p.z, -p.y) * it, vec2(-sx * dx.z, -dx.y) * it, vec2(-sx * dy.z, -dy.y) * it, cX, nX, oX);
  else if (f.y > 0.5) rcProj(p.xz * it, dx.xz * it, dy.xz * it, cY, nY, oY);
  else rcProj(vec2(sz * p.x, -p.y) * it, vec2(sz * dx.x, -dx.y) * it, vec2(sz * dy.x, -dy.y) * it, cZ, nZ, oZ);
#endif
  col = f.x * cX + f.y * cY + f.z * cZ; ord = f.x * oX + f.y * oY + f.z * oZ;
  nW = f.x * vec3(0.0, nX.y, -sx * nX.x) + f.y * vec3(nY.x, 0.0, -nY.y) + f.z * vec3(sz * nZ.x, nZ.y, 0.0); }
`;
const F_ROC_COUL = `
vec3 pdNw; float pdAOi; float pdMouil;
{ vec3 p = vVw; vec3 N = normalize(vVn); vec3 gx = dFdx(p), gy = dFdy(p);
  vec3 mc; vec3 mn; vec3 mo; rcMega(p, N, gx, gy, mc, mn, mo);
  float vari = pdBruit(p * 0.29) * 0.6 + pdBruit(p * 0.083 + 7.1) * 0.4;   // clarté variée à grande échelle (3 à 14 m) : ± 10 %
  vec3 col = pow(mc, vec3(2.2)); col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 0.3) * 0.85 * (1.0 + 0.1 * (vari * 2.0 - 1.0));
  float aoD = mix(1.0, mo.r, 0.85);
  // pied de paroi : boue séchée sur le bas des parois (jusqu'à 0,5 m environ)
  float paroi = 1.0 - smoothstep(0.6, 0.9, abs(N.y));
  float pied = (1.0 - smoothstep(0.08, 0.55 + 0.25 * vari, p.y)) * paroi;
  col = mix(col, vec3(0.085, 0.076, 0.064), pied * 0.65);
  float rug = mix(mo.g, 0.95, pied * 0.5);
  // Roc mouillé (aspect ; distances et teintes : valeurs non validées). Le front et les 3 ou 4 premiers mètres de la
  // galerie reçoivent l'eau de forage (brume, éclaboussures) : roc plus sombre et luisant, surtout dans les creux du
  // relief où l'eau reste. Plus loin, le roc suinte par traînées verticales (eau de la roche sous les fissures) ;
  // près du front, la boue du pied des parois est mouillée. Avec le temps de forage (uHumid, 0 → 1 : lot 4), la zone
  // mouillée gagne vers l'entrée (de 4 à 7,5 m du front), le roc mouillé fonce et de nouvelles traînées apparaissent.
  float creux = 1.0 - smoothstep(0.3, 0.65, mo.b);
  float front = 1.0 - smoothstep(0.6, 4.0 + 3.5 * uHumid, p.x + 0.29 + (vari - 0.5) * 2.0);
  float trainee = smoothstep(0.62 - 0.07 * uHumid, 0.8, texture2D(pdBr, vec2((p.x + p.z) * 5.0, p.y * 0.35) / 64.0 + 0.37).r) * paroi * (0.45 + 0.55 * creux);
  float mouil = clamp(front * (0.45 + 0.2 * uHumid + 0.55 * creux) + trainee * 0.8 + pied * (0.25 + 0.6 * front), 0.0, 1.0);
  col *= 1.0 - (0.5 + 0.08 * uHumid) * mouil;
  rug = mix(rug, 0.24 + 0.24 * (1.0 - creux), mouil);
  diffuseColor.rgb = col * aoD; roughnessFactor = rug; metalnessFactor = 0.0;
  pdAOi = mo.r / max(aoD, 0.05); pdNw = normalize(N + mn * 1.35 * (1.0 - 0.4 * mouil)); pdMouil = mouil; }
`;

// Sol de la galerie : boue piétinée (relevé Poly Haven « Brown Mud 03 ») : un tour = 1,3 m, cellules de 0,6 m tournées
// au hasard ; teinte du relevé ramenée à 45 % vers le gris du roc, comme dans la visite.
export const F_SOL = `
uniform sampler2D phA; uniform sampler2D phB; uniform sampler2D pdBr; uniform float uHumid;
${F_COMMUN}
vec3 phHexT(vec2 v) { vec3 h = pdH3(vec3(v, 29.0)); return vec3(h.xy, h.z * 6.2831853); }
void phBoue(vec2 q, vec2 gx, vec2 gy, out vec3 cro, out vec2 n, out float h) {
  vec3 w; vec2 v1; vec2 v2; vec2 v3; pdHex(q * ${(1.3 / 0.6).toFixed(5)}, w, v1, v2, v3); vec3 T1 = phHexT(v1), T2 = phHexT(v2), T3 = phHexT(v3);
  vec2 q1 = pdRot(q, T1.z) + T1.xy, q2 = pdRot(q, T2.z) + T2.xy, q3 = pdRot(q, T3.z) + T3.xy;
  vec2 a1 = pdRot(gx, T1.z), b1 = pdRot(gy, T1.z), a2 = pdRot(gx, T2.z), b2 = pdRot(gy, T2.z), a3 = pdRot(gx, T3.z), b3 = pdRot(gy, T3.z);
  vec3 n1 = textureGrad(phB, q1, a1, b1).rgb, n2 = textureGrad(phB, q2, a2, b2).rgb, n3 = textureGrad(phB, q3, a3, b3).rgb;
  vec3 w2 = w * w, sc = w2 * w2 * w2 * (vec3(n1.b, n2.b, n3.b) + 0.25);
  vec3 f = max(sc / max(max(sc.x, sc.y), max(sc.z, 1e-7)) - 0.7, 0.0); f *= step(0.004, f / max(dot(f, vec3(1.0)), 1e-6)); f /= max(dot(f, vec3(1.0)), 1e-6);
  cro = vec3(0.0);
  if (f.x > 0.0) cro += f.x * textureGrad(phA, q1, a1, b1).rgb;
  if (f.y > 0.0) cro += f.y * textureGrad(phA, q2, a2, b2).rgb;
  if (f.z > 0.0) cro += f.z * textureGrad(phA, q3, a3, b3).rgb;
  n = f.x * pdRot(n1.xy * 2.0 - 1.0, -T1.z) + f.y * pdRot(n2.xy * 2.0 - 1.0, -T2.z) + f.z * pdRot(n3.xy * 2.0 - 1.0, -T3.z);
  h = f.x * n1.b + f.y * n2.b + f.z * n3.b; }
`;
const F_SOL_COUL = `
vec3 pdNw; float pdAOi; float pdMouil;
{ vec3 p = vVw; vec3 N = normalize(vVn); float up = smoothstep(0.6, 0.9, N.y);
  float b1 = pdBruit(p * 0.55), b2 = pdBruit(p * 1.7 + 3.1);
  vec3 col = mix(vec3(0.076, 0.067, 0.055), vec3(0.094, 0.085, 0.07), b1) * (0.84 + 0.32 * b2);   // boue tassée, marbrée
  vec3 cro; vec2 n; float h; phBoue(p.xz / 1.3, dFdx(p).xz / 1.3, dFdy(p).xz / 1.3, cro, n, h);
  vec3 phL = pow(cro.r, 2.2) * mix(vec3(1.0), vec3(1.266, 0.963, 0.585), 0.45) * (0.86 + 0.28 * b1) * (0.94 + 0.12 * b2) * mix(1.0, cro.b, 0.55);
  col = mix(col, phL, up);
  float rug = mix(0.88, clamp(cro.g * 1.1 + 0.1, 0.0, 1.0), up);
  // Eau dans les creux de la boue (aspect ; niveaux : valeurs non validées) : flaques lisses et sombres qui renvoient les
  // lampes, entourées de boue mouillée ; plus d'eau près du front (eau de forage) que vers l'entrée de la galerie.
  // Avec le temps de forage (uHumid), l'eau monte dans les creux : les flaques s'élargissent, surtout près du front.
  float niv = 0.22 + 0.34 * texture2D(pdBr, vec2(p.x * 0.42, p.z * 0.6) / 64.0 + 0.71).r
    + (0.18 + 0.1 * uHumid) * (1.0 - smoothstep(0.5, 4.0 + 3.0 * uHumid, p.x + 0.29)) + 0.05 * uHumid;
  float flq = up * (1.0 - smoothstep(niv - 0.045, niv + 0.01, h));
  float hum = up * (1.0 - smoothstep(niv, niv + 0.16, h));
  col *= (1.0 - 0.35 * hum) * (1.0 - 0.45 * flq);
  rug = mix(mix(rug, 0.38, hum), 0.05, flq);
  diffuseColor.rgb = col; roughnessFactor = rug; metalnessFactor = 0.0;
  pdAOi = mix(1.0, cro.b, 0.6 * up); pdNw = normalize(N + vec3(n.x, 0.0, -n.y) * up * (1.0 - flq)); pdMouil = max(0.4 * hum, flq); }
`;

// Surface mouillée : le film d'eau renvoie davantage l'environnement (reflet de la galerie éclairée), selon la part
// mouillée m (0 à 1) ; facteur 1 + 2,5 m : valeur d'aspect.
export const F_REFLET = (m) => `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
radiance *= 1.0 + 2.5 * ${m};
#endif`;

function matRoc(T, fin, H) {
  const m = new THREE.MeshStandardMaterial({ name: 'Roc_Galerie', roughness: 1, metalness: 0 });
  if (fin) m.defines = { RC_FIN: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { rcC: { value: T.c }, rcN: { value: T.n }, rcO: { value: T.o }, pdBr: { value: T.bruit }, uHumid: H.uHumid });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${F_ROC}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${F_ROC_COUL}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${F_NORMALE}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= pdAOi;')
      .replace('#include <lights_fragment_maps>', F_REFLET('pdMouil'));
  };
  m.customProgramCacheKey = () => 'pd-roc' + (fin ? '-fin' : '');
  return m;
}

function matSol(T, H) {
  const m = new THREE.MeshStandardMaterial({ name: 'Sol_Galerie', roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { phA: { value: T.a }, phB: { value: T.b }, pdBr: { value: T.bruit }, uHumid: H.uHumid });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${F_SOL}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${F_SOL_COUL}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${F_NORMALE}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= pdAOi;')
      .replace('#include <lights_fragment_maps>', F_REFLET('pdMouil'));
  };
  m.customProgramCacheKey = () => 'pd-sol';
  return m;
}

// Plancher encrassé à l'étape 18 (visite : inter_salete, niveaux [1,50 ; 0,85 ; 0,60 ; 0,50]) : crasse grise sur le bois,
// boue autour de la foreuse et sur le chemin, huile près de la foreuse, de la console et du groupe, plaques mouillées.
// Dessus du bois seulement (normale de la face : les madriers exportés ont des normales adoucies aux arêtes), sous uSaleHaut (0,62 m ; 0,70 avec la DR1500-U, plancher secondaire de 18 po).
export function bruitSale() {
  const n = 64, d = new Uint8Array(n * n);
  let g = 90211;
  for (let i = 0; i < d.length; i++) { g = (g * 16807) % 2147483647; d[i] = g & 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const F_SALE = `
varying vec3 vVw; varying vec3 vVn;
uniform float uSaleHaut; uniform sampler2D uSaleBruit; uniform float uHumid; vec4 sM; float sEau;
const vec4 uSale = vec4(1.50, 0.85, 0.60, 0.50);
float sq(float x) { return x * x; }   // pow(x, 2.0) n'est pas défini pour x < 0
float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(uSaleBruit, (i + f + 0.5) / 64.0).r; }
float sF(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++) { s += a * sN(p); p = p * 2.03 + 17.0; a *= 0.5; } return s / 0.9375; }
vec4 saleMasques() {
  vec2 q = vVw.xz; float haut = smoothstep(0.55, 0.9, abs(normalize(cross(dFdx(vVw), dFdy(vVw))).y)) * step(vVw.y, uSaleHaut) * step(q.x, 9.72);
  float foreuse = exp(-sq(max(q.x - 3.2, 0.0) / 2.6)) * exp(-sq((q.y + 0.95) / 1.5));
  float chemin = exp(-sq((q.y - 0.15) / 0.75)) * (0.55 + 0.45 * exp(-sq(max(q.x - 5.0, 0.0) / 3.0)));
  float groupe = exp(-sq((q.x - 8.4) / 1.5)) * exp(-sq((q.y + 1.3) / 0.75));
  float console = exp(-sq((q.x - 5.6) / 0.8)) * exp(-sq((q.y + 1.2) / 0.6));
  float n1 = sF(q * 1.6), n2 = sF(q * 4.7 + 3.1), n3 = sF(q * 12.0 + 9.0), n4 = sF(q * 0.55 + 21.0);
  float zoneB = clamp(0.25 + 0.95 * foreuse + 0.55 * chemin, 0.0, 1.4);
  float seuilB = 0.80 - 0.42 * uSale.y * zoneB;
  float boue = smoothstep(seuilB, seuilB + 0.055, n1 * 0.56 + n2 * 0.27 + n3 * 0.17) * clamp(uSale.y * 1.6, 0.0, 1.0);
  boue *= 0.72 + 0.28 * smoothstep(0.25, 0.75, sN(q * 23.0 + 5.0));
  boue = max(boue, smoothstep(0.55, 0.9, foreuse * uSale.y * (0.6 + 0.6 * n1)) * 0.9);
  float zoneH = clamp(0.08 + 0.9 * foreuse + 0.8 * groupe + 0.6 * console, 0.0, 1.2);
  float seuilH = 0.84 - 0.40 * uSale.z * zoneH;
  float huile = smoothstep(seuilH, seuilH + 0.035, sF(q * 2.9 + 41.0) * 0.75 + n3 * 0.25) * clamp(uSale.z * 1.8, 0.0, 1.0);
  float crasse = clamp(uSale.x * clamp(0.30 + 0.55 * n4 + 0.45 * chemin + 0.35 * foreuse - 0.25 * n2, 0.0, 1.0), 0.0, 1.0);
  float mouille = uSale.w * smoothstep(0.42 - 0.12 * uHumid, 0.62, n4 * 0.6 + n1 * 0.4 + (0.25 + 0.15 * uHumid) * foreuse);
  // eau de forage (aspect ; étendue : valeur non validée) : l'eau boueuse sort au collet, descend le front et s'étale sur
  // l'avant du plancher, sous la foreuse (axe des tiges en z ≈ −1,07 dans la visite), puis vers l'arrière en s'amincissant ;
  // avec le temps de forage (uHumid), le film d'eau s'étale plus loin vers l'arrière et sur les côtés
  float jet = exp(-sq(max(q.x - 0.1, 0.0) / (1.7 + 1.5 * uHumid))) * exp(-sq((q.y + 1.07) / (0.8 + 0.3 * uHumid + 0.35 * min(q.x, 2.0))));
  sEau = smoothstep(0.32, 0.55, jet * (0.7 + 0.6 * n1) + 0.22 * (n2 - 0.5)) * haut;
  return vec4(boue, huile, crasse, mouille) * haut; }
`;
const F_SALE_COUL = `
sM = saleMasques();
{ vec3 sBois = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.30, 0.59, 0.11))), 0.75) * vec3(0.44, 0.42, 0.40), sM.z);
  vec3 sBoue = mix(vec3(0.115, 0.10, 0.085), vec3(0.045, 0.04, 0.035), sM.w) * (0.86 + 0.28 * sN(vVw.xz * 37.0));
  sBois = mix(sBois, sBoue, sM.x * 0.92);
  sBois = mix(sBois, sBois * vec3(0.5, 0.5, 0.52) + vec3(0.012, 0.011, 0.01), sEau);   // bois et boue détrempés : plus sombres
  diffuseColor.rgb = mix(sBois, vec3(0.018, 0.015, 0.012), sM.y * 0.88); }
`;
// boue des plaques mouillées un peu luisante ; film d'eau de forage presque lisse (reflets des lampes du toit)
const F_SALE_RUGO = 'roughnessFactor = mix(roughnessFactor, mix(0.96, 0.34, sM.w), sM.x * 0.9); roughnessFactor = mix(roughnessFactor, 0.22, sM.y * 0.9);'
  + ' roughnessFactor = mix(roughnessFactor, 0.5, sM.w * (1.0 - sM.x) * 0.6); roughnessFactor = mix(roughnessFactor, 0.1, sEau * 0.92);';

function salir(m, U) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${F_SALE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${F_SALE_COUL}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${F_SALE_RUGO}`)
      .replace('#include <lights_fragment_maps>', F_REFLET('sEau'));
  };
  m.customProgramCacheKey = () => 'pd-sale';
}

// Outils au mur, leurs supports et tiges du rack : neufs et un peu sales, jamais rouillés (choix de François). Les tiges
// prennent l'acier gris de celles des foreuses ; traces grasses et voile de poussière de roc, plus épais sur les dessus
// (teintes et quantités : valeurs d'aspect, non validées). Les clés à tuyau ont les textures du catalogue (dans les .glb).
const ACIER_NEUF = { rodWorn: 0x888b8d, rodRust: 0x7f8285, rodRustDark: 0x707376, rodDull: 0x797c7f };
const F_OUTIL = `
{ vec3 oN = normalize(cross(dFdx(vVw), dFdy(vVw))), oA = abs(oN);
  vec2 oP = oA.y > 0.7 ? vVw.xz : (oA.x > oA.z ? vVw.zy : vVw.xy);
  diffuseColor.rgb *= 1.0 - 0.32 * smoothstep(0.50, 0.78, sF(oP * 9.0 + 3.7));
  float oV = clamp(0.06 + 0.22 * sF(oP * 4.3 + 11.0) + 0.26 * max(oN.y, 0.0), 0.0, 0.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.215, 0.20, 0.175) * (0.8 + 0.4 * sN(oP * 60.0)), oV); }
`;

function outilSale(m, U) {
  if (ACIER_NEUF[m.name]) m.color.setHex(ACIER_NEUF[m.name]);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${F_SALE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${F_OUTIL}`);
  };
  m.customProgramCacheKey = () => 'pd-outil';
}

// Treillis et sangles à 2 cm d'un roc éclairé : le roc leur renvoie la lumière par derrière (visite, L52.REBOND_SOUTIEN 0,6) :
// une part de la lumière directe reçue (ombres comprises), sans direction.
// L'occlusion ambiante du post-traitement (GTAO, ordinateur) noircissait les fils, à 2 cm du roc : ils sont retirés de
// sa passe de profondeur et de normales (matière de remplacement de la scène), ils prennent l'occlusion du roc derrière eux.
export function horsOcclusion(o) {
  let n = null;
  o.onBeforeRender = (r, scene, cam, geo) => { if (scene.overrideMaterial) { n = geo.drawRange.count; geo.drawRange.count = 0; } };
  o.onAfterRender = (r, scene, cam, geo) => { if (n !== null) { geo.drawRange.count = n; n = null; } };
}

// Treillis et sangles salis par la poussière de la galerie (teinte × 0,82) et, près du front, mouillés par la brume de
// forage : plus sombres et luisants, comme le roc derrière eux (distances et teintes : valeurs d'aspect, non validées).
const F_TREILLIS = `
float trMouil;
{ float front = 1.0 - smoothstep(0.6, 4.0 + 3.5 * uHumid, vVw.x + 0.29);
  trMouil = front;
  diffuseColor.rgb *= 0.82 * (1.0 - 0.4 * front); }
`;

function rebond(m, H) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHumid = H.uHumid;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${V_PARS}\nuniform float uHumid;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${F_TREILLIS}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, trMouil);')
      .replace('#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
          'vec3 irradiance = dotNL * directLight.color;\n\treflectedLight.directDiffuse += 0.6 * directLight.color * BRDF_Lambert( material.diffuseColor );'));
  };
  m.customProgramCacheKey = () => 'pd-rebond';
}

// Luminaires DEL du toit (place-travail.glb : corps et diffuseur de chaque luminaire de la visite, aucune pièce ajoutée).
// Le diffuseur éclaire plus fort (sur ordinateur, le halo du post-traitement le prend) et chaque luminaire reçoit un faux
// halo : lumière diffusée par l'air humide de la galerie (brume d'eau de forage, poussière). Sans lumière de plus (le
// nombre de lumières ne change jamais) : un carré tourné vers la caméra par luminaire, tous dans un seul maillage (un
// appel de dessin), avancé de 0,5 m vers la caméra pour passer devant le corps du luminaire (ce qui est entre la caméra
// et la lampe le cache toujours), éteint par le brouillard au loin et tout près de la caméra.
// Intensité, taille et avancée : valeurs d'aspect (non validées).
export const DENSITE_BROUILLARD = 0.043;

export function halosLuminaires(groupe, diffuseurs, qualite, H) {
  const v = new THREE.Vector3(), lampes = [];
  for (const o of diffuseurs) {
    // diffuseurs fondus en un seul maillage : regroupés par luminaire (écart de plus de 0,6 m le long de la galerie)
    o.material.emissiveIntensity = 5;
    const p = o.geometry.attributes.position, pts = [];
    for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
    pts.sort((a, b) => a.x - b.x);
    let b = null;
    for (const q of pts) {
      if (!b || q.x - b.max.x > 0.6) lampes.push((b = new THREE.Box3()));
      b.expandByPoint(q);
    }
  }
  if (!lampes.length) return;
  const n = lampes.length, centre = new Float32Array(n * 12), coin = new Float32Array(n * 8), index = [];
  lampes.forEach((b, k) => {
    b.getCenter(v);
    v.y = b.min.y - 0.05;
    groupe.worldToLocal(v); // (le maillage est dans le groupe du décor, tourné)
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], c) => { centre.set([v.x, v.y, v.z], (k * 4 + c) * 3); coin.set([x, y], (k * 4 + c) * 2); });
    index.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(centre, 3));
  geo.setAttribute('coin', new THREE.BufferAttribute(coin, 2));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    name: 'Halo_Luminaire',
    uniforms: {
      couleur: { value: new THREE.Color(1, 0.95, 0.88) }, force: { value: qualite.post ? 0.55 : 0.75 },
      taille: { value: 1.25 }, avance: { value: 0.5 }, densite: { value: DENSITE_BROUILLARD },
    },
    vertexShader: `
      attribute vec2 coin; uniform float taille, avance, densite; varying vec2 vC; varying float vF;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = length(mv.xyz);
        mv.xyz += normalize(-mv.xyz) * min(avance, d * 0.4);
        mv.xy += coin * taille;
        vC = coin;
        vF = exp(-d * d * densite * densite) * smoothstep(0.8, 2.2, d);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 couleur; uniform float force; varying vec2 vC; varying float vF;
      void main() {
        float r2 = dot(vC, vC);
        if (r2 >= 1.0 || vF < 0.003) discard;
        // cœur serré et longue traîne douce, nulle au bord
        float a = (0.85 * exp(-r2 * 26.0) + 0.32 * exp(-r2 * 4.0)) * (1.0 - r2);
        gl_FragColor = vec4(couleur * (a * force * vF), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const halos = new THREE.Mesh(geo, mat);
  halos.name = 'halos-luminaires';
  halos.frustumCulled = false; // (sommets déplacés dans le nuanceur)
  halos.renderOrder = 4;
  groupe.add(halos);

  // Faisceaux sous les luminaires (lot 4) : la lumière des projecteurs DEL traverse l'air humide et poussiéreux et
  // dessine un cône pâle jusqu'à mi-hauteur de la galerie, plus net quand la brume de forage monte (faisceaux.js).
  // Un cône par luminaire, tous dans un seul maillage (un appel de dessin) ; sommet sous le diffuseur, 3,4 m de long,
  // 1,5 m de plus de rayon au bout (valeurs d'aspect, non validées).
  const cones = lampes.map((b) => {
    b.getCenter(v);
    const r0 = Math.max(0.12, 0.35 * Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z));
    v.y = b.min.y - 0.02;
    groupe.worldToLocal(v);
    return geoCone(r0, r0 + 1.5, 3.4, 24, 4).translate(v.x, v.y, v.z);
  });
  const faisceaux = new THREE.Mesh(mergeGeometries(cones), matFaisceau({ force: qualite.post ? 0.085 : 0.22, serre: 1.6 }));
  faisceaux.name = 'faisceaux-luminaires';
  faisceaux.renderOrder = 4;
  faisceauHorsOcclusion(faisceaux);
  groupe.add(faisceaux);
}

// Galerie de la visite (repère de la visite) : front (x −0,29) ; galerie soutenue jusqu'à x 18,25 (lampe d'entrée en
// x 17) ; parois à ±2,3 m (treillis), toit à 4,25 m (treillis) au-dessus du plancher de forage.
const GALERIE = { x0: -0.29, x1: 17.0, demi: 2.2, toit: 4.2 };

/** Place de travail et équipement de la foreuse (« stm » ou « dr »), tournés dans le repère de la simulation.
 *  Rend { groupe, limites, front, eclairer(sc) }. */
export async function chargerPlancher({ qualite, foreuse = 'stm', progres = () => {} }) {
  const base = new URL('plancher/', document.baseURI);
  const u = (f) => new URL(fichier(f), base).href;
  const k = qualite.niveau === 'haute' ? '2k' : '1k';
  progres(0.05, 'Place de travail de la visite');
  const [pdt, eq, rc, rn, ro, sa, sb] = await Promise.all([
    glb(u('place-travail.glb')),
    glb(u(`equipement-${foreuse}.glb`)),
    image(u(`roc-couleur-${k}.webp`), false),
    image(u(`roc-normale-${k}.webp`), false),
    image(u(`roc-ord-${k}.webp`), false),
    image(u('sol-cro-1k.webp'), false),
    image(u('sol-nnr-1k.webp'), false),
  ]);
  progres(0.2, 'Roc, boue et plancher encrassé');
  const groupe = new THREE.Group();
  groupe.name = 'plancher';
  groupe.add(pdt, eq);
  groupe.rotation.y = Math.PI;
  groupe.position.x = X_VISITE;

  const bruit = bruitSale(); // (bruit de valeur 64 × 64 : traînées du roc, flaques du sol, plancher encrassé)
  // humidité de la galerie (0 → 1 avec le temps de forage) et brume dans l'air (eau de forage) : uniformes communs à
  // toutes les matières du décor qui les lisent (réglés par humidite(), sans recompiler)
  const H = { uHumid: { value: 0 }, uBrume: BRUME };
  const roc = matRoc({ c: rc, n: rn, o: ro, bruit }, qualite.niveau !== 'basse', H);
  const sol = matSol({ a: sa, b: sb, bruit }, H);
  const U = { uSaleHaut: { value: foreuse === 'dr' ? 0.70 : 0.62 }, uSaleBruit: { value: bruit }, uHumid: H.uHumid };
  const vus = new Set();
  const lumieres = [], diffuseurs = [];
  groupe.traverse((o) => {
    if (o.isLight) { lumieres.push(o); return; }
    if (!o.isMesh) return;
    const nom = o.material?.name || '';
    // diffuseurs des luminaires DEL du toit : seule matière sans nom à émission blanche de la visite
    if (!nom && o.material.emissive?.getHex() === 0xffffff) diffuseurs.push(o);
    if (nom === 'Roc_Galerie') o.material = roc;
    else if (nom === 'Sol_Galerie') o.material = sol;
    else if (!vus.has(o.material)) {
      vus.add(o.material);
      if (/^wood/.test(nom) && o.material.map) salir(o.material, U);
      else if (/^(Treillis_|Sangle_Acier)/.test(nom)) rebond(o.material, H);
      else if (ACIER_NEUF[nom] || /^(Support_pipewrench|Rack_outil)/.test(o.name)) outilSale(o.material, U);
    }
    if (/^(Treillis_|Sangle_Acier)/.test(nom)) horsOcclusion(o);
    o.receiveShadow = true;
    // roc, sol, treillis, sangles et plaques : pas d'ombres portées (lignes parasites, coût) ; le reste en porte
    o.castShadow = qualite.ombres && !/^(Roc_|Sol_|Treillis_|Sangle_|Plaque_Boulon)/.test(o.material.name || '');
  });
  for (const l of lumieres) l.parent.remove(l);
  groupe.updateMatrixWorld(true);
  if (foreuse === 'stm') {
    // Boulon d'ancrage de la plaque de pied (décor de la visite, parallèle aux tiges) : la visite le posait pour une
    // plaque enfoncée dans le roc ; plaque contre le roc, son corps dépassait de 1,75 cm à travers elle. Il est poussé
    // de 2,5 cm dans le roc, le long de l'axe des tiges (30° vers le bas). L'autre boulon (z < 0,5) ne bouge pas.
    const d = new THREE.Vector3(Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6), 0).multiplyScalar(0.025), v = new THREE.Vector3();
    groupe.traverse((o) => {
      if (!o.isMesh || !/^boulon-ancrage/.test(o.name) || new THREE.Box3().setFromObject(o).getCenter(v).z < 0.5) return;
      o.position.copy(o.parent.worldToLocal(o.getWorldPosition(v).add(d)));
    });
    groupe.updateMatrixWorld(true);
  }
  halosLuminaires(groupe, diffuseurs, qualite, H);
  // rack à tiges : rallonges de la patte du bas retirées, bouts mâles filetés des tiges (rack-tiges.js)
  groupe.userData.rack = retoucherRack(groupe, pdt);
  // bidon de graisse à filets : refait d'après le catalogue (l'export l'avait trop allégé, seau-graisse.js)
  groupe.userData.seau = retoucherSeau(groupe, pdt, qualite);
  // buse du boyau enroulé à la paroi : l'ancienne lance retirée, la buse réglable du catalogue (buse-boyau.js)
  groupe.userData.buse = retoucherBuse(groupe, pdt, qualite);

  return {
    groupe,
    limites: { forme: 'boite', x0: X_VISITE - GALERIE.x1, x1: X_VISITE - GALERIE.x0 - 0.35, demi: GALERIE.demi, hauteur: GALERIE.toit },
    front: X_VISITE - GALERIE.x0,
    eclairer: (sc) => eclairer(sc, qualite),
    /** Humidité de la galerie h (0 → 1, grandit avec le temps de forage) et brume b (0 → 1, eau de forage qui coule). */
    humidite(h, b = 0) { H.uHumid.value = h; H.uBrume.value = b; },
    uniformes: H,
  };
}

// ---------------------------------------------------------------- éclairage de la visite (version 247, L52)

// Lampes de la visite (valeurs lues dans la page à l'étape 18, lampes physiques : candelas, décroissance en 1/d²) :
// trois projecteurs DEL d'aire au toit au-dessus du plancher (x 2,2 ; 5,6 ; 8,7), le projecteur sur trépied de la pile
// de madriers, la lampe de l'entrée, une lumière de rebond douce au milieu de la place, un ciel-sol faible ; brouillard
// de galerie de 10 à 28 m ; exposition 0,74. La frontale du visiteur (cône de 4°) n'est pas reprise.
function spot(I, pos, cible, angle, penombre, portee) {
  const l = new THREE.SpotLight(0xffffff, I, portee, angle, penombre, 2);
  l.position.set(...sim(...pos));
  l.target.position.set(...sim(...cible));
  return l;
}

function eclairer(sc, qualite) {
  const { scene, renderer, projecteur, appoint, hemi } = sc;
  // visite : 0,74 ; avec le post-traitement (occlusion, vignettage) un peu plus pour garder la même clarté
  renderer.toneMappingExposure = qualite.post ? 0.85 : 0.74;
  // Brouillard de galerie (air humide et poussiéreux) : exponentiel, à peine sensible sur la place de travail (4 % à 5 m,
  // 11 % à 8 m), la moitié vers 17 m, le fond de la galerie s'y perd (valeurs d'aspect). Le fond de la scène a la couleur
  // du brouillard : une ouverture lointaine ne se découpe plus en noir sur une galerie grise.
  const brouillard = new THREE.Color(0x181b1e);
  scene.background = brouillard.clone();
  scene.fog = new THREE.FogExp2(brouillard, DENSITE_BROUILLARD);
  scene.environmentIntensity = 0.2;
  hemi.color.setRGB(0.502, 0.5255, 0.549, THREE.LinearSRGBColorSpace);
  hemi.groundColor.setRGB(0.4784, 0.4314, 0.3765, THREE.LinearSRGBColorSpace);
  // lot 4 : ciel-sol baissé (0,3 → 0,22) pour un éclairage moins plat (le roc entre les lampes et le dessous des
  // machines plus sombres) ; la console, la porte et les personnes restent éclairées par l'appoint (valeur d'aspect)
  hemi.intensity = 0.22;
  // le contre-jour bleuté de la scène commune n'existe pas dans la visite
  scene.traverse((o) => { if (o.isDirectionalLight) o.intensity = 0; });
  // projecteur de travail de la scène = projecteur du toit au-dessus de la foreuse (il porte les ombres)
  projecteur.color.set(0xffffff);
  projecteur.intensity = 100;
  projecteur.distance = 20;
  projecteur.decay = 2;
  projecteur.angle = 1.2;
  projecteur.penumbra = 0.8;
  projecteur.position.set(...sim(2.2, 4.32, -0.3));
  projecteur.target.position.set(...sim(2.2, 0, -0.3));
  projecteur.shadow.camera.near = 0.5;
  projecteur.shadow.camera.far = 12;
  projecteur.shadow.focus = 0.72;
  // lumière d'appoint = rebond du plancher (neutre). Visite : sans décroissance dans 5 m, nulle à 9 m ; lot 4 : décroît
  // avec la distance (1/d) pour donner du relief à la place de travail (plus claire au milieu, autour de la console,
  // de la porte de l'enceinte et des personnes ; plus sombre vers le fond et l'entrée), même clarté qu'avant à 2,2 m
  // (valeurs d'aspect, non validées)
  appoint.color.setRGB(1, 0.9725, 0.9412, THREE.LinearSRGBColorSpace);
  appoint.intensity = 2.2;
  appoint.distance = 10;
  appoint.decay = 1;
  appoint.position.set(...sim(5.0, 3.3, 0));
  const autres = [
    spot(100, [5.6, 4.16, 0.2], [5.6, 0, 0.2], 1.2, 0.8, 20),
    spot(55, [8.7, 4.06, 0], [8.7, 0, 0], 1.2, 0.8, 20),
    spot(75, [13.9, 2.15, -1.75], [11.4, 0.2, 0.9], 0.74, 0.5, 27.2),
    spot(90, [17, 4.09, 0.55], [17, 0, 0.55], 1.4, 0.85, 16),
  ];
  if (qualite.niveau === 'haute') { // le projecteur du groupe hydraulique porte aussi des ombres (ordinateur)
    const l = autres[1];
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.camera.near = 0.5;
    l.shadow.camera.far = 12;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.02;
  }
  for (const l of autres) scene.add(l, l.target);
}

// ---------------------------------------------------------------- dead man (étiquette 3D)

/** Centre du dead man du décor (repère de la simulation) : la poignée d'homme mort jaune (dead-man du catalogue,
 *  Tormach 51213) suspendue au treillis de la paroi, avec son câble enroulé, à plus de 1,5 m de la foreuse (même place
 *  pour la STM-1500 et la DR1500-U). Ce n'est pas une pièce de la foreuse. Repris du maillage de matière
 *  « dead-man-jaune » ; à défaut, place relevée sur le décor. */
export function centreDeadMan(groupe) {
  let o = null;
  groupe?.traverse((m) => { if (!o && m.isMesh && m.material?.name === 'dead-man-jaune') o = m; });
  if (!o) return new THREE.Vector3(-0.39, 1.45, -2.38);
  o.updateWorldMatrix(true, false);
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
  return o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
}

/** Repère « Dead man » des étiquettes 3D (etiquettes.js), pareil pour les deux foreuses. */
export function repereDeadMan(groupe, etapes) {
  const P = centreDeadMan(groupe);
  return {
    id: 'dead-man', nom: 'Dead man', etapes, point: (c) => c.copy(P),
    texte: 'Boîtier jaune suspendu au treillis de la paroi, avec son câble enroulé, à plus de 1,5 m de la foreuse : ce n\'est pas une pièce de la foreuse. Pour qu\'une fonction hydraulique marche, soit tout le monde sort de l\'enceinte (porte fermée), soit le travailleur actionne le dead man.',
    source: 'Consigne de la place de forage ; poignée d\'homme mort Tormach 51213 (catalogue, dead-man), décor de la Visite Plancher MRI',
  };
}
