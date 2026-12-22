// Particules : poussière de roc (forage à l'air, marteau fond-de-trou), éclats (déblais), gouttes et jets de boue
// (forage au diamant à l'eau), bouffées d'air (purge des compresseurs) et brume d'eau. Un seul nuage de points pour
// tout, tailles et teintes par particule, mises à jour sur le processeur : quelques centaines de points suffisent.
import * as THREE from 'three';

const SORTES = {
  // couleur [r, g, b], opacité, taille (m), vie (s), gravité, traînée, croissance (taille par seconde), rebond
  poussiere: { c: [0.36, 0.34, 0.31], a: 0.16, t: 0.07, vie: [2.2, 4.2], g: -0.08, tr: 1.3, cr: 0.42, rebond: 0 },
  // éclats de la Cubex : petit gravier de moins de 0,5 cm (point au bord fondu : on en voit la moitié, 2,6 à 4,9 mm)
  eclat: { c: [0.32, 0.31, 0.3], a: 1, t: 0.0075, vie: [0.8, 1.6], g: 9.8, tr: 0.3, cr: 0, rebond: 0.25 },
  // boue de forage au diamant : roc broyé dans l'eau, gris beige
  boue: { c: [0.4, 0.38, 0.35], a: 0.9, t: 0.012, vie: [0.6, 1.4], g: 9.8, tr: 0.4, cr: 0.01, rebond: 0, net: 0.5 },
  // boue de forage ITH (Cubex) : roc broyé gris foncé, mouillé (aspect non validé)
  boueRoc: { c: [0.15, 0.155, 0.16], a: 0.95, t: 0.02, vie: [0.6, 1.4], g: 9.8, tr: 0.4, cr: 0.01, rebond: 0 },
  // gouttes d'eau de retour : petites, de la teinte laiteuse du jet (retour-eau.js)
  eau: { c: [0.5, 0.48, 0.45], a: 0.75, t: 0.0055, vie: [0.35, 0.8], g: 9.8, tr: 0.2, cr: 0, rebond: 0, net: 1 },
  // goutte qui tombe d'un tube ou d'un joint mouillé : plus grosse et plus claire (reflet), pour qu'on la voie
  goutte: { c: [0.72, 0.76, 0.8], a: 0.85, t: 0.012, vie: [0.5, 0.9], g: 9.8, tr: 0.1, cr: 0, rebond: 0, net: 1 },
  air: { c: [0.55, 0.57, 0.6], a: 0.16, t: 0.12, vie: [0.8, 1.6], g: -0.05, tr: 2.2, cr: 0.6, rebond: 0 },
  // brume : eau de forage pulvérisée au collet et par les tiges qui tournent ; elle s'étale et reste un moment dans
  // l'air de la galerie (aspect : valeurs non validées)
  brume: { c: [0.62, 0.64, 0.66], a: 0.085, t: 0.24, vie: [3, 5.5], g: -0.03, tr: 0.9, cr: 0.2, rebond: 0 },
};

