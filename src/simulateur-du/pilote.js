// Pilote : relie la console ERIS (modèle d'état de prise-en-main/eris.js, manuel p. 121 à 147) à la machine
// articulée (src/sim : corps, circuit hydraulique, cycle de forage). Chaque fonction d'un axe de manette ouvre le
// tiroir de sa section ; la vitesse et la pression viennent du circuit. Les verrouillages de la machine, le contact
// au sol et au toit, les parois de la galerie arrêtent les mouvements. Rien ne se téléporte : la simulation est
// continue, chaque objet garde son état.
//
// Événements (pour les scénarios et les sons) : pilote.on(fn) reçoit { type, ... } :
//   deplace (ds), collision, verrou (msg), contact (quoi), toit, klaxon, estop, forage (étape), tige, profondeur,
//   remonte, marteau-range, alarme (n), mat-train (mouvement du mât avec le train dans le trou).
import * as THREE from 'three';
import { INTERLOCKS, driveStep, groundClearance, WHEEL_R, REEL_DRUM, RATIO, SPEEDS, carouselAngle, CLAMP_STROKE } from '../sim/du311-std.js';
import { FEED } from '../models/du311-std/feed.js';
import { feedToMachine as fm } from '../models/du311-std/machine.js';
import { GALERIE, HORS_PROFIL } from './scene.js';

const DEG = Math.PI / 180;
const RAD = (2 * Math.PI) / 60;
const PI_M = 0.3048;

// Articulations commandées par la console : corps du rig (une commande peut en mener deux).
const ART = {
  front: ['front'], tilt: ['tilt'], shift: ['shift'], roll: ['roll'], ext: ['ext'], feed: ['feed'],
  stingUp: ['stingUp'], stingDn: ['stingDn'], slip: ['slip'], clamp: ['clamp'],
  outF: ['outL', 'outR'], outR: ['jackL', 'jackR'],
};
const NOM = {
  front: { fr: 'Direction', en: 'Steering' }, tilt: { fr: 'Déchargement (Dump)', en: 'Dump' }, shift: { fr: 'Glissement du mât', en: 'Mast slide' },
  roll: { fr: 'Balancement (Swing)', en: 'Swing' }, ext: { fr: 'Extension de l’avance', en: 'Feed extension' }, feed: { fr: 'Avance', en: 'Feed' },
  stingUp: { fr: 'Élinde supérieure', en: 'Upper stinger' }, stingDn: { fr: 'Élinde inférieure', en: 'Lower stinger' }, slip: { fr: 'Plaque à coins', en: 'Slip plate' },
  clamp: { fr: 'Bras du carrousel', en: 'Carousel arm' }, outF: { fr: 'Stabilisateurs avant', en: 'Front outriggers' }, outR: { fr: 'Stabilisateurs arrière', en: 'Rear outriggers' },
};

// Fonction d'un axe de manette ERIS → mouvement. dir : +1 vers le maximum du corps, -1 vers le minimum.
// Sens choisis d'après le manuel : stabilisateur « down » = appui au sol (levée 0) ; « Feed Extend » amène le
// pied du mât au contact du sol (p. 171) ; « Dump Up » redresse le mât ; « Arm In » ramène le bras sur l'axe.
const AXE = {
  'steering-left': ['front', 1], 'steering-right': ['front', -1],
  'dump-down': ['tilt', 1], 'dump-up': ['tilt', -1],
  'swing-clockwise': ['roll', -1], 'swing-counterclockwise': ['roll', 1],
  'feed-extend': ['ext', -1], 'feed-retract': ['ext', 1],
  'mast-slide-left': ['shift', 1], 'mast-slide-right': ['shift', -1],
  'upper-stinger-out': ['stingUp', 1], 'upper-stinger-in': ['stingUp', -1],
  'lower-stinger-out': ['stingDn', 1], 'lower-stinger-in': ['stingDn', -1],
  'front-outrigger-down': ['outF', -1], 'front-outrigger-up': ['outF', 1],
  'rear-outrigger-down': ['outR', -1], 'rear-outrigger-up': ['outR', 1],
  'slip-out': ['slip', 1], 'slip-in': ['slip', -1],
  'feed-forward': ['feed', -1], 'feed-reverse': ['feed', 1],
};
const VERS_AXE = 0; // bras sur l'axe de forage

