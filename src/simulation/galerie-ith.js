// Galerie où travaille la Cubex MRI 5200 (forage fond-de-trou) : même roc, même boue et même éclairage que la galerie des
// foreuses au diamant (plancher.js : relevés de roc et de boue, nuanceurs, halos des luminaires), sur une galerie voûtée
// construite ici, sans modèle à télécharger (seulement les images déjà servies par la page).
//   - roc : volée après volée (évasement d'environ 3,5 m), blocs et creux, éboulis au pied des parois ;
//   - soutènement : grillage soudé (mailles de 10 cm) et boulons à plaque ;
//   - sol : boue, ornières remplies d'eau, plus mouillé près du collet, contact des machines avec le sol ;
//   - bouts : la galerie continue et tourne au-delà de la zone de travail ; ses lampes lointaines sont calculées par
//     sommet (aucune lumière de plus à l'écran).
// Dimensions du relief, du soutènement et des ornières : valeurs d'aspect, non validées.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fichier } from './outils.js';
import { PROFIL } from './scene.js';
import { BRUME } from './faisceaux.js';
import { DENSITE_BROUILLARD, F_ROC, F_SOL, F_REFLET, bruitSale, halosLuminaires, horsOcclusion, image } from './plancher.js';

const RAYON = 10;     // rayon des courbes aux deux bouts (m)
const SUITE = 15;     // longueur de galerie au-delà de la zone de travail, à chaque bout (m)
const VOLEE = 3.5;    // longueur d'une volée (m)
const BAS_GRILLE = 1.35; // bas du grillage au-dessus du sol (m)
const PAS_LAMPE = 5;  // écart des luminaires (m)

// ---------------------------------------------------------------- bruits

const fract = (x) => x - Math.floor(x);
const h2 = (x, y, g = 0) => fract(Math.sin(x * 127.1 + y * 311.7 + g * 74.7) * 43758.5453);
function bruit(x, y, g = 0) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = h2(i, j, g), b = h2(i + 1, j, g), c = h2(i, j + 1, g), d = h2(i + 1, j + 1, g);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Blocs de roc : facettes planes inclinées (cellules), raccordées sur quelques centimètres ; environ −0,5 à 0,5. */
function blocs(x, y, g) {
  const i = Math.floor(x), j = Math.floor(y);
  let s = 0, p = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const ci = i + a, cj = j + b;
    const dx = x - ci - h2(ci, cj, g), dy = y - cj - h2(ci, cj, g + 1);
    const w = Math.exp(-11 * Math.hypot(dx, dy));
    s += w * (h2(ci, cj, g + 2) - 0.5 + dx * (h2(ci, cj, g + 3) - 0.5) + dy * (h2(ci, cj, g + 4) - 0.5));
    p += w;
  }
  return s / p;
}
/** Recul du roc derrière le profil théorique (m, toujours positif : rien n'entre dans la zone de travail). */
function relief(l, s) {
  const volee = fract(l / VOLEE + 0.12 * (bruit(s * 0.5, 3.3, 9) - 0.5));
  return 0.02 + 0.15 * volee * lisse(1, 0.9, volee) + 0.24 * bruit(l * 0.42, s * 0.42, 1)
    + 0.34 * (blocs(l * 0.85, s * 1.05, 20) + 0.5) * 0.8 + 0.09 * (blocs(l * 2.3 + 5, s * 2.6, 30) + 0.5);
}

// ---------------------------------------------------------------- matières

const V_PARS = 'attribute vec3 ecl; varying vec3 vEcl; varying vec3 vVw; varying vec3 vVn;';
const V_CODE = `vEcl = ecl; { vVw = (modelMatrix * vec4(transformed, 1.0)).xyz; vVn = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz); }`;
const F_NORMALE = 'normal = normalize((viewMatrix * vec4(pdNw, 0.0)).xyz);';
// lampes lointaines : éclairement (vecteur) calculé par sommet, reçu selon le relief fin du roc
const F_ECL = (n) => `totalEmissiveRadiance += diffuseColor.rgb * max(dot(${n}, vEcl), 0.0);`;

