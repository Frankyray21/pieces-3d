// Pilote : relie la console ERIS (modèle d'état de prise-en-main/eris.js, manuel p. 121 à 147) à la machine
// articulée (src/sim : corps, circuit hydraulique) et au train de tiges (train.js). Chaque fonction d'un axe de
// manette ouvre le tiroir de sa section, en proportion de la course de la manette ; la vitesse et la pression
// viennent du circuit. Les verrouillages de la machine, le contact au sol et au toit, les parois de la galerie
// arrêtent les mouvements. Rien ne se téléporte : la simulation est continue, chaque objet garde son état.
//
// Événements (pour les scénarios et les sons) : pilote.on(fn) reçoit { type, ... } :
//   deplace (ds), collision, verrou (msg, cle), contact (quoi), toit, klaxon, estop, mat-train, et ceux du train de
//   tiges (train.js) : trou, collet, fin-course, profondeur, engage, serre, casse, separe, quart-tour, plaque,
//   tige-axe, tige-prise, tige-rangee, cannelure, cannelure-avant, chute, plaque-chargee, air-tot, guide-ouvert,
//   joint-lache, eau-air.
import * as THREE from 'three';
import { INTERLOCKS, driveStep, steerStep, groundClearance, WHEEL_R, REEL_DRUM, RATIO, SPEEDS } from '../sim/du311-std.js';
import { FEED } from '../models/du311-std/feed.js';
import { feedToMachine as fm } from '../models/du311-std/machine.js';
import { GALERIE, HORS_PROFIL } from './scene.js';

const DEG = Math.PI / 180;

// Articulations de mise en place commandées par la console : corps du rig (une commande peut en mener deux).
const ART = {
  front: ['front'], tilt: ['tilt'], shift: ['shift'], roll: ['roll'], ext: ['ext'],
  stingUp: ['stingUp'], stingDn: ['stingDn'], outF: ['outL', 'outR'], outR: ['jackL', 'jackR'],
};
const NOM = {
  front: { fr: 'Direction', en: 'Steering' }, tilt: { fr: 'Déchargement (Dump)', en: 'Dump' }, shift: { fr: 'Glissement du mât', en: 'Mast slide' },
  roll: { fr: 'Balancement (Swing)', en: 'Swing' }, ext: { fr: 'Extension de l’avance', en: 'Feed extension' },
  stingUp: { fr: 'Élinde supérieure', en: 'Upper stinger' }, stingDn: { fr: 'Élinde inférieure', en: 'Lower stinger' },
  outF: { fr: 'Stabilisateurs avant', en: 'Front outriggers' }, outR: { fr: 'Stabilisateurs arrière', en: 'Rear outriggers' },
};

// Fonction d'un axe de manette ERIS → mouvement de mise en place. dir : +1 vers le maximum du corps, -1 vers le
// minimum. Sens choisis d'après le manuel : les commandes sont alignées sur l'opérateur, debout devant l'unité et
// face à elle (p. 138) ; stabilisateur « down » = appui au sol (levée 0) ; « Feed Extend » amène le pied du mât au
// contact du sol (p. 171) ; « Dump Up » redresse le mât.
const AXE = {
  'steering-left': ['front', -1], 'steering-right': ['front', 1],
  'dump-down': ['tilt', 1], 'dump-up': ['tilt', -1],
  'swing-clockwise': ['roll', -1], 'swing-counterclockwise': ['roll', 1],
  'feed-extend': ['ext', -1], 'feed-retract': ['ext', 1],
  'mast-slide-left': ['shift', 1], 'mast-slide-right': ['shift', -1],
  'upper-stinger-out': ['stingUp', 1], 'upper-stinger-in': ['stingUp', -1],
  'lower-stinger-out': ['stingDn', 1], 'lower-stinger-in': ['stingDn', -1],
  'front-outrigger-down': ['outF', -1], 'front-outrigger-up': ['outF', 1],
  'rear-outrigger-down': ['outR', -1], 'rear-outrigger-up': ['outR', 1],
};
// Fonctions du train de tiges (train.js, mode DRILL) : commande et sens.
const TRAIN = {
  'feed-forward': ['avance', 1], 'feed-reverse': ['avance', -1],
  'rotation-forward': ['rotation', 1], 'rotation-reverse': ['rotation', -1],
  makeup: ['vissage', 1], breakout: ['vissage', -1],
  'slip-in': ['plaque', 1], 'slip-out': ['plaque', -1],
  'centralizer-in': ['guide', 1], 'centralizer-out': ['guide', -1],
  'arm-in': ['bras', 1], 'arm-out': ['bras', -1],
  'clamp-close': ['pinces', 1], 'clamp-open': ['pinces', -1],
  'carousel-rotate-in': ['carrousel', 1], 'carousel-rotate-out': ['carrousel', -1],
};
// mouvements du mât et du porteur interdits avec le train dans le trou (p. 173 et 175)
const MAT = ['tilt', 'roll', 'shift', 'ext', 'outF', 'outR', 'front'];

