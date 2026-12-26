// Dernière couche des STM-1500, par-dessus la patine et l'usure du site :
//  - reflet borné là où un détail (chanfrein, bord de tôle, cordon, tête de vis) est plus fin que le pixel : son éclat, moyenné avec les
//    pixels voisins, faisait des points blancs qui clignotaient le long des longerons noirs et des cornières ;
//  - film de poussière grise égal sur les faces tournées vers le haut, plus mince au bord où l'on frotte, plus épais contre ce qui dépasse.
// Rien d'autre : ni tache au milieu d'une tôle, ni relief. Aucun triangle ajouté.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { enveloppe } from './patine.js';
import { bruit } from '../_patine/volume.js';

/** Comme enveloppe(), mais s'empile sur une matière déjà enveloppée (patine) : l'ajout du dessous et ses clones restent. */
function empiler(m, cle, ajout) {
  const prog = Object.getOwnPropertyDescriptor(m, 'onBeforeCompile'), prg = Object.getOwnPropertyDescriptor(m, 'customProgramCacheKey');
  if (!prog?.get) return enveloppe(m, cle, ajout);
  const clone = m.clone;
  Object.defineProperties(m, {
    onBeforeCompile: { configurable: true, get: () => { const f = prog.get(); return (s, r) => { f(s, r); ajout(s); }; }, set: prog.set },
    customProgramCacheKey: { configurable: true, get: () => { const f = prg.get(); return () => `${f()}|${cle}`; }, set: prg.set },
  });
  m.clone = () => empiler(clone.call(m), cle, ajout);
  return m;
}

const PARS = /* glsl */`uniform vec4 uStF;   // poussière des dessus, reflet le plus fort d'un détail fin, d'une face, métal
uniform vec3 uStC;
uniform highp sampler3D uStB;
uniform float uStV;   // crasse de la boulonnerie, 0 à 1
float stPoudre = 0.0, stCrasse = 0.0;
`;
const POUDRE = /* glsl */`
if ( uStV > 0.0 ) {   // vis, écrous, axes : la même crasse que la tôle, chanfreins compris
  vec4 c1 = texture( uStB, vSurfP * 31.0 + 0.2 ), c2 = texture( uStB, vSurfP.zxy * 9.0 + 0.7 );
  stCrasse = clamp( uStV * ( 0.8 + 0.9 * ( c1.a - 0.5 ) + 0.5 * ( c2.g - 0.5 ) ), 0.0, 0.92 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uStC * ( 0.26 + 0.42 * c1.b ), stCrasse ); roughnessFactor = mix( roughnessFactor, 0.74, stCrasse );
}
{
  #ifdef ST_PATINE
    vec3 stN = normalize( vPtN ), stP = vPtP;
  #else
    vec3 stN = inverseTransformDirection( normalize( vNormal ), viewMatrix ), stP = vSurfP;
  #endif
  if ( ! gl_FrontFacing ) stN = - stN;
  float stD = uStF.x * smoothstep( 0.55, 0.96, stN.y );
  if ( stD > 0.0 ) {
    float stB = 1.0;
    #ifdef ST_BORD
      stB = min( min( vUsure.x, vUsure.y ), vUsure.z ) * 2.0; if ( max( max( vUsure.x, vUsure.y ), vUsure.z ) <= 0.0 ) stB = 1.0;
    #endif
    // Film mince et inégal, essuyé sur quelques centimètres le long des rives et des poignées, amassé au pied de ce qui se dresse.
    vec4 g1 = texture( uStB, vSurfP * vec3( 1.1, 1.1, 2.9 ) + 0.4 ), g2 = texture( uStB, vSurfP.zxy * 6.3 + 0.1 ), g3 = texture( uStB, vSurfP.yzx * 27.0 );
    float stM = g1.b * 0.45 + g2.a * 0.55, stG = g3.a * 0.6 + g2.b * 0.4;
    stPoudre = stD * ( 0.6 + 1.05 * ( stM - 0.5 ) + 0.55 * ( stG - 0.5 ) ) * mix( 0.22, 1.0, smoothstep( 0.0, 0.07, stB + 0.09 * ( stM - 0.5 ) ) );
    #ifdef ST_PATINE
      { vec3 V = ( stP - uPtMin ) * uPtInv; stPoudre += stD * 0.7 * smoothstep( 0.08, 0.5, texture( uPtVol, V + stN * uPtInv * 0.05 ).b ) * ( 0.4 + 1.2 * stM ); }
    #endif
    stPoudre = clamp( stPoudre, 0.0, 0.9 );
    diffuseColor.rgb = mix( diffuseColor.rgb, uStC * ( 0.7 + 0.6 * g3.a ), stPoudre );
    roughnessFactor = mix( roughnessFactor, 0.85, stPoudre );
  }
}
`;
const BORNE = /* glsl */`#include <lights_fragment_end>
{
  float stX = max( length( dFdx( vViewPosition ) ), length( dFdy( vViewPosition ) ) ), stE = 1.0e3;
  #ifdef ST_BORD
    stE = min( min( vUsure.x, vUsure.y ), vUsure.z ) * 2.0; if ( max( max( vUsure.x, vUsure.y ), vUsure.z ) <= 0.0 ) stE = 1.0e3;
  #endif
  // Mince : l'arête est à moins de deux pixels ; rond : la surface tourne de plus d'un demi-radian dans le pixel.
  float stT = max( 1.0 - smoothstep( 0.7, 2.4, stE / max( stX, 1.0e-6 ) ), smoothstep( 0.25, 0.9, length( fwidth( normalize( vNormal ) ) ) ) );
  float stL = mix( mix( uStF.z, uStF.w, step( 0.5, metalnessFactor ) ), uStF.y, stT );
  vec3 stS = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float stM = max( stS.r, max( stS.g, stS.b ) );
  float stK = stM > stL ? stL * ( 1.0 + 0.18 * log( stM / stL ) ) / stM : 1.0;
  reflectedLight.directSpecular *= stK; reflectedLight.indirectSpecular *= stK;
  #ifdef USE_CLEARCOAT
    stS = ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat; stM = max( stS.r, max( stS.g, stS.b ) );
    stK = stM > stL ? stL * ( 1.0 + 0.18 * log( stM / stL ) ) / stM : 1.0;
    clearcoatSpecularDirect *= stK; clearcoatSpecularIndirect *= stK;
  #endif
}`;
const COUCHE = '#ifdef USE_CLEARCOAT\n  material.clearcoat *= 1.0 - 0.85 * stPoudre;\n#endif\n#include <lights_fragment_begin>';

