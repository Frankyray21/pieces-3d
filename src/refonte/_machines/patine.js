// Patine d'une machine réelle : couche de shader posée par-dessus la peinture et l'usure du site (src/viewer/usure.js), réglée
// par unité et par repère d'après les photos. Elle lit un volume des creux de la machine entière (poussière sous les brides et
// dans les angles) et la hauteur au-dessus du sol (boue du bas), sans ajouter un triangle.
// Tout est calculé dans le repère de la machine au repos : une pièce éclatée garde sa saleté.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';

const NEUTRE = {
  creux: 0,        // poussière dans les creux et sous les brides, 0 à 1
  dessus: 0,       // poussière posée sur les dessus
  poussiere: 0x8d877c,
  boue: 0,         // boue du bas, 0 à 1 ; se fond vers le haut, plus claire et plus épaisse près du sol
  hautBoue: 0.4,   // hauteur (m) où elle s'éteint
  teinteBoue: 0x7d6a50,
  graisse: 0,      // graisse sombre autour des foyers (mandrin, paliers…) et un peu dans les creux
  aretes: 0,       // arêtes et portées usées au métal
  eraflures: 0,    // éraflures couchées le long de l'axe de la machine
  ecailles: 0,     // peinture partie en plaques de tailles inégales, 0 à 1
  sousPeinture: 0x6b4124, // couleur sous les écailles
  coulures: 0,     // traînées sombres vers le bas des faces debout
  lustre: 0.5,     // brillance et teinte qui varient par grandes plages
  terni: 0,        // métal nu (boulons, axes) terni
};

// ------------------------------------------------------------------ volume des creux
const SOUPLE = /^(hose|boyau|gaine|ruban|caoutchouc|tresse|spirale|toile|braid|planches|inscription)/i;
/** Matière de la machine de part et d'autre de chaque point, floue sur 7 cm (pas de 2,8 cm) : { tex, min, inv } dans le repère de ref. */
function volumeCreux(objets, ref, pas = 0.028) {
  const inv = new THREE.Matrix4().copy(ref.matrixWorld).invert(), M = new THREE.Matrix4(), l = [], b = new THREE.Box3(), q = new THREE.Box3();
  for (const p of objets) p.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.isEdges || Array.isArray(o.material) || o.material.transparent || SOUPLE.test(o.material.name || '')) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    q.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
    if (q.min.distanceTo(q.max) < 0.06) return;   // boulonnerie : trop petite pour faire un creux
    b.union(q); l.push(o);
  });
  if (!l.length) return null;
  b.expandByScalar(pas * 3);
  const T = b.getSize(new THREE.Vector3()), nx = Math.ceil(T.x / pas), ny = Math.ceil(T.y / pas), nz = Math.ceil(T.z / pas);
  let A = new Float32Array(nx * ny * nz), W = new Float32Array(A.length);
  const { x: X, y: Y, z: Z } = b.min;
  const poser = (x, y, z) => { A[((x - X) / pas | 0) + nx * (((y - Y) / pas | 0) + ny * ((z - Z) / pas | 0))] = 1; };
  for (const o of l) {
    const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, V = new Float32Array(P.count * 3), e = M.multiplyMatrices(inv, o.matrixWorld).elements, p = P.array;
    if (P.isInterleavedBufferAttribute) continue;
    for (let i = 0; i < V.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; V[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; V[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = 0; i + 2 < n; i += 3) {
      const a = 3 * (I ? I.array[i] : i), c = 3 * (I ? I.array[i + 1] : i + 1), d = 3 * (I ? I.array[i + 2] : i + 2);
      const ux = V[c] - V[a], uy = V[c + 1] - V[a + 1], uz = V[c + 2] - V[a + 2], vx = V[d] - V[a], vy = V[d + 1] - V[a + 1], vz = V[d + 2] - V[a + 2];
      const eu = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz)), ev = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
      if (eu < pas * 0.6 && ev < pas * 0.6) { poser(V[a], V[a + 1], V[a + 2]); continue; }
      const nu = Math.ceil(eu / (pas * 0.9)) || 1, nv = Math.ceil(ev / (pas * 0.9)) || 1;
      for (let j = 0; j <= nu; j++) for (let k = 0; k <= nv; k++) { const s = j / nu, t = (k / nv) * (1 - s); poser(V[a] + ux * s + vx * t, V[a + 1] + uy * s + vy * t, V[a + 2] + uz * s + vz * t); }
    }
  }
  // Flou 1 2 3 2 1 par axe ; les bords du volume sont vides.
  const lisser = (s) => { const n = A.length - 2 * s; W.fill(0); for (let i = 2 * s; i < n; i++) W[i] = (A[i - 2 * s] + A[i + 2 * s] + 2 * (A[i - s] + A[i + s]) + 3 * A[i]) / 9; [A, W] = [W, A]; };
  lisser(1); lisser(nx); lisser(nx * ny);
  const D = new Uint8Array(A.length); for (let i = 0; i < D.length; i++) D[i] = Math.min(255, Math.max(0, A[i] * 360));
  const tex = new THREE.Data3DTexture(D, nx, ny, nz);
  Object.assign(tex, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  return { tex, min: b.min.clone(), inv: new THREE.Vector3(1 / (nx * pas), 1 / (ny * pas), 1 / (nz * pas)) };
}

