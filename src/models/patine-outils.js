// Patine des petits outils (clés, pinces, supports soudés, niveaux) : neuf et un peu sale. L'usure des foreuses
// (viewer/usure.js) est réglée à l'échelle d'une machine de plusieurs mètres (taches de 10 cm à 1 m, boue du sol) ;
// ici, tout est à l'échelle de la main : arêtes frottées sur un millimètre, éraflures fines, crasse et poussière de
// roc retenues dans les angles rentrants, traces mates sur les faces.
//
//   patine(matiere, { … })  : ajoute la patine à une matière (après withFinish) ; retourne la matière ;
//   outil(nom, base, params, fini, reglages, patine) : clone d'une matière de la palette, propre à un outil, en cache ;
//   avecPatine(builder)     : prépare les maillages des pièces à patine (distance aux arêtes) quand la page se construit.
//
// Rien n'est ajouté à la géométrie (mêmes sommets, mêmes triangles) : seulement deux attributs de distance.
import * as THREE from 'three';
import { mat, withFinish } from '../viewer/materials.js';

const ECH = 0.02; // m : portée de la distance aux arêtes

/** Réglages par défaut d'une patine. */
const DEFAUT = {
  arete: 0.0008, // largeur moyenne de l'usure aux arêtes vives (m)
  eclats: 0.2, // éclats en pleine face, 0 à 1
  eraflures: 0.4, // éraflures fines, 0 à 1
  poussiere: 0.25, // voile de poussière de roc, 0 à 1 (plus épais sur les dessus et dans les angles)
  crasse: 0.3, // traces sombres et grasses, 0 à 1
  f: 6, // fréquence des taches larges (1/m) : 6 = taches de 2 à 8 cm
  fond: 0xb0a297, // ce que l'arête frottée découvre (acier nu, apprêt, gomme pâlie…)
  fondMetal: 0.45,
  fondRugosite: 0.42,
  terre: 0x807a70, // poussière
};

const VERT_PARS = /* glsl */`
attribute vec3 aVif;
attribute vec3 aCreux;
varying vec3 vPatVif;
varying vec3 vPatCreux;`;
const VERT = /* glsl */`
vPatVif = aVif;
vPatCreux = aCreux;`;

const FRAG_PARS = /* glsl */`
varying vec3 vPatVif;
varying vec3 vPatCreux;
uniform vec4 uPatA;   // arête (m), éclats, éraflures, poussière
uniform vec4 uPatB;   // crasse, fréquence, métal et rugosité du fond
uniform vec3 uPatFond;
uniform vec3 uPatTerre;
vec2 patBruit( vec3 p, vec3 w, float f, float o ) {
  return w.x * texture2D( uSurfTex, p.zy * f + o ).ba + w.y * texture2D( uSurfTex, p.xz * f + o * 1.7 ).ba + w.z * texture2D( uSurfTex, p.xy * f + o * 2.3 ).ba;
}
float patTraits( vec2 q, float a, float f, float o ) {
  vec2 r = vec2( cos( a ) * q.x - sin( a ) * q.y, sin( a ) * q.x + cos( a ) * q.y );
  return texture2D( uSurfTex, r * vec2( 0.55, 26.0 ) * f + o ).a;
}`;

