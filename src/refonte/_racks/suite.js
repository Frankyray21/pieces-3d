// Ajoute du code au programme de surface d'une matière d'atelier (surface.js) sans toucher à ce fichier : déclarations, puis corps placé juste
// avant le calcul de la lumière. Le bruit partagé se lit par sB (grandes plages) et sA (grain) ; sP est en mètres dans le repère de la
// pièce ; les varyings et fonctions d'atelier (vHaut, aTri, aHasard, patCC) restent disponibles. Transmis aux clones (survol, sélection, coupe).
const COMMUN = /* glsl */`
float sB( vec2 p ) { return texture2D( uSurfTex, p ).b; }
float sA( vec2 p ) { return texture2D( uSurfTex, p ).a; }
// Pente 3D (repère pièce)`;

export function ajouter(m, cleNom, declarations, corps, uniformes = {}) {
  if (m.userData.suite) return m;
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const cloner = m.clone, actif = () => m.userData.fin;
  const suite = function (sh, r) {
    programme.call(m, sh, r);
    if (!actif()) return;
    Object.assign(sh.uniforms, uniformes);
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', declarations + COMMUN).replace('#include <lights_physical_fragment>', `${corps}\n#include <lights_physical_fragment>`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? cleNom : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.clone = () => { const c = cloner.call(m); delete c.userData.suite; return ajouter(c, cleNom, declarations, corps, uniformes); };
  m.userData.suite = true;
  return m;
}
