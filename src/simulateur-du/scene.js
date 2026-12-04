// Scène du simulateur : la même galerie de mine que le jeu du chantier Cubex et la visite du plancher DD (roc en
// blocs d'après les photos, treillis soudé drapé, boulons à plaque), sol de forage ITH (roc fracassé, boue grise,
// flaques, trous déjà forés marqués d'un cône posé à l'envers, à ras du sol), conduite de ventilation, lampes de
// galerie et projecteurs DEL qui portent ombre. Caméra orbitale gardée dans la galerie.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { construitGalerie } from './decor/galerie.js';
import { construitSol } from './decor/sol.js';
import { creerConeInverse } from './decor/cones.js';

// Galerie le long de X, sol à y = 0, largeur 5,6 m. Le toit naturel monte à 4,35 m à la clef (au moins 4,27 m au
// passage du mât) ; au poste de forage, il est calé à 4,0 m sur l'appui de chaque élinde supérieure, droite et gauche
// (la DU311 dressée fait 3,95 m : chaque élinde touche le toit vers 0,45 m de sortie). Les mouvements du mât, de la
// tête de rotation et du porteur sont contrôlés sur ce toit maillé (decor.hauteurToit, pilote.gardeToit), avec une
// garde de 2 cm (estimée) ; seule une élinde supérieure calée au toit par son vérin y appuie. Tête de rotation posée
// sur le marteau, le haut du mât (boucle de boyaux comprise) monte au plus à 4,03 m vers 20° pendant le relevage avec
// l'avance à 0,3 m, à 3,52 m avec l'avance sortie à fond : il passe sous la voûte, et à 7 cm au moins du toit calé.
// Tête en haut et avance rentrée, il toucherait le roc : la remontée de la tête y est refusée, sortir l'avance d'abord.
export const GALERIE = { x0: -22, x1: 22, demiLargeur: 2.8, toit: 4.0 };
const PROFIL = { W: GALERIE.demiLargeur, Ybas: -0.3, Yepaule: 3.35, Yclef: 4.35, x0: GALERIE.x0, x1: GALERIE.x1, e: 2.6 };

// Qualité : « mobile » sur écran tactile ou téléphone (moins d'éclats, galerie plus grossière, une seule ombre),
// forçable par ?qualite=mobile|haute.
const params = new URLSearchParams(location.search);
export const MOBILE = params.has('qualite') ? params.get('qualite') === 'mobile'
  : (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));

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
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('capture') });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 1.75));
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
  // toute la lumière vient des lampes
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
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

  let decor = null;
  // Caméra gardée dans la galerie : sous le toit (treillis), au-dessus du sol, à distance des parois.
  const garder = () => {
    const G = GALERIE, p = camera.position;
    p.x = Math.min(G.x1 - 0.8, Math.max(G.x0 + 0.8, p.x));
    p.z = Math.min(G.demiLargeur - 0.45, Math.max(-G.demiLargeur + 0.45, p.z));
    const haut = decor ? decor.hauteurToit(p.x, p.z) - 0.25 : G.toit - 0.25;
    const bas = decor ? decor.hauteurSol(p.x, p.z) + 0.3 : 0.3;
    p.y = Math.min(haut, Math.max(bas, p.y));
  };

  // Ombres : une mise à jour demandée est faite au plus tous les 33 ms (120 ms sur téléphone).
  let ombreDemandee = true, ombreT = 0;
  const ombres = {
    demander() { ombreDemandee = true; },
    avant(now) {
      if (ombreDemandee && now - ombreT >= (MOBILE ? 120 : 33)) { renderer.shadowMap.needsUpdate = true; ombreDemandee = false; ombreT = now; }
    },
  };

  function taille() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', taille);
  taille();

  /**
   * Construit le décor autour du poste de forage. cible : marque du trou à forer { x, z } ; collets : trous déjà
   * forés [{ x, z }] ; postes : lieux piétinés [[x, z], [x, z]] ; urlModeles : dossier des modèles (gaine).
   */
  async function construireDecor({ cible, collets = [], postes, urlModeles, progres = () => {} }) {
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
    const gal = construitGalerie({ pas: MOBILE ? 0.1 : 0.08, PROFIL, toitMin: 0, calages: [calage, calageG] });
    scene.add(gal.groupe);
    progres(0.35);
    await new Promise((r) => setTimeout(r, 0));
    const sol = construitSol({ x0: PROFIL.x0, x1: PROFIL.x1, W: PROFIL.W, collets, actif: cible, bottes: postes, pas: MOBILE ? 0.1 : 0.08, mobile: MOBILE, k: 2.4 });
    scene.add(sol.groupe);
    progres(0.6);
    // cônes posés à l'envers dans les trous déjà forés, dessus de la base à ras du sol
    collets.forEach((c, i) => {
      const k = creerConeInverse(0.35 + i * 0.7);
      k.position.set(c.x, sol.hauteurSol(c.x, c.z) + 0.004, c.z);
      scene.add(k);
    });

    // lampes de galerie : globes chauds au toit, une lumière ponctuelle chacune (téléphone : près du poste seulement)
    const globe = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 2.2 });
    const douille = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6, metalness: 0.3 });
    const geoGlobe = new THREE.SphereGeometry(0.06, 12, 8), geoDouille = new THREE.CylinderGeometry(0.035, 0.03, 0.09, 10);
    for (let x = PROFIL.x0 + 3; x < PROFIL.x1; x += 8) {
      const zl = -0.9, y = gal.hauteurToit(x, zl) - 0.3;
      const g = new THREE.Mesh(geoGlobe, globe); g.position.set(x, y, zl);
      const d = new THREE.Mesh(geoDouille, douille); d.position.set(x, y + 0.08, zl);
      scene.add(g, d);
      if (!MOBILE || Math.abs(x - cible.x) < 10) {
        const l = new THREE.PointLight(0xffd6aa, 10, 12, 2); l.position.set(x, y - 0.1, zl); scene.add(l);
      }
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
      if (p.ombre) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.camera.near = 0.3; }
      scene.add(s, s.target);
      const boite = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.34), matBoite); boite.position.set(p.x, y + 0.12, p.z);
      boite.lookAt(p.vise[0], y + 0.12, p.vise[2]);
      const verre = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), matVerre); verre.position.set(p.x, y + 0.015, p.z); verre.rotation.x = Math.PI / 2;
      scene.add(boite, verre);
    }

    // conduite de ventilation souple suspendue au toit, côté gauche (tronçons de 6 m, même modèle que le jeu Cubex)
    try {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const ga = await loader.loadAsync(`${urlModeles}${MOBILE ? 'gaine.glb' : 'gaine_hd.glb'}`);
      const zG = -2.0;
      ga.scene.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      for (let x = PROFIL.x0 + 0.3; x < PROFIL.x1 - 6; x += 6) {
        // dessus du tronçon au point le plus bas du toit sur sa longueur (relevé tous les 10 cm)
        let ymin = 9; for (let k = 0; k <= 60; k++) ymin = Math.min(ymin, gal.hauteurToit(x + k * 0.1, zG));
        const o = ga.scene.clone(); o.position.set(x, ymin - 0.89, zG); scene.add(o);
      }
    } catch (e) { console.warn('gaine de ventilation', e); }
    progres(0.75);

    decor = { galerie: gal, sol, hauteurToit: gal.hauteurToit, hauteurSol: sol.hauteurSol, uniforms: sol.uniforms };
    return decor;
  }

  return { renderer, scene, camera, controls, garder, taille, ombres, construireDecor, decor: () => decor };
}
