// Page « Mécanismes des foreuses » : une leçon par mécanisme, étapes animées et légendées, vue de dehors, quiz.
import * as THREE from 'three';
import { Viewer } from '../../src/viewer/Viewer.js';
import { buildProcedural, disposeObject } from '../../src/viewer/assembly.js';
import { fermer, habillerGroupes, suivre, verrer } from '../meca/outils.js';
import { MECANISMES } from '../meca/liste.js';
import { COMPOSANTS, PLACES } from '../meca/places.js';
import { ancrages, placerMecanismes, trouver } from '../meca/placer.js';
import { mecanismesDe } from '../meca/complet.js';
import { completer } from '../meca/ajouts.js';
import { COULEURS, ELECTRIQUES, alimentation, placeElectrique, visees } from '../meca/electricite.js';
import { abscisse, matiereFlux } from '../systemes.js';
import { cadreDe } from './cadre.js';
import { coupe, couvrir, rayons, devant, ouvrable, ouvrirDevant, percevoir, suivreCamera } from './ouverture.js';
import { boyauxRelies, ficheBoyau, lireBoyaux } from './boyaux.js';
import { CIRCUITS, commande, placeChamp, viseesCommande } from '../meca/coffrets.js';
import { SCHEMAS, composants, piece } from '../meca/schemas.js';
import { MACHINES, LIEUX, ENSEMBLES, RECUEILS } from 'virtual:machines'; // écrit par scripts/build-lecons-mecanismes.mjs
import { FOREUSES, STATUTS, FAMILLES, LECONS } from './lecons.js';

const SITE = 'https://frankyray21.github.io/pieces-3d/#';
const $ = (id) => document.getElementById(id);
const el = (balise, texte = '', props = {}, ...enfants) => { const e = Object.assign(document.createElement(balise), { textContent: texte }, props); e.append(...enfants); return e; };
const appuye = (b, oui) => b.setAttribute('aria-pressed', String(!!oui));
const lien = (texte, href) => el('a', texte, { href, target: '_blank', rel: 'noopener' });
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

let mode = 'lecons', lecon = LECONS[0], pas = 0, clos = false, foreuse = 'stm-1500';
let tics = [], horloge = 0.6, vitesse = 1, joue = !calme, attente = 0; // attente : pause à la fin d'une étape, avant de la rejouer
let touche = null; // pièce touchée : son nom s'ajoute aux repères
let huile = true; // l'huile se suit dans le mécanisme rendu transparent
let lieu = null; // mécanisme montré à sa place sur la foreuse : { id, nom, chemin, objets, pres }
let tous = true; // la foreuse entière, avec tous ses mécanismes animés ensemble
let noms = false; // vue d'ensemble : noms des mécanismes, avec un trait vers chacun
let flux = []; // matières qui défilent dans ses vrais boyaux
let pleine = false; // la foreuse telle qu'elle est, en vraies couleurs, sans ses mécanismes
let translucide = false; // la foreuse en transparence plutôt qu'ouverte en coupe
let isole = false; // la personne a choisi de voir les mécanismes seuls ; sinon chacun s'ouvre dans sa foreuse
let categorie = ''; // famille de mécanismes montrée seule sur la foreuse entière ('' : toutes)
let ecran = false; // la 3D prend tout l'écran ; les explications passent dans la carte
let numero = 0; // montage en cours : un montage plus récent annule les autres

$('sous').textContent = `${LECONS.length} mécanismes expliqués. Schémas de principe, pas à l'échelle. 3D faite par Opus 5.6.`;