// ------------------------------------------------------------------ shader
const VERT_PARS = /* glsl */`#include <common>
uniform mat4 uPtM;
varying vec3 vPtP;
varying vec3 vPtN;`;
const VERT = /* glsl */`#include <project_vertex>
{ vec4 ptQ = vec4( transformed, 1.0 ); vec3 ptR = objectNormal;
#ifdef USE_INSTANCING
  ptQ = instanceMatrix * ptQ; ptR = mat3( instanceMatrix ) * ptR;
#endif
  mat4 ptM = uPtM * modelMatrix; vPtP = ( ptM * ptQ ).xyz; vPtN = mat3( ptM ) * ptR; }`;
const FRAG_PARS = /* glsl */`varying vec3 vPtP;
varying vec3 vPtN;
uniform highp sampler3D uPtVol;
uniform vec3 uPtMin, uPtInv, uPtAxe, uPtCP, uPtCB, uPtCS;
uniform vec4 uPtA, uPtB, uPtC, uPtF[ 6 ];
float ptMetal = 0.0, ptVernis = 1.0;
float ptB( vec3 p, vec3 w, float f, float o ) { return dot( w, vec3( texture2D( uSurfTex, p.zy * f + o ).b, texture2D( uSurfTex, p.xz * f + o * 1.7 ).b, texture2D( uSurfTex, p.xy * f + o * 2.3 ).b ) ); }`;
// uPtA : creux, dessus, arêtes, éraflures ; uPtB : boue, hauteur, graisse, écailles ; uPtC : coulures, lustre, terni.
const FRAG = /* glsl */`
{
  vec3 pN = normalize( vPtN ) * ( gl_FrontFacing ? 1.0 : -1.0 ), pW = pow( abs( pN ), vec3( 6.0 ) ); pW /= pW.x + pW.y + pW.z + 1e-5;
  vec3 pP = vPtP;
  vec2 pQ = pW.x >= pW.y && pW.x >= pW.z ? pP.zy : ( pW.y >= pW.z ? pP.xz : pP.xy );
  float gL = ptB( pP, pW, 0.37, 0.13 ), gM = ptB( pP, pW, 1.31, 0.47 ), gC = ptB( pP, pW, 5.3, 0.29 );
  float gF = texture2D( uSurfTex, mat2( 0.8, 0.6, -0.6, 0.8 ) * pQ * 2.3 + 0.61 ).a, gT = texture2D( uSurfTex, mat2( 0.6, -0.8, 0.8, 0.6 ) * pQ * 13.0 + 0.27 ).a;
  float haut = pP.y, dessus = smoothstep( 0.3, 0.9, pN.y ), debout = 1.0 - smoothstep( 0.35, 0.8, abs( pN.y ) );
  float brume = gM * 0.42 + gC * 0.33 + gF * 0.25;
  #ifdef PT_BORD
    float bord = min( min( vUsure.x, vUsure.y ), vUsure.z ) * 2.0;
    if ( max( max( vUsure.x, vUsure.y ), vUsure.z ) <= 0.0 ) bord = 2.0;
  #else
    float bord = 2.0;
  #endif
  // Creux : matière vue à 4 cm devant la face ; une face plane donne 0,24, un angle le double, une poche plus encore.
  float cr = texture( uPtVol, ( pP + pN * 0.042 - uPtMin ) * uPtInv ).r;
  float creux = smoothstep( 0.3, 0.62, cr + ( gC - 0.5 ) * 0.14 );
  float nu = step( 0.5, metalness );

  // Lustre et teinte qui varient par grandes plages.
  float lus = uPtC.y * ( 1.0 - 0.65 * nu );
  diffuseColor.rgb *= 1.0 + lus * ( 0.5 * ( gL - 0.5 ) + 0.42 * ( gM - 0.5 ) + 0.18 * ( gF - 0.5 ) ) - 0.3 * lus * creux;
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + lus * ( 1.1 * ( gM - 0.5 ) + 0.9 * ( gC - 0.5 ) + 0.5 * ( gT - 0.5 ) ) ), min( roughnessFactor, 0.34 ), 1.0 );
  // Métal terni.
  float te = uPtC.z * nu * ( 0.75 + 0.5 * gF );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.062, 0.05 ) * ( 0.6 + 0.9 * gT ), clamp( te, 0.0, 0.92 ) );
  roughnessFactor = mix( roughnessFactor, 0.62, te ); ptMetal -= 0.5 * te;

  // Écailles : trois échelles mêlées, donc des plaques de toutes tailles, regroupées, rongées par le grain ; bord ombré.
  if ( uPtB.w > 0.0 && nu < 0.5 ) {
    float ec = gL * 0.36 + gM * 0.42 + gC * 0.22 + 0.13 * ( 1.0 - smoothstep( 0.0, 0.035, bord ) ) + 0.1 * ( gF - 0.5 ) + 0.09 * ( gT - 0.5 );
    float se = 0.79 - 0.3 * uPtB.w, pl = smoothstep( se, se + 0.03, ec ), ma = smoothstep( se - 0.07, se, ec ) * ( 1.0 - pl );
    diffuseColor.rgb *= 1.0 - 0.35 * ma;
    diffuseColor.rgb = mix( diffuseColor.rgb, uPtCS * ( 0.45 + 0.9 * mix( gF, gT, 0.5 ) ), pl * 0.92 );
    roughnessFactor = mix( roughnessFactor, 0.9, pl ); ptVernis *= 1.0 - pl;
  }
  // Coulures sombres vers le bas des faces debout.
  float co = smoothstep( 0.5, 0.82, texture2D( uSurfTex, vec2( ( pP.x + pP.z ) * 4.3, haut * 0.31 ) + 0.13 ).b ) * debout * uPtC.x * smoothstep( 0.25, 0.7, gM );
  diffuseColor.rgb *= 1.0 - 0.62 * co; roughnessFactor = mix( roughnessFactor, 0.6, 0.6 * co );
  // Arêtes usées : liseré de largeur très inégale, absent des creux, large là où la main et la tige passent.
  float us = uPtA.z * smoothstep( 0.5, 0.72, 0.62 * ( 1.0 - smoothstep( 0.0, 0.0015 + 0.017 * gC * gM * uPtA.z, bord ) ) + ( gM - 0.4 ) * 0.7 + ( gT - 0.5 ) * 0.35 ) * step( bord, 0.03 ) * ( 1.0 - creux );
  // Éraflures couchées le long de l'axe, par paquets.
  float s = dot( pP, uPtAxe ), t = dot( pP, cross( pN, uPtAxe ) );
  float er = smoothstep( 0.77, 0.86, texture2D( uSurfTex, vec2( s * 0.55 + t * 0.7, t * 11.0 + s * 0.9 ) + 0.41 ).a ) * 0.8 + smoothstep( 0.8, 0.87, texture2D( uSurfTex, vec2( s * 1.7 - t, t * 31.0 - s * 2.0 ) + 0.07 ).a );
  er *= uPtA.w * smoothstep( 0.5, 0.68, gM * 0.6 + gL * 0.4 ) * ( 1.0 - creux ) * ( 1.0 - 0.6 * nu );
  float me = clamp( max( us, er * 0.55 ), 0.0, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.29, 0.28, 0.265 ) * ( 0.7 + 0.6 * gT ), me );
  roughnessFactor = mix( roughnessFactor, 0.38, me ); ptMetal += 0.75 * me * ( 1.0 - nu ); ptVernis *= 1.0 - me;

  // Poussière : voile continu dans les creux et sur les dessus, essuyé aux arêtes.
  float voile = smoothstep( 0.18, 0.72, brume ), frotte = mix( 0.4, 1.0, smoothstep( 0.0, 0.03, bord ) );
  float po = 1.0 - ( 1.0 - uPtA.x * creux * ( 0.45 + 0.55 * voile ) ) * ( 1.0 - uPtA.y * ( dessus * ( 0.25 + 0.75 * voile ) + 0.16 * voile ) * frotte );
  po *= 0.86 + 0.28 * gT;
  // Boue du bas : dégradé rongé par le bruit, plus clair en bas, plus épais sur les dessus et dans les angles.
  float li = uPtB.y * ( 0.45 + 0.8 * gM + 0.35 * gC ), hb = haut + ( gF - 0.5 ) * 0.07 - 0.1 * creux - 0.07 * dessus;
  float bo = uPtB.x * ( 1.0 - smoothstep( li * 0.12, li, hb ) ) * ( 0.62 + 0.38 * voile ) * ( 0.8 + 0.4 * gT );
  bo = clamp( bo + 0.55 * uPtB.x * dessus * smoothstep( 0.42, 0.75, brume + 0.2 * creux ) * ( 1.0 - smoothstep( uPtB.y, uPtB.y * 2.6, haut ) ), 0.0, 0.95 );
  vec3 cb = uPtCB * mix( 0.42, 1.12, clamp( 0.25 + 0.75 * bo * ( 0.45 + 0.7 * gC ) + 0.35 * ( gT - 0.5 ) - 0.25 * smoothstep( 0.1, 0.45, haut ), 0.0, 1.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, uPtCP * ( 0.72 + 0.5 * gT ), clamp( po, 0.0, 0.9 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, cb, bo );
  float ma2 = clamp( max( po, bo ), 0.0, 1.0 );
  roughnessFactor = mix( roughnessFactor, 0.94, ma2 ); ptVernis *= 1.0 - ma2; ptMetal -= ma2; sDelta *= 1.0 + 2.5 * bo;

  // Graisse : autour des foyers, coulée vers le bas ; sombre et luisante, la poussière s'y colle.
  float gg = 0.0;
  for ( int i = 0; i < 6; i ++ ) { vec3 d = pP - uPtF[ i ].xyz; d.y *= d.y < 0.0 ? 0.6 : 1.25; gg = max( gg, 1.0 - length( d ) / max( uPtF[ i ].w, 1e-3 ) ); }
  float gr = smoothstep( 0.36, 0.72, 0.95 * max( gg, 0.0 ) + 0.28 * creux * step( 0.01, uPtB.z ) + ( brume - 0.5 ) * 1.1 + 0.16 * co ) * min( uPtB.z * 1.3, 0.94 );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.013, 0.010, 0.007 ), vec3( 0.06, 0.047, 0.033 ), smoothstep( 0.45, 0.8, gT * 0.6 + gC * 0.4 ) ), gr );
  roughnessFactor = mix( roughnessFactor, 0.24 + 0.4 * gF, gr ); ptVernis *= 1.0 - gr; ptMetal -= gr;
}`;

