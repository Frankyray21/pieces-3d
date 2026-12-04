// Simulateur d'opérateur des foreuses Sandvik DU : DU311 s/n 10703 (porteur articulé sur roues, avance 6 pi à
// carrousel de 17 tiges) dans une galerie de mine, pilotée par sa console ERIS. Le modèle 3D, la cinématique, le
// circuit hydraulique et le cycle de forage sont ceux de pieces-3d (src/models/du311-std, src/sim) ; la console
// suit le manuel de l'utilisateur (p. 121 à 147). Scénarios de formation notés, progression gardée sur l'appareil.
import * as THREE from 'three';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../ui/features/prise-en-main.css';
import './sim.css';
import { buildProcedural } from '../viewer/assembly.js';
import * as shapes from '../viewer/shapes.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/du311-std/index.js';
import { Rig } from '../sim/kinematics.js';
import { createDrilling } from '../sim/drilling.js';
import { createPlant } from '../sim/plant.js';
import { BODIES, RULES, groundClearance } from '../sim/du311-std.js';
import { createSim, T } from '../ui/features/prise-en-main/eris.js';
import { creerScene, creerMarque, GALERIE } from './scene.js';
import { creerPilote } from './pilote.js';
import { creerConsole } from './console.js';
import { creerSons } from './sons.js';
import { SCENARIOS, IDS, POINTS_INSPECTION, PANNES, creerPartie } from './scenarios.js';
import * as progres from './progres.js';
import { t, en, lang, changerLangue, messageEris, etapeCycle } from './i18n.js';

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
  // ---------------------------------------------------------------- données de la console (alarmes)
  let alarmes = new Map();
  try {
    const d = await (await fetch(`${BASE}equipment/du311-std/prise-en-main.json`)).json();
    alarmes = new Map(d.alarmes.map((a) => [a.n, a]));
  } catch (e) { /* écran sans noms d'alarmes */ }
  etapeChargement(0.2);
  await new Promise((r) => setTimeout(r, 30));

  // ---------------------------------------------------------------- scène et machine
  const sc = creerScene($('#c3d'));
  const { scene, camera, controls, renderer } = sc;
  const model = buildProcedural(builders, 'P010');
  etapeChargement(0.5);
  await new Promise((r) => setTimeout(r, 30));
  // usure normale d'une foreuse en service sous terre (peinture, graisse, boue), éclairage de mine
  try { usureCubex(model.root, { ton: 0.6, solY: 0 }); } catch (e) { console.warn('usure', e); }
  etapeChargement(0.7);
  await new Promise((r) => setTimeout(r, 30));
  const rig = new Rig(model.root, { bodies: BODIES, rules: RULES }, shapes);
  rig.sweepRams();
  rig.buildRams();
  rig.apply();
  const plant = createPlant(rig);
  scene.add(model.root);
  // roue de rechange (repère 3) : rangée au fond de la galerie, elle ne suit pas la machine
  for (const p of [...model.root.userData.parts]) if (p.userData.partRef === '3') { scene.attach(p); p.position.set(GALERIE.x0 + 1.6, p.position.y, -1.9); }
  // télécommande ERIS sur trépied (repère 5) et câble CAN de 50 pi enroulé (repère 4) : posés au sol devant le
  // trou, hors de la zone de danger ; l'opérateur commande de là, ils ne suivent pas la machine.
  const accessoires = model.root.userData.parts.filter((p) => p.userData.partRef === '5' || p.userData.partRef === '4');
  accessoires.forEach((p) => scene.attach(p));
  function poserAccessoires() {
    const bb = new THREE.Box3();
    for (const p of accessoires) {
      const ou = p.userData.partRef === '5' ? [CIBLE.x + 4.0, 1.7] : [CIBLE.x + 4.6, 2.2];
      p.updateMatrixWorld(true);
      const c = bb.setFromObject(p).getCenter(new THREE.Vector3());
      p.position.x += ou[0] - c.x; p.position.z += ou[1] - c.z; p.position.y -= bb.min.y;
    }
  }
  const eris = createSim();
  let drill = null;
  drill = createDrilling({ rig, root: model.root, scene, S: shapes, setAir: () => {}, plant });
  const pilote = creerPilote({ rig, plant, drill, eris, model, scene });
  pilote.setLangue(en);
  etapeChargement(0.85);

  // Repère de l'axe de forage dans le repère de la machine (mât dressé, pied au sol).
  const memo = Object.fromEntries([...rig.bodies.keys()].map((k) => [k, rig.get(k)]));
  rig.set('tilt', 0); rig.set('roll', 0); rig.set('shift', 0); rig.apply();
  model.root.position.set(0, 0, 0); model.root.rotation.y = 0;
  const AXE0 = pilote.axeForage().point.clone();
  for (const [k, x] of Object.entries(memo)) rig.set(k, x);
  rig.apply();

  // Marquage du trou à forer (l'arpenteur l'a peint au sol).
  const CIBLE = new THREE.Vector3(9, 0, AXE0.z + 0.15);
  const marque = creerMarque();
  marque.position.copy(CIBLE);
  scene.add(marque);
  /** Axe de forage (mât dressé) au-dessus du marquage, à tol près ? */
  function axeMonde() {
    const p = pilote.etat.pose, g = rig.get('front');
    const ax = AXE0.x * Math.cos(g) + AXE0.z * Math.sin(g), az = -AXE0.x * Math.sin(g) + AXE0.z * Math.cos(g);
    const c = Math.cos(p.heading), s = Math.sin(p.heading);
    return new THREE.Vector3(p.x + ax * c + az * s, 0, p.z - ax * s + az * c);
  }
  const surCible = (tol) => axeMonde().distanceTo(CIBLE) <= tol;

  // ---------------------------------------------------------------- lumières de la machine et lampe frontale
  const projecteurs = [];
  const ajouterProjecteur = (pos, cible, coul = 0xfff4e0, int = 60) => {
    const l = new THREE.SpotLight(coul, 0, 22, 0.75, 0.55, 1.4);
    l.position.set(...pos);
    l.target.position.set(...cible);
    model.root.add(l, l.target);
    projecteurs.push({ l, int });
  };
  ajouterProjecteur([-0.13, 2.35, 0.1], [4, 0.2, 0.2]);           // toit de la cabine, vers l'avance
  ajouterProjecteur([-0.13, 2.35, 0.9], [3, 0.2, 2.4]);
  ajouterProjecteur([-1.1, 2.35, 0.3], [-6, 0.2, 0], 0xfff4e0, 40); // vers l'arrière
  ajouterProjecteur([2.6, 3.2, 0.6], [4.2, 0, 0.2], 0xfff4e0, 50);  // projecteur du mât
  const frontale = new THREE.SpotLight(0xfff8ea, 9, 14, 0.42, 0.6, 1.5);
  camera.add(frontale, frontale.target);
  frontale.position.set(0.1, 0.12, 0);
  frontale.target.position.set(0, -0.1, -2);
  scene.add(camera);

  // Zone de danger (scénario d'arrêt d'urgence) et lampe frontale d'un travailleur qui s'approche.
  const zone = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.6, 64), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.0, depthWrite: false }));
  zone.rotation.x = -Math.PI / 2; zone.position.y = 0.02;
  scene.add(zone);
  const lampeIntrus = new THREE.PointLight(0xfff2cc, 0, 6, 1.6);
  const globeIntrus = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff6dd }));
  lampeIntrus.add(globeIntrus);
  globeIntrus.visible = false;
  scene.add(lampeIntrus);

  // ---------------------------------------------------------------- poses de départ
  function remettre() {
    // arrêt de tout cycle, tiges au carrousel, marteau au centreur
    drill.pause(false);
    drill.state.steps = []; drill.state.running = false; drill.state.plan = null;
    for (const b of ['feed', 'clamp', 'slip']) rig.set(b, 0);
    rig.set('carousel', 0);
    rig.apply();
    drill.reset();
    pilote.etat.contact.clear();
  }
  function poseTransport(x) {
    remettre();
    const P = { tilt: 80 * DEG, ext: 0.3, roll: 0, shift: 0, feed: 0, stingUp: 0, stingDn: 0, slip: 0, clamp: 0, outL: 0.24, outR: 0.24, jackL: 0.18, jackR: 0.18, front: 0 };
    for (const [k, v] of Object.entries(P)) rig.set(k, v);
    Object.assign(pilote.etat.pose, { x, z: 0, heading: 0 });
    pilote.poser();
    rig.apply(); drill.place();
  }
  function poseForage() {
    poseTransport(CIBLE.x - AXE0.x);
    for (const [k, v] of Object.entries({ tilt: 0, outL: 0, outR: 0, jackL: 0, jackR: 0 })) rig.set(k, v);
    // pied du mât au sol, élindes calées au sol et au toit
    const bissecte = (corps, lo, hi, f) => { for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; corps.forEach((b) => rig.set(b, m)); rig.apply(); if (f()) hi = m; else lo = m; } corps.forEach((b) => rig.set(b, lo)); rig.apply(); };
    bissecte(['ext'], 0.3, -0.15, () => groundClearance(rig) < 0.01);
    rig.set('ext', rig.get('ext'));
    bissecte(['stingDn'], 0, 0.5, () => groundClearance(rig) < -0.002);
    const haut = () => { const b = new THREE.Box3(); let y = -1; model.root.updateMatrixWorld(true); rig.objects.forEach((o) => { if (rig.bodyNames(o.body).includes('stingUp')) { b.setFromObject(o.obj); y = Math.max(y, b.max.y); } }); return y; };
    bissecte(['stingUp'], 0, 0.5, () => haut() > GALERIE.toit - 0.01);
    pilote.etat.contact.set('stingDn', 1); pilote.etat.contact.set('stingUp', 1);
    rig.apply(); drill.place();
  }
  /** Fait tourner le cycle de forage hors temps réel (préparation d'un scénario). */
  function cycleRapide(kind, n) {
    plant.hyd.drivers.get('elec').on = true;
    drill.start(kind, n);
    let k = 0;
    while (drill.state.running && k++ < 200000) drill.update(1 / 30);
    rig.apply(); drill.place();
  }

  // ---------------------------------------------------------------- partie

  let def = null, partie = null;
  const ctx = {
    s: eris.s, eris, drill, etat: pilote.etat, pilote,
    v: (b) => rig.get(b),
    surCible,
    sol: () => groundClearance(rig),
    contact: (a) => pilote.etat.contact.get(a) === 1,
    klaxon: false,
    insp: { faits: 0, rendu: false, decisions: {}, defauts: new Set() },
    panne: { declenchee: false, corrigee: false, def: null, t: 0 },
    intrusion: { declenchee: false, presente: false, arret: false, t0: 0, t: 0 },
    surEtape: () => { sons.evt('reussi'); majMission(true); },
    surFaute: (f) => { sons.evt('faute'); toast(`⚠ ${t(f.t)}`, 'danger'); majMission(true); },
    surFin: (p) => finPartie(p),
  };
  pilote.on((e) => {
    if (e.type === 'klaxon') ctx.klaxon = true;
    if (e.type === 'collision') sons.evt('collision');
    if (e.type === 'tige' || e.type === 'tige-retiree') sons.evt('tige');
    partie?.evenement(e);
  });

  function lancer(id) {
    def = SCENARIOS.find((x) => x.id === id) || null;
    fermerFenetres();
    // état de départ de la console
    eris.preparer(def?.console === 'eteint' ? 'eteint' : 'pret');
    ctx.klaxon = false;
    ctx.insp = { faits: 0, rendu: false, decisions: {}, defauts: new Set() };
    ctx.panne = { declenchee: false, corrigee: false, def: null, t: 6 + Math.random() * 8 };
    ctx.intrusion = { declenchee: false, presente: false, arret: false, t0: 0, t: 6 + Math.random() * 8, fin: 0 };
    pilote.etat.profondeurPreset = def?.preset ?? 24;
    eris.s.preset = pilote.etat.profondeurPreset;
    const depart = def?.depart || 'transport';
    if (depart === 'transport') poseTransport(CIBLE.x - AXE0.x - 13);
    if (depart === 'sur-cible') poseTransport(CIBLE.x - AXE0.x + (Math.random() - 0.5) * 0.3);
    if (depart === 'forage' || depart === 'fore' || depart === 'forage-en-cours') poseForage();
    if (depart === 'fore') { cycleRapide('collar'); cycleRapide('add', 3); eris.s.mode = 'drill'; }
    if (depart === 'forage-en-cours') {
      Object.assign(eris.s, { mode: 'drill', manual: true, air: true, eau: true, lock: true });
      eris.s.couche.drill = null;
    }
    if (def?.inspection) {
      const ids = POINTS_INSPECTION.map((p) => p.id).sort(() => Math.random() - 0.5);
      ctx.insp.defauts = new Set(ids.slice(0, 2 + Math.floor(Math.random() * 2)));
    }
    eris.s.message = null;
    poserAccessoires();
    partie = def ? creerPartie(def, ctx) : null;
    majMission(true);
    vue(def?.inspection ? 'ensemble' : 'operateur', true);
    consoleUI.maj(true);
    $('#mission').hidden = !def;
    $('#libre').hidden = !!def;
    marquesInspection(!!def?.inspection);
  }

  // ---------------------------------------------------------------- pannes et intrusion

  function surveillerScenario(dt) {
    if (!def || !partie || partie.fini) return;
    const ds = drill.state;
    if (def.panne) {
      const P = ctx.panne;
      if (!P.declenchee && ds.started && ds.depth > 1.2) {
        P.t -= dt;
        if (P.t <= 0) {
          P.def = PANNES[Math.floor(Math.random() * PANNES.length)];
          P.declenchee = true;
          eris.alarme(P.def.n);
          eris.s.lock = false;
          if (P.def.n === 3) eris.s.eau = false;
          toast(`⚠ ALARM ${P.def.n}`, 'danger');
          majMission(true);
        }
      }
      // réinitialisation avant que la cause soit corrigée : l'alarme revient aussitôt
      if (P.declenchee && !P.corrigee && !eris.s.alarmes.length) {
        partie.evenement({ type: 'reset-tot' });
        eris.alarme(P.def.n);
      }
    }
    if (def.intrusion) {
      const I = ctx.intrusion;
      if (!I.declenchee && ds.started && ds.depth > 1.0) {
        I.t -= dt;
        if (I.t <= 0) { I.declenchee = true; I.presente = true; I.t0 = partie.temps; majMission(true); }
      }
      if (I.presente) {
        const k = Math.min(1, (partie.temps - I.t0) / 3);
        const a = axeMonde();
        lampeIntrus.position.set(a.x + 3.6 - k * 2.4, 1.62 + Math.sin(partie.temps * 6) * 0.02, a.z + 1.9 - k * 1.0);
        lampeIntrus.intensity = 3; globeIntrus.visible = true;
        zone.position.set(a.x, 0.02, a.z);
        zone.material.opacity = 0.35 + 0.25 * Math.sin(partie.temps * 8);
        if (eris.s.estop && !I.arret) { I.arret = true; I.fin = partie.temps + 4; }
        if (!I.arret && partie.temps - I.t0 > 4 && !I.lent) { I.lent = true; partie.evenement({ type: 'intrusion-lente' }); }
        if (I.arret && !eris.s.estop && partie.temps < I.fin) partie.evenement({ type: 'relache-tot' });
        if (I.arret && partie.temps >= I.fin) { I.presente = false; toast(t({ fr: 'Zone de danger dégagée.', en: 'Danger zone clear.' }), 'ok'); }
      } else { lampeIntrus.intensity = 0; globeIntrus.visible = false; zone.material.opacity = 0; }
    }
  }

  // ---------------------------------------------------------------- inspection (repères cliquables)

  const marques = POINTS_INSPECTION.map((p) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'insp-m'; b.hidden = true; b.dataset.id = p.id; b.title = t(p.t);
    b.innerHTML = '<span>?</span>';
    b.addEventListener('click', () => ouvrirPoint(p));
    $('#vue').appendChild(b);
    return { p, b };
  });
  const posPoint = (p) => {
    if (p.part) {
      const o = model.root.userData.parts.find((x) => x.userData.partRef === p.part[0]);
      if (o) { const bb = new THREE.Box3().setFromObject(o); return bb.getCenter(new THREE.Vector3()); }
    }
    return model.root.localToWorld(new THREE.Vector3(...p.ou));
  };
  function marquesInspection(on) { marques.forEach((m) => { m.b.hidden = !on; }); }
  function majMarques() {
    if (!def?.inspection) return;
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    for (const m of marques) {
      const q = posPoint(m.p).project(camera);
      const vis = q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05;
      m.b.style.display = vis ? '' : 'none';
      m.b.style.transform = `translate(${((q.x + 1) / 2 * w).toFixed(0)}px, ${((1 - q.y) / 2 * h).toFixed(0)}px)`;
      const d = ctx.insp.decisions[m.p.id];
      m.b.classList.toggle('fait', !!d);
      m.b.querySelector('span').textContent = d ? (d === 'ok' ? '✔' : '✖') : '?';
      m.b.title = t(m.p.t);
    }
  }
  function ouvrirPoint(p) {
    const ko = ctx.insp.defauts.has(p.id);
    const vu = posPoint(p);
    const cam = model.root.localToWorld(new THREE.Vector3(...p.vue));
    cam.y = Math.min(GALERIE.toit - 0.3, cam.y);
    cam.z = Math.max(-GALERIE.demiLargeur + 0.3, Math.min(GALERIE.demiLargeur - 0.3, cam.z));
    allerA(cam, vu);
    const f = $('#point');
    f.innerHTML = `<div class="f-tete"><b>${esc(t(p.t))}</b><button class="fermer" data-ferme="point" aria-label="${esc(t('fermer'))}">✕</button></div>
      <p class="obs">${esc(t(ko ? p.ko : p.ok))}</p>
      <p class="note">${esc(t('page'))} ${p.page}</p>
      <div class="btns"><button class="btn ok" data-dec="ok">${esc(t('conforme'))}</button><button class="btn ko" data-dec="ko">${esc(t('defaut'))}</button></div>`;
    f.hidden = false;
    f.querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => {
      ctx.insp.decisions[p.id] = b.dataset.dec;
      ctx.insp.faits = Object.keys(ctx.insp.decisions).length;
      f.hidden = true;
      majMission(true);
    }));
  }
  function rendreListe() {
    for (const p of POINTS_INSPECTION) {
      const ko = ctx.insp.defauts.has(p.id), dit = ctx.insp.decisions[p.id] === 'ko';
      if (ko && !dit) partie.evenement({ type: 'insp-manque', id: p.id });
      if (!ko && dit) partie.evenement({ type: 'insp-faux', id: p.id });
    }
    ctx.insp.rendu = true;
  }

  // ---------------------------------------------------------------- caméra

  const VUES = ['operateur', 'ensemble', 'mat', 'haut'];
  let vueCourante = 'operateur';
  let anim = null;
  function allerA(pos, cible, instant = false) {
    if (instant) { camera.position.copy(pos); controls.target.copy(cible); controls.update(); anim = null; return; }
    anim = { p0: camera.position.clone(), c0: controls.target.clone(), p1: pos.clone(), c1: cible.clone(), k: 0 };
  }
  function console3D() {
    const o = model.root.userData.parts.find((x) => x.userData.partRef === '5');
    return o ? new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()) : model.root.localToWorld(new THREE.Vector3(1.6, 0.6, 2));
  }
  function vue(nom, instant = false) {
    vueCourante = nom;
    const a = axeMonde();
    const m = model.root.localToWorld(new THREE.Vector3(0, 1.4, 0));
    let pos, cible;
    if (nom === 'operateur') {
      // debout derrière la télécommande ERIS sur trépied, hors de la zone de danger, le regard sur le pied du mât
      const c = console3D();
      pos = new THREE.Vector3(c.x + 0.9, 1.68, Math.min(GALERIE.demiLargeur - 0.4, c.z + 0.45));
      cible = new THREE.Vector3(a.x - 1.6, 1.1, a.z - 0.3);
    } else if (nom === 'ensemble') {
      // de biais, en avant de la machine, côté opposé à la console
      pos = new THREE.Vector3(a.x + 6.5, 2.9, -1.7);
      cible = m;
    } else if (nom === 'mat') {
      pos = new THREE.Vector3(a.x + 1.6, 1.9, Math.min(GALERIE.demiLargeur - 0.4, a.z + 1.8));
      cible = new THREE.Vector3(a.x, 1.6, a.z);
    } else {
      pos = model.root.localToWorld(new THREE.Vector3(-6.5, 3.7, 0.4)); pos.y = GALERIE.toit - 0.2;
      cible = model.root.localToWorld(new THREE.Vector3(2, 0.8, 0));
    }
    pos.x = Math.min(GALERIE.x1 - 0.6, Math.max(GALERIE.x0 + 0.6, pos.x));
    allerA(pos, cible, instant);
    $('#btn-vue').textContent = `👁 ${t({ operateur: 'vue_op', ensemble: 'vue_ens', mat: 'vue_mat', haut: 'vue_haut' }[nom])}`;
  }

  // ---------------------------------------------------------------- interface

  const sons = creerSons();
  sons.auPremierGeste();
  const consoleUI = creerConsole($('#console'), eris, {
    alarmes, img: (p) => `${BASE}equipment/du311-std/${p}`,
    son: (n) => sons.evt(n),
    apresAction: () => { if (partie && !partie.fini) partie.pas(0); },
  });
  consoleUI.setActif(() => !document.querySelector('.fenetre:not([hidden])'));

  const toasts = $('#toasts');
  function toast(texte, ton = 'info') {
    const d = document.createElement('div');
    d.className = `toast ${ton}`;
    d.textContent = texte;
    toasts.prepend(d);
    while (toasts.children.length > 3) toasts.lastChild.remove();
    setTimeout(() => d.remove(), 5000);
  }

  function fermerFenetres() { document.querySelectorAll('.fenetre').forEach((f) => { f.hidden = true; }); }
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-ferme]');
    if (f) $(`#${f.dataset.ferme}`).hidden = true;
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerFenetres(); });

  // Barre du haut
  $('#btn-menu').addEventListener('click', () => { remplirMenu(); fermerFenetres(); $('#menu').hidden = false; });
  $('#btn-vue').addEventListener('click', () => vue(VUES[(VUES.indexOf(vueCourante) + 1) % VUES.length]));
  $('#btn-aide').addEventListener('click', () => { remplirAide(); fermerFenetres(); $('#aide').hidden = false; });
  $('#btn-qr').addEventListener('click', () => { fermerFenetres(); $('#qr').hidden = false; });
  $('#btn-son').addEventListener('click', () => { sons.basculer(); majTextes(); });
  $('#btn-langue').addEventListener('click', () => { changerLangue(en() ? 'fr' : 'en'); majTextes(); majMission(true); remplirMenu(); consoleUI.maj(true); });
  $('#btn-console').addEventListener('click', () => {
    const on = document.body.classList.toggle('console-pliee');
    $('#btn-console').setAttribute('aria-expanded', String(!on));
  });
  document.querySelectorAll('[name="vitesse"]').forEach((r) => r.addEventListener('change', () => { pilote.etat.vitesseCycle = Number(r.value); }));
  $('#btn-libre').addEventListener('click', () => { remplirMenu(); $('#menu').hidden = false; });

  function majTextes() {
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    $('#btn-son').textContent = sons.muet() ? t('son_off') : t('son_on');
    $('#btn-langue').textContent = en() ? 'FR' : 'EN';
    vue(vueCourante, true);
  }

  // Menu : modèles et scénarios
  function remplirMenu() {
    const m = progres.lire(IDS);
    const b = progres.bilan(m, IDS);
    const modeles = [
      { id: 'du311', t: 'modele_du311', etat: 'modele_dispo', ok: true },
      { id: 'du311t', t: 'modele_du311t', etat: 'modele_t' },
      { id: 'du411', t: 'modele_du411', etat: 'modele_manuel' },
      { id: 'du412i', t: 'modele_du412i', etat: 'modele_manuel' },
    ];
    $('#menu-modeles').innerHTML = `<h3>${esc(t('modeles'))}</h3><div class="modeles">${modeles.map((x) => `
      <button class="modele${x.ok ? ' on' : ''}" ${x.ok ? '' : 'disabled'}><b>Sandvik ${esc(t(x.t))}</b><small>${esc(t(x.etat))}</small>${x.ok ? '' : `<em>${esc(t('bientot'))}</em>`}</button>`).join('')}</div>`;
    $('#menu-liste').innerHTML = `<p class="bilan">${esc(t('progression', b.reussis, b.total))}</p><ol class="scen">${SCENARIOS.map((x, i) => {
      const r = m[x.id];
      const suivant = b.suivant === x.id;
      return `<li class="${r?.reussi ? 'reussi' : ''}${suivant ? ' suivant' : ''}"><button data-lancer="${x.id}">
        <span class="ic" aria-hidden="true">${x.icone}</span><span class="tx"><b>${i + 1}. ${esc(t(x.titre))}</b><small>${esc(t(x.desc))}</small></span>
        <span class="res">${r ? `${r.reussi ? '✔ ' : ''}${r.score}/100 · ${r.essais} ${esc(t('essais'))}` : suivant ? esc(t('a_faire')) : ''}</span></button></li>`;
    }).join('')}<li class="libre"><button data-lancer=""><span class="ic">🎮</span><span class="tx"><b>${esc(t('libre'))}</b><small>${esc(t('libre_desc'))}</small></span></button></li></ol>
      <button class="btn petit" id="menu-effacer">${esc(t('effacer'))}</button>`;
    $('#menu-liste').querySelectorAll('[data-lancer]').forEach((b) => b.addEventListener('click', () => lancer(b.dataset.lancer || null)));
    $('#menu-effacer').addEventListener('click', () => { progres.effacer(); toast(t('effacer_ok'), 'ok'); remplirMenu(); });
  }

  function remplirAide() {
    const lignes = en() ? [
      ['Joysticks', 'Drag the round pads (finger or mouse), or keyboard: left W A S D, right arrow keys.'],
      ['Joystick buttons', 'The buttons above each pad, or keys 1 to 5 (left) and 6 to 0 (right), E (right side button). The screen list can be clicked too.'],
      ['Change mode', 'Hold the Mode key (Q) and push the left joystick left or right (manual p. 124).'],
      ['Emergency stop', 'Red button or space bar. Reset it in SYSTEM mode, Error layer (Reset).'],
      ['Camera', 'Drag to orbit, wheel or pinch to zoom; “View” cycles operator, overview, mast and top views.'],
      ['Time', 'The drill cycle can run faster (×1 to ×20). Tramming and setup stay in real time.'],
      ['Sources', 'Sandvik DU311 operator’s manual (Tier3, fr-FR 7, 2026-08-04) and parts manual (s/n 10703). Speeds and pressures come from the hydraulic circuit of the parts manual; some values are estimated.'],
    ] : [
      ['Manettes', 'Glisser les pastilles rondes (doigt ou souris), ou au clavier : gauche W A S D, droite flèches.'],
      ['Boutons des manettes', 'Les boutons au-dessus de chaque pastille, ou les touches 1 à 5 (gauche) et 6 à 0 (droite), E (bouton de côté droit). La liste de l’écran se clique aussi.'],
      ['Changer de mode', 'Maintenir la touche Mode (Q) et pousser la manette gauche vers la gauche ou la droite (manuel p. 124).'],
      ['Arrêt d’urgence', 'Bouton rouge ou barre d’espace. Le réinitialiser en mode SYSTEM, couche Error (Reset).'],
      ['Caméra', 'Glisser pour tourner, molette ou pincer pour zoomer ; « Vue » passe de l’opérateur à l’ensemble, au mât et au-dessus.'],
      ['Temps', 'Le cycle de forage peut aller plus vite (×1 à ×20). Le déplacement et la mise en place restent en temps réel.'],
      ['Sources', 'Manuel de l’utilisateur Sandvik DU311 (Tier3, fr-FR 7, 2026-08-04) et manuel de pièces (s/n 10703). Vitesses et pressions tirées du circuit hydraulique du manuel de pièces ; certaines valeurs sont estimées.'],
    ];
    $('#aide-corps').innerHTML = `<dl>${lignes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="note"><a href="${BASE}#du311-std.utilisation" target="_blank" rel="noopener">${en() ? 'Open the operator’s manual' : 'Ouvrir le manuel de l’utilisateur'}</a> · <a href="${BASE}#du311-std.P010" target="_blank" rel="noopener">${en() ? 'DU311 parts in 3D' : 'Pièces du DU311 en 3D'}</a></p>`;
  }

  // Panneau de la mission
  let derniereMission = '';
  function majMission(force = false) {
    if (!def || !partie) return;
    const etapes = def.etapes.map((x, i) => `<li class="${i < partie.etape ? 'fait' : i === partie.etape ? 'cours' : ''}">${esc(t(x.t))} <small>${esc(t('page'))} ${x.page}</small></li>`).join('');
    let extra = '';
    if (def.inspection) {
      extra = `<div class="insp-liste">${POINTS_INSPECTION.map((p) => { const d = ctx.insp.decisions[p.id]; return `<button class="insp-l ${d || ''}" data-pt="${p.id}">${d === 'ok' ? '✔' : d === 'ko' ? '✖' : '○'} ${esc(t(p.t))}</button>`; }).join('')}</div>
        ${ctx.insp.faits >= POINTS_INSPECTION.length && !ctx.insp.rendu ? `<button class="btn" id="insp-rendre">${en() ? 'Hand in the checklist' : 'Rendre la liste'}</button>` : ''}`;
    }
    if (def.panne && ctx.panne.declenchee && !ctx.panne.corrigee && eris.s.mode === 'system' && eris.couche() === 'error') {
      const P = ctx.panne.def;
      const choix = [{ x: P.cause, bon: true }, ...P.faux.map((x) => ({ x, bon: false }))];
      if (!ctx.panne.ordre) ctx.panne.ordre = choix.map((_, i) => i).sort(() => Math.random() - 0.5);
      extra = `<div class="diag"><b>${en() ? 'Alarm' : 'Alarme'} ${P.n} — ${en() ? 'what is the cause?' : 'quelle est la cause ?'}</b>${ctx.panne.ordre.map((i) => `<button class="btn petit" data-cause="${i}">${esc(t(choix[i].x))}</button>`).join('')}</div>`;
    }
    if (def.panne && ctx.panne.corrigee) extra = `<p class="ok-txt">✔ ${esc(t(ctx.panne.def.correctif))}</p>`;
    if (def.intrusion && ctx.intrusion.presente) extra = `<p class="alerte">⚠ ${en() ? 'A worker is entering the rig’s danger zone!' : 'Un travailleur entre dans la zone de danger de la foreuse !'}</p>`;
    const fautes = partie.fautes.map((f) => `<li>−${f.pts} ${esc(t(f.t))}</li>`).join('');
    const html = `${etapes}|${extra}|${fautes}|${lang()}`;
    if (!force && html === derniereMission) return;
    derniereMission = html;
    $('#m-titre').textContent = t(def.titre);
    $('#m-desc').textContent = t(def.desc);
    $('#m-etapes').innerHTML = etapes;
    $('#m-extra').innerHTML = extra;
    $('#m-fautes').innerHTML = fautes ? `<ul>${fautes}</ul>` : '';
    $('#m-extra').querySelectorAll('[data-pt]').forEach((b) => b.addEventListener('click', () => ouvrirPoint(POINTS_INSPECTION.find((p) => p.id === b.dataset.pt))));
    $('#insp-rendre')?.addEventListener('click', () => { rendreListe(); partie.pas(0); });
    $('#m-extra').querySelectorAll('[data-cause]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.cause === '0') { ctx.panne.corrigee = true; toast(t(ctx.panne.def.correctif), 'ok'); } else { partie.evenement({ type: 'mauvaise-cause' }); }
      majMission(true);
    }));
  }
  $('#m-plier').addEventListener('click', () => { const on = $('#mission').classList.toggle('plie'); $('#m-plier').setAttribute('aria-expanded', String(!on)); });
  $('#m-stop').addEventListener('click', () => { if (partie && !partie.fini) partie.terminer(); });

  function finPartie(p) {
    if (def) progres.garder(def.id, p.note, p.reussi, IDS);
    sons.evt(p.reussi ? 'reussi' : 'faute');
    const i = IDS.indexOf(def.id);
    const suivant = IDS[i + 1];
    const mm = Math.floor(p.temps / 60), ss = String(Math.floor(p.temps % 60)).padStart(2, '0');
    $('#resultat').innerHTML = `<div class="f-tete"><b>${esc(t(def.titre))}</b><button class="fermer" data-ferme="resultat">✕</button></div>
      <div class="res-tete ${p.reussi ? 'ok' : 'ko'}"><span class="res-note">${p.note}<small>/100</small></span><span>${esc(p.reussi ? t('reussi') : t('echoue'))}<br><small>${esc(t('temps'))} ${mm}:${ss} · ${p.etape}/${def.etapes.length}</small></span></div>
      <h4>${esc(t('fautes'))}</h4>${p.fautes.length ? `<ul class="res-fautes">${p.fautes.map((f) => `<li>−${f.pts} ${esc(t(f.t))}${f.critique ? ' ⛔' : ''}</li>`).join('')}</ul>` : `<p>${esc(t('aucune_faute'))}</p>`}
      <div class="btns"><button class="btn" data-r="re">${esc(t('recommencer'))}</button>${suivant ? `<button class="btn prim" data-r="suiv">${esc(t('suivant'))}</button>` : ''}<button class="btn" data-r="menu">${esc(t('menu'))}</button></div>`;
    $('#resultat').hidden = false;
    $('#resultat').querySelector('[data-r="re"]').addEventListener('click', () => lancer(def.id));
    $('#resultat').querySelector('[data-r="suiv"]')?.addEventListener('click', () => lancer(suivant));
    $('#resultat').querySelector('[data-r="menu"]').addEventListener('click', () => { remplirMenu(); fermerFenetres(); $('#menu').hidden = false; });
    majMission(true);
  }

  // ---------------------------------------------------------------- boucle

  let dernierMsg = null, dernierMsgPilote = null;
  let pause = false;
  let last = performance.now();
  let uiT = 0;
  const posPrec = new THREE.Vector3();
  function pasLogique(dt) {
    const p0 = model.root.position.clone();
    const bouge = pilote.pas(dt);
    surveillerScenario(dt);
    if (partie && !partie.fini) partie.pas(dt);
    // la caméra suit la machine quand elle se déplace
    const d = model.root.position.clone().sub(p0);
    // (vue opérateur : il reste à la télécommande et tourne seulement la tête)
    if (d.lengthSq() > 0) {
      if (vueCourante !== 'operateur') camera.position.add(d);
      controls.target.add(d);
      if (anim) { if (vueCourante !== 'operateur') anim.p1.add(d); anim.c1.add(d); }
    }
    if (bouge || rig.dirty) { rig.apply(); drill.place(); }
    return bouge;
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!pause) pasLogique(dt);
    // caméra
    if (anim) {
      anim.k = Math.min(1, anim.k + dt / 0.9);
      const k = anim.k < 0.5 ? 2 * anim.k * anim.k : 1 - (-2 * anim.k + 2) ** 2 / 2;
      camera.position.lerpVectors(anim.p0, anim.p1, k);
      controls.target.lerpVectors(anim.c0, anim.c1, k);
      if (anim.k >= 1) anim = null;
    }
    controls.update();
    sc.garder();
    // lumières de la machine : Drill Light
    const on = eris.s.power && eris.s.eclairage && !eris.s.estop;
    for (const { l, int } of projecteurs) l.intensity += ((on ? int : 0) - l.intensity) * Math.min(1, dt * 8);
    // sons
    const ds = drill.state;
    sons.maj({
      pompe: eris.s.power && eris.s.pompe && !eris.s.estop, debit: pilote.etat.debit, compresseur: eris.s.compresseur && !eris.s.estop,
      air: eris.s.air && ds.running && !ds.paused, mouvement: pilote.etat.mouvement, rpm: pilote.etat.rpm,
      frappe: eris.s.air && ds.running && !ds.paused && /^Forage/.test(ds.steps[0]?.label || ''),
      klaxon: eris.s.klaxon > 0, alarme: eris.s.alarmes.length > 0 && !eris.s.silence,
    }, dt);
    renderer.render(scene, camera);
    majMarques();
    // interface (10 fois par seconde)
    if (now - uiT > 100) {
      uiT = now;
      consoleUI.maj();
      const m = eris.s.message;
      if (m && m !== dernierMsg) { dernierMsg = m; $('#ce-msg').textContent = messageEris(m.texte, T, eris.s.action); $('#ce-msg').className = `ce-msg ${m.ton}`; }
      else if (!m && dernierMsg) { dernierMsg = null; $('#ce-msg').textContent = ''; }
      const pm = pilote.etat.msg;
      if (pm && pm !== dernierMsgPilote) { dernierMsgPilote = pm; toast(pm.texte, pm.ton); }
      majEtat();
      if (partie) {
        const s = Math.floor(partie.temps);
        $('#m-temps').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        majMission();
      }
    }
    requestAnimationFrame(frame);
  }

  // bandeau d'état : profondeur, tiges, étape du cycle
  function majEtat() {
    const ds = drill.state;
    $('#etat').innerHTML = `<span><i>${esc(t('profondeur'))}</i><b>${(ds.depth / PI_M).toFixed(1)} ${en() ? 'ft' : 'pi'}</b><small>${ds.depth.toFixed(2)} m</small></span>
      <span><i>${esc(t('tiges'))}</i><b>${drill.inHole()}</b><small>${drill.inCarousel()}/17</small></span>
      <span class="cyc"><i>${esc(t('cycle'))}</i><b>${esc(etapeCycle(pilote.etat.cycle) || '—')}${ds.running && ds.paused ? ' ⏸' : ''}</b></span>`;
  }

  // ---------------------------------------------------------------- départ
  majTextes();
  remplirMenu();
  lancer(null);
  $('#menu').hidden = false;
  etapeChargement(1);
  $('#chargement').hidden = true;
  requestAnimationFrame(frame);

  // Accès pour les essais automatisés
  window.SIM = {
    eris, rig, drill, pilote, partie: () => partie, lancer, ctx, vue,
    pause: (on) => { pause = on; },
    avancer: (sec, dt = 1 / 30) => { for (let k = 0; k < Math.round(sec / dt); k++) pasLogique(dt); consoleUI.maj(true); majMission(true); },
    axe: () => axeMonde(), cible: CIBLE,
  };
}

demarrer().catch((e) => {
  console.error(e);
  const m = $('#ch-message');
  if (m) { m.textContent = (en() ? 'The simulator could not start: ' : 'Le simulateur n’a pas pu démarrer : ') + (e?.message || e); $('#ch-panne').hidden = false; }
});