// Après la rugosité et le métal : sP, sN, sW, sDelta viennent du relief de surface (materials.js).
const FRAG = /* glsl */`
float patCC = 1.0;
if ( gl_FrontFacing ) {
  float pVif = ( 1.0 - max( max( vPatVif.x, vPatVif.y ), vPatVif.z ) ) * ${ECH.toFixed(3)};
  float pCreux = ( 1.0 - max( max( vPatCreux.x, vPatCreux.y ), vPatCreux.z ) ) * ${ECH.toFixed(3)};
  // Taches larges : deux relevés tournés, de périodes sans commune mesure (aucun carreau répété).
  vec3 pR = vec3( 0.8 * sP.x - 0.6 * sP.z, sP.y + 0.31 * sP.x, 0.6 * sP.x + 0.8 * sP.z );
  vec2 p1 = patBruit( sP, sW, uPatB.y * 0.61, 0.13 ) * 0.5 + patBruit( pR.yzx, sW.yzx, uPatB.y * 1.37, 0.71 ) * 0.5;
  p1 = clamp( ( p1 - 0.5 ) * 1.35 + 0.5, 0.0, 1.0 );
  vec2 p2 = patBruit( sP, sW, uPatB.y * 4.3, 0.57 );
  vec2 p3 = patBruit( sP, sW, uPatB.y * 19.0, 0.29 );
  float pDessus = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  float pPx = max( length( fwidth( sP ) ), 1e-6 );
  // Arêtes frottées : trait inégal, plus large par endroits, interrompu ailleurs.
  float pL = uPatA.x * ( -0.35 + 2.4 * smoothstep( 0.36, 0.74, p1.x * 0.5 + p2.x * 0.5 ) );
  float pNu = ( 1.0 - smoothstep( pL * 0.55, pL + pPx, pVif + ( p3.x - 0.5 ) * abs( pL ) * 1.6 ) ) * smoothstep( 0.0, 0.00015, pL );
  // Éclats rares en pleine face, groupés.
  float pE = p3.x * 0.42 + p2.x * 0.53 + ( p1.x - 0.5 ) * 0.5 + p3.y * 0.15;
  float pS = 1.02 - 0.28 * uPatA.y;
  pNu = max( pNu, smoothstep( pS, pS + 0.03, pE ) * step( 0.001, uPatA.y ) );
  float pBord = smoothstep( pS - 0.035, pS, pE ) * step( 0.001, uPatA.y ) * ( 1.0 - pNu );   // peinture brunie autour de l'éclat
  // Éraflures : trois familles de traits fins, par plages.
  vec2 pQ = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
  float pT = max( patTraits( pQ, 0.35, uPatB.y, 0.1 ) * smoothstep( 0.45, 0.65, p1.x ),
    max( patTraits( pQ, -0.7, uPatB.y * 1.3, 0.6 ) * smoothstep( 0.5, 0.7, p2.x ), patTraits( pQ, 1.25, uPatB.y * 0.9, 0.35 ) * smoothstep( 0.55, 0.4, p1.x ) ) );
  float pRaie = smoothstep( 0.74, 0.86, pT ) * uPatA.z * ( 1.0 - smoothstep( 0.0006, 0.003, pPx ) * 0.6 );
  // Peinture, métal ou gomme : un peu mate par plages (traces de main, frottement).
  float pMat = smoothstep( 0.35, 0.75, p1.x * 0.5 + p2.x * 0.5 );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + mix( 0.45, 0.18, metalnessFactor ) * ( pMat - 0.4 ) ), 0.04, 1.0 );
  // Fond découvert.
  diffuseColor.rgb *= 1.0 - 0.45 * pBord;
  diffuseColor.rgb = mix( diffuseColor.rgb, uPatFond * ( 0.75 + 0.5 * p3.y ), pNu );
  metalnessFactor = mix( metalnessFactor, uPatB.z, pNu );
  roughnessFactor = mix( roughnessFactor, uPatB.w, pNu );
  patCC *= 1.0 - pNu;
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.25, uPatFond, 0.45 ), pRaie * ( 1.0 - pNu ) * 0.7 );
  roughnessFactor = mix( roughnessFactor, 0.6, pRaie * 0.4 );
  // Crasse grasse : traînées sombres, davantage dans les angles.
  float pAngle = exp( - pCreux / 0.0035 );
  float pGras = clamp( uPatB.x * ( smoothstep( 0.42, 0.8, p1.x * 0.55 + p2.x * 0.3 + p3.y * 0.2 ) + 0.9 * pAngle ), 0.0, 0.9 );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.5, 0.44, 0.38 ), pGras );
  roughnessFactor = mix( roughnessFactor, 0.55, pGras * 0.6 );
  // Poussière de roc : voile continu, plus dense sur les dessus et dans les angles, essuyé aux arêtes.
  float pFin = patBruit( pR, sW, uPatB.y * 47.0, 0.83 ).y;
  float pVoile = clamp( 0.45 + 0.6 * ( p1.x - 0.5 ) + 0.3 * ( p2.x - 0.5 ) + 0.55 * ( p3.y - 0.5 ) + 0.7 * ( pFin - 0.5 ), 0.0, 1.0 );
  float pPous = clamp( uPatA.w * ( pVoile * ( 0.55 + 0.6 * max( pDessus, 0.0 ) ) + 0.8 * pAngle * ( 0.4 + p2.x ) ), 0.0, 0.92 ) * ( 1.0 - 0.75 * pNu );
  pPous *= mix( 0.55, 1.0, smoothstep( 0.0, 0.005, pVif ) );
  pPous *= mix( 1.0, 0.4, metalnessFactor * ( 1.0 - pAngle ) );   // le métal nu s'essuie : voile à peine visible
  diffuseColor.rgb = mix( diffuseColor.rgb, uPatTerre * ( 0.85 + 0.3 * p3.y ), pPous );
  roughnessFactor = mix( roughnessFactor, 0.93, pPous );
  metalnessFactor *= 1.0 - pPous;
  patCC *= 1.0 - min( 1.0, pPous * 1.4 );
  sDelta *= 1.0 + 1.5 * pPous;
}`;

