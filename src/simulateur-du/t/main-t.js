// Simulateur d'opérateur — Sandvik DU311-T (foreuse sur chenilles, s/n 10680, « DU311-TVK ») : la même galerie, la
// même télécommande ERIS et le même moteur de scénarios que la DU311 sur roues (main.js), avec la machine du manuel
// de pièces 10680 (src/models/du311), sa cinématique et son circuit hydraulique (src/sim/du311-t.js) et son pilote
// (pilote-t.js). Simulé : démarrage de la console, déplacement sur chenilles, mise en place et repli du mât
// (stabilisateurs, avance, basculement, balancement, glissière, élindes), arrêt d'urgence. Le forage ne l'est pas
// encore.
//
// Même structure que main.js : chargement par tranches, niveaux de qualité, rendu à la demande, vues, « Se déplacer »,
// bulle d'aide de l'étape en cours, usage hors ligne. Ce qui est propre à la DU311 sur roues (train de tiges,
// inspection, pannes, laser) n'y est pas ; les règles de sécurité des scénarios sont les mêmes (scenarios-t.js).
//
// Il n'y a pas de manuel de l'utilisateur de la DU311-T dans le projet : la console et les pages citées sont celles
// du manuel de la DU311 (télécommande ERIS sur trépied commune, schémas électriques du manuel de pièces 10680).
import * as THREE from 'three';
import * as shapes from '../../viewer/shapes.js';
import { usureCubex } from '../../viewer/usure.js';
import builders from '../../models/du311/index.js';
import { erisSurTrepied, cableCAN } from '../../models/du311-std/machine.js';
import { Rig } from '../../sim/kinematics.js';
import { createPlant } from '../../sim/plant.js';
import * as DT from '../../sim/du311-t.js';
import { enveloppes } from '../../sim/enveloppe.js';
import { createSim, T } from '../../ui/features/prise-en-main/eris.js';
import { creerScene, creerMarque, GALERIE, MOBILE, PROFIL } from '../scene.js';
import { fusionnerMachine, figerMatrices, libererApresEnvoi } from '../fusion.js';
import { construireParTranches, userParTranches, tranches, uneImage } from '../chargement.js';
import { QUALITE, creerQualite, NIVEAUX } from '../qualite.js';
import { creerRendu, avancerLogique } from '../boucle.js';
import { creerAtelier, posture, marche } from '../decor/travailleurs.js';
import { creerConsole } from '../console.js';
import { creerGuide } from '../guide.js';
import { creerDemonstration } from '../demonstration.js';
import { creerMarche } from '../marche.js';
import { creerSons } from '../sons.js';
import { creerPartie } from '../scenarios.js';
import * as progres from '../progres.js';
import { htmlBilan, htmlHistorique, listeFautes, mmss, texteDebut } from '../bilan.js';
import { lignesCommunes } from '../aide.js';
import { t, en, lang, changerLangue, messageEris } from '../i18n.js';
import { horsLigne } from '../hors-ligne.js';
import { creerMiseEnPage } from '../mise-en-page.js';
import { menuModeles, stockageModele, effacerProgression } from '../modeles.js';
import { repeindre } from '../peinture.js';
import { creerChenilles } from './chenilles.js';
import { creerPiloteT, REPLI } from './pilote-t.js';
import { SCENARIOS_T, IDS_T } from './scenarios-t.js';
import { galerieDuPoste } from './poste-t.js';
import { GUIDES_T } from './guides-t.js';
import { PLACES_T, REPOS, TRAVERSEE, pasIntrus } from './intrus-t.js';
import { VANNE, creerFichesT } from './fiches-t.js';
import { COTES, FICHES_ZONE, creerZone, tirerCote } from '../inspection-zone.js';
import { gesteActionneur, MESSAGES as MESSAGES_FEU } from '../feu.js';

const DEG = Math.PI / 180;
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASE = new URL('../', location.href).href; // racine du site (données de l'équipement)
const L = (fr, an) => (en() ? an : fr);
/** Progression de la DU311-T, gardée à part de celle de la DU311. */
const STOCK = stockageModele('du311t');
/** Projecteur d'un phare de travail à DEL du porteur (repère 1 de P328). */
const PHARE = { couleur: 0xfff4e0, portee: 22, angle: 0.8, penombre: 0.55, decroissance: 1.4 };

const prog = $('#ch-prog');
const etapeChargement = (k) => { if (prog) prog.value = k; };

/**
 * La DU311-T du manuel de pièces, prête pour le simulateur : vue générale P010, porteur détaillé P328 à la place
 * du porteur simplifié du châssis, chenilles qui défilent, étiquettes de simulation. Construite par tranches
 * (chargement.js) : la page ne gèle pas, la barre avance.
 */
async function construireMachine(pause, progres_) {
  const quality = QUALITE.R.machine;
  const model = await construireParTranches(builders, 'P010', { quality, pause, progres: (k) => progres_(0.7 * k) });
  const parRepere = (asm, ref) => (asm.userData.parts || []).filter((p) => p.userData.partRef === ref);
  const retirer = (asm, piece) => { piece.removeFromParent(); asm.userData.parts = asm.userData.parts.filter((p) => p !== piece); };
  // Le châssis P186 (repère 4) porte un porteur simplifié (repère 30) : le simulateur met à sa place le porteur
  // du manuel (P328 : trains de chenille P336, stabilisateurs P332), au même endroit.
  const [chassis] = parRepere(model.root, '4');
  for (const simple of parRepere(chassis, '30')) retirer(chassis, simple);
  const porteur = await construireParTranches(builders, 'P328', { quality, pause, progres: (k) => progres_(0.7 + 0.3 * k) });
  model.root.add(porteur.root);
  // Options P400 (repère 5) : le seau de graisse, la clé et les trousses d'outils (1 à 8) sont livrés à part, ils
  // ne voyagent pas sur le pont ; le système d'extinction (9) fait partie de la machine.
  const [options] = parRepere(model.root, '5');
  for (const p of [...(options?.userData.parts || [])]) if (p.userData.partRef !== '9') retirer(options, p);
  const chenilles = creerChenilles(model.root, shapes);
  const rep = DT.etiqueterDU311T(model.root);
  return { model, porteur: porteur.root, chenilles, rep };
}

