// Pilote de la DU311-T (foreuse sur chenilles) : relie la console ERIS (prise-en-main/eris.js) à la machine
// (src/sim/du311-t.js : corps, circuit hydraulique) comme pilote.js le fait pour la DU311 sur roues. Chaque
// fonction d'un axe de manette ouvre le tiroir de sa section en proportion de la course ; vitesses et pressions
// viennent du circuit. Rien ne se téléporte et rien ne se traverse : le sol, le toit et les parois de la galerie
// arrêtent les mouvements (enveloppe des corps, src/sim/enveloppe.js), et le mât ne se balance ni ne glisse
// quand il est couché sur le porteur.
//
// Différences avec la DU311 sur roues :
//   - translation sur deux chenilles : Tram Forward / Reverse les entraîne ensemble, Steering Left / Right les
//     différencie (la machine pivote sur place si la manette n'est poussée que de côté) ;
//   - quatre stabilisateurs commandés par paires (avant, arrière), qui descendent de 9 cm jusqu'au sol ;
//   - le mât se couche vers l'arrière sur ses appuis du porteur (Dump Down jusqu'à 0° à l'écran) ;
//   - les fonctions de forage ne sont pas encore simulées (mode DRILL : la console répond, la machine non).
//
// Événements (pilote.on) : deplace (ds), depart (premier mouvement, ou reprise après un arrêt), mat-dresse (translation
// mât pas couché), collision (quoi : paroi, toit, gaine, personne, obstacle), verrou (msg, cle), contact (quoi), toit
// (élinde supérieure en appui), klaxon, estop.
import * as THREE from 'three';
import { GALERIE } from '../scene.js';
import { RIPAGE, trackStep, angleBarbotin } from '../../sim/du311-t.js';
import { mesurer, margePlafond } from '../../sim/enveloppe.js';

const DEG = Math.PI / 180;

const NOM = {
  tilt: { fr: 'Déchargement (Dump)', en: 'Dump' }, shift: { fr: 'Glissement du mât', en: 'Mast slide' },
  roll: { fr: 'Balancement (Swing)', en: 'Swing' }, ext: { fr: 'Extension de l’avance', en: 'Feed extension' },
  stingUp: { fr: 'Élinde supérieure', en: 'Upper stinger' }, stingDn: { fr: 'Élinde inférieure', en: 'Lower stinger' },
  outF: { fr: 'Stabilisateurs avant', en: 'Front outriggers' }, outR: { fr: 'Stabilisateurs arrière', en: 'Rear outriggers' },
};

// Fonction d'un axe de manette ERIS → corps et sens (+1 vers le maximum du corps). Mêmes sens que sur la DU311 :
// commandes alignées sur l'opérateur, debout devant l'unité et face à elle ; stabilisateur « down » = appui au sol ;
// « Feed Extend » descend le pied du mât vers le sol ; « Dump Up » redresse le mât, « Dump Down » le couche.
const AXE = {
  'dump-down': ['tilt', 1], 'dump-up': ['tilt', -1],
  'swing-clockwise': ['roll', -1], 'swing-counterclockwise': ['roll', 1],
  'feed-extend': ['ext', -1], 'feed-retract': ['ext', 1],
  'mast-slide-left': ['shift', 1], 'mast-slide-right': ['shift', -1],
  'upper-stinger-out': ['stingUp', 1], 'upper-stinger-in': ['stingUp', -1],
  'lower-stinger-out': ['stingDn', 1], 'lower-stinger-in': ['stingDn', -1],
  'front-outrigger-down': ['outF', -1], 'front-outrigger-up': ['outF', 1],
  'rear-outrigger-down': ['outR', -1], 'rear-outrigger-up': ['outR', 1],
};
// Fonctions de forage de la console (mode DRILL) : pas encore reliées à la machine sur la DU311-T.
const FORAGE = new Set(['feed-forward', 'feed-reverse', 'rotation-forward', 'rotation-reverse', 'makeup', 'breakout', 'slip-in', 'slip-out',
  'centralizer-in', 'centralizer-out', 'arm-in', 'arm-out', 'clamp-close', 'clamp-open', 'carousel-rotate-in', 'carousel-rotate-out']);