function injecter(shader, p) {
  const c = (v) => ({ value: new THREE.Color(v) });
  shader.uniforms.uPatA = { value: new THREE.Vector4(p.arete, p.eclats, p.eraflures, p.poussiere) };
  shader.uniforms.uPatB = { value: new THREE.Vector4(p.crasse, p.f, p.fondMetal, p.fondRugosite) };
  shader.uniforms.uPatFond = c(p.fond);
  shader.uniforms.uPatTerre = c(p.terre);
  shader.vertexShader = shader.vertexShader
    .replace('varying vec3 vSurfP;', `varying vec3 vSurfP;${VERT_PARS}`)
    .replace('vSurfP = position;', `vSurfP = position;${VERT}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('// Pente 3D (repère pièce)', `${FRAG_PARS}\n// Pente 3D (repère pièce)`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${FRAG}`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= patCC;
#endif`);
}

/**
 * Attache la patine à une matière et à ses clones (survol, sélection, coupe : la visionneuse reprogramme le clone, la
 * patine s'ajoute par-dessus). Une matière sans relief (fantôme) ou déjà usée par usure.js la laisse de côté.
 */
function attacher(m, p) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => m.userData.fin && !m.userData.fin.usure;
  const suite = function (shader, renderer) { programme.call(m, shader, renderer); if (actif()) injecter(shader, p); };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-patine' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.userData.patine = true;
  m.clone = function () { return attacher(new m.constructor().copy(m), p); };
  return m;
}

/** Ajoute la patine à une matière à finition (withFinish). */
export function patine(matiere, reglages = {}) {
  attacher(matiere, { ...DEFAUT, ...reglages });
  matiere.needsUpdate = true;
  return matiere;
}

const cache = new Map();
/**
 * Matière propre à un outil : clone de la matière `base` de la palette, propriétés remplacées (`params`), finition
 * (`fini`, `reglages` de withFinish) et patine. Créée une fois.
 */
export function outil(nom, base, params = {}, fini = null, reglages = null, pat = {}) {
  let m = cache.get(nom);
  if (!m) {
    const b = mat(base);
    m = b.clone();
    m.name = nom;
    for (const [k, v] of Object.entries(params)) if (k === 'color') m.color.setHex(v); else m[k] = v;
    withFinish(m, fini || b.userData.fin, reglages);
    patine(m, pat);
    cache.set(nom, m);
  }
  return m;
}