export async function demarrerT() {
  // pas de forage sur ce modèle pour l'instant : le réglage de la vitesse de pénétration n'a pas d'objet
  const sv = $('#seg-vitesse');
  if (sv) sv.hidden = true;

  // ---------------------------------------------------------------- travailleurs (téléchargement en parallèle)
  // Les mêmes travailleurs que la DU311 : T1, le foreur, à la télécommande ; T2, l'aide.
  let chargeT = 0;
  const atelier = creerAtelier(QUALITE.travailleur, { onProgres: (k) => { chargeT = k; } });
  const pT1 = atelier.travailleur('Foreur', { mobile: MOBILE, lampe: QUALITE.R.lampesCasque }).catch((e) => { console.warn('travailleur T1', e); return null; });
  const pT2 = pT1.then(() => atelier.travailleur('Aide', { t2: true, mobile: MOBILE, lampe: QUALITE.R.lampesCasque })).catch((e) => { console.warn('travailleur T2', e); return null; });

  // ---------------------------------------------------------------- données de la console (alarmes ERIS)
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
  // Affichage interrompu (contexte WebGL perdu) : la partie est suspendue, les sons coupés et un avis affiché ; au
  // retour, l'image revient telle qu'elle était. Aux niveaux moyen et bas, les maillages de la machine ont quitté la
  // mémoire JS (fusion.js) : la page est à recharger.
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
  // construction, usure et fusion par tranches d'environ 40 ms (chargement.js)
  const pause = tranches(40);
  const { model, porteur, chenilles, rep } = await construireMachine(pause, (k) => etapeChargement(0.05 + 0.2 * k));
  etapeChargement(0.25);
  // Rouge orangé Machines Roger sur toute la peinture (gris du modèle), corps de vérin compris, d'après la photo
  // d'une DU311 de l'atelier (François, 2026-12-04) ; tiges chromées, boyaux et vérins de stinger noirs gardés.
  // Machine neuve, un peu sale : ni peinture usée, ni éclats, ni rouille ; chenilles au contact du sol.
  repeindre(model.root, { grey: 'rougeMRI', lightGrey: 'rougeMRI' });
  await userParTranches(model.root, { ton: 0.6, solY: 0, neuve: true, feuilles: { P028: { graisse: 0.8 }, P164: { graisse: 0.5 }, P336: { graisse: 0.2, frotte: 1 } } }, pause);
  // Phares de travail à DEL du porteur (repère 1 de P328, quatre) : leur verre reçoit un matériau à part, éteint
  // machine arrêtée, allumé par Drill Light. Posé avant la fusion (qui fond par matériau), après l'usure (verre net).
  const verrePhare = new THREE.MeshStandardMaterial({ name: 'verre de phare', color: 0xfff6d0, emissive: 0xffe9a0, emissiveIntensity: 0, roughness: 0.25 });
  const phares = (porteur.userData.parts || []).filter((p) => p.userData.partRef === '1');
  for (const ph of phares) ph.traverse((o) => { if (o.isMesh && /^glass/.test(o.material?.name || '')) { o.material = verrePhare; if (o.userData.baseMaterial) o.userData.baseMaterial = verrePhare; } });
  etapeChargement(0.35);
  await uneImage();
  const rig = new Rig(model.root, { bodies: DT.BODIES, rules: [], quality: QUALITE.R.machine }, shapes);
  rig.sweepRams();
  rig.buildRams();
  rig.apply();
  // enveloppe des corps (contacts au sol, au toit, aux parois) : avant la fusion, qui libère les sommets
  const env = enveloppes(rig, model.root, { extra: { chassis: chenilles.coins } });
  const plant = createPlant(rig, DT);
  scene.add(model.root);
  // position de chaque phare (repère de la machine), relevée avant la fusion
  model.root.updateMatrixWorld(true);
  const versMachine = new THREE.Matrix4().copy(model.root.matrixWorld).invert();
  const centresPhares = phares.map((ph) => new THREE.Box3().setFromObject(ph).getCenter(new THREE.Vector3()).applyMatrix4(versMachine));
  // vanne d'entrée d'eau de la mine : robinet à bille de l'arrivée d'eau P366 (repère 1, le plus à l'arrière des deux)
  let arriveeEau = null;
  model.root.traverse((o) => { if (!arriveeEau && o.userData?.assemblyId === 'P366') arriveeEau = o; });
  const ouVanne = (arriveeEau?.userData.parts || []).filter((p) => p.userData.partRef === '1')
    .map((p) => new THREE.Box3().setFromObject(p).getCenter(new THREE.Vector3()).applyMatrix4(versMachine)).sort((a, b) => a.x - b.x)[0] || new THREE.Vector3(-1.6, 0.25, -0.2);
  // pièces de la machine regroupées par corps et matériau ; matrices figées ensuite (seuls le rig et le pilote les
  // changent)
  const fus = await fusionnerMachine(model.root, rig, { pause });
  rig.apply();
  figerMatrices(model.root);
  if (QUALITE.R.liberer) libererApresEnvoi(model.root);
  console.info(`Foreuse DU311-T : ${fus.avant} maillages dessinés → ${fus.apres}`);
  // Télécommande ERIS sur trépied et câble CAN de 50 pi (schémas électriques du manuel 10680) : les mêmes que ceux
  // de la DU311, posés au sol devant le trou, hors de la zone de danger. L'opérateur commande de là.
  const telecommande = erisSurTrepied(shapes), cable = cableCAN(shapes);
  const accessoires = [telecommande, cable];
  for (const o of accessoires) {
    try { usureCubex(o, { ton: 0.6, solY: 0, neuve: true }); } catch (e) { console.warn('usure', e); }
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(o);
  }
  etapeChargement(0.45);
  await uneImage();
  const eris = createSim();
  const pilote = creerPiloteT({ rig, plant, eris, model, env, chenilles, axe: rep.axe });
  pilote.setLangue(en);

  // Axe de forage dans le repère de la machine, mât dressé : au milieu de la machine, devant le porteur.
  const AXE_X = rep.axe.a[0];
  // Marquage du trou à forer (peint par l'arpenteur) et trous déjà forés de la rangée, devant le mât : deux lignes
  // de trous, chacun bouché par un cône posé à l'envers. Même disposition que pour la DU311.
  const CIBLE = new THREE.Vector3(9, 0, 0);
  const COLLETS = [[1.8, 0], [1.8, -1.9], [3.6, 0], [3.6, -1.9], [5.4, 0], [5.4, -1.9], [7.2, 0], [7.2, -1.9]]
    .map(([dx, dz]) => ({ x: CIBLE.x + dx, z: CIBLE.z + dz }));
  // poste de l'opérateur : derrière la télécommande, hors de la zone de danger
  const POSTE = { x: CIBLE.x + 4.45, z: 1.85 };
  const OU_TELECOMMANDE = [CIBLE.x + 4.0, 1.7], OU_CABLE = [CIBLE.x + 4.6, 2.2];
  // où se tient l'aide : accroupi près d'un trou foré ; à l'arrêt d'urgence, il part de là et longe la paroi avant de
  // traverser devant la foreuse (intrus-t.js)
  const AIDE_REPOS = { x: CIBLE.x + REPOS[0], z: CIBLE.z + REPOS[1], vers: [CIBLE.x + 5.4, CIBLE.z - 1.9] };
  // pas de roche sur son trajet (un lieu tous les 0,8 m)
  const trajetAide = [REPOS, ...TRAVERSEE].flatMap(([x, z], i, l) => { const [u, v] = l[i + 1] || [x, z], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 0.8)); return Array.from({ length: n }, (_, k) => ({ x: CIBLE.x + x + (u - x) * k / n, z: CIBLE.z + z + (v - z) * k / n, r: 0.6 })); });
  // Voûte à la hauteur que demande le mât qui se dresse, toit calé sur l'appui des élindes supérieures (poste-t.js). Le
  // mât est contrôlé sur ce toit maillé et sur la gaine de ventilation.
  const decor = await sc.construireDecor({
    cible: CIBLE, collets: COLLETS, postes: [[CIBLE.x, CIBLE.z], [POSTE.x, POSTE.z]], urlModeles: 'modeles/',
    ...galerieDuPoste({ rig, env, axeX: AXE_X, cible: CIBLE, elindes: rep.toit.map((p) => p.p), PROFIL }),
    // pas de roche où se tient l'aide, ni sur sa traversée
    eviter: [{ x: AIDE_REPOS.x, z: AIDE_REPOS.z, r: 0.7 }, ...trajetAide],
    progres: (k) => etapeChargement(0.45 + 0.25 * k),
  });
  const hSol = decor.hauteurSol;
  // Plafond au-dessus d'un point : treillis du toit, ou dessous de la gaine de ventilation qui y pend.
  const gaines = decor.gaines || [];
  const gaineEn = (x, z) => gaines.find((b) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z) || null;
  pilote.setPlafond(
    (x, z) => { const g = gaineEn(x, z), h = decor.hauteurToit(x, z); return g ? Math.min(h, g.min.y) : h; },
    (x, z) => (gaineEn(x, z) ? 'gaine' : 'toit'),
  );
  const marque = creerMarque();
  marque.position.set(CIBLE.x, hSol(CIBLE.x, CIBLE.z), CIBLE.z);
  scene.add(marque);
  /** Télécommande et câble posés au sol devant le trou. */
  function poserAccessoires() {
    const bb = new THREE.Box3(), c = new THREE.Vector3();
    for (const [o, ou] of [[telecommande, OU_TELECOMMANDE], [cable, OU_CABLE]]) {
      o.updateMatrixWorld(true);
      bb.setFromObject(o).getCenter(c);
      o.position.x += ou[0] - c.x; o.position.z += ou[1] - c.z; o.position.y += hSol(ou[0], ou[1]) - bb.min.y;
      o.updateMatrixWorld(true);
    }
  }
  poserAccessoires();
  /** Axe de forage du mât dressé, au sol (monde) : là où il sera une fois le mât dressé, glissière comprise. */
  function axeMonde() {
    const p = pilote.etat.pose, c = Math.cos(p.heading), s = Math.sin(p.heading), az = rig.get('shift');
    return new THREE.Vector3(p.x + AXE_X * c + az * s, 0, p.z - AXE_X * s + az * c);
  }
  /** Où l'axe de forage coupe le sol, pour juger s'il est sur le marquage. Mât dressé (basculement sous 20°) : l'axe
   *  réel, qui suit le balancement et la glissière. Mât couché : l'axe qu'il aura une fois dressé (axeMonde). */
  function axeEvalue() {
    if (Math.abs(rig.get('tilt')) > 20 * DEG) return axeMonde();
    const { point } = pilote.axeForage();
    return new THREE.Vector3(point.x, 0, point.z);
  }
  const ecartCible = () => axeEvalue().distanceTo(CIBLE);
  const surCible = (tol) => ecartCible() <= tol;
  /** Marquage vu de l'axe de forage, dans le repère de la machine : av (m, + : devant), cote (m, + : à gauche). */
  function ecartMachine() {
    const a = axeEvalue(), p = pilote.etat.pose, c = Math.cos(p.heading), s = Math.sin(p.heading);
    const dx = CIBLE.x - a.x, dz = CIBLE.z - a.z;
    return { av: dx * c - dz * s, cote: dx * s + dz * c };
  }
  /** Direction conseillée pour amener l'axe sur le marquage en avançant (bulle d'aide) : +1 Steering Right, −1
   *  Steering Left, 0 tout droit. La foreuse vise un point de la ligne du trou, en avant d'elle. */
  function conseil() {
    const a = axeMonde(), d = CIBLE.x - a.x, e = a.z - CIBLE.z, cap = pilote.etat.pose.heading;
    const vise = Math.max(-12 * DEG, Math.min(12 * DEG, Math.atan2(e, Math.max(1.2, d * 0.5))));
    return cap < vise - 1 * DEG ? 1 : cap > vise + 1 * DEG ? -1 : 0;
  }

  // ---------------------------------------------------------------- phares de la machine et lampe frontale
  // Quatre phares de travail à DEL sur le porteur (repère 1 de P328) : deux à l'avant, deux à l'arrière. Chacun
  // éclaire par un projecteur posé à son verre ; sur tablette et téléphone, seuls les deux de l'avant éclairent (le
  // verre des deux autres s'allume quand même). Le nombre de lumières ne change jamais pendant la session.
  const projecteurs = [];
  for (const c of centresPhares) {
    const avant = c.x > 0;
    if (MOBILE && !avant) continue;
    const l = new THREE.SpotLight(PHARE.couleur, 0, PHARE.portee, PHARE.angle, PHARE.penombre, PHARE.decroissance);
    l.name = 'phare de travail';
    l.position.copy(c).x += avant ? 0.04 : -0.04;
    l.target.position.set(c.x + (avant ? 4.4 : -5.2), 0.1, c.z * (avant ? 1.8 : 2));
    model.root.add(l, l.target);
    projecteurs.push({ l, int: avant ? 45 : 40 });
  }
  const frontale = new THREE.SpotLight(0xfff8ea, 9, 14, 0.42, 0.6, 1.5);
  camera.add(frontale, frontale.target);
  frontale.position.set(0.1, 0.12, 0);
  frontale.target.position.set(0, -0.1, -2);
  scene.add(camera);
  /** Allumage progressif des phares (Drill Light) ; l'arrêt d'urgence ne les éteint pas (p. 132). Vrai s'ils changent. */
  function majPhares(dt) {
    const on = eris.s.power && eris.s.eclairage, k = Math.min(1, dt * 8);
    const vers = (v, cible, tol) => (Math.abs(cible - v) < tol ? cible : v + (cible - v) * k);
    let change = false;
    const e = vers(verrePhare.emissiveIntensity, on ? 2.2 : 0, 0.005);
    if (e !== verrePhare.emissiveIntensity) { verrePhare.emissiveIntensity = e; change = true; }
    for (const { l, int } of projecteurs) {
      const v = vers(l.intensity, on ? int : 0, 0.05);
      if (v !== l.intensity) { l.intensity = v; change = true; }
    }
    return change;
  }

  // ---------------------------------------------------------------- travailleurs
  // T1 se tient derrière la télécommande, mains aux manettes ; en vue de l'opérateur, la caméra est à ses yeux (il
  // n'est alors pas dessiné). T2, l'aide, vérifie un trou foré, accroupi ; il est parfois resté sur le trajet de la foreuse
  // (zone à vérifier), et au scénario d'arrêt d'urgence il se lève, longe la paroi et traverse devant la foreuse qui avance.
  const attente = setInterval(() => { if (chargeT < 1) etapeChargement(0.7 + 0.25 * chargeT); }, 150);
  const [T1, T2] = await Promise.all([pT1, pT2]);
  clearInterval(attente);
  etapeChargement(0.95);
  // En vue de l'opérateur, T1 n'est pas dessiné : ses maillages sont cachés et sa lampe de casque mise à intensité
  // nulle, mais elle reste dans la scène (le nombre de lumières ne change pas, aucun programme n'est recompilé).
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
    let file = [], cour = null, tps = 0;
    return {
      faire(etapes) { file = etapes.slice(); cour = null; },
      arreter() { file = []; cour = null; if (o) posture(o, 'debout'); },
      occupe: () => !!cour || file.length > 0,
      pas(dt) {
        if (!o) return false;
        if (!cour) {
          cour = file.shift() || null; tps = 0;
          if (cour?.marche) cour.m = marche(o, cour.marche, { v: cour.v ?? 1.1, posFin: cour.fin || 'debout', hauteur: hSol, regardFin: cour.regard || null });
        }
        if (!cour) return false;
        tps += dt;
        if (cour.de) { const w = Math.min(1, tps / (cour.duree || 0.8)); posture(o, cour.de, null, cour.vers, w); if (w >= 1) cour = null; }
        else if (cour.regarde) {
          // demi-tour sur place, sans saut
          if (cour.a0 === undefined) { cour.a0 = o.rotation.y; let d = Math.atan2(cour.regarde[0] - o.position.x, cour.regarde[1] - o.position.z) - cour.a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; cour.da = d; }
          const w = Math.min(1, tps / (cour.duree || 0.6)), k = w * w * (3 - 2 * w);
          o.rotation.y = cour.a0 + cour.da * k; posture(o, o.userData.posture || 'debout');
          if (w >= 1) cour = null;
        }
        else if (cour.m) { if (cour.m.pas(dt)) cour = null; }
        else if (tps >= (cour.attente || 0)) cour = null;
        return true;
      },
    };
  }
  const gT1 = gestes(T1), gT2 = gestes(T2);
  const placer = (o, p, nom) => {
    if (!o) return;
    o.position.set(p.x, hSol(p.x, p.z), p.z);
    o.rotation.set(0, Math.atan2(p.vers[0] - p.x, p.vers[1] - p.z), 0);
    posture(o, nom);
  };
  const centreTelecommande = () => new THREE.Box3().setFromObject(telecommande).getCenter(new THREE.Vector3());
  /** ou : place de l'aide quand il est sur le trajet de la foreuse (zone à vérifier), tourné vers elle. */
  function placerTravailleurs(ou = null) {
    gT1.arreter(); gT2.arreter();
    // T1 derrière la télécommande, face à la foreuse
    const r = centreTelecommande();
    const u = new THREE.Vector2(r.x - CIBLE.x, r.z - CIBLE.z).normalize();
    POSTE.x = r.x + u.x * 0.5; POSTE.z = r.z + u.y * 0.5;
    placer(T1, { x: POSTE.x, z: POSTE.z, vers: [CIBLE.x, CIBLE.z] }, 'commande');
    if (ou) placer(T2, { x: CIBLE.x + ou[0], z: CIBLE.z + ou[1], vers: [pilote.etat.pose.x, 0] }, 'debout'); else placer(T2, AIDE_REPOS, 'accroupi');
    sc.ombres.demander();
  }
  for (const o of [T1, T2]) if (o) scene.add(o);
  // Ce que la foreuse ne doit pas atteindre : les deux travailleurs (le foreur aussi quand il se déplace), la
  // télécommande et le câble.
  pilote.setObstacles(() => {
    const out = [
      { x: OU_TELECOMMANDE[0], z: OU_TELECOMMANDE[1], r: 0.5, quoi: 'obstacle' },
      { x: OU_CABLE[0], z: OU_CABLE[1], r: 0.45, quoi: 'obstacle' },
    ];
    for (const o of [T1, T2]) if (o) out.push({ x: o.position.x, z: o.position.z, r: 0.55, quoi: 'personne' });
    return out;
  });
  const teteT1 = new THREE.Vector3();
  /** Œil de l'opérateur (T1) : la vue de l'opérateur s'y place. */
  function oeilOperateur() {
    if (!T1) { const c = centreTelecommande(); return new THREE.Vector3(c.x + 0.9, 1.68, Math.min(GALERIE.demiLargeur - 0.45, c.z + 0.45)); }
    const av = new THREE.Vector3(Math.sin(T1.rotation.y), 0, Math.cos(T1.rotation.y));
    return T1.position.clone().add(new THREE.Vector3(0, 1.62, 0)).addScaledVector(av, 0.1);
  }

  // ---------------------------------------------------------------- poses de départ
  // Chaque départ remet la machine dans un état cohérent ; rien n'apparaît ni ne disparaît pendant un scénario.
  /** Mât couché sur ses appuis du porteur, avance rentrée, stabilisateurs relevés, élindes rentrées. */
  function poseTransport(x, z = 0, cap = 0) {
    pilote.etat.contact.clear();
    pilote.etat.collision = false;
    for (const [k, v] of Object.entries({ tilt: 90 * DEG, ext: 0, roll: 0, shift: 0, stingUp: 0, stingDn: 0, outF: 0, outR: 0 })) rig.set(k, v);
    Object.assign(pilote.etat.pose, { x, z, heading: cap });
    pilote.poser();
    rig.apply();
    model.root.updateMatrixWorld(true);
  }
  const bissecte = (corps, lo, hi, trop) => { for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; rig.set(corps, m); if (trop()) hi = m; else lo = m; } rig.set(corps, lo); };
  /** Mât dressé sur le trou, stabilisateurs au sol, pied au sol, élindes calées au sol et au toit ; la glissière est
   *  décalée de « glis » (m) : il faudra la recentrer avant de coucher le mât. */
  function poseEnPlace(glis = 0.1) {
    poseTransport(CIBLE.x - AXE_X, CIBLE.z - glis);
    for (const [k, v] of Object.entries({ tilt: 0, shift: glis, outF: -DT.GARDE_STAB, outR: -DT.GARDE_STAB })) rig.set(k, v);
    bissecte('ext', 0, -DT.COURSES.extension, () => pilote.sol() < 0.004);
    bissecte('stingDn', 0, DT.COURSES.elinde, () => pilote.boite(['stingDn']).bas < 0.002);
    bissecte('stingUp', 0, DT.COURSES.elinde, () => pilote.sousPlafond(['stingUp']).marge < 0.012);
    pilote.etat.contact.set('stingDn', 1); pilote.etat.contact.set('stingUp', 1);
    rig.apply();
    model.root.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------------- partie

  let def = null, partie = null;
  let compMain = false; // compresseur en marche au pas précédent (faute « comp-sans-eau », AVIS p. 152)
  const ctx = {
    s: eris.s, eris, etat: pilote.etat, pilote,
    quand: new Map(),           // type d'événement → numéro d'ordre de sa dernière occurrence dans le scénario
    seq: 0,
    vu: (type) => ctx.quand.has(type),
    /** a est arrivé (de nouveau) après b ? */
    apres: (a, b) => ctx.quand.has(b) && (ctx.quand.get(a) ?? -1) > ctx.quand.get(b),
    v: (b) => rig.get(b),
    surCible, ecartMachine, conseil,
    sol: () => pilote.sol(),
    contact: (a) => pilote.etat.contact.get(a) === 1,
    klaxon: false,
    klaxonDepuisArret: false,   // klaxon donné depuis le dernier départ (faute « sans-klaxon » à chaque départ, p. 161)
    parcouru: 0,                // chemin fait par la foreuse depuis le départ du scénario (m)
    eauMine: true,              // vanne d'entrée d'eau de la mine (P366) : ouverte aux départs « prêts »
    signale: false,             // quasi-accident signalé au superviseur (p. 32)
    zone: null,                 // zone à vérifier avant de rouler (inspection-zone.js) ; zoneLibre : numéro d'ordre de la
    zoneLibre: 0,               // vérification parmi les événements (ctx.seq), 0 tant qu'elle n'est pas faite
    intrusion: { declenchee: false, presente: false, arret: false, degagee: false, t0: 0, fin: 0 },
    surEtape: () => { sons.evt('reussi'); majMission(true); },
    surFaute: (f) => { sons.evt('faute'); toast(`⚠ ${t(f.t)}`, 'danger'); majMission(true); },
    surFin: (p) => finPartie(p),
  };
  pilote.on((e) => {
    if (e.type === 'klaxon') ctx.klaxon = ctx.klaxonDepuisArret = true;
    if (e.type === 'collision') sons.evt('collision');
    if (e.type === 'deplace') ctx.parcouru += Math.abs(e.ds);
    ctx.quand.set(e.type, ++ctx.seq);
    partie?.evenement(e);
    // après la faute éventuelle (les fautes lisent ctx) : le prochain départ demande un nouvel avertissement
    if (e.type === 'depart') ctx.klaxonDepuisArret = false;
  });

  /** L'état où est la machine convient-il au départ « depart » d'un scénario ? Démonstration complète : la machine
   *  y reste alors, console comprise, et la séquence se suit sans coupure d'un scénario au suivant. */
  function etatConvient(depart) {
    const v = (b) => rig.get(b);
    const couchee = v('tilt') > 89.5 * DEG && v('ext') > -0.01 && pilote.releves() && pilote.elindesRentrees() && pilote.centre();
    if (depart === 'transport') return couchee && ecartCible() > 8;
    // la glissière ne rattrape que l'écart de côté (± 25 cm)
    if (depart === 'sur-cible') { const m = ecartMachine(); return couchee && Math.abs(m.av) <= 0.07 && Math.abs(m.cote) <= 0.3; }
    if (depart === 'en-place') return Math.abs(v('tilt')) < 1.5 * DEG && pilote.etat.contact.get('stingDn') === 1 && pilote.etat.contact.get('stingUp') === 1;
    return false;
  }
  /** Lance le scénario id (null : manœuvre libre). suite : scénario suivant d'une démonstration complète ; cote : où l'aide
   *  est sur le trajet ('devant', 'derriere', null), sinon tiré au hasard ; reprise : reprise à une étape (son message
   *  reste). */
  function lancer(id, { suite = false, cote: qui, reprise = false } = {}) {
    // les messages du scénario précédent (consigne, faute, fin de course) ne valent plus pour celui-ci
    miseEnPage.oublierMessages(reprise);
    dernierMsg = null; dernierMsgPilote = pilote.etat.msg;
    // un scénario repart du poste : l'opérateur qui marchait revient à la télécommande (placerTravailleurs)
    sortirMarche(vueCourante, true);
    demo.oublier();
    def = SCENARIOS_T.find((x) => x.id === id) || null;
    fermerFenetres();
    const depart = def?.depart || 'transport';
    const continu = suite && !!def && def.console !== 'eteint' && eris.s.power && !eris.s.estop && etatConvient(depart);
    if (!continu) {
      // état de départ de la console
      eris.preparer(def?.console === 'eteint' ? 'eteint' : 'pret');
      // phares allumés pour travailler ; console éteinte au départ, c'est à l'apprenant de les allumer
      if (def?.console !== 'eteint') eris.s.eclairage = true;
    }
    ctx.klaxon = false; ctx.klaxonDepuisArret = false;
    ctx.parcouru = 0;
    ctx.eauMine = def?.console !== 'eteint';
    ctx.signale = false;
    ctx.zoneLibre = 0;
    // zone à vérifier : l'aide est sur le trajet deux fois sur trois (« Déplacer ») ; jamais à l'arrêt d'urgence, où il vient après
    ctx.zone = def?.etapes.some((x) => x.zone) ? creerZone(T2 && PLACES_T[id] ? (qui === undefined ? tirerCote() : qui) : null) : null;
    compMain = eris.s.compresseur;
    pilote.oublierArret();
    ctx.intrusion = { declenchee: false, presente: false, arret: false, degagee: false, t0: 0, fin: 0 };
    ctx.quand = new Map(); ctx.seq = 0;
    const cote = Math.random() < 0.5 ? -1 : 1;
    if (!continu) {
      // en attente à 12 m du trou, décalée de côté : il faudra diriger la foreuse
      if (depart === 'transport') poseTransport(CIBLE.x - AXE_X - 12, CIBLE.z + cote * (0.35 + 0.2 * Math.random()));
      // près du trou, mais pas dessus : la glissière finira de centrer le mât
      if (depart === 'sur-cible') poseTransport(CIBLE.x - AXE_X + (Math.random() - 0.5) * 0.1, CIBLE.z + cote * (0.15 + 0.06 * Math.random()));
      if (depart === 'en-place') poseEnPlace(cote * 0.1);
    }
    eris.s.message = null;
    placerTravailleurs(ctx.zone?.qui ? PLACES_T[id][ctx.zone.qui].ou : null);
    partie = def ? creerPartie(def, ctx) : null;
    majMission(true);
    vue('operateur', true);
    consoleUI.maj(true);
    $('#mission').hidden = !def;
    // manœuvre libre : le bouton du menu le dit (menu fermé, rien d'autre ne l'indique), comme sur la DU311
    $('#btn-menu .b-libre').hidden = !!def;
    sc.ombres.demander();
    rendu.demander();
  }

  // ---------------------------------------------------------------- zone à vérifier, eau, intrusion

  const versGalerie = (ch) => ch.map(([x, z]) => [CIBLE.x + x, CIBLE.z + z]);
  // l'aide, pour la logique de sa traversée (intrus-t.js) : il se relève s'il était accroupi, puis marche
  const aide = {
    ou: () => T2.position,
    marcher(chemin) {
      gT2.faire([...(T2.userData.posture === 'accroupi' ? [{ de: 'accroupi', vers: 'debout', duree: 0.9 }] : []),
        { marche: chemin, v: 1.15, fin: 'debout', regard: new THREE.Vector3(CIBLE.x + 4, 0, 0.15) }]);
    },
    arreter: () => gT2.arreter(),
    occupe: () => gT2.occupe(),
  };
  /** L'aide qu'on fait écarter sort du trajet (inspection-zone.js). */
  function ecarter(cote) {
    gT2.faire([{ marche: versGalerie(PLACES_T[def.id][cote].chemin), v: 1.2, fin: 'debout', regard: new THREE.Vector3(pilote.etat.pose.x, 0, 0) }]);
  }
  function surveillerScenario() {
    if (!def || !partie || partie.fini) return;
    // compresseur démarré vanne d'eau de la mine fermée (AVIS p. 152 : ouvrir l'eau avant de démarrer le compresseur)
    const comp = eris.s.compresseur;
    if (comp && !compMain && !ctx.eauMine) partie.evenement({ type: 'comp-sans-eau' });
    compMain = comp;
    // l'aide qu'on a fait écarter est sorti du trajet : ce côté est à regarder de nouveau
    if (ctx.zone?.part && !gT2.occupe()) { ctx.zone.sorti(); fiches.dire('sorti'); majMission(true); }
    if (!def.intrusion) return;
    if (!T2) {
      // travailleur non chargé : personne ne serait visible, le scénario ne peut pas être noté (comme la DU311)
      if (ctx.parcouru > 2) { toast(L('Le travailleur n’a pas pu être chargé : scénario non noté.', 'The worker could not be loaded: scenario not scored.'), 'danger'); partie.abandonner(); }
      return;
    }
    const quoi = pasIntrus(ctx, partie, { aide, pose: pilote.etat.pose, cible: CIBLE });
    if (quoi === 'arret') {
      // il attend le signe de l'opérateur, puis retourne d'où il venait
      gT2.faire([{ regarde: [POSTE.x, POSTE.z], duree: 0.6 }]);
      gT1.faire([{ de: 'commande', vers: 'signal', duree: 0.4 }, { attente: 2.2 }, { de: 'signal', vers: 'commande', duree: 0.5 }]);
    }
    if (quoi === 'degagee') toast(L('Zone de danger dégagée.', 'Danger zone clear.'), 'ok');
    // panneau réécrit seulement s'il change : rien n'y bouge (le « ? » de l'étape) quand l'aide se met en marche ou approche
    if (quoi) majMission();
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
    const Lg = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); Lg.push(l); tot += l; }
    let d = k * tot;
    for (let i = 0; i < Lg.length; i++) {
      if (d <= Lg[i] || i === Lg.length - 1) return cible.lerpVectors(pts[i], pts[i + 1], Lg[i] > 1e-6 ? Math.min(1, d / Lg[i]) : 1);
      d -= Lg[i];
    }
    return cible.copy(anim.p1);
  }
  function vue(nom, instant = false) {
    if (t1Rentre && !gT1.occupe()) t1Rentre = false;
    if (nom === 'operateur' && !instant && t1Rentre && T1) {
      // le foreur rentre encore à pied à la télécommande : la vue de l'opérateur est à ses yeux, elle le suit jusqu'au
      // poste (retourT1), puis s'y pose
      vueCourante = 'operateur'; texteVue(); anim = null; sc.regime('anim'); t1SuitCamera = true;
      return;
    }
    vueCourante = nom;
    t1SuitCamera = false;   // le foreur qui retournait à la télécommande y continue à pied, visible
    const a = axeMonde();
    const m = model.root.localToWorld(new THREE.Vector3(0.6, 1.4, 0));
    let pos, cible;
    if (nom === 'operateur') {
      // aux yeux du foreur (T1), debout derrière la télécommande ERIS sur trépied, hors de la zone de danger, le
      // regard sur l'avant de la foreuse
      pos = oeilOperateur();
      cible = model.root.localToWorld(new THREE.Vector3(AXE_X - 1.6, 1.1, 0));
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
    // aucun scénario d'incendie sur ce modèle : l'actionneur répond, rien n'est déclenché (feu.js)
    extincteur: (g) => { const m = MESSAGES_FEU[gesteActionneur({ s: eris.s, eris, feu: null }, null, g)]; if (m) toast(t(m[0]), m[1]); },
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
    // le temps de le lire : une demi-seconde par mot, 5 s au moins (main.js)
    setTimeout(() => d.remove(), Math.max(5000, 500 * texte.split(/\s+/).length));
  }

  // Bulle d'aide de l'étape en cours (guide.js), avec la table de la DU311-T (guides-t.js)
  // « Montre-moi » : le simulateur prend les commandes à partir du geste affiché (demonstration.js).
  const LIRE_FICHE = 3.4;   // s : fiche de la zone ou de la vanne, comme sur la DU311 (main.js)
  const guide = creerGuide({ eris, ctx, partie: () => partie, def: () => def, toast: (x) => toast(x, 'info'), guides: GUIDES_T, surMontrer: () => demo.demarrer() });

  // ---------------------------------------------------------------- se déplacer (marche.js)
  // L'apprenant est le foreur (T1) : il quitte la télécommande et marche dans la galerie, la caméra à ses yeux (il
  // n'est donc pas dessiné). La télécommande reste posée sur son trépied, hors de la zone de danger. En sortant, la
  // vue revient à celle d'avant ; le foreur retourne à la télécommande, à pied.
  let vueAvantMarche = 'operateur', t1SuitCamera = false, bougeDernier = false, dangerPrec = false;
  const marcheur = creerMarche({
    camera, controls, canvas: renderer.domElement, hote: $('#vue'), GALERIE, hSol, hToit: decor.hauteurToit,
    obstacles: () => [{ racine: model.root, machine: true }, ...accessoires.map((racine) => ({ racine, machine: false }))],
    cercles: () => (T2 ? [{ x: T2.position.x, z: T2.position.z, r: 0.3 }] : []),
    fenetreOuverte: () => !!document.querySelector('.fenetre:not([hidden])'),
    surBasculer: () => basculerMarche(),
  });
  function majBoutonMarche() {
    const b = $('#btn-marche');
    b.setAttribute('aria-pressed', String(marcheur.actif()));
    b.title = t('marche_titre');
    // icône + libellé ; sur téléphone, l'icône seule (le libellé reste lu par aria-label)
    const lib = t('marcher').replace(/^🚶\s*/, '');
    b.setAttribute('aria-label', lib);
    b.innerHTML = `<span aria-hidden="true">🚶</span><span class="b-lib"> ${esc(lib)}</span>`;
  }
  const regardDepart = () => model.root.localToWorld(new THREE.Vector3(AXE_X - 1.6, 1.1, 0));
  function basculerMarche() {
    if (marcheur.actif()) { sortirMarche(vueAvantMarche); return; }
    vueAvantMarche = vueCourante;
    anim = null; t1SuitCamera = false;
    // le foreur part d'où il est (à la télécommande, ou en chemin pour y retourner), sans saut de posture
    if (T1) gT1.faire([{ de: T1.userData.posture || 'commande', vers: 'debout', duree: 0.4 }]);
    marcheur.entrer(oeilOperateur(), vueCourante === 'operateur' ? controls.target.clone() : regardDepart());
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
      // la caméra reste aux yeux du foreur pendant qu'il retourne à la télécommande (retourT1), puis s'y pose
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
  // Démonstration (formation) : le simulateur prend les commandes et joue le scénario, geste par geste. L'opérateur
  // qui marchait revient d'abord à la télécommande, et la démonstration attend chaque fois que l'apprenant repart
  // marcher (personne à la télécommande : rien n'est commandé) ; en pause, la simulation est figée et la vue reste
  // libre.
  const demo = creerDemonstration({
    eris, guide, partie: () => partie, def: () => def,
    scenarios: () => SCENARIOS_T,
    lancer: (id, o) => lancer(id, o),
    figer: (on) => { if (on) pauses.add('demo'); else { pauses.delete('demo'); last = performance.now(); } rendu.demander(); },
    // (t1Rentre n'est remis à faux que par vue() ou retourT1() : sans cela, tout geste ultérieur du foreur, comme son
    // signe à l'intrus, passerait pour un retour à pied)
    pret: () => { if (t1Rentre && !gT1.occupe()) t1Rentre = false; return marcheur.actif() ? 'marche' : t1Rentre ? 'retour' : true; },
    preparer: () => { if (marcheur.actif()) sortirMarche('operateur'); },
    menu: () => ouvrirMenu(),
    son: (n) => sons.evt(n),
    toast,
    apresAction: () => { if (partie && !partie.fini) partie.pas(0); },
    bouge: () => bougeDernier,
    // arrêt d'urgence de « t-urgence » : c'est la réaction qui est montrée, pas un arrêt donné d'avance (comme la DU311)
    attendre: (g) => g.k === 'estop' && g.on && !!def?.intrusion && !ctx.intrusion.presente && !ctx.intrusion.arret,
    actions: {
      // bouton du panneau de la mission : vanne d'eau (puis « Ouvrir la vanne » sur sa fiche), zone à vérifier (regarder,
      // répondre ce qu'on voit), quasi-accident signalé
      ui: (g) => {
        // panneau replié : déplié si le bouton ne s'y voit pas
        if ($('#mission').classList.contains('plie') && !$(g.sel)?.getClientRects().length) $('#m-plier').click();
        const clic = (sel, lire) => ({ el: () => $(sel), lire });
        if (g.sel === '#m-vanne') return ctx.eauMine ? null : { id: 'vanne', fenetre: 'point', etapes: [clic('#m-vanne'), clic('#point [data-vanne]', LIRE_FICHE)], fin: () => vue('operateur') };
        if (g.sel === '#m-zone') {
          const Z = ctx.zone, cote = Z?.suivant();
          if (!cote || Z.part) return null;   // l'aide s'écarte : attendre qu'il soit sorti
          const occupe = Z.occupe(cote);
          return { id: `zone-${cote}-${occupe}`, fenetre: 'point', etapes: [clic('#m-zone'), clic(`#point [data-zone="${occupe ? 'ecarter' : 'libre'}"]`, LIRE_FICHE)] };
        }
        return { id: g.sel, etapes: [clic(g.sel)] };
      },
    },
    surEtat: () => { majMission(true); rendu.demander(); },
    // « Reprendre à cette étape » : pas de la simulation faits d'un coup (comme SIM.avancer)
    avancer: (sec, dt = 1 / 30) => { for (let k = 0; k < Math.round(sec / dt); k++) pasLogique(dt); consoleUI.maj(true); majMission(true); majEtat(); rendu.demander(); },
  });

  // fiches de la zone et de la vanne d'eau (fiches-t.js) ; la caméra y va sans traverser la foreuse. L'opérateur qui marche
  // regarde de ses yeux : la caméra reste où il est
  const fiches = creerFichesT({
    ctx, partie: () => partie, camera, canvas: renderer.domElement, machine: model.root, vanne: ouVanne,
    aller: (pos, cible) => {
      if (marcheur.actif()) return;
      t1SuitCamera = false;
      allerA(pos, cible);
      if (anim) anim.via = marcheur.passage(anim.p0, anim.p1);
    },
    ouvrir: () => ouvrirFenetre('point'), rendreFocus: () => rendreFocus(), ecarter, toast, son: (n) => sons.evt(n),
    suite: (verifiee) => {
      if (verifiee) { toast(t('zone_libre_ok'), 'ok'); if (!marcheur.actif()) vue('operateur'); }
      if (partie && !partie.fini) partie.pas(0);
      majMission(true);
      rendu.demander();
    },
  });

  /** Le corps du foreur suit la marche, sous la caméra (caché : la caméra est à ses yeux). */
  function suivreMarcheur() {
    if (!T1) return;
    const q = camera.position, c = marcheur.cap();
    T1.position.set(q.x - Math.sin(c) * 0.1, hSol(q.x, q.z), q.z - Math.cos(c) * 0.1);
    T1.rotation.y = c;
  }
  /** Retour à la vue de l'opérateur : la caméra reste aux yeux du foreur pendant qu'il marche jusqu'à la
   *  télécommande, le regard dans le sens de la marche ; arrivé, la vue de l'opérateur. */
  const _oeil = new THREE.Vector3(), _vise = new THREE.Vector3();
  function retourT1(dt) {
    if (!T1) { t1SuitCamera = false; return; }
    if (!gT1.occupe()) { t1SuitCamera = false; t1Rentre = false; vue('operateur'); return; }
    const c = T1.rotation.y, fx = Math.sin(c), fz = Math.cos(c);
    _oeil.set(T1.position.x + fx * 0.1, T1.position.y + 1.62, T1.position.z + fz * 0.1);
    _vise.set(_oeil.x + fx * 2, _oeil.y - 0.35, _oeil.z + fz * 2);
    const k = 1 - Math.exp(-dt * 12);
    camera.position.lerp(_oeil, k); controls.target.lerp(_vise, k);
    camera.lookAt(controls.target);
  }
  /** Zone de danger (manuel de la DU311, p. 39 : personne dans la zone de l'engin en fonctionnement ; le manuel ne
   *  donne pas de distance, limites de formation du simulateur) : à moins de 1,5 m de la machine, ou de 2,6 m de
   *  l'axe de forage, mât dressé. Le danger est d'y être pendant que la machine fonctionne (déplacement ou mouvement
   *  commandé). */
  function surveillerMarche() {
    const q = marcheur.position(), a = axeMonde(), s = eris.s;
    const dans = marcheur.distanceMachine(q.x, q.z) < 1.5
      || (Math.abs(rig.get('tilt')) < 20 * DEG && Math.hypot(q.x - a.x, q.z - a.z) < 2.6);
    const manettes = !!(s.L.x || s.L.y || s.R.x || s.R.y);
    const enMarche = !pauses.size && s.power && !s.estop && (pilote.etat.chenilles > 0.005 || (bougeDernier && manettes));
    const danger = dans && enMarche;
    marcheur.majZone(danger ? 'danger' : dans ? 'zone' : 'sure');
    if (danger && !dangerPrec) {
      toast(`⚠ ${t('marche_alerte')}`, 'danger');
      if (partie && !partie.fini) partie.evenement({ type: 'operateur-zone' });
    }
    dangerPrec = danger;
  }

  /** Bouton à deux touchers : le premier change le libellé (« Toucher encore pour confirmer ») pendant 5 s, le second
   * lance l'action. cle : clé i18n du libellé normal (comme la DU311, main.js). */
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
  function ouvrirFenetre(id) {
    const a = document.activeElement;
    if (a && a !== document.body && !a.closest('.fenetre')) declencheur = a;
    fermerFenetres(false);
    const f = $(`#${id}`);
    f.hidden = false;
    f.tabIndex = -1; f.focus({ preventScroll: true });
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
      .filter((n, _, l) => n.type !== 'radio' || n === (l.find((x) => x.type === 'radio' && x.name === n.name && x.checked) || l.find((x) => x.type === 'radio' && x.name === n.name)));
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
  const ouvrirMenu = () => { remplirMenu(); ouvrirFenetre('menu'); };
  $('#btn-menu').addEventListener('click', ouvrirMenu);
  $('#btn-vue').addEventListener('click', () => {
    const suivante = VUES[(VUES.indexOf(vueCourante) + 1) % VUES.length];
    if (marcheur.actif()) sortirMarche(suivante); else vue(suivante);
  });
  $('#btn-marche').addEventListener('click', () => basculerMarche());
  $('#btn-aide').addEventListener('click', () => { remplirAide(); ouvrirFenetre('aide'); });
  $('#btn-qr').addEventListener('click', () => ouvrirFenetre('qr'));
  $('#btn-son').addEventListener('click', () => { sons.basculer(); majTextes(); });
  $('#btn-langue').addEventListener('click', () => {
    changerLangue(en() ? 'fr' : 'en'); majTextes(); majMission(true); remplirMenu(); consoleUI.maj(true);
    dernierMsg = null; // le message de la console est réécrit dans la nouvelle langue au prochain rafraîchissement
    dernierEtat = '';
    // fenêtres ouvertes réécrites dans la nouvelle langue (la partie n'est pas enregistrée de nouveau)
    if (!$('#aide').hidden) remplirAide();
    fiches.langue();
    if (!$('#resultat').hidden && dernierResultat) afficherResultat(dernierResultat.p, dernierResultat.D);
  });
  $('#btn-console').addEventListener('click', () => {
    const on = document.body.classList.toggle('console-pliee');
    $('#btn-console').setAttribute('aria-expanded', String(!on));
    // libellé selon l'état (sans majTextes, qui recadre la caméra) ; l'écran ERIS agrandi est réduit
    const sp = $('#btn-console span');
    sp.dataset.t = on ? 'deplier' : 'plier'; sp.textContent = t(sp.dataset.t);
    consoleUI.agrandir(false);
  });

  function majTextes() {
    [...confirmations].forEach((r) => r());   // « Toucher encore pour confirmer » revient au libellé normal, dans la nouvelle langue
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    document.title = `${t('titre')} — DU311-T`; // titre de l'onglet dans la langue choisie
    $('#btn-son').textContent = sons.muet() ? t('son_off') : t('son_on');
    $('#btn-langue').textContent = en() ? 'FR' : 'EN';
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
  }

  // Menu : modèles et scénarios
  function remplirMenu() {
    const m = progres.lire(IDS_T, STOCK);
    const b = progres.bilan(m, IDS_T);
    menuModeles($('#menu-modeles'), t, esc);
    const demoTitre = L('Démonstration : le simulateur prend les commandes et montre ce scénario', 'Demonstration: the simulator takes the controls and shows this scenario');
    $('#menu-liste').innerHTML = `<p class="bilan">${esc(t('progression', b.reussis, b.total))}</p>
      <button type="button" class="demo-tout" id="menu-demo"><span class="ic" aria-hidden="true">🎓</span><span class="tx"><b>▶ ${esc(L('Démonstration complète', 'Full demonstration'))}</b>
        <small>${esc(L(`Le simulateur prend les commandes et joue les ${SCENARIOS_T.length} scénarios à la suite : chaque geste est montré sur les manettes et expliqué. Pause et reprise des commandes à tout moment.`,
    `The simulator takes the controls and plays the ${SCENARIOS_T.length} scenarios in a row: each action is shown on the joysticks and explained. Pause or take the controls at any time.`))}</small></span></button>
      <ol class="scen">${SCENARIOS_T.map((x, i) => {
      const r = m[x.id];
      const suivant = b.suivant === x.id;
      return `<li class="avec-demo${r?.reussi ? ' reussi' : ''}${suivant ? ' suivant' : ''}"><button data-lancer="${x.id}">
        <span class="ic" aria-hidden="true">${x.icone}</span><span class="tx"><b>${i + 1}. ${esc(t(x.titre))}</b><small>${esc(t(x.desc))}</small></span>
        <span class="res">${r ? `${r.reussi ? '✔ ' : ''}${r.score}/100 · ${esc(t('essais', r.essais))}` : suivant ? esc(t('a_faire')) : ''}</span></button>
        <button type="button" class="scen-demo" data-demo="${x.id}" title="${esc(demoTitre)}" aria-label="${esc(`${L('Démonstration', 'Demonstration')} : ${t(x.titre)}`)}">▶ <span class="dl">${esc(L('Démonstration', 'Demonstration'))}</span><span class="dc">${esc(L('Démo', 'Demo'))}</span></button></li>`;
    }).join('')}<li class="libre"><button data-lancer=""><span class="ic">🎮</span><span class="tx"><b>${esc(t('libre'))}</b><small>${esc(t('libre_desc'))}</small></span></button></li></ol>
      <p class="note">🔥 ${esc(L('« La foreuse prend feu » se joue sur la DU311. Ses gestes viennent du manuel de l’utilisateur de la DU311 (p. 51 à 55) ; celui de la DU311-T n’est pas dans ce projet.',
    '“The rig catches fire” is played on the DU311. Its actions come from the DU311 operator’s manual (p. 51 to 55); the DU311-T’s is not in this project.'))}</p>
      ${htmlHistorique(progres.historique(IDS_T, STOCK).slice(0, 10), SCENARIOS_T)}
      <button class="btn petit" id="menu-effacer">${esc(t('effacer'))}</button>`;
    $('#menu-liste').querySelectorAll('[data-lancer]').forEach((bt) => bt.addEventListener('click', () => lancer(bt.dataset.lancer || null)));
    $('#menu-liste').querySelectorAll('[data-demo]').forEach((bt) => bt.addEventListener('click', () => demo.demontrer(bt.dataset.demo)));
    $('#menu-demo').addEventListener('click', () => demo.toutDemontrer());
    // deux touchers : un seul toucher ne peut pas effacer la progression d'un opérateur
    deuxTouchers($('#menu-effacer'), 'effacer', () => { effacerProgression(); toast(t('effacer_ok'), 'ok'); remplirMenu(); });
    remplirQualite();
  }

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
      ['Tracks (TRAM mode)', 'Hold Tram Enable (bottom button of the left joystick, or key 5) during the whole move; released, tramming stops (manual p. 138). Pull the right joystick and the unit comes towards you, push it and it moves away. Sideways, the two tracks run at different speeds and the rig turns; with no forward motion it pivots on the spot. Tramming is locked until the outriggers are up and the stingers in. In the simulator, with the mouse: one click on Tram Enable locks it down 🔒, a second click releases it; a quick tap on key 5 does the same. Touch: one finger on Tram Enable, another on the joystick.'],
      ['Mast', 'The mast travels laid on the carrier (Dump 0° on the screen). Before Dump Up, extend the feed about 10 cm (simulator limit) so its top clears the back (roof). Laid back more than 45°, it can neither swing nor slide; to lay it down again, centre it and retract the stingers first.'],
      ['Demonstration', '“▶ Demonstration” (scenario menu, mission panel, or “Show me” in the help bubble): the simulator takes the controls and plays the scenario one action at a time; a finger shows the control used, the joystick moves, and the bubble explains the action. “Full demonstration” plays every scenario in a row. Pause freezes the rig (the view stays free); touching any console control gives you the controls back. A demonstrated scenario does not count in your progress.'],
      ['Safety rules', 'They come from the DU311 operator’s manual; the DU311-T operator’s manual is not in this project. Test the emergency stop at start-up (p. 45, 156). Open the mine water before starting the compressor (p. 152). Check that the area is clear (p. 39, 161), then sound the horn before every move, also after a stop (p. 161). Tram only with the mast laid down (p. 161). Use the emergency stop only when there is danger (p. 44, 46). Report every near miss (p. 32).'],
      ['Emergency stop', 'Red button or space bar: pressed at once. To release it, hold the button or the space bar 1 s (on the rig it is turned or pulled, p. 46). Then reset it in SYSTEM mode, Error layer (Reset).'],
      ['Camera', 'Operator view: drag to turn your head; zoom in the other views (wheel or pinch). “View” cycles operator, overview, mast and top views.'],
      ['Walk', '“🚶 Walk” (or M) takes you away from the remote: you walk around the drift at eye level, as the driller. Drag to look around; move with W A S D (forward, back, side steps) or the arrow keys (forward, back, turn), the on-screen arrows or the wheel; I K, J L and U O do the same. Walls and the rig stop you. The ERIS remote stays on its tripod, outside the danger zone, and the on-screen console still works. Nobody may stand in the danger zone of the rig while it is running; the simulator limit is 1.5 m from the rig (2.6 m from the drill axis, mast upright): it is a critical fault in the scenarios. M, Esc or “Back to remote” to go back.'],
      ['Sources', 'Sandvik DU311-TVK parts manual (s/n 10680) and DU311-T data sheet. There is no DU311-T operator’s manual in this project: the ERIS remote and the pages quoted are those of the DU311 operator’s manual. Speeds and pressures come from the hydraulic circuit; some values are estimated. Drilling is not simulated on this model yet.'],
    ] : [
      ['Manettes', 'Glisser les pastilles rondes (doigt ou souris), ou au clavier : gauche W A S D, droite flèches.'],
      ['Boutons des manettes', 'Les boutons au-dessus de chaque pastille, ou les touches 1 à 5 (gauche) et 6 à 0 (droite), E (bouton de côté droit). La liste de l’écran se clique aussi (sauf Tram Enable : son bouton ou la touche 5).'],
      ['Changer de mode', 'Maintenir la touche Mode (Q) et pousser la manette gauche vers la gauche ou la droite (manuel p. 124). Dans le simulateur, à la souris : un clic sur la touche Mode la verrouille enfoncée 🔒, un second clic la relâche ; un appui bref sur Q fait de même.'],
      ['Chenilles (mode TRAM)', 'Tenir Tram Enable (bouton du bas de la manette gauche, ou touche 5) pendant tout le déplacement ; relâché, le déplacement s’arrête (manuel p. 138). Tirer la manette droite : l’unité vient vers vous ; la pousser : elle s’éloigne. De côté, les deux chenilles tournent à des vitesses différentes et la foreuse tourne ; sans avancer, elle pivote sur place. Le déplacement reste verrouillé tant que les stabilisateurs ne sont pas relevés et les élindes rentrées. Dans le simulateur, à la souris : un clic sur Tram Enable le verrouille enfoncé 🔒, un second clic le relâche ; un appui bref sur 5 fait de même. Au doigt : un doigt sur Tram Enable, un autre sur la manette.'],
      ['Mât', 'Le mât voyage couché sur le porteur (Dump 0° à l’écran). Avant Dump Up, sortir l’avance d’environ 10 cm (limite du simulateur) pour que son sommet passe sous le toit. Couché à plus de 45°, il ne peut ni se balancer ni glisser ; pour le recoucher, le recentrer et rentrer les élindes d’abord.'],
      ['Démonstration', '« ▶ Démonstration » (menu des scénarios, panneau de la mission ou « Montre-moi » de la bulle d’aide) : le simulateur prend les commandes et joue le scénario geste par geste ; un doigt montre la commande utilisée, la manette bouge et la bulle explique le geste. « Démonstration complète » joue tous les scénarios à la suite. Pause fige la machine (la vue reste libre) ; toucher une commande de la console vous rend les commandes. Un scénario montré ne compte pas dans votre progression.'],
      ['Règles de sécurité', 'Elles viennent du manuel de l’utilisateur de la DU311 ; celui de la DU311-T n’est pas dans ce projet. Essayer l’arrêt d’urgence au démarrage (p. 45, 156). Ouvrir l’eau de la mine avant de démarrer le compresseur (p. 152). Vérifier que la zone est libre (p. 39, 161), puis klaxonner avant chaque départ, aussi après un arrêt (p. 161). Rouler seulement mât couché (p. 161). Arrêt d’urgence seulement en cas de danger (p. 44, 46). Signaler tout quasi-accident (p. 32).'],
      ['Arrêt d’urgence', 'Bouton rouge ou barre d’espace : enfoncé aussitôt. Pour le relâcher, tenir le bouton ou la barre d’espace 1 s (sur la machine, on le tourne ou on le tire, p. 46). Le réinitialiser ensuite en mode SYSTEM, couche Error (Reset).'],
      ['Caméra', 'Vue Opérateur : glisser pour tourner la tête ; zoom dans les autres vues (molette ou pincer). « Vue » passe de l’opérateur à l’ensemble, au mât et au-dessus.'],
      ['Se déplacer', '« 🚶 Se déplacer » (ou M) fait quitter la télécommande : vous marchez dans la galerie à hauteur d’yeux, comme le foreur. Glisser pour tourner la tête ; avancer avec W A S D (avancer, reculer, pas de côté) ou les flèches du clavier (avancer, reculer, tourner), les flèches à l’écran ou la molette ; I K, J L et U O font de même. Les parois et la foreuse arrêtent le pas. La télécommande ERIS reste sur son trépied, hors de la zone de danger, et la console à l’écran reste utilisable. Personne ne doit se tenir dans la zone de danger de la machine pendant qu’elle fonctionne ; la limite du simulateur est de 1,5 m de la machine (2,6 m de l’axe de forage, mât dressé) : c’est une faute critique dans les scénarios. M, Échap ou « Revenir à la télécommande » pour revenir.'],
      ['Sources', 'Manuel de pièces Sandvik DU311-TVK (s/n 10680) et fiche technique DU311-T. Il n’y a pas de manuel de l’utilisateur de la DU311-T dans ce projet : la télécommande ERIS et les pages citées sont celles du manuel de l’utilisateur de la DU311. Vitesses et pressions tirées du circuit hydraulique ; certaines valeurs sont estimées. Le forage n’est pas encore simulé sur ce modèle.'],
    ];
    lignes.splice(lignes.length - 1, 0, ...lignesCommunes(true));   // avant les sources
    lignes.unshift([t('debut'), texteDebut(SCENARIOS_T, 't-demarrer')]);
    $('#aide-corps').innerHTML = `<dl>${lignes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="note"><a href="${BASE}#du311-std.utilisation" target="_blank" rel="noopener">${L('Ouvrir le manuel de l’utilisateur de la DU311', 'Open the DU311 operator’s manual')}</a> · <a href="${BASE}#du311.P010" target="_blank" rel="noopener">${L('Pièces de la DU311-T en 3D', 'DU311-T parts in 3D')}</a><br>${esc(t('aide_reseau'))}</p>`;
  }

  // Panneau de la mission
  let derniereMission = '';
  function majMission(force = false) {
    if (!def || !partie) return;
    const etapes = def.etapes.map((x, i) => `<li class="${i < partie.etape ? 'fait' : i === partie.etape ? 'cours' : ''}">${esc(t(x.t))} <small>${esc(t('page'))} ${x.page}</small></li>`).join('');
    let extra = '';
    // zone à vérifier avant de rouler (p. 161, étape 4) : un bouton par côté, celui du côté à regarder d'abord (m-zone)
    if (def.etapes[partie.etape]?.zone && !ctx.zoneLibre) {
      const suivant = ctx.zone.suivant();
      extra = COTES.map((c) => `<button class="btn" id="m-zone${c === suivant ? '' : `-${c}`}" data-cote="${c}">${ctx.zone.vus.has(c) ? '✔ ' : ''}${esc(t(FICHES_ZONE[c].bouton))}</button>`).join(' ');
    }
    if (def.vanneEau) extra = `<button class="btn petit" id="m-vanne">${ctx.eauMine ? '✔ ' : ''}${esc(t(VANNE))}</button>`;
    if (def.intrusion) {
      // rien n'annonce le travailleur avant l'arrêt d'urgence (c'est la réaction qui est évaluée) ; après, une ligne neutre
      const I = ctx.intrusion, alerte = eris.s.estop || eris.s.alarmes.length;
      if (I.arret && !I.degagee) extra = `<p class="note">${esc(t('arret_attente'))}</p>`;
      // machine arrêtée sans danger, ou console éteinte : la remettre en marche pour reprendre le travail
      if (I.coupe && !I.declenchee && !(eris.s.pompe && !alerte)) extra = `<p class="note">${esc(t(alerte ? 'reprise_attente' : 'reprise_arret'))}</p>`;
      // dernière étape : signaler le quasi-accident au superviseur (p. 32)
      if (I.arret && partie.etape === def.etapes.length - 1 && !ctx.signale) extra = `<button class="btn" id="m-signaler">${esc(t('signaler'))}</button>`;
    }
    const fautes = partie.fautes.map((f) => `<li>−${f.pts} ${esc(t(f.t))}</li>`).join('');
    const html = `${etapes}|${extra}|${fautes}|${lang()}`;
    if (!force && html === derniereMission) return;
    derniereMission = html;
    $('#m-titre').textContent = t(def.titre);
    $('#m-desc').textContent = `${def.avis ? `⚠ ${t(def.avis)} ` : ''}${t(def.desc)}${def.regle ? ` ${t(def.regle)}` : ''}`;
    $('#m-etapes').innerHTML = etapes;
    $('#m-extra').innerHTML = extra;
    // bouton d'action de l'étape : en tête du panneau, sous le titre (sim.css), comme sur la DU311
    $('#m-extra').classList.toggle('tete', /\bid="m-(zone|vanne|signaler)"/.test(extra));
    $('#m-vanne')?.addEventListener('click', () => fiches.ouvrirVanne());
    $('#m-extra').querySelectorAll('[data-cote]').forEach((b) => b.addEventListener('click', () => fiches.regarderZone(b.dataset.cote)));
    $('#m-signaler')?.addEventListener('click', () => { ctx.signale = true; toast(t('signale_ok'), 'ok'); partie.pas(0); majMission(true); });
    $('#m-fautes').innerHTML = fautes ? `<ul>${fautes}</ul>` : '';
    miseEnPage.mission(partie, def);
  }
  $('#m-plier').addEventListener('click', () => { const on = $('#mission').classList.toggle('plie'); $('#m-plier').setAttribute('aria-expanded', String(!on)); });
  deuxTouchers($('#m-stop'), 'abandonner', () => { if (partie && !partie.fini) partie.abandonner(); });

  let dernierResultat = null;
  function finPartie(p) {
    // la démonstration a-t-elle joué dans cette partie ? (demonstration.js)
    const D = demo.finPartie(p);
    // un scénario arrêté par l'apprenant, ou joué par la démonstration, n'est pas enregistré dans sa progression
    // (l'historique s'écrit après la meilleure note, dans cet ordre)
    if (def && !p.abandon && !D.joue) {
      progres.garder(def.id, p.note, p.reussi, IDS_T, STOCK);
      progres.ajouterHistorique(def.id, p.note, p.reussi, p.temps, STOCK, undefined, !!p.aide);
    }
    sons.evt(p.reussi ? 'reussi' : 'faute');
    majMission(true);
    // démonstration complète : le scénario suivant se lance de lui-même (annoncé dans le bandeau), sans fenêtre
    if (D.suite) return;
    dernierResultat = { p, D };
    afficherResultat(p, D);
    ouvrirFenetre('resultat');
  }
  /** Fenêtre du résultat (aussi au changement de langue : la partie n'est pas enregistrée de nouveau). D : ce que la
   *  démonstration a fait dans la partie (demo.finPartie). */
  function afficherResultat(p, D) {
    const suivant = IDS_T[IDS_T.indexOf(def.id) + 1];
    const tete = (html, titre = t(def.titre)) => `<div class="f-tete"><b id="resultat-t">${esc(titre)}</b><button class="fermer" data-ferme="resultat" aria-label="${esc(t('fermer'))}">✕</button></div>${html}`;
    // boutons : [action, libellé, principal]
    const boutons = (liste) => `<div class="btns">${liste.filter(Boolean).map(([r, lib, prim]) => `<button class="btn${prim ? ' prim' : ''}" data-r="${r}">${esc(lib)}</button>`).join('')}</div>`;
    if (D.demo && p.reussi) {
      // scénario montré jusqu'au bout : à l'apprenant de le faire
      const detail = D.fin ? `${IDS_T.length} ${L('scénarios montrés', 'scenarios shown')}` : `${t('temps')} ${mmss(p.temps)} · ${t('etapes')} ${p.etape}/${def.etapes.length}`;
      $('#resultat').innerHTML = tete(`<div class="res-tete demo"><span class="res-note">▶</span><span>${esc(D.fin ? L('Démonstration complète terminée', 'Full demonstration finished') : L('Démonstration terminée', 'Demonstration finished'))}<br><small>${esc(detail)}</small></span></div>
        <p class="demo-note">${esc(D.fin ? L('À vous maintenant : refaites les scénarios dans l’ordre, la bulle « Comment faire » vous guide à chaque étape. Une démonstration ne compte pas dans votre progression.', 'Your turn now: do the scenarios in order, the “How to” bubble guides you at each step. A demonstration does not count in your progress.')
    : L('À vous maintenant : refaites ce scénario, la bulle « Comment faire » vous guide à chaque étape. Une démonstration ne compte pas dans votre progression.', 'Your turn now: do this scenario yourself, the “How to” bubble guides you at each step. A demonstration does not count in your progress.'))}</p>
        ${p.fautes.length ? `<h4>${esc(t('fautes'))}</h4>${listeFautes(p, def)}` : ''}
        ${boutons(D.fin ? [['premier', L('À vous : commencer le scénario 1', 'Your turn: start scenario 1'), true], ['menu', t('menu')]]
    : [['re', L('À vous : faire ce scénario', 'Your turn: do this scenario'), true], suivant && ['demo-suiv', `▶ ${L('Démonstration suivante', 'Next demonstration')}`], ['menu', t('menu')]])}`, D.fin ? L('Démonstration complète', 'Full demonstration') : undefined);
    } else {
      // même bilan que la DU311 (bilan.js) ; les pages citées sont celles de son manuel
      $('#resultat').innerHTML = htmlBilan(p, def, { suivant: !!suivant, demoJouee: !!D.joue, source: t('pages_du311') });
    }
    const sur = (r, f) => $('#resultat').querySelector(`[data-r="${r}"]`)?.addEventListener('click', f);
    sur('re', () => lancer(def.id));
    sur('suiv', () => lancer(suivant));
    sur('demo-suiv', () => demo.demontrer(suivant));
    sur('premier', () => lancer(IDS_T[0]));
    sur('menu', ouvrirMenu);
  }

  // ---------------------------------------------------------------- boucle

  let dernierMsg = null, dernierMsgPilote = null;
  let last = performance.now();
  let uiT = 0;
  const p0 = new THREE.Vector3(), dep = new THREE.Vector3();
  function pasLogique(dt) {
    p0.copy(model.root.position);
    demo.pas(dt);   // la démonstration, si elle a les commandes, agit avant le pilote
    const bouge = pilote.pas(dt);
    bougeDernier = bouge;
    surveillerScenario();
    if (partie && !partie.fini) partie.pas(dt);
    // Vues orbitales : la caméra suit la machine quand elle se déplace. Vue de l'opérateur, marche et retour à pied :
    // rien ne suit, le foreur reste où il est et tourne seulement la tête.
    dep.copy(model.root.position).sub(p0);
    if (dep.lengthSq() > 0 && vueCourante !== 'operateur' && !marcheur.actif() && !t1SuitCamera) {
      camera.position.add(dep);
      controls.target.add(dep);
      if (anim) { anim.p1.add(dep); anim.c1.add(dep); }
    }
    if (bouge || rig.dirty) { rig.apply(); sc.ombres.demander(); rendu.demander(); }
    // gestes des travailleurs (marche, postures)
    if (gT1.pas(dt) | gT2.pas(dt)) { sc.ombres.demander(); rendu.demander(); }
    return bouge;
  }
  const SILENCE = { pompe: false, debit: 0, compresseur: false, air: false, mouvement: 0, rpm: 0, frappe: false, klaxon: false, alarme: false, deplacement: false };
  let erreurs = 0, rendPrec = null;
  function frame(now) {
    // l'image suivante est demandée d'abord : une erreur dans celle-ci n'arrête pas la boucle. Un seul message à
    // l'utilisateur ; la console garde les trois premières erreurs.
    requestAnimationFrame(frame);
    try { image(now); } catch (e) {
      if (erreurs < 3) console.error(e);
      if (erreurs++ === 0) toast(t('erreur_boucle'), 'danger');
    }
  }
  function image(now) {
    const dtReel = Math.max(0, (now - last) / 1000);
    last = now;
    const dt = Math.min(0.1, dtReel); // caméra, phares et sons
    consoleUI.majAmpli(now);
    demo.image(now);
    // affichage interrompu : rien n'avance, sons coupés
    if (pauses.has('contexte')) { sons.maj(SILENCE, dt); rendPrec = null; return; }
    // aide, menu, code QR ou tiroir ☰ ouvert pendant un scénario : la partie attend (chrono figé), rien n'arrive derrière la
    // fenêtre ; les fenêtres de l'exercice (inspection, bilan) n'arrêtent rien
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
    if (t1SuitCamera) retourT1(dt);
    // vue de l'opérateur : la caméra est aux yeux de T1, qui n'est alors pas dessiné
    if (T1) {
      teteT1.copy(T1.position).y += 1.55;
      if (montrerT1(Math.hypot(camera.position.x - teteT1.x, camera.position.z - teteT1.z) > 0.45 || Math.abs(camera.position.y - teteT1.y) > 0.6)) rendu.demander();
    }
    // phares de la machine (Drill Light)
    if (majPhares(dt)) rendu.demander();
    // signaux de déplacement du panneau ERIS (p. 30) : alarme de déplacement et témoin orange, tant que les chenilles
    // tournent
    const deplacement = !!(eris.s.power && !eris.s.estop && pilote.etat.chenilles > 0.01);
    consoleUI.temoinDeplacement(deplacement);
    // sons : pompe, compresseur, translation, avertisseur, alarme
    // simulation figée (pause de la démonstration, essais) : plus rien ne bouge ni ne sonne, les moteurs tournent
    const fige = pauses.size > 0;
    sons.maj({
      pompe: eris.s.power && eris.s.pompe && !eris.s.estop, debit: fige ? 0 : pilote.etat.debit, compresseur: eris.s.compresseur && !eris.s.estop,
      air: false, mouvement: fige ? 0 : Math.max(Math.abs(pilote.etat.mouvement), pilote.etat.chenilles), rpm: 0, frappe: false,
      klaxon: !fige && eris.s.klaxon > 0, alarme: !fige && eris.s.alarmes.length > 0 && !eris.s.silence, deplacement: !fige && deplacement,
    }, dt);
    if (sc.ombres.avant(now)) rendu.demander();
    // image dessinée seulement si elle change (boucle.js) ; sinon le canevas garde la précédente
    if (rendu.faut(now)) {
      renderer.render(scene, camera);
      // durée des images dessinées à la suite : le rapport de pixels baisse une fois si elles sont trop lentes
      if (rendPrec !== null) qualite.mesurer(now - rendPrec, now);
      rendPrec = now;
      fiches.placer(!!def?.vanneEau);
    } else if (!rendu.enAttente()) rendPrec = null;
    majInterface(now);
  }
  /** Interface (10 fois par seconde) : console, messages, bandeau d'état, chrono et panneau de la mission. */
  let sigConsole = '';
  function majInterface(now) {
    if (now - uiT <= 100) return;
    uiT = now;
    consoleUI.maj();
    // état de la console changé (phares, modes…) : image à refaire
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

  // bandeau d'état : mât (Dump, Swing), avance et glissière, écart de l'axe au marquage, état de la machine
  let dernierEtat = '';
  const cm = (m) => `${Math.round(m * 100)} cm`;
  function majEtat() {
    const v = (b) => rig.get(b);
    const ecart = ecartCible();
    const glis = v('shift');
    const etats = [];
    if (Math.abs(pilote.etat.mouvement) > 0.01) etats.push(`${L('en déplacement', 'tramming')} ${(Math.abs(pilote.etat.mouvement) * 3.6).toFixed(1)} km/h`);
    else if (pilote.etat.chenilles > 0.01) etats.push(L('pivot sur place', 'pivoting on the spot'));
    if (v('tilt') > 89.5 * DEG) etats.push(L('mât couché', 'mast laid down'));
    else if (Math.abs(v('tilt')) < 1.5 * DEG) etats.push(L('mât dressé', 'mast upright'));
    else if (v('tilt') > REPLI) etats.push(L('mât au-dessus du porteur', 'mast over the carrier'));
    const auSol = (b) => v(b) <= -DT.GARDE_STAB + 0.005;
    if (auSol('outF') && auSol('outR')) etats.push(L('stabilisateurs au sol', 'outriggers down'));
    else if (auSol('outF')) etats.push(L('stabilisateurs avant au sol', 'front outriggers down'));
    else if (auSol('outR')) etats.push(L('stabilisateurs arrière au sol', 'rear outriggers down'));
    if (pilote.sol() < 0.03) etats.push(L('pied du mât au sol', 'mast foot on the ground'));
    const el = ['stingDn', 'stingUp'].filter((a) => pilote.etat.contact.get(a) === 1).length;
    if (el === 2) etats.push(L('élindes calées', 'stingers set'));
    else if (el === 1) etats.push(L('une élinde calée', 'one stinger set'));
    const html = `<span><i>Dump</i><b>${Math.round(90 - v('tilt') / DEG)}°</b><small>Swing ${Math.round(Math.abs(v('roll')) / DEG - 90)}°</small></span>
      <span><i>${L('Avance', 'Feed')}</i><b>${cm(-v('ext'))}</b><small>${L('glissière', 'slide')} ${glis > 0.005 ? '+' : ''}${cm(glis)}</small></span>
      <span><i>${L('Axe ↔ marquage', 'Axis ↔ marking')}</i><b>${ecart < 3 ? cm(ecart) : `${ecart.toFixed(1)} m`}</b><small>${ecart <= 0.1 ? L('sur le marquage', 'on the marking') : ecart <= 0.3 ? L('à portée de glissière', 'within slide reach') : ' '}</small></span>
      <span class="cyc" title="${esc(etats.join(' · '))}"><i>${L('Machine', 'Rig')}</i><b>${esc(etats.slice(0, 3).join(' · ') || '—')}</b></span>`;
    if (html !== dernierEtat) { dernierEtat = html; $('#etat').innerHTML = html; }
  }

  // ---------------------------------------------------------------- départ
  majTextes();
  remplirMenu();
  lancer(null);
  // reflets des métaux : l'éclairage réel du poste de forage, capturé machine, travailleurs, accessoires et lampe
  // frontale cachés (scene.js) ; à défaut, un studio très atténué
  try {
    sc.capturerEnvironnement(new THREE.Vector3(CIBLE.x + 1.2, 1.6, CIBLE.z + 0.3), [model.root, T1, T2, frontale, ...accessoires]);
  } catch (e) { console.warn('environnement', e); sc.environnementStudio(); }
  // shaders compilés et première carte d'ombre faite derrière l'écran de chargement : la scène est fluide dès
  // qu'elle paraît (T1 déjà caché en vue de l'opérateur : la première image ne change rien)
  controls.update(); sc.garder();
  if (T1) { teteT1.copy(T1.position).y += 1.55; montrerT1(Math.hypot(camera.position.x - teteT1.x, camera.position.z - teteT1.z) > 0.45 || Math.abs(camera.position.y - teteT1.y) > 0.6); }
  // tablette et téléphone : variante allégée du shader d'usure (moins de lectures de texture par pixel)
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
  // deux images d'attente : le processeur graphique finit derrière la barre le travail de la première image
  await uneImage();
  await uneImage();
  $('#menu').hidden = false;
  etapeChargement(1);
  $('#chargement').hidden = true;
  // onglet de nouveau visible : le temps passé caché n'est pas rattrapé
  // onglet caché : sons suspendus et logique en pause, comme la DU311 (main.js)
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
    modele: 'du311t', eris, rig, pilote, plant, env, partie: () => partie, lancer, ctx, vue, marche: marcheur, basculerMarche, guide, demo,
    pause: (on) => { if (on) pauses.add('essais'); else { pauses.delete('essais'); last = performance.now(); } },
    avancer: (sec, dt = 1 / 30) => { for (let k = 0; k < Math.round(sec / dt); k++) pasLogique(dt); consoleUI.maj(true); majMission(true); majEtat(); },
    axe: () => axeEvalue(), ecart: ecartCible, cible: CIBLE,
    THREE, sc, decor, T1, T2, gT1, gT2, collets: COLLETS, fusion: fus, model, DT,
    qualite, rendu,
  };

  // usage hors ligne : le service worker est enregistré une fois la page chargée (rien n'est téléchargé deux fois)
  // nouvelle version installée pendant que la page est ouverte : rien en cours (ni scénario, ni démonstration), on
  // l'ouvre tout de suite (une fois par version : pas de boucle si le chargement rendait encore l'ancienne) ; sinon,
  // un message propose de recharger quand on aura fini
  horsLigne({ toast, version: (document.querySelector('#version')?.textContent || '').replace(/^v/, '') || null, nouvelle: (v) => {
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