function texturePoint() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const d = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = d;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function creerParticules(scene, n = 600) {
  const pos = new Float32Array(n * 3), taille = new Float32Array(n), teinte = new Float32Array(n * 4);
  const aspect = new Float32Array(n);
  const vit = new Float32Array(n * 3), age = new Float32Array(n), vie = new Float32Array(n);
  const sorte = new Array(n).fill(null);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('taille', new THREE.BufferAttribute(taille, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('teinte', new THREE.BufferAttribute(teinte, 4).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aspect', new THREE.BufferAttribute(aspect, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { carte: { value: texturePoint() }, echelle: { value: 600 }, ...THREE.UniformsLib.fog },
    vertexShader: `
      attribute float taille, aspect; attribute vec4 teinte; varying vec4 vT; varying float vNet, vReflet;
      uniform float echelle;
      #include <fog_pars_vertex>
      void main() {
        vT = teinte;
        // aspect par sorte (net) : 1 = goutte nette avec reflet, 0,5 = nette sans reflet, 0 = floue comme avant
        vNet = step(0.25, aspect); vReflet = step(0.75, aspect);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = taille > 0.0 ? min(160.0, taille * echelle / max(0.05, -mvPosition.z)) : 0.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D carte; varying vec4 vT; varying float vNet, vReflet;
      #include <fog_pars_fragment>
      void main() {
        float r = length(gl_PointCoord - 0.5);
        // goutte : disque net avec un point de reflet, au lieu d'une boule floue
        float a = mix(texture2D(carte, gl_PointCoord).a, 1.0 - smoothstep(0.3, 0.46, r), vNet) * vT.a;
        if (a < 0.01) discard;
        float reflet = vReflet * (1.0 - smoothstep(0.0, 0.14, length(gl_PointCoord - vec2(0.4, 0.38))));
        gl_FragColor = vec4(vT.rgb * (1.0 + 0.5 * reflet), a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 3;
  scene.add(points);
  let libre = 0, vivantes = 0, avantVivantes = 0;
  const alea = (a, b) => a + Math.random() * (b - a);

  /** Émet k particules de la sorte s au point p, vitesse v (m/s) ± dispersion d (m/s). */
  function emettre(s, k, p, v, d = 0.3) {
    const S = SORTES[s];
    for (let j = 0; j < k; j++) {
      let i = -1;
      for (let e = 0; e < n; e++) { const c = (libre + e) % n; if (!sorte[c]) { i = c; break; } }
      if (i < 0) i = libre; // plus de place : la plus ancienne est reprise
      libre = (i + 1) % n;
      sorte[i] = S;
      pos[i * 3] = p.x + alea(-0.01, 0.01); pos[i * 3 + 1] = p.y + alea(-0.01, 0.01); pos[i * 3 + 2] = p.z + alea(-0.01, 0.01);
      vit[i * 3] = v.x + alea(-d, d); vit[i * 3 + 1] = v.y + alea(-d, d); vit[i * 3 + 2] = v.z + alea(-d, d);
      age[i] = 0; vie[i] = alea(...S.vie);
      taille[i] = S.t * alea(0.7, 1.3);
      aspect[i] = S.net || 0;
      const l = alea(0.85, 1.1);
      teinte[i * 4] = S.c[0] * l; teinte[i * 4 + 1] = S.c[1] * l; teinte[i * 4 + 2] = S.c[2] * l; teinte[i * 4 + 3] = S.a;
    }
  }

  /** dt : pas (s) ; sol : hauteur du sol (m). */
  function maj(dt, sol = 0) {
    vivantes = 0;
    for (let i = 0; i < n; i++) {
      const S = sorte[i];
      if (!S) continue;
      vivantes++;
      age[i] += dt;
      if (age[i] >= vie[i]) { sorte[i] = null; taille[i] = 0; continue; }
      const k = Math.exp(-S.tr * dt);
      vit[i * 3] *= k; vit[i * 3 + 2] *= k;
      vit[i * 3 + 1] = vit[i * 3 + 1] * k - S.g * dt;
      pos[i * 3] += vit[i * 3] * dt; pos[i * 3 + 1] += vit[i * 3 + 1] * dt; pos[i * 3 + 2] += vit[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < sol + 0.005) {
        pos[i * 3 + 1] = sol + 0.005;
        if (S.rebond) { vit[i * 3 + 1] *= -S.rebond; vit[i * 3] *= 0.5; vit[i * 3 + 2] *= 0.5; } else { vit[i * 3 + 1] = 0; vit[i * 3] *= 0.2; vit[i * 3 + 2] *= 0.2; }
      }
      taille[i] += S.cr * dt;
      const f = age[i] / vie[i];
      teinte[i * 4 + 3] = S.a * (f < 0.1 ? f / 0.1 : 1 - Math.max(0, (f - 0.6) / 0.4));
    }
    if (!vivantes && !avantVivantes) return; // aucune particule : rien à renvoyer à la carte graphique
    avantVivantes = vivantes;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.taille.needsUpdate = true;
    geo.attributes.teinte.needsUpdate = true;
    geo.attributes.aspect.needsUpdate = true;
  }

  return {
    emettre, maj,
    echelle(h) { mat.uniforms.echelle.value = h; },
    vider() { sorte.fill(null); taille.fill(0); avantVivantes = 1; },
  };
}