// Roc (reprise de F_ROC_COUL de plancher.js, zone mouillée autour du collet au lieu du front de la galerie)
const F_ROC_ITH = `
vec3 pdNw; float pdAOi; float pdMouil;
{ vec3 p = vVw; vec3 N = normalize(vVn);
  vec3 mc; vec3 mn; vec3 mo; rcMega(p, N, dFdx(p), dFdy(p), mc, mn, mo);
#ifdef RC_FIN
  float vari = pdBruit(p * 0.29) * 0.6 + pdBruit(p * 0.083 + 7.1) * 0.4;
#else
  float vari = texture2D(pdBr, vec2(p.x + p.z * 0.7, p.y + p.z * 0.4) * 0.29 / 64.0).r * 0.7 + 0.15;
#endif
  vec3 col = pow(mc, vec3(2.2)); col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 0.3) * 0.85 * (0.85 + 0.3 * vari);
  float aoD = mix(1.0, mo.r, 0.85);
  float paroi = 1.0 - smoothstep(0.6, 0.9, abs(N.y));
  float pied = 1.0 - smoothstep(0.1, 0.6 + 0.5 * vari, p.y);
  col = mix(col, vec3(0.085, 0.076, 0.064), pied * 0.6);
  float creux = 1.0 - smoothstep(0.3, 0.65, mo.b);
  float pres = 1.0 - smoothstep(2.0, 5.0, distance(p.xz, uCollet) + (vari - 0.5) * 2.0 + p.y * 0.5);
  float trainee = smoothstep(0.58, 0.78, texture2D(pdBr, vec2((p.x + p.z) * 5.0, p.y * 0.35) / 64.0 + 0.37).r) * paroi * (0.45 + 0.55 * creux);
  float mouil = clamp(pres * (0.3 + 0.5 * creux) + trainee * 0.8 + pied * 0.35, 0.0, 1.0);
  col *= 1.0 - 0.5 * mouil;
  roughnessFactor = mix(mix(mo.g, 0.95, pied * 0.5), 0.24 + 0.24 * (1.0 - creux), mouil); metalnessFactor = 0.0;
  diffuseColor.rgb = col * aoD;
  pdAOi = mo.r / max(aoD, 0.05); pdNw = normalize(N + mn * 1.35 * (1.0 - 0.4 * mouil)); pdMouil = mouil;
  ${F_ECL('pdNw')} }
`;
// Qualité basse : relevé lu une fois au lieu de trois à neuf (sans pavage hexagonal), répété tous les 2 m
// (en miroir, la symétrie se voyait) ; variation à grande échelle lue dans la texture de bruit. Roc deux fois moins coûteux.
const F_ROC_LEGER = () => {
  const a = F_ROC.indexOf('void rcProj('), b = F_ROC.indexOf('// X : front');
  if (a < 0 || b < 0) return F_ROC;
  return `${F_ROC.slice(0, a)}void rcProj(vec2 q, vec2 gx, vec2 gy, out vec3 c, out vec2 n, out vec3 o) {
  c = textureGrad(rcC, q, gx, gy).rgb; n = textureGrad(rcN, q, gx, gy).xy * 2.0 - 1.0; o = textureGrad(rcO, q, gx, gy).rgb; }
${F_ROC.slice(b)}`;
};
// Sol (reprise de F_SOL_COUL) : vOrn = eau gardée par les ornières (0 à 1), vContact = ombre de contact des machines
const F_SOL_ITH = `
vec3 pdNw; float pdAOi; float pdMouil;
{ vec3 p = vVw; vec3 N = normalize(vVn); float up = smoothstep(0.6, 0.9, N.y);
  float b1 = pdBruit(p * 0.55), b2 = pdBruit(p * 1.7 + 3.1);
  vec3 col = mix(vec3(0.076, 0.067, 0.055), vec3(0.094, 0.085, 0.07), b1) * (0.84 + 0.32 * b2);
  vec3 cro; vec2 n; float h; phBoue(p.xz / 1.3, dFdx(p).xz / 1.3, dFdy(p).xz / 1.3, cro, n, h);
  vec3 phL = pow(cro.r, 2.2) * mix(vec3(1.0), vec3(1.266, 0.963, 0.585), 0.45) * (0.86 + 0.28 * b1) * (0.94 + 0.12 * b2) * mix(1.0, cro.b, 0.55);
  col = mix(col, mix(phL, col, 0.35), up) * 0.55; // boue de galerie mouillée, plus sombre que celle de la place de travail au diamant
  float rug = mix(0.88, clamp(cro.g * 1.1 + 0.1, 0.0, 1.0), up);
  float niv = 0.19 + 0.34 * texture2D(pdBr, vec2(p.x * 0.42, p.z * 0.6) / 64.0 + 0.71).r
    + 0.16 * (1.0 - smoothstep(0.6, 3.5, distance(p.xz, uCollet))) + 0.42 * vOrn;
  float flq = up * (1.0 - smoothstep(niv - 0.07, niv + 0.01, h));
  float hum = up * (1.0 - smoothstep(niv, niv + 0.16, h));
  col *= (1.0 - 0.28 * hum) * (1.0 - 0.3 * flq);
  diffuseColor.rgb = col * vContact; roughnessFactor = mix(mix(rug, 0.55, hum), 0.06, flq * flq); metalnessFactor = 0.0;
  pdAOi = mix(1.0, cro.b, 0.6 * up) * vContact; pdNw = normalize(mix(N + vec3(n.x, 0.0, -n.y) * up, vec3(0.0, 1.0, 0.0), flq)); // eau : à plat pdMouil = max(0.4 * hum, flq) * vContact;
  ${F_ECL('pdNw')} }
`;

