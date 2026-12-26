// Simulateur d'opérateur des foreuses Sandvik DU : DU311 s/n 10703 (porteur articulé sur roues, avance 6 pi à
// carrousel de 17 tiges) dans une galerie de mine, pilotée par sa console ERIS. Le modèle 3D, la cinématique et le
// circuit hydraulique sont ceux de pieces-3d (src/models/du311-std, src/sim) ; la console suit le manuel de
// l'utilisateur (p. 121 à 147) ; le train de tiges (train.js) obéit à l'opérateur geste par geste, comme dans les
// procédures du manuel (p. 186 à 207 et 232 à 234). Scénarios de formation notés, progression gardée sur l'appareil.
import * as THREE from 'three';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../ui/features/prise-en-main.css';
import './sim.css';
import * as shapes from '../viewer/shapes.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/du311-std/index.js';
import { Rig } from '../sim/kinematics.js';
import { createPlant } from '../sim/plant.js';
import { BODIES, RULES, groundClearance, EXT_TRANSPORT, TILT_APPUI } from '../sim/du311-std.js';
import { createSim, T } from '../ui/features/prise-en-main/eris.js';
import { creerScene, creerMarque, GALERIE, MOBILE } from './scene.js';
import { fusionnerMachine, figerMatrices, libererApresEnvoi } from './fusion.js';
import { construireParTranches, userParTranches, repereDe, tranches, uneImage, LOURDS_DU311 } from './chargement.js';
import { QUALITE, creerQualite, NIVEAUX } from './qualite.js';
import { classerOptiques, creerFeux } from './feux.js';
import { creerRendu, avancerLogique } from './boucle.js';
import { creerAtelier, posture, marche } from './decor/travailleurs.js';
import { creerPilote } from './pilote.js';
import { creerTrain, EAU_LPM_MIN } from './train.js';
import { creerConsole } from './console.js';
import { creerLaser } from './laser.js';
import { creerGuide } from './guide.js';
import { creerDemonstration } from './demonstration.js';
import { creerMarche } from './marche.js';
import { creerLavage } from './lavage/index.js';
import { creerSons } from './sons.js';
import { creerEffets } from './effets.js';
import { SCENARIOS, IDS, TOUS_POINTS, pointsDe, tirerDefauts, PANNES, creerPartie } from './scenarios.js';
import { creerDefauts, detacherEcrous, A_VOIR, VERDICT } from './inspection-defauts.js';
import { creerZone, tirerCote, repondreZone, COTES, FICHES_ZONE, REPONSES_ZONE, PLACES_ZONE, MESSAGES_ZONE } from './inspection-zone.js';
import { nouvellePanne, intervenir, tenirVerrou, BOUTONS, MESSAGES } from './intervention.js';
import { creerIncendie } from './feu-page.js';
import * as progres from './progres.js';
import { htmlBilan, htmlHistorique, listeFautes, mmss, texteDebut } from './bilan.js';
import { lignesCommunes } from './aide.js';
import { repeindre } from './peinture.js';
import { poserMarquage } from './marquage.js';
import { MODELE, menuModeles, effacerProgression } from './modeles.js';
import { demarrerT } from './t/main-t.js';
import { t, en, lang, changerLangue, messageEris } from './i18n.js';
import { horsLigne } from './hors-ligne.js';
import { creerMiseEnPage } from './mise-en-page.js';

/* global __VERSION__, __VERSION_DATE__ */
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'dev';
const DEG = Math.PI / 180;
const PI_M = 0.3048;
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASE = new URL('../', location.href).href; // racine du site (données de l'équipement)

document.documentElement.lang = lang();
$('#version').textContent = `v${VERSION}`;

const prog = $('#ch-prog');
const etapeChargement = (k) => { if (prog) prog.value = k; };