function injecter(s, u) {
  const f = s.fragmentShader;
  if (!f.includes('#include <lights_fragment_end>') || !f.includes('vSurfP')) return;   // matière fantôme
  Object.assign(s.uniforms, u);
  s.fragmentShader = (f.includes('varying vec4 vUsure;') ? '#define ST_BORD\n' : '') + (f.includes('varying vec3 vPtP;') ? '#define ST_PATINE\n' : '') + f.replace('void main() {', `${PARS}void main() {`)
    .replace('#include <metalnessmap_fragment>', `${POUDRE}\n#include <metalnessmap_fragment>`)
    .replace('#include <lights_physical_fragment>', 'metalnessFactor *= 1.0 - 0.9 * stCrasse;\n#include <lights_physical_fragment>').replace('#include <lights_fragment_begin>', COUCHE).replace('#include <lights_fragment_end>', BORNE);
}

const FAITES = new Map(), SOUPLE = /^(hose|boyau|gaine|caoutchouc|tresse|spirale|toile|braid|ruban)/i;
/**
 * Pose la couche sur les pièces données. poussiere : film des dessus, 0 à 1 ; teinte ; fin, face, metal : reflet le plus fort (luminance)
 * d'un détail plus fin que le pixel, d'une face peinte, d'une face d'acier ; vis : crasse de la boulonnerie zinguée, 0 à 1 ;
 * pieces : { repère: { poussiere } }.
 */
export function finir(objets, { cle, poussiere = 0.3, teinte = 0x6e6a64, fin = 0.22, face = 1.5, metal = 3, vis = 0, pieces = {}, sauf = null }) {
  const B = { value: bruit() };
  objets.forEach((p) => {
    const ref = p.userData.partRef, q = pieces[ref]?.poussiere ?? poussiere, u = { uStF: { value: new THREE.Vector4(q, fin, face, metal) }, uStC: { value: new THREE.Color(teinte) }, uStB: B, uStV: { value: 0 } }, uV = { ...u, uStV: { value: vis } };
    p.traverse((o) => {
      const m = o.material;
      if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || !m.userData.fin || m.map || m.transparent || m.userData.stmFini || !Object.hasOwn(m, 'onBeforeCompile') || /^planches/.test(m.name) || sauf?.test(m.name)) return;
      const k = `${cle}|${q}|${m.uuid}`; let n = FAITES.get(k);
      if (!n) {
        n = m.clone(); n.userData.stmFini = true;
        const f = m.userData.fin; withFinish(n, typeof f === 'string' ? f : 'paint', typeof f === 'string' ? null : f);
        const v = SOUPLE.test(m.name) ? { ...u, uStF: { value: new THREE.Vector4(q * 0.6, fin, face, metal) } } : /^zinc/.test(m.name) ? uV : u;
        empiler(n, 'stm-fini', (s) => injecter(s, v)); FAITES.set(k, n);
      }
      o.material = n;
    });
  });
}
/** Enveloppe un constructeur, après avecPatine : toutes les pièces posées reçoivent la couche. */
export const avecFini = (builder, reglages) => (api, opts) => {
  const l = [], r = builder({ ...api, S: api.S, part: (...q) => { const p = api.part(...q); l.push(p); return p; }, add: (o) => { api.add(o); l.push(o); return o; } }, opts);
  finir(l, reglages);
  return r;
};
