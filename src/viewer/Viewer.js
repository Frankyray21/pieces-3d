import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { Contour } from './contour.js';
import { applyState, CRAIE, PHOTO, STUDIO_PROCHE, STUDIO_SOL, surfaceTexture, preparerBois, sectionPlane, edgeMaterial, setEdgeColor } from './materials.js';
import { preparerRouille } from './usure.js';
import { featureEdges } from './shapes.js';
import { disposeObject } from './assembly.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// Mouvement réduit (préférence du système) : animations (éclatement, caméra, arrivée des pièces) posées tout de suite.
const RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
// Matrices égales à l'arrondi près : les contrôles d'orbite déplacent parfois la
// caméra d'un dernier chiffre à chaque image (aller-retour en coordonnées
// sphériques) ; une égalité stricte la croirait toujours en mouvement (rendu
// continu, repères jamais recalculés à l'arrêt).
const sameMatrix = (a, b) => a.elements.every((x, i) => Math.abs(x - b.elements[i]) < 1e-9);
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
// Un sous-groupe éclaté prend plus de place : on l'écarte d'autant de son parent.
const SPREAD = 0.9;
// Lumières (aucune ombre portée) orientées d'après la caméra, comme une table
// tournante : clé haute à gauche de l'œil, débouchage bas à droite.
// [azimut, élévation] en degrés, azimut 0 = côté caméra.
const KEY_AZEL = [35, 60];
// Clé à KEY_DIST rayons du modèle, éclairement KEY_LUX au centre.
const KEY_DIST = 4;
const KEY_LUX = 3.05;
// Boîtes à lumière et parois du studio, pour les reflets : à STUDIO_DIST rayons du modèle (voir STUDIO_PROCHE).
const STUDIO_DIST = 2.2;
const FILL_AZEL = [-55, 10];
const azEl = (az, el) => {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  return new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a));
};

// Rendu de tons : « doux » (par défaut) part de « neutral » (Khronos PBR Neutral, conçu pour la photo produit : la
// teinte des peintures est gardée, ACES virait le rouge au cramoisi et le jaune à la moutarde), avec un pied adouci.
// Neutral retire à chaque couleur jusqu'à 0,04 de sa composante la plus basse (il suppose un reflet blanc de 4 %
// partout, ce que ce studio au fond sombre n'a pas) : le vert et le bleu d'un rouge peint tombaient à zéro (rouge de
// jouet en plastique), la rouille virait à l'orange et au vert, et les noirs perdaient toute leur matière. Ici, on n'en
// retire que PIED. « neutral », « aces » et « agx » restent en option.
const PIED = 0.4;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }', /* glsl */`
vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float x = min( color.r, min( color.g, color.b ) );
  color -= ${PIED.toFixed(2)} * ( x < 0.08 ? x - 6.25 * x * x : 0.04 );
  float peak = max( color.r, max( color.g, color.b ) );
  // Jaune à l'ombre : ocre, comme sur une photo, et non olive (le vert faiblit un peu plus vite que le rouge).
  float jaune = smoothstep( 0.45, 0.62, color.g / max( color.r, 1e-4 ) ) * ( 1.0 - smoothstep( 0.9, 1.02, color.g / max( color.r, 1e-4 ) ) ) * smoothstep( 0.35, 0.85, 1.0 - color.b / max( color.g, 1e-4 ) );
  color.g *= 1.0 - 0.14 * jaune * ( 1.0 - smoothstep( 0.1, 0.55, peak ) );
  if ( peak < 0.6 ) return color;
  float newPeak = 1.0 - 0.16 / ( peak - 0.2 );
  color *= newPeak / peak;
  return mix( color, vec3( newPeak ), 1.0 - 1.0 / ( 0.2 * ( peak - newPeak ) + 1.0 ) );
}`);
const TONE = { doux: [THREE.CustomToneMapping, 'CustomToneMapping'], neutral: [THREE.NeutralToneMapping, 'NeutralToneMapping'], agx: [THREE.AgXToneMapping, 'AgXToneMapping'], aces: [THREE.ACESFilmicToneMapping, 'ACESFilmicToneMapping'] };

// Studio : luminance du dôme (zénith, horizon, sol), courbe du dégradé
// zénith-horizon et boîtes à lumière [largeur, hauteur, intensité, azimut,
// élévation, teinte, douce]. Murs gris foncé et deux rampes au plafond : une
// grande boîte blanche se reflétait dans une tôle peinte en un nuage pâle, ou
// en un aplat saumon ; une rampe y laisse une bande au bord franc et la couleur
// reste entière tout autour. Deux suffisent : au-delà, les traits se croisent
// sur un tube et font des coups de pinceau. Tout le reste est doux (la lumière
// meurt au bord du panneau) : aucun rectangle collé sur un toit, aucun reflet
// coupé net sous un tube. Les faces debout, vues d'en haut, reflètent le sol :
// deux réflecteurs sur les côtés, une nappe de lumière devant.
const CHAUD = [1, 0.97, 0.93], FROID = [0.93, 0.96, 1];
const STUDIO = {
  dome: [0.22, 0.14, 0.11],
  curve: 1.6,
  boxes: [
    [14, 2.6, 8.5, KEY_AZEL[0], 44, CHAUD], // rampe principale, côté clé
    [14, 0.9, 10, KEY_AZEL[0], 64, CHAUD], // seconde rampe, plus fine
    [16, 5, 3.2, 0, 88, , true], // zénithale
    [6, 8, 1.3, FILL_AZEL[0], 14, FROID, true], // débouchage
    [2.6, 15, 4.5, 150, 10], // contre-jour gauche
    [2.6, 15, 3.8, -145, 10], // contre-jour droite
    [14, 6, 0.6, 180, 28, , true], // mur du fond : reflet sur les dessus vernis
    [11, 5, 2.2, 85, -28, , true], // réflecteur au sol, côté clé
    [11, 5, 1.5, -85, -28, , true], // réflecteur au sol, côté débouchage
    [16, 5, 1.1, 10, -17, , true], // sol éclairé devant la machine
  ],
};

/**
 * Studio photo (éclairage d'ambiance et reflets), sans ombre : dôme gris
 * (zénith et murs clairs, sol sombre : ligne d'horizon dans les reflets du
 * vernis et des métaux), boîtes à lumière. Construit
 * pour une vue depuis l'azimut 0 ; la scène le fait tourner avec la caméra.
 */
function studioEnvironment(renderer, cfg = STUDIO) {
  const scene = new THREE.Scene();
  const R = 30;
  const dome = new THREE.SphereGeometry(R, 48, 24);
  const [kt, kh, kl] = cfg.dome;
  const top = new THREE.Color(kt, kt * 1.02, kt * 1.06), hor = new THREE.Color(kh, kh, kh * 1.02), low = new THREE.Color(kl * 1.04, kl, kl * 0.96);
  const col = [];
  const c = new THREE.Color();
  const p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / R;
    if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, cfg.curve ?? 0.7));
    else c.copy(hor).lerp(low, Math.min(1, Math.pow(-y * 2.5, 0.8)));
    col.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // Boîte à lumière : panneau lumineux, bord adouci par un halo (diffuseur).
  for (const [w, h, k, az, el, tint = [1, 1, 1], douce] of cfg.boxes) {
    const g = new THREE.Group();
    const col2 = new THREE.Color(k * tint[0], k * tint[1], k * tint[2]);
    // Toile plus claire au centre (l'ampoule est derrière) : dans une tôle plane, le reflet se dégrade au lieu d'un aplat.
    const toile = new THREE.PlaneGeometry(w, h, 12, 12), q = toile.attributes.position, tc = [];
    for (let i = 0; i < q.count; i++) {
      const u = (2 * q.getX(i)) / w, v = (2 * q.getY(i)) / h, f = douce ? 1.9 * (1 - u * u) * (1 - v * v) : 0.5 + 1.12 * (1 - u * u) * (1 - v * v);
      tc.push(f, f, f);
    }
    toile.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3));
    g.add(new THREE.Mesh(toile, new THREE.MeshBasicMaterial({ color: col2, vertexColors: true, side: THREE.DoubleSide })));
    const halo = !douce && new THREE.Mesh(new THREE.PlaneGeometry(w * 1.2, h * 1.12), new THREE.MeshBasicMaterial({ color: col2.clone().multiplyScalar(0.3), side: THREE.DoubleSide }));
    if (halo) { halo.position.z = -0.05; g.add(halo); }
    g.position.copy(azEl(az, el).multiplyScalar(19));
    g.lookAt(0, 0, 0);
    scene.add(g);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(scene, 0.015).texture;
  pmrem.dispose();
  scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return tex;
}

/** Grille au sol qui s'estompe avec la distance (traits fins, pas de 1 et 5 unités). */
function gridMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x7f8b98) },
      uStep: { value: 0.5 },
      uFade: { value: 5 },
      uCenter: { value: new THREE.Vector2() },
      uOpacity: { value: 0.45 },
    },
    vertexShader: /* glsl */`
      varying vec2 vXZ;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vXZ = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      uniform float uStep;
      uniform float uFade;
      uniform vec2 uCenter;
      uniform float uOpacity;
      varying vec2 vXZ;
      float gridLine(float s) {
        vec2 c = vXZ / s;
        vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c);
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        float a = max(gridLine(uStep) * 0.4, gridLine(uStep * 5.0));
        a *= uOpacity * (1.0 - smoothstep(uFade * 0.3, uFade, length(vXZ - uCenter)));
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
}