function mouille(nom, uniforms, parsV, codeV, parsF, codeF, cle, defines) {
  const m = new THREE.MeshStandardMaterial({ name: nom, roughness: 1, metalness: 0 });
  if (defines) m.defines = defines;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}\n${parsV}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}\n${codeV}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec2 uCollet; varying vec3 vEcl;\n${parsF}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${codeF}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${F_NORMALE}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= pdAOi;')
      .replace('#include <lights_fragment_maps>', F_REFLET('pdMouil'));
  };
  m.customProgramCacheKey = () => cle;
  return m;
}

/** Acier du soutènement (plaques, corps des luminaires) : couleur par sommet, lampes lointaines par sommet. */
function matAcier() {
  const m = new THREE.MeshStandardMaterial({ name: 'Plaque_Boulon_ITH', vertexColors: true, roughness: 0.75, metalness: 0.25 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEcl; varying vec3 vVn;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${F_ECL('normalize(vVn)')}`);
  };
  m.customProgramCacheKey = () => 'ith-acier';
  return m;
}

/** Grillage soudé : fils (rouge) et leur ombre douce sur le roc (vert), 4 mailles de 10 cm par tuile. La couverture est
 *  moyennée par les niveaux de la texture : au loin le grillage pâlit au lieu de scintiller, même sans anticrénelage. */
function matGrillage(aniso) {
  const n = 512, d = new Uint8Array(n * n * 4), M = n / 4;
  const ligne = (u, c, l, flou) => { const e = Math.abs(((u - c + M * 1.5) % M) - M / 2); return 1 - lisse(l - flou, l + flou, e); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4;
    d[o] = 255 * Math.max(ligne(x, M / 2, 3.1, 0.8), ligne(y, M / 2, 3.1, 0.8));
    d[o + 1] = 255 * Math.max(ligne(x, M / 2 + 9, 5, 5), ligne(y, M / 2 + 14, 5, 5));
    d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ name: 'Grillage_ITH', color: 0x9a9d9e, roughness: 0.55, metalness: 0.3, transparent: true, depthWrite: false });
  m.blending = THREE.CustomBlending; // couleur déjà multipliée par la couverture des fils
  m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.grC = { value: t };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}\nvarying vec2 vGr;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${V_CODE}\nvGr = uv;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEcl; varying vec3 vVn; varying vec2 vGr; uniform sampler2D grC; vec2 grK;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        grK = texture2D(grC, vGr / 0.4).rg;
        if (grK.r + grK.g < 0.01) discard;
        // fil galvanisé, rouillé par plaques et vers le bas
        float ro = smoothstep(0.35, 0.8, sin(vGr.x * 1.7 + 2.0 * sin(vGr.y * 1.1)) * 0.35 + 0.42 + 0.25 * sin(vGr.y * 2.9 + vGr.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.135, 0.095), ro * 0.75);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${F_ECL('normalize(vVn)')}`)
      // le roc éclairé renvoie la lumière sur les fils (même part que le treillis de plancher.js)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
        'vec3 irradiance = dotNL * directLight.color;\n\treflectedLight.directDiffuse += 0.5 * directLight.color * BRDF_Lambert( material.diffuseColor );'))
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * grK.r, 1.0 - (1.0 - grK.r) * (1.0 - 0.5 * grK.g));');
  };
  m.customProgramCacheKey = () => 'ith-grillage';
  m.userData.texture = t;
  m.addEventListener('dispose', () => t.dispose());
  return m;
}