function injecter(s, e) {
  if (!s.fragmentShader.includes('vec3 sP = vSurfP;')) return;   // matière fantôme, sans relief
  Object.assign(s.uniforms, e.uniforms);
  s.vertexShader = s.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <project_vertex>', VERT);
  s.fragmentShader = (s.fragmentShader.includes('varying vec4 vUsure;') ? '#define PT_BORD\n' : '') + s.fragmentShader.replace('void main() {', `${FRAG_PARS}\nvoid main() {`)
    .replace('#include <metalnessmap_fragment>', `${FRAG}\n#include <metalnessmap_fragment>`)
    .replace('#include <normal_fragment_begin>', 'metalnessFactor = clamp( metalnessFactor + ptMetal, 0.0, 1.0 );\n#include <normal_fragment_begin>')
    .replace('#include <lights_fragment_begin>', '#ifdef USE_CLEARCOAT\n  material.clearcoat *= clamp( ptVernis, 0.0, 1.0 );\n#endif\n#include <lights_fragment_begin>');
}
/**
 * Garde un ajout de shader sur une matière quand le site la clone (usure, survol, coupe) ou refait son programme :
 * ajout(shader) s'exécute toujours après le programme en place.
 */
export function enveloppe(m, cleProg, ajout) {
  let prog = m.onBeforeCompile, cle = m.customProgramCacheKey;
  Object.defineProperties(m, {
    onBeforeCompile: { configurable: true, get: () => (s, r) => { prog.call(m, s, r); ajout(s); }, set: (f) => { prog = f; } },
    customProgramCacheKey: { configurable: true, get: () => () => `${cle.call(m)}|${cleProg}`, set: (f) => { cle = f; } },
  });
  m.clone = () => enveloppe(Object.getPrototypeOf(m).clone.call(m), cleProg, ajout);
  return m;
}

