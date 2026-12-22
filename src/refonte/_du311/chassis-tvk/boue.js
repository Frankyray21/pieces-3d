// Boue de la machine complète P010 : reprise du dépôt « bas de machine » du rendu d'usure (viewer/usure-shader.js), dont la
// bande brune à bord net se lit comme un pochoir sur les grandes tôles du déflecteur. Ici : voile brun continu,
// plus dense près du sol ; patins inégaux. Aspect seulement : ni sommet ni triangle.
// Matières clonées pour P010 : les autres feuilles et la version sur roues ne changent pas.
const DEPOT = /float boue = clamp\( max\([^;]*;/;
const TERRE = /vec3 bCol = vec3\([^)]*\)/;

// Brun des patins, le même partout.
const BRUN = 'vec3 bCol = vec3( 0.15, 0.138, 0.12 )', GRAS = /float gr = uUsure\.y/;
function glsl(genre) {
  if (genre === 'patin') return 'float boue = clamp( ( 0.05 + 1.15 * smoothstep( 0.3, 0.7, nL * 0.5 + nM * 0.5 ) ) * ( 0.35 + 0.75 * smoothstep( 0.25, 0.75, nC * 0.6 + nT * 0.4 ) ) * mix( 1.0, 0.55, 1.0 - smoothstep( 0.0, 0.006, dBord ) ), 0.0, 0.9 ) * usFace;';
  // Photos U011 et U046 : tôle presque propre, voile brun diffus dans le bas. Dégradé de la seule hauteur ; ni tache ni bruit moyen (ils se
  // répétaient et se lisaient comme de la moisissure), seulement le grain fin de la poussière. b : sol du dégradé, h : sa hauteur, f : sa force.
  const [b, h, f] = { train: ['0.38', '0.50', '0.85'], tablier: ['0.0', '0.60', '0.62'] }[genre] || ['0.0', '0.60', '0.55'];
  return `float tbH = 1.0 - smoothstep( 0.0, ${h}, haut - ${b} );
float boue = ${f} * tbH * sqrt( tbH ) * ( 0.88 + 0.24 * nT );
boue = max( boue, smoothstep( 0.6, 0.95, dessus ) * ( ${genre === 'tablier' ? '0.30' : genre === 'train' ? '0.34' : '0.05'} + 0.12 * ( nT - 0.5 ) ) );
boue = clamp( boue, 0.0, 0.8 ) * usFace;
// arête cassée : filet de peinture plus claire, large de 2 à 4 mm, qui détache les grandes tôles
if ( usPeint > 0.5 ) diffuseColor.rgb *= 1.0 + 0.45 * ( 1.0 - smoothstep( 0.0015, 0.0045, dBord ) );`;
}

function attacher(m, genre) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const suite = function (shader, renderer) {
    programme.call(m, shader, renderer);
    const f = shader.fragmentShader; if (!DEPOT.test(f)) return;
    shader.fragmentShader = f.replace(DEPOT, () => glsl(genre)).replace(TERRE, BRUN);
    if (genre === 'train' || genre === 'tablier') shader.fragmentShader = shader.fragmentShader.replace(GRAS, 'float gr = 0.0'); // taches de graisse, sans objet sur ces tôles
    // chaque patin lit le bruit ailleurs : aucun n'a la même croûte que son voisin
    if (genre === 'patin') shader.vertexShader = shader.vertexShader.replace('vSurfP = position;', 'vSurfP = position;\n#ifdef USE_INSTANCING\n  vSurfP += fract( instanceMatrix[3].xyz * 7.31 ) * 5.0;\n#endif');
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}-boue-${genre}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.clone = () => attacher(new m.constructor().copy(m), genre);
  return m;
}
const cache = new Map();
const variante = (m, genre) => { const k = `${m.uuid}|${genre}`; if (!cache.has(k)) { const c = m.clone(); c.name = m.name; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; cache.set(k, attacher(c, genre)); } return cache.get(k); };

/** Pose la boue sur les objets de la machine. */
export function emboue(objets) {
  const voir = (o, genre) => {
    const f = o.userData.assemblyId || o.name; if (f === 'P036') genre = 'tablier'; else if (f === 'P336') genre = 'train';
    if (o.isMesh && o.material?.isMeshStandardMaterial && o.material.userData?.fin && !o.userData.circuit) {
      const g = genre === 'train' && o.isInstancedMesh ? 'patin' : genre || 'corps';
      o.material = variante(o.material, g);
    }
    for (const c of o.children) voir(c, genre);
  };
  for (const o of objets) voir(o, '');
}
