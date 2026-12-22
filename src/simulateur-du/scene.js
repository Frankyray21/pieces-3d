// Scène du simulateur : la même galerie de mine que le jeu du chantier Cubex et la visite du plancher DD (roc en
// blocs d'après les photos, treillis soudé drapé, boulons à plaque), sol de forage ITH (roc fracassé, boue grise,
// flaques, trous déjà forés marqués d'un cône posé à l'envers, à ras du sol), conduite de ventilation, lampes de
// galerie et projecteurs DEL qui portent ombre. Caméra orbitale gardée dans la galerie.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { QUALITE } from './qualite.js';
import { construitGalerie } from './decor/galerie.js';
import { construitSol } from './decor/sol.js';
import { creerConeInverse } from './decor/cones.js';
import { poserCuttings } from './decor/cuttings.js';

// Galerie le long de X, sol à y = 0, largeur 5,6 m. Le toit naturel monte à 4,35 m à la clef (au moins 4,27 m au
// passage du mât) ; au poste de forage, il est calé à 4,0 m sur l'appui de chaque élinde supérieure, droite et gauche
// (la DU311 dressée fait 3,95 m : chaque élinde touche le toit vers 0,45 m de sortie). Les mouvements du mât, de la
// tête de rotation et du porteur sont contrôlés sur ce toit maillé (decor.hauteurToit, pilote.gardeToit), avec une
// garde de 2 cm (estimée) ; seule une élinde supérieure calée au toit par son vérin y appuie. Tête de rotation posée
// sur le marteau, le haut du mât (boucle de boyaux comprise) monte au plus à 4,03 m vers 20° pendant le relevage avec
// l'avance à 0,3 m, à 3,52 m avec l'avance sortie à fond : il passe sous la voûte, et à 7 cm au moins du toit calé.
// Tête en haut et avance rentrée, il toucherait le roc : la remontée de la tête y est refusée, sortir l'avance d'abord.
export const GALERIE = { x0: -22, x1: 22, demiLargeur: 2.8, toit: 4.0 };
export const PROFIL = { W: GALERIE.demiLargeur, Ybas: -0.3, Yepaule: 3.35, Yclef: 4.35, x0: GALERIE.x0, x1: GALERIE.x1, e: 2.6 };
/** Section de la galerie, voûte et épaules relevées de releve (m). */
export const profilReleve = (releve) => ({ ...PROFIL, Yepaule: PROFIL.Yepaule + releve, Yclef: PROFIL.Yclef + releve });

// Qualité (qualite.js) : décor allégé aux niveaux moyen et bas (moins d'éclats, galerie plus grossière, une seule
// ombre) ; niveau choisi au chargement, forçable par ?qualite=haute|moyenne|basse (mobile : moyenne).
const params = new URLSearchParams(location.search);
export const MOBILE = QUALITE.R.mobile;
const DEG = Math.PI / 180;
// gaine de ventilation : axe à z = −2,0, rayon de la toile ≈ 0,48 m ; la caméra en reste à 0,75 m au moins
const GAINE = { z: -2.0, garde: 0.75 };
// reflets des métaux : intensité de l’environnement capturé au poste de forage (voir capturerEnvironnement), réglée
// par captures pour garder la luminance de l’ancien environnement de studio (vues Ensemble, Mât, Opérateur : ±2 %)
const ENV_INTENSITE = 2.4;

/** Marquage du trou à forer : anneau de peinture orange au sol (repère de l'arpenteur). */
export function creerMarque() {
  const g = new THREE.Group();
  g.name = 'marque du trou';
  const peinture = new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0x7a2a00, emissiveIntensity: 0.25, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  const anneau = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 40), peinture);
  anneau.rotation.x = -Math.PI / 2;
  anneau.position.y = 0.006;
  const croix = [0, Math.PI / 2].map((a) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.04), peinture); b.rotation.set(-Math.PI / 2, 0, a); b.position.y = 0.007; return b; });
  g.add(anneau, ...croix);
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}