// Composition finale : occlusion des creux fins (quelques centimètres,
// discrète, jamais une ombre ; rien sur le sol ni le fond), silhouettes en
// option (contours façon dessin), rendu de tons, sRGB et tramage léger contre
// les bandes de dégradé. Les couleurs de la cible sont prémultipliées. La
// profondeur est recopiée dans le canevas pour les surimpressions (plan de coupe).
const COMPOSITE = {
  defines: { TONE_FN: 'CustomToneMapping' },
  uniforms: {
    tColor: { value: null },
    tAO: { value: null },
    tDepth: { value: null },
    aoStrength: { value: 1 },
    edgeStrength: { value: 0.85 },
    edgeColor: { value: new THREE.Color(0x16181b) },
    texel: { value: new THREE.Vector2(1, 1) },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 100 },
    toneMappingExposure: { value: 1 },
    tBruit: { value: null },
    versMonde: { value: new THREE.Matrix4() },
    crasse: { value: 0 },
  },
  vertexShader: /* glsl */`
    precision highp float;
    uniform mat4 modelViewMatrix;
    uniform mat4 projectionMatrix;
    in vec3 position;
    in vec2 uv;
    out vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    precision highp float;
    #define texture2D texture
    layout(location = 0) out highp vec4 outColor;
    uniform sampler2D tColor;
    uniform sampler2D tAO;
    uniform sampler2D tDepth;
    uniform float aoStrength;
    uniform float edgeStrength;
    uniform vec3 edgeColor;
    uniform vec2 texel;
    uniform float cameraNear;
    uniform float cameraFar;
    uniform sampler2D tBruit;
    uniform mat4 versMonde;
    uniform float crasse;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    in vec2 vUv;
    // Inverse de la distance de vue : affine à l'écran sur une face plane.
    float invZ(float d) {
      return (cameraFar - (cameraFar - cameraNear) * d) / (cameraNear * cameraFar);
    }
    float silhouette(float d) {
      float c = invZ(d);
      float l = invZ(texture2D(tDepth, vUv - vec2(texel.x, 0.0)).x);
      float r = invZ(texture2D(tDepth, vUv + vec2(texel.x, 0.0)).x);
      float b = invZ(texture2D(tDepth, vUv - vec2(0.0, texel.y)).x);
      float t = invZ(texture2D(tDepth, vUv + vec2(0.0, texel.y)).x);
      // Seul le pixel du côté le plus proche est noirci (pas de halo sur le fond).
      float e = (max(0.0, 2.0 * c - l - r) + max(0.0, 2.0 * c - b - t)) / c;
      return smoothstep(0.012, 0.05, e);
    }
    void main() {
      vec4 c = texture2D(tColor, vUv);
      float depth = texture2D(tDepth, vUv).x;
      // Occlusion seulement sur les pièces opaques, plafonnée : un simple
      // ombrage de creux, jamais une tache sombre.
      float ao = depth < 1.0 && c.a > 0.9 ? max(texture2D(tAO, vUv).r, 0.35) : 1.0;
      vec3 rgb = c.a > 0.0001 ? c.rgb / c.a : vec3(0.0);
      float creux = (1.0 - ao) * aoStrength;
      // Crasse des angles rentrants (pied des soudures, tour des boulons, joints) : poussière et vieille graisse, plus ou moins
      // épaisse d'un endroit à l'autre (plaques de 10 à 40 cm). Rien de plus fin : sur un creux de quelques pixels, un grain se
      // lisait comme un trait de plume en pointillé.
      vec4 pm = versMonde * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
      vec3 pos = pm.xyz / pm.w;
      vec3 nf = abs(cross(dFdx(pos), dFdy(pos)));
      vec2 pq = nf.x > nf.y && nf.x > nf.z ? pos.zy : (nf.y > nf.z ? pos.xz : pos.xy);
      float dep = smoothstep(0.08, 0.5, creux * (0.35 + 1.3 * textureLod(tBruit, pq * 2.3 + 0.17, 0.0).b)) * crasse;
      rgb = mix(rgb, rgb * 0.3 + vec3(0.03, 0.0255, 0.02), dep) * mix(vec3(1.0), vec3(0.42, 0.37, 0.32), creux * (1.0 - 0.5 * crasse));
      rgb = TONE_FN(rgb);
      if (edgeStrength > 0.0 && depth < 1.0 && c.a > 0.9) {
        rgb = mix(rgb, edgeColor, silhouette(depth) * edgeStrength);
      }
      vec4 o = sRGBTransferOETF(vec4(rgb, 1.0));
      // Tramage ±0,5/255 (bruit de hachage) : pas de bandes sur les vernis.
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      outColor = vec4((o.rgb + (n - 0.5) / 255.0) * c.a, c.a);
      gl_FragDepth = depth;
    }`,
};

/**
 * Visionneuse 3D hiérarchique.
 *
 * Le modèle est un arbre de groupes : chaque assemblage (et chaque
 * sous-assemblage inséré) possède ses pièces, chacune avec un déplacement
 * éclaté. Chaque groupe s'éclate indépendamment, sur place, jusqu'au plus
 * petit ensemble. Une pièce est désignée par son chemin de repères depuis la
 * racine, ex. ['F14', '1', '4'] = vue générale › mât › tête de rotation › moteur.
 *
 * Rendu photographique sans aucune ombre : studio en éclairage d'ambiance
 * (IBL, reflets nets sur chrome et vernis) + clé / débouchage / contre-jour
 * sans ombre portée, matériaux physiques à relief de surface, occlusion
 * limitée aux creux fins, antialiasing MSAA, contours façon dessin en option.
 * L'image n'est recalculée que lorsque quelque chose change ; la qualité
 * baisse d'elle-même sur petit écran ou machine lente (occlusion coupée en
 * mouvement, puis résolution, puis rendu direct).
 */
export class Viewer {
  constructor(container, { onHover, onSelect, insets } = {}) {
    this.container = container;
    this.onHover = onHover || (() => {});
    this.onSelect = onSelect || (() => {});
    // Marges (px) couvertes par l'interface posée sur la vue : { top, bottom, left, right }
    this.insets = insets || null;
    this.model = null;
    this.nodes = [];
    this.hoverKey = null;
    this.selectedKey = null;
    this.hoverObjs = [];
    this.selectedObjs = [];
    // Mise en évidence demandée par une fonction de l'interface (markObjects) : objets, et autres pièces estompées ou non.
    this.markObjs = [];
    this.markGhost = false;
    // Matériaux de base remplacés par une fonction (setBaseMaterials) : maillage → matériau d'origine.
    this._baseOrig = new Map();
    // Pièces masquées ou montrées par une fonction (showParts) : objet → visibilité d'origine.
    this._partVis = new Map();
    this.isolate = false;
    this.labelsVisible = true;
    this.edgesVisible = false; // rendu réaliste par défaut ; contours en option
    this.labels = [];
    this.tweens = [];
    this.section = { on: false, axis: 'z', pos: 0.5, flip: false, scope: 'all' };
    this._edgeQueue = [];
    this._dirty = true;
    this._lowFrame = false;
    this._lastCam = new THREE.Matrix4();
    this._lastProj = new THREE.Matrix4();
    this._perf = { last: 0, dts: [], sum: 0 };

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = false; // aucune ombre dans la 3D
    renderer.localClippingEnabled = true;
    container.appendChild(renderer.domElement);
    this.renderer = renderer;
    this.contour = new Contour();
    this.quality = this._initialQuality();
    renderer.setPixelRatio(this.quality.dpr);

    const labels = new CSS2DRenderer();
    labels.domElement.className = 'label-layer';
    container.appendChild(labels.domElement);
    this.labelRenderer = labels;

    const scene = new THREE.Scene();
    this.scene = scene;
    this.setStudio(STUDIO, 0.55);

    // Éclairage studio sans ombre : ciel / sol léger, clé chaude, débouchage
    // froid, renvoi du sol par-dessous (aucune face noire), contre-jour lié à
    // la caméra (détache les silhouettes du fond).
    this.hemi = new THREE.HemisphereLight(0xeef2f8, 0x8a847c, 0.15);
    // Clé : source à distance finie (décroissance douce), comme une boîte à
    // lumière de studio : léger dégradé de lumière sur les grands panneaux.
    this.key = new THREE.PointLight(0xfff2e4, 3.6, 0, 1);
    this.fill = new THREE.DirectionalLight(0xdfe8ff, 0.4);
    this.bounce = new THREE.DirectionalLight(0xf2ece4, 0.3);
    this.bounce.position.set(0.2, -1, 0.3);
    this.rim = new THREE.DirectionalLight(0xffffff, 0.8);
    scene.add(this.hemi);
    scene.add(this.key);
    for (const l of [this.fill, this.bounce, this.rim]) scene.add(l, l.target);
    CRAIE.value = 1; // peintures un peu ternies (materials.js)
    PHOTO.value = 1; // vernis net, reflets qui ne brûlent pas, usure aux arêtes (materials.js, usure-shader.js)
    this.setLook({ tone: 'doux', exposure: 1 }); // exposition ajustée au thème

    this.grid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gridMaterial());
    this.grid.rotation.x = -Math.PI / 2;
    this.grid.renderOrder = -1;
    scene.add(this.grid);