/** Au-delà de ce basculement vers l'arrière, le mât est au-dessus du porteur : ni balancement ni glissière. */
export const REPLI = 45 * DEG;
/** Part de la direction dans le mélange des deux chenilles (manette à fond de côté : 60 % de la vitesse). */
const K_DIR = 0.6;
// Corps du mât (contacts au sol, au toit, aux parois) et tolérances de centrage pour coucher le mât
const MAT = ['roll', 'ext', 'stingUp', 'stingDn'];
// (balayage de collision fait à ± 1° et ± 1 cm, élindes à 1 cm : rien ne touche le porteur)
export const CENTRE = { roll: 1 * DEG, shift: 0.01, elinde: 0.01 };
/** Stabilisateur relevé : à moins de 5 mm de sa butée haute. */
const RELEVE = -0.005;
/** Mât couché sur ses appuis (90°), à 5° près : la même marge que la DU311 (du311-std.js, matCouche). */
const MAT_COUCHE = 85 * DEG;
/** Reprise après au moins 3 s d'arrêt : un nouveau départ, à annoncer (p. 161, étape 7), comme sur la DU311 (pilote.js). */
const ARRET_DEPART = 3;

export function creerPiloteT({ rig, plant, eris, model, env, chenilles, axe }) {
  const hyd = plant.hyd;
  const s = eris.s;
  const v = (b) => rig.get(b);
  const ecouteurs = [];
  const emit = (e) => { for (const f of ecouteurs) f(e); };
  const etat = {
    pose: { x: 0, z: 0, heading: 0 },
    chemin: { G: 0, D: 0 },   // chemin parcouru par chaque chenille (m) : place les maillons et les barbotins
    contact: new Map(),
    msg: null,
    debit: 0,                 // débit total demandé (sons)
    mouvement: 0,             // vitesse de translation (m/s), nulle pendant un pivot sur place
    chenilles: 0,             // vitesse de la chenille la plus rapide (m/s) : non nulle dès que la machine bouge
    arretTram: Infinity,      // temps d'arrêt (s) depuis le dernier mouvement des chenilles (départ : ARRET_DEPART s ou plus)
    collision: false,
  };
  let enLangue = () => false;
  const t2 = (fr, en) => (enLangue() ? en : fr);
  // message affiché : un même texte n'est redit qu'après 3 s
  let dernierTexte = '', dernierT = -1e9;
  const dire = (texte, ton = 'warn') => {
    const now = performance.now();
    if (texte === dernierTexte && now - dernierT < 3000) { dernierT = now; return; }
    dernierTexte = texte; dernierT = now;
    etat.msg = { texte, ton, t: now };
  };

  // ------------------------------------------------------------------ géométrie utile

  const _monde = new THREE.Matrix4(), _m = new THREE.Matrix4();
  /** Matrice de la machine dans la galerie pour une pose (x, z, cap). */
  const monde = (pose = etat.pose) => _monde.makeRotationY(pose.heading).setPosition(pose.x, 0, pose.z);
  /** Boîte d'un groupe de corps dans la galerie, pour les valeurs courantes du rig et une pose. */
  function boite(corps, pose = etat.pose) {
    rig.computeJ();
    return mesurer(env, rig, monde(pose), corps, {});
  }
  /** Point où l'axe de forage coupe le plan du sol (monde), et direction du forage (vers le bas quand le mât est dressé). */
  function axeForage() {
    rig.computeJ();
    const J = _m.multiplyMatrices(monde(), rig.bodies.get('ext').J);
    const a = new THREE.Vector3(...axe.a).applyMatrix4(J), b = new THREE.Vector3(...axe.b).applyMatrix4(J);
    const dir = a.clone().sub(b).normalize();
    const dy = b.y - a.y;
    const k = Math.abs(dy) < 1e-6 ? 0 : -a.y / dy;
    return { point: a.clone().lerp(b, k), dir, pied: a };
  }
  // Plafond au-dessus d'un point (x, z) : toit réel de la galerie (treillis) et dessous de ce qui y pend (gaine de
  // ventilation), donnés par la scène (setPlafond) ; avant qu'elle soit construite, le toit nominal.
  let plafond = () => GALERIE.toit + 0.25;
  let nomPlafond = () => 'toit';
  const SEUIL_PLAFOND = 2.4;   // m : rien ne pend plus bas dans la galerie
  const JEU_TOIT = 0.02;       // m : le mât s'arrête à 2 cm du toit
  const APPUI_TOIT = 0.01;     // m : l'élinde supérieure porte quand son bout est à 1 cm du treillis
  const REARME = 0.01;         // m : jeu à rouvrir, au toit ou à la paroi, avant qu'un nouveau contact recompte une faute
  /** Marge sous le plafond d'un groupe de corps (m, négative s'il le traverse) et point le plus proche. */
  function sousPlafond(corps, pose = etat.pose) {
    rig.computeJ();
    return margePlafond(env, rig, monde(pose), corps, plafond, SEUIL_PLAFOND, {});
  }
  const LIM_Z = GALERIE.demiLargeur - 0.12;
  const horsParois = (b) => Math.max(b.zMax, -b.zMin) > LIM_Z || b.xMin < GALERIE.x0 + 0.3 || b.xMax > GALERIE.x1 - 0.3;
  /** Dépassement d'une boîte hors de la galerie (m, 0 si elle est dedans) : un mouvement qui le réduit reste permis. */
  const depassement = (b) => Math.max(0, b.zMax - LIM_Z, -b.zMin - LIM_Z, GALERIE.x0 + 0.3 - b.xMin, b.xMax - (GALERIE.x1 - 0.3));
  /** Jeu d'une boîte aux parois de la galerie (m, négatif si elle dépasse). */
  const jeuParoi = (b) => Math.min(LIM_Z - b.zMax, LIM_Z + b.zMin, b.xMin - (GALERIE.x0 + 0.3), GALERIE.x1 - 0.3 - b.xMax);

  // Obstacles au sol (personnes, télécommande sur son trépied) : cercles { x, z, r, quoi } donnés par la scène à
  // chaque pas (une personne marche). La foreuse s'arrête avant de les toucher.
  let obstacles = () => [];
  const IDENT = new THREE.Matrix4();
  /** Empreinte au sol de la machine dans son propre repère (boîte de tous ses corps, valeurs courantes du rig). */
  function empreinte() {
    rig.computeJ();
    return mesurer(env, rig, IDENT, null, {});
  }
  /** Jeu entre l'empreinte de la machine (pose) et l'obstacle le plus proche (m, négatif s'ils se touchent). */
  function jeuObstacles(pose, emp) {
    let jeu = Infinity, lequel = null;
    const c = Math.cos(pose.heading), sn = Math.sin(pose.heading);
    for (const o of obstacles()) {
      // centre de l'obstacle dans le repère de la machine
      const dx = o.x - pose.x, dz = o.z - pose.z;
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      const d = Math.hypot(Math.max(emp.xMin - lx, 0, lx - emp.xMax), Math.max(emp.zMin - lz, 0, lz - emp.zMax)) - o.r;
      if (d < jeu) { jeu = d; lequel = o; }
    }
    return { jeu, lequel };
  }

  /** Garde au sol du pied du mât (déflecteur, bas de l'avance) : m au-dessus du sol. */
  const sol = () => boite(['ext', 'roll']).bas;
  /** Point le plus haut du mât, élindes supérieures comprises. */
  const hautMachine = () => boite(MAT).haut;
  /** Marge du mât sous le plafond (m). */
  const margeToit = () => sousPlafond(MAT).marge;
  const releves = () => v('outF') >= RELEVE && v('outR') >= RELEVE;
  const elindesRentrees = () => v('stingUp') <= CENTRE.elinde && v('stingDn') <= CENTRE.elinde;
  /** Mât centré : balancement et glissière au milieu (condition pour le coucher sur le porteur). */
  const centre = () => Math.abs(v('roll')) <= CENTRE.roll && Math.abs(v('shift')) <= CENTRE.shift;

  // ------------------------------------------------------------------ console → fonctions

  /** Fonctions des axes actifs d'une manette : [id, amplitude 0..1] (course de la manette, s.ampli). */
  function fonctions(side) {
    const p = s[side];
    if (!s.power || (!p.x && !p.y)) return [];
    if (side === 'L' && s.modeKey) return [];
    const ax = eris.axes();
    if (side === 'R' && !ax.pointeursR) return [];
    const a = ax[side], k = s.ampli?.[side] || { x: 1, y: 1 };
    return [
      [p.x < 0 ? a.left : p.x > 0 ? a.right : null, k.x ?? 1],
      [p.y > 0 ? a.up : p.y < 0 ? a.down : null, k.y ?? 1],
    ].filter(([id]) => id);
  }
  const fonctionsAxe = (side) => fonctions(side).map(([id]) => id);

  /** Verrouillage d'un mouvement de mise en place (corps a, sens d) : message { fr, en }, ou null s'il est permis. */
  function bloque(a, d) {
    const couche_ = v('tilt') > REPLI;
    if (['tilt', 'shift', 'roll', 'ext'].includes(a) && (etat.contact.get('stingUp') === 1 || etat.contact.get('stingDn') === 1)) {
      return { fr: 'Élindes en appui : les rentrer (couche Stinger) avant de bouger le mât.', en: 'Stingers bearing: retract them (Stinger layer) before moving the mast.' };
    }
    if ((a === 'roll' || a === 'shift') && couche_) {
      return { fr: 'Mât couché à plus de 45° : le redresser (Dump Up, au moins 45° à l’écran) avant de le balancer ou de le glisser.', en: 'Mast laid back more than 45°: raise it (Dump Up, at least 45° on the screen) before swinging or sliding it.' };
    }
    if ((a === 'stingUp' || a === 'stingDn') && d > 0 && couche_) {
      return { fr: 'Mât couché : le dresser avant de sortir les élindes.', en: 'Mast laid back: stand it up before extending the stingers.' };
    }
    if (a === 'tilt' && d > 0 && v('tilt') >= REPLI - 0.5 * DEG) {
      if (!centre()) {
        return { fr: 'Avant de coucher le mât sur le porteur : le recentrer (Swing à −90° à l’écran, glissière au milieu).', en: 'Before laying the mast on the carrier: centre it (Swing at −90° on the screen, slide in the middle).' };
      }
      if (!elindesRentrees()) return { fr: 'Avant de coucher le mât : rentrer les deux élindes.', en: 'Before laying the mast down: retract both stingers.' };
    }
    return null;
  }

  let klaxonPrec = 0;
  let estopPrec = false;
  let compPrec = false; // compresseur en marche au pas précédent (l'arrêt d'urgence l'arrête aussitôt)
  let roulaitDresse = false; // un événement « mat-dresse » par mât dressé, pas un par image
  // refus signalés : un événement « verrou » par appui (front montant), pas un par image
  let refusPrec = new Set(), refusCour = new Set();
  // message de l'arrêt d'un mouvement en appui, redit tant que la commande pousse : [français, anglais] (comme pilote.js)
  const msgContact = new Map();
  /** m : { fr, en } ; l'événement garde les deux langues (bilan de la partie, bilan.js). */
  function refuser(cle, m) {
    refusCour.add(cle);
    if (refusPrec.has(cle)) return;
    const msg = t2(m.fr, m.en);
    emit({ type: 'verrou', msg, cle, refus: m }); dire(msg);
  }

  /** Un pas de simulation (dt en secondes). Retourne true si la machine a bougé. */
  function pas(dt) {
    const ok = s.power && s.pompe && !s.estop;
    for (const d of hyd.drivers.values()) d.on = ok;
    let msg = '';
    let bouge = false;
    refusPrec = refusCour; refusCour = new Set();

    // klaxon, arrêt d'urgence : événements
    if (s.klaxon > 0 && klaxonPrec <= 0) emit({ type: 'klaxon' });
    klaxonPrec = s.klaxon;
    if (s.klaxon > 0) s.klaxon = Math.max(0, s.klaxon - dt);
    if (s.estop && !estopPrec) emit({ type: 'estop', compresseur: compPrec, mouvement: etat.mouvement });
    estopPrec = s.estop;
    compPrec = s.compresseur && !s.estop;

    // ---------------------------------------------------------------- commandes
    const fns = [...fonctions('L'), ...fonctions('R')];
    const jog = new Map();
    let avance = 0, direction = 0;
    for (const [id, k] of fns) {
      if (AXE[id]) { const [a, d] = AXE[id]; jog.set(a, [d, k]); continue; }
      if (id === 'tram-forward') avance = k;
      if (id === 'tram-reverse') avance = -k;
      if (id === 'steering-right') direction = k;
      if (id === 'steering-left') direction = -k;
      if (ok && FORAGE.has(id)) {
        refusCour.add('forage');
        if (!refusPrec.has('forage')) dire(t2('DU311-T : le forage n’est pas encore simulé. Déplacement et mise en place seulement.', 'DU311-T: drilling is not simulated yet. Tramming and set-up only.'), 'info');
      }
      if (ok && id === 'cable-reel-in') {
        refusCour.add('enrouleur');
        if (!refusPrec.has('enrouleur')) dire(t2('DU311-T : l’enrouleur de câble n’est pas simulé (translation au moteur diesel).', 'DU311-T: the cable reel is not simulated (tramming on the diesel engine).'), 'info');
      }
    }

    const demandes = [];
    const mobiles = [];
    for (const [a, [d, k]] of jog) {
      if (!ok) continue;
      const why = bloque(a, d);
      if (why) { refuser(`il-${a}`, why); continue; }
      const b0 = rig.bodies.get(a);
      // coucher le mât non centré ou élindes sorties : le mouvement s'arrête au seuil de 45°
      const cible = d > 0 ? b0.max : b0.min;
      // l'arrêt garde son message (« rentrer un peu l'avance ») : le générique le remplacerait dès l'image suivante
      if (etat.contact.get(a) === d) { msg = t2(...(msgContact.get(a) ?? [`${NOM[a].fr} : en appui (pression maximale).`, `${NOM[a].en}: bearing (maximum pressure).`])); continue; }
      const dm = plant.toward(a, cible, Math.max(0.12, k));
      if (dm) demandes.push(dm);
      mobiles.push({ a, cible, d });
    }

    // translation : Tram Enable maintenu (pointeurs), stabilisateurs relevés, élindes rentrées, pied du mât dégagé
    let vG = 0, vD = 0;
    if (ok && (avance || direction)) {
      let why = null;
      if (!releves()) why = { fr: 'Translation bloquée : relever les stabilisateurs avant et arrière.', en: 'Tramming locked: raise the front and rear outriggers.' };
      else if (!elindesRentrees()) why = { fr: 'Translation bloquée : rentrer les élindes.', en: 'Tramming locked: retract the stingers.' };
      else if (sol() < 0.05) why = { fr: 'Translation bloquée : pied du mât trop près du sol, rentrer l’avance (Feed Retract).', en: 'Tramming locked: mast foot too close to the ground, retract the feed (Feed Retract).' };
      if (why) refuser('il-drive', why);
      else {
        // mélange des deux chenilles : la gauche (+Z) accélère pour tourner à droite
        vG = avance + K_DIR * direction; vD = avance - K_DIR * direction;
        const mx = Math.max(1, Math.abs(vG), Math.abs(vD));
        vG /= mx; vD /= mx;
        // ripage : plus la machine pivote, plus les patins glissent de côté
        const pivot = Math.abs(vG - vD) / Math.max(1e-6, Math.abs(vG) + Math.abs(vD));
        if (vG) demandes.push({ fn: 'chG', s: vG, ext: RIPAGE * pivot });
        if (vD) demandes.push({ fn: 'chD', s: vD, ext: RIPAGE * pivot });
      }
    }

    const res = plant.solve(demandes);
    etat.debit = [...res.values()].reduce((q, r) => q + Math.abs(r.Q || 0), 0);

    for (const { a, cible, d } of mobiles) {
      const qdot = res.get(a)?.qdot ?? 0;
      if (!qdot) continue;
      const cur = v(a);
      let nv = plant.step(a, qdot, dt, cible);
      // le mât ne passe le seuil de repli (45°) que centré, élindes rentrées : sinon il s'y arrête
      if (a === 'tilt' && d > 0 && cur < REPLI && nv >= REPLI - 0.5 * DEG && (!centre() || !elindesRentrees())) nv = Math.min(nv, REPLI - 0.5 * DEG);
      if (nv === cur) continue;
      const estMat = a !== 'outF' && a !== 'outR';
      const b0 = estMat ? boite(MAT) : null;
      const p0 = estMat ? sousPlafond(a === 'stingUp' ? ['stingUp'] : MAT) : null;
      rig.set(a, nv);
      const retour = () => { rig.set(a, cur); };
      if (estMat) {
        const b1 = boite(MAT);
        if (b1.bas < -0.002 && b1.bas < b0.bas) {
          retour();
          etat.contact.set(a, Math.sign(qdot));
          emit({ type: 'contact', quoi: a });
          msgContact.set(a, a === 'tilt'
            ? ['Pied du mât au sol : rentrer un peu l’avance (Feed Retract) pour finir de dresser le mât.', 'Mast foot on the ground: retract the feed a little (Feed Retract) to finish standing the mast up.']
            : [`${NOM[a].fr} : contact au sol.`, `${NOM[a].en}: ground contact.`]);
          msg = t2(...msgContact.get(a));
          continue;
        }
        if (a === 'stingUp') {
          // appui sur le toit réel au-dessus de l'élinde (treillis du poste de forage)
          const p1 = sousPlafond(['stingUp']);
          if (qdot > 0 && p1.marge < APPUI_TOIT && p1.marge < p0.marge) {
            retour();
            etat.contact.set(a, 1);
            emit({ type: 'toit' });
            msgContact.set(a, ['Élinde supérieure : appui au toit.', 'Upper stinger: bearing on the back (roof).']);
            msg = t2(...msgContact.get(a));
            continue;
          }
        } else {
          // le mât ne doit toucher ni le toit ni ce qui y pend : un mouvement qui l'en écarte reste permis
          const p1 = sousPlafond(MAT);
          if (p1.marge < JEU_TOIT && p1.marge < p0.marge - 1e-4) {
            retour();
            const quoi = nomPlafond(p1.x, p1.z);
            // une seule faute par appui contre le toit (pas une par image)
            if (!etat.contact.has('toit')) emit({ type: 'collision', quoi });
            etat.contact.set('toit', 1);
            msg = quoi === 'gaine' ? t2('Le mât touche la gaine de ventilation : arrêter et revenir.', 'The mast hits the ventilation duct: stop and come back.')
              : a === 'tilt' ? t2('Le haut du mât touche le toit : arrêter. Sortir l’avance (Feed Extend) pour l’abaisser, puis continuer.', 'The top of the mast hits the back (roof): stop. Extend the feed to lower it, then go on.')
                : a === 'ext' ? t2('Le haut du mât touche le toit : l’avance ne rentre pas plus ici.', 'The top of the mast hits the back (roof): the feed cannot retract further here.')
                  : t2('Le mât touche le toit : arrêter et revenir.', 'The mast hits the back (roof): stop and come back.');
            continue;
          }
        }
        if (depassement(b1) > depassement(b0) + 1e-4) {
          retour();
          if (!etat.contact.has('paroi')) emit({ type: 'collision', quoi: 'paroi' });
          etat.contact.set('paroi', 1);
          msg = t2('Le mât touche la paroi de la galerie : arrêter et revenir.', 'The mast hits the gallery wall: stop and come back.');
          continue;
        }
        // La faute de toit ou de paroi ne se réarme qu'une fois le jeu rouvert (comme REARME_TOIT, pilote.js) : un
        // autre axe qui bouge pendant que le premier bute encore ne la fait pas recompter à chaque image.
        if (etat.contact.has('toit') && sousPlafond(MAT).marge >= JEU_TOIT + REARME) etat.contact.delete('toit');
        if (etat.contact.has('paroi') && jeuParoi(b1) >= REARME) etat.contact.delete('paroi');
      }
      etat.contact.delete(a); msgContact.delete(a);
      // un autre mouvement a pu dégager un contact au sol (ex. Feed Retract libère Dump Up) : on réessaiera
      for (const c of [...etat.contact.keys()]) if (!['stingDn', 'stingUp', 'toit', 'paroi'].includes(c)) etat.contact.delete(c);
      bouge = true;
    }

    // chenilles : chaque section donne la vitesse de sa chenille ; la machine avance et pivote
    etat.mouvement = 0;
    etat.chenilles = 0;
    const qG = res.get('chG')?.qdot ?? 0, qD = res.get('chD')?.qdot ?? 0;
    if (qG || qD) {
      const pose0 = { ...etat.pose };
      const emp = empreinte();
      const avant = boite(null, pose0), haut0 = sousPlafond(null, pose0), obs0 = jeuObstacles(pose0, emp);
      const dG = qG * dt, dD = qD * dt;
      const ds = trackStep(etat.pose, dG, dD);
      const haut1 = sousPlafond(null), obs1 = jeuObstacles(etat.pose, emp);
      // un pas qui rapproche d'un obstacle déjà touché est refusé ; celui qui en écarte reste permis
      const heurte = obs1.jeu < 0 && obs1.jeu < obs0.jeu - 1e-6;
      const paroi = depassement(boite(null)) > depassement(avant) + 1e-5;
      if (heurte || paroi || (haut1.marge < JEU_TOIT && haut1.marge < haut0.marge - 1e-5)) {
        Object.assign(etat.pose, pose0);
        const quoi = heurte ? obs1.lequel.quoi : paroi ? 'paroi' : nomPlafond(haut1.x, haut1.z);
        if (!etat.collision) emit({ type: 'collision', quoi });
        etat.collision = true;
        msg = quoi === 'personne' ? t2('Une personne est devant la foreuse : elle s’arrête. Ne jamais avancer vers quelqu’un.', 'A person is in front of the rig: it stops. Never tram towards someone.')
          : quoi === 'obstacle' ? t2('Obstacle devant la foreuse (télécommande, câble) : elle s’arrête. Reculer.', 'Obstacle in front of the rig (remote, cable): it stops. Back up.')
            : quoi === 'paroi' ? t2('Paroi de la galerie : la foreuse s’arrête. Reculer ou pivoter dans l’autre sens.', 'Gallery wall: the rig stops. Back up or turn the other way.')
              : quoi === 'gaine' ? t2('Le mât touche la gaine de ventilation : la foreuse s’arrête. Reculer et s’en écarter.', 'The mast hits the ventilation duct: the rig stops. Back up and keep clear of it.')
                : t2('Le mât touche le toit : la foreuse s’arrête. Reculer, puis abaisser ou coucher le mât.', 'The mast hits the back (roof): the rig stops. Back up, then lower or lay down the mast.');
      } else {
        etat.collision = false;
        etat.chemin.G += dG; etat.chemin.D += dD;
        poser();
        // un pivot sur place n'avance pas (ds = 0) mais ses chenilles tournent : les deux vitesses sont données
        if (dt > 0) { etat.mouvement = ds / dt; etat.chenilles = Math.max(Math.abs(dG), Math.abs(dD)) / dt; }
        emit({ type: 'deplace', ds, pivot: dG - dD });
        bouge = true;
        // p. 161 : en déplacement, mât couché sur ses appuis. Rien ne verrouille : la foreuse roule, avec un avertissement
        // (et une faute, mêmes règles que la DU311, pilote.js)
        const dresse = v('tilt') < MAT_COUCHE;
        if (dresse) {
          msg = t2('Mât dressé : pour se déplacer, le mât doit être à l’horizontale et reposer sur son support (p. 161).', 'Mast raised: to tram, the mast must be horizontal and rest on its support (p. 161).');
          if (!roulaitDresse) emit({ type: 'mat-dresse' });
        }
        roulaitDresse = dresse;
      }
    }
    // départ : premier mouvement des chenilles (pivot sur place compris), ou reprise après au moins ARRET_DEPART s d'arrêt
    if (etat.chenilles) { if (etat.arretTram >= ARRET_DEPART) emit({ type: 'depart' }); etat.arretTram = 0; } else etat.arretTram += dt;

    // État affiché par la console ERIS (mât dressé : Swing −90°, Dump 90° ; mât couché : Dump 0°), mêmes conventions
    // que la DU311 (pilote.js) : la valeur de Swing remonte de −90 quel que soit le côté du balancement, l'aiguille
    // tourne dans le sens horaire avec Swing Clockwise.
    const balance = v('roll') / DEG;
    s.swing = Math.abs(balance) - 90;
    s.swingAig = 90 - balance;
    s.dump = 90 - v('tilt') / DEG;
    s.dumpAig = s.dump;
    // pastille « Outrigger Up » : éteinte tant qu'une paire n'est pas relevée
    s.stabAvant = v('outF') < RELEVE;
    s.stabArriere = v('outR') < RELEVE;
    s.position = 0;
    s.cap = -25 * (vG - vD) / 2;

    if (msg) dire(msg);
    return bouge;
  }

  // ---------------------------------------------------------------- pose

  /** Place la machine, ses maillons de chenille et ses barbotins d'après etat.pose et etat.chemin. */
  function poser() {
    model.root.position.set(etat.pose.x, 0, etat.pose.z);
    model.root.rotation.y = etat.pose.heading;
    chenilles.poser(etat.chemin.G, etat.chemin.D);
    rig.set('barbG', angleBarbotin(etat.chemin.G));
    rig.set('barbD', angleBarbotin(etat.chemin.D));
  }

  /** Nouveau scénario : le premier mouvement est un départ. */
  function oublierArret() { etat.arretTram = Infinity; roulaitDresse = false; }

  return {
    ARRET_DEPART, oublierArret,
    etat, pas, axeForage, poser, fonctionsAxe, sol, hautMachine, margeToit, boite, sousPlafond, horsParois, releves, elindesRentrees, centre,
    on: (f) => ecouteurs.push(f),
    off: (f) => { const i = ecouteurs.indexOf(f); if (i >= 0) ecouteurs.splice(i, 1); },
    emit,
    setLangue: (f) => { enLangue = f; },
    /** hauteur(x, z) : hauteur libre sous le toit et ce qui y pend ; nom(x, z) : 'toit' ou 'gaine'. */
    setPlafond: (hauteur, nom = () => 'toit') => { plafond = hauteur; nomPlafond = nom; },
    /** f() : obstacles au sol du moment, [{ x, z, r, quoi: 'personne' | 'obstacle' }]. */
    setObstacles: (f) => { obstacles = f; },
    empreinte,
    t2: (fr, en) => t2(fr, en),
    dire,
  };
}