export function creerPilote({ rig, plant, train, eris, model }) {
  const hyd = plant.hyd;
  const s = eris.s;
  const v = (b) => rig.get(b);
  const ecouteurs = [];
  const emit = (e) => { for (const f of ecouteurs) f(e); };
  const etat = {
    pose: { x: 0, z: 0, heading: 0 },
    contact: new Map(),
    msg: null,
    debit: 0,           // débit total demandé (sons)
    mouvement: 0,       // vitesse de translation (m/s)
    collision: false,
    personneZone: false,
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

  const _m = new THREE.Matrix4();
  /** Point où l'axe de forage coupe le plan du sol (monde), et direction du forage. */
  function axeForage() {
    model.root.updateMatrixWorld(true);
    rig.computeJ();
    const J = new THREE.Matrix4().multiplyMatrices(model.root.matrixWorld, rig.bodyMatrix('ext', _m));
    const a = new THREE.Vector3(...fm([0, 0, FEED.AX])).applyMatrix4(J);
    const b = new THREE.Vector3(...fm([0, 1, FEED.AX])).applyMatrix4(J);
    const dir = a.clone().sub(b).normalize();
    const dy = b.y - a.y;
    const t = Math.abs(dy) < 1e-6 ? 0 : -a.y / dy;
    return { point: a.clone().lerp(b, t), dir, pied: a };
  }

  // Pièces des élindes supérieures (leur sommet ne passe pas le toit) et du mât (contrôlé au relevage).
  const elindeHaut = [], mat = [];
  rig.objects.forEach((o) => {
    const n = rig.bodyNames(o.body), obj = o.obj || o.object || o;
    if (n.includes('stingUp')) elindeHaut.push(obj);
    if (n.includes('ext') || n.includes('roll')) mat.push(obj);
  });
  const _b = new THREE.Box3();
  /** Point le plus haut d'un groupe de pièces, pose courante du rig (matrices recalculées). */
  const sommet = { x: 0, z: 0 };   // (x, z) du point le plus haut trouvé par hauteur()
  function hauteur(objets) {
    rig.apply();
    model.root.updateMatrixWorld(true);
    let y = -Infinity;
    for (const o of objets) {
      if (!o?.isObject3D) continue;
      _b.setFromObject(o);
      if (_b.max.y > y) { y = _b.max.y; sommet.x = (_b.min.x + _b.max.x) / 2; sommet.z = (_b.min.z + _b.max.z) / 2; }
    }
    return y;
  }
  // Hauteur du toit (treillis) au-dessus d'un point : celle de la galerie construite (main.js), sinon le toit nominal.
  let toitEn = () => GALERIE.toit;
  const hautElinde = () => hauteur(elindeHaut);
  const hautMachine = () => hauteur(mat);

  // Emprise au sol de la machine (repère machine) : châssis arrière et avant, mât couché compris.
  const COINS_AR = [[-4.45, -1.08], [-4.45, 1.08], [0, -1.1], [0, 1.1]];
  const COINS_AV = [[0, -1.1], [0, 1.1], [2.3, -1.05], [2.3, 1.05], [4.6, -0.75], [4.6, 0.75]];
  function emprise(pose = etat.pose, gamma = v('front')) {
    const pts = [];
    const c = Math.cos(pose.heading), sn = Math.sin(pose.heading);
    const tr = ([x, z]) => [pose.x + x * c + z * sn, pose.z - x * sn + z * c];
    COINS_AR.forEach((p) => pts.push(tr(p)));
    const cg = Math.cos(gamma), sg = Math.sin(gamma);
    COINS_AV.forEach(([x, z]) => pts.push(tr([x * cg + z * sg, -x * sg + z * cg])));
    return pts;
  }
  const hors = (pts) => pts.some(([x, z]) => Math.abs(z) > GALERIE.demiLargeur - 0.12 || x < GALERIE.x0 + 0.3 || x > GALERIE.x1 - 0.3);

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

  function bloque(cmd, dir) {
    const r = INTERLOCKS.find((x) => x.cmd === cmd && (!x.dir || x.dir === dir) && x.when(v));
    return r ? r.msg : '';
  }

  let klaxonPrec = 0;
  let estopPrec = false;
  let airPrec = false;
  let compPrec = false; // compresseur en marche au pas précédent (l'arrêt d'urgence l'arrête aussitôt)
  // refus signalés : un événement « verrou » par appui (front montant), pas un par image
  let refusPrec = new Set(), refusCour = new Set();
  function refuser(cle, msg) {
    refusCour.add(cle);
    if (!refusPrec.has(cle)) { emit({ type: 'verrou', msg, cle }); dire(msg); }
  }

  /** Un pas de simulation (dt en secondes). */
  function pas(dt) {
    const ok = s.power && s.pompe && !s.estop;
    hyd.drivers.get('elec').on = ok;
    hyd.drivers.get('diesel').on = ok;
    let msg = '';
    let bouge = false;
    refusPrec = refusCour; refusCour = new Set();

    // klaxon, arrêt d'urgence : événements
    if (s.klaxon > 0 && klaxonPrec <= 0) emit({ type: 'klaxon' });
    klaxonPrec = s.klaxon;
    if (s.klaxon > 0) s.klaxon = Math.max(0, s.klaxon - dt);
    if (s.estop && !estopPrec) emit({ type: 'estop', compresseur: compPrec });
    estopPrec = s.estop;
    compPrec = s.compresseur && !s.estop;
    // air coupé avant l'eau (p. 204 : toujours couper l'eau avant l'air) : faute de l'opérateur, pas d'une alarme
    // (air de forage ou air de collier ; passer de l'un à l'autre n'est pas une coupure)
    const airOn = s.air || s.collar;
    if (airPrec && !airOn && s.eau && s.compresseur && !s.estop && !s.alarmes.length) emit({ type: 'eau-air' });
    airPrec = airOn;

    // réglages continus de la console (débit d'eau, abaissement, retenue, vitesse de rotation)
    const fns = [...fonctions('L'), ...fonctions('R')];
    for (const [id, k] of fns) {
      if (!ok) continue;
      const pasR = (id.endsWith('increase') ? 1 : -1) * 20 * k * dt;
      const c = (x) => Math.min(100, Math.max(0, x));
      if (id.startsWith('water-flow')) s.debitEau = c(s.debitEau + pasR / 2);
      if (id.startsWith('pulldown-')) s.pulldown = c(s.pulldown + pasR);
      if (id.startsWith('holdback-')) s.holdback = c(s.holdback + pasR);
      if (id === 'rotation-increase' || id === 'rotation-decrease') s.rotationVitesse = c(s.rotationVitesse + pasR);
    }

    // compresseur : poulie et volant du surpresseur
    if (s.compresseur && !s.estop) {
      rig.set('sheave', v('sheave') - SPEEDS.sheave * dt);
      rig.set('flywheel', v('flywheel') - SPEEDS.sheave * RATIO * dt);
      bouge = true;
    }

    // ---------------------------------------------------------------- commandes
    const cmd = { avance: 0, rotation: 0, vissage: 0, plaque: 0, guide: 0, bras: 0, pinces: 0, carrousel: 0 };
    const jog = new Map();
    let drive = 0;
    for (const [id, k] of fns) {
      if (AXE[id]) { const [a, d] = AXE[id]; jog.set(a, [d, k]); continue; }
      if (TRAIN[id]) { const [c, d] = TRAIN[id]; cmd[c] = c === 'carrousel' ? d : d * k; continue; }
      if (id === 'tram-forward') drive = k;
      if (id === 'tram-reverse') drive = -k;
      if (id === 'cable-reel-in' && ok) { rig.set('reel', v('reel') + 0.8 * dt); bouge = true; }
    }
    // Pendant le forage verrouillé, la manette droite n'agit que sur la vitesse de rotation (p. 145).
    if (s.lock) { cmd.avance = 0; cmd.rotation = 0; cmd.vissage = 0; }
    const dansTrou = train.dansTrou();
    // taillant sur le point de toucher le roc : la machine doit être prête (manuel 4.4.8)
    if (ok && (cmd.avance > 0 || s.lock) && !train.E.trou && train.presDuSol()) {
      const pret = pretAForer();
      if (pret) { cmd.avance = 0; cmd.rotation = 0; s.lock = false; refuser('pret', pret); }
    }

    const demandes = [];
    const mobiles = [];
    const g0 = v('front');   // articulation avant ce pas (braquage à l'arrêt : les deux châssis pivotent)
    for (const [a, [d, k]] of jog) {
      const corps = ART[a];
      const cle = a === 'outF' ? 'outriggers' : a === 'outR' ? 'jacks' : corps[0];
      if (!ok) continue;
      if (dansTrou && MAT.includes(a)) {
        refuser('mat-train', t2('Train de tiges dans le trou : ne pas déplacer le mât, le porteur ni les stabilisateurs (remonter le train d’abord).', 'Drill string in the hole: do not move the mast, the carrier or the outriggers (pull the string first).'));
        if (!refusPrec.has('mat-train')) emit({ type: 'mat-train', art: a });
        continue;
      }
      const why = bloque(cle, d);
      if (why) { refuser(`il-${cle}`, why); continue; }
      const b0 = rig.bodies.get(corps[0]);
      const cible = d > 0 ? b0.max : b0.min;
      if (etat.contact.get(a) === d) { msg = `${t2(NOM[a].fr, NOM[a].en)} : ${t2('en appui (pression maximale).', 'bearing (maximum pressure).')}`; continue; }
      for (const b of corps) { const dm = plant.toward(b, cible, Math.max(0.12, k)); if (dm) demandes.push(dm); }
      mobiles.push({ a, corps, cible, d });
    }

    // translation : Tram Enable maintenu (pointeurs), stabilisateurs relevés
    if (ok && drive) {
      const why = bloque('drive');
      if (why) refuser('il-drive', why);
      else if (dansTrou) {
        refuser('mat-train', t2('Train de tiges dans le trou : déplacement interdit.', 'Drill string in the hole: tramming not allowed.'));
        if (!refusPrec.has('mat-train')) emit({ type: 'mat-train', art: 'drive' });
      } else demandes.push({ fn: 'drive', s: drive * 0.3 });
    }

    // train de tiges : avance, rotation, plaque coulissante, guide-mèche, bras, pinces, carrousel
    demandes.push(...train.preparer(dt, cmd, s, ok));

    const res = plant.solve(demandes);
    etat.debit = [...res.values()].reduce((q, r) => q + Math.abs(r.Q || 0), 0);

    for (const { a, corps, cible } of mobiles) {
      const qs = corps.map((b) => res.get(b)?.qdot ?? 0);
      const qdot = qs.reduce((x, q) => (Math.abs(q) < Math.abs(x) ? q : x));
      if (!qdot) continue;
      const cur = v(corps[0]);
      const nv = plant.step(corps[0], qdot, dt, cible);
      const sol0 = groundClearance(rig);
      const toit = a === 'tilt' || a === 'ext' || a === 'roll';
      const h0 = toit ? hautMachine() : 0;
      const e0 = a === 'stingUp' ? hautElinde() : 0;
      corps.forEach((b) => rig.set(b, nv));
      const sol1 = groundClearance(rig);
      const retour = () => { corps.forEach((b) => rig.set(b, cur)); rig.apply(); };
      if (sol1 < -0.002 && sol1 < sol0) {
        retour();
        etat.contact.set(a, Math.sign(qdot));
        emit({ type: 'contact', quoi: a });
        msg = a === 'tilt'
          ? t2('Pied du mât au sol : rentrer un peu l’avance (Feed Retract) pour finir de dresser le mât.', 'Mast foot on the ground: retract the feed a little to finish standing the mast up.')
          : `${t2(NOM[a].fr, NOM[a].en)} : ${t2('contact au sol.', 'ground contact.')}`;
        continue;
      }
      if (a === 'stingUp' && qdot > 0) {
        const e1 = hautElinde();
        // appui sur le toit réel au-dessus de l'élinde (le toit monte à 4,35 m hors du poste de forage)
        if (e1 > toitEn(sommet.x, sommet.z) - 0.01 && e1 > e0) {
          retour();
          etat.contact.set(a, 1);
          emit({ type: 'toit' });
          msg = t2('Élinde supérieure : appui au toit.', 'Upper stinger: bearing on the back (roof).');
          continue;
        }
      }
      // le mât relevé ne doit pas toucher le toit : la pose essayée est mesurée, et un mouvement qui abaisse le haut
      // du mât reste permis
      if (toit) {
        const h1 = hautMachine();
        if (h1 > GALERIE.toit + HORS_PROFIL - 0.02 && h1 > h0 + 1e-4) {
          retour();
          // une seule faute par appui contre le toit (pas une par image)
          if (!etat.contact.has('toit')) emit({ type: 'collision', quoi: 'toit' });
          etat.contact.set('toit', 1);
          msg = t2('Le mât touche le toit : arrêter. Sortir l’avance (Feed Extend) pour abaisser le haut du mât, puis continuer.', 'The mast hits the back (roof): stop. Extend the feed to lower the top of the mast, then go on.');
          continue;
        }
        etat.contact.delete('toit');
      }
      etat.contact.delete(a);
      // un autre mouvement a pu dégager le contact au sol (ex. Feed Retract libère Dump Up) : on réessaiera
      for (const c of [...etat.contact.keys()]) if (!['stingDn', 'stingUp', 'toit'].includes(c)) etat.contact.delete(c);
      bouge = true;
    }
    // Braquage : un porteur articulé ne pivote pas seulement l'avant autour de l'articulation. Les pneus ne glissent
    // pas de côté : le châssis arrière tourne en sens inverse autour de son essieu (roues arrière en sens contraires,
    // différentiel) et l'essieu avant roule un peu ; à l'arrêt, les deux moitiés se replient l'une vers l'autre.
    const dg = v('front') - g0;
    if (Math.abs(dg) > 1e-7) {
      const p0 = { ...etat.pose };
      const dsAv = steerStep(etat.pose, g0, dg);
      if (hors(emprise())) {
        Object.assign(etat.pose, p0);
        rig.set('front', g0);
        if (!etat.collision) emit({ type: 'collision', quoi: 'paroi' });
        etat.collision = true;
        msg = t2('Paroi de la galerie : le braquage s’arrête. Avancer ou reculer un peu, puis braquer.', 'Gallery wall: steering stops. Move forward or back a little, then steer.');
      } else {
        for (const w of ['wFL', 'wFR']) rig.set(w, v(w) - dsAv / WHEEL_R);
        poser();
        bouge = true;
      }
    }
    etat.mouvement = 0;
    if (res.get('drive')?.qdot) {
      const p0 = { ...etat.pose };
      const ds = res.get('drive').qdot * dt;
      driveStep(etat.pose, v('front'), ds);
      if (hors(emprise())) {
        Object.assign(etat.pose, p0);
        if (!etat.collision) emit({ type: 'collision', quoi: 'paroi' });
        etat.collision = true;
        msg = t2('Paroi de la galerie : la foreuse s’arrête. Reculer et braquer.', 'Gallery wall: the rig stops. Back up and steer.');
      } else {
        etat.collision = false;
        for (const w of ['wFL', 'wFR', 'wRL', 'wRR']) rig.set(w, v(w) - ds / WHEEL_R);
        // le câble se déroule quand la foreuse avance (s'éloigne de la prise), s'enroule quand elle recule
        rig.set('reel', v('reel') - ds / REEL_DRUM);
        poser();
        etat.mouvement = ds / dt;
        emit({ type: 'deplace', ds });
        bouge = true;
      }
    }

    bouge = train.appliquer(res, dt, s, ok) || bouge;

    // état affiché par la console ERIS (U139 : mât dressé, Swing -90°, Dump 90°)
    s.swing = v('roll') / DEG - 90;
    s.dump = 90 - v('tilt') / DEG;
    // pastille « Outrigger Up » : les quatre relevés au seuil du verrouillage de la translation
    s.stabAvant = v('outL') < 0.23 || v('outR') < 0.23;
    s.stabArriere = v('jackL') < 0.17 || v('jackR') < 0.17;
    s.position = 0;
    s.cap = -v('front') / DEG;

    if (msg) dire(msg);
    return bouge;
  }

  /** Conditions de la machine avant d'enfoncer le marteau (manuel 4.4.8) ; message si non prête. */
  function pretAForer() {
    if (v('outL') > 0.03 || v('jackL') > 0.03) return t2('Abaisser d’abord les stabilisateurs avant et arrière (mode SETUP, couche Outrigger).', 'Lower the front and rear outriggers first (SETUP mode, Outrigger layer).');
    if (v('tilt') > 3 * DEG) return t2('Mât pas encore dressé : mode SETUP, couche Feed, Dump Up jusqu’à 90°.', 'Mast not upright: SETUP mode, Feed layer, Dump Up to 90°.');
    if (groundClearance(rig) > 0.08) return t2('Pied du mât au-dessus du sol : Feed Extend jusqu’au contact du sol (manuel 4.4.8, étape 4).', 'Mast foot above the ground: Feed Extend until it touches the ground (manual 4.4.8, step 4).');
    return '';
  }

  // ---------------------------------------------------------------- pose

  function poser() {
    model.root.position.set(etat.pose.x, 0, etat.pose.z);
    model.root.rotation.y = etat.pose.heading;
  }

  return {
    etat, pas, axeForage, emprise, poser, fonctionsAxe, pretAForer, hautMachine, hautElinde,
    on: (f) => ecouteurs.push(f),
    off: (f) => { const i = ecouteurs.indexOf(f); if (i >= 0) ecouteurs.splice(i, 1); },
    emit,
    setLangue: (f) => { enLangue = f; },
    setToit: (f) => { toitEn = f; },
    t2: (fr, en) => t2(fr, en),
    dire,
  };
}