    // Repère visuel du plan de coupe (cadre orange translucide), dessiné par-dessus
    // l'image finale : teinte légère et égale, même sur les pièces sombres.
    const planeMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    this.planeHelper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), planeMat);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
    this.planeHelper.add(edge);
    this.planeHelper.visible = false;
    this.overlay = new THREE.Scene();
    this.overlay.add(this.planeHelper);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 500);
    camera.position.set(6, 4, 6);
    this.camera = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !RM?.matches; // inertie de la caméra, sauf en mouvement réduit
    controls.dampingFactor = 0.09;
    controls.screenSpacePanning = true;
    controls.maxPolarAngle = Math.PI * 0.95;
    this.controls = controls;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._bindPointer();
    this._watchTheme();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    // Une texture chargée après coup (matériau hors palette) demande un nouveau rendu.
    this._redraw = () => this.invalidate();
    window.addEventListener('pieces3d:redessiner', this._redraw);
    this.resizeObserver.observe(container);
    this.resize();

    // Contexte WebGL perdu puis rendu par le navigateur (retour d'une autre application sur un téléphone, mémoire
    // graphique reprise). three recharge géométries et textures, mais pas les reflets du studio, dessinés par la carte
    // graphique : sans eux les métaux restent noirs, et une vue immobile ne serait jamais redessinée. S'il ne revient pas,
    // un avis le dit : il ne restait que les numéros des repères sur un fond vide.
    this._perte = null;
    renderer.domElement.addEventListener('webglcontextlost', () => this._attendreRetour());
    renderer.domElement.addEventListener('webglcontextrestored', () => { this._finPerte(); this.setStudio(this._studio); });

    renderer.setAnimationLoop((time) => this._tick(time));
  }

  /** Contexte perdu : 4 s pour revenir, page visible ; ensuite, l'avis et son bouton « Recharger ». */
  _attendreRetour() {
    this._finPerte();
    const verifier = () => {
      if (document.hidden) { this._perte = { minuterie: setTimeout(verifier, 2000) }; return; }
      const avis = document.createElement('div');
      avis.className = 'vue-perdue';
      avis.setAttribute('role', 'alert');
      avis.innerHTML = '<p>L’image 3D ne revient pas.</p><button type="button" class="btn primary">Recharger</button>';
      avis.querySelector('button').addEventListener('click', () => location.reload());
      this.container.append(avis);
      this._perte = { avis };
    };
    this._perte = { minuterie: setTimeout(verifier, 4000) };
  }

  _finPerte() {
    clearTimeout(this._perte?.minuterie);
    this._perte?.avis?.remove();
    this._perte = null;
  }

  // ---------------------------------------------------------------- modèle

  setModel(model) {
    // Couleurs et visibilités changées par les fonctions : rendues à l'ancien modèle, oubliées pour le nouveau.
    this._restoreBase();
    this._restoreVis();
    if (this.model) {
      this.scene.remove(this.model.root);
      this._clearLabels();
      this._clearEdges();
      disposeObject(this.model.root);
    }
    preparerBois(model.root);
    preparerRouille(model.root);
    this.model = model;
    this.nodes = [];
    this._stepLeaves = null;
    this._stepAnims = null;
    this._stepTags = null;
    this._stepFresh = null;
    this.renderer.clippingPlanes = [];
    this._notes = [];
    this._drops = [];
    this.step = null;
    model.root.traverse((o) => {
      if (o.userData.isAssembly) {
        o.userData.explodeT = 0;
        o.userData.targetT = 0;
        this.nodes.push(o);
      }
    });
    this.hoverKey = this.selectedKey = null;
    this.hoverObjs = [];
    this.selectedObjs = [];
    this.markObjs = [];
    this.markGhost = false;
    this.isolate = false;
    this.section.on = false;
    this.planeHelper.visible = false;
    this.tweens = this.tweens.filter((t) => t.kind === 'camera');
    this._arriving?.clear();
    this.scene.add(model.root);
    this._applyAll();
    this._computeEnvironment();
    this._createLabels();
    this._refreshStates();
    this._queueEdges();
    this.frame({ instant: true });
  }

  /**
   * Remplace sur place une pièce du modèle (sous-assemblage simplifié affiché
   * pendant le chargement de la vue d'ensemble) par sa version détaillée :
   * même place, même repère, même éclatement ; survol, sélection, repères et
   * contours suivent. Sans effet si l'ancienne pièce n'est plus affichée.
   */
  replacePart(oldObj, newObj) {
    const parent = oldObj.parent;
    if (!this.model || !parent) return false;
    preparerBois(newObj);
    preparerRouille(newObj);
    for (const k of ['partRef', 'explode', 'noLabel', 'caption', 'basePos', 'body']) {
      if (k in oldObj.userData) newObj.userData[k] = oldObj.userData[k];
    }
    newObj.position.copy(oldObj.position);
    newObj.quaternion.copy(oldObj.quaternion);
    newObj.scale.copy(oldObj.scale);
    const gone = new Set();
    oldObj.traverse((o) => gone.add(o));
    parent.add(newObj);
    parent.remove(oldObj);
    const list = parent.userData.parts || [];
    const i = list.indexOf(oldObj);
    if (i >= 0) list[i] = newObj;
    const t = oldObj.userData.explodeT ?? 0, tt = oldObj.userData.targetT ?? t;
    this.nodes = this.nodes.filter((n) => !gone.has(n));
    newObj.traverse((o) => {
      if (!o.userData.isAssembly) return;
      o.userData.explodeT = o === newObj ? t : 0;
      o.userData.targetT = o === newObj ? tt : 0;
      this.nodes.push(o);
    });
    this.tweens = this.tweens.filter((tw) => !gone.has(tw.node));
    for (const o of gone) this._arriving?.delete(o);
    this._edgeQueue = (this._edgeQueue || []).filter((p) => !gone.has(p));
    if (this.edgesVisible && this.model.root.userData.edgesQueued) {
      const walk = (node) => {
        for (const p of node.userData.parts || []) {
          if (p.userData.isAssembly) walk(p);
          else this._edgeQueue.push(p);
        }
      };
      if (newObj.userData.isAssembly) walk(newObj);
      else this._edgeQueue.push(newObj);
    }
    disposeObject(oldObj);
    this._clearLabels();
    this._createLabels();
    this.hoverObjs = this.hoverKey ? this.resolve(this.hoverKey.split('>')) : [];
    this.selectedObjs = this.selectedKey ? this.resolve(this.selectedKey.split('>')) : [];
    this.markObjs = this.markObjs.map((o) => (o === oldObj ? newObj : o));
    // Remplacements des fonctions (couleurs, visibilités) : ceux de l'ancienne pièce sont oubliés.
    for (const o of [...this._baseOrig.keys()]) if (gone.has(o)) this._baseOrig.delete(o);
    for (const o of [...this._partVis.keys()]) if (gone.has(o)) this._partVis.delete(o);
    if (this.section.on) this._updatePlane();
    this._applyAll();
    this._refreshStates();
    return true;
  }

  get explode() {
    return this.model ? this.model.root.userData.explodeT : 0;
  }

  _applyAll() {
    for (const node of this.nodes) {
      for (const p of node.userData.parts) {
        // Pièce en cours d'arrivée (arriveParts) : sa position est donnée par son mouvement, qui vise la place
        // calculée ici (l'éclatement peut changer pendant l'arrivée).
        if (this._arriving?.has(p)) continue;
        this._restPos(p, p.position);
      }
    }
    this.invalidate();
  }

  /** Place d'une pièce pour l'éclatement actuel de son groupe (dans out), ou null si ce n'est pas une pièce de groupe. */
  _restPos(p, out = new THREE.Vector3()) {
    const node = p.parent;
    if (!p.userData.basePos || !node?.userData.isAssembly) return null;
    const k = p.userData.isAssembly ? 1 + SPREAD * p.userData.explodeT : 1;
    return out.copy(p.userData.basePos).addScaledVector(p.userData.explode, (node.userData.explodeT || 0) * k);
  }

  /**
   * Montage par étapes (modèle dont les pièces portent userData.step, ex. le
   * plancher de foreuse) : n'affiche que les pièces des étapes jusqu'à n ;
   * null affiche tout, -1 rien (sauf le décor, step < 0). Les pièces « feuilles »
   * seulement (sans pièce numérotée en dessous) sont masquées : un
   * sous-assemblage peut mêler plusieurs étapes.
   *
   * En arrivant à l'étape n (animate), ses pièces sont posées une à une dans
   * l'ordre de pose (userData.seq, puis le long du plancher, en travers, de bas
   * en haut) : chacune descend en place, en surbrillance. Les objets
   * userData.stepOnly (outils, laser) et les annotations view.notes ne
   * s'affichent qu'à leurs étapes. Retourne la durée de la pose et de
   * l'animation de l'étape (ms).
   */
  setStep(n, { animate = true } = {}) {
    if (!this.model) return 0;
    const root = this.model.root;
    if (!this._stepLeaves) {
      const hasStepBelow = (o) => o.children.some((c) => c.userData.step !== undefined || hasStepBelow(c));
      this._stepLeaves = [];
      this._stepOnly = [];
      root.updateMatrixWorld(true);
      const box = new THREE.Box3(), c = new THREE.Vector3();
      root.traverse((o) => {
        if (o.userData.stepOnly) this._stepOnly.push(o);
        else if (o !== root && o.userData.step !== undefined && !hasStepBelow(o)) {
          box.setFromObject(o).getCenter(c);
          o.userData.stepCenter = c.clone();
          this._stepLeaves.push(o);
        }
      });
      const key = (o) => [o.userData.seq ?? 0, o.userData.stepCenter.x, o.userData.stepCenter.z, o.userData.stepCenter.y];
      this._stepLeaves.sort((a, b) => {
        const ka = key(a), kb = key(b);
        for (let i = 0; i < 4; i++) if (Math.abs(ka[i] - kb[i]) > 1e-3) return ka[i] - kb[i];
        return 0;
      });
      this._createNotes();
    }
    // Pose en cours interrompue : pièces remises en place.
    for (const d of this._drops || []) { d.obj.position.copy(d.target); d.obj.visible = true; }
    this._drops = [];
    this.tweens = this.tweens.filter((t) => t.kind !== 'drop' && t.kind !== 'stepanim');
    this.step = n;
    // Animations d'étape (userData.stepAnim : { step, dur, delay, update(k) }, ex. le
    // serrage d'une chaîne) : état de départ avant leur étape, état final après,
    // jouées en arrivant à leur étape.
    if (!this._stepAnims) {
      this._stepAnims = [];
      root.traverse((o) => { if (o.userData.stepAnim) this._stepAnims.push(o.userData.stepAnim); });
    }
    for (const a of this._stepAnims) {
      if (n != null && n === a.step && animate) {
        a.update(0);
        this.tweens.push({ kind: 'stepanim', start: performance.now() + (a.delay || 0), dur: a.dur || 3000, step: (k) => { a.update(Math.max(0, k)); this.invalidate(); } });
      } else a.update(n == null || n >= a.step ? 1 : 0);
    }
    const fresh = this._stepLeaves.filter((o) => n != null && o.userData.step === n);
    const gap = fresh.length ? Math.max(70, Math.min(550, 6500 / fresh.length)) : 0;
    const now = performance.now();
    for (const o of this._stepLeaves) o.visible = n == null || o.userData.step <= n;
    let total = 0;
    if (animate && n != null) {
      fresh.forEach((o, i) => {
        const target = o.position.clone();
        const delay = i * gap;
        const drop = o.userData.noDrop ? 0 : 0.45;
        o.visible = false;
        const d = { obj: o, target };
        this._drops.push(d);
        this.tweens.push({ kind: 'drop', start: now + delay, dur: 420, step: (k) => {
          if (k < 0) return;
          o.visible = true;
          o.position.copy(target);
          o.position.y += drop * Math.pow(1 - k, 3);
          if (k >= 1) this._drops = this._drops.filter((x) => x !== d);
          this._refreshLabels();
        } });
      });
      total = fresh.length ? (fresh.length - 1) * gap + 420 : 0;
      // L'animation de l'étape compte aussi : la lecture automatique la laisse finir.
      for (const a of this._stepAnims) if (a.step === n) total = Math.max(total, (a.delay || 0) + (a.dur || 3000));
    }
    // view.stepFlash : la surbrillance d'une pièce s'éteint peu après sa pose (elle
    // reprend sa vraie couleur) au lieu de durer toute l'étape ; sans animation, aucune surbrillance.
    const flash = !!this.model.view?.stepFlash;
    this.tweens = this.tweens.filter((t) => t.kind !== 'stepflash');
    if (flash && animate && n != null) {
      fresh.forEach((o, i) => {
        this.tweens.push({ kind: 'stepflash', start: now + i * gap + 420 + 1300, dur: 1, step: (k) => {
          if (k < 0 || !this._stepFresh?.delete(o)) return;
          this._refreshStates();
        } });
      });
    }
    this._applyStepOnly();
    this._stepFresh = new Set(flash && !(animate && n != null) ? [] : fresh);
    this._refreshStates();
    this._cullDirty = true;
    this.labels.forEach((l) => { l.culled = false; });
    this._refreshLabels();
    this.invalidate();
    return total;
  }

  /**
   * Vue en coupe : ne garde du modèle que ce qui est du côté de la normale du
   * plan [nx, ny, nz, d] (points où n·p + d ≥ 0, repère du modèle) ; null :
   * modèle entier. Sert à la vidéo (coupe au ras d'une traverse).
   */
  setClip(plane = null) {
    const planes = [];
    if (plane && this.model) {
      this.model.root.updateMatrixWorld(true);
      planes.push(new THREE.Plane(new THREE.Vector3(plane[0], plane[1], plane[2]), plane[3]).applyMatrix4(this.model.root.matrixWorld));
    }
    this.renderer.clippingPlanes = planes;
    this.invalidate();
  }

  /** Objets et annotations propres à une étape : affichés à leur étape, selon leur thème (voir setStepTags). */
  _applyStepOnly() {
    const n = this.step;
    const tags = this._stepTags;
    // Sans choix de thèmes : tout, sauf les thèmes « à la demande » (nom en « + »).
    const ok = (tag) => !tag || (tags ? tags.includes(tag) : tag[0] !== '+');
    for (const o of this._stepOnly || []) {
      const only = [].concat(o.userData.stepOnly);
      o.visible = n != null && only.includes(n) && ok(o.userData.stepTag);
    }
    for (const note of this._notes || []) note.label.visible = n != null && note.steps.includes(n) && ok(note.tag);
  }

  /**
   * Thèmes affichés parmi les repères et annotations d'étape qui en portent un
   * (userData.stepTag, note.tag) : null les affiche tous, sauf ceux « à la
   * demande » (« +coupe ») ; une liste n'affiche que les siens. Les objets
   * sans thème suivent seulement leur étape. Sert à montrer une idée à la fois (vidéo).
   */
  setStepTags(tags = null) {
    this._stepTags = tags;
    if (!this._stepLeaves) return;
    this._applyStepOnly();
    this._refreshLabels();
    this.invalidate();
  }

  /** Annotations du montage (view.notes : { steps, pos, text, kind, tag }), en étiquettes posées dans la scène. */
  _createNotes() {
    this._notes = [];
    for (const nt of this.model.view.notes || []) {
      const el = document.createElement('div');
      // kind : 'ok' (permis, vert) ou 'no' (limite ou interdit, rouge) ; sinon couleur d'accent.
      el.className = `balloon caption note${nt.kind ? ` ${nt.kind}` : ''}`;
      el.textContent = nt.text;
      const label = new CSS2DObject(el);
      label.center.set(0.5, 1);
      label.position.set(...nt.pos);
      label.visible = false;
      this.model.root.add(label);
      this._notes.push({ label, steps: [].concat(nt.steps), tag: nt.tag });
    }
  }

  /** Déplace la caméra vers une position et une cible données (montage par étapes). */
  lookAt(pos, target, { instant = false } = {}) {
    this._moveCamera(new THREE.Vector3(...pos), new THREE.Vector3(...target), instant);
  }

  /** Une pièce (ou un groupe) a-t-elle au moins un maillage affiché ? (montage par étapes) */
  _anyShown(obj) {
    if (!obj?.visible) return false;
    if (obj.isMesh) return true;
    return obj.children.some((c) => !c.isCSS2DObject && this._anyShown(c));
  }

  /** Demande un nouveau rendu. */
  invalidate() {
    this._dirty = true;
  }

  /**
   * Rendu de tons et exposition. tone : 'doux' | 'neutral' | 'agx' | 'aces' ; photo : vernis et usure de la fiche
   * pièce (1) ou des simulateurs (0), voir PHOTO dans materials.js.
   * Appliqué au rendu direct comme à la composition finale.
   */
  setLook({ tone = this._tone || 'doux', exposure = this.renderer.toneMappingExposure, photo = PHOTO.value } = {}) {
    PHOTO.value = photo;
    const [tm, fn] = TONE[tone] || TONE.doux;
    this._tone = tone;
    this.renderer.toneMapping = tm;
    this.renderer.toneMappingExposure = exposure;
    const m = this.post?.quad.material;
    if (m && m.defines.TONE_FN !== fn) {
      m.defines.TONE_FN = fn;
      m.needsUpdate = true;
    }
    this.invalidate();
  }

  /** Studio d'éclairage d'ambiance (reflets) : configuration et intensité. */
  setStudio(cfg = STUDIO, intensity = this.scene.environmentIntensity) {
    this._studio = cfg;
    this.scene.environment?.dispose();
    this.scene.environment = studioEnvironment(this.renderer, cfg);
    this.scene.environmentIntensity = intensity;
    this.invalidate();
  }

  /** Exécute fn avec chaque groupe à son état final (fin d'animation). */
  _atTargets(fn, override = null) {
    const keep = this.nodes.map((n) => n.userData.explodeT);
    this.nodes.forEach((n) => { n.userData.explodeT = override ?? n.userData.targetT; });
    this._applyAll();
    this.model.root.updateMatrixWorld(true);
    const out = fn();
    this.nodes.forEach((n, i) => { n.userData.explodeT = keep[i]; });
    this._applyAll();
    this.model.root.updateMatrixWorld(true);
    return out;
  }

  _computeEnvironment() {
    const assembled = this._atTargets(() => this._meshCorners(), 0);
    const full = this._atTargets(() => this._meshCorners(), 1);
    const all = new THREE.Box3().setFromPoints(assembled.concat(full));
    const size = all.getSize(new THREE.Vector3());
    const c = all.getCenter(new THREE.Vector3());
    const span = Math.max(size.x, size.z, size.y) * 2.2;
    // Grille : pas adapté à la taille, fondu au-delà du modèle.
    const step = span > 12 ? 1 : span > 4 ? 0.5 : span > 1.2 ? 0.1 : 0.05;
    this.grid.position.set(c.x, all.min.y - 0.001, c.z);
    this.grid.scale.set(span * 1.6, span * 1.6, 1);
    const gu = this.grid.material.uniforms;
    gu.uStep.value = step;
    gu.uFade.value = span * 0.75;
    gu.uCenter.value.set(c.x, c.z);
    // Clé ponctuelle à distance fixe du centre du modèle ; le studio est
    // ensuite orienté d'après la caméra à chaque image (_placeLights).
    const rad = Math.max(0.3, size.length() / 2);
    this._rig = { c: c.clone(), rad };
    STUDIO_PROCHE.value.set(c.x, c.y, c.z, rad * STUDIO_DIST);
    STUDIO_SOL.value = Math.max(0.2, size.y / 2 / (rad * STUDIO_DIST)); // (objet plat : le sol n'est pas collé sous lui, son chrome y perdrait tout reflet)
    this.key.intensity = KEY_LUX * Math.pow(rad * KEY_DIST, this.key.decay);
    const vd = this.model.view.dir || [1, 0.65, 1.1];
    this._placeLights(THREE.MathUtils.radToDeg(Math.atan2(vd[2], vd[0])));

    this.camera.near = Math.max(0.005, size.length() / 600);
    this.camera.far = size.length() * 30 + 10;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }

  /**
   * Oriente le studio (boîtes à lumière, clé, débouchage) d'après l'azimut
   * de la caméra (degrés), comme une table tournante dans un studio fixe :
   * la face regardée est toujours éclairée, aucune face ne tombe dans le noir.
   */
  _placeLights(viewAz) {
    if (!this._rig) return;
    const { c, rad } = this._rig;
    this.key.position.copy(c).addScaledVector(azEl(viewAz + KEY_AZEL[0], KEY_AZEL[1]), rad * KEY_DIST);
    this.fill.position.copy(azEl(viewAz + FILL_AZEL[0], FILL_AZEL[1]));
    this.scene.environmentRotation.set(0, -THREE.MathUtils.degToRad(viewAz), 0);
  }

  // -------------------------------------------------------------- éclaté

  /** Éclatement du niveau principal (l'assemblage affiché). */
  setExplode(t, { animate = true } = {}) {
    if (!this.model) return;
    this._setNodes([this.model.root], t, animate);
  }

  /** Éclate (t=1) ou rassemble (t=0) un groupe sur place. Rassembler referme aussi ses sous-groupes. */
  setGroupExplode(path, t, { animate = true } = {}) {
    let nodes = this.resolve(path).filter((o) => o.userData.isAssembly);
    if (t === 0) {
      const all = [];
      nodes.forEach((n) => n.traverse((o) => { if (o.userData.isAssembly) all.push(o); }));
      nodes = all;
    }
    this._setNodes(nodes, t, animate);
  }

  /** Éclate ou rassemble tous les niveaux. */
  explodeAll(t, { animate = true } = {}) {
    this._setNodes(this.nodes, t, animate);
  }

  _setNodes(nodes, t, animate) {
    t = Math.min(1, Math.max(0, t));
    const now = performance.now();
    for (const node of nodes) {
      node.userData.targetT = t;
      this.tweens = this.tweens.filter((tw) => tw.kind !== 'explode' || tw.node !== node);
      if (!animate) { node.userData.explodeT = t; continue; }
      const from = node.userData.explodeT;
      if (from === t) continue;
      this.tweens.push({ kind: 'explode', node, from, to: t, start: now, dur: 650 + Math.abs(t - from) * 450 });
    }
    if (!animate) { this._applyAll(); this._refreshLabels(); }
  }

  isGroup(path) {
    return this.resolve(path).some((o) => o.userData.isAssembly && o.userData.parts.length);
  }

  isExpanded(path) {
    return this.resolve(path).some((o) => o.userData.isAssembly && o.userData.targetT > 0.5);
  }

  /** Chemins de tous les groupes éclatables sous la racine (repères des pièces). */
  groupPaths() {
    const out = new Map();
    const walk = (node, prefix) => {
      for (const p of node.userData.parts) {
        if (!p.userData.isAssembly || !p.userData.parts.length) continue;
        const path = [...prefix, p.userData.partRef];
        out.set(path.join('>'), path);
        walk(p, path);
      }
    };
    if (this.model) walk(this.model.root, []);
    return [...out.values()];
  }

  /** Objets 3D désignés par un chemin de repères (plusieurs si la pièce est présente plusieurs fois). */
  resolve(path) {
    if (!this.model || !path?.length) return [];
    let nodes = [this.model.root];
    for (const ref of path) {
      // « 1|2|3 » : ensemble de pièces (tube intérieur complet, plage de repères).
      const refs = String(ref).split('|');
      const next = [];
      for (const n of nodes) for (const p of n.userData.parts || []) if (refs.includes(p.userData.partRef)) next.push(p);
      if (!next.length) return [];
      nodes = next;
    }
    return nodes;
  }

  /** Vrai si la pièce a un intérieur à montrer en coupe (vérin, filtre, groupe…). */
  hasInterior(path) {
    return this.resolve(path).some((o) => {
      if (o.userData.isAssembly) return true;
      let found = false;
      o.traverse((c) => { if (c.userData.hasInterior) found = true; });
      return found;
    });
  }

  // ------------------------------------------------------------- caméra

  /** Cadre tout le modèle (état final des animations) ou une boîte donnée. */
  frame({ instant = false, box = null, dir = null } = {}) {
    if (!this.model) return;
    const viewDir = dir
      ? new THREE.Vector3(...dir).normalize()
      : (box ? this.camera.position.clone().sub(this.controls.target).normalize()
        : new THREE.Vector3(...(this.model.view.dir || [1, 0.65, 1.1])).normalize());
    // Cadrage par défaut restreint à une boîte du modèle (view.cadre : { min: [x, y, z], max: [x, y, z] }, en mètres) :
    // vue d'ensemble d'une unité réelle du registre, où la foreuse photographiée passe avant le reste de la place de
    // travail (console, groupe hydraulique, plancher), qu'on retrouve en reculant.
    const cadre = !box && this.model.view.cadre ? this.model.view.cadre : null;
    if (cadre) box = new THREE.Box3(new THREE.Vector3(...cadre.min), new THREE.Vector3(...cadre.max));
    let points;
    if (box) {
      points = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) points.push(new THREE.Vector3(x, y, z));
    } else {
      points = this._atTargets(() => this._meshCorners());
    }
    const c0 = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    const up = Math.abs(viewDir.y) > 0.98 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, viewDir).normalize();
    const camUp = new THREE.Vector3().crossVectors(viewDir, right).normalize();
    // Marges (px) laissées libres en haut, en bas, à gauche et à droite de la
    // scène (insets : objet ou fonction ; ex. barre d'outils posée sur la scène,
    // panneau latéral, légendes plus larges que les objets — side : les deux
    // côtés) : le modèle est cadré dans le reste.
    const hPx = this.container.clientHeight, wPx = this.container.clientWidth;
    this._frameBlind = !hPx; // scène masquée : cadrage à refaire quand elle réapparaît
    const ins = (typeof this.insets === 'function' ? this.insets() : this.insets) || {};
    const top = hPx ? ins.top || 0 : 0, bottom = hPx ? ins.bottom || 0 : 0;
    // Côtés : au plus 70 % de la largeur couverts (sinon le modèle serait illisible).
    let left = wPx ? Math.max(ins.side || 0, ins.left || 0) : 0, rgt = wPx ? Math.max(ins.side || 0, ins.right || 0) : 0;
    if (left + rgt > wPx * 0.7) { const k = (wPx * 0.7) / (left + rgt); left *= k; rgt *= k; }
    const tanFull = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const tanV = tanFull * Math.max(0.3, 1 - (top + bottom) / (hPx || 1));
    const tanH = tanFull * this.camera.aspect * Math.max(0.3, 1 - (left + rgt) / (wPx || 1));
    const proj = points.map((p) => { const v = p.clone().sub(c0); return [v.dot(right), v.dot(camUp), v.dot(viewDir)]; });
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    proj.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let dist = 0.1;
    proj.forEach(([x, y, z]) => { dist = Math.max(dist, z + Math.abs(x - cx) / tanH, z + Math.abs(y - cy) / tanV); });
    dist *= box && !cadre ? 1.35 : 1.06;
    // Centre de la partie libre : le modèle descend de (haut − bas) / 2 px et
    // se décale de (gauche − droite) / 2 px.
    const shift = hPx ? ((top - bottom) / hPx) * dist * tanFull : 0;
    const shiftX = wPx ? ((left - rgt) / wPx) * dist * tanFull * this.camera.aspect : 0;
    const center = c0.addScaledVector(right, cx - shiftX).addScaledVector(camUp, cy + shift);
    this._moveCamera(center.clone().addScaledVector(viewDir, dist), center, instant);
    this._cadrage.vue = { box: cadre ? null : box, dir, w: wPx, h: hPx }; // de quoi refaire ce cadrage (recadrer)
  }

  /**
   * Scène d'une autre taille qu'au dernier cadrage (appareil tourné, fenêtre étirée) : le même cadrage est refait, pièce
   * choisie ou machine entière, sauf si la vue a été bougée depuis.
   */
  recadrer() {
    const vue = this._cadrage?.vue, w = this.container.clientWidth, h = this.container.clientHeight;
    if (!vue || !w || !h || !this.cadree) return;
    if (Math.abs(w - vue.w) < vue.w * 0.1 && Math.abs(h - vue.h) < vue.h * 0.1) return;
    this.frame({ box: vue.box, dir: vue.dir });
  }

  /** Cadre une pièce ou un groupe (à son état final si une animation est en cours). */
  focusPath(path) {
    const objs = this.resolve(path);
    if (!objs.length) return;
    const box = this._atTargets(() => {
      const b = new THREE.Box3();
      objs.forEach((o) => b.expandByObject(o));
      return b;
    });
    this.frame({ box });
  }

  _meshCorners(root = this.model.root) {
    const pts = [];
    const b = new THREE.Box3();
    root.updateMatrixWorld(true);
    const walk = (o) => {
      // Outils et repères montrés à une seule étape du montage : hors du cadrage du modèle.
      if (o.userData.stepOnly) return;
      if (o.isMesh && o.visible) {
        if (o.isInstancedMesh) {
          if (!o.boundingBox) o.computeBoundingBox();
          b.copy(o.boundingBox);
        } else {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          b.copy(o.geometry.boundingBox);
        }
        b.applyMatrix4(o.matrixWorld);
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z));
      }
      for (const c of o.children) walk(c);
    };
    walk(root);
    return pts;
  }

  /** Vrai tant que la vue est celle du dernier cadrage : ni tournée, ni glissée, ni rapprochée depuis. */
  get cadree() {
    if (this.tweens.some((t) => t.kind === 'camera')) return true;
    const c = this._cadrage, e = c ? c.pos.distanceTo(c.target) * 0.01 : 0;
    return !!c && this.camera.position.distanceTo(c.pos) < e && this.controls.target.distanceTo(c.target) < e;
  }

  _moveCamera(pos, target, instant) {
    this._cadrage = { pos: pos.clone(), target: target.clone() };
    this.tweens = this.tweens.filter((t) => t.kind !== 'camera');
    if (instant) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this.invalidate();
      return;
    }
    const p0 = this.camera.position.clone();
    const t0 = this.controls.target.clone();
    this.tweens.push({ kind: 'camera', start: performance.now(), dur: 750, step: (k) => {
      const e = ease(k);
      this.camera.position.lerpVectors(p0, pos, e);
      this.controls.target.lerpVectors(t0, target, e);
    } });
  }

  // ---------------------------------------------------------- sélection

  setHover(path) {
    const key = path?.length ? path.join('>') : null;
    if (key === this.hoverKey) return;
    this.hoverKey = key;
    this.hoverObjs = key ? this.resolve(path) : [];
    this._refreshStates();
  }

  setSelected(path) {
    const key = path?.length ? path.join('>') : null;
    this.selectedKey = key;
    this.selectedObjs = key ? this.resolve(path) : [];
    if (this.section.on && this.section.scope === 'selection') this._updatePlane();
    this._refreshStates();
  }

  setIsolate(on) {
    this.isolate = !!on;
    this._refreshStates();
  }

  /**
   * Met en évidence des pièces (chemins de repères, comme setSelected) sans
   * changer la sélection ; ghost : estompe toutes les autres pièces.
   * Liste vide ou null : plus rien de mis en évidence. Retourne les objets trouvés.
   */
  setMarked(paths, { ghost = false } = {}) {
    const objs = [];
    for (const p of paths || []) for (const o of this.resolve(p)) if (!objs.includes(o)) objs.push(o);
    // Pièce introuvable : rien d'estompé.
    return this.markObjects(objs, { ghost: ghost && objs.length > 0 });
  }

  /**
   * Met en évidence des objets 3D quelconques du modèle (pièces, graisseurs,
   * boyaux…), sans changer la sélection ; ghost : estompe tout le reste (même
   * avec une liste vide). Liste vide ou null sans ghost : plus rien de mis en
   * évidence. Retourne les objets.
   */
  markObjects(objs, { ghost = false } = {}) {
    const list = [...new Set((objs || []).filter((o) => o?.isObject3D))];
    this.markObjs = list;
    this.markGhost = !!ghost;
    this._refreshStates();
    return list;
  }

  /**
   * Remplace le matériau de base de maillages du modèle (ex. couleurs des
   * circuits) : entries = Map ou liste de [maillage, matériau]. Les états
   * (survol, sélection, estompage, coupe) s'appliquent par-dessus. Les
   * maillages remplacés auparavant et absents de entries retrouvent leur
   * matériau d'origine. Oublié au changement de modèle.
   */
  setBaseMaterials(entries) {
    this._dimParts = null;
    const next = new Map(entries || []);
    for (const [o, m] of this._baseOrig) if (!next.has(o)) { o.userData.baseMaterial = m; this._baseOrig.delete(o); }
    for (const [o, m] of next) {
      if (!o?.isMesh || !m) continue;
      if (!this._baseOrig.has(o)) this._baseOrig.set(o, o.userData.baseMaterial || o.material);
      o.userData.baseMaterial = m;
    }
    this._refreshStates();
  }

  /** Matériau d'origine d'un maillage (avant setBaseMaterials). */
  originalMaterial(o) {
    return this._baseOrig.get(o) ?? o?.userData.baseMaterial ?? o?.material ?? null;
  }

  /** Matériaux d'origine rétablis (annule setBaseMaterials). */
  restoreBaseMaterials() {
    if (!this._baseOrig.size) return;
    this._restoreBase();
    this._refreshStates();
  }

  _restoreBase() {
    for (const [o, m] of this._baseOrig) o.userData.baseMaterial = m;
    this._baseOrig.clear();
    this._dimParts = null;
  }

  /**
   * Contours des pièces dont tous les maillages sont estompés par setBaseMaterials (matériaux transparents des modes
   * Circuits et Entretien). Calculé une fois par jeu de matériaux et de contours.
   */
  _dimEdges() {
    if (this._dimParts) return this._dimParts;
    const list = [];
    const dim = (m) => !!m && m.transparent && m.opacity < 0.5;
    this.model.root.traverse((e) => {
      if (!e.userData.isEdges || !e.parent) return;
      let any = false, all = true;
      e.parent.traverse((o) => {
        if (!all || !o.isMesh || o.userData.isEdges) return;
        any = true;
        if (!dim(o.userData.baseMaterial)) all = false;
      });
      if (any && all) list.push(e);
    });
    return (this._dimParts = list);
  }

  /**
   * Montre ou masque des objets du modèle (montage pas à pas) ; les bulles de
   * repère des pièces masquées sont masquées aussi. restoreParts rétablit la
   * visibilité d'origine. Oublié au changement de modèle.
   */
  showParts(objs, visible = true) {
    for (const o of objs || []) {
      if (!o?.isObject3D) continue;
      if (!this._partVis.has(o)) this._partVis.set(o, o.visible);
      o.visible = !!visible;
    }
    this._partsChanged();
  }

  /** Visibilités d'origine rétablies (annule showParts), animations d'arrivée arrêtées. */
  restoreParts() {
    this.settleParts();
    if (!this._partVis.size) return;
    this._restoreVis();
    this._partsChanged();
  }

  _restoreVis() {
    for (const [o, v] of this._partVis) o.visible = v;
    this._partVis.clear();
  }

  _partsChanged() {
    // Pièces apparues ou disparues : masquage des bulles à recalculer.
    this.labels.forEach((l) => { l.culled = false; });
    this._cullDirty = true;
    this._refreshLabels();
    this.invalidate();
  }

  /**
   * Fait arriver des objets un à un à leur place (montage pas à pas) : chacun
   * apparaît à son tour, depuis sa position éclatée × far, et glisse jusqu'à sa
   * position actuelle (mouvement amorti de duration ms, départs espacés de gap
   * ms). Retourne la durée totale (ms). settleParts arrête et pose tout.
   */
  arriveParts(objs, { far = 1.25, duration = 900, gap = null } = {}) {
    this.settleParts();
    const list = (objs || []).filter((o) => o?.isObject3D);
    if (!list.length) return 0;
    const step = gap ?? Math.max(40, Math.min(260, 3200 / list.length));
    const now = performance.now();
    this.showParts(list, false);
    if (!this._arriving) this._arriving = new Set();
    const to = new THREE.Vector3(), from = new THREE.Vector3();
    list.forEach((o, i) => {
      // Cible recalculée à chaque image (place pour l'éclatement du moment : « Éclater » ou « Assembler » pendant
      // l'arrivée) ; objet hors des groupes : sa position actuelle.
      const fixed = o.position.clone();
      const ex = o.userData.explode;
      const target = () => this._restPos(o, to) || to.copy(fixed);
      const start = () => (ex ? from.copy(target()).addScaledVector(ex, far) : from.copy(target()));
      o.position.copy(start());
      this._arriving.add(o);
      this.tweens.push({ kind: 'arrive', node: o, start: now + i * step, dur: duration, step: (k) => {
        if (k < 0) { o.position.copy(start()); return; }
        if (!o.visible) { o.visible = true; this._refreshLabels(); }
        start();
        o.position.lerpVectors(from, target(), 1 - Math.pow(1 - k, 3));
        if (k >= 1) this._arriving.delete(o);
      } });
    });
    return (list.length - 1) * step + duration;
  }

  /** Arrête les arrivées en cours : chaque pièce à sa place (position d'éclatement actuelle). */
  settleParts() {
    if (!this.tweens.some((tw) => tw.kind === 'arrive')) return;
    this.tweens = this.tweens.filter((tw) => tw.kind !== 'arrive');
    this._arriving?.clear();
    this._applyAll();
    this._cullDirty = true;
    this._refreshLabels();
  }

  /** Cadre plusieurs pièces (chemins de repères) ; sans pièce trouvée, ne fait rien. */
  focusPaths(paths) {
    const objs = [];
    for (const p of paths || []) objs.push(...this.resolve(p));
    this.focusObjects(objs);
  }

  /** Cadre des objets du modèle (à leur état final si une animation est en cours) ; liste vide : rien. */
  focusObjects(objs) {
    const list = (objs || []).filter((o) => o?.isObject3D);
    if (!list.length || !this.model) return;
    const box = this._atTargets(() => {
      const b = new THREE.Box3();
      list.forEach((o) => b.expandByObject(o));
      return b;
    });
    if (!box.isEmpty()) this.frame({ box });
  }

  _refreshStates() {
    if (!this.model) return;
    const sel = this.selectedObjs;
    const sec = this.section;
    const cutSel = sec.on && sec.scope === 'selection' && sel.length;
    const cutAll = sec.on && !cutSel;
    const ghostOthers = (this.isolate && sel.length) || cutSel || this.markGhost;
    applyState(this.model.root, ghostOthers ? 'ghost' : 'base', cutAll);
    if (this.step != null && this._stepFresh) for (const o of this._stepFresh) if (!sel.includes(o)) applyState(o, 'step', cutAll);
    for (const o of this.markObjs) if (!sel.includes(o)) applyState(o, 'mark', cutAll);
    // Pièce survolée ou choisie : ses vraies couleurs ; seul un contour la désigne (contour.js, dessiné par _render).
    const teintes = [...this.markObjs, ...(this.step != null && this._stepFresh ? this._stepFresh : [])];
    for (const o of this.hoverObjs) if (!sel.includes(o) && !teintes.includes(o)) applyState(o, 'base', cutAll);
    for (const o of sel) if (cutSel || !this.markObjs.includes(o)) applyState(o, 'base', cutAll || cutSel);
    // Pièces estompées par une fonction : leurs contours s'estompent avec elles, comme ceux du fantôme (sinon, avec
    // « Contours », la machine devient un fil de fer opaque au lieu d'un voile).
    if (this._baseOrig.size) {
      for (const e of this._dimEdges()) {
        const cut = !!e.material.clippingPlanes?.length;
        if (e.material === edgeMaterial('base', cut)) e.material = edgeMaterial('ghost', cut);
      }
    }
    this._refreshLabels();
    this.invalidate();
  }

  _bindPointer() {
    const el = this.renderer.domElement;
    // Doigts posés, par pointeur : un geste à deux doigts (pincer pour zoomer)
    // ne sélectionne rien, même si un doigt est resté sur une pièce.
    const downs = new Map();
    let multi = false;
    const lift = (e) => {
      const d = downs.get(e.pointerId);
      downs.delete(e.pointerId);
      const was = multi;
      if (!downs.size) multi = false;
      return was ? null : d;
    };
    el.addEventListener('pointerdown', (e) => {
      // Premier doigt d'un geste : aucun autre pointeur n'est posé (oubli d'un relâcher).
      if (e.isPrimary) { downs.clear(); multi = false; }
      downs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (downs.size > 1) multi = true;
    });
    el.addEventListener('pointercancel', lift);
    el.addEventListener('pointermove', (e) => {
      if (e.buttons) return;
      const path = this._pick(e);
      const key = path ? path.join('>') : null;
      if (key !== this.hoverKey) {
        this.setHover(path);
        this.onHover(path);
      }
      el.style.cursor = path ? 'pointer' : 'grab';
    });
    el.addEventListener('pointerleave', () => { this.setHover(null); this.onHover(null); });
    el.addEventListener('pointerup', (e) => {
      const down = lift(e);
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      this.onSelect(this._pick(e), { double: false });
    });
    el.addEventListener('dblclick', (e) => {
      const path = this._pick(e);
      if (path) this.onSelect(path, { double: true });
    });
  }

  /** Chemin de la pièce la plus profonde sous le curseur (on descend dans les groupes éclatés). */
  _pick(e) {
    if (!this.model) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const root = this.model.root;
    for (const h of this.raycaster.intersectObject(root, true)) {
      const mesh = h.object;
      if (!mesh.isMesh || mesh.userData.state === 'ghost') continue;
      let shown = true;
      for (let a = mesh; a && a !== root; a = a.parent) if (!a.visible) { shown = false; break; }
      if (!shown) continue;
      if (mesh.userData.cut && sectionPlane.distanceToPoint(h.point) < 0) continue;
      const chain = [];
      let o = mesh;
      while (o && o !== root) { chain.push(o); o = o.parent; }
      if (o !== root) continue;
      chain.reverse();
      let node = root;
      const path = [];
      for (const obj of chain) {
        if (obj.parent !== node || !node.userData.parts.includes(obj)) continue;
        path.push(obj.userData.partRef);
        if (obj.userData.isAssembly && obj.userData.explodeT > 0.02) node = obj;
        else break;
      }
      if (path.length) return path;
    }
    return null;
  }

  // ------------------------------------------------------------ coupe

  /**
   * Vue en coupe. axis : 'x' (longueur), 'y' (hauteur), 'z' (largeur) ;
   * pos : position du plan de 0 à 1 dans la boîte de la cible ;
   * scope : 'all' (tout le modèle) ou 'selection' (pièce sélectionnée seulement).
   */
  setSection(opts) {
    Object.assign(this.section, opts);
    this._cullDirty = true;
    if (this.section.on) this.labels.forEach((l) => { l.culled = false; });
    this.planeHelper.visible = this.section.on;
    if (this.section.on) this._updatePlane();
    this._refreshStates();
  }

  /** Choisit un plan qui coupe la pièce par son milieu, face tournée vers la caméra. */
  autoSection(path) {
    const objs = this.resolve(path);
    if (!objs.length) return null;
    const box = this._atTargets(() => { const b = new THREE.Box3(); objs.forEach((o) => b.expandByObject(o)); return b; });
    const size = box.getSize(new THREE.Vector3());
    const longest = ['x', 'y', 'z'].reduce((a, k) => (size[k] > size[a] ? k : a), 'x');
    const view = this.camera.position.clone().sub(this.controls.target).normalize();
    const axis = ['x', 'y', 'z'].filter((k) => k !== longest).reduce((a, k) => (Math.abs(view[k]) > Math.abs(view[a]) ? k : a));
    return { axis, pos: 0.5, flip: view[axis] < 0 };
  }

  /** Place (0,05 à 0,95) du milieu d'une pièce le long de axis, dans la boîte du modèle entier (0,5 : pièce introuvable). */
  sectionPosOf(path, axis) {
    const objs = this.resolve(path);
    if (!objs.length) return 0.5;
    const [a, b] = this._atTargets(() => [[this.model.root], objs].map((l) => { const q = new THREE.Box3(); l.forEach((o) => q.expandByObject(o)); return q; }));
    const l = a.max[axis] - a.min[axis], pos = ((b.min[axis] + b.max[axis]) / 2 - a.min[axis]) / l;
    return Number.isFinite(pos) ? Math.min(0.95, Math.max(0.05, pos)) : 0.5;
  }

  _sectionBox() {
    const objs = this.section.scope === 'selection' && this.selectedObjs.length ? this.selectedObjs : [this.model.root];
    return this._atTargets(() => { const b = new THREE.Box3(); objs.forEach((o) => b.expandByObject(o)); return b; });
  }

  _updatePlane() {
    if (!this.model) return;
    const { axis, pos, flip } = this.section;
    const box = this._sectionBox();
    const a = AXES[axis];
    const point = box.getCenter(new THREE.Vector3());
    point[axis] = box.min[axis] + (box.max[axis] - box.min[axis]) * pos;
    // On retire la moitié côté +axe (côté caméra par défaut) ; « inverser » garde l'autre.
    const normal = a.clone().multiplyScalar(flip ? 1 : -1);
    sectionPlane.setFromNormalAndCoplanarPoint(normal, point);
    const size = box.getSize(new THREE.Vector3()).multiplyScalar(1.15);
    const h = this.planeHelper;
    h.position.copy(point);
    h.rotation.set(0, 0, 0);
    if (axis === 'x') { h.rotation.y = Math.PI / 2; h.scale.set(size.z, size.y, 1); }
    else if (axis === 'y') { h.rotation.x = -Math.PI / 2; h.scale.set(size.x, size.z, 1); }
    else h.scale.set(size.x, size.y, 1);
    this.invalidate();
  }

  // ------------------------------------------------------------ repères

  _createLabels() {
    this.labels = [];
    this.model.root.updateMatrixWorld(true);
    const make = (node, prefix, depth) => {
      // Une bulle par exemplaire (deux cliquets, deux soupapes…), comme sur les
      // dessins ; au-delà de quatre exemplaires, une seule bulle.
      const count = new Map();
      for (const obj of node.userData.parts) count.set(obj.userData.partRef, (count.get(obj.userData.partRef) || 0) + 1);
      const seen = new Set();
      for (const obj of node.userData.parts) {
        const ref = obj.userData.partRef;
        const path = [...prefix, ref];
        if (obj.userData.isAssembly) make(obj, path, depth + 1);
        if ((seen.has(ref) && count.get(ref) > 4) || obj.userData.noLabel) continue;
        seen.add(ref);
        const key = path.join('>');
        const el = document.createElement('button');
        el.type = 'button';
        const long = ref.length > 6;
        // Légende en clair (page d'accueil) : nom de l'objet, posée sous lui.
        const cap = obj.userData.caption;
        el.className = cap ? 'balloon caption' : `balloon lvl-${Math.min(depth, 3)}${ref.length > 2 && !long ? ' wide' : ''}`;
        el.textContent = cap || (long ? '▸' : ref);
        el.title = cap || (long ? `Groupe ${ref}` : `Repère ${ref}`);
        el.addEventListener('pointerdown', (e) => e.stopPropagation());
        el.addEventListener('click', (e) => { e.stopPropagation(); this.onSelect(path, { double: false }); });
        el.addEventListener('dblclick', (e) => { e.stopPropagation(); this.onSelect(path, { double: true }); });
        el.addEventListener('mouseenter', () => { this.setHover(path); this.onHover(path); });
        el.addEventListener('mouseleave', () => { this.setHover(null); this.onHover(null); });
        const label = new CSS2DObject(el);
        if (cap) {
          label.center.set(0.5, 0); // bord haut de la légende sur le point d'ancrage
          // Taille changée (police du site chargée après coup, légendes compactes) : chevauchements à revoir.
          this._captionSizes ??= new ResizeObserver(() => { this._cullDirty = true; });
          this._captionSizes.observe(el);
        }
        const box = new THREE.Box3().setFromObject(obj);
        const c = box.getCenter(new THREE.Vector3());
        if (cap) c.y = box.min.y;
        obj.worldToLocal(c);
        // Place choisie par le modèle (api.part, option labelAt), dans le repère de l'objet.
        label.position.copy(obj.userData.labelAt || c);
        obj.add(label);
        this.labels.push({ key, owner: node, label, culled: false, caption: !!cap });
      }
    };
    make(this.model.root, [], 0);
    this._cullDirty = true;
    this._refreshLabels();
  }

  /**
   * Bulles masquées (à l'arrêt de la caméra) : pièce cachée derrière une autre
   * (axe dans son boîtier en vue assemblée), second exemplaire d'un repère
   * trop proche du premier à l'écran, ou légende qui en chevauche une autre.
   * Rien n'est masqué en coupe ; la bulle de la pièce sélectionnée reste
   * toujours affichée.
   */
  _cullLabels() {
    this._cullDirty = false;
    const root = this.model?.root;
    if (!root || !this.labelsVisible) return;
    root.updateMatrixWorld(true);
    // Bulles placées et affichées avant d'en mesurer la taille (légendes jamais
    // encore affichées, par exemple repères activés après l'ouverture).
    this.labelRenderer.render(this.scene, this.camera);
    const meshes = [];
    // Pièces affichées seulement (une pièce masquée ne cache pas la bulle d'une autre).
    root.traverseVisible((o) => { if (o.isMesh && !o.userData.isEdges) meshes.push(o); });
    const cam = this.camera.position;
    const rc = this._cullRay || (this._cullRay = new THREE.Raycaster());
    const p = new THREE.Vector3(), dir = new THREE.Vector3();
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    const shown = new Map(); // repère → positions à l'écran des bulles déjà gardées
    const captions = []; // rectangles à l'écran des légendes déjà gardées
    const t0 = performance.now();
    let changed = false;
    for (const l of this.labels) {
      let culled = false;
      const live = l.owner === root || l.owner.userData.explodeT > 0.05;
      if (live && l.key !== this.selectedKey) {
        l.label.getWorldPosition(p);
        if (!this.section.on && performance.now() - t0 < 150) {
          dir.subVectors(p, cam);
          const dist = dir.length();
          rc.set(cam, dir.normalize());
          rc.far = dist;
          const hit = rc.intersectObjects(meshes, false)[0];
          if (hit && hit.distance < dist * 0.999) {
            let o = hit.object;
            while (o && o !== l.label.parent) o = o.parent;
            culled = !o;
          }
        }
        if (!culled) {
          const s = p.clone().project(this.camera);
          const x = (s.x + 1) * w / 2, y = (1 - s.y) * h / 2;
          const near = (shown.get(l.key) || []).some(([a, b]) => Math.hypot(a - x, b - y) < 30);
          if (near) culled = true;
          else shown.set(l.key, [...(shown.get(l.key) || []), [x, y]]);
        }
        if (!culled && l.caption) {
          // Légende qui chevaucherait une légende déjà gardée (petite scène) :
          // masquée, l'objet reste cliquable. Taille gardée en mémoire, car une
          // légende masquée n'a plus de dimensions.
          const el = l.label.element;
          if (el.offsetWidth) l.size = [el.offsetWidth, el.offsetHeight];
          if (l.size) {
            const s = p.clone().project(this.camera);
            const x = (s.x + 1) * w / 2, y = (1 - s.y) * h / 2;
            const r = [x - l.size[0] / 2, y, x + l.size[0] / 2, y + l.size[1]];
            if (captions.some((o) => r[0] < o[2] && o[0] < r[2] && r[1] < o[3] && o[1] < r[3])) culled = true;
            else captions.push(r);
          }
        }
      }
      if (culled !== l.culled) { l.culled = culled; changed = true; }
    }
    if (changed) this._refreshLabels();
  }

  _refreshLabels() {
    const root = this.model?.root;
    const dimOthers = (this.isolate || this.section.scope === 'selection') && this.selectedKey;
    const marks = new Set(this.markObjs);
    const marked = (o) => { for (let a = o; a && a !== root; a = a.parent) if (marks.has(a)) return true; return false; };
    // Pièces masquées par une fonction (showParts, arriveParts) : leurs bulles aussi.
    const hiding = this._partVis.size > 0;
    for (const { key, owner, label, culled } of this.labels) {
      label.visible = this.labelsVisible && (owner === root || owner.userData.explodeT > 0.05) && (!culled || key === this.selectedKey)
        && ((this.step == null && !hiding) || this._anyShown(label.parent));
      const el = label.element;
      el.classList.toggle('is-selected', key === this.selectedKey);
      el.classList.toggle('is-hover', key === this.hoverKey);
      const mk = marks.size > 0 && marked(label.parent);
      el.classList.toggle('is-mark', mk);
      el.classList.toggle('is-dim', (!!dimOthers && key !== this.selectedKey && !key.startsWith(`${this.selectedKey}>`))
        || (this.markGhost && !mk && key !== this.selectedKey));
    }
    this._dirty = true;
  }

  _clearLabels() {
    this._captionSizes?.disconnect();
    for (const { label } of this.labels) {
      label.element.remove();
      label.parent?.remove(label);
    }
    this.labels = [];
  }

  /**
   * Bulles des repères affichées ou non, une à une (_refreshLabels) : la couche
   * reste affichée pour les pastilles des fonctions (entretien) qui la partagent.
   */
  setLabels(on) {
    this.labelsVisible = !!on;
    this._cullDirty = true;
    this._refreshLabels();
  }

  // ------------------------------------------------------------ contours

  /** Affiche ou masque les contours (arêtes vives) façon dessin du manuel. */
  setEdges(on) {
    this.edgesVisible = !!on;
    if (this.model) {
      this.model.root.traverse((o) => { if (o.userData.isEdges) o.visible = this.edgesVisible; });
      if (this.edgesVisible && !this.model.root.userData.edgesQueued) this._queueEdges();
    }
    this.invalidate();
  }

  /** Une ligne par pièce feuille (dans son repère : elle suit l'éclaté), construite par tranches. */
  _queueEdges() {
    this._edgeQueue = [];
    if (!this.model || !this.edgesVisible) return;
    this.model.root.userData.edgesQueued = true;
    const walk = (node) => {
      for (const p of node.userData.parts) {
        if (p.userData.isAssembly) walk(p);
        else this._edgeQueue.push(p);
      }
    };
    walk(this.model.root);
  }

  _edgeStep(budget) {
    const t0 = performance.now();
    while (this._edgeQueue.length && performance.now() - t0 < budget) this._buildEdges(this._edgeQueue.shift());
    if (!this._edgeQueue.length) this._refreshStates();
  }

  _buildEdges(part) {
    if (part.children.some((c) => c.userData.isEdges)) return;
    part.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(part.matrixWorld).invert();
    const m = new THREE.Matrix4(), mi = new THREE.Matrix4(), mm = new THREE.Matrix4();
    const chunks = [];
    let total = 0;
    const push = (src, mat) => {
      const out = new Float32Array(src.length);
      const e = mat.elements;
      for (let i = 0; i < src.length; i += 3) {
        const x = src[i], y = src[i + 1], z = src[i + 2];
        out[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
        out[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        out[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      chunks.push(out);
      total += out.length;
    };
    part.traverse((o) => {
      if (!o.isMesh || !o.visible || o.userData.noEdges || !o.geometry) return;
      const src = featureEdges(o.geometry);
      if (!src.length) return;
      m.multiplyMatrices(inv, o.matrixWorld);
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, mi);
          if (Math.abs(mi.determinant()) < 1e-12) continue; // instance masquée (échelle nulle)
          push(src, mm.multiplyMatrices(m, mi));
        }
      } else push(src, m);
    });
    if (!total) return;
    const arr = new Float32Array(total);
    let off = 0;
    for (const c of chunks) { arr.set(c, off); off += c.length; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const lines = new THREE.LineSegments(geo, edgeMaterial());
    lines.userData.isEdges = true;
    lines.raycast = () => {}; // jamais sélectionnables
    lines.visible = this.edgesVisible;
    part.add(lines);
    this._dimParts = null;
  }

  _clearEdges() {
    this._edgeQueue = [];
    this._dimParts = null;
    if (!this.model) return;
    const list = [];
    this.model.root.traverse((o) => { if (o.userData.isEdges) list.push(o); });
    for (const o of list) { o.geometry.dispose(); o.parent?.remove(o); }
  }

  // ------------------------------------------------------------ rendu

  _initialQuality() {
    const small = Math.min(window.innerWidth, window.innerHeight) < 560 || window.innerWidth < 760;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    const ext = this.renderer.extensions;
    const floatRT = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
    const ao = !small && !(coarse && window.innerWidth < 1100) && floatRT;
    const dpr = window.devicePixelRatio || 1;
    // post : passe composée (silhouettes, AO) ; sinon rendu direct à l'écran.
    return { post: floatRT, ao, motionAO: ao, dpr: Math.min(dpr, floatRT ? 1.5 : 2) };
  }

  /** Cibles de rendu et passes d'AO (créées à la demande). */
  _ensurePost() {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(1, size.x), h = Math.max(1, size.y);
    // AO à résolution réduite (≈ pixels CSS), lissée par le débruitage.
    const k = Math.min(1, 1 / this.quality.dpr) * (w * h > 2.5e6 ? 0.6 : 0.75);
    const aw = Math.max(1, Math.round(w * k)), ah = Math.max(1, Math.round(h * k));
    if (!this.post) {
      const depthTexture = new THREE.DepthTexture(w, h);
      depthTexture.type = THREE.UnsignedIntType;
      const samples = Math.min(4, this.renderer.capabilities.maxSamples || 4);
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture });
      const gtao = new GTAOPass(this.scene, this.camera, aw, ah);
      gtao.output = GTAOPass.OUTPUT.Off;
      // Profondeur de la passe couleur (MSAA résolue) : respecte coupe, fantômes, capuchons.
      gtao.setGBuffer(depthTexture);
      // Creux fins seulement (rayon de quelques cm, réglé à chaque image).
      gtao.updateGtaoMaterial({ radius: 0.03, distanceExponent: 1.6, thickness: 0.03, distanceFallOff: 1, scale: 1.0, samples: 12 });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 12 });
      const mat = new THREE.RawShaderMaterial({
        defines: { TONE_FN: (TONE[this._tone] || TONE.doux)[1] },
        uniforms: THREE.UniformsUtils.clone(COMPOSITE.uniforms),
        vertexShader: COMPOSITE.vertexShader,
        fragmentShader: COMPOSITE.fragmentShader,
        glslVersion: THREE.GLSL3,
        // Écrit la profondeur de la scène (toujours) : les surimpressions s'y masquent.
        depthTest: true,
        depthFunc: THREE.AlwaysDepth,
        depthWrite: true,
        blending: THREE.NoBlending,
      });
      mat.uniforms.tColor.value = rt.texture;
      mat.uniforms.tDepth.value = depthTexture;
      mat.uniforms.tAO.value = gtao.gtaoMap;
      mat.uniforms.tBruit.value = surfaceTexture();
      mat.uniforms.edgeColor.value.setHex(this.theme?.edge ?? 0x16181b);
      this.post = { rt, gtao, quad: new FullScreenQuad(mat), w, h, aw, ah };
    } else if (this.post.w !== w || this.post.h !== h || this.post.aw !== aw) {
      this.post.rt.setSize(w, h);
      this.post.gtao.setSize(aw, ah);
      Object.assign(this.post, { w, h, aw, ah });
    }
    return this.post;
  }

  _render(useAO) {
    const r = this.renderer;
    // Contre-jour : derrière le modèle, bas et décalé sur le côté (son reflet
    // sur les faces horizontales ne revient pas vers l'œil).
    const t = this.controls.target;
    const d = this.camera.position.clone().sub(t);
    const dist = d.length();
    const h = new THREE.Vector3(d.x, 0, d.z);
    if (h.lengthSq() < 1e-8) h.set(0, 0, 1);
    h.normalize();
    const side = new THREE.Vector3(-h.z, 0, h.x);
    this.rim.position.copy(t).addScaledVector(h, -dist).addScaledVector(side, dist * 0.6).addScaledVector(this.camera.up, dist * 0.3);
    this.rim.target.position.copy(t);
    this.rim.target.updateMatrixWorld();
    this._placeLights(THREE.MathUtils.radToDeg(Math.atan2(h.z, h.x)));
    if (this.quality.post) {
      const p = this._ensurePost();
      const u = p.quad.material.uniforms;
      u.toneMappingExposure.value = r.toneMappingExposure;
      u.aoStrength.value = useAO ? 0.85 : 0;
      u.crasse.value = useAO ? 0.65 * THREE.MathUtils.smoothstep(this._rig?.rad ?? 1, 0.4, 2.5) : 0; // machine : oui ; clé, outil : à peine
      u.versMonde.value.copy(this.camera.matrixWorld).multiply(this.camera.projectionMatrixInverse);
      u.edgeStrength.value = this.edgesVisible ? 0.85 : 0;
      u.cameraNear.value = this.camera.near;
      u.cameraFar.value = this.camera.far;
      u.texel.value.set(1 / p.w, 1 / p.h);
      r.setRenderTarget(p.rt);
      r.render(this.scene, this.camera);
      if (useAO) {
        // Creux fins seulement : 1,5 à 8 cm selon le zoom, jamais une ombre.
        const rad = THREE.MathUtils.clamp(dist * 0.012, 0.015, 0.08);
        p.gtao.updateGtaoMaterial({ radius: rad, thickness: rad });
        p.gtao.render(r, null, p.rt);
      }
      r.setRenderTarget(null);
      p.quad.render(r);
    } else {
      r.setRenderTarget(null);
      r.render(this.scene, this.camera);
    }
    // Seule pièce en vraies couleurs (isolée, ou coupée parmi les fantômes) : elle se désigne d'elle-même, sans contour.
    const sel = this.selectedObjs, seule = sel.length > 0 && (this.isolate || (this.section.on && this.section.scope === 'selection'));
    this.contour.dessiner(r, this.scene, this.camera, {
      choisies: seule ? [] : sel, survolees: this.hoverObjs.filter((o) => !sel.includes(o)),
      coupe: this.section.on, profondeur: this.quality.post ? this.post.rt.depthTexture : null,
    });
    if (this.planeHelper.visible) {
      r.autoClear = false;
      r.render(this.overlay, this.camera);
      r.autoClear = true;
    }
    // Toujours rendue : sans les repères, elle porte encore les pastilles des fonctions.
    this.labelRenderer.render(this.scene, this.camera);
  }

  /** Dégradation progressive si les images en mouvement sont trop lentes. */
  _measure(now, moving) {
    const pf = this._perf;
    if (!moving) { pf.last = 0; return; }
    if (pf.last) {
      const dt = now - pf.last;
      // Au-delà d'une seconde : pause (onglet masqué), pas une image lente.
      if (dt < 1000) { pf.dts.push(dt); pf.sum += dt; }
    }
    pf.last = now;
    // 30 images, ou au moins 8 images sur 1,5 s : une machine très lente
    // (images de plusieurs centaines de ms) se dégrade aussi.
    if (pf.dts.length < 30 && (pf.dts.length < 8 || pf.sum < 1500)) return;
    // Médiane : insensible aux à-coups ponctuels (compilation de shaders).
    const med = pf.dts.sort((a, b) => a - b)[pf.dts.length >> 1];
    pf.dts = [];
    pf.sum = 0;
    const q = this.quality;
    if (med <= 40) return;
    if (q.ao && q.motionAO) q.motionAO = false; // AO seulement sur l'image fixe
    else if (q.dpr > 1) {
      q.dpr = 1;
      this.renderer.setPixelRatio(1);
      this.resize();
    } else if (q.post) {
      // Dernier recours : rendu direct à l'écran (contours en traits seulement, sans AO).
      q.post = false;
      q.ao = false;
      this._lowFrame = false;
      if (this.post) {
        this.post.rt.dispose(); this.post.gtao.dispose(); this.post.quad.dispose();
        this.post = null;
      }
    }
  }

  // ------------------------------------------------------------ thème

  _watchTheme() {
    this._applyTheme();
    const again = () => { this._applyTheme(); this.invalidate(); };
    window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', again);
    this._themeObserver = new MutationObserver(again);
    this._themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  /** Grille, contours et contre-jour selon le fond CSS (clair ou sombre). */
  _applyTheme() {
    const css = getComputedStyle(this.container);
    const v = (css.getPropertyValue('--stage-b') || css.getPropertyValue('--bg')).trim();
    let lum = 1;
    if (v) {
      try {
        const c = new THREE.Color().setStyle(v);
        lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
      } catch { /* couleur non lisible : thème clair */ }
    }
    const dark = lum < 0.35;
    // Fond sombre, gris studio moyen ou clair : grille, contours et lumières adaptés.
    this.theme = lum < 0.06
      ? { dark, grid: 0x9fb0c2, gridOpacity: 0.22, edge: 0x0b0c0e, rim: 1.3, fill: 0.55, exposure: 1.1 }
      : dark
        ? { dark, grid: 0xdfe5eb, gridOpacity: 0.3, edge: 0x111316, rim: 1.05, fill: 0.48, exposure: 1.05 }
        : { dark, grid: 0x7f8b98, gridOpacity: 0.42, edge: 0x16181b, rim: 0.8, fill: 0.4, exposure: 1 };
    this.grid.material.uniforms.uColor.value.setHex(this.theme.grid);
    this.grid.material.uniforms.uOpacity.value = this.theme.gridOpacity;
    // Fond sombre : contre-jour et débouchage renforcés, pièces noires lisibles.
    this.rim.intensity = this.theme.rim;
    this.fill.intensity = this.theme.fill;
    this.setLook({ exposure: this.theme.exposure });
    setEdgeColor(this.theme.edge);
    this.post?.quad.material.uniforms.edgeColor.value.setHex(this.theme.edge);
  }

  // ------------------------------------------------------------- divers

  resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
    // Très petite scène (téléphone à l'horizontale entre les deux panneaux) : légendes compactes.
    this.labelRenderer.domElement.classList.toggle('compact', w < 360 || h < 400);
    this._cullDirty = true;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // Modèle cadré pendant que la scène était masquée (onglet Pièces sur téléphone) : recadrer.
    if (this._frameBlind && this.container.clientHeight) this.frame({ box: this._cadrage?.vue?.box, instant: true });
    this.invalidate();
  }

  _tick(now) {
    let exploding = false;
    if (this.tweens.length) {
      this.tweens = this.tweens.filter((tw) => {
        const k = RM?.matches ? 1 : Math.min(1, (now - tw.start) / tw.dur);
        if (tw.kind === 'explode') {
          tw.node.userData.explodeT = tw.from + (tw.to - tw.from) * ease(k);
          exploding = true;
        } else tw.step(k);
        return k < 1;
      });
      if (exploding) {
        this._applyAll();
        this._refreshLabels();
        // Le plan suit la pièce coupée une fois l'animation terminée.
        if (this.section.on && !this.tweens.some((tw) => tw.kind === 'explode')) this._updatePlane();
      }
    }
    const camMoved = this.controls.update();
    if (this._edgeQueue.length) this._edgeStep(8);
    this.camera.updateMatrixWorld();
    const camChanged = camMoved || !sameMatrix(this._lastCam, this.camera.matrixWorld) || !sameMatrix(this._lastProj, this.camera.projectionMatrix);
    const moving = camChanged || exploding || this.tweens.length > 0;
    if (moving) {
      this._cullDirty = true;
      // Les pièces bougent : le masquage calculé à l'arrêt ne vaut plus.
      if ((exploding || this.section.on) && this.labels.some((l) => l.culled)) {
        this.labels.forEach((l) => { l.culled = false; });
        this._refreshLabels();
      }
    } else if (this._cullDirty && this.model) this._cullLabels();
    const still = !moving && this._lowFrame;
    if (!moving && !still && !this._dirty) { this._perf.last = 0; return; }
    const useAO = this.quality.ao && (!moving || this.quality.motionAO);
    this._render(useAO);
    this._lowFrame = this.quality.ao && !useAO;
    this._dirty = false;
    this._lastCam.copy(this.camera.matrixWorld);
    this._lastProj.copy(this.camera.projectionMatrix);
    this._measure(now, moving);
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    window.removeEventListener('pieces3d:redessiner', this._redraw);
    this._themeObserver?.disconnect();
    if (this.model) { this._clearEdges(); disposeObject(this.model.root); }
    if (this.post) { this.post.rt.dispose(); this.post.gtao.dispose(); this.post.quad.dispose(); }
    this.contour.dispose();
    this.overlay.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this._attendreRetour = () => {}; // contexte rendu exprès, juste après : rien à attendre
    this.renderer.forceContextLoss(); // rend le contexte WebGL tout de suite (le navigateur en limite le nombre)
    this._finPerte();
    this.container.innerHTML = '';
  }
}