export function creerScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: QUALITE.R.aa, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('capture') });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITE.R.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  // ombres des projecteurs DEL : recalculées seulement quand quelque chose bouge (voir ombres())
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050506);
  scene.fog = new THREE.FogExp2(0x07080a, 0.03);
  // reflets faibles pour les métaux (sans environnement, une pièce métallique sort noire) ; sous terre, presque
  // toute la lumière vient des lampes. L'environnement est l'éclairage réel du poste de forage, capturé une fois le
  // décor construit (capturerEnvironnement) ; à défaut, celui d'un studio, très atténué.
  let env = null, capture = null;
  const poserEnvironnement = (rt, intensite) => {
    env?.dispose();
    env = rt;
    scene.environment = rt.texture;
    scene.environmentIntensity = intensite;
  };
  function environnementStudio() {
    const pm = new THREE.PMREMGenerator(renderer), salle = new RoomEnvironment();
    poserEnvironnement(pm.fromScene(salle, 0.04), 0.16);
    pm.dispose();
    salle.dispose();
  }
  /**
   * Capture l'éclairage de la galerie au point position (cube de 128 px, filtré par PMREM) : les objets de cacher
   * (machine, travailleurs, lampe frontale) sont cachés le temps de la capture, leurs lumières à intensité nulle
   * (le nombre de lumières ne change pas : aucun programme recompilé). Sans argument : même capture qu'avant (retour
   * du contexte WebGL).
   */
  function capturerEnvironnement(position = capture?.position, cacher = capture?.cacher || []) {
    if (!position) return;
    capture = { position: position.clone(), cacher };
    const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.1, 80, cube);
    cam.position.copy(position);
    const caches = [], eteintes = [];
    for (const o of cacher) {
      o?.traverse((x) => {
        if (x.isMesh && x.visible) { x.visible = false; caches.push(x); }
        if (x.isLight && x.intensity) { eteintes.push([x, x.intensity]); x.intensity = 0; }
      });
    }
    renderer.shadowMap.needsUpdate = true;
    try { cam.update(renderer, scene); } finally {
      for (const x of caches) x.visible = true;
      for (const [x, i] of eteintes) x.intensity = i;
    }
    const pm = new THREE.PMREMGenerator(renderer);
    poserEnvironnement(pm.fromCubemap(cube.texture), ENV_INTENSITE);
    pm.dispose();
    cube.dispose();
    renderer.shadowMap.needsUpdate = true;
  }
  scene.add(new THREE.HemisphereLight(0x8890a0, 0x201a14, 0.22));

  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 120);
  camera.position.set(-2, 2.2, 7);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 1.2;
  controls.maxDistance = 22;
  controls.target.set(0, 1.4, 0);

  /**
   * Réglage des commandes de la caméra. 'tete' : vue Opérateur, le foreur reste à la télécommande et tourne seulement
   * la tête (cible à 2 cm devant l'œil, ni zoom ni panoramique, glissé inversé comme une vue panoramique, regard
   * borné de 30° vers le bas à 20° vers le haut) ; 'orbite' : autres vues, 1,2 à 22 m, zoom ; 'anim' : pendant un
   * passage d'une vue à l'autre (aucune borne de distance, la caméra suit l'animation).
   */
  function regime(nom) {
    const tete = nom === 'tete', anim = nom === 'anim';
    controls.enableZoom = !tete;
    controls.enablePan = !tete;
    controls.rotateSpeed = tete ? -0.3 : 1;
    controls.minDistance = tete ? 0.02 : anim ? 0 : 1.2;
    controls.maxDistance = tete ? 0.02 : anim ? Infinity : 22;
    controls.minPolarAngle = tete ? 60 * DEG : 0;
    controls.maxPolarAngle = tete ? 110 * DEG : Math.PI * 0.49;
  }

  let decor = null;
  const _g = new THREE.Vector2();
  // Caméra gardée dans la galerie : sous le toit (treillis), au-dessus du sol, à distance des parois et de la gaine
  // de ventilation (jamais dans sa toile).
  const garder = () => {
    const G = GALERIE, p = camera.position;
    p.x = Math.min(G.x1 - 0.8, Math.max(G.x0 + 0.8, p.x));
    p.z = Math.min(G.demiLargeur - 0.45, Math.max(-G.demiLargeur + 0.45, p.z));
    const haut = decor ? decor.hauteurToit(p.x, p.z) - 0.25 : G.toit - 0.25;
    const bas = decor ? decor.hauteurSol(p.x, p.z) + 0.3 : 0.3;
    p.y = Math.min(haut, Math.max(bas, p.y));
    const yc = decor?.axeGaine?.(p.x);
    if (yc != null) {
      _g.set(p.z - GAINE.z, p.y - yc);
      const d = _g.length();
      if (d < GAINE.garde) {
        if (d < 1e-6) _g.set(1, 0); else _g.divideScalar(d);
        p.z = GAINE.z + _g.x * GAINE.garde;
        p.y = Math.max(bas, yc + _g.y * GAINE.garde);
      }
    }
  };

  // Ombres : une mise à jour demandée est faite au plus tous les 33 ms (120 ms sur téléphone) ; avant() dit si
  // l'image qui suit recalcule les ombres (elle est alors à dessiner).
  let ombreDemandee = true, ombreT = 0;
  const ombres = {
    demander() { ombreDemandee = true; },
    avant(now) {
      if (ombreDemandee && now - ombreT >= (MOBILE ? 120 : 33)) { renderer.shadowMap.needsUpdate = true; ombreDemandee = false; ombreT = now; return true; }
      return false;
    },
    enAttente: () => ombreDemandee,
  };

  // Contexte WebGL perdu (pilote graphique réinitialisé, mémoire du téléphone) : three.js le reprend seul au retour ;
  // l'environnement capturé et les cartes d'ombre, rendus dans des textures, sont alors refaits.
  const contexte = { perte: () => {}, retour: () => {} };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); contexte.perte(); });
  canvas.addEventListener('webglcontextrestored', () => {
    try { if (capture) capturerEnvironnement(); else if (env) environnementStudio(); } catch (e) { console.warn('environnement', e); }
    renderer.shadowMap.needsUpdate = true;
    ombres.demander();
    contexte.retour();
  });

  let dims = '';
  function taille() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    const d = `${w}x${h}x${renderer.getPixelRatio()}`;
    if (d === dims) return false;
    dims = d;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    return true;
  }
  // Tampon redimensionné (vidé par le navigateur) : redessiné aussitôt, une fois la boucle de rendu partie, et une
  // image demandée (sc.surTaille) ; même si les proportions ne changent pas, la caméra ne bouge pas et rien d'autre
  // ne ferait redessiner avant l'image de garde.
  const redessiner = () => {
    if (!taille()) return;
    if (renderer.info.render.frame > 0) renderer.render(scene, camera);
    sc.surTaille();
  };
  window.addEventListener('resize', redessiner);
  // Le canevas change aussi de taille sans événement resize de la fenêtre : console repliée ou dépliée, console
  // de hauteur automatique sur téléphone. Le tampon de rendu et l'aspect de la caméra suivent sa taille réelle
  // (sinon l'image est étirée) ; l'image est redessinée aussitôt, une fois la boucle de rendu partie, pour ne
  // jamais montrer un tampon vide.
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(redessiner).observe(canvas);
  }
  taille();

  /**
   * Construit le décor autour du poste de forage. cible : marque du trou à forer { x, z } ; collets : trous déjà
   * forés [{ x, z }] ; postes : lieux piétinés [[x, z], [x, z]] ; urlModeles : dossier des modèles (gaine, cuttings) ;
   * eviter : lieux sans roche [{ x, z, r }] (travailleurs) ; calages : zones du toit amenées à une hauteur donnée
   * sous l'appui des élindes supérieures [{ x0, x1, z0, z1, y, fondu }] (par défaut, celles de la DU311 ci-dessous) ;
   * releve : voûte et épaules relevées d'autant (m), pour un mât qui se dresse plus haut (t/poste-t.js).
   */
  async function construireDecor({ cible, collets = [], postes, urlModeles, eviter = [], calages = null, releve = 0, progres = () => {} }) {
    // toit calé sur l'appui de l'élinde supérieure droite (au-dessus et en arrière de l'axe de forage, côté cabine)
    const calage = { x0: cible.x - 0.68, x1: cible.x + 0.1, z0: cible.z - 0.25, z1: cible.z + 0.95, y: GALERIE.toit, fondu: 0.3 };
    // et sur l'appui de l'élinde supérieure gauche (côté carrousel, 1,34 m plus à gauche et 0,15 m plus en arrière) :
    // le toit naturel y est vers 4,39 m, hors de portée de sa course (sommet du patin à 4,17 m au plus). Zone élargie
    // de 7 cm vers l'arrière : départ sur la marque à ±15 cm près, mât dressé à 1,5° près. Côté paroi, elle s'arrête à
    // 0,43 m du patin (glissement du mât de 30 cm compris), mais son fondu et le lissage du treillis atteignent l'axe
    // de la gaine de ventilation (z = -2,0) : le tronçon de gaine qui passe au-dessus (x de 2,3 à 8,3 m), posé sous le
    // point le plus bas du toit sur sa longueur, descend de 5 mm (galerie au pas de 8 cm) ou de 4,2 cm (pas de 10 cm,
    // téléphone et tablette) ; les autres tronçons ne bougent pas (mesures avec et sans ce calage).
    const calageG = { x0: cible.x - 0.9, x1: cible.x - 0.05, z0: cible.z - 1.6, z1: cible.z - 0.75, y: GALERIE.toit, fondu: 0.3 };
    const gal = construitGalerie({ pas: MOBILE ? 0.1 : 0.08, PROFIL: profilReleve(releve), toitMin: 0, calages: calages || [calage, calageG] });
    scene.add(gal.groupe);
    progres(0.35);
    await new Promise((r) => setTimeout(r, 0));
    const sol = construitSol({ x0: PROFIL.x0, x1: PROFIL.x1, W: PROFIL.W, collets, actif: cible, bottes: postes, pas: MOBILE ? 0.1 : 0.08, mobile: MOBILE, k: 2.4 });
    scene.add(sol.groupe);
    // tablette et téléphone : une octave de bruit en moins dans les shaders du sol et de la roche (coût par pixel)
    if (MOBILE) for (const m of [gal.roc?.material, sol.sol?.material]) if (m?.isMaterial) { m.defines = { ...m.defines, OCT_DECOR: 3 }; m.needsUpdate = true; }
    progres(0.6);
    // cônes posés à l'envers dans les trous déjà forés, dessus de la base à ras du sol
    collets.forEach((c, i) => {
      const k = creerConeInverse(0.35 + i * 0.7);
      k.position.set(c.x, sol.hauteurSol(c.x, c.z) + 0.004, c.z);
      scene.add(k);
    });

    // cuttings du forage ITH autour des trous forés et quelques roches détachées au pied des parois et aux fronts
    // (modèles Blender, decor/cuttings.js)
    try {
      await poserCuttings({
        scene, url: urlModeles, collets, hauteurSol: sol.hauteurSol, uniforms: sol.uniforms, W: PROFIL.W, x0: PROFIL.x0, x1: PROFIL.x1, mobile: MOBILE,
        eviter: [{ x: cible.x, z: cible.z, r: 2.2 }, ...postes.map(([x, z]) => ({ x, z, r: 0.9 })), ...eviter],
      });
    } catch (e) { console.warn('cuttings', e); }
    // lampes de galerie : globes chauds au toit, une lumière ponctuelle chacune (téléphone : près du poste seulement) ;
    // chaque douille pend au treillis par son câble (du haut de la douille au treillis, à la hauteur réelle du toit au
    // droit du globe). Fondus par matériau : les globes d'un côté, douilles et câbles de l'autre (deux appels de dessin).
    const globe = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 2.2 });
    const douille = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6, metalness: 0.3 });
    const geoGlobe = new THREE.SphereGeometry(0.06, 12, 8), geoDouille = new THREE.CylinderGeometry(0.035, 0.03, 0.09, 10);
    const lampes = { globe: [], douille: [] };
    for (let x = PROFIL.x0 + 3; x < PROFIL.x1; x += 8) {
      const zl = -0.9, toit = gal.hauteurToit(x, zl), y = toit - 0.3;
      lampes.globe.push(geoGlobe.clone().translate(x, y, zl));
      lampes.douille.push(geoDouille.clone().translate(x, y + 0.08, zl));
      const haut = y + 0.08 + 0.045, cable = toit + 0.02 - haut;
      lampes.douille.push(new THREE.CylinderGeometry(0.003, 0.003, cable, 6).translate(x, haut + cable / 2, zl));
      if (!MOBILE || Math.abs(x - cible.x) < 10) {
        const l = new THREE.PointLight(0xffd6aa, 10, 12, 2); l.position.set(x, y - 0.1, zl); scene.add(l);
      }
    }
    for (const [cle, mat] of [['globe', globe], ['douille', douille]]) {
      const m = new THREE.Mesh(mergeGeometries(lampes[cle].map((g) => g.toNonIndexed())), mat);
      m.name = `lampes de galerie (${cle})`;
      scene.add(m);
    }
    // projecteurs DEL fixés au toit : poste de forage, poste de l'opérateur, aire d'attente de la foreuse
    const matBoite = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6, metalness: 0.4 }), matVerre = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const projecteurs = [
      { x: cible.x + 2.3, z: -1.7, vise: [cible.x - 1.2, 0, cible.z], int: 90, ombre: true },
      { x: cible.x + 6.2, z: 1.3, vise: [cible.x + 2.2, 0, 0], int: 70, ombre: !MOBILE },
      { x: cible.x - 9.5, z: -1.3, vise: [cible.x - 13.5, 0, 0.3], int: 60, ombre: false },
    ];
    for (const p of projecteurs) {
      const y = gal.hauteurToit(p.x, p.z) - 0.16;
      const s = new THREE.SpotLight(0xeef2ff, p.int, 26, 58 * Math.PI / 180, 0.55, 2);
      s.position.set(p.x, y, p.z); s.target.position.set(...p.vise);
      if (p.ombre) { s.castShadow = true; s.shadow.mapSize.set(QUALITE.R.carteOmbre, QUALITE.R.carteOmbre); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.camera.near = 0.3; }
      scene.add(s, s.target);
      const boite = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.34), matBoite); boite.position.set(p.x, y + 0.12, p.z);
      boite.lookAt(p.vise[0], y + 0.12, p.vise[2]);
      const verre = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), matVerre); verre.position.set(p.x, y + 0.015, p.z); verre.rotation.x = Math.PI / 2;
      scene.add(boite, verre);
    }

    // conduite de ventilation souple suspendue au toit, côté gauche (tronçons de 6 m, même modèle que le jeu Cubex)
    const troncons = [];
    const gaines = [];   // boîte de chaque tronçon (monde) : ce qui bouge dans la galerie ne doit pas la traverser
    try {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const ga = await loader.loadAsync(`${urlModeles}${MOBILE ? 'gaine.glb' : 'gaine_hd.glb'}`);
      const zG = GAINE.z;
      ga.scene.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      for (let x = PROFIL.x0 + 0.3; x < PROFIL.x1 - 6; x += 6) {
        // dessus du tronçon au point le plus bas du toit sur sa longueur (relevé tous les 10 cm)
        let ymin = 9; for (let k = 0; k <= 60; k++) ymin = Math.min(ymin, gal.hauteurToit(x + k * 0.1, zG));
        const o = ga.scene.clone(); o.position.set(x, ymin - 0.89, zG); scene.add(o);
        troncons.push({ x0: x, x1: x + 6, yc: ymin - 0.92 });
        gaines.push(new THREE.Box3().setFromObject(o));
      }
    } catch (e) { console.warn('gaine de ventilation', e); }
    progres(0.75);

    // hauteur de l'axe de la gaine au droit de x (garder), ou null hors des tronçons
    const axeGaine = (x) => troncons.find((t) => x >= t.x0 - 0.5 && x < t.x1 + 0.5)?.yc ?? null;
    decor = { galerie: gal, sol, hauteurToit: gal.hauteurToit, hauteurSol: sol.hauteurSol, uniforms: sol.uniforms, axeGaine, gaines };
    return decor;
  }

  const sc = {
    renderer, scene, camera, controls, garder, taille, ombres, construireDecor, decor: () => decor, regime,
    capturerEnvironnement, environnementStudio, contexte,
    /** Appelé quand le tampon de rendu change de taille (main.js : image à refaire). */
    surTaille: () => {},
  };
  return sc;
}
