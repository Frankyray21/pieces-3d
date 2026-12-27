import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { sectionPlane } from './materials.js';

// Contour de la pièce choisie ou survolée : un trait blanc bordé de sombre, posé HORS de la pièce, qui garde ainsi ses
// vraies couleurs. Le trait est plein autour de ce qu'on voit, pâle autour de ce qui est caché derrière une autre pièce.

const COUCHE = 30; // couche de three.js réservée au masque
const LARGEUR = { choisie: 2.1, survolee: 1.3 }; // px CSS

/** Silhouette : rouge et vert (présente, visible) pour la pièce choisie, bleu et alpha pour la pièce survolée. */
const masque = (coupe) => {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false });
  Object.assign(m, { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  if (coupe) m.clippingPlanes = [sectionPlane];
  m.userData.u = { tProf: { value: null }, uProf: { value: 0 }, uTaille: { value: new THREE.Vector2(1, 1) }, uPlans: { value: new THREE.Vector2(0.1, 100) }, uSurvol: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.fragmentShader = `uniform sampler2D tProf; uniform float uProf, uSurvol; uniform vec2 uTaille, uPlans;
      float recul(float d) { return uPlans.x * uPlans.y / (uPlans.y - d * (uPlans.y - uPlans.x)); }
      ${s.fragmentShader}`.replace('#include <opaque_fragment>', `
        float vu = 1.0;
        if (uProf > 0.5) { float ici = recul(gl_FragCoord.z), la = recul(texture2D(tProf, gl_FragCoord.xy / uTaille).r); vu = step(ici, la * 1.004 + 0.002); }
        gl_FragColor = uSurvol > 0.5 ? vec4(0.0, 0.0, 1.0, vu) : vec4(1.0, vu, 0.0, 0.0);`)
      .replace('#include <premultiplied_alpha_fragment>', '').replace('#include <colorspace_fragment>', '');
  };
  m.customProgramCacheKey = () => 'contour-masque';
  return m;
};

const TRAIT = {
  uniforms: { tMasque: { value: null }, uTexel: { value: new THREE.Vector2() }, uLarge: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D tMasque; uniform vec2 uTexel, uLarge;
    // plus proche présence autour du pixel : x, y (choisie, sa partie visible), z, w (survolée)
    vec4 autour(float r) {
      vec4 m = vec4(0.0);
      for (int i = 0; i < 16; i++) { float a = float(i) * 0.3926991; m = max(m, texture2D(tMasque, vUv + vec2(cos(a), sin(a)) * r * uTexel)); }
      return m;
    }
    vec2 trait(vec2 dedans, vec2 mi, vec2 pres, vec2 loin) { // (blanc, bord sombre)
      float h = 1.0 - dedans.x, a = max(mi.x, pres.x), f = mix(0.32, 1.0, max(mi.y, pres.y));
      return vec2(a, max(loin.x, a) * 0.6) * h * f;
    }
    void main() {
      vec4 c = texture2D(tMasque, vUv);
      vec4 s1 = autour(uLarge.x * 0.5), s2 = autour(uLarge.x), s3 = autour(uLarge.x * 1.6);
      vec4 h1 = autour(uLarge.y * 0.5), h2 = autour(uLarge.y), h3 = autour(uLarge.y * 1.8);
      vec2 t = max(trait(c.xy, s1.xy, s2.xy, s3.xy), trait(c.zw, h1.zw, h2.zw, h3.zw) * 0.85);
      float a = max(t.x, t.y);
      if (a < 0.004) discard;
      gl_FragColor = vec4(mix(vec3(0.04, 0.05, 0.06), vec3(1.0), t.x / a) * a, a);
    }`,
};

/** Calque de contour d'une visionneuse. dessiner() se pose par-dessus l'image déjà rendue ; rien à faire sans pièce. */
export class Contour {
  constructor() {
    this.taille = new THREE.Vector2();
    this.scene = null;
  }

  _preparer(r) {
    r.getDrawingBufferSize(this.taille);
    const { x: w, y: h } = this.taille;
    if (!this.rt) {
      this.rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, samples: Math.min(4, r.capabilities.maxSamples || 0) });
      this.masques = [masque(false), masque(true)];
      this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ ...TRAIT, uniforms: THREE.UniformsUtils.clone(TRAIT.uniforms), depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, toneMapped: false }));
      this.quad.material.uniforms.tMasque.value = this.rt.texture;
    } else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
  }

  /** choisies, survolees : objets à cerner ; coupe : le plan de coupe les tranche ; profondeur : celle de l'image, si connue. */
  dessiner(r, scene, camera, { choisies, survolees, coupe = false, profondeur = null }) {
    if (!choisies.length && !survolees.length) return;
    this._preparer(r);
    const m = this.masques[coupe ? 1 : 0], u = m.userData.u, k = r.getPixelRatio();
    u.tProf.value = profondeur; u.uProf.value = profondeur ? 1 : 0;
    u.uTaille.value.copy(this.taille); u.uPlans.value.set(camera.near, camera.far);
    const avant = { mat: scene.overrideMaterial, fond: scene.background, couches: camera.layers.mask, auto: r.autoClear, alpha: r.getClearAlpha(), couleur: r.getClearColor(new THREE.Color()) };
    scene.overrideMaterial = m; scene.background = null; camera.layers.set(COUCHE);
    r.autoClear = false; r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.rt); r.clear();
    for (const [objets, survol] of [[choisies, 0], [survolees, 1]]) {
      if (!objets.length) continue;
      const mis = [];
      for (const o of objets) o.traverse((e) => { if (e.isMesh && !e.layers.isEnabled(COUCHE)) { e.layers.enable(COUCHE); mis.push(e); } });
      u.uSurvol.value = survol;
      r.render(scene, camera);
      for (const e of mis) e.layers.disable(COUCHE);
    }
    scene.overrideMaterial = avant.mat; scene.background = avant.fond; camera.layers.mask = avant.couches;
    r.setRenderTarget(null);
    const q = this.quad.material.uniforms;
    q.uTexel.value.set(1 / this.taille.x, 1 / this.taille.y);
    q.uLarge.value.set(LARGEUR.choisie * k, LARGEUR.survolee * k);
    this.quad.render(r);
    r.autoClear = avant.auto; r.setClearColor(avant.couleur, avant.alpha);
  }

  dispose() {
    this.rt?.dispose(); this.masques?.forEach((m) => m.dispose());
    if (this.quad) { this.quad.material.dispose(); this.quad.dispose(); }
    this.rt = null;
  }
}