/** Distances aux arêtes vives (aVif) et aux angles rentrants (aCreux) d'un maillage : 1 sur l'arête, 0 à 2 cm. */
function cuire(o) {
  let g = o.geometry;
  if (g.userData.patine) return;
  if (g.index) {
    const u = g.userData;
    g = g.toNonIndexed();
    g.userData = { ...u };
    o.geometry = g;
  }
  const p = g.attributes.position.array, n = g.attributes.normal.array, nv = p.length / 3, nt = nv / 3;
  const ids = new Uint32Array(nv), vus = new Map();
  for (let v = 0; v < nv; v++) {
    const k = `${Math.round(p[v * 3] * 2e4)},${Math.round(p[v * 3 + 1] * 2e4)},${Math.round(p[v * 3 + 2] * 2e4)}`;
    let id = vus.get(k);
    if (id === undefined) vus.set(k, (id = vus.size));
    ids[v] = id;
  }
  const aretes = new Map(), cle = (a, b) => (a < b ? a * 67108864 + b : b * 67108864 + a);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const a = ids[t * 3 + ((k + 1) % 3)], b = ids[t * 3 + ((k + 2) % 3)];
    if (a === b) continue;
    const c = cle(a, b), l = aretes.get(c);
    if (l) l.push(t * 3 + k); else aretes.set(c, [t * 3 + k]);
  }
  const vif = new Float32Array(nv * 3).fill(-9), creux = new Float32Array(nv * 3).fill(-9);
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3(), w = new THREE.Vector3();
  const pt = (v, d) => d.set(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const dn = (u, v) => n[u * 3] * n[v * 3] + n[u * 3 + 1] * n[v * 3 + 1] + n[u * 3 + 2] * n[v * 3 + 2];
  for (let t = 0; t < nt; t++) {
    pt(t * 3, A); pt(t * 3 + 1, B); pt(t * 3 + 2, C);
    fn.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A));
    const aire2 = fn.length();
    if (!aire2) continue;
    fn.multiplyScalar(1 / aire2);
    for (let k = 0; k < 3; k++) {
      const va = t * 3 + ((k + 1) % 3), vb = t * 3 + ((k + 2) % 3), l = aretes.get(cle(ids[va], ids[vb]));
      if (!l || l.length < 2) continue;
      let sens = 0;
      for (const u3 of l) {
        const u = Math.floor(u3 / 3);
        if (u === t) continue;
        let lisse = true;
        for (const vv of [va, vb]) for (let j = 0; j < 3; j++) if (ids[u * 3 + j] === ids[vv] && dn(vv, u * 3 + j) < 0.95) lisse = false;
        if (lisse) continue;
        const s = w.set(p[u3 * 3], p[u3 * 3 + 1], p[u3 * 3 + 2]).sub(pt(va, C)).dot(fn);
        sens = s < -1e-6 ? 1 : s > 1e-6 ? -1 : sens;
      }
      if (!sens) continue;
      const lab = Math.hypot(p[vb * 3] - p[va * 3], p[vb * 3 + 1] - p[va * 3 + 1], p[vb * 3 + 2] - p[va * 3 + 2]);
      const h = aire2 / lab, dst = sens > 0 ? vif : creux;
      for (let j = 0; j < 3; j++) dst[(t * 3 + j) * 3 + k] = 1 - (j === k ? h : 0) / ECH;
    }
  }
  g.setAttribute('aVif', new THREE.BufferAttribute(vif, 3));
  g.setAttribute('aCreux', new THREE.BufferAttribute(creux, 3));
  g.userData.patine = true;
}

/** Prépare tous les maillages à patine d'un objet. */
export function preparer(objet) {
  objet.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material.userData?.patine) cuire(o); });
  return objet;
}

/** Page (builder) dont chaque pièce est préparée au moment où elle est posée. */
export const avecPatine = (builder) => (api, ...reste) => builder({ ...api, part: (ref, obj, ...r) => api.part(ref, preparer(obj), ...r) }, ...reste);

