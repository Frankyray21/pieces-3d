// Faux faisceaux de lumière dans l'air humide de la galerie (lot 4) : sous les luminaires du toit et devant la lampe de
// casque (qualité haute). Aucune lumière ajoutée (le nombre de lumières ne change jamais) : un cône ouvert, dessiné en
// mode additif (couleur ajoutée à l'image, rien n'est caché), vu des deux côtés, sans écriture de profondeur. Le cône
// est plus clair là où la vue le traverse sur la plus grande épaisseur (milieu de sa silhouette), s'efface le long de
// son axe et vers ses bords, s'éteint dans le brouillard de la galerie et tout près de la caméra. La brume d'eau de
// forage (BRUME, 0 → 1, réglée par le décor : plancher.js humidite()) rend les faisceaux plus visibles.
// Tailles, angles et intensités : valeurs d'aspect (non validées). Les matières se compilent avec le reste de la scène
// (scene.js preparer) : elles sont dans la scène dès le départ (luminaires) ou dans le modèle du personnage avant sa
// compilation (lampe de casque).
import * as THREE from 'three';

/** Brume dans l'air de la galerie (0 → 1) : uniforme commun à tous les faisceaux. */
export const BRUME = { value: 0 };

/** Cône ouvert, sommet au repère local, axe vers −Y : rayon r0 en haut, r1 à la distance h ; n côtés, m tranches.
 *  Attribut « axe » : 0 en haut, 1 au bout. */
export function geoCone(r0, r1, h, n = 20, m = 3) {
  const pos = [], nor = [], axe = [], index = [];
  const dr = r1 - r0, k = Math.hypot(h, dr);
  for (let j = 0; j <= m; j++) {
    const t = j / m, r = r0 + dr * t;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(r * c, -h * t, r * s);
      nor.push((h * c) / k, dr / k, (h * s) / k);
      axe.push(t);
    }
  }
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + n + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('axe', new THREE.Float32BufferAttribute(axe, 1));
  g.setIndex(index);
  return g;
}

/** Matière d'un faisceau : couleur de la lampe, force (intensité ajoutée au milieu du faisceau, près de la lampe),
 *  serre : exposant de l'effacement vers les bords de la silhouette, allonge : exposant de l'effacement le long de l'axe. */
export function matFaisceau({ couleur = 0xfff3e2, force = 0.1, serre = 2, allonge = 1.8, pres = 0.6 } = {}) {
  return new THREE.ShaderMaterial({
    name: 'Faisceau_Brume',
    uniforms: {
      ...THREE.UniformsLib.fog,
      couleur: { value: new THREE.Color(couleur) }, force: { value: force }, brume: BRUME,
      serre: { value: serre }, allonge: { value: allonge }, pres: { value: pres },
    },
    vertexShader: `
      attribute float axe; varying float vA; varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = -mv.xyz; vA = axe;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 couleur; uniform float force, brume, serre, allonge, pres; varying float vA; varying vec3 vN; varying vec3 vV;
      #ifdef USE_FOG
      uniform float fogDensity; uniform float fogNear; uniform float fogFar;
      #endif
      void main() {
        float d = length(vV);
        float c = pow(abs(dot(normalize(vN), vV / d)), serre);
        float f = smoothstep(pres, pres + 1.4, d);
        #ifdef USE_FOG
        #ifdef FOG_EXP2
        f *= exp(-fogDensity * fogDensity * d * d);
        #else
        f *= 1.0 - smoothstep(fogNear, fogFar, d);
        #endif
        #endif
        float a = c * pow(1.0 - vA, allonge) * smoothstep(0.0, 0.1, vA) * f * force * (0.55 + 0.65 * brume);
        if (a < 0.0015) discard;
        gl_FragColor = vec4(couleur * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true,
  });
}

/** Faisceau retiré des passes de profondeur et de normales de l'occlusion ambiante du post-traitement (GTAO, qualité
 *  haute : matière de remplacement de la scène) : sinon l'occlusion se calcule sur le cône et le noircit. */
export function horsOcclusion(o) {
  let n = null;
  o.onBeforeRender = (r, scene, cam, geo) => { if (scene.overrideMaterial) { n = geo.drawRange.count; geo.drawRange.count = 0; } };
  o.onAfterRender = (r, scene, cam, geo) => { if (n !== null) { geo.drawRange.count = n; n = null; } };
  return o;
}

/** Faisceau de la lampe de casque l (SpotLight attachée à la tête, sa cible aussi) : cône de longueur L (m), un peu plus
 *  serré que la lumière (sa pénombre est large), ajouté à côté de la lampe. Rend le maillage, ou null. */
export function faisceauLampe(l, L = 2.4) {
  const tete = l.parent, cible = l.target;
  if (!tete || !cible || cible.parent !== tete) return null;
  tete.updateWorldMatrix(true, false);
  const s = tete.getWorldScale(new THREE.Vector3()).x || 1; // (échelle du modèle portée par l'os de la tête)
  const dir = cible.position.clone().sub(l.position).normalize();
  const geo = geoCone(0.025 / s, (Math.tan(l.angle * 0.62) * L) / s, L / s, 16, 3);
  const mesh = new THREE.Mesh(geo, matFaisceau({ couleur: l.color.getHex(), force: 0.09, serre: 1.6, allonge: 1.5, pres: 0.25 }));
  mesh.name = 'faisceau-lampe-casque';
  mesh.position.copy(l.position);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  mesh.renderOrder = 4;
  mesh.castShadow = mesh.receiveShadow = false;
  horsOcclusion(mesh);
  tete.add(mesh);
  return mesh;
}