// ------------------------------------------------------------------ scène
const viewer = new Viewer($('scene'), {
  onSelect: (chemin) => toucher(chemin),
  insets: () => { const l = $('scene').clientWidth, h = $('scene').clientHeight, c = $('carte'), barre = ecran && tous ? 54 : 0; // les catégories passent en haut de l'image
    if (ecran && !c.hidden) return l > h ? { top: 20 + barre, bottom: 76, left: c.offsetWidth + 24, right: 20 } : { top: c.offsetHeight + 24 + barre, bottom: 124, left: 14, right: 14 };
    return l >= 620 ? { top: c.hidden ? 48 + barre / 2 : c.offsetHeight + 24, bottom: 76, left: 165, right: 165 } : { top: c.hidden ? 46 + barre / 2 : Math.min(c.offsetHeight + 20, h * 0.5), bottom: 112, left: 14, right: 14 }; }, // la carte ouverte ne cache pas ce qu'elle explique
});
viewer.setLabels(false); suivreCamera(viewer.scene);
{ // un écorché vu de dos, ou en vue translucide, passe en verre : on voit toujours dedans
  const avant = viewer.scene.onBeforeRender, c = new THREE.Vector3(), v = new THREE.Vector3();
  viewer.scene.onBeforeRender = (...a) => {
    for (const g of lieu ? lieu.objets : viewer.model ? [viewer.model.root] : []) { if (!g.visible) continue; c.copy(g.userData.centre || v.setScalar(0)); if (verrer(g, v.copy(a[2].position).sub(c).normalize(), translucide)) g.traverse((o) => { if (o.material) [].concat(o.material).forEach(devant); }); }
    avant?.(...a);
  };
}
/** Contour blanc de la pièce touchée. */
function cerner() {
  viewer.setSelected(!lieu && touche ? [touche] : null);
  if (lieu && boyau) { viewer.selectedObjs = boyau.meshes; viewer._refreshStates(); return; }
  if (lieu?.tous && choisi >= 0) { viewer.selectedObjs = lieu.liste[choisi].racines; viewer._refreshStates(); return; }
  if (lieu && touche) { viewer.selectedObjs = lieu.objets[0].userData.parts.filter((p) => p.userData.partRef === touche); viewer._refreshStates(); }
}
// Toucher : le doigt couvre une vingtaine de pixels et les mécanismes sont petits. On prend ce qui est dessous, sinon le plus proche autour.
const AUTOUR = [[0, 0], ...[9, 18, 27].flatMap((d) => Array.from({ length: 8 }, (_, i) => [d * Math.cos((i * Math.PI) / 4), d * Math.sin((i * Math.PI) / 4)]))];
{
  const defaut = viewer._pick.bind(viewer), rayon = viewer.raycaster, toile = viewer.renderer.domElement;
  const viser = (e, dx, dy, objets) => {
    const c = toile.getBoundingClientRect(); viewer.pointer.set(((e.clientX + dx - c.left) / c.width) * 2 - 1, 1 - ((e.clientY + dy - c.top) / c.height) * 2);
    rayon.setFromCamera(viewer.pointer, viewer.camera); return rayon.intersectObjects(objets, true).filter(({ object }) => object.isMesh && !object.userData.isEdges);
  };
  /** Première pièce de la foreuse vraiment visible à cet endroit : ni coupée par l'ouverture, ni un mécanisme. */
  const visible = (e, dx, dy) => viser(e, dx, dy, [viewer.model.root]).find(({ object, point }) => !(lieu.complet || lieu).objets.some((g) => dans(object, g)) && !coupe(point, viewer.camera));
  /** Un boyau caché derrière la tôle ne répond pas, sauf ceux du mécanisme choisi, dessinés par-dessus. */
  const cachee = (e, dx, dy, distance) => { if (translucide || !lieu.tous || categorie || lieu.liste[choisi]) return false; const h = visible(e, dx, dy); return !!h && h.distance < distance - 0.02; };
  viewer._pick = (e) => {
    const survol = e.type === 'pointermove' || e.type === 'dblclick', points = survol ? AUTOUR.slice(0, 1) : AUTOUR;
    if (e.type === 'dblclick') return null;
    if (!lieu) { for (const [dx, dy] of points) { const c = defaut({ clientX: e.clientX + dx, clientY: e.clientY + dy }); if (c) return c; } return null; }
    const tuyaux = conduitsDe(viewer.model), vifs = survol ? [] : pleine ? tuyaux : tuyaux.filter((h) => h.meshes.some((o) => lieu.habits.get(o)?.emissiveMap || (!huile && !lieu.habits.has(o))));
    if (pleine) { // foreuse pleine : seul un boyau visible répond, sinon on revient aux mécanismes
      if (!survol) for (const [dx, dy] of points.slice(0, 9)) { const h = viser(e, dx, dy, [viewer.model.root]).find(({ object }) => !lieu.objets.some((g) => dans(object, g))), i = h ? tuyaux.findIndex((q) => q.meshes.includes(h.object)) : -1; if (i >= 0) return ['boyau', i]; }
      return survol ? null : ['pleine'];
    }
    const mecas = (lieu.tous ? lieu.objets : [lieu.objets[0]]).filter((g) => g.visible), brins = vifs.flatMap((h) => h.meshes);
    for (const [dx, dy] of points) for (const { object, distance } of viser(e, dx, dy, [...mecas, ...brins])) if (brins.includes(object)) { if (cachee(e, dx, dy, distance)) continue; return ['boyau', tuyaux.findIndex((q) => q.meshes.includes(object))]; } else for (let o = object; o; o = o.parent) {
      if (lieu.tous && o.userData.mecanisme) return [String(lieu.liste.findIndex((q) => q.racines.includes(o)))];
      if (!lieu.tous && o === lieu.objets[0]) break;
      if (!lieu.tous && o.userData.partRef) return [o.userData.partRef];
    }
    if (survol) return null;
    // un boyau qui ne coule pas, visible sous le doigt : il se dit aussi
    for (const [dx, dy] of points.slice(0, 9)) { const h = translucide ? viser(e, dx, dy, tuyaux.flatMap((q) => q.meshes))[0] : visible(e, dx, dy), k = h ? tuyaux.findIndex((q) => q.meshes.includes(h.object)) : -1; if (k >= 0) return ['boyau', k]; }
    if (!lieu.tous) return null;
    // ailleurs sur la foreuse : le mécanisme le plus proche de l'endroit touché
    const h = visible(e, 0, 0); if (!h) return null;
    let mieux = 0, d = Infinity; lieu.liste.forEach((q, i) => { for (const g of q.racines) { const x = new THREE.Box3().setFromObject(g).distanceToPoint(h.point); if (x < d) { d = x; mieux = i; } } });
    return [String(mieux), 'proche'];
  };
  // Où qu'on touche la foreuse, un mécanisme répond : celui que sert le boyau touché, sinon le plus proche (distance à sa forme, pas à sa boîte).
  const brut = viewer._pick;
  /** Points pris sur la forme d'un mécanisme, pour mesurer de près sans parcourir toute sa géométrie. */
  const nuage = (q, racines) => (q.nuage ||= (() => {
    const pts = [], m = new THREE.Matrix4();
    for (const g of racines) { g.updateWorldMatrix(true, true); g.traverse((o) => {
      if (!o.isMesh || o.userData.isEdges || o.userData.flux) return;
      const P = o.geometry.attributes.position, pas_ = Math.max(1, Math.ceil(P.count / 40)), n = o.isInstancedMesh ? o.count : 0;
      if (n) for (let j = 0; j < n; j += Math.ceil(n / 20)) { o.getMatrixAt(j, m); pts.push(new THREE.Vector3().fromBufferAttribute(P, 0).applyMatrix4(m).applyMatrix4(o.matrixWorld)); }
      else for (let j = 0; j < P.count; j += pas_) pts.push(new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld));
    }); }
    return pts;
  })());
  const ecart = (pts, p) => { let d = Infinity; for (const v of pts) d = Math.min(d, v.distanceToSquared(p)); return Math.sqrt(d); };
  /** Le mécanisme le plus proche ; malus : l'électricité, dont les câbles traversent toute la machine, ne gagne que de près. */
  const voisin = (liste, mesure, malus) => { let mieux = liste[0], d = Infinity; for (const q of liste) { const x = mesure(nuage(q, q.racines)) + (electrique(q.lecon) ? malus : 0); if (x < d) { d = x; mieux = q; } } return mieux; };
  viewer.plusProche = (p) => voisin(lieu.liste, (pts) => ecart(pts, p), 0.2);
  viewer._pick = (e) => {
    const c = brut(e); if (!lieu || e.type === 'pointermove' || e.type === 'dblclick') return c;
    const b = c?.[0] === 'boyau' ? c[1] : -1; if (!pleine && c && b < 0 && c[1] !== 'proche') return c;
    const tuyaux = conduitsDe(viewer.model); if (!lieu.tous && !pleine && b >= 0 && lieu.habits.get(tuyaux[b].meshes[0])?.emissiveMap) return c; // un boyau de la leçon : sa fiche
    let p = null;
    if (b >= 0) { for (const [dx, dy] of AUTOUR) { const h = viser(e, dx, dy, tuyaux[b].meshes)[0]; if (h) { p = h.point; break; } } p ||= new THREE.Box3().setFromObject(tuyaux[b].meshes[0]).getCenter(new THREE.Vector3()); }
    else { const h = pleine ? viser(e, 0, 0, [viewer.model.root]).find(({ object }) => !(lieu.complet || lieu).objets.some((g) => dans(object, g))) : visible(e, 0, 0); if (h) p = h.point; }
    if (lieu.tous) {
      const servis = b >= 0 ? lieu.liste.filter((q) => q.boyaux.includes(tuyaux[b])) : []; let q;
      if (p) q = voisin(servis.length ? servis : lieu.liste, (pts) => ecart(pts, p), 0.2);
      else { const r = toile.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, v = new THREE.Vector3(); // à côté de la foreuse : le plus proche à l'écran
        q = voisin(lieu.liste, (pts) => { let d = Infinity; for (const k of pts) { v.copy(k).project(viewer.camera); if (v.z < 1) d = Math.min(d, Math.hypot(((v.x + 1) / 2) * r.width - x, ((1 - v.y) / 2) * r.height - y)); } return d; }, 40); }
      const i = String(lieu.liste.indexOf(q)); return b >= 0 ? [i, 'boyau', b, !!servis.length] : [i, 'proche'];
    }
    if (!p) return pleine ? ['pleine'] : null;
    let pres = null, d = 0.15; // une seule leçon : sa pièce la plus proche à moins de 15 cm, sinon le mécanisme voisin
    for (const q of lieu.objets[0].userData.parts || []) { if (!q.userData.partRef) continue; const x = ecart(nuage({}, [q]), p); if (x < d) { d = x; pres = q.userData.partRef; } }
    return pres ? (pleine ? ['pleine'] : [pres]) : ['autre', p, b];
  };
  // Un doigt tremble : jusqu'à 14 px, c'est encore toucher (la visionneuse s'arrête à 5). Et après un zoom à deux doigts, celui qui reste ne tourne pas la vue.
  const doigts = new Map(); let pince = false;
  toile.addEventListener('pointerdown', (e) => { if (e.isPrimary) { doigts.clear(); pince = false; } doigts.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); if (doigts.size > 1) pince = true; doser(e); }, true);
  const lever = (e) => {
    const d = doigts.get(e.pointerId); doigts.delete(e.pointerId); if (!d) return;
    const ecart = Math.hypot(e.clientX - d[0], e.clientY - d[1]);
    if (e.type === 'pointerup' && e.pointerType !== 'mouse' && !pince && ecart > 5 && ecart < 14 && e.timeStamp - d[2] < 700) toucher(viewer._pick(e));
    if (pince && doigts.size) viewer.controls.enableRotate = viewer.controls.enablePan = false; else if (!doigts.size) viewer.controls.enableRotate = viewer.controls.enablePan = true;
  };
  toile.addEventListener('pointerup', lever, true); toile.addEventListener('pointercancel', lever, true);
}
/** Vitesse des gestes : douce au doigt, et d'autant plus qu'on est proche ; à la souris, celle d'avant. */
function doser(e) {
  const c = viewer.controls, doigt = e.pointerType !== 'mouse'; c.dampingFactor = doigt ? 0.22 : 0.09;
  if (!viewer.model) return;
  envergure ||= new THREE.Box3().setFromObject(viewer.model.root).getSize(new THREE.Vector3()).length();
  const pres = Math.min(1, Math.max(0.35, viewer.camera.position.distanceTo(c.target) / (envergure * 0.7)));
  c.rotateSpeed = doigt ? 0.5 * pres : 1; c.zoomSpeed = doigt ? 0.55 : 1; c.panSpeed = doigt ? 0.7 : 1;
}
let envergure = 0; // taille du modèle affiché, mesurée au premier geste
const dans = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
/** Longueur et diamètre extérieur d'un boyau, mesurés sur le modèle. */
function mesurer(h) {
  let L = 0, aire = 0; const [a, b, c] = [0, 0, 0].map(() => new THREE.Vector3());
  for (const o of h.meshes) {
    L += abscisse(o).morceaux.reduce((s, m) => s + m.L, 0); const g = o.geometry, P = g.attributes.position, I = g.index;
    for (let t = 0, n = I ? I.count : P.count; t + 2 < n; t += 3) { [a, b, c].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(t + k) : t + k)); aire += b.sub(a).cross(c.sub(a)).length() / 2; }
  }
  return { L, D: h.meshes.length === 1 && L > 0.15 ? aire / (Math.PI * L) : 0 };
}
let boyau = null; // boyau touché : contour blanc et fiche
/** Dit ce que porte le boyau touché, d'où il part, où il va, et quels mécanismes il sert. */
function direBoyau(i) {
  const tuyaux = conduitsDe(viewer.model), h = tuyaux[i], f = ficheBoyau(h, lieu.id, mesurer(h));
  touche = null; boyau = h; cerner();
  const sert = (lieu.complet?.liste || []).filter((q) => q.boyaux.includes(h)), ici = !lieu.tous && boyauxRelies([h], lieu.id, lecon.id, lieu.objets[0].userData.partRef).length;
  carte(f.titre, f.role, sert.slice(0, 2).map((q, k) => [q.nom, () => ouvrir(q.lecon), !k]));
  $('carte').querySelector('p').before(el('small', 'Boyau')); $('carte').querySelector('p').after(el('dl', '', { className: 'fiche' }, ...f.lignes.map(([n, v]) => el('div', '', {}, el('dt', n), el('dd', v)))));
  const pas_ = $('carte').querySelector('.pas'); for (const n of f.notes) pas_.before(el('p', n, { className: 'avis' }));
  if (sert.length) pas_.before(el('p', sert.length > 1 ? 'Il sert à ces mécanismes :' : 'Il sert à ce mécanisme :')); else if (ici) pas_.before(el('p', `Il sert à : ${lecon.nom}.`));
  legender();
}
/** Depuis une leçon, l'endroit touché appartient à un autre mécanisme : retour à la foreuse entière, sur celui-là. */
async function autreMecanisme(p, b) {
  const id = lieu.id; categorie = ''; foreuse = id; $('foreuse').value = id; touche = null; menu(); await montrerTous(id, true);
  if (!lieu?.tous || lieu.id !== id || !$('attente').hidden) return;
  const h = b >= 0 ? conduitsDe(viewer.model)[b] : null, s = h ? lieu.liste.findIndex((q) => q.boyaux.includes(h)) : -1, i = s >= 0 ? s : lieu.liste.indexOf(viewer.plusProche(p));
  toucher(b >= 0 ? [String(i), 'boyau', b, s >= 0] : [String(i), 'proche']);
}
/** Réagit tout de suite sur la 3D : contour blanc, carte qui dit ce que c'est, et la vue s'en approche. */
function toucher(chemin) {
  if (mode !== 'lecons') return;
  if (chemin?.[0] === 'autre') { autreMecanisme(chemin[1], chemin[2]); return; }
  if (chemin?.[0] === 'boyau') { direBoyau(chemin[1]); return; }
  boyau = null; if (chemin?.[0] === 'pleine') chemin = null;
  if (pleine) { pleine = false; habiller(); boutonDehors(); if (!lieu?.tous) { cadrerLieu(); return; } }
  if (lieu?.tous) {
    const i = chemin ? +chemin[0] : -1, deja = choisi === i; choisi = i; if (i < 0) { fermerCarte(); return; }
    const q = lieu.liste[i]; if (deja && !chemin[1]) { ouvrir(q.lecon); return; }
    habiller(); cerner(); const b = new THREE.Box3().setFromObject(q.racines[0]), t = b.getSize(new THREE.Vector3()), dir = viewer.camera.position.clone().sub(viewer.controls.target).normalize();
    carte(q.nom, `${chemin[1] === 'boyau' ? (chemin[3] ? 'Le boyau touché sert à ce mécanisme. ' : "C'est le mécanisme le plus proche du boyau touché. ") : chemin[1] ? "C'est le mécanisme le plus proche de l'endroit touché. " : ''}${q.lecon.role}${q.boyaux.length ? ` ${q.boyaux.length > 1 ? 'Ses' : 'Son'} ${compte(q)} ${q.boyaux.length > 1 ? 'sont montrés' : 'est montré'}.` : q.lecon.trajet ? ' Ses boyaux ne sont pas dans le modèle 3D.' : ''}`, [['Comprendre', () => ouvrir(q.lecon), true], ...(chemin[1] === 'boyau' ? [['Voir le boyau', () => toucher(['boyau', chemin[2]])]] : []), ["Voir l'ensemble", () => { fermerCarte(); cadrerTous(); }]]);
    b.expandByVector(t.multiplyScalar(0.25).addScalar(0.12)); viewer.frame({ box: b, dir: dir.toArray() });
    return;
  }
  const p = chemin?.[0]; touche = p && p !== touche ? p : null; cerner(); legender();
  if (!touche) { fermerCarte(); return; }
  const co = lecon.schema && composants(lieu?.id ?? seule).find((q) => piece(q.rep, q.nom) === touche);
  if (co) {
    carte(touche, co.role, [['Fermer', fermerCarte, true]]);
    const o = lieu ? lieu.objets[0].userData.parts.find((q) => q.userData.partRef === touche) : viewer.model.refs.get(touche)[0], b = new THREE.Box3().setFromObject(o), t = b.getSize(new THREE.Vector3()).length(); // assez près pour le lire, avec ses voisins
    viewer.frame({ box: b.expandByScalar(Math.max(0.1, t * 0.5)), dir: viewer.camera.position.clone().sub(viewer.controls.target).toArray() });
    return;
  }
  // l'étape qui parle de cette pièce : on la joue, pour la voir agir
  const nomme = (e) => e[3].find(([d]) => touche.startsWith(d) || touche.includes(d)), ici = nomme(etapeDe()), n = ici ? pas : lecon.etapes.findIndex((e, i) => nomme(etapeDe(i)));
  const dit = ici || (n >= 0 && nomme(etapeDe(n))), nom = dit ? dit[1] : touche, garde = touche;
  if (n >= 0 && n !== pas && !clos) { allerA(n); touche = garde; cerner(); legender(); } else if (!joue) jouer(true);
  carte(nom, n >= 0 ? etapeDe()[1] : `Pièce de : ${lecon.nom}.`, n >= 0 ? [[pas < lecon.etapes.length - 1 ? 'Étape suivante' : 'Revoir du début', () => { fermerCarte(); allerA((pas + 1) % lecon.etapes.length); }, true]] : []);
}
let choisi = -1; // mécanisme touché dans la vue d'ensemble
function carte(titre, texte, boutons) {
  $('carte').replaceChildren(el('button', '×', { className: 'fermer', ariaLabel: 'Fermer', onclick: fermerCarte }), el('h3', titre), el('p', texte), el('div', '', { className: 'pas' }, ...boutons.map(([t, f, plein]) => el('button', t, { onclick: f, className: plein ? 'plein' : '' }))));
  $('carte').hidden = false; $('ici').hidden = true;
}
function fermerCarte() { const vue = !$('carte').hidden, seul = lieu?.tous && !pleine && lieu.objets.some((g) => !g.visible); $('carte').hidden = true; choisi = -1; boyau = null; if (lieu || touche) { touche = null; cerner(); } if (seul) habiller(); else if (vue) legender(); }