// Lettres bâton, en lignes brisées dans une case de 1 de haut (largeur en dernier).
const LETTRES = {
  L: [[[[0, 1], [0, 0], [0.55, 0]]], 0.55],
  I: [[[[0, 1], [0, 0]]], 0],
  N: [[[[0, 0], [0, 1], [0.62, 0], [0.62, 1]]], 0.62],
  C: [[[[0.62, 0.84], [0.48, 0.97], [0.25, 1], [0.07, 0.85], [0, 0.5], [0.07, 0.15], [0.25, 0], [0.48, 0.03], [0.62, 0.16]]], 0.62],
  O: [[[[0.33, 1], [0.1, 0.88], [0, 0.5], [0.1, 0.12], [0.33, 0], [0.56, 0.12], [0.66, 0.5], [0.56, 0.88], [0.33, 1]]], 0.66],
  V: [[[[0, 1], [0.33, 0], [0.66, 1]]], 0.66],
  E: [[[[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.52], [0.46, 0.52]]], 0.55],
  R: [[[[0, 0], [0, 1], [0.38, 1], [0.56, 0.86], [0.56, 0.66], [0.38, 0.52], [0, 0.52]], [[0.3, 0.52], [0.6, 0]]], 0.6],
};
/**
 * Mot en relief (marque forgée ou estampée), centré à l'origine, dans le plan XY, face vers +Z : traits demi-ronds de
 * demi-largeur r, hauteur h (m).
 */
export function mot(texte, h, r, materiau) {
  const pos = [], idx = [], ecart = 0.3;
  const larg = [...texte].reduce((t, c) => t + LETTRES[c][1] + ecart, -ecart);
  let x0 = -larg / 2;
  for (const c of texte) {
    for (const ligne of LETTRES[c][0]) {
      const pts = ligne.map(([x, y]) => [(x0 + x) * h, (y - 0.5) * h]);
      const ferme = pts.length > 2 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-9;
      const base = pos.length / 3;
      pts.forEach((p, i) => {
        const a = i ? pts[i - 1] : ferme ? pts[pts.length - 2] : null, b = i < pts.length - 1 ? pts[i + 1] : ferme ? pts[1] : null;
        const u = a ? [p[0] - a[0], p[1] - a[1]] : null, v = b ? [b[0] - p[0], b[1] - p[1]] : null;
        const nu = u && Math.hypot(...u), nv = v && Math.hypot(...v);
        const n1 = u ? [-u[1] / nu, u[0] / nu] : [-v[1] / nv, v[0] / nv], n2 = v ? [-v[1] / nv, v[0] / nv] : n1;
        let m = [n1[0] + n2[0], n1[1] + n2[1]];
        const k = Math.min(2 / (m[0] * m[0] + m[1] * m[1] || 1), 1.6); // onglet aux coins
        m = [m[0] * k, m[1] * k];
        for (const [t, z] of [[1, 0], [0.6, 0.75], [-0.6, 0.75], [-1, 0]]) pos.push(p[0] + m[0] * r * t, p[1] + m[1] * r * t, z * r);
      });
      const n = pts.length;
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < 3; j++) {
        const a = base + i * 4 + j, b = a + 1, d = a + 4, e = b + 4;
        idx.push(a, b, d, b, e, d);
      }
      if (!ferme) for (const [q, s] of [[base, 1], [base + (n - 1) * 4, -1]]) idx.push(...(s > 0 ? [q, q + 2, q + 1, q, q + 3, q + 2] : [q, q + 1, q + 2, q, q + 2, q + 3]));
    }
    x0 += LETTRES[c][1] + ecart;
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, materiau);
  // Orientation : le dessus des traits regarde +Z.
  const nz = g.attributes.normal;
  let somme = 0;
  for (let i = 0; i < nz.count; i++) somme += nz.getZ(i);
  if (somme < 0) {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
    g.computeVertexNormals();
  }
  g.userData.edgeAngle = 180;
  o.userData.noEdges = true;
  return o;
}