// ---------------------------------------------------------------- chargement et construction

/** Images de roc et de boue (celles de la galerie des foreuses au diamant ; 2k en qualité haute seulement). */
export async function chargerMatieres(qualite) {
  const base = new URL('plancher/', document.baseURI), k = qualite.niveau === 'haute' ? '2k' : '1k';
  const u = (f) => new URL(fichier(f), base).href;
  const [c, n, o, a, b] = await Promise.all([`roc-couleur-${k}`, `roc-normale-${k}`, `roc-ord-${k}`, 'sol-cro-1k', 'sol-nnr-1k'].map((f) => image(u(`${f}.webp`), false)));
  return { c, n, o, a, b, bruit: bruitSale() };
}

/** Galerie autour de la machine. largeur, hauteur, longueur, x0 : zone de travail (m) ; collet : [x, z] du trou ;
 *  matieres : chargerMatieres(). Rend { groupe, eclairer(sc) } : eclairer pose les lampes et finit le sol (ornières et
 *  contact, d'après les machines déjà dans la scène). */
export function galerieIth({ largeur, hauteur, longueur, x0, collet, matieres: T, qualite }) {
  const groupe = new THREE.Group();
  groupe.name = 'galerie';
  const x1 = x0 + longueur, demi = largeur / 2, basse = qualite.niveau === 'basse', haute = qualite.niveau === 'haute';
  const uCollet = { value: new THREE.Vector2(...collet) };

  // Axe : droit dans la zone de travail, courbe aux deux bouts (côtés opposés). Rend position et direction.
  const axe = (l) => {
    const d = l < x0 ? l - x0 : l > x1 ? l - x1 : 0, a = d / RAYON, sens = d < 0 ? 1 : -1;
    const x = d ? (d < 0 ? x0 : x1) + RAYON * Math.sin(a) : l;
    return { x, z: sens * RAYON * (1 - Math.cos(a)), c: Math.cos(a), s: sens * Math.sin(a) };
  };
  const place = (l, y, z, v = new THREE.Vector3()) => { const A = axe(l); return v.set(A.x - A.s * z, y, A.z + A.c * z); };

  // Luminaires : un au-dessus du collet, les autres tous les 5 m, jusque dans les courbes. Les trois de la zone de
  // travail sont de vraies lumières (eclairer) ; les autres éclairent par sommet.
  const lampes = [];
  for (let k = -9; k <= 9; k++) {
    const l = collet[0] + 1.1 + k * PAS_LAMPE;
    if (l > x0 - SUITE + 1 && l < x1 + SUITE - 1) lampes.push({ k, l, p: place(l, hauteur - 0.16, 0.25), reelle: k === 0 || k === -1 || k === -2 });
  }
  const lointaines = lampes.filter((q) => !q.reelle);
  const E = new THREE.Vector3(), vL = new THREE.Vector3();
  const eclairement = (x, y, z) => {
    E.set(0, 0, 0);
    for (const q of lointaines) {
      vL.set(q.p.x - x, q.p.y - y, q.p.z - z);
      const d2 = Math.max(0.25, vL.lengthSq()), d = Math.sqrt(d2);
      // (÷ π : même unité que les lumières de la scène ; un peu de lumière vers le toit, renvoyée par le roc)
      E.addScaledVector(vL, ((70 / Math.PI) * (0.12 + 0.88 * lisse(0.1, 0.6, vL.y / d))) / (d2 * d));
    }
    return E;
  };
  const cuire = (geo) => {
    const p = geo.attributes.position, e = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) eclairement(p.getX(i), p.getY(i), p.getZ(i)).toArray(e, i * 3);
    geo.setAttribute('ecl', new THREE.BufferAttribute(e, 3));
    return geo;
  };

  // Profil de la voûte (celui des limites de la caméra), du dessous du sol d'un côté à l'autre, à pas d'arc constant.
  const prof = [];
  {
    const pts = [[-0.45, demi]];
    for (let i = 0; i <= 600; i++) { const a = (i / 600) * Math.PI; pts.push([Math.pow(Math.max(0, Math.sin(a)), PROFIL) * hauteur, Math.cos(a) * demi]); }
    pts.push([-0.45, -demi]);
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const n = Math.round(L.at(-1) / (basse ? 0.36 : haute ? 0.15 : 0.22));
    for (let i = 0, k = 1; i <= n; i++) {
      const s = (i / n) * L.at(-1);
      while (k < L.length - 1 && L[k] < s) k++;
      const t = (s - L[k - 1]) / Math.max(1e-6, L[k] - L[k - 1]);
      prof.push({ s, y: pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, z: pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t });
    }
    prof.forEach((q, i) => { // normale du profil, vers le roc
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(n, i + 1)], h = Math.hypot(b.y - a.y, b.z - a.z);
      q.ny = -(b.z - a.z) / h; q.nz = (b.y - a.y) / h;
    });
  }
  const nc = prof.length, l0 = x0 - SUITE, l1 = x1 + SUITE;
  const nl = Math.round((l1 - l0) / (basse ? 0.4 : haute ? 0.17 : 0.25)) + 1;
  const D = new Float32Array(nl * nc);
  for (let i = 0; i < nl; i++) for (let j = 0; j < nc; j++) D[i * nc + j] = relief(l0 + (i / (nl - 1)) * (l1 - l0), prof[j].s);
  const nappe = (recul, j0, j1, uv) => {
    const m = j1 - j0 + 1, pos = new Float32Array(nl * m * 3), tex = uv && new Float32Array(nl * m * 2), index = [], v = new THREE.Vector3();
    for (let i = 0; i < nl; i++) {
      const l = l0 + (i / (nl - 1)) * (l1 - l0);
      for (let j = j0; j <= j1; j++) {
        const q = prof[j], r = recul[i * nc + j], o = i * m + j - j0;
        place(l, q.y + q.ny * r, q.z + q.nz * r, v).toArray(pos, o * 3);
        if (uv) { tex[o * 2] = q.s; tex[o * 2 + 1] = l; }
        if (i && j > j0) index.push(o - m - 1, o - m, o - 1, o - m, o, o - 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(tex, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };

  // Éboulis au pied des parois : pierres anguleuses, dans le même maillage que le roc.
  const pierres = [];
  {
    const n = basse ? 90 : haute ? 420 : 240, v = new THREE.Vector3(), rot = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const r = (k) => h2(i, k, 77), t = 0.05 + 0.2 * Math.pow(r(1), 3.5), cote = r(2) < 0.5 ? -1 : 1;
      const g = new THREE.IcosahedronGeometry(1, basse ? 0 : 1), p = g.attributes.position; // (sans index : facettes)
      g.setIndex([...Array(p.count).keys()]);
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k);
        const f = 0.72 + 0.5 * h2(Math.round(v.x * 50), Math.round(v.y * 50) + 7 * Math.round(v.z * 50), i);
        p.setXYZ(k, v.x * f, v.y * f * 0.65, v.z * f * 0.8);
      }
      g.scale(t, t, t).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rot.set(r(3) * 0.6, r(4) * 6.3, r(5) * 0.6)));
      const l = l0 + 1 + r(6) * (l1 - l0 - 2), recul = 0.05 + 0.33 * r(7);
      place(l, t * 0.12 + 0.2 * Math.max(0, 1 - recul / 0.35), cote * (demi - recul), v);
      g.translate(v.x, v.y, v.z).deleteAttribute('uv');
      g.computeVertexNormals();
      pierres.push(g);
    }
  }
  const voute = nappe(D, 0, nc - 1);
  const geoRoc = mergeGeometries([voute, ...pierres]);
  voute.dispose();
  const roc = new THREE.Mesh(cuire(geoRoc), mouille('Roc_Galerie_ITH', { rcC: { value: T.c }, rcN: { value: T.n }, rcO: { value: T.o }, pdBr: { value: T.bruit }, uCollet },
    '', '', (basse ? F_ROC_LEGER() : F_ROC).replace('uniform float uHumid;', ''), F_ROC_ITH, `ith-roc${basse ? '' : '-fin'}`, basse ? undefined : { RC_FIN: '' }));
  roc.name = 'roc';
  roc.receiveShadow = true;
  roc.renderOrder = 2; // roc et sol après les machines : rien n'est calculé derrière elles (matières coûteuses)
  groupe.add(roc);

  // Grillage : tendu d'une bosse du roc à l'autre (creux enjambés), 2 cm devant.
  const G = new Float32Array(D.length), rayon = Math.max(1, Math.round(0.3 / (prof[1].s - prof[0].s)));
  {
    const mini = (src, i, j) => { let m = 9; for (let a = -1; a <= 1; a++) for (let b = -rayon; b <= rayon; b++) m = Math.min(m, src[Math.min(nl - 1, Math.max(0, i + a)) * nc + Math.min(nc - 1, Math.max(0, j + b))]); return m; };
    const E1 = new Float32Array(D.length);
    for (let i = 0; i < nl; i++) for (let j = 0; j < nc; j++) E1[i * nc + j] = mini(D, i, j);
    for (let i = 0; i < nl; i++) for (let j = 0; j < nc; j++) {
      let s = 0, n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -rayon; b <= rayon; b++) { const I = i + a, J = j + b; if (I >= 0 && I < nl && J >= 0 && J < nc) { s += E1[I * nc + J]; n++; } }
      G[i * nc + j] = Math.min(s / n, D[i * nc + j]) - 0.02;
    }
  }
  const j0 = prof.findIndex((q) => q.y > BAS_GRILLE), j1 = nc - 1 - j0;
  const grillage = new THREE.Mesh(cuire(nappe(G, j0, j1, true)), matGrillage(basse ? 4 : 8));
  grillage.name = 'grillage';
  grillage.receiveShadow = true;
  grillage.renderOrder = -1; // avant la poussière et l'eau
  horsOcclusion(grillage);
  groupe.add(grillage);

  // Boulons à plaque, en quinconce aux 1,2 m, et corps des luminaires : un seul maillage.
  const teinte = (g, r, v, b) => {
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = v; c[i + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)).deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  };
  const acier = [];
  {
    // plaque carrée de 15 cm bombée au centre, écrou, bout du boulon
    const plaque = mergeGeometries([
      new THREE.CylinderGeometry(0.035, 0.106, 0.016, 4).rotateY(Math.PI / 4).translate(0, 0.011, 0).toNonIndexed(),
      new THREE.BoxGeometry(0.15, 0.006, 0.15).toNonIndexed(),
    ]);
    plaque.computeVertexNormals();
    const ecrou = mergeGeometries([new THREE.CylinderGeometry(0.02, 0.022, 0.026, 6).translate(0, 0.03, 0), new THREE.CylinderGeometry(0.0105, 0.0105, 0.05, basse ? 5 : 8).translate(0, 0.06, 0)]);
    const n = new THREE.Vector3(), P = new THREE.Vector3(), q = new THREE.Quaternion(), qt = new THREE.Quaternion(), m = new THREE.Matrix4(), haut = new THREE.Vector3(0, 1, 0), un = new THREE.Vector3(1, 1, 1);
    const S = prof[j1].s - prof[j0].s, rangs = Math.round((S - 0.4) / 1.15);
    let k = 0, i = 0;
    for (let l = l0 + 0.5; l < l1 - 0.4; l += 0.6, k++) {
      for (let r = (k % 2) * 0.5; r <= rangs; r++, i++) {
        const a = (z) => h2(i, z, 5) - 0.5;
        const s = prof[j0].s + 0.2 + (r / rangs) * (S - 0.4) + a(1) * 0.22, li = l + a(2) * 0.2;
        const j = Math.min(nc - 1, Math.round((s - prof[0].s) / (prof[1].s - prof[0].s))), I = Math.round(((li - l0) / (l1 - l0)) * (nl - 1));
        const Q = prof[j], rec = G[I * nc + j] - 0.004, L = l0 + (I / (nl - 1)) * (l1 - l0);
        place(L, Q.y + Q.ny * rec, Q.z + Q.nz * rec, P);
        n.copy(place(L, Q.y + Q.ny * (rec - 1), Q.z + Q.nz * (rec - 1), vL)).sub(P);
        n.x += a(3) * 0.25; n.normalize();
        q.setFromUnitVectors(haut, n).multiply(qt.setFromAxisAngle(haut, a(4) * 3));
        m.compose(P, q, un);
        const t = 0.7 + 0.6 * h2(i, 9, 5);
        // plaques rouillées, quelques-unes encore grises
        acier.push(h2(i, 8, 5) < 0.75 ? teinte(plaque.clone().applyMatrix4(m), 0.15 * t, 0.092 * t, 0.062 * t) : teinte(plaque.clone().applyMatrix4(m), 0.2 * t, 0.2 * t, 0.195 * t));
        acier.push(teinte(ecrou.clone().applyMatrix4(m), 0.13 * t, 0.115 * t, 0.1 * t));
      }
    }
  }
  const diff = [];
  for (const q of lampes) {
    const A = axe(q.l), m = new THREE.Matrix4().makeRotationY(-Math.atan2(A.s, A.c)).setPosition(q.p);
    acier.push(teinte(new THREE.BoxGeometry(0.62, 0.07, 0.3).applyMatrix4(m), 0.03, 0.032, 0.034));
    diff.push(new THREE.BoxGeometry(0.54, 0.012, 0.22).translate(0, -0.04, 0).applyMatrix4(m));
  }
  const soutien = new THREE.Mesh(cuire(mergeGeometries(acier)), matAcier());
  soutien.name = 'boulons à plaque';
  soutien.receiveShadow = true;
  const diffuseurs = new THREE.Mesh(mergeGeometries(diff), new THREE.MeshStandardMaterial({ name: 'Diffuseur_ITH', color: 0x111111, emissive: 0xffffff, roughness: 1 }));
  groupe.add(soutien, diffuseurs);
  groupe.updateMatrixWorld(true);
  halosLuminaires(groupe, [diffuseurs], qualite);

  // Sol : grille posée à plat, finie par eclairer() quand les machines sont dans la scène.
  const nz = basse ? 52 : haute ? 100 : 76, nx = Math.round((l1 - l0) / (basse ? 0.4 : haute ? 0.16 : 0.24)) + 1;
  const sol = new THREE.Mesh(new THREE.BufferGeometry(), mouille('Sol_Galerie_ITH', { phA: { value: T.a }, phB: { value: T.b }, pdBr: { value: T.bruit }, uCollet },
    'attribute vec2 orn; varying float vOrn; varying float vContact;', 'vOrn = orn.x; vContact = orn.y;',
    `varying float vOrn; varying float vContact;\n${F_SOL.replace('uniform float uHumid;', '')}`, F_SOL_ITH, 'ith-sol'));
  sol.material.envMapIntensity = 0.7; // (l'environnement est un studio : ses panneaux blancs se voyaient dans les flaques)
  sol.name = 'sol';
  sol.receiveShadow = true;
  sol.renderOrder = 2;
  groupe.add(sol);

  function finirSol(scene) {
    // Empreinte des machines : sommets à moins de 45 cm du sol, sur une grille de 10 cm, puis adoucie.
    const pas = 0.1, w = Math.ceil(longueur / pas), h = Math.ceil(largeur / pas);
    let emp = new Float32Array(w * h);
    const v = new THREE.Vector3();
    scene.updateMatrixWorld(true);
    const voir = (o) => {
      if (o === groupe) return;
      if (o.isMesh && o.geometry.attributes.position) {
        const p = o.geometry.attributes.position, saut = p.count > 3000 ? 2 : 1;
        for (let i = 0; i < p.count; i += saut) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          if (v.y > 0.45) continue;
          const a = Math.floor((v.x - x0) / pas), b = Math.floor((v.z + demi) / pas);
          if (a >= 0 && a < w && b >= 0 && b < h) emp[b * w + a] = Math.max(emp[b * w + a], v.y < 0.06 && o.material.transparent ? 0.3 : 1);
        }
      }
      for (const e of o.children) voir(e);
    };
    voir(scene);
    const flou = (src, r) => {
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const out = new Float32Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let s = 0;
          for (let k = -r; k <= r; k++) { const X = x + k * dx, Y = y + k * dy; if (X >= 0 && X < w && Y >= 0 && Y < h) s += src[Y * w + X]; }
          out[y * w + x] = s / (2 * r + 1);
        }
        src = out;
      }
      return src;
    };
    const contact = flou(flou(emp, 2), 2), large = flou(emp, 6);
    const lire = (c, x, z) => { const a = Math.floor((x - x0) / pas), b = Math.floor((z + demi) / pas); return a >= 0 && a < w && b >= 0 && b < h ? c[b * w + a] : 0; };

    const pos = new Float32Array(nx * nz * 3), orn = new Float32Array(nx * nz * 2), index = [];
    for (let i = 0; i < nx; i++) {
      const l = l0 + (i / (nx - 1)) * (l1 - l0), der = (bruit(l * 0.16, 0.5, 60) - 0.5) * 0.9;
      for (let j = 0; j < nz; j++) {
        const z = (j / (nz - 1) * 2 - 1) * (demi + 0.35), o = i * nz + j;
        place(l, 0, z, v);
        const libre = 1 - lisse(0.03, 0.3, lire(large, v.x, v.z));
        // deux traces de roues ou de chenilles : fond plat de 35 cm, bourrelets de boue
        let y = 0, eau = 0;
        for (const c of [-0.95, 0.95]) {
          const e = Math.abs(z - c - der + 0.12 * (bruit(l * 0.9, c, 61) - 0.5));
          const fond = 1 - lisse(0.13, 0.27, e), force = 0.45 + 0.55 * bruit(l * 0.5, c * 3, 62);
          y += -0.09 * fond * force + 0.045 * force * lisse(0.2, 0.32, e) * (1 - lisse(0.34, 0.55, e));
          eau = Math.max(eau, fond * lisse(0.3, 0.55, bruit(l * 0.55, c * 5, 63)));
        }
        y += (bruit(l * 0.9, z * 0.9, 64) - 0.5) * 0.05 + (bruit(l * 2.6, z * 2.6, 65) - 0.5) * 0.025;
        y *= libre;
        // talus de boue et d'éboulis au pied des parois
        const t = lisse(demi - 0.95, demi + 0.05, Math.abs(z));
        y += t * t * (0.16 + 0.34 * bruit(l * 0.8, z > 0 ? 3 : 9, 66)) + t * 0.05 * (bruit(l * 4, z * 4, 67) - 0.5);
        v.setY(y).toArray(pos, o * 3);
        orn[o * 2] = eau * libre * (1 - t);
        orn[o * 2 + 1] = 1 - (qualite.ombres ? 0.5 : 0.72) * lisse(0.05, 0.75, lire(contact, v.x, v.z));
        if (i && j) index.push(o - nz - 1, o - nz, o - 1, o - nz, o, o - 1);
      }
    }
    const g = sol.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('orn', new THREE.BufferAttribute(orn, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    cuire(g);
    g.computeBoundingSphere();
  }

  function eclairer(sc) {
    const { scene, renderer, projecteur, appoint, hemi } = sc;
    finirSol(scene);
    renderer.toneMappingExposure = qualite.post ? 0.95 : 0.85;
    const brouillard = new THREE.Color(0x181b1e);
    scene.background = brouillard.clone();
    scene.fog = new THREE.FogExp2(brouillard, DENSITE_BROUILLARD);
    scene.environmentIntensity = 0.24;
    BRUME.value = 0.3; // air poussiéreux et humide (fixe : valeur d'aspect)
    hemi.color.setRGB(0.502, 0.5255, 0.549, THREE.LinearSRGBColorSpace);
    hemi.groundColor.setRGB(0.4784, 0.4314, 0.3765, THREE.LinearSRGBColorSpace);
    hemi.intensity = 0.22;
    // le contre-jour bleuté de la scène commune est retiré (avant la compilation des matières)
    for (const o of [...scene.children]) if (o.isDirectionalLight) scene.remove(o);
    const [q0, q1, q2] = [0, -1, -2].map((k) => lampes.find((q) => q.k === k).p);
    // luminaire du collet : ombres
    projecteur.color.set(0xffffff);
    projecteur.intensity = 120; projecteur.distance = 20; projecteur.decay = 2;
    projecteur.angle = 1.2; projecteur.penumbra = 0.8;
    projecteur.position.set(q0.x, q0.y - 0.08, q0.z);
    projecteur.target.position.set(q0.x, 0, q0.z);
    projecteur.shadow.camera.near = 0.3; projecteur.shadow.camera.far = 12;
    projecteur.shadow.focus = 0.8;
    // rebond du roc et du sol, devant la machine, à hauteur de mât
    appoint.color.setRGB(1, 0.9725, 0.9412, THREE.LinearSRGBColorSpace);
    appoint.intensity = 2.4; appoint.distance = 11; appoint.decay = 1;
    appoint.position.set(q0.x + 1.6, 2.2, 1.8);
    for (const q of [q1, q2]) {
      const s = new THREE.SpotLight(0xffffff, 110, 20, 1.2, 0.8, 2);
      s.position.set(q.x, q.y - 0.08, q.z);
      s.target.position.set(q.x, 0, q.z);
      scene.add(s, s.target);
    }
  }
  return { groupe, sol, eclairer };
}