/** Construit un mécanisme animé, ouvert ou fermé : P pose une pièce nommée, T enregistre un mouvement. */
function monter({ nom, f, o, vue, plein }, ferme, suivie, garder = () => true, place = false) {
  const suite = [], groupes = [];
  fermer(ferme); suivre(suivie);
  try {
    const b = { [nom]: (api) => {
      f({ P: (n, ...q) => { const g = new THREE.Group(); g.add(...q); if (ferme) g.traverse((c) => { if (c.userData.flux) c.scale.setScalar(0); }); if (!garder(n)) return g; groupes.push(g); api.part(n, g, null, { noLabel: true }); return g; }, T: (t) => suite.push(t) }, { ...o, dehors: ferme, place });
      for (const t of suite) t(0.6);
      if (suivie) habillerGroupes(groupes, f, plein);
      return { view: { dir: vue || (typeof f.vue === 'function' ? f.vue(o) : f.vue) || [0.45, 0.5, 1] } };
    } };
    return { model: buildProcedural(b, nom), suite };
  } finally { fermer(false); suivre(false); }
}
/** Habits de la foreuse : vraies couleurs, ouverte devant ses mécanismes, ou pleine et sans eux. */
// Matières des boyaux où coule un fluide : une par couleur, sens et opacité, gardées d'un choix à l'autre.
const fluides = new Map(), conduits_ = new WeakMap();
const conduitsDe = (model) => { if (!conduits_.has(model)) conduits_.set(model, Object.assign(lireBoyaux(model.root), { periode: Math.max(0.12, new THREE.Box3().setFromObject(model.root).getSize(new THREE.Vector3()).length() * 0.035) })); return conduits_.get(model); };
const voilees = new Set(); // boyaux choisis, dont la part cachée se devine à travers la foreuse
const devoiler = () => { for (const o of voilees) percevoir(o, null); voilees.clear(); };
/** Fait couler le fluide dans ces boyaux ; sans l'huile (« Voir les pièces »), ils gardent leur vraie matière. */
function couler(mat, boyaux, choisis, periode = boyaux.periode) {
  for (const { fluide: q, meshes } of boyaux) for (const o of meshes) {
    if (!huile) { mat.delete(o); continue; }
    const k = [q.couleur, q.inverse, choisis, periode.toFixed(3)].join(); if (!fluides.has(k)) { const m = matiereFlux(q.couleur, q.inverse, periode); fluides.set(k, choisis ? m : ouvrable(m)); }
    abscisse(o); mat.set(o, fluides.get(k)); if (choisis) { voilees.add(o); percevoir(o, fluides.get(k)); }
  }
  return mat;
}
/** Habits de la foreuse où seuls les boyaux de ces mécanismes coulent. */
function relier(liste) { devoiler(); const mat = couler(new Map(lieu.sansHuile), liste.flatMap((q) => q.boyaux), true, conduitsDe(viewer.model).periode); flux = [...fluides.values()]; return mat; }
function habiller() {
  if (!lieu) return;
  if (lieu.tous) devoiler();
  // Un mécanisme ou une catégorie choisis restent seuls : avec les boyaux qui y mènent.
  const seul = lieu.tous && lieu.liste[choisi]; if (lieu.tous) lieu.habits = categorie || seul ? relier(seul ? [seul] : lieu.liste) : lieu.avecHuile;
  vetir(); lieu.objets.forEach((g, i) => { g.visible = !pleine && (seul ? seul.racines.includes(g) : lieu.tous || !i); }); for (const g of lieu.traits) g.visible = !pleine && (!seul || seul.traits.includes(g));
  percer(); viewer.invalidate(); legender();
}
// Vue translucide : chaque pièce de la foreuse en voile de sa couleur, sans cacher ce qu'il y a dedans.
const PALE = new THREE.MeshStandardMaterial({ color: 0x93a0ac, roughness: 0.9, opacity: 0.16, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false }); // dessinée avec les pièces opaques, pas après elles
const spectres = new Map(), MAT_NET = { 'lp12-4845': '3' }; // mât dessiné plus net : replié contre son bras, il semblait double
function spectre(m, net) {
  const h = [].concat(m)[0]?.color?.getHex() ?? 0x93a0ac, c = net ? `${h}n` : h;
  if (!spectres.has(c)) { const q = PALE.clone(); q.color.setHex(h); if (net) { q.opacity = 0.62; q.depthWrite = true; } else { q.color.lerp(new THREE.Color(0x93a0ac), 0.6); q.opacity = 0.2; } spectres.set(c, q); }
  return spectres.get(c);
}
const eaux = new Map(); // fluide d'un boyau vu à travers la foreuse translucide
function fluideClair(m, choisi_) {
  const k = `${m.uuid}${choisi_}`; if (!eaux.has(k)) eaux.set(k, Object.assign(new THREE.MeshStandardMaterial().copy(m), { side: THREE.FrontSide, transparent: true, opacity: choisi_ ? 0.8 : 0.5, depthWrite: false }));
  return eaux.get(k);
}
/** Met à la foreuse ses habits : vraies matières (coupées par percer()), voile translucide, ou rien de particulier quand elle est pleine. */
function vetir() {
  for (const o of voilees) percevoir(o, pleine || translucide ? null : lieu.habits.get(o));
  if (pleine || !translucide) { viewer.setBaseMaterials(pleine ? [] : lieu.habits); return; }
  const nets = new Set(); if (lieu.tous && MAT_NET[lieu.id]) for (const g of trouver(viewer.model.root, MAT_NET[lieu.id])) g.traverse((o) => nets.add(o));
  viewer.setBaseMaterials(new Map([...lieu.habits].map(([o, m]) => [o, m.emissiveMap && [...fluides.values()].includes(m) ? fluideClair(m, voilees.has(o)) : lieu.tous ? spectre(m, nets.has(o)) : PALE])));
}
/** Ouvre la foreuse devant les mécanismes visibles, dessinés par-dessus elle. */
function percer() {
  const vus = pleine || translucide || !lieu ? [] : lieu.objets.filter((g) => g.visible);
  for (const g of vus) g.traverse((o) => { if (o.material) [].concat(o.material).forEach(devant); });
  ouvrirDevant(vus); couvrir(pleine || translucide || !lieu ? [] : lieu.habits);
}
const electrique = (l) => l.f === alimentation || l.f === commande;
let affiche = null; // leçon dont le mécanisme est à l'écran
function cadrer() {
  if (electrique(affiche)) { const { cadres, regards } = affiche.f === commande ? viseesCommande(null, seule) : visees(), v = etapeDe()[5]; viewer.frame({ box: cadres[v], dir: regards[v].toArray() }); return; }
  const c = mode === 'lecons' && !clos && cadreDe(etapeDe(), viewer.model.root.userData.parts); if (c) { viewer.frame({ box: c.box, dir: c.dir || viewer.model.view.dir }); return; }
  viewer.frame({ dir: viewer.model.view.dir, instant: true }); if (affiche.zoom) viewer.camera.position.lerp(viewer.controls.target, 1 - 1 / affiche.zoom); viewer.invalidate(); }