// ------------------------------------------------------------------ pose
const FAITES = new Map(), SERIES = new Map(), C = (h) => new THREE.Color(h);
/**
 * Patine les pièces déjà posées dans un même parent. reglages : { cle, defaut, pieces: { repère: réglages }, foyers: [[x, y, z, rayon], …]
 * (six au plus, m, repère du parent), axe: [x, y, z] des éraflures, sauf: test sur le nom des matières laissées telles quelles }.
 */
export function patiner(objets, { cle, defaut = {}, pieces = {}, foyers = [], axe = [1, 0, 0], sauf = null }) {
  const ref = objets[0]?.parent; if (!ref) return;
  let haut = ref; while (haut.parent) haut = haut.parent;
  haut.updateMatrixWorld(true);
  const vol = volumeCreux(objets.filter((o) => o.userData.partRef != null), ref); if (!vol) return;
  const inv = new THREE.Matrix4().copy(ref.matrixWorld).invert(), F = Array.from({ length: 6 }, (_, i) => new THREE.Vector4(...(foyers[i] || [0, -99, 0, 0.001]))), A = new THREE.Vector3(...axe).normalize();
  objets.forEach((p, rang) => {
    const g = { ...NEUTRE, ...defaut, ...pieces[p.userData.partRef] }, repos = inv.clone().multiply(p.matrixWorld), M = new THREE.Matrix4();
    const valeurs = {
      uPtVol: vol.tex, uPtMin: vol.min, uPtInv: vol.inv, uPtAxe: A, uPtF: F, uPtA: new THREE.Vector4(g.creux, g.dessus, g.aretes, g.eraflures), uPtB: new THREE.Vector4(g.boue, g.hautBoue, g.graisse, g.ecailles),
      uPtC: new THREE.Vector4(g.coulures, g.lustre, g.terni, 0), uPtCP: C(g.poussiere), uPtCB: C(g.teinteBoue), uPtCS: C(g.sousPeinture),
    };
    // Une série d'uniformes par pièce, reprise d'une ouverture à l'autre (les programmes déjà compilés la gardent).
    const k0 = `${cle}|${rang}`; let e = SERIES.get(k0);
    if (!e) {
      e = { M, uniforms: Object.fromEntries(Object.keys(valeurs).map((n) => [n, { value: null }])) }; SERIES.set(k0, e);
      // Du monde au repère de la machine au repos : suit la pièce quand la vue éclatée la déplace.
      e.uniforms.uPtM = { get value() { return e.M.copy(e.piece.matrixWorld).invert().premultiply(e.repos); } };
    }
    e.piece = p; e.repos = repos;
    if (rang === 0 && e.uniforms.uPtVol.value) e.uniforms.uPtVol.value.dispose();
    for (const n in valeurs) e.uniforms[n].value = valeurs[n];
    p.traverse((o) => {
      const m = o.material;
      // Objets hors liste (boyaux et leurs attaches) : seules leurs tôles peintes sont patinées.
      if (p.userData.partRef == null && !/^(red|black|umBlue|grey|rouge|noir)/i.test(m?.name || '')) return;
      if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || !m.userData.fin || m.map || m.transparent || SOUPLE.test(m.name) || sauf?.test(m.name)) return;
      const k = `${k0}|${m.uuid}`; let n = FAITES.get(k);
      if (!n) { n = m.clone(); withFinish(n, typeof m.userData.fin === 'string' ? m.userData.fin : 'paint', typeof m.userData.fin === 'string' ? null : m.userData.fin); enveloppe(n, 'patine', (s) => injecter(s, e)); FAITES.set(k, n); }
      o.material = n;
    });
  });
}
/** Enveloppe un constructeur : une fois ses pièces posées, celles que reglages(…) vise sont patinées. refs : repères à prendre (tous par défaut). */
export const avecPatine = (builder, reglages, refs = null) => (api, opts) => {
  const l = [], hors = [], r = builder({ ...api, S: api.S, part: (ref, o, ...q) => { const p = api.part(ref, o, ...q); if (!refs || refs.includes(String(ref))) l.push(p); return p; }, add: (o) => { api.add(o); hors.push(o); return o; } }, opts);
  patiner([...l, ...hors], typeof reglages === 'function' ? reglages(opts) : reglages);
  return r;
};

