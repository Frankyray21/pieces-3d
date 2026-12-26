// L'eau qui dort (standing water : l'eau déjà là). Pompe arrêtée, les tiges, la tête et le tour des tubes restent pleins d'eau : la pompe la
// fait seulement bouger. Avant, l'eau disparaissait avec la pompe (chapitres 9 à 16) et l'élève croyait les tiges vides.
//
// Une nappe toute simple, à plat dans le plan de coupe et juste DERRIÈRE lui : tout ce qui est coupé ou rond la cache (aucun
// voile sur les aciers) ; on ne la voit que dans les vides, devant le fond des tubes. Bleu gris, sans flèche ni filet : elle ne
// bouge pas. L'eau vive (eau-tete.js, eau-forage.js) se dessine devant ; quand la pompe s'arrête, elle s'efface et laisse
// voir celle-ci : on passe en douceur de « coule » à « dort ». Dans la coupe du trou, la même nappe remplit aussi l'alésage des
// tiges d'eau vive (uVif) quand la pompe pousse : l'eau touche la lance et tout ce qu'elle entoure, sans cloison ni coin vide.
//
//   creerEauDort : la nappe (vue « Tête » : dans le train de tiges ; coupe du trou : du collet à la couronne) ;
//   creerPetitesFleches : l'eau dérangée par un tube qui passe (il remonte : elle passe autour de lui et prend sa place ; il descend :
//   elle sort devant lui, par la bit, et remonte dehors, le long du roc). Peu de flèches, petites, au même pas et à la même vitesse à
//   l'écran de près ou de loin ; jamais au-dessus de la surface de l'eau.
// Couleurs, opacités, vitesses : valeurs non validées, réglées à l'œil.
import * as THREE from 'three';
import { COULEURS_EAU } from './eau-forage.js';

// eau immobile : plus sombre et plus grise que l'eau qui coule (0x1d6fd6) ; claire contre les parois, foncée où elle est épaisse
const DORT_CLAIR = new THREE.Color(0x44708f), DORT_PROFOND = new THREE.Color(0x1c3f5c);
/** L'eau vive dans les tiges, claire et profonde : celle qui passe, et celle qui pousse sur la bille sans passer (le bleu roi de la vue « Tête » et de « blocked water », dans la légende). */
export const BLEUS_VIFS = { passe: [COULEURS_EAU.bleuClair, COULEURS_EAU.bleuProfond], bute: [new THREE.Color(0x3a63f0), new THREE.Color(0x1f3fd0)] };
const OPACITE = 0.62, OPACITE_VIVE = 0.84;
const VIDE = new THREE.Vector4(0, -1, 0, 0);

/**
 * profil : [[x, r], …], bord du trou ou de l'alésage, dans l'ordre de l'axe (une marche : deux points au même x). recul : m derrière
 * le plan de coupe. Rend un maillage (uniformes dans userData.eauDort) : uOpacite (0 à 1), uSec[2] (x0, x1, r : dedans sec, roulements
 * et tube intérieur), uMetal[6] (x0, x1, r0, r1 : parois des tubes, l'eau n'y est pas), uSurface (hauteur de l'eau, repère du monde),
 * uDe (x où elle commence, en douceur), uVif (x, force : dans l'alésage, à gauche de x, l'eau de la pompe, bleu vif, jusqu'en haut :
 * elle n'a pas de surface), uEclat (x, force : trait clair en tête du front, eau-front.js), uBout (x : bout ouvert des tiges, pas d'eau
 * vive avant). alesage : rayon du dedans des tiges, si le profil est celui du trou.
 */
