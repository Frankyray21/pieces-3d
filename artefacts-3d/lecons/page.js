// Page « Mécanismes des foreuses » : une leçon par mécanisme, étapes animées et légendées, vue de dehors, quiz.
import * as THREE from 'three';
import { Viewer } from '../../src/viewer/Viewer.js';
import { buildProcedural, disposeObject } from '../../src/viewer/assembly.js';
import { fermer, suivre, vitrer } from '../meca/outils.js';
import { MECANISMES } from '../meca/liste.js';
import { COMPOSANTS, PLACES } from '../meca/places.js';
import { ancrages, placerMecanismes, trouver } from '../meca/placer.js';
import { MACHINES, LIEUX, ENSEMBLES } from 'virtual:machines'; // écrit par scripts/build-lecons-mecanismes.mjs
import { FOREUSES, STATUTS, FAMILLES, LECONS } from './lecons.js';

const SITE = 'https://frankyray21.github.io/pieces-3d/#';
const $ = (id) => document.getElementById(id);
const el = (balise, texte = '', props = {}, ...enfants) => { const e = Object.assign(document.createElement(balise), { textContent: texte }, props); e.append(...enfants); return e; };
const appuye = (b, oui) => b.setAttribute('aria-pressed', String(!!oui));
const lien = (texte, href) => el('a', texte, { href, target: '_blank', rel: 'noopener' });
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

let mode = 'lecons', lecon = LECONS[0], pas = 0, clos = false, foreuse = '';
let tics = [], horloge = 0.6, vitesse = 1, joue = !calme, attente = 0; // attente : pause à la fin d'une étape, avant de la rejouer
let touche = null; // pièce touchée : son nom s'ajoute aux repères
let huile = true; // l'huile se suit dans le mécanisme rendu transparent
let lieu = null; // mécanisme montré à sa place sur la foreuse : { id, nom, chemin, objets, pres }
let isole = false; // la personne a choisi de voir les mécanismes seuls ; sinon chacun s'ouvre dans sa foreuse
let numero = 0; // montage en cours : un montage plus récent annule les autres

$('sous').textContent = `${LECONS.length} mécanismes expliqués. Schémas de principe, pas à l'échelle. 3D faite par Opus 5.6.`;