const huileMontree = () => huile && !clos && !tous && mode === 'lecons' && !!lecon.trajet;
async function montrer(l, ferme, garder = false) {
  const moi = ++numero, sur = l.sur.map(([d]) => d); pleine = false; seule = [foreuse, lieu?.id, seule].find((d) => d && sur.includes(d)) || sur[0]; $('carte').hidden = true; choisi = -1; envergure = 0; lieu = null; tous = false; flux = []; boutonDehors();
  $('attente').textContent = 'Assemblage du mécanisme…'; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)));
  if (moi !== numero) return;
  try {
    const { model, suite } = monter({ ...l, o: options(l, seule) }, ferme, huile && !ferme && mode === 'lecons' && !!l.trajet);
    if ((l.variante || l.variantes) && mode === 'lecons') ecrireEtape();
    Object.assign(model.root.userData, { regard: new THREE.Vector3(...model.view.dir).normalize(), centre: new THREE.Box3().setFromObject(model.root).getCenter(new THREE.Vector3()) });
    viewer.setModel(model); ouvrirDevant([]); tics = suite; affiche = l; if (ecran && mode === 'lecons') dire(); touche = null; ancres.clear(); preparerCalque(); rembobiner(); if (!garder) cadrer(); // d'abord l'instant de l'étape, puis son cadrage
    ecrireTrajet(seule);
    $('scene').setAttribute('aria-label', mode === 'quiz' ? 'Mécanisme à reconnaître, en 3D' : `Schéma 3D animé : ${l.nom}${ferme ? ', vu de dehors' : ', ouvert'}`);
    $('attente').hidden = true;
  } catch (e) { console.error(e); $('attente').textContent = "La 3D n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}

const vraie = (o) => o.userData.baseMaterial || o.material;
/** Place d'une ligne « Sur les foreuses » : [vue de la machine, repères à suivre], ou null si elle n'est pas posée sur le modèle entier. */
function place([id, , , feuille, , ref]) {
  if (ref === '!') return null;
  if (ref?.includes(':')) { const [vue, chemin] = ref.split(':'); return [vue, chemin.split('>')]; }
  const l = feuille && LIEUX[`${id}.${feuille}`]; if (!l) return null;
  return ref || l[1].length ? [l[0], [...l[1], ...(ref ? [ref] : [])]] : null;
}
// Mécanisme de chaque leçon dans la table des places (meca/places.js), ou pose générale sur la pièce de la ligne.
const TABLE = { 'groupe-electrique': /^Moteur électrique/, 'groupe-diesel': /^Moteur diesel/, hydrostatique: /^Transmission/, triplex: /^Pompe à eau/, surcompresseur: /^Surcomp/, circuit: /^Circuit/, 'verin-corps': /^Vérin d'avance/, 'verin-double': /^Vérin d'avance à action/, 'verin-tele': /^Vérin d'avance/, radial: /^Moteur de roue/, helice: /^Actionneur du|^Manipul/, cremaillere: /^Actionneur à|^Pivot/, reducteur: /^Réducteur/, chenille: /^Entraînement/, vis: /^Couronne|^Double vis/, 'tete-chaine': /^Tête/, 'tete-engrenage': /^Tête|^Rotation/, direction: /^Direction/, mandrin: /^Mandrin/, 'porte-tige': /^Porte-tige/, treuil: /^Treuil|^Palan/, marteau: /^Marteau/, emerillon: /^Émerillon|^Joint/, carrousel: /^Carrousel/, positionneur: /^Positionneur/, equilibrage: /valve/, frein: /^Frein/ };
const GRAND = { x: 'grand' }, DEBOUT = { y: 'long' };
const POSES = { pompe: GRAND, engrenages: GRAND, distributeur: GRAND, 'banc-ouvert': GRAND, 'banc-ferme': GRAND, 'banc-ls': GRAND, 'bloc-fore': GRAND, decharge: { x: 'grand', k: 1.3 }, accumulateur: DEBOUT, filtre: DEBOUT, 'axe-brise': GRAND, orbital: GRAND, equilibrage: { y: 'long', max: 1.3 }, frein: { x: 'dehors' }, helice: GRAND };
const PRECIS = { // la pièce de la ligne est un ensemble plus grand que le mécanisme : longueur et décalage dans cet ensemble (m)
  'orbital.stm-1500': { chemin: '4>18', x: 'grand' }, // le petit moteur lui-même, pas le treuil, la pompe à eau ou la chenille qu'il entraîne
  'orbital.dr1500-u': { chemin: '3>3>7', x: 'x' }, 'orbital.dr600-mu': { chemin: 'A>24>1', x: 'z' }, 'orbital.cubex-mri-6200': { chemin: 'F05>30>2', x: 'grand' }, 'orbital.epiroc-diamec-u6': { x: 'z', L: 0.2, dec: [0.173, -0.011, -0.006] },
  'pompe.epiroc-diamec-u6': { chemin: '3>B', x: 'x', L: 0.26, dec: [0.27, 0, 0] }, 'pompe.cubex-mri-6200': { x: 'z', L: 0.26, dec: [0.36, 0, 0] },
  'decharge.dr1500-u': { chemin: '2>5', x: 'grand', k: 1.3 }, 'axe-brise.epiroc-diamec-u6': { x: 'f', L: 0.3, dec: [-0.15, 0.25, 0] },
  'filtre.lp12-4845': { chemin: '1>7>3>3', y: 'long' }, 'verin-corps.dr1500-u': { x: 'f' },
};
const NOMS = { 'banc-ouvert': 'Distributeur en banc', 'banc-ferme': 'Distributeur en banc', 'banc-ls': 'Distributeur en banc', 'bloc-fore': 'Distributeur : bloc foré', equilibrage: "Vérin et valve d'équilibrage", 'axe-brise': 'Moteur à axe brisé' }; // noms que placer.js reconnaît pour l'échelle
/** Le circuit de la leçon reste un schéma : il flotte au-dessus de la vraie cuve (les seize foreuses, elles, l'animent dans leurs vrais boyaux). */
const schema = (pose) => (pose.reseau ? { p: pose.reseau === '-' ? pose.p[0] : pose.reseau, x: 'x', L: 1.5, haut: 0.9 } : pose);
/** Où montrer le mécanisme animé : { vue, meca, pose } ; pose de la table, ou pose générale sur la pièce de la ligne. */
function posage(l, ligne) {
  if (l.f === commande) return SCHEMAS[ligne[0]] ? { vue: ENSEMBLES[ligne[0]], elec: true } : null;
  if (l.f === alimentation) return ELECTRIQUES[ligne[0]] ? { vue: ENSEMBLES[ligne[0]], elec: true } : null;
  const id = ligne[0], precis = PRECIS[`${l.id}.${id}`], t = TABLE[l.id], mesuree = COMPOSANTS[id]?.[l.id];
  if (mesuree) return { vue: ENSEMBLES[id], chemin: [].concat(mesuree.p), meca: [NOMS[l.id] || l.nom, l.f, options(l, id)], pose: mesuree }; // place mesurée sur la vraie pièce
  const nom = t && [(n) => MECANISMES[id].some((q) => q[0] === n), () => true].map((q) => Object.keys(PLACES[id] || {}).find((n) => t.test(n) && q(n))).find(Boolean), m = nom && MECANISMES[id].find((q) => q[0] === nom);
  if (nom) return { vue: ENSEMBLES[id], meca: [nom, l.f, m?.[1] === l.f ? { ...m[2], ...(l.o.type ? { type: l.o.type } : {}), ...l.oSur?.[id] } : options(l, id)], pose: schema(PLACES[id][nom]), table: true };
  const p = place(ligne); return p && { vue: p[0], chemin: precis?.chemin?.split('>') || p[1], meca: [NOMS[l.id] || l.nom, l.f, options(l, id)], pose: precis || POSES[l.id] || GRAND };
}
/** Vraies pièces où poser le mécanisme d'une leçon. */
function ancresDe(root, id, l, pos) {
  if (pos.table) return ancrages(root, id, [pos.meca]).map((a) => ({ ...a, pose: pos.pose, objets: pos.pose === a.pose ? a.objets : trouver(root, pos.pose.p) }));
  // la pièce de la ligne, ou l'ensemble qui la contient quand elle est d'un seul bloc
  let c = pos.chemin, objets = pos.pose === COMPOSANTS[id]?.[l.id] ? c.flatMap((q) => trouver(root, q)) : trouver(root, c.join('>')); while (c.length > 1 && !objets.length) { c = c.slice(0, -1); objets = trouver(root, c.join('>')); }
  return [{ meca: pos.meca, pose: pos.pose, objets: objets.slice(0, l.id === 'equilibrage' ? 1 : 4) }];
}
/** Pose l'alimentation 600 V, du vrai coffret au vrai moteur ; marche : toujours en route, pour la vue d'ensemble. */
function brancher(model, id, l, marche = false) {
  const lieuE = placeElectrique(model.root, id, trouver), s = SCHEMAS[id], deCommande = l.f === commande; if (deCommande) lieuE.champ = placeChamp(model.root, id, trouver);
  const cm = (x, e) => [-e, 0, e].map((d) => (x + d) / 100), detail = marche && s && !deCommande ? { xe: cm(s.entree, 1), xs: cm(s.sortie, 2) } : null; // dans la vue d'ensemble, le coffret détaillé remplace le coffret simplifié
  const m = monter({ ...l, o: deCommande ? { id, lieu: lieuE, marche } : { lieu: lieuE, demarreur: lieuE.demarreur, marche, detail } }, false, false), r = m.model.root;
  r.traverse((o) => { o.renderOrder = 2; });
  Object.assign(r.userData, { partRef: l.nom, basePos: new THREE.Vector3(), explode: new THREE.Vector3(), noLabel: true, mecanisme: true });
  Object.assign(r.userData, deCommande ? viseesCommande(lieuE, id) : visees(lieuE));
  model.root.add(r); model.root.userData.parts.push(r); model.refs.set(l.nom, [r]); r.updateMatrixWorld(true);
  return { meca: [l.nom, l.f, {}], pose: {}, racines: [r], traits: [], regard: r.userData.regards.coffret.clone().normalize(), suite: m.suite };
}
/** Options d'une leçon sur une foreuse : la construction change de l'une à l'autre (oSur, dans lecons.js). */
const options = (l, id) => ({ ...l.o, ...l.oSur?.[id] });
let seule = null; // foreuse dont le mécanisme montré seul prend la construction
/** Montre la foreuse entière, ouverte en coupe, et le mécanisme animé de la leçon à la place de la vraie pièce. */
async function situerSurMachine(ligne, garder = false) {
  tous = false; pleine = false; $('carte').hidden = true; choisi = -1; envergure = 0;
  const moi = ++numero, [id, nom] = ligne, l = lecon, pos = posage(l, ligne), { vue } = pos;
  $('attente').textContent = `Assemblage de la ${FOREUSES[id]}…`; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  if (moi !== numero) return;
  try {
    // La même foreuse reste à l'écran d'un mécanisme à l'autre : seul le mécanisme change.
    const memes = lieu?.id === id && lieu.vue === vue;
    if (!memes) await MACHINES[id].preload?.();
    const model = memes ? viewer.model : buildProcedural(MACHINES[id], vue); if (!memes) completer(model, id, MACHINES[id]);
    if (moi !== numero) return;
    devoiler(); if (memes) enlever(model);
    model.root.updateMatrixWorld(true);
    const pales = []; model.root.traverse((o) => { if (o.isMesh && !o.userData.isEdges) { if (!o.userData.garde) pales.push([o, ouvrable(vraie(o))]); o.renderOrder = 1; } });
    const ancres = pos.elec ? null : ancresDe(model.root, id, l, pos);
    if (ancres && !ancres[0]?.objets.length) throw new Error(`Aucune place pour ${l.id} sur ${id}`);
    const [posee] = pos.elec ? [brancher(model, id, l)] : placerMecanismes(model, id, null, ([n, f, o], garder, place) => monter({ ...l, nom: n, f, o }, false, huile, garder, place), ancres);
    for (const g of posee.racines) g.traverse((o) => { o.renderOrder = 2; }); // après la foreuse
    // Changer de modèle recadre tout : on garde le point de vue, sauf si un cadrage était en cours.
    const oeil = garder && !viewer.tweens.some((t) => t.kind === 'camera') && [viewer.camera.position.clone(), viewer.controls.target.clone()];
    if (!memes) viewer.setModel(model);
    tics = posee.suite; touche = null; clos = false; horloge = 0.6; attente = 0;
    lieu = { id, vue, traits: posee.traits, nom: l.f === commande ? 'circuit de commande' : pos.elec ? (id === 'cubex-mri-5200' ? 'alimentation électrique (1000 V au manuel)' : 'alimentation 600 V') : /n'est pas dessinée/.test(posee.pose.libre) ? `${nom} (pièce absente du modèle 3D)` : nom, ligne, objets: posee.racines, regard: posee.regard, haut: !!posee.pose.haut, pres: true, habits: couler(new Map(pales), boyauxRelies(conduitsDe(model), id, l.id, posee.meca[0]), true, conduitsDe(model).periode) }; flux = [...fluides.values()];;
    vetir(); preparerCalque(); if (l.variante || l.variantes) ecrireEtape(); if (garder) poser(); else rembobiner(); lieu.objets.forEach((g, i) => { g.visible = !i; }); percer();
    $('scene').setAttribute('aria-label', `${nom} : mécanisme animé à sa place sur la ${FOREUSES[id]}, en 3D`);
    $('attente').hidden = true; ecrireTrajet(id); boutonDehors(); if (ecran) dire(); cadrerLieu(); if (oeil) viewer._moveCamera(...oeil, true); vueSituee = ''; legender();
  } catch (e) { console.error(e); $('attente').textContent = "La foreuse n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}
// ------------------------------------------------------------------ tous les mécanismes
const PRECISION = { 'lp12-4845': "Elle n'a qu'un mât : la glissière foncée. Le bras rouge qui le porte est replié juste à côté." };
/** Leçon d'un mécanisme de la foreuse : même fonction et, au besoin, mêmes options. */
function leconDe(id, m) {
  const l = LECONS.filter((x) => x.f === m[1]), sur = l.filter((x) => x.sur.some(([d]) => d === id));
  return sur.find((x) => ['type', 'sorte', 'entr', 'sortie'].every((k) => x.o?.[k] === m[2]?.[k])) || sur[0] || l[0];
}
async function montrerTous(id, garder = false) {
  const moi = ++numero, vue = ENSEMBLES[id]; $('carte').hidden = true; choisi = -1; envergure = 0; tous = true; clos = false; isole = false; pleine = false;
  $('attente').textContent = `Assemblage de la ${FOREUSES[id]} et de ses mécanismes…`; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  if (moi !== numero) return;
  try {
    const memes = lieu?.id === id && lieu.vue === vue;
    if (!memes) await MACHINES[id].preload?.();
    const model = memes ? viewer.model : buildProcedural(MACHINES[id], vue); if (!memes) completer(model, id, MACHINES[id]);
    if (moi !== numero) return;
    devoiler(); if (memes) enlever(model);
    model.root.updateMatrixWorld(true);
    const mat = new Map(); model.root.traverse((o) => { if (o.isMesh && !o.userData.isEdges) { if (!o.userData.garde) mat.set(o, ouvrable(vraie(o))); o.renderOrder = 1; } });
    const sansHuile = new Map(mat);
    // L'huile, l'eau et l'air dans les vrais boyaux.
    const conduits = conduitsDe(model); if (huile) couler(mat, conduits, false);
    const meca = mecanismesDe(id, id).filter((m) => PLACES[id][m[0]] && !PLACES[id][m[0]].reseau && !PLACES[id][m[0]].dedans);
    const ancres = ancrages(model.root, id, meca);
    for (const l of LECONS.filter((x) => /^banc|^bloc/.test(x.id) && !meca.some((m) => leconDe(id, m) === x))) { // bancs de commande que seule leur leçon situe
      const ligne = l.sur.find(([d]) => d === id), pos = ligne && posage(l, ligne); if (!pos || pos.vue !== vue) continue;
      const m = Object.assign([l.nom, ...pos.meca.slice(1)], { trajet: l.trajet, fluide: l.fluide, allure: l.allure, plein: l.plein }), a = ancresDe(model.root, id, l, pos)[0];
      if (a.objets.length) { meca.push(m); ancres.push({ ...a, meca: m, pose: { ...a.pose, cle: /^(Bloc|Tiroir)/ } }); }
    }
    const posees = placerMecanismes(model, id, null, ([n, f, o], garde, place) => { const m = meca.find((q) => q[0] === n); return monter({ nom: n, f, o, plein: m.plein }, false, huile && !!m.trajet, garde, place); }, ancres);
    if (SCHEMAS[id]) posees.unshift(brancher(model, id, LECONS.find((x) => x.f === commande), true));
    if (ELECTRIQUES[id]) posees.unshift(brancher(model, id, LECONS.find((x) => x.f === alimentation), true));
    for (const p of posees) for (const g of p.racines) g.traverse((o) => { o.renderOrder = 2; });
    const oeil = garder && [viewer.camera.position.clone(), viewer.controls.target.clone()];
    if (!memes) viewer.setModel(model);
    flux = [...fluides.values()]; touche = null; horloge = 0.6; attente = 0;
    lieu = { id, vue, tous: true, pres: false, nom: 'tous ses mécanismes', sansHuile, liste: posees.map((p) => ({ nom: p.meca[0], racines: p.racines, traits: p.traits, boyaux: boyauxRelies(conduits, id, leconDe(id, p.meca).id, p.meca[0]), tics: p.suite.map((f) => { const a = huile ? p.meca.allure || 1 : 1; return (t) => f(t * a); }), lecon: leconDe(id, p.meca), absente: /n'est pas dessinée/.test(p.pose.libre) })), habits: mat, avecHuile: mat };
    lieu.complet = { liste: lieu.liste, objets: lieu.liste.flatMap((q) => q.racines), traits: lieu.liste.flatMap((q) => q.traits) }; trier();
    $('attente').hidden = true; boutonDehors(); ecrireTous(); if (oeil) viewer._moveCamera(...oeil, true); else cadrerTous(); legender();
  } catch (e) { console.error(e); $('attente').textContent = "La foreuse n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}
/** Cadre l'ensemble des mécanismes, au plus près : la place de travail autour déborde s'il le faut. */
function cadrerTous() {
  const cam = viewer.camera, dir = new THREE.Vector3(...(viewer.model.view.dir || [1, 0.65, 1.1])).normalize(), pts = [], L = $('scene').clientWidth, H = $('scene').clientHeight;
  for (const g of lieu.objets) { const b = new THREE.Box3().setFromObject(g); for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z)); }
  const cible = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()), droite = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), haut = new THREE.Vector3().crossVectors(dir, droite), tv = Math.tan((cam.fov * Math.PI) / 360), th = tv * (L / H);
  const cote = noms && L >= 620 ? 1 - 350 / L : 0.92, bas = 1 - (2 * (L < 620 ? 70 : 84)) / H, sommet = 1 - 40 / H; let d = 1;
  for (let k = 0; k < 6; k++) { // distance où tout tient, puis recentrage dans la partie libre
    d = 0.5; for (const p of pts) { const q = p.clone().sub(cible), x = q.dot(droite), y = q.dot(haut), z = q.dot(dir); d = Math.max(d, z + Math.abs(x) / (th * cote), z + (y > 0 ? y / (tv * sommet) : -y / (tv * bas))); }
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const q = p.clone().sub(cible), w = d - q.dot(dir), x = q.dot(droite) / w / th, y = q.dot(haut) / w / tv; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    cible.addScaledVector(droite, ((x0 + x1) / 2) * th * d).addScaledVector(haut, ((y0 + y1) / 2 - (sommet - bas) / 2) * tv * d);
  }
  viewer._moveCamera(cible.clone().addScaledVector(dir, d), cible, true);
}
/** Ne garde à l'écran que les mécanismes de la catégorie choisie ; et les boyaux qui y mènent. */
function trier() {
  const { complet: c } = lieu; if (!c.liste.some((q) => q.lecon.famille === categorie)) categorie = '';
  lieu.liste = c.liste.filter((q) => !categorie || q.lecon.famille === categorie); lieu.objets = lieu.liste.flatMap((q) => q.racines); lieu.traits = lieu.liste.flatMap((q) => q.traits);
  for (const g of [...c.objets, ...c.traits]) g.visible = lieu.objets.includes(g) || lieu.traits.includes(g);
  devoiler(); lieu.habits = categorie ? relier(lieu.liste) : lieu.avecHuile; tics = lieu.liste.flatMap((q) => q.tics); choisi = -1; pleine = false;
  vetir(); poser(); percer(); menu();
  $('scene').setAttribute('aria-label', `${FOREUSES[lieu.id]} entière, ${translucide ? 'translucide' : 'ouverte en coupe'}, avec ${categorie ? `« ${categorie} » : ` : 'ses '}${lieu.liste.length} mécanismes animés, en 3D`);
}
const ELECTRICITE = FAMILLES[0][0];
/** Montre une catégorie de mécanismes sur la foreuse, ou toutes. */
function ouvrirCategorie(nom) {
  categorie = nom; const id = lieu?.id || foreuse || 'stm-1500';
  if (tous && lieu?.tous && lieu.id === id && $('attente').hidden) { fermerCarte(); trier(); boutonDehors(); ecrireTous(); cadrerTous(); legender(); } else ouvrirTous(id);
}
/** Ouvre la vue d'ensemble d'une foreuse. */
function ouvrirTous(id) {
  foreuse = id; $('foreuse').value = id; tous = true; menu(); $('lecon').scrollTop = 0; if (innerWidth <= 1080) scrollTo({ top: 0 });
  $('lecon').replaceChildren(el('h2', FOREUSES[id]), el('p', 'Tous ses mécanismes bougent en même temps, chacun à sa place.', { className: 'role' }));
  boutonDehors(); montrerTous(id);
}
const compte = (q) => (q.boyaux.length ? `${q.boyaux.length} boyau${q.boyaux.length > 1 ? 'x reliés' : ' relié'}` : 'ses boyaux ne sont pas dans le modèle 3D');
function ecrireTous() {
  const n = lieu.liste.length, noms = [...new Set(lieu.liste.map((q) => q.lecon.famille))], bouton = (q) => el('li', '', {}, el('button', '', { onclick: () => ouvrir(q.lecon) }, el('b', String(lieu.liste.indexOf(q) + 1)), el('span', '', {}, q.nom, ...(q.absente ? [el('small', 'pièce absente du modèle 3D, placé tout près')] : []), ...(q.lecon.trajet ? [el('small', compte(q))] : []))));
  $('lecon').replaceChildren(el('h2', categorie || FOREUSES[lieu.id]), el('p', `${categorie ? `${FOREUSES[lieu.id]} : ${n > 1 ? `${n} mécanismes de cette catégorie bougent, chacun à sa place` : 'un mécanisme de cette catégorie bouge à sa place'}. Les autres sont cachés.` : `Ses ${n} mécanismes bougent en même temps, chacun à sa place.`} Touche la foreuse : le mécanisme sous ton doigt, ou le plus proche, se montre seul et s'explique.`, { className: 'role' }), ...(PRECISION[lieu.id] && !categorie ? [el('p', PRECISION[lieu.id])] : []),
    ...(huile ? [el('div', '', { className: 'huiles' }, ...[...(categorie === ELECTRICITE ? [] : [['#e0261d', 'huile sous pression'], ['#2368d8', 'retour ou aspiration'], ['#35a7e8', 'eau']]), ...(!categorie || categorie === ELECTRICITE ? [['#ffd23a', '600 V']] : [])].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', '', {}, i, t); }))] : []),
    ...FAMILLES.map(([f]) => f).filter((f) => noms.includes(f)).flatMap((f) => [...(categorie ? [] : [el('h3', '', { className: 'cat' }, el('span', f), el('button', 'Voir seule', { ariaLabel: `Voir seulement : ${f}`, onclick: () => { ouvrirCategorie(f); if (innerWidth <= 1080) document.querySelector('main').scrollIntoView({ block: 'start' }); } }))]), el('ol', '', { className: 'liste' }, ...lieu.liste.filter((q) => q.lecon.famille === f).map(bouton))]),
    ...(categorie ? [el('p', '', {}, el('button', 'Voir toutes les catégories', { className: 'plein', onclick: () => ouvrirCategorie('') }))] : []));
}
/** Retire de la foreuse affichée le mécanisme de la leçon d'avant. */
function enlever({ root, refs }) {
  const vieux = new Set([...(lieu.complet || lieu).objets, ...(lieu.complet || lieu).traits]);
  root.userData.parts = root.userData.parts.filter((p) => !vieux.has(p));
  for (const [ref, l] of [...refs]) { const q = l.filter((o) => !vieux.has(o)); if (q.length) refs.set(ref, q); else refs.delete(ref); }
  Object.assign(viewer, { hoverKey: null, hoverObjs: [] }); viewer.setSelected(null); viewer.restoreBaseMaterials();
  for (const o of vieux) { root.remove(o); disposeObject(o); }
}
/** Près : le mécanisme et ce qui l'entoure ; sinon toute la foreuse. */
function cadrerLieu() {
  if (!lieu.tous) lieu.objets.forEach((g, i) => { g.visible = !i; }); viewer.invalidate(); // un seul exemplaire : les autres passeraient devant
  if (lieu.tous) { cadrerTous(); return; }
  const { cadres, regards } = lieu.objets[0].userData, vise = cadres && (etapeDe()[5] || 'tout');
  if (cadres) { viewer.frame({ box: cadres[vise], dir: regards[vise].toArray() }); return; }
  const c = cadreDe(etapeDe(), lieu.objets[0].userData.parts, lieu.objets[0].userData.axes); if (c) { viewer.frame({ box: c.box, dir: c.dir || lieu.regard.toArray() }); return; } // l'étape se regarde de près
  const banc = /^banc|^bloc/.test(lecon.id), b = new THREE.Box3();
  if (banc) lieu.objets[0].traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.flux && !o.userData.dense) b.expandByObject(o); }); // le bloc seul : ses filets d'huile continuent dans les vrais boyaux
  if (b.isEmpty()) b.setFromObject(lieu.objets[0]);
  const t = b.getSize(new THREE.Vector3()), debout = t.y > Math.max(t.x, t.z); b.expandByVector(t.multiplyScalar(banc && !debout ? -0.22 : -0.08)); viewer.frame({ box: b, dir: lieu.regard.toArray() });
}
let vueSituee = ''; // caméra du dernier repérage sur la machine : rien à refaire tant qu'elle ne bouge pas

// ------------------------------------------------------------------ horloge
const etapeDe = (n = pas) => (lecon.variantes || (lecon.variante ? [{ pas: 0, ...lecon.variante }] : [])).find((v) => v.pas === n && v.sur.includes(lieu?.id ?? seule))?.etape || lecon.etapes[n]; // la construction change d'une foreuse à l'autre
const etape = () => (mode === 'lecons' && !tous ? etapeDe() : null);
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
  for (const m of flux) m.emissiveMap.offset.x -= dt * vitesse * 0.4;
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
const encres = Array.from({ length: 120 }, (_, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((i + 1) / 255, 0, 0, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide, toneMapped: false }));
let mailles = [], pieces = [];
const ancres = new Map(); // pièce : { x, y, vx, vy, vu }
let reperes = []; // [{ piece, texte, chip, trait, point }]
function preparerCalque() {
  const parts = lieu && lieu.objets[0].userData.parts; mailles = [];
  pieces = parts ? [...new Set(parts.map((p) => p.userData.partRef))] : [...viewer.model.refs.keys()];
  pieces.forEach((p, i) => { for (const o of parts ? parts.filter((q) => q.userData.partRef === p) : viewer.resolve([p])) o.traverse((m) => { if (m.isMesh && !m.userData.isEdges) mailles.push([m, encres[i]]); }); });
}
/** Foreuse entière : le milieu de chaque mécanisme, même minuscule. */
function situerLieu() {
  lieu.liste.forEach((q, i) => {
    q.centre ||= new THREE.Box3().setFromObject(q.racines[0]).getCenter(new THREE.Vector3());
    const c = q.centre.clone().project(viewer.camera), a = ancres.get(`#${i}`) || {}; ancres.set(`#${i}`, a);
    a.vu = Math.abs(c.x) < 1 && Math.abs(c.y) < 1; a.vx = ((c.x + 1) / 2) * $('scene').clientWidth; a.vy = ((1 - c.y) / 2) * $('scene').clientHeight; if (a.x == null) { a.x = a.vx; a.y = a.vy; }
  });
}
function situer() {
  if (!reperes.length) return;
  if (lieu?.tous) { const v = viewer.camera.matrixWorld.elements.map((x) => x.toFixed(3)).join() + $('scene').clientWidth; if (v !== vueSituee) { vueSituee = v; situerLieu(); } return; }
  if (lecon.schema && mode === 'lecons') { // composants trop petits pour l'image cachée : le milieu de chacun
    for (const { piece: n } of reperes) {
      const a = ancres.get(n) || {}, o = lieu ? lieu.objets[0].userData.parts.find((q) => q.userData.partRef === n) : viewer.model.refs.get(n)?.[0]; ancres.set(n, a); if (!o) { a.vu = false; continue; }
      const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(viewer.camera); a.vu = Math.abs(c.x) < 1 && Math.abs(c.y) < 1; a.vx = ((c.x + 1) / 2) * $('scene').clientWidth; a.vy = ((1 - c.y) / 2) * $('scene').clientHeight; if (a.x == null) { a.x = a.vx; a.y = a.vy; }
    }
    return;
  }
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
  if (pleine) { $('ici').hidden = false; $('ici').textContent = `${FOREUSES[lieu.id]} : la foreuse 3D`; $('reperes').replaceChildren(); $('traits').replaceChildren(); ancres.clear(); reperes = []; return; }
  $('ici').hidden = !lieu || lieu.tous || !$('carte').hidden; $('ici').textContent = lieu ? `${foreuse && foreuse !== lieu.id ? `Pas repéré sur la ${FOREUSES[foreuse]}. ` : ''}${FOREUSES[lieu.id]} : ${lieu.nom}` : '';
  if (lieu?.tous) { if (noms) lieu.liste.forEach((q, i) => (choisi < 0 || choisi === i) && l.push([`#${i}`, q.nom, i + 1])); } else if (viewer.model && mode === 'lecons') {
    if (!clos) (etape()?.[3] || []).forEach(([debut, texte], i) => {
      let p = pieces.find((k) => k.startsWith(debut) && !l.some(([q]) => q === k)) || pieces.find((k) => (k.startsWith(debut) || k.includes(debut)) && (!lieu || !l.some(([q]) => q === k))), t = texte; // jamais deux repères sur la même pièce
      if (!p && debut.includes(' : ')) { const [tete, reste] = debut.split(' : '); p = pieces.find((k) => k.includes(` : ${reste}`)); if (p && t === tete) t = p.split(' : ')[0]; } // la même pièce, sous le nom qu'elle a sur cette foreuse
      for (const ou of ['etape', 'carte']) { const li = $(ou)?.querySelectorAll('ol li')[i]; if (li) li.hidden = !!lieu && !p; }
      if (p || !lieu) l.push([p, t, i + 1]);
    }); // sur la foreuse, les vérins et boyaux de démonstration ne sont pas montrés
    if (touche && !l.some(([p]) => p === touche)) l.push([touche, touche]);
  }
  $('reperes').replaceChildren(); $('traits').replaceChildren(); ancres.clear();
  const points = $('reperes').classList.contains('points');
  reperes = l.map(([piece, texte, n], i) => { const chip = el('span', points ? String(n || i + 1) : texte), trait = document.createElementNS(NS, 'line'), point = document.createElementNS(NS, 'circle'); point.setAttribute('r', 4.5); if (!piece.startsWith('#')) chip.onclick = () => { if (touche !== piece) toucher([piece]); }; else chip.onclick = () => toucher([piece.slice(1)]); $('reperes').append(chip); $('traits').append(trait, point); return { piece, texte, chip, trait, point }; });
  if (points && touche && reperes.length) { const d = reperes.at(-1); if (d.piece === touche) { d.chip.textContent = d.texte; d.chip.className = 'nom'; d.chip.style.cssText = 'width:max-content;height:auto;border-radius:5px;padding:2px 8px'; } }
  if (viewer.model) { vueSituee = ''; viewer.camera.updateMatrixWorld(); situer(); placer(); }
}
let placeA = 0; // instant du dernier placement
function placer() {
  const L = $('scene').clientWidth, H = $('scene').clientHeight, points = L < 620 || (ecran && H < 500);
  if (points !== $('reperes').classList.contains('points')) { $('reperes').classList.toggle('points', points); document.body.classList.toggle('large', !points); legender(); return; }
  const ici = performance.now(), dt = (ici - placeA) / 1000, suit = dt > 0.2 || viewer.tweens.some((t) => t.kind === 'camera') ? 1 : 1 - Math.exp(-dt / 0.08); placeA = ici; // le point suit sa pièce au même pas sur un appareil lent ou rapide
  const cotes = [[], []];
  for (const r of reperes) {
    const a = ancres.get(r.piece), vu = !!a?.vu; r.chip.hidden = !vu; r.trait.style.display = r.point.style.display = vu && !points ? '' : 'none';
    if (!vu) continue;
    a.x += (a.vx - a.x) * suit; a.y += (a.vy - a.y) * suit;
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
  const fam = [el('button', 'Tous en même temps', { className: 'tout', onclick: () => ouvrirCategorie('') })], opt = [el('option', 'Tous ensemble', { value: '' })], cat = [el('option', 'Toutes les catégories', { value: '' })];
  if (tous && !categorie) fam[0].setAttribute('aria-current', 'true');
  for (const [nom, l] of FAMILLES) {
    const q = l.filter(surForeuse); cat.push(el('option', q.length ? nom : `${nom} (aucun ici)`, { value: nom, disabled: !q.length })); if (!q.length) continue;
    const t = el('button', nom, { className: 'famille', title: `Voir cette catégorie sur la foreuse`, onclick: () => ouvrirCategorie(nom) }); if (tous && categorie === nom) t.setAttribute('aria-current', 'true');
    fam.push(t, ...q.map((x) => { const b = el('button', x.nom, { onclick: () => ouvrir(x) }); if (x === lecon && !tous) b.setAttribute('aria-current', 'true'); return b; }));
    // Une catégorie choisie ne laisse que ses mécanismes dans le second menu.
    const o = q.map((x) => el('option', x.nom, { value: x.id })); if (categorie === nom) opt.push(...o); else if (!categorie) opt.push(el('optgroup', '', { label: nom }, ...o));
  }
  $('familles').replaceChildren(...fam); $('categorie').replaceChildren(...cat); $('categorie').value = categorie; $('choix').replaceChildren(...opt); $('choix').value = tous ? '' : lecon.id;
}
function ouvrir(l, dehors = false) {
  if (l.famille !== categorie) categorie = ''; // on revient à la catégorie d'où l'on vient, sinon à toutes
  lecon = l; pas = 0; clos = dehors; tous = false;
  menu(); ecrire(); $('familles').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  $('lecon').scrollTop = 0; if (innerWidth <= 1080) scrollTo({ top: 0 });
  // Le mécanisme s'ouvre dans sa foreuse ; de l'un à l'autre, on reste sur la même quand elle le porte aussi.
  const suite = !dehors && !isole && ligneOu();
  if (suite) situerSurMachine(suite); else montrer(l, clos);
}
function allerA(n) { if (pleine) { pleine = false; habiller(); boutonDehors(); } pas = n; touche = null; $('carte').hidden = true; cerner(); ecrireEtape(); if (clos) { clos = false; boutonDehors(); montrer(lecon, false); } else { rembobiner(); if (electrique(lecon) || lecon.etapes.some((e, i) => etapeDe(i)[5])) { if (lieu) cadrerLieu(); else cadrer(); } } }
function ecrireEtape() {
  const lc = lecon.schema && $('composants'); if (lc && lc.title !== (lieu?.id ?? seule)) lc.replaceWith(listeComposants());
  const [titre, texte, , rep] = etapeDe(), n = lecon.etapes.length;
  $('etape').replaceChildren(el('small', `Étape ${pas + 1} sur ${n}`), el('h3', titre), el('p', texte),
    el('ol', '', {}, ...rep.map(([, t], i) => el('li', '', {}, el('b', String(i + 1)), t))),
    el('div', '', { className: 'pas' }, el('button', 'Précédente', { disabled: !pas, onclick: () => allerA(pas - 1) }), el('button', pas < n - 1 ? 'Étape suivante' : 'Revoir du début', { className: 'plein', onclick: () => allerA((pas + 1) % n) })));
  if (ecran && $('attente').hidden) dire();
}
/** Plein écran : l'étape s'explique dans la carte, puisque la leçon est cachée. */
function dire() {
  const [titre, texte, , rep] = etapeDe(), n = lecon.etapes.length;
  carte(titre, texte, [...(pas ? [['Précédente', () => allerA(pas - 1)]] : []), [pas < n - 1 ? 'Étape suivante' : 'Revoir du début', () => allerA((pas + 1) % n), true]]);
  $('carte').querySelector('h3').before(el('small', `${lecon.nom}, étape ${pas + 1} sur ${n}`));
  $('carte').querySelector('.pas').before(el('ol', '', {}, ...rep.map(([, t], i) => el('li', '', {}, el('b', String(i + 1)), t))));
}
/** Ligne que montre le bouton « Sur la foreuse » : la foreuse choisie dans le menu, sinon la première qui a une place. */
const ligneOu = () => { const l = lecon.sur.filter((x) => posage(lecon, x)); if (lecon.oSur?.[foreuse] && !l.some(([d]) => d === foreuse)) return undefined; /* sa propre construction, montrée seule */ return l.find(([d]) => d === foreuse) || l.find(([d]) => d === lieu?.id) || l[0]; };
function boutonDehors() {
  document.body.classList.toggle('ensemble', tous && mode === 'lecons');
  $('ecran').hidden = mode === 'quiz'; $('dire').hidden = !ecran || tous || mode === 'quiz';
  $('retour').hidden = $('pres').hidden = !lieu || tous; $('pres').textContent = categorie ? 'Toute la catégorie' : 'Tous les mécanismes'; $('ou').hidden = !!lieu || tous || mode === 'quiz' || !ligneOu();
  $('huile').hidden = pleine || mode === 'quiz' || (!tous && !lecon.trajet) || clos; $('huile').textContent = huile ? 'Voir les pièces' : `Voir ${tous ? "l'huile" : lecon.fluide}`;
  $('voile').hidden = pleine || mode === 'quiz' || (!lieu && (clos || !lecon.f.ecorche)); $('voile').textContent = translucide ? 'En coupe' : 'Translucide'; $('voile').setAttribute('aria-label', `Voir ${lieu ? 'la foreuse' : 'le mécanisme'} ${translucide ? 'en vraies couleurs, ' + (lieu ? 'ouverte' : 'ouvert') + ' en coupe' : 'translucide'}`);
  $('pleine').hidden = !lieu || mode === 'quiz'; appuye($('pleine'), pleine); $('pleine').textContent = pleine ? 'Voir les mécanismes' : 'Voir la foreuse 3D';
  $('noms').hidden = pleine || !tous || mode === 'quiz'; appuye($('noms'), noms);
  $('dehors').hidden = mode === 'quiz' || !lecon.dehors || !!lieu || tous; appuye($('dehors'), clos); $('dehors').textContent = clos ? "Voir l'intérieur" : 'Vu de dehors';
}
/** Tous les composants du schéma de la foreuse montrée ; en toucher un le montre et l'explique. */
function listeComposants() {
  const id = lieu?.id ?? seule ?? ligneOu()[0], l = composants(id), li = (q) => el('li', '', {}, el('button', '', { onclick: () => { const n = piece(q.rep, q.nom); if (lieu?.tous || clos) return; if (lieu ? lieu.objets[0].userData.parts.some((o) => o.userData.partRef === n) : viewer.model?.refs.has(n)) { touche = null; toucher([n]); } else carte(n, `${q.role} Cette pièce n'est pas dessinée sur le modèle 3D ; « Voir seul » la montre.`, [['Fermer', fermerCarte, true]]); if (innerWidth <= 1080) document.querySelector('main').scrollIntoView({ block: 'start' }); } }, el('b', q.rep), el('span', '', {}, q.nom, el('small', q.role))));
  return el('details', '', { id: 'composants', open: $('composants')?.open ?? false, title: id }, el('summary', `Les ${l.length} composants : ${FOREUSES[id]}`), ...[['coffret', 'Dans le coffret'], ['porte', 'Sur la porte'], ['foreuse', 'Sur la foreuse']].flatMap(([ou, t]) => [el('h4', t), el('ul', '', { className: 'liste compo' }, ...l.filter((q) => q.ou.startsWith(ou)).map(li))]));
}
/** Foreuse dont la leçon montre la construction, avant même que la 3D ait changé. */
const celle = () => { const s = lecon.sur.map(([d]) => d); return (!isole && ligneOu()?.[0]) || [foreuse, lieu?.id, seule].find((d) => d && s.includes(d)) || s[0]; };
/** Chemin du fluide, tel qu'il est sur cette foreuse. */
function ecrireTrajet(id) { $('trajet')?.replaceChildren(...(lecon.trajetSur?.[id] || lecon.trajet || []).map((s) => el('li', s))); }
function ecrire() {
  const l = lecon, ici = foreuse ? [...l.sur].sort((a, b) => (b[0] === foreuse) - (a[0] === foreuse)) : l.sur;
  $('lecon').replaceChildren(
    el('h2', l.nom), el('p', l.role, { className: 'role' }), el('section', '', { id: 'etape' }),
    ...(l.trajet && (l.fluide === "l'huile" || l.id === 'triplex') ? [el('div', '', { className: 'huiles' }, ...[['#e0261d', 'huile sous pression'], ['#2368d8', 'retour ou aspiration'], ...(/^(banc|bloc|pompe|equilibrage|distributeur|verin|filtre|radial)/.test(l.id) ? [['#d99a24', 'sans pression, ou enfermée']] : l.id === 'hydrostatique' ? [['#d99a24', 'huile de gavage, à basse pression']] : []), ...(l.id === 'banc-ls' ? [['#8fcf5a', 'signal de charge (LS)']] : [])].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', '', {}, i, t); }))] : []),
    ...(l.schema ? [el('div', '', { className: 'huiles' }, ...[...Object.values(CIRCUITS), [COULEURS.phases[1], 'Trois phases'], ['#56606b', 'Hors tension']].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', '', {}, i, t); })), el('p', 'Couleurs du dessin : elles ne sont pas celles des vrais fils.', { className: 'note' }), listeComposants()] : []),
    ...(l.courant ? [el('div', '', { className: 'huiles' }, ...[...COULEURS.phases.map((c, i) => [c, `phase ${i + 1}`]), [COULEURS.terre, 'terre'], ['#ff7ab8', 'commande, 120 V'], ['#f2f4f6', 'contrôle de terre'], ['#4a525b', 'hors tension']].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', '', {}, i, t); })), el('p', 'Couleurs du dessin : elles ne sont pas celles des vrais fils.', { className: 'note' }), el('h3', 'Le trajet du courant'), el('ol', '', { className: 'trajet' }, ...l.courant.map((s) => el('li', s)))] : []),
    ...(l.trajet ? [el('h3', `Le trajet de ${l.fluide}`), el('ol', '', { className: 'trajet', id: 'trajet' })] : []),
    el('h3', 'Le reconnaître de dehors'), el('ul', '', {}, ...l.signes.map((s) => el('li', s))),
    ...(l.confondre ? [el('p', '', {}, el('b', 'Ne pas confondre. '), l.confondre)] : []),
    el('h3', 'Sur les foreuses'),
    el('dl', '', {}, ...ici.map((ligne) => { const [d, quoi, st, feuille, plus] = ligne; return el('div', '', {},
      el('dt', '', {}, FOREUSES[d], el('span', STATUTS[st][0], { className: `statut ${st}`, title: STATUTS[st][1] })),
      el('dd', '', {}, `${quoi}. `, ...(plus ? [el('small', plus)] : []),
        ...(feuille || posage(l, ligne) ? [el('div', '', { className: 'ou' }, ...(posage(l, ligne) ? [el('button', 'Voir animé sur la foreuse', { onclick: () => { isole = false; situerSurMachine(ligne); if (innerWidth <= 1080) document.querySelector('main').scrollIntoView({ block: 'start' }); } })] : []), ...(feuille ? [lien('Feuille du manuel', `${SITE}${d}.${RECUEILS[`${d}.${feuille}`] || feuille}`)] : []))] : []))); })),
    el('p', 'Confirmé : nommé par le manuel ou le fabricant, ou visible sur une photo. Probable : déduit de la construction. À vérifier : supposé, une plaque ou une photo trancherait.', { className: 'note' }),
    el('h3', 'Avant d\'y toucher'), el('p', l.securite, { className: 'danger' }),
    ...(l.sources.length ? [el('h3', 'Sources'), el('ul', '', {}, ...l.sources.map(([t, u]) => el('li', '', {}, lien(t, u))))] : []),
  );
  ecrireTrajet(celle()); ecrireEtape(); boutonDehors();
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
  if (m === 'quiz') nouveauQuiz(); else if (l) ouvrir(l); else ouvrirTous(foreuse || 'stm-1500');
}

// ------------------------------------------------------------------ commandes
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { if (b.dataset.mode !== mode) changer(b.dataset.mode); };
$('foreuse').append(el('option', 'Toutes', { value: '' }), ...Object.entries(FOREUSES).map(([id, n]) => el('option', n, { value: id })));
$('foreuse').onchange = (e) => { foreuse = e.target.value; if (tous) { if (foreuse) ouvrirTous(foreuse); else menu(); return; } ouvrir(surForeuse(lecon) ? lecon : LECONS.find(surForeuse)); };
$('choix').onchange = (e) => { const l = LECONS.find((x) => x.id === e.target.value); if (l) ouvrir(l); else ouvrirCategorie(categorie); };
$('categorie').onchange = (e) => ouvrirCategorie(e.target.value);
$('jouer').onclick = () => jouer(!joue);
$('dehors').onclick = () => { clos = !clos; boutonDehors(); montrer(lecon, clos); };
$('huile').onclick = () => { huile = !huile; pleine = false; boutonDehors(); if (tous) montrerTous(lieu.id, true); else if (lieu) situerSurMachine(lieu.ligne, true); else montrer(lecon, false, true); };
$('voile').onclick = () => { translucide = !translucide; if (pleine) pleine = false; habiller(); viewer.invalidate(); boutonDehors(); };
$('pleine').onclick = () => { pleine = !pleine; $('carte').hidden = true; touche = null; choisi = -1; cerner(); habiller(); boutonDehors(); if (pleine) cadrerPleine(); else cadrerLieu(); };
/** Foreuse entière : on garde l'angle de vue et on s'approche, au lieu de repartir de loin. */
function cadrerPleine() { if (lieu.tous) return; const b = new THREE.Box3(); viewer.model.root.traverse((o) => { if (o.isMesh && !lieu.objets.some((g) => { let q = o; while (q) { if (q === g) return true; q = q.parent; } return false; })) b.expandByObject(o); }); viewer.frame({ box: b, dir: viewer.model.view.dir || [1, 0.5, 1.2] }); }
$('dire').onclick = () => { if (pleine || clos) allerA(pas); else { touche = null; cerner(); dire(); legender(); } };
// Plein écran : la scène couvre la page, et la page couvre l'écran quand l'appareil le permet.
let hauteurPage = 0, bascule = 0, cote = Math.min(1, $('scene').clientWidth / $('scene').clientHeight);
function pleinEcran(oui) {
  if (ecran === oui) return;
  if (oui) hauteurPage = scrollY;
  ecran = oui; bascule = performance.now(); document.body.classList.toggle('ecran', oui); appuye($('ecran'), oui); $('ecran').ariaLabel = oui ? 'Quitter le plein écran' : null; $('ecran').textContent = oui ? 'Quitter' : 'Plein écran';
  boutonDehors(); if (!tous && !pleine && !clos) { if (oui) dire(); else fermerCarte(); }
  if (oui) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); // refusé dans certaines applis : la 3D remplit alors la page
  else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); scrollTo({ top: hauteurPage }); }
}
$('ecran').onclick = () => pleinEcran(!ecran);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pleinEcran(false); });
/** La scène change de forme : on garde le même point de vue, et la même largeur de machine à l'écran. */
new ResizeObserver(() => {
  const n = Math.min(1, $('scene').clientWidth / ($('scene').clientHeight || 1)); if (!n || n === cote) return;
  const f = cote / n; cote = n; if (!viewer.model || !$('attente').hidden) return;
  if (!tous && (ecran || performance.now() - bascule < 1500)) { $('recadrer').click(); return; }
  const cible = viewer.controls.target; viewer.camera.position.sub(cible).multiplyScalar(f).add(cible); viewer.invalidate();
}).observe($('scene'));
$('recadrer').onclick = () => { if (pleine && !lieu.tous) cadrerPleine(); else if (lieu) cadrerLieu(); else cadrer(); };
$('ou').onclick = () => { isole = false; situerSurMachine(ligneOu()); };
$('retour').onclick = () => { isole = true; clos = false; montrer(lecon, false); };
$('noms').onclick = () => { noms = !noms; boutonDehors(); if (lieu?.tous) { cadrerTous(); legender(); } };
$('pres').onclick = () => ouvrirTous(lieu.id);
$('vitesse').oninput = (e) => { vitesse = +e.target.value; if (!joue) jouer(true); };
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (ecran && $('carte').hidden) pleinEcran(false); else fermerCarte(); });
document.body.classList.toggle('large', $('scene').clientWidth >= 620); $('reperes').classList.toggle('points', $('scene').clientWidth < 620);
window.essai = { capsules: () => rayons(), toucher, foreuse: (id) => { foreuse = id; }, carte: () => ($('carte').hidden ? null : $('carte').innerText), ouvrirTous, tous: () => tous, posage, cadrerLieu, situerSurMachine, place, lieu: () => lieu, viewer, cadrer, LECONS, ouvrir, allerA, jouer, avancer, ancres, voir: () => reperes.map((r) => [r.piece, r.texte, !!ancres.get(r.piece)?.vu]), pret: () => $('attente').hidden, situer, changer, quiz: () => quiz };
ouvrirTous(foreuse);