export function creerEauDort(profil, { recul = 0.0005, doux = 0.02, alesage = 0 } = {}) {
  const P = [], B = [], idx = [];
  for (const [x, r] of profil) { P.push(x, -r, -recul, x, r, -recul); B.push(r, r); }
  for (let i = 0; i < profil.length - 1; i++) { if (Math.abs(profil[i + 1][0] - profil[i][0]) < 1e-9) continue; const a = 2 * i; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aBord', new THREE.Float32BufferAttribute(B, 1));
  g.setIndex(idx);
  const u = {
    uOpacite: { value: 1 }, uSec: { value: [VIDE.clone(), VIDE.clone()] }, uMetal: { value: Array.from({ length: 6 }, () => VIDE.clone()) }, uSurface: { value: 1e6 }, uDe: { value: -1e6 }, uDoux: { value: doux }, uVif: { value: new THREE.Vector2(-1e6, 0) }, uEclat: { value: new THREE.Vector2(-1e6, 0) }, uBout: { value: -1e6 }, uVifTrait: { value: COULEURS_EAU.bleuVif }, uAlesage: { value: alesage },
    uClair: { value: DORT_CLAIR }, uProfond: { value: DORT_PROFOND }, uVifClair: { value: COULEURS_EAU.bleuClair }, uVifProfond: { value: COULEURS_EAU.bleuProfond },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 6, // (de très loin aussi, les tranches des tubes passent devant)
    vertexShader: `attribute float aBord;
varying vec2 vP;
varying float vBord;
varying float vHaut;
void main() {
  vP = position.xy; vBord = aBord;
  vHaut = (modelMatrix * vec4(position, 1.0)).y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform float uOpacite;
uniform vec4 uSec[2];
uniform vec4 uMetal[6];
uniform float uSurface;
uniform float uDe;
uniform float uDoux;
uniform vec2 uVif;
uniform vec2 uEclat;
uniform float uBout;
uniform vec3 uVifTrait;
uniform float uAlesage;
uniform vec3 uClair;
uniform vec3 uProfond;
uniform vec3 uVifClair;
uniform vec3 uVifProfond;
varying vec2 vP;
varying float vBord;
varying float vHaut;
void main() {
  float r = abs(vP.y);
  for (int i = 0; i < 2; i++) if (vP.x > uSec[i].x && vP.x < uSec[i].y && r < uSec[i].z) discard; // au sec : roulements, dedans du tube intérieur
  for (int i = 0; i < 6; i++) if (vP.x > uMetal[i].x && vP.x < uMetal[i].y && r > uMetal[i].z && r < uMetal[i].w) discard; // dans l'acier
  float px = max(fwidth(vHaut), 1e-6), sous = clamp((uSurface - vHaut) / px + 0.5, 0.0, 1.0); // sous la surface de l'eau (au collet)
  float vif = r < uAlesage ? uVif.y * (1.0 - smoothstep(uVif.x - uDoux, uVif.x + uDoux, vP.x)) * step(uBout, vP.x) : 0.0; // l'eau de la pompe
  float a = ${OPACITE.toFixed(2)} * uOpacite * sous * smoothstep(uDe - uDoux, uDe + uDoux, vP.x);
  if (max(a, vif) < 0.004) discard;
  float t = r / (r < uAlesage ? mix(uAlesage, vBord, smoothstep(-0.03, 0.0, vP.x)) : vBord), ep = sqrt(max(1.0 - t * t, 0.0)); // épaisseur d'eau derrière le plan, jusqu'au fond du tube
  vec3 c = mix(uClair * 1.9, mix(uClair, uProfond, ep), clamp((uSurface - vHaut) / px / 2.5, 0.0, 1.0)); // un trait clair à la surface
  float d = (vP.x - uEclat.x) / (vP.x > uEclat.x ? 0.05 : 0.22), eclat = uEclat.y * exp(-d * d); // tête du front : une onde claire, sans bord dur
  vec3 v = mix(mix(uVifClair, uVifProfond, ep), uVifTrait, 0.34 * eclat);
  gl_FragColor = vec4(mix(c, v, vif), mix(a, ${OPACITE_VIVE.toFixed(2)}, vif) * mix(0.82, 1.0, ep));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m);
  o.name = 'eau qui dort';
  o.renderOrder = 2.8; // après les pièces opaques et le roc en voile, avant l'eau vive (3 et 5) et le verre (4)
  o.frustumCulled = false; o.raycast = () => {};
  o.userData.demi = true; o.userData.eau = true; o.userData.eauDort = u;
  return o;
}

/** Transparent éteint : les pièces coupées sont pleines, mais leur coupe se lit sur leur fond, plus loin que la nappe, qui les
 *  voilerait. Leurs pixels sont marqués dans le tampon de gabarit (bit GABARIT_PIECES) ; la nappe les saute alors (coupe.js, dormir). */
export const GABARIT_PIECES = 2;
export function marquerPieces(racine) {
  racine.traverse((o) => {
    if (o.isMesh && !o.userData.verre) Object.assign(o.material, { stencilWrite: true, stencilRef: GABARIT_PIECES, stencilWriteMask: GABARIT_PIECES, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  });
}

const N = 9; // flèches par bord
/** Petites flèches de l'eau dérangée par un tube, sur les deux bords de deux passages : dedans (x0 à x1, rayon r, vers la bit) et
 *  dehors (dehors0 à dehors1, rayon rDehors, vers le collet). maj(e) : { a, aDehors (opacités), ces cotes (repère du parent), xVue,
 *  demi (milieu et demi-largeur de la vue), surface (hauteur de l'eau, repère du monde), dt (s), rendu }. */
export function creerPetitesFleches() {
  const C = [], D = [], idx = [];
  for (const dehors of [0, 1]) for (const bord of [1, -1]) for (let i = 0; i < N; i++) {
    const b = C.length / 4;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { C.push(x, y, bord, i); D.push(dehors); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((C.length / 4) * 3), 3));
  g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4));
  g.setAttribute('aDehors', new THREE.Float32BufferAttribute(D, 1));
  g.setIndex(idx);
  const u = { uA: { value: new THREE.Vector2() }, uX: { value: new THREE.Vector4() }, uX2: { value: new THREE.Vector4() }, uSurface: { value: 1e6 }, uPlace: { value: new THREE.Vector4() }, uEcran: { value: new THREE.Vector2(1, 1) }, uT: { value: 8 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aC;
attribute float aDehors;
uniform vec4 uX; // dedans : de, à, rayon, sens
uniform vec4 uX2; // dehors
uniform float uSurface;
uniform vec4 uPlace; // milieu de la vue, pas entre deux flèches, avance (0 à 1 pas), —
uniform vec2 uEcran;
uniform float uT;
uniform vec2 uA;
varying vec2 vQ;
varying float vA;
void main() {
  vec4 X = aDehors > 0.5 ? uX2 : uX;
  float x = uPlace.x + X.w * (aC.w - ${((N - 1) / 2).toFixed(1)} + uPlace.z) * uPlace.y, d = min(0.5 * uPlace.y, 0.3 * (X.y - X.x));
  vA = (aDehors > 0.5 ? uA.y : uA.x) * smoothstep(X.x, X.x + d, x) * (1.0 - smoothstep(X.y - d, X.y, x));
  vA *= smoothstep(0.0, 0.03, uSurface - (modelMatrix * vec4(x, aC.z * X.z, 0.0, 1.0)).y); // sous la surface de l'eau
  vec4 c = projectionMatrix * modelViewMatrix * vec4(x, aC.z * X.z, 0.0, 1.0), e = projectionMatrix * modelViewMatrix * vec4(x + X.w * 0.1 * uPlace.y, aC.z * X.z, 0.0, 1.0);
  vec2 pc = c.xy / c.w * 0.5 * uEcran, dir = normalize(e.xy / e.w * 0.5 * uEcran - pc + vec2(1e-5, 0.0));
  vQ = aC.xy;
  gl_Position = vA > 0.01 ? vec4((pc + (dir * aC.x + vec2(-dir.y, dir.x) * aC.y * 0.8) * uT) / (0.5 * uEcran) * c.w, c.zw) : vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `varying vec2 vQ;
varying float vA;
void main() {
  vec2 p = vec2(vQ.x * 1.25, abs(vQ.y) * 1.25);
  float d = min(((0.95 - p.x) * 0.5 - p.y) * 0.9, p.x + 0.85 - 0.5 * (1.0 - p.y)), px = fwidth(vQ.x) * 1.25; // pointe au dos échancré, bord sombre
  float a = smoothstep(-0.18 - px, -0.18, d) * vA, plein = smoothstep(-px, px, d);
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.012, 0.03, 0.05), vec3(0.42, 0.62, 0.76), plein), a * mix(0.75, 1.0, plein));
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m);
  o.name = 'eau dérangée'; o.renderOrder = 5.6; o.frustumCulled = false; o.raycast = () => {}; o.visible = false;
  o.userData.demi = true; o.userData.eau = true;
  let avance = 0;
  return {
    objet: o,
    maj(e) {
      o.visible = Math.max(e.a, e.aDehors) > 0.01;
      if (!o.visible) return;
      avance = (avance + e.dt * 0.5) % 1; // un demi-pas par seconde
      u.uA.value.set(e.a, e.aDehors); u.uX.value.set(e.x0, e.x1, e.r, 1); u.uX2.value.set(e.dehors0, e.dehors1, e.rDehors, -1); u.uSurface.value = e.surface; u.uPlace.value.set(e.xVue, e.demi / 3, avance, 0);
      e.rendu.getDrawingBufferSize(u.uEcran.value);
      const pr = e.rendu.getPixelRatio();
      u.uT.value = pr * Math.max(7.5, Math.min(15, (u.uEcran.value.x / pr) * 0.0078));
    },
    liberer() { g.dispose(); m.dispose(); },
  };
}
