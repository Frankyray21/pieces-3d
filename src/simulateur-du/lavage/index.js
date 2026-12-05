// index.js — lavage au pistolet du simulateur DU : le forage sort ses cuttings au collet, le foreur les chasse au jet.
//
// Sur le terrain, les foreurs arrosent entre chaque tige : ils nettoient la foreuse et facilitent l'élimination du
// matériel de forage (François, 2026-12-04). Ce module relie :
//   - lavage.js    : la simulation (eau peu profonde, gravier arraché, charrié, redéposé, talus), même calcul que le jeu
//                    du chantier Cubex ;
//   - rendu.js     : son affichage (couche de cuttings, eau qui ruisselle, gerbe de forage) ;
//   - jet.js       : le jet du pistolet (filet qui garde la mémoire du geste, gouttes, brume, grains arrachés) ;
//   - empreinte.js : ce que la foreuse occupe au sol et au-dessus, lu sur la carte graphique ;
//   - boyau.js     : le boyau de lavage lové sur son crochet (arrière droit) et le pistolet.
//
// Simulation continue : rien n'apparaît ni ne disparaît pendant un scénario. Toute la roche forée ressort au collet,
// foisonnée ; le jet la déplace, il ne l'efface pas (bilan() : écart nul). Le boyau reste où on le pose. Chaque départ de
// scénario (depart) remet le poste dans un état cohérent, comme le reste du simulateur : cuttings de la dernière tige
// forée au collet, boyau lové.
//
//   const lavage = await creerLavage({ … });   lavage.depart() à chaque départ de scénario ; lavage.pas(dt) à chaque
//   pas de logique (forage) ; lavage.image(dt, now) à chaque image.
import * as THREE from 'three';
import { SimLavage } from './lavage.js';
import { CoucheLavage, GerbeCuttings, MICRO } from './rendu.js';
import { JetLance } from './jet.js';
import { Empreinte, Sonde, COUCHE, marquer, marquerLampes } from './empreinte.js';
import { Boyau, creerPistolet, creerRaccord, R_BOYAU, REPERES } from './boyau.js';
import { casesDuTriangle, fermePoches } from './grille.js';
import { deposeForage, volumeFore, tirage } from './forage.js';
import { tx } from './textes.js';
import { en } from '../i18n.js';
import { MARTEAU, ROP, TIGE } from '../train.js';
import { materiauReliefFin } from '../decor/sol.js';
import './lavage.css';

const DT = 1 / 60;
const DEBIT = 0.001;           // m³/s au pistolet (1 L/s ; estimé : le manuel ne donne pas le débit de la prise de lavage)
const R_JET = 0.08;            // m : demi-largeur de la nappe du jet à l'impact
const PORTEE = 8;              // m : au-delà, le jet retombe
const SEUIL_OBSTACLE = 0.075;  // m : un objet à moins de 7,5 cm du sol barre le passage de l'eau et du gravier
const PRES = 3.2;              // m : distance d'où l'on peut prendre le pistolet
const PRES_CROCHET = 3;        // m : distance du crochet d'où l'on peut relover le boyau
const T_PRISE = 0.35;          // s : le pistolet vient dans la main
const TENDU = 0.03;            // m : boyau tout déroulé et tendu, il retient le foreur dès qu'il lui manque 3 cm
const TENDU_LACHE = 0.35;      // m : au-delà, le pistolet échappe des mains
const PAS_ZONE = { haute: 0.025, moyenne: 0.04, basse: 0.05 };   // côté des cases de la simulation (m)
// corps du rig qui ne changent rien à l'emprise de la machine au sol ni à la place du boyau
const SANS_EMPREINTE = /^(chassis|feed|spin|carousel|clamp|slip|sheave|flywheel|w[FR][LR])$/;

/**
 * Crée le lavage au pistolet. scene, camera, renderer : ceux du simulateur ; hote : élément qui porte la vue 3D (les
 * commandes à l'écran y sont ajoutées) ; machine : racine de la foreuse (repère du châssis arrière) ; rig, train, eris :
 * cinématique, train de tiges et console ; decor : décor de scene.js (sol, galerie, uniforms) ; hSol(x, z) ; cible :
 * trou à forer ; collets : trous déjà forés ; galerie : { x0, x1, demiLargeur } ; solides() : objets posés au sol hors
 * de la machine ; marcheur : marche.js ; rendu : boucle.js (demander) ; toast(texte) ; niveau : niveau de qualité.
 */