/**
 * Acier de glissière poli par la table : raies fines et plages de frottement dans l'axe, film de graisse au bord et par longueurs.
 * axe : sens du glissement (repère de l'objet) ; gras : part de graisse, 0 à 1. Non patiné ensuite (nom à mettre dans sauf).
 */
export function acierStrie(nom, base, couleur, { axe = [1, 0, 0], gras = 0.3, metal = 0.55, rugosite = 0.5 } = {}) {
  const k = `strie|${nom}`; if (FAITES.has(k)) return FAITES.get(k);
  const u = { uStA: { value: new THREE.Vector3(...axe).normalize() }, uStG: { value: gras } };
  const m = Object.assign(mat(base).clone(), { name: nom, metalness: metal, roughness: rugosite }); m.color.setHex(couleur); withFinish(m, 'machined');
  FAITES.set(k, enveloppe(m, 'strie', (s) => {
    if (!s.fragmentShader.includes('vec3 sP = vSurfP;')) return;
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uStA;\nuniform float uStG;\nvoid main() {').replace('#include <metalnessmap_fragment>', `{
  float a = dot( sP, uStA ), b = dot( sP, normalize( cross( normalize( vSurfN ), uStA ) + 1e-5 ) );
  float r1 = texture2D( uSurfTex, vec2( a * 0.21, b * 9.0 ) ).b, r2 = texture2D( uSurfTex, vec2( a * 0.6 + 0.3, b * 7.0 + 0.1 ) ).a, r3 = texture2D( uSurfTex, vec2( a * 1.3, b * 19.0 ) ).a;
  float l1 = texture2D( uSurfTex, vec2( a * 0.83 + 0.2, b * 1.7 ) ).b, l2 = texture2D( uSurfTex, vec2( a * 3.1, b * 6.0 + 0.4 ) ).b;
  diffuseColor.rgb *= 0.52 + 0.62 * r1 + 0.5 * ( r2 - 0.5 ) + 0.4 * ( r3 - 0.5 );
  float g = clamp( uStG * smoothstep( 0.72 - 0.4 * uStG, 1.0 - 0.35 * uStG, l1 * 0.6 + l2 * 0.4 + 0.18 * r2 ) * 1.4, 0.0, 0.92 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.022, 0.017, 0.012 ), g );
  roughnessFactor = mix( clamp( roughnessFactor * ( 0.6 + 0.8 * r2 ), 0.2, 1.0 ), 0.34, g );
}
#include <metalnessmap_fragment>`);
  }));
  return FAITES.get(k);
}