// ------------------------------------------------------------------ scène
const viewer = new Viewer($('scene'), {
  onSelect: (chemin) => { touche = mode === 'lecons' && chemin?.[0] !== touche ? chemin?.[0] || null : null; cerner(); legender(); },
  insets: () => { const l = $('scene').clientWidth; return l >= 620 ? { top: 48, bottom: 76, left: 165, right: 165 } : { top: 46, bottom: 112, left: 14, right: 14 }; },
});
viewer.setLabels(false);
/** Contour blanc de la pièce touchée. */
function cerner() {
  viewer.setSelected(!lieu && touche ? [touche] : null);
  if (lieu && touche) { viewer.selectedObjs = lieu.objets[0].userData.parts.filter((p) => p.userData.partRef === touche); viewer._refreshStates(); }
}
{ // dans la foreuse transparente, on touche les pièces du mécanisme, pas la tôle qui passe devant
  const defaut = viewer._pick.bind(viewer);
  viewer._pick = (e) => {
    if (!lieu) return defaut(e);
    const c = viewer.renderer.domElement.getBoundingClientRect(), rayon = viewer.raycaster;
    viewer.pointer.set(((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2);
    rayon.setFromCamera(viewer.pointer, viewer.camera);
    for (const { object } of rayon.intersectObject(lieu.objets[0], true)) for (let o = object; o && object.isMesh && !object.userData.isEdges && o !== lieu.objets[0]; o = o.parent) if (o.userData.partRef) return [o.userData.partRef];
    return null;
  };
}

/** Construit un mécanisme animé, ouvert ou fermé : P pose une pièce nommée, T enregistre un mouvement. */
function monter({ nom, f, o, vue, plein }, ferme, suivie, garder = () => true) {
  const suite = [], groupes = [];
  fermer(ferme); suivre(suivie);
  try {
    const b = { [nom]: (api) => {
      f({ P: (n, ...q) => { const g = new THREE.Group(); g.add(...q); if (ferme) g.traverse((c) => { if (c.userData.flux) c.scale.setScalar(0); }); if (!garder(n)) return g; groupes.push(g); api.part(n, g, null, { noLabel: true }); return g; }, T: (t) => suite.push(t) }, { ...o, dehors: ferme });
      for (const t of suite) t(0.6);
      if (suivie) groupes.forEach((g) => vitrer(g, plein));
      return { view: { dir: vue || (typeof f.vue === 'function' ? f.vue(o) : f.vue) || [0.45, 0.5, 1] } };
    } };
    return { model: buildProcedural(b, nom), suite };
  } finally { fermer(false); suivre(false); }
}
let affiche = null; // leçon dont le mécanisme est à l'écran
function cadrer() { viewer.frame({ dir: viewer.model.view.dir, instant: true }); if (affiche.zoom) viewer.camera.position.lerp(viewer.controls.target, 1 - 1 / affiche.zoom); viewer.invalidate(); }
const huileMontree = () => huile && !clos && mode === 'lecons' && !!lecon.trajet;
async function montrer(l, ferme, garder = false) {
  const moi = ++numero; lieu = null; boutonDehors();
  $('attente').textContent = 'Assemblage du mécanisme…'; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)));
  if (moi !== numero) return;
  try {
    const { model, suite } = monter(l, ferme, huile && !ferme && mode === 'lecons' && !!l.trajet);
    if (l.variante && mode === 'lecons') ecrireEtape();
    viewer.setModel(model); tics = suite; affiche = l; if (!garder) cadrer(); touche = null; ancres.clear(); preparerCalque();
    $('scene').setAttribute('aria-label', mode === 'quiz' ? 'Mécanisme à reconnaître, en 3D' : `Schéma 3D animé : ${l.nom}${ferme ? ', vu de dehors' : ', ouvert'}`);
    $('attente').hidden = true;
    rembobiner();
  } catch (e) { console.error(e); $('attente').textContent = "La 3D n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}

const PALE = new THREE.MeshStandardMaterial({ color: 0x93a0ac, roughness: 0.9, opacity: 0.16, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false }); // dessinée avec les pièces opaques, pas après elles
/** Place d'une ligne « Sur les foreuses » : [vue de la machine, repères à suivre], ou null si elle n'est pas posée sur le modèle entier. */
function place([id, , , feuille, , ref]) {
  if (ref === '!') return null;
  if (ref?.includes(':')) { const [vue, chemin] = ref.split(':'); return [vue, chemin.split('>')]; }
  const l = feuille && LIEUX[`${id}.${feuille}`]; if (!l) return null;
  return ref || l[1].length ? [l[0], [...l[1], ...(ref ? [ref] : [])]] : null;
}
// Mécanisme de chaque leçon dans la table des places (meca/places.js), ou pose générale sur la pièce de la ligne.
const TABLE = { 'groupe-electrique': /^Moteur électrique/, 'groupe-diesel': /^Moteur diesel/, hydrostatique: /^Transmission/, triplex: /^Pompe à eau/, surcompresseur: /^Surcomp/, circuit: /^Circuit/, 'verin-corps': /^Vérin d'avance/, 'verin-double': /^Vérin d'avance/, 'verin-tele': /^Vérin d'avance/, radial: /^Moteur de roue/, helice: /^Pivot|^Actionneur du|^Manipul/, cremaillere: /^Actionneur à/, reducteur: /^Réducteur/, chenille: /^Entraînement/, vis: /^Couronne|^Double vis/, 'tete-chaine': /^Tête/, 'tete-engrenage': /^Tête|^Rotation/, direction: /^Direction/, mandrin: /^Mandrin/, 'porte-tige': /^Porte-tige/, treuil: /^Treuil|^Palan/, marteau: /^Marteau/, emerillon: /^Émerillon|^Joint/, carrousel: /^Carrousel/, positionneur: /^Positionneur/, equilibrage: /valve/, frein: /^Frein/ };
const GRAND = { x: 'grand' }, DEBOUT = { y: 'long' };
const POSES = { pompe: GRAND, engrenages: GRAND, distributeur: { x: 'grand', k: 1.5 }, 'banc-ouvert': GRAND, 'banc-ferme': GRAND, 'banc-ls': GRAND, 'bloc-fore': GRAND, decharge: { x: 'grand', k: 1.3 }, accumulateur: DEBOUT, filtre: DEBOUT, 'axe-brise': GRAND, orbital: GRAND, equilibrage: { y: 'long', max: 1.3 }, frein: { x: 'dehors' }, helice: GRAND };
const PRECIS = { // la pièce de la ligne est un ensemble plus grand que le mécanisme : longueur et décalage dans cet ensemble (m)
  'pompe.epiroc-diamec-u6': { chemin: '3>B', x: 'x', L: 0.26, dec: [0.27, 0, 0] }, 'pompe.cubex-mri-6200': { x: 'z', L: 0.26, dec: [0.36, 0, 0] },
  'decharge.dr1500-u': { chemin: '2>5', x: 'grand', k: 1.3 }, 'axe-brise.epiroc-diamec-u6': { x: 'f', L: 0.3, dec: [-0.15, 0.25, 0] },
  'filtre.lp12-4845': { chemin: '1>7>3>3', y: 'long' }, 'verin-corps.dr1500-u': { x: 'f' },
};
const NOMS = { 'banc-ouvert': 'Distributeur en banc', 'banc-ferme': 'Distributeur en banc', 'banc-ls': 'Distributeur en banc', 'bloc-fore': 'Distributeur : bloc foré', equilibrage: "Vérin et valve d'équilibrage", 'axe-brise': 'Moteur à axe brisé' }; // noms que placer.js reconnaît pour l'échelle
/** Le circuit de la leçon reste un schéma : il flotte au-dessus de la vraie cuve (les seize foreuses, elles, l'animent dans leurs vrais boyaux). */
const schema = (pose) => (pose.reseau ? { p: pose.reseau === '-' ? pose.p[0] : pose.reseau, x: 'x', L: 1.5, haut: 0.9 } : pose);
/** Où montrer le mécanisme animé : { vue, meca, pose } ; pose de la table, ou pose générale sur la pièce de la ligne. */
function posage(l, ligne) {
  const id = ligne[0], precis = PRECIS[`${l.id}.${id}`], t = TABLE[l.id], mesuree = COMPOSANTS[id]?.[l.id];
  if (mesuree) return { vue: ENSEMBLES[id], chemin: [].concat(mesuree.p), meca: [NOMS[l.id] || l.nom, l.f, l.o], pose: mesuree }; // place mesurée sur la vraie pièce
  const nom = t && Object.keys(PLACES[id] || {}).find((n) => t.test(n)), m = nom && MECANISMES[id].find((q) => q[0] === nom);
  if (nom) return { vue: ENSEMBLES[id], meca: [nom, l.f, m?.[1] === l.f ? { ...m[2], ...(l.o.type ? { type: l.o.type } : {}) } : l.o], pose: schema(PLACES[id][nom]), table: true };
  const p = place(ligne); return p && { vue: p[0], chemin: precis?.chemin?.split('>') || p[1], meca: [NOMS[l.id] || l.nom, l.f, l.o], pose: precis || POSES[l.id] || GRAND };
}
/** Montre la foreuse entière, estompée, et le mécanisme animé de la leçon à la place de la vraie pièce. */
async function situerSurMachine(ligne, garder = false) {
  const moi = ++numero, [id, nom] = ligne, l = lecon, pos = posage(l, ligne), { vue } = pos;
  $('attente').textContent = `Assemblage de la ${FOREUSES[id]}…`; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  if (moi !== numero) return;
  try {
    // La même foreuse reste à l'écran d'un mécanisme à l'autre : seul le mécanisme change.
    const memes = lieu?.id === id && lieu.vue === vue;
    if (!memes) await MACHINES[id].preload?.();
    const model = memes ? viewer.model : buildProcedural(MACHINES[id], vue);
    if (moi !== numero) return;
    if (memes) enlever(model);
    let objets = []; model.root.updateMatrixWorld(true);
    if (!pos.table) { // la pièce de la ligne, ou l'ensemble qui la contient quand elle est d'un seul bloc
      let c = pos.chemin; objets = pos.pose === COMPOSANTS[id]?.[l.id] ? c.flatMap((q) => trouver(model.root, q)) : trouver(model.root, c.join('>')); while (c.length > 1 && !objets.length) { c = c.slice(0, -1); objets = trouver(model.root, c.join('>')); }
    }
    const pales = []; model.root.traverse((o) => { if (o.isMesh && !o.userData.isEdges) { pales.push([o, PALE]); o.renderOrder = 1; } });
    const ancres = pos.table ? ancrages(model.root, id, [pos.meca]).map((a) => ({ ...a, pose: pos.pose, objets: pos.pose === a.pose ? a.objets : trouver(model.root, pos.pose.p) })) : [{ meca: pos.meca, pose: pos.pose, objets: objets.slice(0, l.id === 'equilibrage' ? 1 : 4) }];
    if (!ancres.length || !ancres[0].objets.length) throw new Error(`Aucune place pour ${l.id} sur ${id}`);
    const [posee] = placerMecanismes(model, id, null, ([n, f, o], garder) => monter({ ...l, nom: n, f, o }, false, huile, garder), ancres);
    for (const g of posee.racines) g.traverse((o) => { o.renderOrder = 2; }); // après la foreuse pâle : elle ne le voile jamais
    // Changer de modèle recadre tout : on garde le point de vue, sauf si un cadrage était en cours.
    const oeil = garder && !viewer.tweens.some((t) => t.kind === 'camera') && [viewer.camera.position.clone(), viewer.controls.target.clone()];
    if (!memes) viewer.setModel(model);
    tics = posee.suite; touche = null; clos = false; horloge = 0.6; attente = 0;
    lieu = { id, vue, traits: posee.traits, nom: /n'est pas dessinée/.test(posee.pose.libre) ? `${nom} (pièce absente du modèle 3D)` : nom, ligne, objets: posee.racines, regard: posee.regard, haut: !!posee.pose.haut, pres: garder ? lieu.pres : true };
    viewer.setBaseMaterials(new Map(pales)); preparerCalque(); if (l.variante) ecrireEtape(); if (garder) poser(); else rembobiner();
    $('scene').setAttribute('aria-label', `${nom} : mécanisme animé à sa place sur la ${FOREUSES[id]}, en 3D`);
    $('attente').hidden = true; boutonDehors(); cadrerLieu(); if (oeil) viewer._moveCamera(...oeil, true); vueSituee = ''; legender();
  } catch (e) { console.error(e); $('attente').textContent = "La foreuse n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}
/** Retire de la foreuse affichée le mécanisme de la leçon d'avant. */
function enlever({ root, refs }) {
  const vieux = new Set([...lieu.objets, ...lieu.traits]);
  root.userData.parts = root.userData.parts.filter((p) => !vieux.has(p));
  for (const [ref, l] of [...refs]) { const q = l.filter((o) => !vieux.has(o)); if (q.length) refs.set(ref, q); else refs.delete(ref); }
  Object.assign(viewer, { hoverKey: null, hoverObjs: [] }); viewer.setSelected(null); viewer.restoreBaseMaterials();
  for (const o of vieux) { root.remove(o); disposeObject(o); }
}
/** Près : le mécanisme et ce qui l'entoure ; sinon toute la foreuse. */
function cadrerLieu() {
  lieu.objets.forEach((g, i) => { g.visible = !i || !lieu.pres; }); viewer.invalidate(); // de près, un seul exemplaire : les autres passeraient devant
  if (!lieu.pres) { viewer.frame({ dir: viewer.model.view.dir }); return; }
  const banc = /^banc|^bloc/.test(lecon.id), b = new THREE.Box3();
  if (banc) lieu.objets[0].traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.flux && !o.userData.dense) b.expandByObject(o); }); // le bloc seul : ses filets d'huile continuent dans les vrais boyaux
  else b.setFromObject(lieu.objets[0]);
  const t = b.getSize(new THREE.Vector3()), debout = t.y > Math.max(t.x, t.z); b.expandByVector(t.multiplyScalar(banc && !debout ? -0.22 : -0.08)); viewer.frame({ box: b, dir: lieu.regard.toArray() });
}
let vueSituee = ''; // caméra du dernier repérage sur la machine : rien à refaire tant qu'elle ne bouge pas

// ------------------------------------------------------------------ horloge
const etapeDe = () => (!pas && lecon.variante?.sur.includes(lieu?.id) ? lecon.variante.etape : lecon.etapes[pas]); // la construction change d'une foreuse à l'autre
const etape = () => (mode === 'lecons' ? etapeDe() : null);
function rembobiner() {
  const f = !clos && etape()?.[2];
  horloge = f ? f[0] : 0.6; attente = 0;
  if (!joue && f) horloge = f[0] + (f[1] - f[0]) * 0.6; // image fixe : le milieu de l'étape
  poser(); legender();
}
/** Amène le mécanisme à l'heure voulue en passant par les instants d'avant : certains mouvements s'additionnent. */
function poser() { for (let t = Math.max(0, horloge - 0.4); t < horloge; t += 0.05) for (const f of tics) f(t); for (const f of tics) f(horloge); viewer.invalidate(); }
function avancer(dt) {
  const e = etape(), f = !clos && e?.[2];
  if (attente > 0) { attente -= dt; if (attente <= 0) { horloge = f ? f[0] : horloge; } return; }
  horloge += dt * vitesse * (e?.[4] || 1) * (huileMontree() ? lecon.allure : 1);
  if (f && horloge >= f[1]) { horloge = f[1]; attente = 0.7; }
  for (const t of tics) t(horloge);
  viewer.invalidate();
}
let avant = 0, dernierCalque = 0;
function battre(t) {
  requestAnimationFrame(battre);
  const dt = Math.min(0.06, (t - avant) / 1000); avant = t;
  if (document.hidden || !viewer.model) return;
  if (joue) avancer(dt);
  if (t - dernierCalque > 160) { dernierCalque = t; situer(); }
  placer();
}
requestAnimationFrame(battre);
function jouer(oui) { joue = oui; $('jouer').textContent = joue ? 'Pause' : 'Animer'; }
jouer(joue);

// ------------------------------------------------------------------ repères
// Où est chaque pièce à l'écran : petite image cachée où chaque pièce a sa couleur ; l'ancre est le point visible le plus au centre.
const LC = 200, calque = new THREE.WebGLRenderTarget(LC, LC, { depthBuffer: true }), pixels = new Uint8Array(LC * LC * 4);
const encres = Array.from({ length: 60 }, (_, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((i + 1) / 255, 0, 0, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide, toneMapped: false }));
let mailles = [], pieces = [];
const ancres = new Map(); // pièce : { x, y, vx, vy, vu }
let reperes = []; // [{ piece, texte, chip, trait, point }]
function preparerCalque() {
  const parts = lieu && lieu.objets[0].userData.parts; mailles = [];
  pieces = parts ? [...new Set(parts.map((p) => p.userData.partRef))] : [...viewer.model.refs.keys()];
  pieces.forEach((p, i) => { for (const o of parts ? parts.filter((q) => q.userData.partRef === p) : viewer.resolve([p])) o.traverse((m) => { if (m.isMesh && !m.userData.isEdges) mailles.push([m, encres[i]]); }); });
}
/** Sur la machine : le milieu du composant, même s'il est minuscule ou caché. */
function situerLieu() {
  const o = lieu.objets[0]; if (!o) return;
  const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(viewer.camera), a = ancres.get('#lieu') || {}; ancres.set('#lieu', a);
  a.vu = Math.abs(c.x) < 1 && Math.abs(c.y) < 1; a.vx = ((c.x + 1) / 2) * $('scene').clientWidth; a.vy = ((1 - c.y) / 2) * $('scene').clientHeight; if (a.x == null) { a.x = a.vx; a.y = a.vy; }
}
function situer() {
  if (!reperes.length) return;
  if (lieu && !lieu.pres) { const v = viewer.camera.matrixWorld.elements.map((x) => x.toFixed(3)).join() + $('scene').clientWidth; if (v !== vueSituee) { vueSituee = v; situerLieu(); } return; }
  const voulues = new Set(huileMontree() ? reperes.map(({ piece }) => encres[pieces.indexOf(piece)]) : []); // une pièce transparente ne cache pas les repères des autres
  const r = viewer.renderer, mats = mailles.map(([m]) => m.material), caches = [];
  mailles.forEach(([m, e]) => { if (m.material.transparent && m.material.opacity < 0.6 && !voulues.has(e)) { if (m.visible) { caches.push(m); m.visible = false; } } else m.material = e; });
  const fond = viewer.scene.background, alpha = r.getClearAlpha(), couleur = r.getClearColor(new THREE.Color());
  r.setRenderTarget(calque); r.setClearColor(0x000000, 0); r.clear(); r.render(lieu ? lieu.objets[0] : viewer.model.root, viewer.camera);
  r.readRenderTargetPixels(calque, 0, 0, LC, LC, pixels);
  r.setRenderTarget(null); r.setClearColor(couleur, alpha); viewer.scene.background = fond;
  mailles.forEach(([m], i) => { m.material = mats[i]; }); for (const m of caches) m.visible = true;
  const L = $('scene').clientWidth, H = $('scene').clientHeight;
  for (const { piece } of reperes) {
    const id = pieces.indexOf(piece) + 1; let n = 0, sx = 0, sy = 0;
    for (let i = 0; i < LC * LC; i++) if (pixels[4 * i] === id) { n++; sx += i % LC; sy += Math.floor(i / LC); }
    const a = ancres.get(piece) || {}; ancres.set(piece, a); a.vu = n > 2;
    if (!a.vu) continue;
    sx /= n; sy /= n; let mieux = 1e9, px = 0, py = 0;
    for (let i = 0; i < LC * LC; i++) if (pixels[4 * i] === id) {
      const x = i % LC, y = Math.floor(i / LC), coeur = (pixels[4 * (i - 1)] === id) + (pixels[4 * (i + 1)] === id) + (pixels[4 * (i - LC)] === id) + (pixels[4 * (i + LC)] === id);
      const d = Math.hypot(x - sx, y - sy) + (4 - coeur) * 4; if (d < mieux) { mieux = d; px = x; py = y; }
    }
    a.vx = ((px + 0.5) / LC) * L; a.vy = (1 - (py + 0.5) / LC) * H; if (a.x == null) { a.x = a.vx; a.y = a.vy; }
  }
}
const NS = 'http://www.w3.org/2000/svg';
/** Repères de l'étape montrée, plus la pièce touchée. */
function legender() {
  const l = [];
  $('ici').hidden = !lieu?.pres; $('ici').textContent = lieu ? `${foreuse && foreuse !== lieu.id ? `Pas repéré sur la ${FOREUSES[foreuse]}. ` : ''}${FOREUSES[lieu.id]} : ${lieu.nom}` : '';
  if (lieu && !lieu.pres) l.push(['#lieu', lieu.nom]); else if (viewer.model && mode === 'lecons') {
    if (!clos) (etape()?.[3] || []).forEach(([debut, texte], i) => {
      let p = pieces.find((k) => k.startsWith(debut) && !l.some(([q]) => q === k)) || pieces.find((k) => k.startsWith(debut)) || pieces.find((k) => k.includes(debut)), t = texte;
      if (!p && debut.includes(' : ')) { const [tete, reste] = debut.split(' : '); p = pieces.find((k) => k.includes(` : ${reste}`)); if (p && t === tete) t = p.split(' : ')[0]; } // la même pièce, sous le nom qu'elle a sur cette foreuse
      const li = $('etape')?.querySelectorAll('ol li')[i]; if (li) li.hidden = !!lieu && !p;
      if (p || !lieu) l.push([p, t, i + 1]);
    }); // sur la foreuse, les vérins et boyaux de démonstration ne sont pas montrés
    if (touche && !l.some(([p]) => p === touche)) l.push([touche, touche]);
  }
  $('reperes').replaceChildren(); $('traits').replaceChildren(); ancres.clear();
  const points = $('reperes').classList.contains('points');
  reperes = l.map(([piece, texte, n], i) => { const chip = el('span', points ? String(n || i + 1) : texte), trait = document.createElementNS(NS, 'line'), point = document.createElementNS(NS, 'circle'); point.setAttribute('r', 4.5); $('reperes').append(chip); $('traits').append(trait, point); return { piece, texte, chip, trait, point }; });
  if (points && (touche || (lieu && !lieu.pres)) && reperes.length) { const d = reperes.at(-1); if (d.piece === touche || d.piece === '#lieu') { d.chip.textContent = d.texte; d.chip.className = 'nom'; d.chip.style.cssText = 'width:max-content;height:auto;border-radius:5px;padding:2px 8px'; } }
  if (viewer.model) { vueSituee = ''; viewer.camera.updateMatrixWorld(); situer(); placer(); }
}
function placer() {
  const L = $('scene').clientWidth, H = $('scene').clientHeight, points = L < 620;
  if (points !== $('reperes').classList.contains('points')) { $('reperes').classList.toggle('points', points); document.body.classList.toggle('large', !points); legender(); return; }
  const cotes = [[], []];
  for (const r of reperes) {
    const a = ancres.get(r.piece), vu = !!a?.vu; r.chip.hidden = !vu; r.trait.style.display = r.point.style.display = vu && (!points || r.piece === '#lieu') ? '' : 'none';
    if (!vu) continue;
    a.x += (a.vx - a.x) * 0.2; a.y += (a.vy - a.y) * 0.2;
    if (points && r.piece === '#lieu') { r.chip.style.transform = `translate(${(L - r.chip.offsetWidth) / 2}px, 10px)`; // le nom en haut : il ne cache pas la pièce ; de loin, un trait y mène
      for (const [k, v] of [['x1', L / 2], ['y1', 10 + r.chip.offsetHeight], ['x2', a.x], ['y2', a.y]]) r.trait.setAttribute(k, v);
      r.point.setAttribute('cx', a.x); r.point.setAttribute('cy', a.y); continue;
    }
    if (points) { r.chip.style.transform = `translate(${Math.min(L - r.chip.offsetWidth - 4, Math.max(4, a.x - 13))}px, ${a.y - 13}px)`; continue; }
    const c = r.cote ?? (r.cote = a.x > L / 2 ? 1 : 0); cotes[c].push([a, r]);
  }
  cotes.forEach((l, c) => {
    l.sort((p, q) => p[0].y - q[0].y); let bas = 12;
    const total = l.reduce((s, [, r]) => s + r.chip.offsetHeight + 8, 0), fin = H - 76;
    let reste = total;
    for (const [a, r] of l) {
      const h = r.chip.offsetHeight, w = r.chip.offsetWidth, y = Math.max(bas, Math.min(fin - reste, a.y - h / 2)), x = c ? L - w - 12 : 12;
      bas = y + h + 8; reste -= h + 8;
      r.chip.style.transform = `translate(${x}px, ${y}px)`;
      for (const [k, v] of [['x1', c ? x : x + w], ['y1', y + h / 2], ['x2', a.x], ['y2', a.y]]) r.trait.setAttribute(k, v);
      r.point.setAttribute('cx', a.x); r.point.setAttribute('cy', a.y);
    }
  });
}

// ------------------------------------------------------------------ leçon
const surForeuse = (l) => !foreuse || l.sur.some(([d]) => d === foreuse);
function menu() {
  const fam = [], opt = [];
  for (const [nom, l] of FAMILLES) {
    const q = l.filter(surForeuse); if (!q.length) continue;
    fam.push(el('h2', nom), ...q.map((x) => { const b = el('button', x.nom, { onclick: () => ouvrir(x) }); if (x === lecon) b.setAttribute('aria-current', 'true'); return b; }));
    opt.push(el('optgroup', '', { label: nom }, ...q.map((x) => el('option', x.nom, { value: x.id }))));
  }
  $('familles').replaceChildren(...fam); $('choix').replaceChildren(...opt); $('choix').value = lecon.id;
}
function ouvrir(l, dehors = false) {
  lecon = l; pas = 0; clos = dehors;
  menu(); ecrire(); $('familles').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  $('lecon').scrollTop = 0; if (innerWidth <= 1080) scrollTo({ top: 0 });
  // Le mécanisme s'ouvre dans sa foreuse ; de l'un à l'autre, on reste sur la même quand elle le porte aussi.
  const suite = !dehors && !isole && ligneOu();
  if (suite) situerSurMachine(suite); else montrer(l, clos);
}
function allerA(n) { pas = n; ecrireEtape(); if (clos) { clos = false; boutonDehors(); montrer(lecon, false); } else rembobiner(); }
function ecrireEtape() {
  const [titre, texte, , rep] = etapeDe(), n = lecon.etapes.length;
  $('etape').replaceChildren(el('small', `Étape ${pas + 1} sur ${n}`), el('h3', titre), el('p', texte),
    el('ol', '', {}, ...rep.map(([, t], i) => el('li', '', {}, el('b', String(i + 1)), t))),
    el('div', '', { className: 'pas' }, el('button', 'Précédente', { disabled: !pas, onclick: () => allerA(pas - 1) }), el('button', pas < n - 1 ? 'Étape suivante' : 'Revoir du début', { className: 'plein', onclick: () => allerA((pas + 1) % n) })));
}
/** Ligne que montre le bouton « Sur la foreuse » : la foreuse choisie dans le menu, sinon la première qui a une place. */
const ligneOu = () => { const l = lecon.sur.filter((x) => posage(lecon, x)); return l.find(([d]) => d === foreuse) || l.find(([d]) => d === lieu?.id) || l[0]; };
function boutonDehors() {
  $('retour').hidden = $('pres').hidden = !lieu; $('ou').hidden = !!lieu || mode === 'quiz' || !ligneOu();
  if (lieu) $('pres').textContent = lieu.pres ? 'Toute la foreuse' : "S'approcher";
  $('huile').hidden = mode === 'quiz' || !lecon.trajet || clos; $('huile').textContent = huile ? 'Voir les pièces' : `Voir ${lecon.fluide}`;
  $('dehors').hidden = mode === 'quiz' || !lecon.dehors || !!lieu; appuye($('dehors'), clos); $('dehors').textContent = clos ? "Voir l'intérieur" : 'Vu de dehors';
}
function ecrire() {
  const l = lecon, ici = foreuse ? [...l.sur].sort((a, b) => (b[0] === foreuse) - (a[0] === foreuse)) : l.sur;
  $('lecon').replaceChildren(
    el('h2', l.nom), el('p', l.role, { className: 'role' }), el('section', '', { id: 'etape' }),
    ...(l.trajet && (l.fluide === "l'huile" || l.id === 'triplex') ? [el('div', '', { className: 'huiles' }, ...[['#e0261d', 'huile sous pression'], ['#2368d8', 'retour ou aspiration'], ...(/^banc|^bloc/.test(l.id) ? [['#d99a24', 'sans pression, ou enfermée']] : []), ...(l.id === 'banc-ls' ? [['#8fcf5a', 'signal de charge (LS)']] : [])].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', '', {}, i, t); }))] : []),
    ...(l.trajet ? [el('h3', `Le trajet de ${l.fluide}`), el('ol', '', { className: 'trajet' }, ...l.trajet.map((s) => el('li', s)))] : []),
    el('h3', 'Le reconnaître de dehors'), el('ul', '', {}, ...l.signes.map((s) => el('li', s))),
    ...(l.confondre ? [el('p', '', {}, el('b', 'Ne pas confondre. '), l.confondre)] : []),
    el('h3', 'Sur les foreuses'),
    el('dl', '', {}, ...ici.map((ligne) => { const [d, quoi, st, feuille, plus] = ligne; return el('div', '', {},
      el('dt', '', {}, FOREUSES[d], el('span', STATUTS[st][0], { className: `statut ${st}`, title: STATUTS[st][1] })),
      el('dd', '', {}, `${quoi}. `, ...(plus ? [el('small', plus)] : []),
        ...(feuille || posage(l, ligne) ? [el('div', '', { className: 'ou' }, ...(posage(l, ligne) ? [el('button', 'Voir animé sur la foreuse', { onclick: () => { isole = false; situerSurMachine(ligne); if (innerWidth <= 1080) document.querySelector('main').scrollIntoView({ block: 'start' }); } })] : []), ...(feuille ? [lien('Feuille du manuel', `${SITE}${d}.${feuille}`)] : []))] : []))); })),
    el('p', 'Confirmé : nommé par le manuel ou le fabricant, ou visible sur une photo. Probable : déduit de la construction. À vérifier : supposé, une plaque ou une photo trancherait.', { className: 'note' }),
    el('h3', 'Avant d\'y toucher'), el('p', l.securite, { className: 'danger' }),
    ...(l.sources.length ? [el('h3', 'Sources'), el('ul', '', {}, ...l.sources.map(([t, u]) => el('li', '', {}, lien(t, u))))] : []),
  );
  ecrireEtape(); boutonDehors();
}

// ------------------------------------------------------------------ quiz
const melanger = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let quiz = null;
function nouveauQuiz() {
  const tous = LECONS.filter(surForeuse), seul = (l) => l.dehors && !/^banc/.test(l.id), dehors = melanger(tous.filter(seul)).slice(0, 5), noms = LECONS.filter(seul); // de dehors, les trois bancs se ressemblent trop
  const vues = dehors.map((l) => ({ l, dehors: true, enonce: 'Quel est ce mécanisme ?', choix: melanger([l, ...melanger(noms.filter((x) => x !== l)).slice(0, 3)]).map((x) => [x.nom, x === l]), pourquoi: `${l.signes[0]} ${l.confondre || ''}` }));
  const fonctions = melanger(tous.filter((l) => !dehors.includes(l))).slice(0, 5).map((l) => ({ l, dehors: false, enonce: l.q[0], choix: melanger(l.q[1].map((t, i) => [t, i === l.q[2]])), pourquoi: l.q[3] }));
  quiz = { questions: melanger([...vues, ...fonctions]), n: 0, bons: 0, rates: [] };
  question();
}
function question() {
  const { questions, n } = quiz, q = questions[n]; clos = q.dehors; boutonDehors();
  const suite = el('div', '', { role: 'status' });
  const rep = el('div', '', { className: 'reponses' }, ...q.choix.map(([t, bon]) => { const b = el('button', t, { onclick: () => {
    for (const [i, x] of [...rep.children].entries()) { x.disabled = true; if (q.choix[i][1]) x.classList.add('bon'); }
    if (bon) quiz.bons++; else { b.classList.add('faux'); quiz.rates.push(q.l); }
    suite.append(el('p', '', {}, el('b', bon ? 'Exact. ' : `Non. La bonne réponse : ${q.choix.find((c) => c[1])[0]}. `), q.pourquoi),
      el('div', '', { className: 'pas' }, ...(q.dehors ? [el('button', "Voir l'intérieur", { onclick: (e) => { clos = !clos; e.target.textContent = clos ? "Voir l'intérieur" : 'Refermer'; montrer(q.l, clos); } })] : []), el('button', n + 1 < questions.length ? 'Question suivante' : 'Voir le résultat', { className: 'plein', onclick: () => { quiz.n++; if (quiz.n < questions.length) question(); else bilan(); } })));
    suite.scrollIntoView({ block: 'nearest' });
  } }); return b; }));
  $('lecon').replaceChildren(el('p', `Question ${n + 1} sur ${questions.length}`, { className: 'note' }), el('h2', q.enonce), ...(q.dehors ? [el('p', 'Tourne autour avec le doigt ou la souris avant de répondre.')] : []), rep, suite);
  montrer(q.l, q.dehors);
}
function bilan() {
  const rates = [...new Set(quiz.rates)];
  $('lecon').replaceChildren(el('h2', `${quiz.bons} sur ${quiz.questions.length}`), el('p', rates.length ? 'À revoir :' : 'Aucune erreur.'),
    el('div', '', { className: 'reponses' }, ...rates.map((l) => el('button', l.nom, { onclick: () => { changer('lecons', l); } }))),
    el('button', 'Refaire un quiz', { className: 'plein', onclick: nouveauQuiz }));
}
function changer(m, l) {
  mode = m; document.body.classList.toggle('quiz', m === 'quiz');
  for (const b of document.querySelectorAll('[data-mode]')) appuye(b, b.dataset.mode === m);
  if (m === 'quiz') nouveauQuiz(); else ouvrir(l || lecon);
}

// ------------------------------------------------------------------ commandes
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { if (b.dataset.mode !== mode) changer(b.dataset.mode); };
$('foreuse').append(el('option', 'Toutes', { value: '' }), ...Object.entries(FOREUSES).map(([id, n]) => el('option', n, { value: id })));
$('foreuse').onchange = (e) => { foreuse = e.target.value; ouvrir(surForeuse(lecon) ? lecon : LECONS.find(surForeuse)); };
$('choix').onchange = (e) => ouvrir(LECONS.find((l) => l.id === e.target.value));
$('jouer').onclick = () => jouer(!joue);
$('dehors').onclick = () => { clos = !clos; boutonDehors(); montrer(lecon, clos); };
$('huile').onclick = () => { huile = !huile; boutonDehors(); if (lieu) situerSurMachine(lieu.ligne, true); else montrer(lecon, false, true); };
$('recadrer').onclick = () => { if (lieu) cadrerLieu(); else cadrer(); };
$('ou').onclick = () => { isole = false; situerSurMachine(ligneOu()); };
$('retour').onclick = () => { isole = true; clos = false; montrer(lecon, false); };
$('pres').onclick = () => { lieu.pres = !lieu.pres; touche = null; cerner(); boutonDehors(); cadrerLieu(); legender(); };
$('vitesse').oninput = (e) => { vitesse = +e.target.value; if (!joue) jouer(true); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && touche) { touche = null; viewer.setSelected(null); legender(); } });
document.body.classList.toggle('large', $('scene').clientWidth >= 620); $('reperes').classList.toggle('points', $('scene').clientWidth < 620);
window.essai = { posage, cadrerLieu, situerSurMachine, place, lieu: () => lieu, viewer, cadrer, LECONS, ouvrir, allerA, jouer, avancer, ancres, voir: () => reperes.map((r) => [r.piece, r.texte, !!ancres.get(r.piece)?.vu]), pret: () => $('attente').hidden, situer, changer, quiz: () => quiz };
ouvrir(lecon);