export function creerPilote({ rig, plant, drill, eris, model, scene }) {
  const hyd = plant.hyd;
  const s = eris.s;
  const v = (b) => rig.get(b);
  const ecouteurs = [];
  const emit = (e) => { for (const f of ecouteurs) f(e); };
  const etat = {
    pose: { x: 0, z: 0, heading: 0 },
    contact: new Map(),
    vitesseCycle: 10,   // accélération du cycle de forage automatique
    msg: null,
    rpm: 0,
    debit: 0,           // débit total demandé (sons)
    mouvement: 0,       // vitesse de translation (m/s)
    collision: false,
    profondeurPreset: null,
    cycle: '',          // étape du cycle en cours
    personneZone: false,
    rocDur: 1,          // facteur de pénétration (panne : roc dur)
    eauBasse: false,
  };
  const dire = (texte, ton = 'warn') => { etat.msg = { texte, ton, t: performance.now() }; };

  // ------------------------------------------------------------------ géométrie utile

  const _m = new THREE.Matrix4();
  /** Point où l'axe de forage coupe le sol (monde), et direction du forage. */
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

  // Pièces des élindes supérieures : leur sommet ne passe pas le toit.
  const elindeHaut = [];
  model.root.traverse((o) => { if (o.isMesh && rig.objects?.some?.((r) => r.obj === o)) { /* rien */ } });
  rig.objects.forEach((o) => { if (rig.bodyNames(o.body).includes('stingUp')) elindeHaut.push(o.obj || o.object || o); });
  const _b = new THREE.Box3();
  function hautElinde() {
    let y = -Infinity;
    model.root.updateMatrixWorld(true);
    for (const o of elindeHaut) { if (!o?.isObject3D) continue; _b.setFromObject(o); y = Math.max(y, _b.max.y); }
    return y;
  }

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

  function fonctionsAxe(side) {
    const p = s[side];
    if (!s.power || (!p.x && !p.y)) return [];
    if (side === 'L' && s.modeKey) return [];
    const ax = eris.axes();
    if (side === 'R' && !ax.pointeursR) return [];
    const a = ax[side];
    return [p.x < 0 ? a.left : p.x > 0 ? a.right : null, p.y > 0 ? a.up : p.y < 0 ? a.down : null].filter(Boolean);
  }

  function bloque(cmd, dir) {
    const r = INTERLOCKS.find((x) => x.cmd === cmd && (!x.dir || x.dir === dir) && x.when(v));
    return r ? r.msg : '';
  }

  // Consignes : articulations tenues par la console ; le reste garde sa valeur.
  let indexPrec = 0;
  let carouselCible = v('carousel');
  let klaxonPrec = 0;
  let estopPrec = false;
  let lockPrec = false;
  let reculT = 0;

  /** Un pas de simulation (dt en secondes). */
  function pas(dt) {
    const ok = s.power && s.pompe && !s.estop;
    hyd.drivers.get('elec').on = ok;
    hyd.drivers.get('diesel').on = ok;
    let msg = '';
    let bouge = false;

    // klaxon, arrêt d'urgence : événements
    if (s.klaxon > 0 && klaxonPrec <= 0) emit({ type: 'klaxon' });
    klaxonPrec = s.klaxon;
    if (s.klaxon > 0) s.klaxon = Math.max(0, s.klaxon - dt);
    if (s.estop && !estopPrec) { emit({ type: 'estop' }); drill.pause(true); }
    estopPrec = s.estop;

    // réglages continus de la console (débit d'eau, abaissement, retenue, vitesse de rotation)
    const fns = [...fonctionsAxe('L'), ...fonctionsAxe('R')];
    for (const id of fns) {
      if (!ok) continue;
      const pasR = (id.endsWith('increase') ? 1 : -1) * 20 * dt;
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

    // ---------------------------------------------------------------- forage automatique (Drill Lock)
    bouge = cycleForage(dt, ok) || bouge;

    // ---------------------------------------------------------------- commandes manuelles
    const tenu = drill.engaged();
    const jog = new Map();
    let drive = 0, rpm = 0, index = 0, bras = null;
    for (const id of fns) {
      if (AXE[id]) { const [a, d] = AXE[id]; jog.set(a, d); continue; }
      if (id === 'tram-forward') drive = 1;
      if (id === 'tram-reverse') drive = -1;
      if (id === 'rotation-forward') rpm = 1;
      if (id === 'rotation-reverse') rpm = -1;
      if (id === 'carousel-rotate-out') index = 1;
      if (id === 'carousel-rotate-in') index = -1;
      if (id === 'arm-in') bras = VERS_AXE;
      if (id === 'arm-out') bras = CLAMP_STROKE;
      if (id === 'makeup') { rpm = 0.6; jog.set('feed', -1); }
      if (id === 'breakout') { rpm = -0.6; jog.set('feed', 1); }
      if (id === 'cable-reel-in' && ok) { rig.set('reel', v('reel') + 0.8 * dt); bouge = true; }
    }
    // Pendant le forage verrouillé, la manette droite n'agit que sur la vitesse de rotation.
    if (s.lock) { jog.delete('feed'); rpm = 0; }

    const demandes = [];
    const mobiles = [];
    for (const [a, d] of jog) {
      const corps = ART[a];
      const cmd = a === 'outF' ? 'outriggers' : a === 'outR' ? 'jacks' : corps[0];
      if (!ok) continue;
      if (tenu && ['feed', 'slip', 'clamp'].includes(a)) { msg = t2('Cycle de forage engagé : avance, plaque à coins et bras sont pilotés par le cycle.', 'Drilling cycle engaged: feed, slip plate and arm are run by the cycle.'); continue; }
      if (tenu && drill.state.started && ['tilt', 'roll', 'shift', 'ext', 'outF', 'outR'].includes(a)) {
        msg = t2('Train de tiges dans le trou : ne pas déplacer le mât ni les stabilisateurs (remonter le train d’abord).', 'Drill string in the hole: do not move the mast or outriggers (pull the string first).');
        emit({ type: 'mat-train', art: a });
        continue;
      }
      const why = bloque(cmd, d * (a === 'feed' ? 1 : 1));
      if (why) { msg = why; emit({ type: 'verrou', msg: why }); continue; }
      const b0 = rig.bodies.get(corps[0]);
      let cible = d > 0 ? b0.max : b0.min;
      if (a === 'feed' && d < 0) {
        const plancher = drill.feedFloor();
        if (v('feed') <= plancher + 1e-6) { msg = t2('Tête en butée sur le marteau rangé dans le centreur.', 'Rotation head stopped on the hammer stored in the centralizer.'); continue; }
        cible = Math.max(plancher, cible);
      }
      if (etat.contact.get(a) === d) { msg = `${t2(NOM[a].fr, NOM[a].en)} : ${t2('en appui (pression maximale).', 'bearing (maximum pressure).')}`; continue; }
      for (const b of corps) { const dm = plant.toward(b, cible); if (dm) demandes.push(dm); }
      mobiles.push({ a, corps, cible, d });
    }
    if (ok && !tenu && bras !== null) {
      const why = bloque('clamp', Math.sign(bras - v('clamp')) || 1);
      if (why) { msg = why; emit({ type: 'verrou', msg: why }); } else {
        const dm = plant.toward('clamp', bras);
        if (dm) { demandes.push(dm); mobiles.push({ a: 'clamp', corps: ['clamp'], cible: bras, d: Math.sign(bras - v('clamp')) }); }
      }
    }
    if (ok && !tenu && index && index !== indexPrec) {
      const why = bloque('carousel');
      if (why) { msg = why; emit({ type: 'verrou', msg: why }); } else {
        const cur = v('carousel');
        const k = Math.round(-cur / (2 * Math.PI / 17)) + index;
        let d = carouselAngle(((k % 17) + 17) % 17) - cur;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        carouselCible = cur + d;
      }
    }
    indexPrec = index;
    if (ok && Math.abs(carouselCible - v('carousel')) > 1e-6 && !tenu) demandes.push(plant.toward('carousel', carouselCible));
    if (ok && rpm && !tenu) {
      etat.rpm = rpm * (30 + s.rotationVitesse * 0.9);
      demandes.push({ fn: 'spin', v: etat.rpm * RAD });
    } else if (!drill.state.running) etat.rpm = 0;

    // translation : Tram Enable maintenu (pointeurs), stabilisateurs relevés
    if (ok && drive) {
      const why = bloque('drive');
      if (why) { msg = why; emit({ type: 'verrou', msg: why }); drive = 0; } else if (drill.state.started) {
        msg = t2('Train de tiges dans le trou : déplacement interdit.', 'Drill string in the hole: tramming not allowed.'); drive = 0;
      } else demandes.push({ fn: 'drive', s: drive * 0.3 });
    }

    const res = plant.solve(demandes);
    etat.debit = [...res.values()].reduce((q, r) => q + Math.abs(r.Q || 0), 0);

    for (const { a, corps, cible, d } of mobiles) {
      const qs = corps.map((b) => res.get(b)?.qdot ?? 0);
      const qdot = qs.reduce((x, q) => (Math.abs(q) < Math.abs(x) ? q : x));
      if (!qdot) continue;
      const cur = v(corps[0]);
      const nv = plant.step(corps[0], qdot, dt, cible);
      const sol0 = groundClearance(rig);
      corps.forEach((b) => rig.set(b, nv));
      const sol1 = groundClearance(rig);
      if (sol1 < -0.002 && sol1 < sol0) {
        corps.forEach((b) => rig.set(b, cur));
        etat.contact.set(a, Math.sign(qdot));
        emit({ type: 'contact', quoi: a });
        msg = a === 'tilt'
          ? t2('Pied du mât au sol : rentrer un peu l’avance (Feed Retract) pour finir de dresser le mât.', 'Mast foot on the ground: retract the feed a little to finish standing the mast up.')
          : `${t2(NOM[a].fr, NOM[a].en)} : ${t2('contact au sol.', 'ground contact.')}`;
        continue;
      }
      if (a === 'stingUp' && qdot > 0 && hautElinde() > GALERIE.toit - 0.01) {
        corps.forEach((b) => rig.set(b, cur));
        etat.contact.set(a, 1);
        emit({ type: 'toit' });
        msg = t2('Élinde supérieure : appui au toit.', 'Upper stinger: bearing on the back (roof).');
        continue;
      }
      // le mât relevé ne doit pas toucher le toit
      if ((a === 'tilt' || a === 'ext' || a === 'roll') && hautMachine() > GALERIE.toit + HORS_PROFIL - 0.02) {
        corps.forEach((b) => rig.set(b, cur));
        // une seule faute par appui contre le toit (pas une par image)
        if (!etat.contact.has('toit')) emit({ type: 'collision', quoi: 'toit' });
        etat.contact.set('toit', 1);
        msg = t2('Le mât touche le toit : arrêter. Sortir l’avance (Feed Extend) pour abaisser le haut du mât, puis continuer.', 'The mast hits the back (roof): stop. Extend the feed to lower the top of the mast, then go on.');
        continue;
      }
      if (a === 'tilt' || a === 'ext' || a === 'roll') etat.contact.delete('toit');
      etat.contact.delete(a);
      // un autre mouvement a pu dégager le contact au sol (ex. Feed Retract libère Dump Up) : on réessaiera
      for (const k of [...etat.contact.keys()]) if (!['stingDn', 'stingUp', 'toit'].includes(k)) etat.contact.delete(k);
      bouge = true;
    }
    if (res.has('carousel')) { rig.set('carousel', plant.step('carousel', res.get('carousel').qdot, dt, carouselCible)); bouge = true; }
    if (res.has('spin')) { rig.set('spin', v('spin') + res.get('spin').qdot * dt); bouge = true; }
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
        rig.set('reel', v('reel') + ds / REEL_DRUM);
        poser();
        etat.mouvement = ds / dt;
        emit({ type: 'deplace', ds });
        bouge = true;
      }
    }
    // braquage : la direction tourne aussi le châssis avant ; il ne doit pas entrer dans la paroi
    if (jog.has('front') && hors(emprise())) {
      rig.set('front', v('front') - jog.get('front') * 0.01);
    }

    // état affiché par la console ERIS
    s.swing = v('roll') / DEG;
    s.dump = 90 - v('tilt') / DEG;
    s.stabAvant = v('outL') < 0.03;
    s.stabArriere = v('jackL') < 0.03;
    s.profondeur = drill.state.depth / PI_M;
    s.tiges = drill.inHole();
    s.position = 0;
    s.cap = v('front') / DEG;
    if (reculT > 0) { reculT -= dt; s.recul = Math.max(0, reculT); }

    if (msg) dire(msg);
    return bouge;
  }

  // Hauteur du point le plus haut de la machine (mât levé) : contrôlée au relevage.
  const _bb = new THREE.Box3();
  const mat = [];
  rig.objects.forEach((o) => { const n = rig.bodyNames(o.body); if (n.includes('ext') || n.includes('roll')) mat.push(o.obj || o.object || o); });
  function hautMachine() {
    let y = -Infinity;
    model.root.updateMatrixWorld(true);
    for (const o of mat) { if (!o?.isObject3D) continue; _bb.setFromObject(o); y = Math.max(y, _bb.max.y); }
    return y;
  }

  // ---------------------------------------------------------------- cycle de forage

  let attente = '';
  function cycleForage(dt, ok) {
    const ds = drill.state;
    let bouge = false;
    // Verrouillage engagé : la manette relâchée lance ou reprend le cycle
    const lance = s.mode === 'drill' && s.lock && ok && !s.R.x && !s.R.y && s.air && s.eau;
    if (s.lock && !lockPrec) attente = '';
    lockPrec = s.lock;

    if (lance) {
      if (!ds.running) {
        const preset = (etat.profondeurPreset ?? s.preset) * PI_M;
        if (!ds.started) {
          const pret = pretAForer();
          if (pret) { s.lock = false; dire(pret); emit({ type: 'verrou', msg: pret }); return false; }
          const m = drill.start('collar');
          if (m) { s.lock = false; dire(m); return false; }
          emit({ type: 'forage', etape: 'collet' });
        } else if (ds.depth + 0.05 < preset) {
          if (!drill.inCarousel()) {
            s.lock = false;
            dire(t2('Plus de tige au carrousel : remonter le train.', 'No rod left in the carousel: pull the string.'));
          } else {
            const m = drill.start('add', 1);
            if (m) { s.lock = false; dire(m); } else emit({ type: 'tige' });
          }
        } else {
          s.lock = false; s.profondeurAtteinte = true; reculT = 2;
          dire(t2('Profondeur de trou prédéfinie atteinte : le forage s’arrête.', 'Preset hole depth reached: drilling stops.'), 'ok');
          emit({ type: 'profondeur', depth: ds.depth });
        }
      }
      if (ds.running && ds.paused) drill.pause(false);
    } else if (ds.running && ds.plan?.kind !== 'pull' && !remontee && !ds.paused && (s.lock === false || !ok)) {
      // verrouillage relâché, pompe arrêtée ou arrêt d'urgence : le cycle s'arrête là où il est
      drill.pause(true);
    }

    // Remontée du train : Makeup/Breakout actif, manette droite tirée (Breakout), forage non verrouillé
    if (s.mode === 'drill' && !s.lock && ok && s.makeup && s.R.y < 0 && ds.started && !ds.running) {
      const m = drill.start('pull');
      if (m) dire(m); else { remontee = true; emit({ type: 'remonte', etape: 'debut' }); }
    }
    // la remontée continue jusqu'au marteau rangé (le programme du marteau suit celui des tiges)
    if (!ds.started && !ds.running) remontee = false;
    if (ds.running && (ds.plan?.kind === 'pull' || remontee)) {
      if (!ok) drill.pause(true);
      else if (ds.paused && s.makeup) drill.pause(false);
    }

    const avant = ds.started;
    const prof = ds.depth;
    const nTiges = drill.inHole();
    // pénétration : le cycle avance plus lentement dans le roc dur (panne)
    const facteur = etat.vitesseCycle * (ds.steps[0]?.label?.startsWith('Forage') ? (0.5 + s.rotationVitesse / 100) / etat.rocDur : 1);
    if (ok && (ds.running && !ds.paused)) {
      if (etat.eauBasse && ds.steps[0]?.label?.startsWith('Forage')) { /* l'alarme 3 arrête l'eau : le cycle attend */ }
      else bouge = drill.update(dt * facteur);
    }
    etat.cycle = ds.running ? drill.current() : '';
    if (ds.running) etat.rpm = ds.rpm;
    if (drill.inHole() !== nTiges && drill.inHole() < nTiges) emit({ type: 'tige-retiree' });
    if (avant && !ds.started) emit({ type: 'marteau-range' });
    if (ds.depth > prof) emit({ type: 'avance', depth: ds.depth });
    return bouge;
  }

  let remontee = false;
  /** Conditions de la machine avant d'enfoncer le marteau (manuel 4.4.8) ; message si non prête. */
  function pretAForer() {
    if (v('outL') > 0.03 || v('jackL') > 0.03) return t2('Abaisser d’abord les stabilisateurs avant et arrière (mode SETUP, couche Outrigger).', 'Lower the front and rear outriggers first (SETUP mode, Outrigger layer).');
    if (v('tilt') > 3 * DEG) return t2('Mât pas encore dressé : mode SETUP, couche Feed, Dump Up jusqu’à 90°.', 'Mast not upright: SETUP mode, Feed layer, Dump Up to 90°.');
    const { point } = axeForage();
    const g = groundClearance(rig);
    if (g > 0.08) return t2('Pied du mât au-dessus du sol : Feed Extend jusqu’au contact du sol (manuel 4.4.8, étape 4).', 'Mast foot above the ground: Feed Extend until it touches the ground (manual 4.4.8, step 4).');
    if (!point) return t2('Axe de forage hors du sol.', 'Drill axis not on the ground.');
    return '';
  }

  // ---------------------------------------------------------------- pose

  function poser() {
    model.root.position.set(etat.pose.x, 0, etat.pose.z);
    model.root.rotation.y = etat.pose.heading;
  }

  let enLangue = () => false;
  const t2 = (fr, en) => (enLangue() ? en : fr);

  return {
    etat, pas, axeForage, emprise, poser, fonctionsAxe, pretAForer, hautMachine, hautElinde,
    on: (f) => ecouteurs.push(f),
    off: (f) => { const i = ecouteurs.indexOf(f); if (i >= 0) ecouteurs.splice(i, 1); },
    emit,
    setLangue: (f) => { enLangue = f; },
    dire,
  };
}