async function demarrer() {
  // ---------------------------------------------------------------- travailleurs (téléchargement en parallèle)
  // Les mêmes travailleurs que la visite du plancher DD et le jeu du chantier Cubex : T1, le foreur, à la télécommande ;
  // T2, l'aide. Le fichier (6 Mo ; 1,4 Mo au téléphone et sur tablette, qualite.js) se télécharge pendant que la foreuse se construit.
  let chargeT = 0;
  const atelier = creerAtelier(QUALITE.travailleur, { onProgres: (k) => { chargeT = k; } });
  const pT1 = atelier.travailleur('Foreur', { mobile: MOBILE, lampe: QUALITE.R.lampesCasque }).catch((e) => { console.warn('travailleur T1', e); return null; });
  const pT2 = pT1.then(() => atelier.travailleur('Aide', { t2: true, mobile: MOBILE, lampe: QUALITE.R.lampesCasque })).catch((e) => { console.warn('travailleur T2', e); return null; });

  // ---------------------------------------------------------------- données de la console (alarmes)
  let alarmes = new Map();
  try {
    const d = await (await fetch(`${BASE}equipment/du311-std/prise-en-main.json`)).json();
    alarmes = new Map(d.alarmes.map((a) => [a.n, a]));
  } catch (e) { /* écran sans noms d'alarmes */ }
  etapeChargement(0.05);
  await new Promise((r) => setTimeout(r, 30));

  // ---------------------------------------------------------------- scène et machine
  const sc = creerScene($('#c3d'));
  const { scene, camera, controls, renderer } = sc;
  // rendu à la demande (boucle.js) ; niveau de qualité suivi pendant la session (rapport de pixels, choix du menu)
  const rendu = creerRendu({ camera, ips: QUALITE.R.ips });
  const qualite = creerQualite(renderer, { surDescente: () => { toast(t('qualite_baissee')); rendu.demander(); } });
  console.info(`Qualité ${QUALITE.niveau} (${QUALITE.force ? 'forcée' : QUALITE.choix === 'auto' ? `auto : ${QUALITE.detecte.raison}` : 'choisie'})`);
  // Affichage interrompu (contexte WebGL perdu), dès le chargement (moment le plus probable sur téléphone) : la partie
  // est suspendue (chrono figé), les sons coupés et un avis affiché, au-dessus de l'écran de chargement ; au retour,
  // l'image revient telle qu'elle était et le temps d'arrêt ne compte pas. Aux niveaux moyen et bas, les maillages de
  // la machine ont quitté la mémoire JS (fusion.js) : la page est à recharger. L'avis suit le changement de langue
  // (data-t, majTextes).
  // raisons de suspendre la logique : 'essais' (window.SIM.pause), 'contexte' (affichage interrompu), 'fenetre' (aide,
  // menu ou code QR ouvert pendant une partie), 'demo', 'cachee'
  const pauses = new Set();
  let boucleLancee = false;
  const avis = (cle, recharger = false) => {
    const p = $('#avis-texte');
    if (cle) { p.dataset.t = cle; p.textContent = t(cle); } else { delete p.dataset.t; p.textContent = ''; }
    $('#avis-recharger').hidden = !recharger;
    $('#avis').hidden = !cle;
  };
  $('#avis-recharger').addEventListener('click', () => location.reload());
  sc.contexte.perte = () => { pauses.add('contexte'); avis(QUALITE.R.liberer ? 'contexte_recharger' : 'contexte_perdu', QUALITE.R.liberer); };
  sc.contexte.retour = () => {
    if (QUALITE.R.liberer) return;
    pauses.delete('contexte');
    avis('');
    if (boucleLancee) last = performance.now();
    rendu.demander();
  };
  // canevas redimensionné (même s'il garde ses proportions) : image à refaire
  sc.surTaille = () => rendu.demander();
  // construction, usure et fusion par tranches d'environ 40 ms (chargement.js) : la page ne gèle pas, la barre avance ;
  // facettes allégées aux niveaux de qualité moyen et bas (qualite.js)
  const pause = tranches(40);
  const model = await construireParTranches(builders, 'P010', { quality: QUALITE.R.machine, pause, decouper: LOURDS_DU311, progres: (k) => etapeChargement(0.05 + 0.2 * k) });
  etapeChargement(0.25);
  // Les DU de Machines Roger sont repeintes au rouge MRI (décision de François, 2026-12-04) : la peinture de
  // structure (gris clair Sandvik) devient le rouge des modèles MRI ; composants, acier et boyaux gardent la leur.
  // toute la peinture de la machine au rouge orangé de Machines Roger, comme sur la photo de François (2026-12-04) :
  // châssis, articulation, supports, avance, carrousel, jantes ; les accents rouges, autocollants et boyaux restent
  repeindre(model.root, { lightGrey: 'rougeMRI', grey: 'rougeMRI' });
  // usure normale d'une foreuse en service sous terre (peinture, graisse, boue), éclairage de mine ; avance à
  // carrousel, tête de rotation et glissière bien graissées (graissage de l'avance et de la tête du manuel)
  // machine neuve et un peu sale (François, 2026-12-04) : ni peinture usée, ni éclats, ni rouille
  await userParTranches(model.root, { ton: 0.6, solY: 0, neuve: true, feuilles: { P028: { graisse: 0.8 }, P050: { graisse: 0.9 }, P164: { graisse: 0.5 } } }, pause);
  etapeChargement(0.35);
  await uneImage();
  const rig = new Rig(model.root, { bodies: BODIES, rules: RULES, quality: QUALITE.R.machine }, shapes);
  rig.sweepRams();
  rig.buildRams();
  rig.apply();
  const plant = createPlant(rig);
  scene.add(model.root);
  // roue de rechange (repère 3) : rangée au fond de la galerie, elle ne suit pas la machine
  const rechange = [...model.root.userData.parts].filter((p) => p.userData.partRef === '3');
  for (const p of rechange) { scene.attach(p); p.position.set(GALERIE.x0 + 1.6, p.position.y, -1.6); }
  // télécommande ERIS sur trépied (repère 5) et câble CAN de 50 pi enroulé (repère 4) : posés au sol devant le
  // trou, hors de la zone de danger ; l'opérateur commande de là, ils ne suivent pas la machine.
  const accessoires = model.root.userData.parts.filter((p) => p.userData.partRef === '5' || p.userData.partRef === '4');
  accessoires.forEach((p) => scene.attach(p));
  // optiques classées par feu (travail, recul, arrière, voyants) avant la fusion, qui les garde ainsi séparées
  const optiques = classerOptiques(model.root);
  // pièces de la machine regroupées par corps et matériau, vérins compris (environ 770 maillages dessinés au lieu de
  // 11 400) ; matrices figées ensuite (seuls le rig et le train les changent)
  const ecrous = detacherEcrous(model.root);   // écrous de roue qui peuvent manquer à l'inspection : pièce à part
  const fus = await fusionnerMachine(model.root, rig, { pause });
  rig.apply();
  // logos ROGER et bandes réfléchissantes de Machines Roger (photo de François), sur les tôles fondues
  const marquage = poserMarquage(model.root, rig);
  if (marquage.manques.length) console.warn('Marquage MRI non posé :', marquage.manques.join(', '));
  figerMatrices(model.root);
  if (QUALITE.R.liberer) libererApresEnvoi(model.root);
  console.info(`Foreuse : ${fus.avant} maillages dessinés → ${fus.apres}`);
  etapeChargement(0.45);
  await uneImage();
  const eris = createSim();
  // Train de tiges : marteau, 17 tiges, plaque coulissante, pinces du bras, guide-mèche. Créé après la fusion (ses
  // pièces bougent seules). Le sol de la galerie (décor) n'est connu qu'après sa construction : on le lit au besoin.
  let solFn = () => 0;
  let pilote = null;
  const train = creerTrain({
    rig, root: model.root, scene, S: shapes, plant,
    hSol: (x, z) => solFn(x, z),
    emit: (e) => pilote?.emit(e),
    dire: (m) => pilote?.dire(m),
    t2: (fr, en_) => (en() ? en_ : fr),
  });
  train.E.vitesse = 10;
  // tiges et marteau usés comme la machine (boue de forage) ; filets mâles, manchons femelles et filetage du marteau
  // enduits de graisse pour filets (manuel p. 195 et 214)
  const repere = repereDe(model.root);
  for (const it of train.items) {
    try {
      const filets = it.kind === 'tige' ? [it.mesh.children[0], it.mesh.children.at(-1)] : [it.mesh.children.at(-1)];
      for (const f of filets) usureCubex(f, { ton: 0.6, solY: 0, reference: repere, graisse: 0.9 });
      usureCubex(it.mesh, { ton: 0.6, solY: 0, reference: repere });
    } catch (e) { console.warn('usure du train', e); }
  }
  pilote = creerPilote({ rig, plant, train, eris, model });
  pilote.setLangue(en);

  // Repère de l'axe de forage dans le repère de la machine (mât dressé, pied au sol).
  const memo = Object.fromEntries([...rig.bodies.keys()].map((k) => [k, rig.get(k)]));
  rig.set('tilt', 0); rig.set('roll', 0); rig.set('shift', 0); rig.apply();
  model.root.position.set(0, 0, 0); model.root.rotation.y = 0;
  const AXE0 = pilote.axeForage().point.clone();
  for (const [k, x] of Object.entries(memo)) rig.set(k, x);
  rig.apply();

  // Marquage du trou à forer (l'arpenteur l'a peint au sol) et trous déjà forés de la rangée, devant le mât :
  // deux lignes de trous, chacun bouché par un cône posé à l'envers.
  const CIBLE = new THREE.Vector3(9, 0, AXE0.z + 0.15);
  const COLLETS = [[1.8, 0], [1.8, -1.9], [3.6, 0], [3.6, -1.9], [5.4, 0], [5.4, -1.9], [7.2, 0], [7.2, -1.9]]
    .map(([dx, dz]) => ({ x: CIBLE.x + dx, z: CIBLE.z + dz }));
  // poste de l'opérateur : derrière la télécommande, hors de la zone de danger
  const POSTE = { x: CIBLE.x + 4.45, z: 1.85 };
  const decor = await sc.construireDecor({
    cible: CIBLE, collets: COLLETS, postes: [[CIBLE.x, CIBLE.z], [POSTE.x, POSTE.z]], urlModeles: 'modeles/',
    // pas de roche où se tient l'aide (AIDE_REPOS, AIDE_ARRIERE, plus bas)
    eviter: [{ x: CIBLE.x + 5.75, z: CIBLE.z - 2.35, r: 0.7 }, { x: CIBLE.x - 9.5, z: CIBLE.z - 2.4, r: 0.9 }],
    progres: (k) => etapeChargement(0.45 + 0.25 * k),
  });
  const hSol = decor.hauteurSol;
  solFn = hSol;
  // bourrelet de déblais du trou en cours : texture des cuttings du sol (train.js)
  train.setDecor(decor.uniforms);
  // le mât est contrôlé sur le toit maillé de la galerie (pilote.gardeToit)
  pilote.setToit(decor.hauteurToit);
  // laser d'alignement (p. 98, repère 2 ; bouton Laser, p. 137) : deux faisceaux, des colonnes du cadre dressé vers
  // les parois de la galerie (laser.js)
  const laser = creerLaser({ scene, machine: model.root, roc: decor.galerie.roc });
  // poussière et projections au collet du trou pendant le soufflage (effets.js) : créées une fois, jamais retirées
  const effets = creerEffets({ scene, n: QUALITE.niveau === 'haute' ? 600 : 200, hSol });
  // écrous manquants, cadran de l'extincteur, flaque et câble abîmé de l'inspection (inspection-defauts.js)
  const defauts = creerDefauts({ racine: model.root, ecrous, scene, hSol });
  const marque = creerMarque();
  marque.position.set(CIBLE.x, hSol(CIBLE.x, CIBLE.z), CIBLE.z);
  scene.add(marque);
  for (const p of rechange) { p.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(p); p.position.y += hSol(p.position.x, p.position.z) - b.min.y; }
  // télécommande et câble posés au sol devant le trou, hors de la zone de danger ([distance au marquage le long de la
  // galerie, z])
  const OU_TELECOMMANDE = [4.0, 1.7], OU_CABLE = [4.6, 2.2];
  function poserAccessoires() {
    const bb = new THREE.Box3();
    for (const p of accessoires) {
      const [dx, z] = p.userData.partRef === '5' ? OU_TELECOMMANDE : OU_CABLE, ou = [CIBLE.x + dx, z];
      p.updateMatrixWorld(true);
      const c = bb.setFromObject(p).getCenter(new THREE.Vector3());
      p.position.x += ou[0] - c.x; p.position.z += ou[1] - c.z; p.position.y += hSol(ou[0], ou[1]) - bb.min.y;
      p.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    }
  }
  /** Axe de forage (mât dressé) au-dessus du marquage, à tol près ? */
  function axeMonde() {
    const p = pilote.etat.pose, g = rig.get('front');
    // glissement du mât (shift, axe latéral du cadre avant) ajouté au décalage latéral, avant la rotation du cadre
    const z0 = AXE0.z + rig.get('shift');
    const ax = AXE0.x * Math.cos(g) + z0 * Math.sin(g), az = -AXE0.x * Math.sin(g) + z0 * Math.cos(g);
    const c = Math.cos(p.heading), s = Math.sin(p.heading);
    return new THREE.Vector3(p.x + ax * c + az * s, 0, p.z - ax * s + az * c);
  }
  /** Où l'axe de forage coupe le sol, pour juger s'il est sur le marquage. Mât dressé (basculement sous 20°) : l'axe
   *  réel, qui suit le balancement, le décalage du cadre et l'assiette de la machine sur ses stabilisateurs. Mât couché
   *  sur le porteur (translation) : l'axe qu'il aura une fois dressé (axeMonde). */
  function axeEvalue() {
    if (Math.abs(rig.get('tilt')) > 20 * DEG) return axeMonde();
    const { point, dir } = pilote.axeForage();
    const h = hSol(CIBLE.x, CIBLE.z), k = Math.abs(dir.y) > 0.3 ? h / dir.y : 0;
    return new THREE.Vector3(point.x + dir.x * k, 0, point.z + dir.z * k);
  }
  const surCible = (tol) => axeEvalue().distanceTo(CIBLE) <= tol;

  // ---------------------------------------------------------------- feux de la machine et lampe frontale
  // feux de travail (projecteurs à leurs optiques, dirigés vers le pied du mât), feu de recul, feu arrière et voyants,
  // allumés selon l'état de la machine (feux.js)
  const feux = creerFeux({ racine: model.root, optiques, vise: AXE0 });
  const frontale = new THREE.SpotLight(0xfff8ea, 9, 14, 0.42, 0.6, 1.5);
  camera.add(frontale, frontale.target);
  frontale.position.set(0.1, 0.12, 0);
  frontale.target.position.set(0, -0.1, -2);
  scene.add(camera);

  // ---------------------------------------------------------------- travailleurs
  // T1 se tient derrière la télécommande, mains aux manettes ; en vue de l'opérateur, la caméra est à ses yeux (il
  // n'est alors pas dessiné). T2, l'aide, vérifie un trou foré, accroupi ; au scénario d'arrêt d'urgence, il arrive
  // de l'arrière de la foreuse et marche vers le mât.
  const totalCharge = () => { if (chargeT < 1) etapeChargement(0.7 + 0.25 * chargeT); };
  const attente = setInterval(totalCharge, 150);
  const [T1, T2] = await Promise.all([pT1, pT2]);
  clearInterval(attente);
  etapeChargement(0.95);
  // En vue de l'opérateur, T1 n'est pas dessiné (la caméra est à ses yeux) : ses maillages sont cachés et sa lampe de
  // casque mise à intensité nulle, mais elle reste dans la scène. Le nombre de lumières ne change donc pas et aucun
  // programme n'est recompilé au passage d'une vue à l'autre.
  const maillagesT1 = [];
  T1?.traverse((o) => { if (o.isMesh && o.visible) maillagesT1.push(o); });
  const lampeT1 = T1?.userData.lampe, intLampeT1 = lampeT1?.intensity ?? 0;
  let T1vu = true;
  const montrerT1 = (vu) => {
    if (vu === T1vu) return false;
    T1vu = vu;
    for (const o of maillagesT1) o.visible = vu;
    if (lampeT1) lampeT1.intensity = vu ? intLampeT1 : 0;
    return true;
  };
  /** Enchaînement de gestes d'un travailleur : postures fondues, marches, attentes ; rien ne saute. */
  function gestes(o) {
    let file = [], cour = null, t = 0;
    return {
      faire(etapes) { file = etapes.slice(); cour = null; },
      arreter() { file = []; cour = null; if (o) posture(o, 'debout'); },
      occupe: () => !!cour || file.length > 0,
      pas(dt) {
        if (!o) return false;
        if (!cour) {
          cour = file.shift() || null; t = 0;
          if (cour?.marche) cour.m = marche(o, cour.marche, { v: cour.v ?? 1.1, posFin: cour.fin || 'debout', hauteur: hSol, regardFin: cour.regard || null });
        }
        if (!cour) return false;
        t += dt;
        if (cour.de) { const w = Math.min(1, t / (cour.duree || 0.8)); posture(o, cour.de, null, cour.vers, w); if (w >= 1) cour = null; }
        else if (cour.regarde) {
          // demi-tour sur place, sans saut
          if (cour.a0 === undefined) { cour.a0 = o.rotation.y; let d = Math.atan2(cour.regarde[0] - o.position.x, cour.regarde[1] - o.position.z) - cour.a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; cour.da = d; }
          const w = Math.min(1, t / (cour.duree || 0.6)), k = w * w * (3 - 2 * w);
          o.rotation.y = cour.a0 + cour.da * k; posture(o, o.userData.posture || 'debout');
          if (w >= 1) cour = null;
        }
        else if (cour.m) { if (cour.m.pas(dt)) cour = null; }
        else if (t >= (cour.attente || 0)) cour = null;
        return true;
      },
    };
  }
  const gT1 = gestes(T1), gT2 = gestes(T2);
  const AIDE_REPOS = { x: CIBLE.x + 5.75, z: CIBLE.z - 2.35, vers: [CIBLE.x + 5.4, CIBLE.z - 1.9] };     // accroupi près d'un trou foré
  const AIDE_ARRIERE = { x: CIBLE.x - 9.5, z: CIBLE.z - 2.4, vers: [CIBLE.x, CIBLE.z - 2.4] };            // au fond, côté gauche
  const CHEMIN_INTRUS = [[CIBLE.x - 2.8, CIBLE.z - 2.45], [CIBLE.x - 0.6, CIBLE.z - 2.0], [CIBLE.x + 0.6, CIBLE.z - 1.75]];
  const placer = (o, p, nom) => {
    if (!o) return;
    o.position.set(p.x, hSol(p.x, p.z), p.z);
    o.rotation.set(0, Math.atan2(p.vers[0] - p.x, p.vers[1] - p.z), 0);
    posture(o, nom);
  };
  function placerTravailleurs(urgence) {
    gT1.arreter(); gT2.arreter();
    // T1 derrière la télécommande, face à la foreuse
    const r = console3D();
    const u = new THREE.Vector2(r.x - CIBLE.x, r.z - CIBLE.z).normalize();
    POSTE.x = r.x + u.x * 0.5; POSTE.z = r.z + u.y * 0.5;
    placer(T1, { x: POSTE.x, z: POSTE.z, vers: [CIBLE.x, CIBLE.z] }, 'commande');
    if (urgence) placer(T2, AIDE_ARRIERE, 'debout'); else placer(T2, AIDE_REPOS, 'accroupi');
    sc.ombres.demander();
  }
  for (const o of [T1, T2]) if (o) scene.add(o);
  // Ce que la foreuse ne doit pas atteindre (pilote.js), comme sur la DU311-T : les deux travailleurs (le foreur aussi
  // quand il marche), la télécommande et le câble posés au sol.
  pilote.setObstacles(() => {
    const out = [
      { x: CIBLE.x + OU_TELECOMMANDE[0], z: OU_TELECOMMANDE[1], r: 0.5, quoi: 'obstacle' },
      { x: CIBLE.x + OU_CABLE[0], z: OU_CABLE[1], r: 0.45, quoi: 'obstacle' },
    ];
    for (const o of [T1, T2]) if (o) out.push({ x: o.position.x, z: o.position.z, r: 0.55, quoi: 'personne' });
    return out;
  });
  const teteT1 = new THREE.Vector3();
  /** Œil de l'opérateur (T1) : la vue de l'opérateur s'y place. */
  function oeilOperateur() {
    if (!T1) { const c = console3D(); return new THREE.Vector3(c.x + 0.9, 1.68, Math.min(GALERIE.demiLargeur - 0.45, c.z + 0.45)); }
    const av = new THREE.Vector3(Math.sin(T1.rotation.y), 0, Math.cos(T1.rotation.y));
    return T1.position.clone().add(new THREE.Vector3(0, 1.62, 0)).addScaledVector(av, 0.1);
  }

  // ---------------------------------------------------------------- poses de départ
  // Chaque départ remet la machine dans un état cohérent (rien n'apparaît ni ne disparaît pendant un scénario) : le
  // train de tiges repart de l'état décrit (train.depart), trous du scénario précédent rebouchés.
  function poseTransport(x, nom = 'transport', z = 0) {
    pilote.oublierContacts();
    // mât couché posé sur son support (p. 161 ; Dump à 6,2° à l'écran, voir TILT_APPUI dans du311-std.js),
    // stabilisateurs relevés, élindes rentrées
    const P = { tilt: TILT_APPUI, ext: EXT_TRANSPORT, roll: 0, shift: 0, stingUpL: 0, stingUpR: 0, stingDnL: 0, stingDnR: 0, outL: 0.24, outR: 0.24, jackL: 0.18, jackR: 0.18, front: 0 };
    for (const [k, v] of Object.entries(P)) rig.set(k, v);
    Object.assign(pilote.etat.pose, { x, z, heading: 0 });
    pilote.poser();
    rig.apply();
    train.depart(nom);
    rig.apply(); train.placer();
  }
  /** Mât dressé sur le trou, pied au sol, élindes calées ; train dans l'état nom (train.depart). */
  function poseForage(nom = 'forage', n = 1) {
    // axe de forage sur le marquage peint (CIBLE, 15 cm à côté de l'axe de la pose de départ) : le trou en cours est
    // foré là où il a été marqué
    poseTransport(CIBLE.x - AXE0.x, 'transport', CIBLE.z - AXE0.z);
    for (const [k, v] of Object.entries({ tilt: 0, outL: 0, outR: 0, jackL: 0, jackR: 0 })) rig.set(k, v);
    // pied du mât au sol, élindes calées au sol et au toit
    const bissecte = (corps, lo, hi, f) => { for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; corps.forEach((b) => rig.set(b, m)); rig.apply(); if (f()) hi = m; else lo = m; } corps.forEach((b) => rig.set(b, lo)); rig.apply(); };
    // pied du mât (bord de l'entonnoir P034) à 1 cm du sol, sur toute la course de l'extension de l'avance (39 po,
    // p. 175)
    bissecte(['ext'], rig.bodies.get('ext').max, rig.bodies.get('ext').min, () => groundClearance(rig, 'ext') < 0.01);
    rig.set('ext', rig.get('ext'));
    // élindes gauche et droite, chacune sur sa course (indépendantes, p. 176) : patin inférieur au sol, patin supérieur
    // au toit maillé, au contact (mêmes règles que le pilote : jeuElinde) ; l'appui n'est posé que s'il est atteint
    for (const c of ['L', 'R']) {
      for (const a of [`stingDn${c}`, `stingUp${c}`]) {
        const touche = () => pilote.jeuElinde(a) <= 0;
        rig.set(a, rig.bodies.get(a).max); rig.apply();
        const atteint = touche();
        bissecte([a], 0, rig.bodies.get(a).max, touche);
        if (atteint) pilote.poserAppui(a); else console.warn(`pose de forage : ${a} n'atteint pas ${a.startsWith('stingUp') ? 'le toit' : 'le sol'}`);
      }
    }
    rig.apply();
    train.depart(nom, n);
    rig.apply(); train.placer();
  }

  // ---------------------------------------------------------------- partie

  let def = null, partie = null;
  let compMain = false; // compresseur en marche au pas précédent (faute « comp-sans-eau », AVIS p. 152)
  const ctx = {
    s: eris.s, eris, train, etat: pilote.etat, pilote,
    e: train.etat(),            // état du train de tiges (relu à chaque pas)
    quand: new Map(),           // type d'événement → numéro d'ordre de sa dernière occurrence dans le scénario
    seq: 0,
    rangees: [],                // tiges rangées au carrousel (ordre)
    vu: (type) => ctx.quand.has(type),
    /** a est arrivé (de nouveau) après b ? */
    apres: (a, b) => ctx.quand.has(b) && (ctx.quand.get(a) ?? -1) > ctx.quand.get(b),
    v: (b) => rig.get(b),
    surCible,
    // écart de l'axe de forage au marquage le long de la galerie (m, + : dépassé vers l'avant de la machine)
    ecartCible: () => axeEvalue().x - CIBLE.x,
    // écart latéral du marquage à l'axe de forage (m, en z ; + : marquage du côté +z), corrigé par Mast Slide
    ecartLateral: () => CIBLE.z - axeEvalue().z,
    // pied du mât au-dessus du sol (bord de l'entonnoir P034), hors patins des élindes
    sol: () => groundClearance(rig, 'ext'),
    // appui posé par le pilote ; pour une élinde, son patin touche encore le sol ou le toit
    contact: (a) => pilote.etat.contact.get(a) === 1 && (!a.startsWith('sting') || pilote.jeuElinde(a) <= pilote.JEU_APPUI),
    klaxon: false,
    // klaxon donné depuis le dernier départ du porteur (faute « sans-klaxon » à chaque départ, p. 161)
    klaxonDepuisArret: false,
    // vanne d'entrée d'eau de la mine de l'unité (arrivée d'eau P474, p. 169) : ouverte aux départs « prêts »
    eauMine: true,
    // quasi-accident signalé au superviseur (scénario d'arrêt d'urgence, p. 32)
    signale: false,
    // zone vérifiée exempte de personnes et d'obstacles avant le déplacement (p. 161, étape 4) : numéro d'ordre de la
    // vérification parmi les événements (ctx.seq), 0 tant qu'elle n'est pas faite
    zoneLibre: 0,
    def: null,
    insp: { faits: 0, rendu: false, decisions: {}, defauts: new Set() },
    panne: nouvellePanne(),
    intrusion: { declenchee: false, presente: false, arret: false, degagee: false, t0: 0, t: 0 },
    feu: null,                  // incendie du scénario « La foreuse prend feu » (feu.js)
    surEtape: () => { sons.evt('reussi'); majMission(true); },
    surFaute: (f) => { sons.evt('faute'); toast(`⚠ ${t(f.t)}`, 'danger'); majMission(true); },
    surFin: (p) => finPartie(p),
  };
  pilote.on((e) => {
    if (e.type === 'klaxon') { ctx.klaxon = true; ctx.klaxonDepuisArret = true; }
    if (e.type === 'collision') sons.evt('collision');
    if (['tige-axe', 'tige-rangee', 'tige-prise', 'plaque', 'engage', 'casse'].includes(e.type)) sons.evt('tige');
    if (e.type === 'cannelure') sons.evt('declic');
    ctx.quand.set(e.type, ++ctx.seq);
    if (e.type === 'separe') ctx.quand.set(`separe-${e.joint}`, ctx.seq);
    if (e.type === 'tige-rangee') ctx.rangees.push(e.item);
    partie?.evenement(e);
    // après la faute éventuelle (les fautes lisent ctx) : le prochain départ demande un nouvel avertissement
    if (e.type === 'depart') ctx.klaxonDepuisArret = false;
  });

  /** Lance un scénario. panne : n° d'alarme imposé par le formateur (scénario « alarme » ; sinon tirée au hasard). */
  /** panne : alarme imposée ; meme : alarme à redonner (reprise à une étape) ; cote : où l'aide est sur le trajet
   *  ('devant', 'derriere', null), sinon tiré au hasard ; reprise : reprise à une étape (son message reste). */
  function lancer(id, { panne = null, meme = null, cote, reprise = false } = {}) {
    // les messages du scénario précédent (consigne, faute, fin de course) ne valent plus pour celui-ci
    miseEnPage.oublierMessages(reprise);
    dernierMsg = null; dernierMsgPilote = pilote.etat.msg;
    // un scénario repart du poste : l'opérateur qui marchait revient à la télécommande (placerTravailleurs)
    if (versPistolet) { versPistolet = null; t1SuitCamera = false; }   // le foreur qui allait au pistolet revient au poste (placerTravailleurs)
    sortirMarche(vueCourante, true);
    demo.oublier();
    def = SCENARIOS.find((x) => x.id === id) || null;
    fermerFenetres();
    // état de départ de la console
    eris.preparer(def?.console === 'eteint' ? 'eteint' : 'pret');
    // feux de travail allumés pour forer (manuel p. 101) ; machine éteinte au départ, c'est à l'apprenant de les allumer
    if (def?.console !== 'eteint') eris.s.eclairage = true;
    ctx.klaxon = false; ctx.klaxonDepuisArret = false;
    ctx.def = def;
    ctx.eauMine = def?.console !== 'eteint';
    ctx.signale = false;
    ctx.zoneLibre = 0;
    ctx.zone = PLACES_ZONE[id] ? creerZone(T2 ? (cote === undefined ? tirerCote() : cote) : null) : null;
    ctx.insp = { faits: 0, rendu: false, decisions: {}, defauts: new Set() };
    ctx.panne = { ...nouvellePanne(), t: 6 + Math.random() * 8, impose: panne };
    compMain = eris.s.compresseur;
    ctx.intrusion = { declenchee: false, presente: false, arret: false, degagee: false, t0: 0, t: 6 + Math.random() * 8, fin: 0 };
    ctx.panne.meme = meme;
    incendie.lancer(def);
    if (def?.preset) eris.s.preset = def.preset;
    // eau, abaissement et rotation laissés par le trou précédent (scenarios.js, reglages)
    if (def?.reglages) Object.assign(eris.s, def.reglages);
    ctx.quand = new Map(); ctx.seq = 0; ctx.rangees = [];
    const depart = def?.depart || 'transport';
    if (depart === 'transport') poseTransport(CIBLE.x - AXE0.x - 13);
    // arrivée au trou, mât couché et stabilisateurs relevés (« Préparer le poste de forage »)
    if (depart === 'au-trou') poseTransport(CIBLE.x - AXE0.x, 'transport', CIBLE.z - AXE0.z);
    // près du trou : écart le long de la galerie (±0,15 m) et sur le côté (0,10 à 0,25 m, d'un côté ou de l'autre),
    // rattrapé par le glissement du mât (Mast Slide, course de −0,267 à +0,495 m) ; angle côte à côte du trou tiré
    // entre 3 et 5° d'un côté ou de l'autre (Swing, p. 171, 4.4.8, étape 3)
    if (depart === 'sur-cible') {
      // Swing visé (±3 à 5°) et écart latéral laissé au Mast Slide une fois le Swing fait (de 10 à 25 cm d'un côté,
      // de 10 à 20 cm de l'autre) : la course du glissement est dissymétrique (shift de -0,267 à +0,495 m, l'axe suit
      // le glissement mètre pour mètre). Le décalage de la machine en tient compte : le marquage est à 15 cm de l'axe
      // (CIBLE), et le Swing déplace le pied de l'axe d'environ 3 cm par degré (mesuré, roll positif : l'écart croît).
      const cote = () => (Math.random() < 0.5 ? -1 : 1);
      const swingDeg = cote() * (3 + Math.random() * 2);
      const reste = Math.random() < 0.5 ? 0.10 + Math.random() * 0.15 : -(0.10 + Math.random() * 0.10);
      const zMachine = (CIBLE.z - AXE0.z) + 0.03 * swingDeg - reste;
      poseTransport(CIBLE.x - AXE0.x + (Math.random() - 0.5) * 0.3, 'transport', zMachine);
      def.swingCible = swingDeg * DEG;
    }
    if (['forage', 'fin-marteau', 'fore', 'forage-en-cours', 'train-range'].includes(depart)) poseForage(depart, def?.tiges ?? 1);
    // roche fracturée atteinte après quelques secondes de forage, à toute vitesse d'essai (de 4 à 7 s à ×10) ; 70 cm au
    // plus : il reste de la course pour reprendre après le nettoyage
    if (def?.fracture) train.fracturer(Math.min(0.7, train.E.vitesse * (0.04 + Math.random() * 0.03)));
    // console : état laissé par l'étape précédente de la procédure
    if (depart === 'fin-marteau') Object.assign(eris.s, { mode: 'drill', manual: true });
    // trou foré : état laissé par la p. 204, étapes 1-2 (méplats alignés, rotation arrêtée, trou rincé à l'air et à
    // l'eau, forage manuel encore actif, comme à la reprise du forage p. 202, étape 20)
    if (depart === 'fore') Object.assign(eris.s, { mode: 'drill', manual: true, air: true, eau: true });
    // trou fini, train rangé (scénario « Remonter ») : mode DRILL, eau, air et forage manuel coupés
    if (depart === 'train-range') eris.s.mode = 'drill';
    if (depart === 'forage-en-cours') Object.assign(eris.s, { mode: 'drill', manual: true, air: true, eau: true, lock: true });
    eris.s.couche.drill = null;
    ctx.e = train.etat();
    if (def?.inspection) ctx.insp.defauts = tirerDefauts(def);
    defauts.poser(ctx.insp.defauts);
    eris.s.message = null;
    poserAccessoires();
    placerTravailleurs(!!def?.intrusion);
    if (ctx.zone?.qui) {
      // l'aide est resté sur le trajet (zone à vérifier, inspection-zone.js), tourné vers la foreuse
      const [x, z] = PLACES_ZONE[id][ctx.zone.qui].ou;
      placer(T2, { x: CIBLE.x + x, z: CIBLE.z + z, vers: [pilote.etat.pose.x, 0] }, 'debout');
    }
    // eau et déblais du trou en cours : repartent de zéro avec un nouveau trou
    decor.uniforms.uEauActif.value = 0; decor.uniforms.uDeblaisActif.value = 0;
    majSolActif();
    lavage?.depart();
    partie = def ? creerPartie(def, ctx) : null;
    majMission(true);
    vue(def?.inspection ? 'ensemble' : 'operateur', true);
    consoleUI.maj(true);
    $('#mission').hidden = !def;
    // conduite libre : le bouton du menu le dit (menu fermé, rien d'autre ne l'indique) ; sur téléphone, la barre
    // n'a pas la place : « Scénarios » seul (sim.css), le bouton ☰ des réglages reste à l'écran
    $('#btn-menu .b-libre').hidden = !!def;
    marquesInspection(!!def?.inspection);
    versionPose++;
    rendu.demander();
  }

  // ---------------------------------------------------------------- pannes et intrusion

  function surveillerScenario(dt) {
    if (!def || !partie || partie.fini) return;
    const prof = train.profondeur();
    // compresseur démarré vanne d'eau de la mine fermée (AVIS p. 152 : ouvrir l'eau avant de démarrer le compresseur)
    const comp = eris.s.compresseur;
    if (comp && !compMain && !ctx.eauMine) partie.evenement({ type: 'comp-sans-eau' });
    compMain = comp;
    // l'aide qu'on a fait écarter est sorti du trajet : ce côté est à regarder de nouveau
    if (ctx.zone?.part && !gT2.occupe()) { ctx.zone.sorti(); direZone('sorti'); majMission(true); }
    if (def.panne) {
      const P = ctx.panne;
      if (!P.declenchee && train.E.trou && prof > 1.2) {
        P.t -= dt;
        if (P.t <= 0) {
          // alarme imposée par le formateur (menu), sinon tirée parmi les autres que la précédente (gardée pour la
          // session de l'onglet)
          let prec = null;
          try { prec = Number(sessionStorage.getItem('du-sim-alarme')) || null; } catch { /* stockage indisponible */ }
          const choix = PANNES.filter((x) => x.n !== prec);
          P.def = P.meme || PANNES.find((x) => x.n === P.impose) || choix[Math.floor(Math.random() * choix.length)];
          try { sessionStorage.setItem('du-sim-alarme', String(P.def.n)); } catch { /* stockage indisponible */ }
          P.declenchee = true;
          eris.alarme(P.def.n);
          eris.s.lock = false;
          toast(`⚠ ${t('alarme')} ${P.def.n}`, 'danger');
          majMission(true);
        }
      }
      // réinitialisation avant que la cause soit corrigée : l'alarme revient aussitôt
      if (P.declenchee && !P.corrigee && !eris.s.alarmes.length) {
        partie.evenement({ type: 'reset-tot' });
        eris.alarme(P.def.n);
      }
      // foreuse cadenassée (intervention.js) : un démarrage est annulé, avec son message sur la console
      if (tenirVerrou(ctx)) { eris.s.message = null; toast(t(MESSAGES.verrou[0]), MESSAGES.verrou[1]); }
    }
    incendie.pas(dt);
    if (def.intrusion) {
      // T2 arrive de l'arrière de la foreuse et marche vers le mât. Il est dans la zone de danger à moins de 2,6 m
      // de l'axe de forage. À l'arrêt d'urgence, il s'arrête, attend le signe de l'opérateur, puis repart d'où il
      // venait ; la zone est dégagée quand il en est sorti.
      const I = ctx.intrusion;
      const dAxe = () => (T2 ? Math.hypot(T2.position.x - axeMonde().x, T2.position.z - axeMonde().z) : 9);
      // le compte à rebours court tant que la machine est en marche (pompe hydraulique, arrêt d'urgence relâché,
      // aucune alarme), percussion ou non : la percussion s'arrête d'elle-même en fin de course (Drill Lock), le
      // travailleur doit venir quand même. Machine arrêtée avant qu'il ne vienne (arrêt d'urgence sans danger, faute
      // « estop » ; console éteinte ; pompe coupée) : il vient une fois la machine remise en marche (ligne neutre du
      // panneau, reprise_attente ou reprise_arret), à toute profondeur
      const enMarche = eris.s.pompe && !eris.s.estop && !eris.s.alarmes.length;
      if (!I.declenchee && !enMarche && !I.coupe) { I.coupe = true; majMission(true); }
      if (!I.declenchee && train.E.trou && (prof > 1.0 || I.coupe) && enMarche) {
        I.t -= dt;
        if (I.t <= 0) {
          if (!T2) {
            // travailleur non chargé : personne n'est visible, le scénario ne peut pas être noté
            toast(t({ fr: 'Le travailleur n’a pas pu être chargé : scénario non noté.', en: 'The worker could not be loaded: scenario not scored.' }), 'danger');
            partie.abandonner();
            return;
          }
          I.declenchee = true;
          gT2.faire([{ marche: CHEMIN_INTRUS, v: 1.15, fin: 'debout', regard: axeMonde() }]);
          // (panneau réécrit seulement s'il change : rien n'y clignote quand le travailleur se met en marche ou approche)
          majMission();
        }
      }
      if (I.declenchee && !I.presente && !I.arret && dAxe() < 2.6) { I.presente = true; I.t0 = partie.temps; majMission(); }
      if (I.declenchee && eris.s.estop && !I.arret) {
        I.arret = true; I.fin = partie.temps + 4;
        gT2.arreter();
        gT2.faire([{ regarde: [POSTE.x, POSTE.z], duree: 0.6 }]);
        gT1.faire([{ de: 'commande', vers: 'signal', duree: 0.4 }, { attente: 2.2 }, { de: 'signal', vers: 'commande', duree: 0.5 }]);
      }
      if (I.presente && !I.arret && partie.temps - I.t0 > 4 && !I.lent) { I.lent = true; partie.evenement({ type: 'intrusion-lente' }); }
      if (I.arret && !I.degagee) {
        if (!eris.s.estop && !I.relache) { I.relache = true; partie.evenement({ type: 'relache-tot' }); }
        if (partie.temps >= I.fin && !I.repart) {
          I.repart = true;
          gT2.faire([{ marche: [...CHEMIN_INTRUS].reverse().slice(1).concat([[AIDE_ARRIERE.x, AIDE_ARRIERE.z]]), v: 1.1, fin: 'debout', regard: new THREE.Vector3(CIBLE.x, 0, CIBLE.z) }]);
        }
        if (I.repart && (dAxe() > 3.0 || !T2)) {
          I.degagee = true; I.presente = false;
          toast(t({ fr: 'Zone de danger dégagée.', en: 'Danger zone clear.' }), 'ok');
          majMission(true);
        }
      }
    }
  }

  // ---------------------------------------------------------------- inspection (repères cliquables)

  // vanne d'entrée d'eau de la mine de l'unité (arrivée d'eau P474, robinet à bille ; p. 169, étapes 4-5) : repère
  // cliquable du scénario de démarrage (def.vanneEau), comme les points d'inspection ; ouverte, elle le reste
  const VANNE = { id: 'vanne-eau', asm: 'P474', vue: [-3.3, 1.7, 2.3], page: 169, vanne: true,
    t: { fr: 'Arrivée d’eau de la mine : vanne d’entrée de l’unité', en: 'Mine water inlet: unit inlet valve' } };
  const marques = [...TOUS_POINTS, VANNE].map((p) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'insp-m'; b.hidden = true; b.dataset.id = p.id; b.title = t(p.t);
    b.setAttribute('aria-label', t(p.t));
    b.innerHTML = '<span aria-hidden="true">?</span>';
    b.addEventListener('click', () => ouvrirPoint(p));
    $('#vue').appendChild(b);
    return { p, b };
  });
  const posPoint = (p) => {
    if (p.asm) {
      let o = null;
      model.root.traverse((x) => { if (!o && x.userData?.assemblyId === p.asm) o = x; });
      if (o) { const bb = new THREE.Box3().setFromObject(o); return bb.getCenter(new THREE.Vector3()); }
    }
    if (p.part) {
      const o = model.root.userData.parts.find((x) => x.userData.partRef === p.part[0]);
      if (o) { const bb = new THREE.Box3().setFromObject(o); return bb.getCenter(new THREE.Vector3()); }
    }
    return model.root.localToWorld(new THREE.Vector3(...p.ou));
  };
  // fiche d'un point ouverte : son repère s'efface (la caméra cadre ce point au centre) et les autres pâlissent (sim.css)
  function majFicheOuverte() {
    const ouverte = !$('#point').hidden;
    $('#vue').classList.toggle('fiche-ouverte', ouverte);
    for (const m of marques) m.b.classList.toggle('ouvert', ouverte && m.p === pointOuvert);
  }
  new MutationObserver(majFicheOuverte).observe($('#point'), { attributes: true, attributeFilter: ['hidden'] });
  function marquesInspection(on) { marques.forEach((m) => { m.b.hidden = m.p.vanne ? !def?.vanneEau : !on || !pointsDe(def).includes(m.p); }); }
  // position de chaque point gardée tant que la machine ne bouge pas (versionPose) ; le DOM n'est écrit que s'il change
  let versionPose = 0;
  const _q = new THREE.Vector3();
  function majMarques() {
    if (!def?.inspection && !def?.vanneEau) return;
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    const places = [];
    // repère sous le panneau de mission, sous l'écran ERIS ou sous la barre du haut (au téléphone, toucher ce repère
    // ouvrait le menu, ou ne faisait rien sous le titre) : masqué, pour que chaque repère affiché soit cliquable (la liste
    // du panneau donne accès à tous)
    const cv = renderer.domElement.getBoundingClientRect();
    const dessus = [...document.querySelectorAll('#mission, .m-pied .btn, #ce-ecran-boite, #btn-console, #barre > *')].map((x) => x.getBoundingClientRect()).filter((r) => r.width);
    const ecart = matchMedia('(pointer: coarse)').matches ? 46 : 36; // repères de 34 px, 44 px sur écran tactile (sim.css)
    const dansVue = (a, c) => a > 11 && a < w - 11 && c > 11 && c < h - 11; // disque du repère (22 px) entier à l'écran
    for (const m of marques) {
      if (m.b.hidden) continue;
      if (m.v !== versionPose) { m.pt = posPoint(m.p); m.v = versionPose; }
      const q = _q.copy(m.pt).project(camera);
      let x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h;
      const vis = q.z < 1 && dansVue(x, y);
      const sousPanneau = (a, c) => dessus.some((r) => cv.left + a > r.left && cv.left + a < r.right && cv.top + c > r.top && cv.top + c < r.bottom);
      const libre = (a, c) => dansVue(a, c) && !sousPanneau(a, c) && places.every(([u, v]) => Math.hypot(a - u, c - v) >= ecart);
      // repère qui en touche un autre : il va à la place libre la plus proche, d'abord juste à côté du repère touché,
      // puis sur des cercles de plus en plus grands autour de son point, pour que chacun reste cliquable
      if (vis && !sousPanneau(x, y) && !libre(x, y)) {
        const [u, v] = places.find(([a, c]) => Math.hypot(x - a, y - c) < ecart);
        const a0 = Math.hypot(x - u, y - v) > 0.5 ? Math.atan2(y - v, x - u) : 0;
        const essais = [[u + Math.cos(a0) * (ecart + 1), v + Math.sin(a0) * (ecart + 1)]];
        for (let n = 1; n <= 6; n++) {
          for (let k = 0; k < 8; k++) {
            const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4;
            essais.push([x + Math.cos(a) * ecart * n / 2, y + Math.sin(a) * ecart * n / 2]);
          }
        }
        const e = essais.find(([a, c]) => libre(a, c));
        if (e) [x, y] = e;
      }
      const sous = sousPanneau(x, y);
      if (vis && !sous) places.push([x, y]);
      const disp = vis && !sous ? '' : 'none', tr = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      if (m.b.style.display !== disp) m.b.style.display = disp;
      if (m.tr !== tr) { m.tr = tr; m.b.style.transform = tr; }
      // vanne d'eau : ✔ une fois ouverte ; point d'inspection : décision donnée
      const d = m.p.vanne ? (ctx.eauMine ? 'ok' : null) : ctx.insp.decisions[m.p.id], txt = d ? (d === 'ok' ? '✔' : '✖') : '?', titre = t(m.p.t);
      m.b.classList.toggle('fait', !!d);
      if (m.txt !== txt) { m.txt = txt; m.b.querySelector('span').textContent = txt; }
      if (m.b.title !== titre) m.b.title = titre;
      // nom lu par le lecteur d'écran : le point et la décision (« … : conforme » / « … : défaut »)
      const nom = d ? `${titre}${en() ? ':' : ' :'} ${t(m.p.vanne ? 'vanne_ouverte' : d === 'ok' ? 'insp_conforme' : 'insp_defaut')}` : titre;
      if (m.nom !== nom) { m.nom = nom; m.b.setAttribute('aria-label', nom); }
    }
  }
  /**
   * Caméra en cam : où viser pour que le point vu vienne au milieu de ce que la fiche ouverte laisse libre de la vue,
   * au-dessus d'elle ou au-dessous (portrait), à côté de l'écran ERIS ; au centre si la fiche prend presque toute la vue.
   */
  function viser(cam, vu) {
    const R = (s) => $(s).getBoundingClientRect(), V = R('#vue'), F = R('#point'), E = R('#ce-ecran-boite'), H = V.height || 1, milieu = (V.left + V.right) / 2;
    // en haut de la vue, au milieu : la barre, et le bandeau d'état sur un écran bas (mise-en-page.js)
    const flotte = ['#barre', '#etat'].map(R).filter((r) => r.bottom < F.top && r.left < milieu + 60 && r.right > milieu - 60);
    const dessus = [Math.max(V.top, ...flotte.map((r) => r.bottom)), F.top], dessous = [F.bottom, V.bottom];
    const [a, b] = dessus[1] - dessus[0] > dessous[1] - dessous[0] ? dessus : dessous, y = (a + b) / 2;
    const g = vu.clone().sub(cam), L = g.length(), monte = new THREE.Vector3(0, 1, 0).projectOnPlane(g.normalize()).normalize();
    if (b - a > 0.12 * H) {
      const x = E.width && y > E.top && y < E.bottom ? Math.min(milieu, E.left - 24) : milieu, parPixel = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (H / 2);
      const droite = new THREE.Vector3().crossVectors(g, monte);
      g.addScaledVector(monte, (y - V.top - H / 2) * parPixel).addScaledVector(droite, (milieu - x) * parPixel).normalize();
    }
    // bornes des commandes (scene.js) : jamais plus haut que l'horizon ; cible à 1,2 m au moins, donc plus loin que le
    // petit détail regardé de près, sur la même ligne
    g.y = Math.min(g.y, -Math.cos(Math.PI * 0.49) - 0.002);
    return g.setLength(Math.max(1.25, L)).add(cam);
  }
  /**
   * Œil du foreur en cam : où regarder pour que le point vu vienne au milieu de ce que le panneau de mission laisse libre
   * sous lui. Téléphone debout : ce panneau prend toute la largeur, il cachait le haut des flammes à viser. Ailleurs, le point.
   */
  function sousMission(cam, vu) {
    const V = $('#vue').getBoundingClientRect(), M = $('#mission').getBoundingClientRect();
    if (!V.height || M.width < 0.7 * V.width) return vu;
    const bas = Math.min(V.bottom, ...[...document.querySelectorAll('.m-pied .btn, #btn-console')].map((b) => b.getBoundingClientRect()).filter((r) => r.width && r.top > M.bottom).map((r) => r.top));
    const g = vu.clone().sub(cam), L = g.length(), monte = new THREE.Vector3(0, 1, 0).projectOnPlane(g.normalize()).normalize();
    const parPixel = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (V.height / 2);
    return g.addScaledVector(monte, ((M.bottom + bas) / 2 - V.top - V.height / 2) * parPixel).setLength(L).add(cam);
  }
  function ouvrirPoint(p) {
    // défaut visible sur la machine : la caméra vise l'endroit où il se voit
    const vus = p.voir && A_VOIR[p.id];
    const vu = vus ? model.root.localToWorld(vus.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(vus.length)) : posPoint(p);
    const cam = model.root.localToWorld(new THREE.Vector3(...p.vue));
    cam.y = Math.min(GALERIE.toit - 0.3, cam.y);
    cam.z = Math.max(-GALERIE.demiLargeur + 0.3, Math.min(GALERIE.demiLargeur - 0.3, cam.z));
    remplirPoint(p);
    ouvrirFenetre('point');
    majFicheOuverte();
    allerA(cam, viser(cam, vu));
  }
  // contenu de la fiche d'un point (aussi au changement de langue, caméra laissée en place)
  let pointOuvert = null;
  function remplirPoint(p) {
    pointOuvert = p;
    if (p.vanne) { remplirVanne(p); return; }
    if (p.zone) { remplirZone(p.zone); return; }
    const etat = ctx.insp.defauts.has(p.id) ? 'ko' : 'ok', dit = ctx.insp.decisions[p.id];
    const f = $('#point');
    // défaut visible sur la machine (p.voir, inspection-defauts.js) : la fiche dit quoi regarder ; la réponse donnée,
    // elle dit ce qu'il fallait voir, et la réponse reste
    const vu = p.voir && dit;
    f.innerHTML = `<div class="f-tete"><b id="point-t">${esc(t(p.t))}</b><button class="fermer" data-ferme="point" aria-label="${esc(t('fermer'))}">✕</button></div>
      <p class="obs">${vu ? `<b>${esc(t(VERDICT[dit === etat ? 'juste' : 'faux']))}</b> ` : ''}${esc(t(p.voir && !dit ? p.voir : p[etat]))}</p>${p.regle ? `
      <p class="obs">${esc(t(p.regle))}</p>` : ''}
      <p class="note">${esc(t('page'))} ${p.page}</p>
      <div class="btns">${vu ? `<button class="btn" data-ferme="point">${esc(t(VERDICT.suite))}</button>`
    : `<button class="btn ok" data-dec="ok">${esc(t(def?.reponses?.ok || 'conforme'))}</button><button class="btn ko" data-dec="ko">${esc(t(def?.reponses?.ko || 'defaut'))}</button>`}</div>`;
    f.querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => {
      ctx.insp.decisions[p.id] = b.dataset.dec;
      ctx.insp.faits = Object.keys(ctx.insp.decisions).length;
      majMission(true);
      // la démonstration passe d'elle-même à la suite après le dernier point
      if (p.voir && !(demo.actif() && ctx.insp.faits >= pointsDe(def).length)) { remplirPoint(p); f.focus({ preventScroll: true }); return; }
      f.hidden = true;
      rendreFocus();
    }));
  }
  // zone à vérifier avant de rouler (p. 161, étape 4 ; inspection-zone.js) : la caméra se place à l'avant ou à l'arrière
  // de la foreuse, à hauteur d'yeux ; la fiche demande ce qu'on voit, sans le dire
  const direZone = (quoi) => { const [x, ton] = MESSAGES_ZONE[quoi]; toast(t(x), ton); };
  function regarderZone(cote) {
    const s = cote === 'devant' ? 1 : -1, x0 = s * 4.9;
    remplirPoint({ zone: cote });
    ouvrirFenetre('point');
    majFicheOuverte();
    const cam = model.root.localToWorld(new THREE.Vector3(x0, 1.75, 1.35));
    allerA(cam, viser(cam, model.root.localToWorld(new THREE.Vector3(x0 + s * 9, 0.95, 0))));
  }
  function remplirZone(cote) {
    const f = $('#point'), F = FICHES_ZONE[cote];
    f.innerHTML = `<div class="f-tete"><b id="point-t">${esc(t(F.t))}</b><button class="fermer" data-ferme="point" aria-label="${esc(t('fermer'))}">✕</button></div>
      <p class="obs">${esc(t(F.obs))}</p>
      <p class="note">${esc(t('page'))} 161, 39</p>
      <div class="btns"><button class="btn ok" data-zone="libre">${esc(t(REPONSES_ZONE.libre))}</button><button class="btn ko" data-zone="ecarter">${esc(t(REPONSES_ZONE.ecarter))}</button></div>`;
    f.querySelectorAll('[data-zone]').forEach((b) => b.addEventListener('click', () => {
      const r = repondreZone(ctx, partie, cote, b.dataset.zone);
      f.hidden = true;
      if (r === 'part') gT2.faire([{ marche: PLACES_ZONE[def.id][cote].chemin.map(([x, z]) => [CIBLE.x + x, CIBLE.z + z]), v: 1.2, fin: 'debout', regard: new THREE.Vector3(pilote.etat.pose.x, 0, 0) }]);
      if (MESSAGES_ZONE[r]) direZone(r);
      if (ctx.zoneLibre) { toast(t('zone_libre_ok'), 'ok'); vue('operateur'); }
      partie.pas(0);
      majMission(true);
      rendreFocus();
    }));
  }
  // fiche de la vanne d'entrée d'eau : état et commande (p. 169 ; AVIS p. 152)
  function remplirVanne(p) {
    const f = $('#point');
    f.innerHTML = `<div class="f-tete"><b id="point-t">${esc(t(p.t))}</b><button class="fermer" data-ferme="point" aria-label="${esc(t('fermer'))}">✕</button></div>
      <p class="obs">${esc(t('vanne_texte'))}</p>
      <p class="obs"><b>${esc(t(ctx.eauMine ? 'vanne_ouverte' : 'vanne_fermee'))}</b></p>
      <p class="note">${esc(t('page'))} 169, 152</p>
      <div class="btns"><button class="btn ok" data-vanne="1">${esc(t(ctx.eauMine ? 'vanne_fermer' : 'vanne_ouvrir'))}</button></div>`;
    f.querySelector('[data-vanne]').addEventListener('click', () => {
      ctx.eauMine = !ctx.eauMine;
      sons.evt('tige');
      f.hidden = true;
      majMission(true);
      rendreFocus();
    });
  }
  function rendreListe() {
    for (const p of pointsDe(def)) {
      const ko = ctx.insp.defauts.has(p.id), dit = ctx.insp.decisions[p.id] === 'ko';
      // critique : dispositif de sécurité (p. 39, § 2.5.2) ; le bilan nomme le point (detail)
      if (ko && !dit) partie.evenement({ type: 'insp-manque', id: p.id, critique: !!p.critique });
      if (!ko && dit) partie.evenement({ type: 'insp-faux', id: p.id });
    }
    ctx.insp.rendu = true;
  }

  // ---------------------------------------------------------------- caméra

  const VUES = ['operateur', 'ensemble', 'mat', 'haut'];
  let vueCourante = 'operateur';
  let t1Rentre = false;   // le foreur rentre à pied à la télécommande après une marche
  let anim = null;
  /** Caméra vers pos, regard vers cible ; fin : réglage des commandes à l'arrivée ('tete' ou 'orbite', scene.js). */
  function allerA(pos, cible, instant = false, fin = 'orbite') {
    if (instant) { camera.position.copy(pos); controls.target.copy(cible); anim = null; finVue(fin); return; }
    sc.regime('anim');
    anim = { p0: camera.position.clone(), c0: controls.target.clone(), p1: pos.clone(), c1: cible.clone(), k: 0, fin, via: [] };
  }
  /** Arrivée dans une vue. Vue Opérateur : la cible vient à 2 cm devant l'œil, le foreur tourne seulement la tête. */
  function finVue(fin) {
    if (fin === 'tete') {
      const d = controls.target.clone().sub(camera.position).normalize();
      controls.target.copy(camera.position).addScaledVector(d, 0.02);
    }
    sc.regime(fin);
    controls.update();
  }
  /** Position de la caméra en cours d'animation, fraction k du trajet p0 → (points de passage) → p1. */
  function posAnim(k, cible) {
    const pts = [anim.p0, ...anim.via, anim.p1];
    if (pts.length === 2) return cible.lerpVectors(anim.p0, anim.p1, k);
    const L = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); L.push(l); tot += l; }
    let d = k * tot;
    for (let i = 0; i < L.length; i++) {
      if (d <= L[i] || i === L.length - 1) return cible.lerpVectors(pts[i], pts[i + 1], L[i] > 1e-6 ? Math.min(1, d / L[i]) : 1);
      d -= L[i];
    }
    return cible.copy(anim.p1);
  }
  function console3D() {
    const o = model.root.userData.parts.find((x) => x.userData.partRef === '5');
    return o ? new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()) : model.root.localToWorld(new THREE.Vector3(1.6, 0.6, 2));
  }
  function vue(nom, instant = false) {
    if (t1Rentre && !gT1.occupe()) t1Rentre = false;
    if (nom === 'operateur' && !instant && t1Rentre && T1) {
      // le foreur rentre encore à pied à la télécommande : la vue de l'opérateur est à ses yeux, elle le suit jusqu'au
      // poste (retourT1), puis s'y pose (pas de caméra figée au milieu de la galerie)
      vueCourante = 'operateur'; texteVue(); anim = null; sc.regime('anim'); t1SuitCamera = true;
      return;
    }
    vueCourante = nom;
    t1SuitCamera = false;   // le foreur qui retournait à la télécommande y continue à pied, visible
    const a = axeMonde();
    const m = model.root.localToWorld(new THREE.Vector3(0, 1.4, 0));
    let pos, cible;
    if (nom === 'operateur') {
      // aux yeux du foreur (T1), debout derrière la télécommande ERIS sur trépied, hors de la zone de danger, le
      // regard sur le pied du mât
      pos = oeilOperateur();
      const feu = incendie.regard();
      cible = feu ? sousMission(pos, feu) : new THREE.Vector3(a.x - 1.6, 1.1, a.z - 0.3);
    } else if (nom === 'ensemble') {
      // de biais, en avant de la machine, côté opposé à la console, sous la gaine de ventilation (à 1 m de son axe)
      pos = new THREE.Vector3(a.x + 6.5, 2.3, -1.0);
      cible = m;
    } else if (nom === 'mat') {
      pos = new THREE.Vector3(a.x + 1.6, 1.9, Math.min(GALERIE.demiLargeur - 0.4, a.z + 1.8));
      cible = new THREE.Vector3(a.x, 1.6, a.z);
    } else {
      pos = model.root.localToWorld(new THREE.Vector3(-6.5, 3.7, 0.4)); pos.y = GALERIE.toit - 0.2;
      cible = model.root.localToWorld(new THREE.Vector3(2, 0.8, 0));
    }
    pos.x = Math.min(GALERIE.x1 - 0.6, Math.max(GALERIE.x0 + 0.6, pos.x));
    allerA(pos, cible, instant, nom === 'operateur' ? 'tete' : 'orbite');
    texteVue();
  }
  // œil seul sur un téléphone étroit (sim.css, .b-txt) : le nom de la vue reste dans le nom accessible et l'infobulle
  const texteVue = () => {
    const b = $('#btn-vue'), nom = t({ operateur: 'vue_op', ensemble: 'vue_ens', mat: 'vue_mat', haut: 'vue_haut' }[vueCourante]);
    b.innerHTML = `<span aria-hidden="true">👁</span><span class="b-txt"> ${esc(nom)}</span>`;
    b.setAttribute('aria-label', nom); b.title = nom;
  };

  // ---------------------------------------------------------------- interface

  const sons = creerSons();
  sons.auPremierGeste();
  const consoleUI = creerConsole($('#console'), eris, {
    alarmes, img: (p) => `${BASE}equipment/du311-std/${p}`,
    son: (n) => sons.evt(n),
    apresAction: () => { if (partie && !partie.fini) partie.pas(0); },
    extincteur: (g) => incendie.actionneur(g),
  });
  consoleUI.setActif(() => !document.querySelector('.fenetre:not([hidden])'));
  const miseEnPage = creerMiseEnPage();

  const toasts = $('#toasts');
  function toast(texte, ton = 'info') {
    const d = document.createElement('div');
    d.className = `toast ${ton}`;
    d.textContent = texte;
    toasts.prepend(d);
    while (toasts.children.length > 3) toasts.lastChild.remove();
    // le temps de le lire : une demi-seconde par mot, 5 s au moins (un message de 20 mots reste 10 s)
    setTimeout(() => d.remove(), Math.max(5000, 500 * texte.split(/\s+/).length));
  }

  // Bulle d'aide de l'étape en cours (guide.js) : commande en surbrillance et schéma du geste
  // « Montre-moi » : le simulateur prend les commandes à partir du geste affiché (demonstration.js).
  const guide = creerGuide({ eris, ctx, partie: () => partie, def: () => def, toast: (x) => toast(x, 'info'), surMontrer: () => demo.demarrer() });

  // ---------------------------------------------------------------- se déplacer (marche.js)
  // L'apprenant est le foreur (T1) : il quitte la télécommande et marche dans la galerie, la caméra à ses yeux (il
  // n'est donc pas dessiné). La télécommande reste posée sur son trépied, hors de la zone de danger. En sortant, la
  // vue revient à celle d'avant ; le foreur retourne à la télécommande, à pied (ou avec la caméra, vue de l'opérateur).
  let vueAvantMarche = 'operateur', t1SuitCamera = false, bougeDernier = false, dangerPrec = false;
  const marcheur = creerMarche({
    camera, controls, canvas: renderer.domElement, hote: $('#vue'), GALERIE, hSol, hToit: decor.hauteurToit,
    obstacles: () => [{ racine: model.root, machine: true }, ...[...accessoires, ...rechange].map((racine) => ({ racine, machine: false }))],
    cercles: () => (T2 ? [{ x: T2.position.x, z: T2.position.z, r: 0.3 }] : []),
    fenetreOuverte: () => !!document.querySelector('.fenetre:not([hidden])'),
    surBasculer: () => basculerMarche(),
  });
  // lavage au pistolet (lavage/index.js) : le forage sort ses cuttings au collet du trou en cours, le foreur prend le
  // pistolet de lavage au bout de son boyau (arrière droit de la foreuse) et les chasse au jet ; sans lui, le simulateur
  // marche comme avant
  const lavage = await creerLavage({
    scene, camera, renderer, hote: $('#vue'), machine: model.root, rig, train, eris, decor, hSol, cible: CIBLE, collets: COLLETS, galerie: GALERIE,
    solides: () => [...accessoires, ...rechange], marcheur, rendu, toast: (x) => toast(x, 'info'), niveau: QUALITE.niveau, urlModeles: 'modeles/',
    aller: () => allerArroser(),
  }).catch((e) => { console.warn('lavage', e); return null; });
  // Bouton « 💧 Arroser » de la barre (et touche G loin du pistolet) : le foreur va à pied, par un trajet libre autour
  // de la machine, jusqu'au pistolet de lavage accroché à l'arrière droit de la foreuse, la caméra à ses yeux (comme
  // son retour à la télécommande, retourT1) ; arrivé, il passe en marche et prend le pistolet. Rien ne saute.
  let versPistolet = null;   // { g } : pistolet visé pendant le trajet
  function majBoutonArroser() {
    const b = $('#btn-arroser');
    if (!b) return;
    b.hidden = !lavage;
    const lib = t('arroser').replace(/^💧\s*/, '');
    b.title = t('arroser_titre'); b.setAttribute('aria-label', lib);
    b.innerHTML = `<span aria-hidden="true">💧</span><span class="b-lib"> ${esc(lib)}</span>`;
  }
  function allerArroser() {
    if (!lavage || !T1 || versPistolet || incendie.eau()) return;
    if (lavage.etat() === 'tenu') { toast(t('arroser_deja'), 'info'); return; }
    if (lavage.etat() === 'retour') return;
    // la buse pend à l'arrière de la foreuse : personne n'y va tant qu'elle fonctionne (p. 39, 167)
    if (foreuseEnMarche()) {
      toast(`⚠ ${t({ fr: 'Foreuse en marche : arrêter d’abord la rotation et la percussion (Drill Lock désactivé, manettes relâchées), puis aller arroser (p. 39, 167).', en: 'Rig running: stop the rotation and the percussion first (Drill Lock off, joysticks released), then go and hose down (p. 39, 167).' })}`, 'danger');
      return;
    }
    const g = lavage.pistolet.position.clone();
    // déjà en marche et à portée : il le prend
    if (marcheur.actif() && Math.hypot(g.x - camera.position.x, g.z - camera.position.z) < 2.5) { lavage.tentePrendre(); return; }
    // où se tenir : à 0,7 m du pistolet, du côté opposé à la machine (vers le milieu de l'allée)
    const m = model.root.position, d = new THREE.Vector2(g.x - m.x, g.z - m.z);
    if (d.lengthSq() < 1e-6) d.set(0, 1);
    d.setY(d.y + Math.sign(g.z - m.z || 1) * 0.5).normalize();
    const lim = GALERIE.demiLargeur - 0.5;
    const ou = { x: g.x + d.x * 0.7, z: Math.max(-lim, Math.min(lim, g.z + d.y * 0.7)) };
    if (marcheur.actif()) { marcheur.quitter(); majBoutonMarche(); }   // le foreur est sous la caméra (suivreMarcheur)
    anim = null; sc.regime('anim');
    const trajet = marcheur.chemin({ x: T1.position.x, z: T1.position.z }, ou);
    const posture = T1.userData.posture || 'commande';
    gT1.faire([...(posture !== 'debout' ? [{ de: posture, vers: 'debout', duree: 0.4 }] : []), { marche: trajet, v: 1.3, fin: 'debout', regard: g.clone() }]);
    versPistolet = { g };
    t1SuitCamera = true; t1Rentre = false;
    toast(t('arroser_va'), 'info');
  }
  /** Arrivé au pistolet : marche à cet endroit, le regard sur le pistolet, et le pistolet en main. */
  function arriveAuPistolet() {
    const { g } = versPistolet;
    versPistolet = null; t1SuitCamera = false;
    vueAvantMarche = vueCourante === 'marche' ? 'operateur' : vueCourante;
    marcheur.entrer(camera.position.clone(), g.clone());
    majBoutonMarche();
    if (lavage.etat() !== 'tenu') lavage.prend();
  }
  function majBoutonMarche() {
    const b = $('#btn-marche');
    b.setAttribute('aria-pressed', String(marcheur.actif()));
    b.title = t('marche_titre');
    // icône + libellé ; sur téléphone, l'icône seule (le libellé reste lu par aria-label)
    const lib = t('marcher').replace(/^🚶\s*/, '');
    b.setAttribute('aria-label', lib);
    b.innerHTML = `<span aria-hidden="true">🚶</span><span class="b-lib"> ${esc(lib)}</span>`;
  }
  function basculerMarche() {
    if (marcheur.actif()) { sortirMarche(vueAvantMarche); return; }
    vueAvantMarche = vueCourante;
    anim = null; t1SuitCamera = false;
    // le foreur part d'où il est (à la télécommande, ou en chemin pour y retourner), sans saut de posture
    if (T1) gT1.faire([{ de: T1.userData.posture || 'commande', vers: 'debout', duree: 0.4 }]);
    const a = axeMonde();
    marcheur.entrer(oeilOperateur(), vueCourante === 'operateur' ? controls.target.clone() : new THREE.Vector3(a.x - 1.6, 1.1, a.z - 0.3));
    dangerPrec = false;
    majBoutonMarche();
    toast(t('marche_aide'), 'info');
  }
  /** Sortie de la marche vers la vue versVue. instant : sans animation, le foreur est replacé par l'appelant. */
  function sortirMarche(versVue = vueAvantMarche, instant = false) {
    t1SuitCamera = false;
    if (!marcheur.actif()) return;
    marcheur.quitter();
    dangerPrec = false;
    majBoutonMarche();
    if (instant || !T1) { vue(versVue, instant); return; }
    const ici = T1.position.clone();
    // le foreur retourne à la télécommande à pied, par un trajet libre (autour de la machine, jamais à travers)
    const trajet = marcheur.chemin({ x: ici.x, z: ici.z }, POSTE);
    if (versVue === 'operateur') {
      // la vue de l'opérateur est aux yeux du foreur à la télécommande : la caméra reste à ses yeux pendant qu'il
      // y retourne (retourT1), puis se pose à la vue de l'opérateur
      vueCourante = 'operateur'; texteVue(); anim = null; sc.regime('anim');
      gT1.faire([{ marche: trajet, v: 1.25, fin: 'commande', regard: new THREE.Vector3(CIBLE.x, 0, CIBLE.z) }]);
      t1SuitCamera = true; t1Rentre = true;
    } else {
      vue(versVue);
      // la caméra quitte les yeux du foreur sans traverser la machine (par une allée si besoin)
      if (anim) anim.via = marcheur.passage(anim.p0, anim.p1);
      gT1.faire([{ marche: trajet, v: 1.25, fin: 'commande', regard: new THREE.Vector3(CIBLE.x, 0, CIBLE.z) }]);
      t1Rentre = true;
    }
  }
  // Incendie sur la foreuse (feu-page.js) : feu, système extincteur, extincteur portatif, travailleurs qui s'éloignent
  const incendie = creerIncendie({
    scene, machine: model.root, hToit: decor.hauteurToit, leger: QUALITE.niveau !== 'haute', camera, ctx, partie: () => partie, T1, T2, gT1, gT2, marcheur, cible: CIBLE, rendu, toast,
    suivre: () => { t1Rentre = false; if (vueCourante === 'operateur') { anim = null; sc.regime('anim'); t1SuitCamera = true; } },
    quitterMarche: () => { versPistolet = null; if (marcheur.actif()) { marcheur.quitter(); vueCourante = 'operateur'; texteVue(); majBoutonMarche(); } },
    surChange: () => { consoleUI.maj(true); majMission(true); rendu.demander(); },
  });
  // Démonstration (formation) : le simulateur prend les commandes et joue le scénario, geste par geste
  // (demonstration.js). L'opérateur qui marchait revient d'abord à la télécommande, et la démonstration attend chaque
  // fois que l'apprenant repart marcher ; en pause, la simulation est figée et la vue reste libre. Les gestes hors
  // console se font par les commandes mêmes de la page (repère ou ligne de la liste, bouton de la fiche, bouton du
  // panneau de la mission), le temps de lire la fiche avant d'y répondre.
  const LIRE_FICHE = 3.4;   // s : observation d'un point d'inspection, fiche de la vanne, liste des causes
  const demo = creerDemonstration({
    eris, guide, partie: () => partie, def: () => def,
    scenarios: () => SCENARIOS,
    // scénario des alarmes : l'alarme choisie par le formateur dans le menu, comme pour le scénario joué
    // « Reprendre à cette étape » : la même alarme que celle en cours, pas une autre tirée au hasard
    lancer: (id, { reprise = false } = {}) => lancer(id, { panne: id === 'alarme' ? Number(alarmeChoisie) || null : null, meme: reprise ? ctx.panne.def : null, reprise }),
    figer: (on) => { if (on) pauses.add('demo'); else { pauses.delete('demo'); last = performance.now(); } rendu.demander(); },
    // (t1Rentre n'est remis à faux que par vue() ou retourT1() : sans cela, tout geste ultérieur du foreur, comme son
    // signe à l'intrus, passerait pour un retour à pied)
    pret: () => { if (t1Rentre && !gT1.occupe()) t1Rentre = false; return marcheur.actif() ? 'marche' : (t1Rentre || versPistolet) ? 'retour' : true; },
    preparer: () => { if (marcheur.actif()) sortirMarche('operateur'); },
    menu: () => { remplirMenu(); ouvrirFenetre('menu'); },
    son: (n) => sons.evt(n),
    toast,
    apresAction: () => { if (partie && !partie.fini) partie.pas(0); },
    bouge: () => bougeDernier,
    // arrêt d'urgence du scénario « urgence » : c'est la réaction qui est montrée, pas un arrêt donné d'avance (faute
    // « estop ») ; le doigt attend au bouton que la personne entre dans la zone de danger
    attendre: (g) => incendie.attendre(g) || (g.k === 'estop' && g.on && !!def?.intrusion && !ctx.intrusion.presente && !ctx.intrusion.arret),
    actions: {
      ext: (geste) => incendie.actionneur(geste),
      // un point d'inspection : son repère sur la machine (ou sa ligne dans la liste), puis la réponse que demande
      // l'observation lue sur la fiche
      insp: () => {
        const pt = pointsDe(def).find((x) => !ctx.insp.decisions[x.id]);
        if (!pt) return null;
        const rep = marques.find((m) => m.p === pt)?.b;
        // panneau replié et repère caché : la liste est dépliée pour y montrer la ligne du point
        if ($('#mission').classList.contains('plie') && (!rep || rep.hidden || rep.style.display === 'none')) $('#m-plier').click();
        const premier = !ctx.insp.faits;
        return { id: pt.id, fenetre: 'point', etapes: [
          { el: () => (rep && !rep.hidden && rep.style.display !== 'none' ? rep : $(`#m-extra [data-pt="${pt.id}"]`)), lire: premier ? undefined : 1.3 },
          { el: () => $(`#point [data-dec="${ctx.insp.defauts.has(pt.id) ? 'ko' : 'ok'}"]`), lire: LIRE_FICHE },
          ...(pt.voir ? [{ el: () => $('#point .btns [data-ferme]') }] : []),
        ] };
      },
      // bouton du panneau de la mission : vanne d'eau (puis « Ouvrir la vanne » sur sa fiche), cause de l'alarme
      // (la bonne, lue à l'écran Error), zone vérifiée, liste rendue, quasi-accident signalé
      ui: (g) => {
        // panneau replié : déplié si le bouton ne s'y voit pas (au téléphone, l'action reste montrée sous l'étape)
        if ($('#mission').classList.contains('plie') && !$(g.sel)?.getClientRects().length) $('#m-plier').click();
        const clic = (sel, lire) => ({ el: () => $(sel), lire });
        if (g.sel === '#m-vanne') {
          return ctx.eauMine ? null : { id: 'vanne', fenetre: 'point', etapes: [clic('#m-vanne'), clic('#point [data-vanne]', LIRE_FICHE)], fin: () => vue('operateur') };
        }
        // zone : regarder le côté suivant, répondre ce qu'on y voit ; l'aide s'écarte : attendre qu'il soit sorti
        if (g.sel === '#m-zone') {
          const Z = ctx.zone, cote = Z?.suivant();
          if (!cote || Z.part) return null;
          const occupe = Z.occupe(cote);
          return { id: `zone-${cote}-${occupe}`, fenetre: 'point', etapes: [clic('#m-zone'), clic(`#point [data-zone="${occupe ? 'ecarter' : 'libre'}"]`, LIRE_FICHE)] };
        }
        if (g.sel === '#m-extra .diag') return { id: 'cause', etapes: [clic('#m-extra [data-cause="0"]', LIRE_FICHE)] };
        return { id: g.sel, etapes: [clic(g.sel)] };
      },
    },
    surEtat: () => { majMission(true); rendu.demander(); },
    // « Reprendre à cette étape » : pas de la simulation faits d'un coup (comme SIM.avancer)
    avancer: (sec, dt = 1 / 30) => { for (let k = 0; k < Math.round(sec / dt); k++) pasLogique(dt); consoleUI.maj(true); majMission(true); rendu.demander(); },
  });

  /** Le corps du foreur suit la marche, sous la caméra (caché : la caméra est à ses yeux, y compris pendant le
   *  glissement d'entrée en marche). */
  function suivreMarcheur() {
    if (!T1) return;
    const q = camera.position, c = marcheur.cap();
    T1.position.set(q.x - Math.sin(c) * 0.1, hSol(q.x, q.z), q.z - Math.cos(c) * 0.1);
    T1.rotation.y = c;
  }
  /** Retour à la vue de l'opérateur : la caméra reste aux yeux du foreur pendant qu'il marche jusqu'à la
   *  télécommande (il n'est donc pas dessiné), le regard dans le sens de la marche ; arrivé, la vue de l'opérateur. */
  const _oeil = new THREE.Vector3(), _vise = new THREE.Vector3();
  function retourT1(dt) {
    if (!T1) { t1SuitCamera = false; return; }
    if (!gT1.occupe()) { if (versPistolet) { arriveAuPistolet(); return; } t1SuitCamera = false; t1Rentre = false; vue('operateur'); return; }
    const c = T1.rotation.y, fx = Math.sin(c), fz = Math.cos(c);
    _oeil.set(T1.position.x + fx * 0.1, T1.position.y + 1.62, T1.position.z + fz * 0.1);
    _vise.set(_oeil.x + fx * 2, _oeil.y - 0.35, _oeil.z + fz * 2);
    const k = 1 - Math.exp(-dt * 12);
    camera.position.lerp(_oeil, k); controls.target.lerp(_vise, k);
    camera.lookAt(controls.target);
  }
  /** Déplacement, mouvement commandé, rotation ou percussion en cours. */
  function foreuseEnMarche() {
    const s = eris.s, TE = train.E, manettes = !!(s.L.x || s.L.y || s.R.x || s.R.y);
    return s.power && !s.estop && (Math.abs(pilote.etat.mouvement) > 0.005 || Math.abs(TE.rpm) > 0.5 || !!TE.percussion || (bougeDernier && manettes));
  }
  /** Zone de danger (manuel p. 39 : personne dans la zone de l'engin en fonctionnement ; le manuel ne donne pas de
   *  distance, limites de formation du simulateur) : à moins de 1,5 m de la machine, ou de 2,6 m de l'axe de forage,
   *  mât dressé (comme le scénario de l'arrêt d'urgence). Le danger est d'y être pendant que la machine fonctionne (déplacement, mouvement commandé, rotation ou percussion). */
  function surveillerMarche() {
    const q = marcheur.position(), a = axeMonde();
    const dans = marcheur.distanceMachine(q.x, q.z) < 1.5
      || (Math.abs(rig.get('tilt')) < 20 * DEG && Math.hypot(q.x - a.x, q.z - a.z) < 2.6);
    // simulation figée (pause de la démonstration) : rien ne fonctionne
    const danger = dans && !pauses.size && foreuseEnMarche();
    marcheur.majZone(danger ? 'danger' : dans ? 'zone' : 'sure');
    incendie.marche(q, dans);
    if (danger && !dangerPrec) {
      toast(`⚠ ${t('marche_alerte')}`, 'danger');
      if (partie && !partie.fini) partie.evenement({ type: 'operateur-zone' });
    }
    dangerPrec = danger;
  }

  /** Bouton à deux touchers : le premier change le libellé (« Toucher encore pour confirmer ») pendant 5 s, le second
   * lance l'action. cle : clé i18n du libellé normal (rétabli aussi par majTextes si le bouton porte data-t). */
  const confirmations = new Set();   // boutons en attente du second toucher (rétablis au changement de langue)
  function deuxTouchers(b, cle, action) {
    let minuteur = 0;
    const retablir = () => { clearTimeout(minuteur); minuteur = 0; confirmations.delete(retablir); delete b.dataset.confirmer; if (b.isConnected) b.textContent = t(cle); };
    b.addEventListener('click', () => {
      if (b.dataset.confirmer) { retablir(); action(); return; }
      b.dataset.confirmer = '1'; b.textContent = t('confirmer');
      confirmations.add(retablir);
      minuteur = setTimeout(retablir, 5000);
    });
  }

  // Fenêtres : à l'ouverture, le focus va dans la fenêtre ; à la fermeture, il revient à la commande qui l'a ouverte.
  // Pas d'inert ni d'aria-modal : la barre et l'arrêt d'urgence restent utilisables à la souris et au doigt.
  let declencheur = null;
  const fenetreOuverte = () => document.querySelector('.fenetre:not([hidden])');
  function rendreFocus() {
    const d = declencheur;
    declencheur = null;
    if (fenetreOuverte()) return;
    if (d?.isConnected && !d.closest('[hidden]') && d.style.display !== 'none') d.focus({ preventScroll: true });
  }
  function fermerFenetres(rendre = true) {
    document.querySelectorAll('.fenetre').forEach((f) => { f.hidden = true; });
    if (rendre) rendreFocus();
  }
  function ouvrirFenetre(id, focus = true) {
    const a = document.activeElement;
    if (a && a !== document.body && !a.closest('.fenetre')) declencheur = a;
    fermerFenetres(false);
    const f = $(`#${id}`);
    f.hidden = false;
    if (focus) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-ferme]');
    if (f) { $(`#${f.dataset.ferme}`).hidden = true; rendreFocus(); }
  });
  // Tab reste dans la fenêtre ouverte tant que le focus y est
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = document.activeElement?.closest?.('.fenetre:not([hidden])');
    if (!f) return;
    const els = [...f.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((n) => !n.disabled && n.getClientRects().length)
      // un groupe de radios est un seul arrêt de Tab : la radio cochée (ou la première)
      .filter((n, _, t) => n.type !== 'radio' || n === (t.find((x) => x.type === 'radio' && x.name === n.name && x.checked) || t.find((x) => x.type === 'radio' && x.name === n.name)));
    if (!els.length) return;
    const i = els.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); els[els.length - 1].focus(); }
    else if (!e.shiftKey && i === els.length - 1) { e.preventDefault(); els[0].focus(); }
  });
  // Échap ferme les fenêtres ouvertes, sinon réduit l'écran ERIS agrandi
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (document.querySelector('.fenetre:not([hidden])')) fermerFenetres(); else consoleUI.agrandir(false);
  });

  // Barre du haut
  $('#btn-menu').addEventListener('click', () => { remplirMenu(); ouvrirFenetre('menu'); });
  $('#btn-vue').addEventListener('click', () => {
    const suivante = VUES[(VUES.indexOf(vueCourante) + 1) % VUES.length];
    if (marcheur.actif()) sortirMarche(suivante); else vue(suivante);
  });
  $('#btn-marche').addEventListener('click', () => basculerMarche());
  $('#btn-arroser')?.addEventListener('click', () => allerArroser());
  $('#btn-aide').addEventListener('click', () => { remplirAide(); ouvrirFenetre('aide'); });
  $('#btn-qr').addEventListener('click', () => ouvrirFenetre('qr'));
  $('#btn-son').addEventListener('click', () => { sons.basculer(); majTextes(); });
  $('#btn-langue').addEventListener('click', () => {
    changerLangue(en() ? 'fr' : 'en'); majTextes(); majMission(true); remplirMenu(); consoleUI.maj(true);
    dernierMsg = null; // le message de la console est réécrit dans la nouvelle langue au prochain rafraîchissement
    // fenêtres ouvertes réécrites dans la nouvelle langue (sans déplacer la caméra ni enregistrer la partie de nouveau)
    if (!$('#aide').hidden) remplirAide();
    if (!$('#point').hidden && pointOuvert) remplirPoint(pointOuvert);
    if (dernierePartie && (!$('#resultat').hidden || dernierePartie === partie)) afficherResultat(dernierePartie); // ouvert, ou fermé mais à revoir
  });
  $('#btn-console').addEventListener('click', () => {
    const on = document.body.classList.toggle('console-pliee');
    $('#btn-console').setAttribute('aria-expanded', String(!on));
    // libellé selon l'état (sans majTextes, qui recadre la caméra) ; l'écran ERIS agrandi est réduit
    const sp = $('#btn-console span');
    sp.dataset.t = on ? 'deplier' : 'plier'; sp.textContent = t(sp.dataset.t);
    consoleUI.agrandir(false);
  });
  document.querySelectorAll('[name="vitesse"]').forEach((r) => r.addEventListener('change', () => {
    train.E.vitesse = Number(r.value);
    if (!r.matches(':focus-visible')) r.blur();   // choisie à la souris : le clavier revient à la console (Espace)
  }));

  function majTextes() {
    [...confirmations].forEach((r) => r());   // « Toucher encore pour confirmer » revient au libellé normal, dans la nouvelle langue
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    document.title = t('titre'); // titre de l'onglet dans la langue choisie
    $('#btn-son').textContent = sons.muet() ? t('son_off') : t('son_on');
    $('#btn-langue').textContent = en() ? 'FR' : 'EN';
    const sv = $('#seg-vitesse');
    if (sv) { sv.title = t('vitesse_titre'); sv.setAttribute('aria-label', t('vitesse_titre')); }
    $('#btn-son').setAttribute('aria-pressed', String(!sons.muet()));   // « Son » enfoncé : le son est actif
    // noms accessibles et infobulles fixes (✕ des fenêtres, ◀ du site)
    document.querySelectorAll('[data-t-aria]').forEach((n) => n.setAttribute('aria-label', t(n.dataset.tAria)));
    document.querySelectorAll('[data-t-title]').forEach((n) => { n.title = t(n.dataset.tTitle); });
    miseEnPage.majTextes();
    consoleUI.majTemoin();
    demo.majTextes();
    // libellé du bouton de vue seulement : la caméra reste où l'opérateur l'a mise (lancer() place la vue au départ)
    texteVue();
    majBoutonMarche();
    majBoutonArroser();
  }

  // Menu : modèles et scénarios
  function remplirMenu() {
    const m = progres.lire(IDS);
    const b = progres.bilan(m, IDS);
    menuModeles($('#menu-modeles'), t, esc);
    // démonstration (demonstration.js) : tous les scénarios à la suite, ou un seul (bouton à droite de chacun)
    const L = (fr, an) => (en() ? an : fr);
    const demoTitre = L('Démonstration : le simulateur prend les commandes et montre ce scénario', 'Demonstration: the simulator takes the controls and shows this scenario');
    $('#menu-liste').innerHTML = `<p class="bilan">${esc(t('progression', b.reussis, b.total))}</p>
      <button type="button" class="demo-tout" id="menu-demo"><span class="ic" aria-hidden="true">🎓</span><span class="tx"><b>▶ ${esc(L('Démonstration complète', 'Full demonstration'))}</b>
        <small>${esc(L(`Le simulateur prend les commandes et joue les ${SCENARIOS.length} scénarios à la suite : chaque geste est montré sur les manettes et expliqué. Pause et reprise des commandes à tout moment.`,
    `The simulator takes the controls and plays the ${SCENARIOS.length} scenarios in a row: each action is shown on the joysticks and explained. Pause or take the controls at any time.`))}</small></span></button>
      <ol class="scen">${SCENARIOS.map((x, i) => {
      const r = m[x.id];
      const suivant = b.suivant === x.id;
      return `<li class="avec-demo${r?.reussi ? ' reussi' : ''}${suivant ? ' suivant' : ''}"><button data-lancer="${x.id}">
        <span class="ic" aria-hidden="true">${x.icone}</span><span class="tx"><b>${i + 1}. ${esc(t(x.titre))}</b><small>${esc(t(x.desc))}</small></span>
        <span class="res">${r ? `${r.reussi ? '✔ ' : ''}${r.score}/100 · ${esc(t('essais', r.essais))}` : suivant ? esc(t('a_faire')) : ''}</span></button>
        <button type="button" class="scen-demo" data-demo="${x.id}" title="${esc(demoTitre)}" aria-label="${esc(`${L('Démonstration', 'Demonstration')} : ${t(x.titre)}`)}">▶ <span class="dl">${esc(L('Démonstration', 'Demonstration'))}</span><span class="dc">${esc(L('Démo', 'Demo'))}</span></button>${x.panne ? choixAlarme() : ''}</li>`;
    }).join('')}<li class="libre"><button data-lancer=""><span class="ic">🎮</span><span class="tx"><b>${esc(t('libre'))}</b><small>${esc(t('libre_desc'))}</small></span></button></li></ol>
      ${htmlHistorique(progres.historique(IDS).slice(0, 10), SCENARIOS)}
      <button class="btn petit" id="menu-effacer">${esc(t('effacer'))}</button>`;
    $('#menu-liste').querySelectorAll('[data-lancer]').forEach((b) => b.addEventListener('click', () => {
      const n = b.dataset.lancer === 'alarme' ? Number($('#menu-alarme')?.value) || null : null;
      lancer(b.dataset.lancer || null, { panne: n });
    }));
    $('#menu-liste').querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => demo.demontrer(b.dataset.demo)));
    $('#menu-demo').addEventListener('click', () => demo.toutDemontrer());
    // deux touchers : un seul toucher ne peut pas effacer la progression d'un opérateur
    deuxTouchers($('#menu-effacer'), 'effacer', () => { effacerProgression(); toast(t('effacer_ok'), 'ok'); remplirMenu(); });
    remplirQualite();
  }

  // Choix du formateur sous le scénario des alarmes : au hasard, ou une alarme imposée (gardée tant que la page reste)
  let alarmeChoisie = '';
  function choixAlarme() {
    return `<label class="choix-alarme"><span>${esc(t('alarme_choix'))}</span> <select id="menu-alarme">
      <option value="">${esc(t('alarme_hasard'))}</option>${PANNES.map((x) => `<option value="${x.n}"${String(x.n) === alarmeChoisie ? ' selected' : ''}>${esc(t('alarme_no', x.n))}</option>`).join('')}</select></label>`;
  }
  document.addEventListener('change', (ev) => { if (ev.target?.id === 'menu-alarme') alarmeChoisie = ev.target.value; });

  // Menu : qualité de l'image (auto, haute, moyenne, basse), gardée sur l'appareil (qualite.js)
  function remplirQualite() {
    const E = qualite.etat(), nom = (n) => t(`qualite_${n}`);
    $('#menu-qualite').innerHTML = `<h3>${esc(t('qualite'))}</h3>
      <div class="seg" role="radiogroup" aria-label="${esc(t('qualite'))}">${['auto', ...NIVEAUX.slice().reverse()].map((n) => `
        <label><input type="radio" name="qualite" value="${n}"${n === E.choix ? ' checked' : ''}><span>${esc(nom(n))}</span></label>`).join('')}</div>
      <p class="note" id="qualite-note"></p>
      <button class="btn petit" id="qualite-recharger" hidden>${esc(t('qualite_recharger'))}</button>`;
    const note = () => {
      $('#qualite-note').textContent = `${t('qualite_detectee', nom(E.detecte.niveau).toLowerCase())} ${t('qualite_note')}`;
      $('#qualite-recharger').hidden = qualite.prochain() === QUALITE.niveau && !QUALITE.force;
    };
    note();
    $('#menu-qualite').querySelectorAll('[name="qualite"]').forEach((r) => r.addEventListener('change', () => { qualite.choisir(r.value); rendu.demander(); note(); }));
    $('#qualite-recharger').addEventListener('click', () => {
      const u = new URL(location.href);
      u.searchParams.delete('qualite');
      location.replace(u.href);
    });
  }

  function remplirAide() {
    const lignes = en() ? [
      ['Joysticks', 'Drag the round pads (finger or mouse), or keyboard: left W A S D, right arrow keys.'],
      ['Joystick buttons', 'The buttons above each pad, or keys 1 to 5 (left) and 6 to 0 (right), E (right side button). The screen list can be clicked too (except Tram Enable: use its button or key 5).'],
      ['Change mode', 'Hold the Mode key (Q) and push the left joystick left or right (manual p. 124). In the simulator, with the mouse: one click on the Mode key locks it down 🔒, a second click releases it; a quick tap on Q does the same.'],
      ['Tramming (TRAM mode)', 'Hold Tram Enable (bottom button of the left joystick, or key 5) during the whole move and drive with the right joystick (arrow keys); released, tramming stops (manual p. 138). In the simulator, with the mouse: one click on Tram Enable locks it down 🔒, a second click releases it; a quick tap on key 5 does the same. Touch: one finger on Tram Enable, another on the joystick. The manual text (p. 138) names the left joystick; figure U138 on the same page shows the right one, which the simulator follows.'],
      ['Emergency stop', 'Red button or space bar: pressed at once. To release it, hold the button or the space bar 1 s (on the rig it is turned or pulled, p. 46). Then reset it in SYSTEM mode, Error layer (Reset).'],
      ['Camera', 'Operator view: drag to turn your head; zoom in the other views (wheel or pinch). “View” cycles operator, overview, mast and top views.'],
      ['Walk', '“🚶 Walk” (or M) takes you away from the remote: you walk around the drift at eye level, as the driller. Drag to look around; move with W A S D (forward, back, side steps) or the arrow keys (forward, back, turn), the on-screen arrows or the wheel; I K, J L and U O do the same. Walls and the rig stop you. The ERIS remote stays on its tripod, outside the danger zone, and the on-screen console still works. Nobody may stand in the danger zone of the rig while it is running (p. 39); the manual gives no distance, the simulator limit is 1.5 m from the rig (2.6 m from the drill axis): it is a critical fault in the scenarios. M, Esc or “Back to remote” to go back.'],
      ['Demonstration', '“▶ Demonstration” (scenario menu, mission panel, or “Show me” in the help bubble): the simulator takes the controls and plays the scenario one action at a time; a finger shows the control used, the joystick moves, and the bubble explains the action. “Full demonstration” plays every scenario in a row. Pause freezes the rig (the view stays free); touching any console control gives you the controls back. A demonstrated scenario does not count in your progress.'],
      ['Penetration', 'Rock penetration can run faster (×1 to ×20, ×10 by default): a rod drilled at ×1 takes about three minutes. Every handling motion (feed, rotation, slip plate, arm, carousel) stays in real time.'],
      ['Sources', 'Sandvik DU311 operator’s manual (Tier3, fr-FR 7, 2026-08-04) and parts manual (s/n 10703). Speeds and pressures come from the hydraulic circuit of the parts manual; some values are estimated.'],
    ] : [
      ['Manettes', 'Glisser les pastilles rondes (doigt ou souris), ou au clavier : gauche W A S D, droite flèches.'],
      ['Boutons des manettes', 'Les boutons au-dessus de chaque pastille, ou les touches 1 à 5 (gauche) et 6 à 0 (droite), E (bouton de côté droit). La liste de l’écran se clique aussi (sauf Tram Enable : son bouton ou la touche 5).'],
      ['Changer de mode', 'Maintenir la touche Mode (Q) et pousser la manette gauche vers la gauche ou la droite (manuel p. 124). Dans le simulateur, à la souris : un clic sur la touche Mode la verrouille enfoncée 🔒, un second clic la relâche ; un appui bref sur Q fait de même.'],
      ['Déplacement (mode TRAM)', 'Tenir Tram Enable (bouton du bas de la manette gauche, ou touche 5) pendant tout le déplacement et piloter avec la manette droite (flèches) ; relâché, le déplacement s’arrête (manuel p. 138). Dans le simulateur, à la souris : un clic sur Tram Enable le verrouille enfoncé 🔒, un second clic le relâche ; un appui bref sur 5 fait de même. Au doigt : un doigt sur Tram Enable, un autre sur la manette. Le texte du manuel (p. 138) nomme la manette gauche ; la figure U138 de la même page montre la droite, que le simulateur suit.'],
      ['Arrêt d’urgence', 'Bouton rouge ou barre d’espace : enfoncé aussitôt. Pour le relâcher, tenir le bouton ou la barre d’espace 1 s (sur la machine, on le tourne ou on le tire, p. 46). Le réinitialiser ensuite en mode SYSTEM, couche Error (Reset).'],
      ['Caméra', 'Vue Opérateur : glisser pour tourner la tête ; zoom dans les autres vues (molette ou pincer). « Vue » passe de l’opérateur à l’ensemble, au mât et au-dessus.'],
      ['Se déplacer', '« 🚶 Se déplacer » (ou M) fait quitter la télécommande : vous marchez dans la galerie à hauteur d’yeux, comme le foreur. Glisser pour tourner la tête ; avancer avec W A S D (avancer, reculer, pas de côté) ou les flèches du clavier (avancer, reculer, tourner), les flèches à l’écran ou la molette ; I K, J L et U O font de même. Les parois et la foreuse arrêtent le pas. La télécommande ERIS reste sur son trépied, hors de la zone de danger, et la console à l’écran reste utilisable. Personne ne doit se tenir dans la zone de danger de la machine pendant qu’elle fonctionne (p. 39) ; le manuel ne donne pas de distance, la limite du simulateur est de 1,5 m de la machine (2,6 m de l’axe de forage) : c’est une faute critique dans les scénarios. M, Échap ou « Revenir à la télécommande » pour revenir.'],
      ['Démonstration', '« ▶ Démonstration » (menu des scénarios, panneau de la mission ou « Montre-moi » de la bulle d’aide) : le simulateur prend les commandes et joue le scénario geste par geste ; un doigt montre la commande utilisée, la manette bouge et la bulle explique le geste. « Démonstration complète » joue tous les scénarios à la suite. Pause fige la machine (la vue reste libre) ; toucher une commande de la console vous rend les commandes. Un scénario montré ne compte pas dans votre progression.'],
      ['Pénétration', 'La pénétration dans le roc peut aller plus vite (×1 à ×20, ×10 par défaut) : une tige forée à ×1 prend environ trois minutes. Chaque manœuvre (avance, rotation, plaque, bras, carrousel) reste en temps réel.'],
      ['Sources', 'Manuel de l’utilisateur Sandvik DU311 (Tier3, fr-FR 7, 2026-08-04) et manuel de pièces (s/n 10703). Vitesses et pressions tirées du circuit hydraulique du manuel de pièces ; certaines valeurs sont estimées.'],
    ];
    if (lavage) lignes.splice(lignes.length - 2, 0, lavage.aide());   // après « Se déplacer »
    lignes.splice(lignes.length - 1, 0, ...lignesCommunes());         // avant les sources
    lignes.unshift([t('debut'), texteDebut(SCENARIOS, 'demarrer')]);
    $('#aide-corps').innerHTML = `<dl>${lignes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="note"><a href="${BASE}#du311-std.utilisation" target="_blank" rel="noopener">${en() ? 'Open the operator’s manual' : 'Ouvrir le manuel de l’utilisateur'}</a> · <a href="${BASE}#du311-std.P010" target="_blank" rel="noopener">${en() ? 'DU311 parts in 3D' : 'Pièces du DU311 en 3D'}</a><br>${esc(t('aide_reseau'))}</p>`;
  }

  // Panneau de la mission
  let derniereMission = '';
  function majMission(force = false) {
    if (!def || !partie) return;
    const etapes = def.etapes.map((x, i) => `<li class="${i < partie.etape ? 'fait' : i === partie.etape ? 'cours' : ''}">${esc(t(x.t))} <small>${esc(t('page'))}\u00a0${x.page}</small></li>`).join('');
    let extra = '';
    if (def.inspection) {
      // liste rendue : à côté de la réponse donnée, la réponse attendue (✔ conforme, ✖ défaut)
      const attendu = (p) => (ctx.insp.rendu ? ` <small class="attendu">${esc(t('insp_attendu'))} ${ctx.insp.defauts.has(p.id) ? '✖' : '✔'}</small>` : '');
      extra = `<div class="insp-liste">${pointsDe(def).map((p) => { const d = ctx.insp.decisions[p.id]; return `<button class="insp-l ${d || ''}" data-pt="${p.id}">${d === 'ok' ? '✔' : d === 'ko' ? '✖' : '○'} ${esc(t(p.t))}${attendu(p)}</button>`; }).join('')}</div>
        ${ctx.insp.faits >= pointsDe(def).length && !ctx.insp.rendu ? `<button class="btn" id="insp-rendre">${en() ? 'Hand in the checklist' : 'Rendre la liste'}</button>` : ''}`;
    }
    if (def.panne && ctx.panne.declenchee && !ctx.panne.trouvee && eris.s.mode === 'system' && eris.couche() === 'error') {
      const P = ctx.panne.def;
      const choix = [{ x: P.cause, bon: true }, ...P.faux.map((x) => ({ x, bon: false }))];
      if (!ctx.panne.ordre) ctx.panne.ordre = choix.map((_, i) => i).sort(() => Math.random() - 0.5);
      // une cause choisie à tort reste marquée ✖ et ne se choisit plus
      // nom de l'alarme dans la question : au téléphone, le panneau ou l'écran ERIS réduit ne le montrent pas ailleurs
      const nomAl = alarmes.get(P.n), nomA = (en() && nomAl?.nom_en) || nomAl?.nom || '';
      extra = `<div class="diag"><b>${en() ? 'Alarm' : 'Alarme'} ${P.n}${nomA ? ` (${esc(nomA)})` : ''}${en() ? ': what is the cause?' : ' : quelle est la cause ?'}</b>${ctx.panne.ordre.map((i) => { const faux = ctx.panne.faux.has(i); return `<button class="btn petit${faux ? ' faux' : ''}" data-cause="${i}"${faux ? ' disabled' : ''}>${faux ? '✖ ' : ''}${esc(t(choix[i].x)).replace(/(\d) (?=°)/g, '$1\u00a0')}</button>`; }).join('')}</div>`;
    }
    // vanne d'eau de la mine (scénario de démarrage) : accès au repère depuis le panneau
    // zone exempte de personnes et d'obstacles (p. 161, étape 4) : un bouton par côté à l'étape qui la demande, celui du
    // côté à regarder d'abord (m-zone)
    if (def.etapes[partie.etape]?.zone && !ctx.zoneLibre) {
      const suivant = ctx.zone.suivant();
      extra = COTES.map((c) => `<button class="btn" id="m-zone${c === suivant ? '' : `-${c}`}" data-cote="${c}">${ctx.zone.vus.has(c) ? '✔ ' : ''}${esc(t(FICHES_ZONE[c].bouton))}</button>`).join(' ');
    }
    if (def.vanneEau) extra = `<button class="btn petit" id="m-vanne">${ctx.eauMine ? '✔ ' : ''}${esc(t(VANNE.t))}</button>`;
    // cause trouvée : les gestes avant le travail (p. 47 à 50), puis le verrou à retirer (intervention.js)
    if (def.panne && ctx.panne.trouvee) {
      const P = ctx.panne, bouton = (id, fait) => `<button class="btn" id="m-${id}" data-travail="${id}">${fait ? '✔ ' : ''}${esc(t(BOUTONS[id]))}</button>`;
      extra = P.corrigee ? `${P.cadenas ? bouton('retirer') : ''}<p class="ok-txt">✔ ${esc(t(P.def.correctif))}</p>`
        : P.gestes.map((id) => bouton(id, id === 'cadenas' ? P.cadenas : id === 'purger' && P.purge)).join('');
    }
    // rien n'annonce le travailleur avant l'arrêt d'urgence (c'est la réaction qui est évaluée) ; après, une ligne neutre
    if (def.intrusion && ctx.intrusion.arret && !ctx.intrusion.degagee) extra = `<p class="note">${esc(t('arret_attente'))}</p>`;
    // machine arrêtée sans danger (arrêt d'urgence, faute « estop » ; console éteinte, pompe coupée) : la remettre en marche
    // pour reprendre le travail
    const alerte = eris.s.estop || eris.s.alarmes.length;
    if (def.intrusion && ctx.intrusion.coupe && !ctx.intrusion.declenchee && !(eris.s.pompe && !alerte)) extra = `<p class="note">${esc(t(alerte ? 'reprise_attente' : 'reprise_arret'))}</p>`;
    // dernière étape : signaler le quasi-accident au superviseur (p. 32)
    if (def.intrusion && ctx.intrusion.arret && partie.etape === def.etapes.length - 1 && !ctx.signale) extra = `<button class="btn" id="m-signaler">${esc(t('signaler'))}</button>`;
    if (def.feu) extra = incendie.panneau(esc);
    const fautes = partie.fautes.map((f) => `<li>−${f.pts} ${esc(t(f.t))}</li>`).join('');
    const html = `${etapes}|${extra}|${fautes}|${lang()}`;
    if (!force && html === derniereMission) return;
    derniereMission = html;
    $('#m-titre').textContent = t(def.titre);
    $('#m-desc').textContent = `${def.avis ? `⚠ ${t(def.avis)} ` : ''}${t(def.desc)}${def.regle ? ` ${t(def.regle)}` : ''}`;
    $('#m-etapes').innerHTML = etapes;
    $('#m-extra').innerHTML = extra;
    // bouton d'action de l'étape (vanne, zone vérifiée, signalement) : en tête du panneau sur toutes les tailles (sim.css),
    // sous le titre, pour que l'apprenant le voie sans faire défiler la liste des étapes
    $('#m-extra').classList.toggle('tete', /\bid="m-(zone|vanne|signaler|cadenas|retirer|feu-viser|feu-signaler)"/.test(extra));
    $('#m-fautes').innerHTML = fautes ? `<ul>${fautes}</ul>` : '';
    $('#m-extra').querySelectorAll('[data-pt]').forEach((b) => b.addEventListener('click', () => ouvrirPoint(TOUS_POINTS.find((p) => p.id === b.dataset.pt))));
    $('#insp-rendre')?.addEventListener('click', () => { rendreListe(); partie.pas(0); });
    $('#m-extra').querySelectorAll('[data-cause]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.cause === '0') { ctx.panne.trouvee = true; partie.pas(0); } else {
        ctx.panne.faux.add(Number(b.dataset.cause));
        ctx.panne.erreurs += 1;
        partie.evenement({ type: 'mauvaise-cause', n: ctx.panne.erreurs });
      }
      majMission(true);
    }));
    $('#m-extra').querySelectorAll('[data-travail]').forEach((b) => b.addEventListener('click', () => {
      const r = intervenir(ctx, partie, b.dataset.travail), [x, ton] = MESSAGES[r] ?? [ctx.panne.def.correctif, 'ok'];
      toast(t(x), ton);
      partie.pas(0);
      majMission(true);
    }));
    $('#m-vanne')?.addEventListener('click', () => ouvrirPoint(VANNE));
    incendie.brancher($('#m-extra'));
    $('#m-extra').querySelectorAll('[data-cote]').forEach((b) => b.addEventListener('click', () => regarderZone(b.dataset.cote)));
    $('#m-signaler')?.addEventListener('click', () => { ctx.signale = true; toast(t('signale_ok'), 'ok'); partie.pas(0); majMission(true); });
    miseEnPage.mission(partie, def);
  }
  $('#m-plier').addEventListener('click', () => { const on = $('#mission').classList.toggle('plie'); $('#m-plier').setAttribute('aria-expanded', String(!on)); });
  deuxTouchers($('#m-stop'), 'abandonner', () => { if (partie && !partie.fini) partie.abandonner(); });

  let dernierePartie = null, derniereDemo = null;
  function finPartie(p) {
    // la démonstration a-t-elle joué dans cette partie ? (demonstration.js)
    const D = demo.finPartie(p);
    // un scénario arrêté par l'apprenant, ou joué par la démonstration, n'est pas enregistré dans sa progression ;
    // l'historique s'écrit après la meilleure note (progres.garder), dans cet ordre
    if (def && !p.abandon && !D.joue) {
      progres.garder(def.id, p.note, p.reussi, IDS);
      progres.ajouterHistorique(def.id, p.note, p.reussi, p.temps, undefined, undefined, !!p.aide);
    }
    sons.evt(p.reussi ? 'reussi' : 'faute');
    // démonstration complète : le scénario suivant se lance de lui-même (annoncé dans le bandeau), sans fenêtre
    if (D.suite) { majMission(true); return; }
    dernierePartie = p; derniereDemo = D;
    afficherResultat(p);
    ouvrirFenetre('resultat');
    majMission(true);
  }
  // fenêtre du résultat (aussi au changement de langue : la partie n'est pas enregistrée de nouveau) : bilan.js, le même
  // que celui de la DU311-T
  function afficherResultat(p) {
    const suivant = IDS[IDS.indexOf(def.id) + 1];
    const D = derniereDemo || {};
    // scénario montré jusqu'au bout par la démonstration : à l'apprenant de le faire
    if (D.demo && p.reussi) { afficherFinDemo(p, D, suivant); return; }
    $('#resultat').innerHTML = htmlBilan(p, def, { suivant: !!suivant, demoJouee: !!D.joue });
    // recommencer garde l'alarme imposée par le formateur
    $('#resultat').querySelector('[data-r="re"]').addEventListener('click', () => lancer(def.id, { panne: ctx.panne.impose }));
    $('#resultat').querySelector('[data-r="suiv"]')?.addEventListener('click', () => lancer(suivant));
    $('#resultat').querySelector('[data-r="menu"]').addEventListener('click', () => { remplirMenu(); ouvrirFenetre('menu'); });
  }
  /** Fenêtre de fin d'une démonstration (D : demo.finPartie) : pas de note, « à vous maintenant ». */
  function afficherFinDemo(p, D, suivant) {
    const L = (fr, an) => (en() ? an : fr);
    const detail = D.fin ? `${IDS.length} ${L('scénarios montrés', 'scenarios shown')}` : `${t('temps')} ${mmss(p.temps)} · ${t('etapes')} ${p.etape}/${def.etapes.length}`;
    const boutons = (D.fin ? [['premier', L('À vous : commencer le scénario 1', 'Your turn: start scenario 1'), true], ['menu', t('menu')]]
      : [['re', L('À vous : faire ce scénario', 'Your turn: do this scenario'), true], suivant && ['demo-suiv', `▶ ${L('Démonstration suivante', 'Next demonstration')}`], ['menu', t('menu')]]).filter(Boolean);
    $('#resultat').innerHTML = `<div class="f-tete"><b id="resultat-t">${esc(D.fin ? L('Démonstration complète', 'Full demonstration') : t(def.titre))}</b><button class="fermer" data-ferme="resultat" aria-label="${esc(t('fermer'))}">✕</button></div>
      <div class="res-tete demo"><span class="res-note">▶</span><span>${esc(D.fin ? L('Démonstration complète terminée', 'Full demonstration finished') : L('Démonstration terminée', 'Demonstration finished'))}<br><small>${esc(detail)}</small></span></div>
      <p class="demo-note">${esc(D.fin ? L('À vous maintenant : refaites les scénarios dans l’ordre, la bulle « Comment faire » vous guide à chaque étape. Une démonstration ne compte pas dans votre progression.', 'Your turn now: do the scenarios in order, the “How to” bubble guides you at each step. A demonstration does not count in your progress.')
    : L('À vous maintenant : refaites ce scénario, la bulle « Comment faire » vous guide à chaque étape. Une démonstration ne compte pas dans votre progression.', 'Your turn now: do this scenario yourself, the “How to” bubble guides you at each step. A demonstration does not count in your progress.'))}</p>
      ${p.fautes.length ? `<h4>${esc(t('fautes'))}</h4>${listeFautes(p, def)}` : ''}
      <div class="btns">${boutons.map(([r, lib, prim]) => `<button class="btn${prim ? ' prim' : ''}" data-r="${r}">${esc(lib)}</button>`).join('')}</div>`;
    const sur = (r, f) => $('#resultat').querySelector(`[data-r="${r}"]`)?.addEventListener('click', f);
    sur('re', () => lancer(def.id, { panne: ctx.panne.impose }));
    sur('demo-suiv', () => demo.demontrer(suivant));
    sur('premier', () => lancer(IDS[0]));
    sur('menu', () => { remplirMenu(); ouvrirFenetre('menu'); });
  }

  // ---------------------------------------------------------------- boucle

  let dernierMsg = null, dernierMsgPilote = null;
  let last = performance.now();
  let uiT = 0;
  // poulie et volant du surpresseur, entraînés par le compresseur
  const POULIE = ['sheave', 'flywheel'];
  const poulies = rig.objects.filter((e) => rig.bodyNames(e.body).some((n) => POULIE.includes(n))).map((e) => e.obj);
  function pasLogique(dt) {
    const p0 = model.root.position.clone();
    demo.pas(dt);   // la démonstration, si elle a les commandes, agit avant le pilote
    const bouge = pilote.pas(dt);
    bougeDernier = bouge;
    ctx.e = train.etat();
    surveillerScenario(dt);
    if (partie && !partie.fini) partie.pas(dt);
    // la caméra suit la machine quand elle se déplace (vue opérateur : il reste à la télécommande)
    const d = model.root.position.clone().sub(p0);
    // (vue opérateur, marche, retour à pied : l'œil reste où il est ; en régime « tête », la cible est à 2 cm devant
    // l'œil et OrbitControls replacerait la caméra derrière elle : déplacer la cible entraînerait l'opérateur avec la
    // machine)
    if (d.lengthSq() > 0 && vueCourante !== 'operateur' && !marcheur.actif() && !t1SuitCamera) {
      camera.position.add(d);
      controls.target.add(d);
      if (anim) { anim.p1.add(d); anim.c1.add(d); }
    }
    // compresseur seul : poulie et volant seulement, sans replacer le train de tiges ni refaire les ombres
    if (!bouge && rig.seulement(POULIE)) rig.applyBodies(POULIE);
    else if (bouge || rig.dirty) { rig.apply(); train.placer(); sc.ombres.demander(); versionPose++; rendu.demander(); }
    // gestes des travailleurs (marche, postures)
    if (gT1.pas(dt) | gT2.pas(dt)) { sc.ombres.demander(); rendu.demander(); }
    majSolActif();
    // poussière et projections au collet (p. 77, 186, 215, 217) : air dans le trou en cours (taillant dans le trou ou
    // en percussion) ; l'eau rabat la poussière et projette des gouttes. Au pas de la logique : rien n'avance pendant
    // une pause.
    const E = train.E, s = eris.s;
    const air = (s.air || s.collar) && s.compresseur && !s.estop && !!E.trou && (E.percussion || train.dansTrou());
    if (effets.maj(dt, { air, percussion: E.percussion, kEau: Math.min(1, train.debitEau(s) / EAU_LPM_MIN), trou: E.trou, debris: E.debris })) rendu.demander();
    incendie.image(dt);
    lavage?.pas(dt);
    return bouge;
  }
  /** Eau et déblais autour du trou en cours, jamais en arrière : les déblais s'étendent avec la profondeur forée
   * (sous percussion seulement), l'eau avec l'eau réellement injectée (train.js, E.trou.eau ; pleine étendue à 60 l,
   * estimé : environ 6 m forés au réglage par défaut). Forage à sec : le sol ne se mouille pas (p. 186). */
  function majSolActif() {
    const U = decor.uniforms, d = train.profondeur();
    U.uDeblaisActif.value = Math.max(U.uDeblaisActif.value, Math.min(1, d / 2.5));
    U.uEauActif.value = Math.max(U.uEauActif.value, Math.min(1, (train.E.trou?.eau ?? 0) / 60));
  }
  const _bp = new THREE.Box3(), _sp = new THREE.Sphere(), _fr = new THREE.Frustum(), _pv = new THREE.Matrix4();
  /** Poulie ou volant dans le champ de la caméra ? (sinon leur rotation ne demande pas d'image) */
  function poulieVue() {
    if (!poulies.length) return false;
    _bp.makeEmpty();
    for (const o of poulies) _bp.expandByObject(o);
    _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    return _fr.setFromProjectionMatrix(_pv).intersectsSphere(_bp.getBoundingSphere(_sp));
  }
  const SILENCE = { pompe: false, debit: 0, compresseur: false, air: false, rpm: 0, frappe: false, klaxon: false, alarme: false, deplacement: false, feu: 0, poudre: false };
  let erreurs = 0, rendPrec = null, tPoulie = 0;
  function frame(now) {
    // l'image suivante est demandée d'abord : une erreur dans celle-ci n'arrête pas la boucle. Un seul message à
    // l'utilisateur ; la console garde les trois premières erreurs (une erreur répétée à chaque image la noierait).
    requestAnimationFrame(frame);
    try { image(now); } catch (e) {
      if (erreurs < 3) console.error(e);
      if (erreurs++ === 0) toast(t('erreur_boucle'), 'danger');
    }
  }
  function image(now) {
    const dtReel = Math.max(0, (now - last) / 1000);
    last = now;
    const dt = Math.min(0.1, dtReel); // caméra, feux et sons
    consoleUI.majAmpli(now);
    demo.image(now);
    // affichage interrompu : rien n'avance, sons coupés (main.js, contexte)
    if (pauses.has('contexte')) { sons.maj(SILENCE, dt); rendPrec = null; return; }
    // aide, menu, code QR ou réglages (☰) ouverts pendant un scénario : la partie attend (chrono figé), rien n'arrive
    // derrière la fenêtre ; les fenêtres de l'exercice (inspection, bilan) n'arrêtent rien
    if (partie && !partie.fini && ['#aide', '#menu', '#qr', '#tiroir'].some((f) => !$(f).hidden)) pauses.add('fenetre'); else pauses.delete('fenetre');
    // logique en sous-pas d'au plus 0,05 s (boucle.js) : le temps simulé suit le temps réel jusqu'à 4 images/s
    if (!pauses.size) avancerLogique(dtReel, pasLogique);
    // caméra
    if (anim) {
      anim.k = Math.min(1, anim.k + dt / 0.9);
      const k = anim.k < 0.5 ? 2 * anim.k * anim.k : 1 - (-2 * anim.k + 2) ** 2 / 2;
      posAnim(k, camera.position);
      controls.target.lerpVectors(anim.c0, anim.c1, k);
      if (anim.k >= 1) { const f = anim.fin; anim = null; finVue(f); }
    }
    // en marche, la caméra est aux yeux de l'opérateur qui se déplace (marche.js) ; sinon, vue orbitale
    if (marcheur.actif()) { marcheur.avancer(dt, now); suivreMarcheur(); surveillerMarche(); }
    else { controls.update(); sc.garder(); }
    lavage?.image(dt, now, pauses.size > 0); // pause (démonstration, essais, contexte) : l'eau se fige aussi
    if (t1SuitCamera) retourT1(dt);
    // vue de l'opérateur : la caméra est aux yeux de T1, qui n'est alors pas dessiné
    if (T1) {
      teteT1.copy(T1.position).y += 1.55;
      if (montrerT1(Math.hypot(camera.position.x - teteT1.x, camera.position.z - teteT1.z) > 0.45 || Math.abs(camera.position.y - teteT1.y) > 0.6)) rendu.demander();
    }
    // feux de la machine : travail (Drill Light), recul, arrière, stroboscope de déplacement, voyants
    if (feux.maj(dt, { power: eris.s.power, eclairage: eris.s.eclairage, estop: eris.s.estop, mouvement: pilote.etat.mouvement })) rendu.demander();
    // compresseur en marche : la poulie tourne (2 tr/s à l'écran), image à refaire si elle est dans le champ, 30 fois
    // par seconde au plus quand rien d'autre ne bouge
    if (eris.s.compresseur && !eris.s.estop && !pauses.size && now - tPoulie >= 1000 / 30 - 4 && poulieVue()) { tPoulie = now; rendu.demander(); }
    // taille des particules de poussière à l'écran (effets.js, avancées par la logique)
    if (effets.vivantes()) effets.taille(renderer.domElement.height, camera.fov);
    incendie.taille(renderer.domElement.height, camera.fov);
    // laser d'alignement : console allumée et bouton Laser (p. 137) ; recalculé seulement si un module a bougé
    if (laser.maj(eris.s.power && eris.s.laser)) rendu.demander();
    // signaux de déplacement du panneau ERIS (p. 30) : alarme de déplacement et témoin orange, tant que la machine se
    // déplace (vers l'avant ou l'arrière) ; ils se taisent et s'éteignent à l'arrêt
    const deplacement = !!(eris.s.power && !eris.s.estop && Math.abs(pilote.etat.mouvement) > 0.01);
    consoleUI.temoinDeplacement(deplacement);
    // sons
    // simulation figée (pause de la démonstration) : plus rien ne bouge ni ne sonne, les moteurs tournent
    const TE = train.E, fige = pauses.size > 0;
    sons.maj({
      pompe: eris.s.power && eris.s.pompe && !eris.s.estop, debit: fige ? 0 : pilote.etat.debit, compresseur: eris.s.compresseur && !eris.s.estop,
      air: !fige && (eris.s.air || eris.s.collar) && eris.s.compresseur && !eris.s.estop, rpm: fige ? 0 : Math.abs(TE.rpm),
      frappe: !fige && TE.percussion,
      klaxon: !fige && eris.s.klaxon > 0, alarme: !fige && eris.s.alarmes.length > 0 && !eris.s.silence, deplacement: !fige && deplacement, ...(fige ? {} : incendie.son()),
    }, dt);
    if (sc.ombres.avant(now)) rendu.demander();
    // image dessinée seulement si elle change (boucle.js) ; sinon le canevas garde la précédente
    if (rendu.faut(now)) {
      renderer.render(scene, camera);
      // durée des images dessinées à la suite : le rapport de pixels baisse une fois si elles sont trop lentes
      if (rendPrec !== null) qualite.mesurer(now - rendPrec, now);
      rendPrec = now;
      majMarques();
    } else if (!rendu.enAttente()) rendPrec = null;
    majInterface(now);
  }
  /** Interface (10 fois par seconde) : console, messages, bandeau d'état, chrono et panneau de la mission. */
  let sigConsole = '';
  function majInterface(now) {
    if (now - uiT <= 100) return;
    uiT = now;
    consoleUI.maj();
    // état de la console changé (laser, feux, modes…) : image à refaire, même pour un effet qui ne la demande pas
    let sig = '';
    for (const k in eris.s) { const v = eris.s[k]; if (typeof v !== 'object' || v === null) sig += `${v}|`; }
    if (sig !== sigConsole) { sigConsole = sig; rendu.demander(); }
    const m = eris.s.message;
    if (m && m !== dernierMsg) { dernierMsg = m; $('#ce-msg').textContent = messageEris(m.texte, T, eris.s.action); $('#ce-msg').className = `ce-msg ${m.ton}`; }
    else if (!m && dernierMsg) { dernierMsg = null; $('#ce-msg').textContent = ''; }
    const pm = pilote.etat.msg;
    if (pm && pm !== dernierMsgPilote) { dernierMsgPilote = pm; toast(pm.texte, pm.ton); }
    majEtat();
    if (partie) {
      const s = Math.floor(partie.temps);
      const chrono = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if ($('#m-temps').textContent !== chrono) $('#m-temps').textContent = chrono;
      majMission();
    }
    // bulle d'aide de l'étape en cours (guide.js)
    guide.maj();
  }

  // bandeau d'état : profondeur et tiges (angles du mât en mode SETUP), état du train (percussion, STAGE, plaque, pinces)
  let dernierEtat = '';
  function majEtat() {
    const e = ctx.e, d = e.profondeur;
    const train_ = [];
    if (e.percussion) train_.push(t('percussion'));
    if (e.stage) train_.push(`STAGE ${e.stage}`);
    // méplats dans la fenêtre de la plaque (le DU311 de base n'a pas l'aide à l'arrêt de l'avance, en option p. 200)
    if (e.aligne && e.plaque !== 'engagee' && !e.percussion) train_.push(t('meplats'));
    if (e.plaque === 'engagee') train_.push(t('plaque_engagee'));
    if (e.pinceSur !== null) train_.push(t(e.pince === 'serree' ? 'pinces_serrees' : e.pince === 'guide' ? 'pinces_guide' : 'pinces_ouvertes'));
    if (!e.td) train_.push(t('tete_libre'));
    // rotation inverse du cassage, de 60 à 90° (p. 205, étape 5) : la manette ne dit pas l'angle
    else if (e.td.casse) train_.push(`${t('joint_casse')} ${Math.round(e.td.quart / DEG)}°`);
    if (eris.s.spline) train_.push(t('cannelure'));
    // valeurs que l'écran ERIS de la couche affiche et que l'étape demande de lire ou de régler, avec leurs noms de l'écran
    // (ses chiffres font 6 à 7 px sur un portable, 2 px sur un téléphone) : mode SETUP, angles du mât (90° et −90°) ;
    // couche Hole, profondeur visée ; couche Carousel/Water, débit d'eau. Ailleurs, profondeur et tiges.
    const nb = (x) => x.toFixed(1).replace('-', '−').replace('.', en() ? '.' : ',');
    const deg = (x) => `${nb(Math.abs(x) < 0.05 ? 0 : x)}°`, pi = (x) => `${nb(x)} ${en() ? 'ft' : 'pi'}`;
    const S = eris.s, couche = S.power ? eris.couche() : null, cases = (l) => l.map(([n, v]) => `<span><i>${n}</i><b>${v}</b></span>`).join('');
    // réglages du forage (p. 233, étapes 7, 10 et 13), que l'écran ERIS ne chiffre pas : couche Pulldown/Holdback,
    // l'abaissement et la charge à la place des tiges ; Drill Lock actif, la rotation devant l'état du train
    const nbN = (x) => `${(Math.round(x / 100) * 100).toLocaleString(en() ? 'en-CA' : 'fr-CA')} N`;
    const poids = S.power && S.mode === 'drill' && S.manual && couche === 'pulldown-holdback';
    if (S.lock) train_.unshift(`${Math.round(e.rpmReglee)} ${en() ? 'rpm' : 'tr/min'}`);
    // trou qui se bloque : la pression de rotation à surveiller (p. 240), en psi comme sa jauge à l'écran ERIS
    const rot = def?.fracture && S.power;
    const html = `${S.power && S.mode === 'setup' ? cases([['Dump', deg(S.dump <= 90 ? S.dump : S.dump - 180)], ['Swing', deg(S.swing)]])
      : couche === 'hole' ? cases([['Preset Depth', pi(S.preset)], ['Actual Depth', pi(S.profondeur)]])
      : couche === 'carousel-water' ? cases([['Water Flow', `${Math.round(S.debitEau)} %`], [esc(t('profondeur')), pi(d / PI_M)]])
      : `<span><i>${esc(t('profondeur'))}</i><b>${(d / PI_M).toFixed(1)} ${en() ? 'ft' : 'pi'}</b><small>${d.toFixed(2)} m</small></span>
      ${rot ? `<span><i>${esc(t({ fr: 'Pression rotation', en: 'Rotation pressure' }))}</i><b>${Math.round((e.pRot * 14.5038) / 10) * 10} psi</b></span>`
    : poids ? `<span><i>${esc(t({ fr: 'Abaissement', en: 'Pulldown' }))}</i><b>${Math.round(S.pulldown)} %</b><small>${nbN(e.chargeReglee)}</small></span>`
    : `<span><i>${esc(t('tiges'))}</i><b>${e.tigesTrou}</b><small>${e.carrousel}/17</small></span>`}`}
      <span class="cyc" title="${esc(train_.join(' · '))}"><i>${esc(t('train'))}</i><b>${esc(train_.slice(0, 3).join(' · ') || '—')}</b></span>`;
    if (html !== dernierEtat) { dernierEtat = html; $('#etat').innerHTML = html; }
  }

  // ---------------------------------------------------------------- départ
  majTextes();
  remplirMenu();
  lancer(null);
  // reflets des métaux : l'éclairage réel du poste de forage, capturé machine, travailleurs, accessoires et lampe
  // frontale cachés (scene.js) ; à défaut, un studio très atténué
  try {
    sc.capturerEnvironnement(new THREE.Vector3(CIBLE.x + 1.2, 1.6, CIBLE.z + 0.3), [model.root, T1, T2, frontale, ...accessoires, ...rechange]);
  } catch (e) { console.warn('environnement', e); sc.environnementStudio(); }
  // shaders compilés et première carte d'ombre faite derrière l'écran de chargement : la scène est fluide dès
  // qu'elle paraît (T1 déjà caché en vue de l'opérateur : la première image ne change rien)
  controls.update(); sc.garder();
  if (T1) { teteT1.copy(T1.position).y += 1.55; montrerT1(Math.hypot(camera.position.x - teteT1.x, camera.position.z - teteT1.z) > 0.45 || Math.abs(camera.position.y - teteT1.y) > 0.6); }
  // tablette et téléphone : variante allégée du shader d'usure (moins de lectures de texture par pixel, usure-shader.js)
  if (QUALITE.R.mobile) {
    scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.userData?.usee && !m.defines?.USURE_LEGERE) { m.defines = { ...m.defines, USURE_LEGERE: '' }; m.needsUpdate = true; } });
  }
  try { await renderer.compileAsync(scene, camera); } catch (e) { console.warn('compileAsync', e); }
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  if (import.meta.env?.DEV) {
    const I = renderer.info;
    console.info(`Rendu : ${I.render.calls} appels, ${Math.round(I.render.triangles / 1000)} k triangles, ${I.programs.length} programmes, ${I.memory.geometries} géométries`);
  }
  // deux images d'attente : le processeur graphique finit derrière la barre le travail de la première image (capture,
  // filtrage, cartes d'ombre) au lieu de geler les premières images de la scène
  await uneImage();
  await uneImage();
  $('#menu').hidden = false;
  etapeChargement(1);
  $('#chargement').hidden = true;
  // onglet de nouveau visible : le temps passé caché n'est pas rattrapé
  // onglet caché : sons suspendus (la boucle s'arrête et les voix continues garderaient leur dernier gain) et logique
  // en pause ; au retour, le temps passé caché n'est pas rattrapé
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauses.add('cachee'); sons.pause(true); return; }
    pauses.delete('cachee'); sons.pause(false);
    last = performance.now(); rendu.demander();
  });
  // quitter la page (◀, rechargement) pendant un scénario : le navigateur demande confirmation
  window.addEventListener('beforeunload', (e) => {
    if (partie && !partie.fini) { e.preventDefault(); e.returnValue = ''; }
  });
  last = performance.now();
  boucleLancee = true;
  requestAnimationFrame(frame);

  // Accès pour les essais automatisés
  window.SIM = {
    eris, rig, train, pilote, partie: () => partie, lancer, ctx, vue, marche: marcheur, basculerMarche, guide, demo,
    pause: (on) => { if (on) pauses.add('essais'); else { pauses.delete('essais'); last = performance.now(); } },
    avancer: (sec, dt = 1 / 30) => { for (let k = 0; k < Math.round(sec / dt); k++) pasLogique(dt); consoleUI.maj(true); majMission(true); },
    axe: () => axeMonde(), cible: CIBLE,
    THREE, sc, decor, T1, T2, gT1, gT2, collets: COLLETS, fusion: fus, laser,
    qualite, rendu, feux, lavage, incendie,
  };

  // usage hors ligne : le service worker est enregistré une fois la page chargée (rien n'est téléchargé deux fois)
  // nouvelle version installée pendant que la page est ouverte : rien en cours (ni scénario, ni démonstration), on
  // l'ouvre tout de suite (une fois par version : pas de boucle si le chargement rendait encore l'ancienne) ; sinon,
  // un message propose de recharger quand on aura fini
  horsLigne({ toast, version: VERSION, nouvelle: (v) => {
    let deja = null;
    try { deja = sessionStorage.getItem('du-sim-recharge'); } catch (e) { /* stockage refusé */ }
    // conduite libre entamée (une commande au moins a servi) ou bilan à l'écran : occupé aussi, rien ne se perd
    const occupe = (partie ? !partie.fini : eris.s.visite.size > 0) || !$('#resultat').hidden || demo.actif() || marcheur.actif();
    if (!occupe && deja !== String(v)) {
      try { sessionStorage.setItem('du-sim-recharge', String(v)); } catch (e) { /* stockage refusé */ }
      location.reload();
      return;
    }
    toast(t('maj_dispo', v), 'ok');
  } });
}

// Un seul simulateur, un menu de modèles : la page de la DU311-T (sur chenilles) est dans t/main-t.js.
(MODELE === 'du311t' ? demarrerT() : demarrer()).catch((e) => {
  console.error(e);
  const m = $('#ch-message');
  if (m) { m.textContent = (en() ? 'The simulator could not start: ' : 'Le simulateur n’a pas pu démarrer : ') + (e?.message || e); $('#ch-panne').hidden = false; }
});
