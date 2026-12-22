// Boue de la machine complète P010 : reprise du dépôt « bas de machine » du rendu d'usure (viewer/usure-shader.js), dont la
// bande brune à bord net se lit comme un pochoir sur les grandes tôles du déflecteur. Ici : dégradé irrégulier, plus dense
// près du sol et dans les angles du déflecteur, bord émietté ; patins inégaux. Aspect seulement : ni sommet ni triangle.
// Matières clonées pour P010 : les autres feuilles et la version sur roues ne changent pas.
const BANDE = /float bas = [^;]*;/, DEPOT = /float boue = clamp\( max\([^;]*;/;
const TERRE = /vec3 bCol = vec3\([^)]*\)/;

function glsl(genre) {
  // angle : distance à la jupe et à la lèvre, dans le repère du déflecteur (P036 : jupes à z = ±0,63, arrière à x = -0,55)
  const angle = genre === 'tablier'
    ? 'float tbZ = exp( - max( 0.63 - abs( sP.z ), 0.0 ) / ( 0.05 + 0.22 * nL ) ) * step( abs( sP.z ), 0.632 ); float tbR = 1.0 - smoothstep( 0.12, 0.30 + 0.2 * nL, length( sP.xz ) ); float angle = clamp( tbZ + 0.7 * tbR, 0.0, 1.0 ) * ( 0.35 + 0.65 * dessus );'
    : 'float angle = 0.0;';
  return genre === 'patin'
    ? 'float boue = clamp( ( 0.05 + 1.15 * smoothstep( 0.3, 0.7, nL * 0.5 + nM * 0.5 ) ) * ( 0.35 + 0.75 * smoothstep( 0.25, 0.75, nC * 0.6 + nT * 0.4 ) ) * mix( 1.0, 0.55, 1.0 - smoothstep( 0.0, 0.006, dBord ) ), 0.0, 0.9 ) * usFace;'
    : `${angle}
float tbB = nL * 0.55 + nM * 0.45;
float tbH = pow( 1.0 - smoothstep( 0.0, 0.30 + 0.6 * nL, haut${genre === 'train' ? ' - 0.26' : ''} ), 1.5 );                         // dégradé, sans palier
float tbG = ( nM - 0.5 ) * 0.35 + ( nC - 0.5 ) * 0.45 + ( nF - 0.5 ) * 0.9 + ( nT - 0.5 ) * 1.0;  // émiettement
float tbC = smoothstep( 0.45, 0.8, texture2D( uSurfTex, vec2( ( sP.x + sP.z ) * 2.6, sP.y * 0.4 ) + 0.31 ).b ) * vert * tbH;
float boue = clamp( smoothstep( -0.15, 1.15, tbH * 1.1 + 0.25 * tbC + tbG * ( 0.35 + tbH ) - 0.12 ) * smoothstep( 0.0, 0.16, tbH ), 0.0, 0.92 );
boue = max( boue, ecla * 0.55 );${genre === 'train' ? '\nboue = max( boue, smoothstep( 0.6, 0.95, dessus ) * clamp( 0.45 + tbG * 1.3, 0.0, 0.85 ) );' : ''}
boue = max( boue, clamp( angle * ( 0.95 + tbG * 1.3 ), 0.0, 0.9 ) );
boue = max( boue, depot ) * usFace;`;
}

function attacher(m, genre) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const suite = function (shader, renderer) {
    programme.call(m, shader, renderer);
    const f = shader.fragmentShader; if (!DEPOT.test(f)) return;
    shader.fragmentShader = f.replace(DEPOT, () => glsl(genre)).replace(TERRE, genre === 'patin' ? 'vec3 bCol = vec3( 0.15, 0.138, 0.12 )' : 'vec3 bCol = vec3( 0.115, 0.108, 0.098 )');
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