export async function creerLavage({
  scene, camera, renderer, hote, machine, rig, train, eris, decor, hSol, cible, collets = [], galerie, solides = () => [], marcheur, rendu,
  toast = () => {}, niveau = 'haute', urlModeles = 'modeles/', rayonTaillant = MARTEAU.bit,
}) {
  const t0 = performance.now();
  const leger = niveau !== 'haute';
  // ------------------------------------------------------------------ textures (rien n'est créé si elles manquent)
  const tl = new THREE.TextureLoader(), ani = Math.min(leger ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  const tex = async (f, srgb) => { const t = await tl.loadAsync(urlModeles + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = ani; return t; };
  const U = decor?.uniforms || {};
  const [cuttingsN, cuttingsR, cuttings] = await Promise.all([
    tex('cuttings_ITH_normale.jpg'), tex('cuttings_ITH_rugosite.jpg'),
    U.uCutAmt?.value > 0 && U.uCuttings?.value?.isTexture ? U.uCuttings.value : tex('cuttings_ITH_couleur.jpg', true),   // la couleur est déjà chargée pour le sol
  ]);

  // ------------------------------------------------------------------ zone simulée : la foreuse en place et son trou
  const pas = PAS_ZONE[niveau] || PAS_ZONE.moyenne, demi = galerie.demiLargeur - 0.1;
  const ZONE = { x0: cible.x - 10.5, x1: cible.x + 4.5, z0: -demi, z1: demi };
  const nx = Math.round((ZONE.x1 - ZONE.x0) / pas), nz = Math.round((ZONE.z1 - ZONE.z0) / pas), nCases = nx * nz;
  // l'eau quitte la zone par ses deux bouts (elle continue dans la galerie) ; les parois la ferment sur les côtés
  const sim = new SimLavage({ nx, nz, pas, x0: ZONE.x0, z0: ZONE.z0, puitsX: true });
  const grille = { x0: ZONE.x0, z0: ZONE.z0, nx, nz, pas };

  // sol dur : le maillage du sol de la galerie, case par case (le plus haut triangle au centre de chaque case)
  const sansSol = new Uint8Array(nCases);
  {
    const b = sim.b.fill(-9), maille = decor?.sol?.sol, P = maille?.geometry?.attributes?.position, I = maille?.geometry?.index;
    if (P?.array && I?.array) {
      maille.updateWorldMatrix(true, false);
      const v = new THREE.Vector3(), W = new Float32Array(P.count * 3), ix = I.array;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(maille.matrixWorld); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
      for (let t = 0; t < ix.length; t += 3) {
        const a = ix[t] * 3, bb = ix[t + 1] * 3, c = ix[t + 2] * 3;
        if (Math.max(W[a], W[bb], W[c]) < ZONE.x0 || Math.min(W[a], W[bb], W[c]) > ZONE.x1 || Math.max(W[a + 2], W[bb + 2], W[c + 2]) < ZONE.z0 || Math.min(W[a + 2], W[bb + 2], W[c + 2]) > ZONE.z1) continue;
        casesDuTriangle(grille, W[a], W[a + 2], W[bb], W[bb + 2], W[c], W[c + 2], (k, w0, w1, w2) => { const y = w0 * W[a + 1] + w1 * W[bb + 1] + w2 * W[c + 1]; if (y > b[k]) b[k] = y; });
      }
    }
    // cases sans sol (bouche des trous déjà forés) : fermées, à la hauteur du sol voisin
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (b[k] < -8) { b[k] = hSol(sim.x(i), sim.z(j)); sansSol[k] = P?.array ? 1 : 0; } }
    if (!P?.array) for (const c of collets) for (let j = sim.j(c.z - 0.13); j <= sim.j(c.z + 0.13); j++) for (let i = sim.i(c.x - 0.13); i <= sim.i(c.x + 0.13); i++) if (sim.dans(i, j) && Math.hypot(sim.x(i) - c.x, sim.z(j) - c.z) < 0.115) sansSol[j * nx + i] = 1;
  }

  // ------------------------------------------------------------------ ce qui est plein : couches de mesure
  const marquerTout = () => {
    marquerLampes(scene);
    let n = marquer(machine);
    for (const o of solides()) n += marquer(o);
    // cônes posés à l'envers dans les trous déjà forés (ajoutés à la scène par scene.js, un par collet)
    for (const o of scene.children) if (collets.some((c) => Math.abs(o.position.x - c.x) < 0.01 && Math.abs(o.position.z - c.z) < 0.01)) n += marquer(o);
    marquer(decor?.galerie?.roc, COUCHE.PAROI);
    return n;
  };
  const pleins = marquerTout();

  // relief fixe : les couronnes de cuttings des trous déjà forés s'ajoutent au sol dur (l'eau les contourne)
  {
    const couronnes = []; scene.traverse((o) => { if (o.name === 'Couronne_Cuttings') couronnes.push(o); });
    let n = 0; for (const c of couronnes) n += marquer(c, COUCHE.RELIEF);
    if (n) {
      const E = new Empreinte(renderer, scene, grille, { yBas: -0.4, yHaut: 0.5, deDessus: true, couche: COUCHE.RELIEF }), h = E.lit(), b = sim.b;
      for (let k = 0; k < nCases; k++) if (h[k] > b[k] + 0.002 && h[k] < b[k] + 0.15) b[k] = h[k];
      E.dispose();
    }
  }

  // emprise de la machine sur la zone (obstacles de la simulation) et sur toute la galerie (le boyau la contourne)
  const empZone = new Empreinte(renderer, scene, grille, { yBas: -0.6, yHaut: 2.2 });
  const BANDE = { x0: galerie.x0, z0: -galerie.demiLargeur, pas: 0.05 };
  BANDE.nx = Math.round((galerie.x1 - galerie.x0) / BANDE.pas); BANDE.nz = Math.round(2 * galerie.demiLargeur / BANDE.pas);
  const empBoyau = new Empreinte(renderer, scene, BANDE, { yBas: -0.5, yHaut: 2.6 });
  const plafond = (x, z) => {
    const i = Math.floor((x - BANDE.x0) / BANDE.pas), j = Math.floor((z - BANDE.z0) / BANDE.pas);
    return i < 0 || j < 0 || i >= BANDE.nx || j >= BANDE.nz ? Infinity : empBoyau.h[j * BANDE.nx + i];
  };
  const sonde = new Sonde(renderer, scene, camera);
  const fixes = new Uint8Array(nCases), masque = new Uint8Array(nCases);
  let trou = null;          // trou en cours suivi (train.E.trou)
  function appliqueZone(h) {
    if (!h) return;
    const b = sim.b;
    masque.set(sansSol);
    for (let k = 0; k < nCases; k++) if (h[k] - b[k] < SEUIL_OBSTACLE) masque[k] = 1;
    if (trou) {   // bouche du trou en cours : ni eau ni gravier n'y retombent
      const r = rayonTaillant + 0.015, i0 = sim.i(trou.x - r), i1 = sim.i(trou.x + r), j0 = sim.j(trou.z - r), j1 = sim.j(trou.z + r);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (sim.dans(i, j) && Math.hypot(sim.x(i) - trou.x, sim.z(j) - trou.z) < r) masque[j * nx + i] = 1;
    }
    fermePoches(masque, nx, nz);
    let change = false; for (let k = 0; k < nCases; k++) if (masque[k] !== fixes[k]) { change = true; break; }
    if (change) { fixes.set(masque); sim.definisObstacles(masque); apport = true; }
  }

  // ------------------------------------------------------------------ affichage
  // Relief fin du sol (éclats, grain, fissures, traces de bottes peints par le shader de decor/sol.js), cuit vu de dessus
  // dans une texture qui couvre la zone : l'eau mince ne remplit que les creux et file entre les éclats que l'on voit.
  // Recuit quand le sol change d'aspect (texture des cuttings arrivée : uCutAmt).
  let reliefFin = null, cutCuit = NaN;
  function cuitReliefFin() {
    const maille = decor?.sol?.sol;
    if (!maille?.geometry?.attributes?.uv1 || !maille.geometry.attributes.uv2 || !U.uEau || !U.uZone) return null;
    if (!reliefFin) {
      const Lz = ZONE.x1 - ZONE.x0, Pz = ZONE.z1 - ZONE.z0, mpp = Math.max(leger ? 0.008 : 0.004, Lz / Math.min(4096, renderer.capabilities.maxTextureSize));
      const W = Math.round(Lz / mpp), H = Math.round(Pz / mpp);
      const cible = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false, colorSpace: THREE.NoColorSpace });
      const sc = new THREE.Scene(), m = new THREE.Mesh(maille.geometry, materiauReliefFin(U, MICRO, mpp));
      maille.updateWorldMatrix(true, false); m.matrixAutoUpdate = false; m.matrix.copy(maille.matrixWorld); m.matrixWorld.copy(maille.matrixWorld); m.frustumCulled = false; sc.add(m);
      const cam = new THREE.OrthographicCamera(-Lz / 2, Lz / 2, Pz / 2, -Pz / 2, 0.1, 20); cam.up.set(0, 0, -1);
      cam.position.set(ZONE.x0 + Lz / 2, 10, ZONE.z0 + Pz / 2); cam.lookAt(ZONE.x0 + Lz / 2, 0, ZONE.z0 + Pz / 2); cam.updateMatrixWorld(true);
      reliefFin = { cible, sc, cam, taille: [W, H], mpp, ms: 0, cuissons: 0 };
    }
    const t = performance.now(), r = renderer, rt = r.getRenderTarget(), coul = r.getClearColor(new THREE.Color()).getHex(), alpha = r.getClearAlpha(), auto = r.autoClear, tm = r.toneMapping, nu = r.shadowMap.needsUpdate;
    r.toneMapping = THREE.NoToneMapping; r.autoClear = true; r.shadowMap.needsUpdate = false;
    r.setRenderTarget(reliefFin.cible); r.setClearColor(new THREE.Color(-MICRO.h0 / MICRO.etendue, 0.5, 0.5), 1); r.clear();
    try { r.render(reliefFin.sc, reliefFin.cam); } finally { r.setRenderTarget(rt); r.setClearColor(coul, alpha); r.autoClear = auto; r.toneMapping = tm; r.shadowMap.needsUpdate = nu; }
    cutCuit = U.uCutAmt?.value ?? 0; reliefFin.ms = Math.round(performance.now() - t); reliefFin.cuissons++;
    return reliefFin.cible.texture;
  }
  const micro = cuitReliefFin();
  const couche = new CoucheLavage(THREE, sim, renderer, { textures: { cuttings, cuttingsN, cuttingsR }, recouvre: true, centres: true, tonCuttings: 1.0, decal: 0.0015, leve: 0.0065, simple: leger,
    ...(micro ? { micro, microZone: true } : {}) });
  // le marquage à la peinture du trou (scene.js, décalé vers l'œil de 2 fois la pente) reste sous les cuttings
  couche.sol.material.polygonOffsetFactor = -2; couche.sol.material.polygonOffsetUnits = -3;
  const groupe = new THREE.Group(); groupe.name = 'Lavage_DU';
  groupe.add(couche.groupe);
  // le jet : l'eau quitte la buse vers le point visé et n'arrive qu'après son temps de vol (jet.js)
  const jet = new JetLance(THREE, { ondes: couche.uniforms.tOndes.value, sol: (x, z) => hauteur(x, z), gouttes: leger ? 500 : 1300, brume: leger ? 24 : 60, grains: leger ? 160 : 420,
    debitGouttes: leger ? 180 : 340, eclabousse: leger ? 380 : 760 });
  groupe.add(jet.groupe);
  // le gravier soufflé hors du trou pendant la percussion, en grains seulement : la poussière et les gouttes du collet
  // sont celles d'effets.js
  const gerbe = new GerbeCuttings(THREE, { grains: leger ? 260 : 600, panache: false }); groupe.add(gerbe.points);
  // le sol de la galerie se mouille là où la simulation le dit (decor/sol.js)
  if (U.uLavEtat && U.uLavZone) { U.uLavEtat.value = couche.tEtat; U.uLavZone.value.set(sim.x0, sim.z0, 1 / (nx * pas), 1 / (nz * pas)); U.uLavTexel?.value.set(1 / nx, 1 / nz); }

  // ------------------------------------------------------------------ boyau, raccord et pistolet
  const hauteur = (x, z) => (x > ZONE.x0 + pas && x < ZONE.x1 - pas && z > ZONE.z0 + pas && z < ZONE.z1 - pas ? sim.hauteur(x, z) : hSol(x, z));
  machine.updateWorldMatrix(true, false);
  const boyau = new Boyau({ racine: machine, sol: hauteur, plafond });
  const raccord = creerRaccord(); raccord.matrixAutoUpdate = false; raccord.matrix.copy(machine.matrixWorld);
  const P = creerPistolet(), pistolet = P.groupe;
  groupe.add(boyau.maille, raccord, pistolet);
  scene.add(groupe);

  // ------------------------------------------------------------------ état
  let etat = 'range';       // 'range' (boyau lové) | 'tenu' (pistolet en main) | 'pose' (au sol) | 'retour' (on relove)
  let eau = false, verrou = false, tG = 0, gIgnore = false;
  let temps = 0, fige = false, synchrone = false;
  let acc = 0, accB = 0, accR = 0, calme = 0, apport = false, sale = true, majT = 0, humide = false;
  let sig = NaN, perimeZone = true, perimeBoyau = true, tZone = -9, tBoyau = -9, sondeT = 0;
  let fondPrec = 0, attente = 0, foreV = 0, departV = 0, nFore = 0, litres = 0;
  let tPris = -9, tTendu = -9, ditOu = false, ditPourquoi = false, marchait = false;
  let dernierOK = null, ouvert = false, surObjet = false, aPortee = true;
  const impact = new THREE.Vector3(), buse = new THREE.Vector3(), main = new THREE.Vector3(), bout = new THREE.Vector3(), sortie = new THREE.Vector3();
  const boutPrec = new THREE.Vector3(), boutPas = new THREE.Vector3(); let mainSuivie = false;   // bout du boyau à l'image d'avant, et pas à pas
  const depPos = new THREE.Vector3(), depQuat = new THREE.Quaternion();
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
  const AVANT = new THREE.Vector3(0, 0, -1);
  let alea = tirage();
  const corps = [...rig.bodies.values()].filter((b) => !SANS_EMPREINTE.test(b.name));
  const signature = () => { const p = machine.position; let s = p.x * 1.3 + p.z * 2.7 + machine.rotation.y * 5.1, q = 7.3; for (const b of corps) { s += b.value * q; q += 1.618; } return s; };
  const eauForage = () => !!eris.s.eau && !train.E.eauBasse;

  // pistolet au bout du boyau (pendu au crochet, posé au sol ou traîné) : dans son axe
  function pistoletAuBout() {
    const p = boyau.bout(_v), d = boyau.sens(_w);
    if (!boyau.estRange()) d.y = Math.min(d.y, 0);
    if (d.lengthSq() < 1e-6) d.set(0, -1, 0); d.normalize();
    pistolet.position.copy(p).addScaledVector(d, P.arriere);
    if (!boyau.estRange()) pistolet.position.y = Math.max(pistolet.position.y, hauteur(pistolet.position.x, pistolet.position.z) + 0.026);
    pistolet.quaternion.setFromUnitVectors(AVANT, d);
    P.gachette.rotation.x = -0.3;
  }

  // distance au sol le long du rayon (origine o, direction d) : marche par pas de 6 cm puis dichotomie
  function touchSol(o, d, tmax) {
    let ta = 0;
    for (let t = 0.06; t <= tmax; t += 0.06) {
      if (o.y + d.y * t - hauteur(o.x + d.x * t, o.z + d.z * t) <= 0) { let a = ta, b = t; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (o.y + d.y * m - hauteur(o.x + d.x * m, o.z + d.z * m) <= 0) b = m; else a = m; } return (a + b) / 2; }
      ta = t;
    }
    return Infinity;
  }

  // ------------------------------------------------------------------ forage : la roche du trou ressort au collet
  /**
   * metres : avance du taillant ; T : trou (train.E.trou) ; hum 0..1 : les cuttings sortent mouillés (injection d'eau).
   * Toute la roche forée ressort, foisonnée (forage.js) : couronne au bord du trou et gravier soufflé plus loin, du côté
   * opposé à la machine.
   */
  function fore(metres, T, hum) {
    const tout = volumeFore(rayonTaillant, metres); foreV += tout;
    // (rien de libre autour du trou, ce qui n'arrive pas en pratique : le volume attend le pas suivant, il n'est pas perdu)
    attente = deposeForage(sim, T.x, T.z, tout + attente, { rayon: rayonTaillant, dir: Math.atan2(T.z - machine.position.z, T.x - machine.position.x), hum, alea });
    // le gravier soufflé s'entasse au pied des obstacles : talus refait autour du trou de temps en temps
    if (++nFore % 10 === 0) sim._eboule({ i0: Math.max(1, sim.i(T.x - 2.2)), j0: 1, i1: Math.min(nx - 2, sim.i(T.x + 2.2)), j1: nz - 2 }, 1, false);
    apport = true; sale = true;
  }

  /** Suit le trou en cours : sa galette de déblais (train.js) laisse la place à la couche simulée. */
  function suisTrou() {
    const T = train.E.trou || null;
    if (T === trou) return false;
    trou = T;
    if (T) fondPrec = T.fond;
    perimeZone = true;
    return true;
  }
  const lisZone = () => { perimeZone = false; tZone = temps; appliqueZone(empZone.lit()); };
  const lisBoyau = () => { perimeBoyau = false; tBoyau = temps; empBoyau.lit(); };

  /** Pas de logique : le marteau fore, les cuttings sortent. */
  function pasForage() {
    if (suisTrou() && trou) lisZone();   // nouveau trou : emprise de la machine relue tout de suite (pied du mât posé)
    if (U.uDeblaisActif) U.uDeblaisActif.value = 0;   // les déblais peints autour du trou en cours laissent la place à la couche simulée
    if (!trou) return;
    // son bourrelet de déblais (train.js le remontre chaque fois qu'il grossit) laisse aussi la place à la couche simulée
    if (trou.tas?.visible) { trou.tas.visible = false; rendu?.demander(); }
    const metres = fondPrec - trou.fond; fondPrec = trou.fond;
    if (metres > 1e-7) fore(Math.min(metres, 0.5), trou, eauForage() ? 0.85 : 0);
  }

  /** Départ d'un scénario : zone remise à nu, boyau lové ; un trou déjà commencé a les cuttings de sa dernière tige. */
  function depart() {
    gachette(false); verrou = false;
    etat = 'range'; boyau.range(); pistoletAuBout(); boyau.tube();
    sim.vide(); attente = 0; foreV = 0; departV = 0; nFore = 0; litres = 0; alea = tirage(); humide = false;
    acc = accB = accR = 0; calme = 0; dernierOK = null; ouvert = false; jet.raz(); couche.jet(0, 0, 0);
    marquerTout();
    trou = null; suisTrou(); sig = signature();
    machine.updateWorldMatrix(true, false); raccord.matrix.copy(machine.matrixWorld); raccord.matrixWorldNeedsUpdate = true;
    lisZone(); perimeBoyau = true;
    if (U.uDeblaisActif) U.uDeblaisActif.value = 0;
    if (trou?.tas) trou.tas.visible = false;
    if (trou) {
      // (par pas de 2 mm, comme le forage lui-même : le gravier soufflé au loin fait un semis, pas des galettes)
      const prof = Math.min(Math.max(0, trou.sol - trou.fond), TIGE.L), n = Math.ceil(prof / 0.002);
      for (let k = 0; k < n; k++) fore(prof / n, trou, 0.6);
      sim._eboule({ i0: Math.max(1, sim.i(trou.x - 2.2)), j0: 1, i1: Math.min(nx - 2, sim.i(trou.x + 2.2)), j1: nz - 2 }, 12, false);
      departV = foreV; foreV = 0; humide = true;
    }
    apport = false; sale = false; majT = temps;
    couche.maj(temps, true); majVisible(); majInterface();
    rendu?.demander();
  }

  const majVisible = () => { couche.sol.visible = sim.apports > 0; couche.eau.visible = sim.boite[2] >= sim.boite[0]; };

  // ------------------------------------------------------------------ gestes
  function gachette(oui) {
    oui = !!oui && etat === 'tenu'; if (oui === eau) return;
    eau = oui; if (!eau) verrou = false;   // (l'eau déjà partie finit de tomber : jet.js)
    P.gachette.rotation.x = eau ? -0.04 : -0.3;
    majInterface(); rendu?.demander();
  }
  function prend() {
    if (etat === 'tenu' || etat === 'retour') return false;
    if (perimeBoyau) lisBoyau();
    if (etat === 'range') boyau.decroche(3);
    etat = 'tenu'; tPris = temps; depPos.copy(pistolet.position); depQuat.copy(pistolet.quaternion);
    boyau.reveille(); dernierOK = marcheur?.position?.() || null; sondeT = 9; sonde.distance = Infinity;
    majInterface(); rendu?.demander();
    if (!ditPourquoi) { ditPourquoi = true; toast(tx('pourquoi')); }
    return true;
  }
  function tentePrendre() {
    if (etat === 'tenu' || etat === 'retour') return false;
    if (marcheur && !marcheur.actif()) { toast(tx('marcher')); return false; }
    const p = pistolet.position, c = camera.position;
    if (Math.hypot(p.x - c.x, p.z - c.z) > PRES) { toast(tx('approche')); return false; }
    return prend();
  }
  function pose(dit = false) {
    if (etat !== 'tenu') return;
    gachette(false); etat = 'pose'; boyau.reveille(); majInterface(); rendu?.demander();
    if (dit) toast(tx('pose'));
  }
  // crochet du boyau, dans le monde
  const crochet = (o) => o.set(REPERES.CROCHET[1][0], REPERES.CROCHET[1][1], REPERES.Z_CROCHET).applyMatrix4(machine.matrixWorld);
  function range() {
    if (etat !== 'tenu') return false;
    const c = crochet(_v), q = camera.position;
    if (Math.hypot(c.x - q.x, c.z - q.z) > PRES_CROCHET) { toast(tx('loin')); return false; }
    gachette(false); etat = 'retour'; boyau.reveille(); majInterface(); rendu?.demander();
    return true;
  }

  // ------------------------------------------------------------------ commandes à l'écran
  const panneau = document.createElement('div'); panneau.id = 'lavage'; panneau.hidden = true;
  panneau.innerHTML = `<div class="lv-titre"></div>
    <button type="button" class="lv-gachette" aria-pressed="false"><span class="lv-lib"></span><small></small></button>
    <div class="lv-rang"><button type="button" data-lv="poser"></button><button type="button" data-lv="ranger"></button></div>`;
  const btnPrendre = document.createElement('button'); btnPrendre.type = 'button'; btnPrendre.id = 'lv-prendre'; btnPrendre.hidden = true;
  btnPrendre.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6c-3.3 4.4-6 7.7-6 11.1a6 6 0 0 0 12 0c0-3.4-2.7-6.7-6-11.1z"/></svg>';
  const viseur = document.createElement('div'); viseur.id = 'lv-viseur'; viseur.hidden = true;
  hote.append(viseur, btnPrendre, panneau);
  const btnG = panneau.querySelector('.lv-gachette'), btnPoser = panneau.querySelector('[data-lv="poser"]'), btnRanger = panneau.querySelector('[data-lv="ranger"]');
  let langue = null;
  function majTextes() {
    langue = en();
    panneau.querySelector('.lv-titre').textContent = tx('titre');
    btnG.querySelector('.lv-lib').textContent = tx('arroser'); btnG.querySelector('small').textContent = tx('touche');
    btnPoser.textContent = tx('poser'); btnRanger.textContent = tx('ranger');
    btnPrendre.title = tx('prendre'); btnPrendre.setAttribute('aria-label', tx('prendre'));
  }
  // le panneau se range à droite des boutons de marche ; sur un écran étroit, au-dessus d'eux
  function placePanneau() {
    const pad = hote.querySelector('#marche'); if (!pad || pad.hidden || panneau.hidden) return;
    const r = pad.getBoundingClientRect(), h = hote.getBoundingClientRect(), etroit = h.width <= 600;
    const gauche = etroit ? r.left - h.left : r.right - h.left + 10, bas = etroit ? h.bottom - r.top + 8 : h.bottom - r.bottom;
    const sg = `${Math.round(gauche)}px`, sb = `${Math.round(bas)}px`;
    if (panneau.style.left !== sg) panneau.style.left = sg;
    if (panneau.style.bottom !== sb) panneau.style.bottom = sb;
  }
  function majInterface() {
    if (langue !== en()) majTextes();
    const tenu = etat === 'tenu';
    if (panneau.hidden === tenu) { panneau.hidden = !tenu; viseur.hidden = !tenu; document.body.classList.toggle('lv-en-main', tenu); }
    btnG.classList.toggle('on', eau); btnG.setAttribute('aria-pressed', String(eau));
    if (tenu) placePanneau();
  }
  // pastille « prendre le pistolet », au-dessus de lui, quand on marche
  let tPastille = 0, cadre = null;
  function majPastille(now) {
    let montre = false;
    if (marcheur?.actif() && (etat === 'range' || etat === 'pose')) {
      const p = _v.copy(pistolet.position); p.y += etat === 'range' ? 0.12 : 0.3;
      const d = p.distanceTo(camera.position);
      if (d < 10) {
        p.project(camera);
        if (p.z < 1 && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.9) {
          if (!cadre || now - tPastille > 500) { tPastille = now; const c = renderer.domElement.getBoundingClientRect(), h = hote.getBoundingClientRect(); cadre = { x: c.left - h.left, y: c.top - h.top, l: c.width, h: c.height }; }
          montre = true;
          btnPrendre.style.transform = `translate(${(cadre.x + (p.x + 1) / 2 * cadre.l).toFixed(1)}px, ${(cadre.y + (1 - p.y) / 2 * cadre.h).toFixed(1)}px)`;
          btnPrendre.classList.toggle('loin', Math.hypot(pistolet.position.x - camera.position.x, pistolet.position.z - camera.position.z) > PRES);
        }
      }
    }
    if (btnPrendre.hidden === montre) btnPrendre.hidden = !montre;
  }
  btnPrendre.addEventListener('click', () => tentePrendre());
  btnPoser.addEventListener('click', () => pose(true));
  btnRanger.addEventListener('click', () => range());
  // gâchette : à la souris, un clic la verrouille et un autre la relâche ; au doigt, on la tient
  btnG.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (e.pointerType === 'mouse') { verrou = !eau; gachette(!eau); return; }
    btnG.setPointerCapture?.(e.pointerId); verrou = false; gachette(true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btnG.addEventListener(ev, (e) => { if (e.pointerType !== 'mouse' && !verrou) gachette(false); });
  btnG.addEventListener('contextmenu', (e) => e.preventDefault());
  btnG.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) { verrou = !eau; gachette(!eau); } } });
  // touche G : prend le pistolet ; en main, un appui bref verrouille l'eau (G de nouveau la coupe), un appui long
  // arrose tant qu'on tient la touche
  const clavierLibre = (e) => !(e.target.matches?.('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) && !document.querySelector('.fenetre:not([hidden])');
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyG' || e.repeat || !clavierLibre(e)) return;
    e.preventDefault();
    if (etat !== 'tenu') { gIgnore = true; tentePrendre(); return; }
    if (eau) { gIgnore = true; gachette(false); return; }
    gIgnore = false; tG = performance.now(); verrou = false; gachette(true);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code !== 'KeyG') return;
    if (gIgnore || !eau) { gIgnore = false; return; }
    if (performance.now() - tG < 300) verrou = true; else gachette(false);
  });
  window.addEventListener('blur', () => { if (eau && !verrou) gachette(false); });
  window.addEventListener('resize', () => { cadre = null; placePanneau(); });
  majTextes();

  // ------------------------------------------------------------------ une image
  function avance(dt, now) {
    temps += dt;
    let dessine = false;
    // la machine a bougé : le raccord et les spires la suivent, ses emprises sont à relire
    const s = signature();
    if (!(Math.abs(s - sig) < 1e-7)) {
      sig = s; machine.updateWorldMatrix(true, false); raccord.matrix.copy(machine.matrixWorld); raccord.matrixWorldNeedsUpdate = true;
      perimeZone = perimeBoyau = true;
      if (boyau.suit()) dessine = true;
    }
    if (perimeZone && (sim.apports > 0 || etat === 'tenu') && !empZone.enLecture && temps - tZone > 0.5) {
      if (synchrone) lisZone(); else { perimeZone = false; tZone = temps; empZone.litPlusTard()?.then(appliqueZone).catch(() => {}); }
    }
    if (perimeBoyau && etat !== 'range' && !empBoyau.enLecture && temps - tBoyau > 0.5) {
      if (synchrone) lisBoyau(); else { perimeBoyau = false; tBoyau = temps; empBoyau.litPlusTard()?.catch(() => {}); }
    }
    const marche = !marcheur || marcheur.actif();
    if (marche && !marchait && !ditOu && etat === 'range') { ditOu = true; toast(tx('ou')); }
    marchait = marche;
    if (etat === 'tenu' && !marche) pose(true);   // on quitte la marche : le pistolet reste là, le boyau aussi

    const J = sim.jet; J.actif = false; ouvert = false;
    if (etat !== 'tenu') mainSuivie = false;
    if (etat === 'tenu') {
      camera.updateMatrixWorld();
      const o = camera.getWorldPosition(_o), d = camera.getWorldDirection(_d);
      // premier obstacle sur le rayon du centre de la vue : le sol (calcul) ou un objet (profondeur lue un instant plus tôt)
      if (eau && (sondeT += dt) > (leger ? 0.25 : 0.12)) { sondeT = 0; sonde.mesure(synchrone); }
      const tS = touchSol(o, d, PORTEE), tO = eau ? sonde.distance : Infinity, t = Math.min(tS, tO, PORTEE);
      surObjet = tO < tS && tO < PORTEE; aPortee = t < PORTEE;
      impact.copy(o).addScaledVector(d, t);
      if (t >= PORTEE) impact.y = Math.max(hauteur(impact.x, impact.z), impact.y - 2.2);   // trop loin : le jet retombe
      // la main : en bas à droite du regard, quelle que soit la forme de la vue ; le pistolet pointe vers l'impact
      const droite = _r.set(1, 0, 0).applyQuaternion(camera.quaternion), haut = _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const tanV = Math.tan(camera.fov * Math.PI / 360), av = 0.42;
      main.copy(o).addScaledVector(d, av).addScaledVector(droite, Math.min(0.2, 0.62 * tanV * camera.aspect * av)).addScaledVector(haut, -0.72 * tanV * av);
      _q.setFromRotationMatrix(_m.lookAt(main, impact, haut));
      const k = Math.min(1, (temps - tPris) / T_PRISE), kk = k * k * (3 - 2 * k);
      if (k < 1) { pistolet.position.lerpVectors(depPos, main, kk); pistolet.quaternion.slerpQuaternions(depQuat, _q, kk); }
      else { pistolet.position.copy(main); pistolet.quaternion.copy(_q); }
      const visee = _w.set(0, 0, -1).applyQuaternion(pistolet.quaternion);
      buse.copy(pistolet.position).addScaledVector(visee, P.buse);
      bout.copy(pistolet.position).addScaledVector(visee, -P.arriere);
      ouvert = eau && k >= 1;
      if (ouvert) litres += DEBIT * dt * 1000;
      // le bout du boyau suit la main et tombe du pistolet vers le sol (il ne passe pas devant les yeux) ; tendu au bout
      // de ses 15 m, il retient le foreur
      sortie.copy(visee).multiplyScalar(-0.3); sortie.y -= 0.95; sortie.normalize();
      // (la main va de sa place de l'image d'avant à celle-ci en autant de pas que le boyau en fait : à peu d'images
      // par seconde, il ne reçoit pas tout le déplacement d'un coup)
      accB += dt; const nB = Math.min(3, Math.floor(accB / DT));
      if (!mainSuivie) { mainSuivie = true; boutPrec.copy(bout); }
      for (let i = 1; i <= nB; i++) { boyau.avance(DT, boutPas.lerpVectors(boutPrec, bout, i / nB), true, sortie); accB -= DT; }
      if (nB) boutPrec.copy(bout);
      if (accB > DT) accB = 0;
      if (marcheur?.actif()) {
        // m : ce qui manque au boyau tout déroulé pour suivre la main (boyau.js ; rien tant qu'il en reste sur le crochet)
        const manque = boyau.manque;
        if (manque > TENDU_LACHE) pose(true);   // (la machine s'éloigne, boyau tendu : il échappe des mains)
        else if (manque > TENDU && dernierOK) {
          marcheur.poser(dernierOK.x, dernierOK.z);
          if (temps - tTendu > 6) { tTendu = temps; toast(tx('tendu')); }
        } else if (manque <= TENDU * 0.4) dernierOK = marcheur.position();
      }
      dessine = true;
    } else if (etat === 'retour') {
      // on relove : les points regagnent le crochet un à un, le reste du boyau suit en traînant, le pistolet au bout
      const fini = boyau.rembobine(dt);
      let n = 0; accB += dt; while (accB >= DT && n < 3) { boyau.avance(DT, null, false); accB -= DT; n++; } if (accB > DT) accB = 0;
      if (fini) { etat = 'range'; boyau.range(); toast(tx('range')); majInterface(); }
      pistoletAuBout(); dessine = true;
    } else if (etat === 'pose' && !boyau.dort) {
      let n = 0; accB += dt; while (accB >= DT && n < 3) { boyau.avance(DT, null); accB -= DT; n++; } if (accB > DT) accB = 0;
      pistoletAuBout(); dessine = true;
    } else if (dessine) pistoletAuBout();
    if (boyau.tube()) dessine = true;

    // le jet : c'est là où l'eau arrive, et quand elle arrive, que le sol la reçoit (jet.js). Vanne fermée ou pistolet
    // posé, l'eau déjà partie finit de tomber, puis les gouttes et les grains en vol.
    if (ouvert || jet.actif) {
      const C = jet.maj(dt, temps, buse, impact, ouvert, surObjet, aPortee);
      if (C.actif) {
        const dansZone = C.x > ZONE.x0 + pas && C.x < ZONE.x1 - pas && C.z > ZONE.z0 + pas && C.z < ZONE.z1 - pas;
        if (!C.objet && dansZone && C.portee) { J.actif = true; J.x = C.x; J.z = C.z; J.dx = C.dx; J.dz = C.dz; J.pousse = C.pousse; J.debit = DEBIT; J.rayon = R_JET; }
        else if (dansZone && sim.ajoute(C.x, C.z, DEBIT * dt, 0, 0.06, 1.2)) apport = true;   // l'eau ruisselle de l'objet jusqu'au sol, au plus près
      }
      couche.jet(C.x, C.z, J.actif ? 1 : 0);
      dessine = true;
    }

    // simulation à pas fixe (au plus 3 pas par image). Quand plus rien ne coule, le calcul s'arrête : le sol boit les
    // flaques et sèche, deux fois par seconde, jusqu'au prochain jet ou apport.
    if (J.actif || apport) { calme = 0; apport = false; humide = true; }
    const mouille = sim.boite[2] >= sim.boite[0];
    if (!J.actif && (calme > 90 || !mouille)) {
      acc = 0;
      if (humide || sale) {
        accR += dt;
        if (accR >= 0.5) {
          sim.repos(accR); accR = 0;
          if (mouille || temps - majT > 4) {
            sale = true;
            if (!mouille) { humide = false; const m = sim.mouille; for (let k = 0; k < nCases; k += 3) if (m[k] > 0.02) { humide = true; break; } }   // sec partout : plus rien à suivre
          }
        }
      }
    } else {
      acc += dt; let n = 0; const arr0 = sim.arrache + 0.3 * sim.charrie;
      while (acc >= DT && n < 3) { sim.avance(DT); acc -= DT; n++; calme = sim.agite < 6 ? calme + 1 : 0; }
      if (acc > DT) acc = 0;
      jet.grains(sim.arrache + 0.3 * sim.charrie - arr0, dt);   // le gravier arraché par le jet gicle en grains (déjà compté dans la couche)
      sale = true;
    }
    if (sale) { couche.maj(temps); majT = temps; sale = false; majVisible(); dessine = true; }

    // gerbe de cuttings pendant la percussion (le gravier lui-même est déposé par pas())
    const E = train.E, frappe = !!E.percussion && !!trou;
    if (frappe || gerbe.points.visible) {
      if (frappe) gerbe.maj(temps, trou.x, hauteur(trou.x, trou.z) + 0.03, trou.z, true, Math.min(1, (E.taux || 0) / ROP), eauForage(), Math.atan2(trou.z - machine.position.z, trou.x - machine.position.x));
      else gerbe.maj(temps, 0, 0, 0, false);
      dessine = true;
    }
    if (dessine) rendu?.demander();
  }

  /** À chaque image, après la caméra. */
  function image(dt, now = performance.now()) {
    if (reliefFin && U.uCutAmt && U.uCutAmt.value !== cutCuit) { cuitReliefFin(); rendu?.demander(); }
    if (!fige) avance(Math.min(dt, 0.1), now);
    majPastille(now);
    if (langue !== en()) majTextes();
  }

  /** Inventaire (litres) : ecart et ecartTotal doivent rester nuls (rien n'apparaît, rien ne disparaît). */
  function bilan() {
    const B = sim.bilan(trou ? { collet: (x, z) => Math.hypot(x - trou.x, z - trou.z) < 0.8 } : {});
    const attendu = (departV + foreV) * 1000;
    return { ...B, attente: attente * 1000, depart: departV * 1000, fore: foreV * 1000, attendu, ecartTotal: B.total + attente * 1000 - attendu, eauVersee: litres };
  }

  /** Essais sans écran : avance le lavage de `secondes`, visée et emprises lues tout de suite. Renvoie le bilan. */
  function essai(secondes) {
    const n = Math.round(secondes / DT), f = fige; synchrone = true;
    for (let i = 0; i < n; i++) avance(DT, performance.now());
    synchrone = false; fige = f; couche.maj(temps); majVisible(); rendu?.demander();
    return bilan();
  }

  depart();
  const prepMs = Math.round(performance.now() - t0);
  console.info(`Lavage : zone de ${nx} × ${nz} cases de ${pas * 100} cm, ${pleins} maillages pleins, prêt en ${prepMs} ms`);
  return {
    depart, pas: pasForage, image, essai, bilan, prend, tentePrendre, pose, range, gachette,
    sim, couche, boyau, pistolet, raccord, jet, gerbe, sonde, empZone, empBoyau, groupe, hauteur, ZONE,
    etat: () => etat, eau: () => eau, trou: () => trou,
    /** Ligne de la fenêtre d'aide : [titre, texte] dans la langue du simulateur. */
    aide: () => [tx('aide'), tx('aideTexte')],
    get fige() { return fige; }, set fige(v) { fige = !!v; },
    infos: () => ({ etat, eau, verrou, libre: boyau.libre, deroule: boyau.deroule(), tension: boyau.tension(), manque: boyau.manque, lecturesZone: empZone.lectures, lecturesBoyau: empBoyau.lectures, sonde: sonde.distance, prepMs, calme, humide,
      reliefFin: reliefFin && { taille: reliefFin.taille, ms: reliefFin.ms, cuissons: reliefFin.cuissons } }),
  };
}
