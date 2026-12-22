// Coupe du trou (coupe.js), vue « Transparence » (François, 2026-12-21 : « au lieu de couper en deux utiliser
// transparence pour montrer interaction, montrer vue intérieure avec vrais matériaux ») : les pièces qui entourent (tiges,
// raccords, tube extérieur, alésoir, couronne, tube intérieur, boîtier d'arrache-carotte) sont entières ; leur moitié
// avant est transparente comme du verre, leur moitié arrière garde son vrai acier et sert de fond ; les pièces du dedans
// (tête, overshot, arrache-carotte, arrêtoir, carotte) sont entières et opaques, dans leurs vraies matières. Sans
// hachures ni teinte de dessin (coupe-tranches.js, VERRE).
//
// Moitié avant : même géométrie que la pièce (rien de copié), autre matière. Verre : presque invisible de face, plus
// dense là où la surface fuit le regard (bords, bouts, épaulements) : on voit la forme de la pièce sans perdre le
// dedans. Il n'écrit pas la profondeur et passe après les pièces opaques. Un seul programme pour toutes.
import * as THREE from 'three';

// opacité de face, au bord, et finesse du bord (valeurs non validées, à l'œil sur les captures)
const FACE = 0.07, BORD = 0.62, FINESSE = 2.6;
const C_BOUGE = new THREE.Color().setRGB(1, 0.27, 0, THREE.LinearSRGBColorSpace);

/** creerVerre() : ajouter(mesh, { plan, teinte, miroir, rang }), maj(actif) à chaque image avant le rendu. */
export function creerVerre() {
  const suivis = [];
  const matiere = (teinte, plan, miroir, face) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTeinte: { value: new THREE.Color(teinte) }, uOpacite: { value: 1 }, uFace: { value: face }, uBouge: { value: 0 }, uBougeC: { value: C_BOUGE }, uMiroir: { value: miroir ? 1 : 0 } },
      vertexShader: `#include <common>
#include <clipping_planes_pars_vertex>
uniform float uMiroir;
varying vec3 vN;
varying vec3 vV;
varying float vFace;
void main() {
  // tube simple (demi-anneau) : sa face coupée, dans le plan de coupe, n'existe pas sur la pièce entière
  vFace = uMiroir * step(0.9, normal.z) * step(abs(position.z), 1e-4);
  vN = normalize(normalMatrix * normal);
  #include <begin_vertex>
  #include <project_vertex>
  vV = -mvPosition.xyz;
  #include <clipping_planes_vertex>
}`,
      fragmentShader: `#include <common>
#include <clipping_planes_pars_fragment>
uniform vec3 uTeinte;
uniform vec3 uBougeC;
uniform float uOpacite;
uniform float uFace;
uniform float uBouge;
varying vec3 vN;
varying vec3 vV;
varying float vFace;
void main() {
  if (vFace > 0.5) discard;
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN), v = normalize(vV);
  float d = clamp(abs(dot(n, v)), 0.0, 1.0);
  float bord = pow(1.0 - d, ${FINESSE.toFixed(2)});
  // reflet long et doux d'une lampe au-dessus, à gauche de la caméra
  float eclat = pow(max(dot(n, normalize(v + normalize(vec3(-0.25, 0.9, 0.55)))), 0.0), 60.0);
  // et reflet étroit, plus bas : deux lampes, comme sur un vrai tube poli
  eclat += 0.5 * pow(max(dot(n, normalize(v + normalize(vec3(0.5, -0.55, 0.7)))), 0.0), 180.0);
  vec3 c = mix(uTeinte, vec3(1.0), 0.25 * bord + 0.6 * min(eclat, 1.0));
  c = mix(c, uBougeC, min(uBouge, 1.0) * smoothstep(0.55, 0.9, bord));
  gl_FragColor = vec4(c, uOpacite * min(mix(uFace, ${BORD.toFixed(3)}, bord) + 0.22 * eclat, 1.0));
  #include <colorspace_fragment>
}`,
      transparent: true, depthWrite: false, toneMapped: false, side: THREE.FrontSide,
    });
    if (plan) { m.clipping = true; m.clippingPlanes = [].concat(plan); }
    return m;
  };
  /**
   * mesh : pièce qui entoure (elle garde sa moitié arrière). plan : plan (ou plans) qui garde la moitié avant (pièces du catalogue,
   * entières) ; miroir : demi-anneau (tubes simples), moitié avant = son image dans le plan de coupe. rang : ordre de
   * dessin (les pièces du dedans d'abord) ; face : opacité de face (couronne : plus dense, on voit ses diamants) ;
   * vu() : la moitié avant est-elle ouverte à cette image.
   */
  function ajouter(mesh, { plan = null, teinte = 0xc8d2da, miroir = false, rang = 0, face = FACE, racine = null, vu = null } = {}) {
    const v = new THREE.Mesh(mesh.geometry, matiere(teinte, plan, miroir, face));
    if (miroir) v.scale.z = -1;
    v.renderOrder = 4 + 0.1 * rang; // après les pièces opaques, avant l'eau (5)
    v.raycast = () => {};
    v.userData.verre = true;
    v.visible = false;
    // racine : posé là plutôt que dans la pièce (vue « Tête » : ses matières sont posées en parcourant chaque pièce)
    if (racine) { v.matrixAutoUpdate = false; v.frustumCulled = false; racine.add(v); } else mesh.add(v);
    suivis.push({ mesh, v, racine, vu });
    return v;
  }
  /** Suit la pièce : géométrie (refaite en route), visibilité, opacité, trait orange quand elle bouge. */
  function maj(actif) {
    for (const { mesh, v, racine, vu } of suivis) {
      const m = mesh.material, u = v.material.uniforms;
      v.visible = actif && m.visible !== false && m.opacity > 0.01 && (!vu || vu());
      if (v.visible && racine) for (let o = mesh; o; o = o.parent) if (!o.visible) { v.visible = false; break; }
      if (!v.visible) continue;
      if (racine) { mesh.updateWorldMatrix(true, false); v.matrix.copy(mesh.matrixWorld); }
      if (v.geometry !== mesh.geometry) v.geometry = mesh.geometry;
      u.uOpacite.value = m.opacity;
      u.uBouge.value = m.userData.lisere ? Math.min(m.userData.lisere.value, 1) : 0;
    }
  }
  return { ajouter, maj, get nombre() { return suivis.length; } };
}
