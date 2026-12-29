// Page d'un artefact 3D : une foreuse du catalogue, seule, avec la visionneuse et le modèle du site.
// « virtual:foreuse » est écrit par scripts/build-artefacts-3d.mjs : modèle, usure de sa vue d'ensemble, noms des pièces.
import * as THREE from 'three';
import { builders, refonte, fiche, noms, autres } from 'virtual:foreuse';
import { Viewer } from '../src/viewer/Viewer.js';
import { buildProcedural } from '../src/viewer/assembly.js';
import { usureCubex } from '../src/viewer/usure.js';
import { lireSystemes, abscisse, matiereFlux, fluideDe, ESTOMPE } from './systemes.js';
import { mouvement } from './mouvement.js';
import { mecanismesDe } from './meca/complet.js';
import { completer } from './meca/ajouts.js';
import { COULEURS, ELECTRIQUES, placeElectrique, visees } from './meca/electricite.js';
import { CIRCUITS, placeChamp, viseesCommande } from './meca/coffrets.js';
import { SCHEMAS, composants, piece } from './meca/schemas.js';
import { suivre, vitrer } from './meca/outils.js';
import { RAYONS, placerMecanismes, ancrages, table, trouver } from './meca/placer.js';

const $ = (id) => document.getElementById(id);
const appuye = (b, oui) => b.setAttribute('aria-pressed', String(!!oui));
const enfants = (el, liste) => el.replaceChildren(...liste);
const el = (balise, texte, props = {}) => Object.assign(document.createElement(balise), { textContent: texte }, props);

document.querySelector('h1').textContent = fiche.nom;
$('type').textContent = fiche.type;
$('scene').setAttribute('aria-label', `Modèle 3D de la foreuse ${fiche.nom}`);
const nombre = (v) => String(v).replace('.', ',');
const lienVers = (a) => { const e = a.ici ? el('span', a.nom) : el('a', a.nom, { href: a.lien, target: '_blank', rel: 'noopener' }); e.append(el('b', nombre(a.note), { title: 'Réalisme du modèle sur 100' })); return e; };
const types = autres.filter((a) => !a.reelle), reelles = autres.filter((a) => a.reelle);
enfants($('autres').querySelector('nav'), [...(reelles.length ? [el('h2', 'Par modèle')] : []), ...types.map(lienVers), ...(reelles.length ? [el('h2', 'Machines réelles, par numéro'), ...reelles.map(lienVers)] : [])]);
{ // score de réalisme, avec son détail
  const s = $('note').querySelector('summary'), dl = el('dl', '');
  s.append(el('b', `${nombre(fiche.note[4])}/100`), el('span', 'réalisme du modèle'));
  s.setAttribute('aria-label', `Réalisme du modèle : ${nombre(fiche.note[4])} sur 100. Voir le détail.`);
  ['Formes et proportions, sur 30', 'Détails de fabrication, sur 25', 'Matières et saleté, sur 25', 'Assemblage et raccords, sur 20'].forEach((n, i) => dl.append(el('dt', n), el('dd', nombre(fiche.note[i]))));
  $('detail').append(dl, el('p', `Moyenne de deux juges IA qui comparaient des images sans savoir laquelle était la nouvelle, le 25 décembre 2026. ${fiche.reserve || ''}`));
}
$('autres').hidden = autres.length < 2;
{ const haut = document.querySelector('header > div'), dire = () => document.body.style.setProperty('--entete', `${haut.offsetHeight + 26}px`); new ResizeObserver(dire).observe(haut); dire(); }

let vue = fiche.vues[0];
let reglage = null; // 'eclater' ou 'couper' : ce que règle le curseur
let choix = null; // chemin de repères de la pièce choisie
let eclat = 0;
let isolee = false; // seule la pièce choisie est montrée
let mode = 'machine'; // 'machine', 'systemes' ou 'mecanismes'
let systemes = [], systeme = null; // systèmes de la vue affichée ; null : tous
const LISTE = mecanismesDe(fiche.id, fiche.base || fiche.id);
let huile = true; // le fluide se suit, en grains, dans les carters rendus transparents
const vueMecas = fiche.vues.find((v) => v[0] === fiche.systemes) || fiche.vues[0]; // la vue la plus complète, où chaque mécanisme a sa place
let meca = null, seul = false, surFeuille = false; // mécanisme choisi ; seul : hors de la foreuse ; surFeuille : ses vraies pièces
let placees = new Set(); // ceux qui ont une place
let places = []; // mécanismes posés dans la foreuse affichée
let mailles = [], boyaux = []; // maillages de cette foreuse ; ses vrais boyaux, où le fluide circule autour des mécanismes
let anime = false, horloge = 0, vitesse = 1, tics = []; // mouvements du modèle affiché, en fonction de l'horloge

const viewer = new Viewer($('scene'), {
  onSelect: (chemin, { double }) => { choisir(chemin); if (double && chemin) viewer.focusPath(chemin); },
  insets: () => (document.body.classList.contains('cote') ? { top: innerWidth > 800 ? 16 : 130, bottom: 8 } : { top: 64, bottom: 8 }),
});
viewer.setLabels(false);
// Le doigt couvre une vingtaine de pixels et les pièces sont petites : on prend ce qui est dessous, sinon le plus proche autour.
const AUTOUR = [9, 18, 27].flatMap((d) => Array.from({ length: 8 }, (_, i) => [d * Math.cos((i * Math.PI) / 4), d * Math.sin((i * Math.PI) / 4)]));
{ // Mécanismes dans la foreuse : on touche d'abord eux, à travers la machine transparente ; dans le mécanisme choisi, ses pièces.
  const defaut = viewer._pick.bind(viewer), toile = viewer.renderer.domElement;
  const sous = (e) => {
    if (!places.length) return defaut(e);
    const c = viewer.renderer.domElement.getBoundingClientRect(), rayon = viewer.raycaster;
    viewer.pointer.set(((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2);
    rayon.setFromCamera(viewer.pointer, viewer.camera);
    for (const { object } of rayon.intersectObjects(places.flatMap((p) => [...p.racines, ...(p.veille || [])]).filter((o) => o.visible), true)) {
      if (!object.isMesh || object.userData.isEdges) continue;
      let o = object, piece = null;
      while (!o.userData.mecanisme) { if (o.userData.partRef) piece = o; o = o.parent; }
      return meca && o.userData.partRef === meca[0] && piece ? [meca[0], piece.userData.partRef] : [o.userData.partRef];
    }
    return null;
  };
  viewer._pick = (e) => {
    const c = sous(e); if (c || e.pointerType === 'mouse' || e.type === 'pointermove' || e.type === 'dblclick') return c;
    for (const [dx, dy] of AUTOUR) { const autre = sous({ clientX: e.clientX + dx, clientY: e.clientY + dy }); if (autre) return autre; }
    return null;
  };
  // Un doigt tremble : jusqu'à 14 px, c'est encore toucher (la visionneuse s'arrête à 5). Après un zoom à deux doigts, celui qui reste ne tourne pas la vue.
  const doigts = new Map(); let pince = false;
  toile.addEventListener('pointerdown', (e) => { if (e.isPrimary) { doigts.clear(); pince = false; } doigts.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); if (doigts.size > 1) pince = true; doser(e); }, true);
  const lever = (e) => {
    const d = doigts.get(e.pointerId), c = viewer.controls; doigts.delete(e.pointerId); if (!d) return;
    const ecart = Math.hypot(e.clientX - d[0], e.clientY - d[1]);
    if (e.type === 'pointerup' && e.pointerType !== 'mouse' && !pince && ecart > 5 && ecart < 14 && e.timeStamp - d[2] < 700) choisir(viewer._pick(e));
    if (pince && doigts.size) c.enableRotate = c.enablePan = false; else if (!doigts.size) c.enableRotate = c.enablePan = true;
  };
  toile.addEventListener('pointerup', lever, true); toile.addEventListener('pointercancel', lever, true);
}
let envergure = 0; // taille du modèle affiché, mesurée au premier geste
/** Vitesse des gestes : douce au doigt, et d'autant plus qu'on est proche ; à la souris, celle d'avant. */
function doser(e) {
  const c = viewer.controls, doigt = e.pointerType !== 'mouse'; c.dampingFactor = doigt ? 0.22 : 0.09;
  if (!viewer.model) return;
  envergure ||= taille().length();
  const pres = Math.min(1, Math.max(0.35, viewer.camera.position.distanceTo(c.target) / (envergure * 0.7)));
  c.rotateSpeed = doigt ? 0.5 * pres : 1; c.zoomSpeed = doigt ? 0.55 : 1; c.panSpeed = doigt ? 0.7 : 1;
}
window.viewer = viewer;

/** Nom d'une pièce, lu dans la liste de l'assemblage où elle est posée. */
function nomDe(chemin) {
  const ref = chemin.at(-1);
  if (mode === 'mecanismes' && !surFeuille) return ref;
  const parent = chemin.length > 1 ? viewer.resolve(chemin.slice(0, -1))[0] : viewer.model.root;
  return noms[parent?.userData.assemblyId]?.[ref] || `Repère ${ref}`;
}

/** Cache tout sauf la pièce choisie (ou remet tout) ; elle garde alors ses vraies couleurs, sans surbrillance. */
function isoler(oui) {
  viewer.restoreParts();
  isolee = !!oui && !!choix;
  if (isolee) {
    const gardes = new Set(viewer.resolve(choix));
    for (const o of gardes) for (let a = o.parent; a && a !== viewer.model.root.parent; a = a.parent) gardes.add(a);
    const caches = [];
    for (const g of gardes) if (g.userData.isAssembly && !viewer.resolve(choix).includes(g)) caches.push(...g.children.filter((c) => !gardes.has(c)));
    viewer.showParts(caches, false);
    viewer.setSelected(null);
  }
  appuye($('isoler'), isolee);
}

function choisir(chemin) {
  if (places.length && chemin?.length === 1) { viserMecanisme(LISTE.find((m) => m[0] === chemin[0])); return; }
  if (places.length && !chemin?.length) { viserMecanisme(meca, false); return; } // toucher le vide : la vue ne bouge pas
  const dedans = isolee && chemin?.length; // pièce touchée dans l'ensemble isolé : le reste demeure caché
  choix = chemin?.length ? chemin : null;
  if (!dedans) isoler(false);
  viewer.setSelected(choix);
  $('fiche').hidden = !choix;
  $('texte').hidden = $('liste').hidden = $('feuille').hidden = $('place').hidden = $('huile').hidden = $('trajet').hidden = true;
  $('isoler').hidden = !choix || places.length > 0;
  $('fermer').hidden = !choix;
  if (!choix) { $('ouvrir').hidden = true; if (mode === 'systemes') ficheSysteme(); if (mode === 'mecanismes') ficheMecanisme(); }
  if (choix) {
    $('chemin').textContent = choix.slice(0, -1).map((_, i) => nomDe(choix.slice(0, i + 1))).join(' › ');
    $('piece').textContent = nomDe(choix);
    $('ouvrir').hidden = !viewer.isGroup(choix);
    $('ouvrir').textContent = viewer.isExpanded(choix) ? 'Rassembler' : 'Voir ses pièces';
    if (mode === 'machine') contenusDans(choix);
    if (places.length) { $('ouvrir').hidden = true; $('chemin').textContent = `Pièce du mécanisme : ${meca[0]}`; }
    const role = meca?.schema && mode === 'mecanismes' && composants(meca.schema).find((q) => piece(q.rep, q.nom) === choix.at(-1))?.role;
    if (role) { $('texte').hidden = false; $('texte').textContent = role; }
  }
  if (mode === 'machine') for (const b of $('ensembles').children) {
    const oui = choix?.[0] === b.dataset.ref;
    appuye(b, oui);
    if (oui) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

// ------------------------------------------------------------------ systèmes
function ficheSysteme() {
  $('fiche').hidden = false;
  $('chemin').textContent = systeme ? `${systeme.boyaux.length} boyaux et câbles suivis` : 'Tous les systèmes';
  if (systeme && !systeme.boyaux.length) $('chemin').textContent = 'Composants seulement, sans boyau modélisé';
  $('piece').textContent = systeme?.nom || 'Choisissez un système';
  $('texte').hidden = false;
  $('texte').textContent = systeme ? `${systeme.texte} ${/^(rotation|avance|mandrin|tiges|treuil|positionnement|translation|stabilisateurs)$/.test(systeme.id) && systeme.boyaux.length ? "Dans ces boyaux, l'huile change de sens avec la commande." : ''} ${fiche.suppose && systeme.boyaux.length ? "Branchements supposés : il n'y a pas de schéma hydraulique au dossier." : ''}` : "Chaque couleur suit un circuit. Touchez un système pour voir ses boyaux, ses composants et son rôle.";
  const lignes = [];
  const ligne = (couleur, nom, detail, action) => { const li = el('li', ''), b = el('button', '', { onclick: action }), i = el('i', ''); i.style.background = couleur; b.append(i, el('span', nom)); if (detail) b.append(el('small', detail)); li.append(b); lignes.push(li); };
  if (!systeme) for (const s of systemes) ligne(s.couleur, s.nom, '', () => montrerSysteme(s));
  else {
    const vus = new Map();
    for (const h of systeme.boyaux) { const k = `${h.label}|${h.de}|${h.a}`; if (!vus.has(k)) vus.set(k, []); vus.get(k).push(h); }
    for (const hs of vus.values()) { const h = hs[0]; ligne(h.couleur, h.label + (hs.length > 1 ? ` (${hs.length})` : ''), h.de && h.a ? `De : ${h.de}. À : ${h.a}` : '', () => { viewer.focusObjects(hs.map((q) => q.o)); }); }
    const pieces = new Map(); for (const p of systeme.pieces) if (!pieces.has(p.nom)) pieces.set(p.nom, p);
    for (const p of [...pieces.values()].sort((a, b) => a.chemin.length - b.chemin.length).slice(0, 14)) ligne('#dfe6ec', p.nom, '', () => viewer.focusPath(p.chemin));
  }
  $('liste').hidden = false; enfants($('liste'), lignes); $('fiche').scrollTop = 0;
}
const flux = []; // matières animées des boyaux montrés
const nomDans = (chemin, o) => { let a = o.parent; while (a && !a.userData.isAssembly) a = a.parent; return noms[a?.userData.assemblyId]?.[chemin.at(-1)]; };
/** Vrais boyaux de la foreuse, avec leur fluide et la place de leurs deux bouts. */
function lireBoyaux(root) {
  root.updateMatrixWorld(true);
  return lireSystemes(root, nomDans).flatMap((s) => s.boyaux.map((h) => ({ ...h, fluide: fluideDe(s, h) }))).filter((h) => h.fluide).map((h) => {
    const meshes = h.meshes.filter((o) => !o.isInstancedMesh), bouts = meshes.flatMap((o) => { const p = o.geometry.attributes.position; return abscisse(o).morceaux.filter((q) => q.L > 0.12).flatMap((q) => [q.a, q.b].map((i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld))); });
    return { ...h, meshes, bouts };
  }).filter((h) => h.meshes.length);
}
/** Boyaux branchés sur les vraies pièces d'un mécanisme ; tous pour le circuit entier ou la vue d'ensemble. */
function boyauxDe(p) {
  if (!p || p.pose.reseau) return boyaux.filter((h) => !p || !/^(air|eau|graissage)$/.test(h.fluide.cle));
  if (!p.boyaux) {
    const v = new THREE.Vector3(), boites = p.objets.map((o) => { const b = new THREE.Box3().setFromObject(o); return b.expandByScalar(Math.min(0.07, 0.03 + b.getSize(v).length() * 0.04)); });
    const seulement = /^(Tête|Rotation|Joint|Émerillon|Marteau|Surcompresseur|Pompe à eau)/.test(p.meca[0]) ? () => true : (h) => !/^(air|eau)$/.test(h.fluide.cle); // un tuyau d'air qui passe à côté n'est pas à lui
    p.boyaux = boyaux.filter((h) => seulement(h) && h.bouts.some((q) => boites.some((b) => b.containsPoint(q))));
  }
  return p.boyaux;
}
// La LP12 n'a qu'un mât : replié contre son bras, il semblait double en transparence. Il est donc dessiné plus net, dans sa vraie couleur.
const MAT_NET = { 'lp12-4845': '3' }, pieceMat = new Set(), nettes = new Map();
function matNet(o) {
  const h = [].concat(o.material)[0]?.color?.getHex() ?? 0x93a0ac;
  if (!nettes.has(h)) nettes.set(h, new THREE.MeshStandardMaterial({ color: h, roughness: 0.7, transparent: true, opacity: 0.5 }));
  return nettes.get(h);
}
/** Foreuse transparente, sauf les boyaux choisis (pâles si leger), où des bandes avancent dans le sens du fluide. */
function couler(liste, leger = false) {
  const mat = new Map(mailles.map((o) => [o, pieceMat.has(o) ? matNet(o) : RAYONS])), par = new Map(), periode = Math.max(0.12, taille().length() * 0.035);
  flux.length = 0;
  for (const h of liste) { const k = h.fluide.couleur + h.fluide.inverse; if (!par.has(k)) { const m = matiereFlux(h.fluide.couleur, h.fluide.inverse, periode); if (leger) Object.assign(m, { transparent: true, opacity: 0.38, depthWrite: false }); par.set(k, m); flux.push(m); } for (const o of h.meshes) mat.set(o, par.get(k)); }
  viewer.setBaseMaterials(mat);
}
function montrerSysteme(s) {
  systeme = s;
  const mat = new Map(), vifs = new Set(), taille_ = taille().length(), periode = Math.max(0.12, taille_ * 0.035), parCouleur = new Map();
  flux.length = 0;
  for (const q of s ? [s] : systemes) {
    for (const p of s ? q.pieces : []) for (const r of p.objets) r.traverse((o) => vifs.add(o));
    for (const h of q.boyaux) for (const o of h.meshes) {
      if (o.isInstancedMesh) continue;
      abscisse(o);
      const k = h.couleur + h.inverse; if (!parCouleur.has(k)) { const m = matiereFlux(h.couleur, h.inverse, periode); parCouleur.set(k, m); flux.push(m); }
      mat.set(o, parCouleur.get(k));
    }
  }
  viewer.model.root.traverse((o) => { if (o.isMesh && !o.userData.isEdges && !mat.has(o) && !vifs.has(o)) mat.set(o, ESTOMPE); });
  viewer.setBaseMaterials(mat);
  choisir(null);
  for (const b of $('ensembles').children) { const oui = (s?.id || '') === b.dataset.ref; appuye(b, oui); if (oui) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  if (s) viewer.focusObjects([...s.boyaux.map((h) => h.o), ...(s.boyaux.length ? [] : s.pieces.flatMap((p) => p.objets))]); else viewer.frame();
}

// ------------------------------------------------------------------ mécanismes
const ligneMeca = (m, action) => { const li = el('li', ''), b = el('button', '', { onclick: action }), i = el('i', ''); i.style.background = '#e8b04a'; b.append(i, el('span', m[0])); li.append(b); return li; };
/** Mode Machine : les mécanismes que contient la pièce choisie, ou celui qui la contient. */
function contenusDans(chemin) {
  const root = viewer.model.root, tete = vue !== vueMecas && vueMecas[2] ? vueMecas[2] : null, pieces = viewer.resolve(chemin);
  const dans = (a, b) => { for (let o = a; o; o = o.parent) if (o === b) return true; return false; };
  const liste = ancrages(root, table(fiche), LISTE, tete).filter(({ objets }) => objets.some((o) => pieces.some((p) => dans(o, p) || dans(p, o)))).map((a) => a.meca);
  const elec = LISTE.filter((m) => m.etapes), coffret = elec.length && !tete && ELECTRIQUES[fiche.base || fiche.id].coffret;
  if (coffret && trouver(root, coffret).some((o) => pieces.some((p) => dans(o, p) || dans(p, o)))) liste.unshift(...elec);
  if (!liste.length) return;
  $('texte').hidden = $('liste').hidden = false;
  $('texte').textContent = liste.length > 1 ? 'Ses mécanismes, animés dans la foreuse :' : 'Son mécanisme, animé dans la foreuse :';
  enfants($('liste'), liste.map((m) => ligneMeca(m, () => { meca = m; changer('mecanismes'); })));
}
/** Nom de la vraie pièce qui contient le mécanisme choisi. */
function pieceDe({ objets, pose }) {
  let a = objets[0]?.parent; while (a && !a.userData.isAssembly) a = a.parent;
  return pose.nom || noms[a?.userData.assemblyId]?.[objets[0]?.userData.partRef];
}
function ficheMecanisme() {
  const feuille = meca?.[4] && builders[meca[4]] ? meca[4] : null, pose = places.find((p) => p.meca === meca);
  $('fiche').hidden = $('texte').hidden = false;
  $('fiche').scrollTop = 0;
  if (!meca) {
    $('chemin').textContent = 'Chacun à la place de sa vraie pièce';
    $('piece').textContent = 'Tous les mécanismes';
    $('texte').textContent = `La foreuse est transparente et ses mécanismes bougent à l'intérieur.${boyaux.length ? ' Les bandes claires avancent dans ses vrais boyaux, dans le sens du fluide.' : ''}${MAT_NET[fiche.id] ? " Elle n'a qu'un mât, montré plus net ; à côté, c'est le bras replié qui le porte." : ''} Touchez un mécanisme dans la 3D ou dans la liste pour vous en approcher.`;
    const sans = LISTE.filter((m) => !places.some((p) => p.meca === m));
    enfants($('liste'), [...places.map((p) => ligneMeca(p.meca, () => viserMecanisme(p.meca))), ...sans.map((m) => { const li = ligneMeca(m, () => { meca = m; seul = true; montrer(); }); li.firstChild.append(el('small', 'Montré seul')); return li; })]);
    $('liste').hidden = false;
    return;
  }
  const vraie = pose && pieceDe(pose);
  $('chemin').textContent = surFeuille ? `Pièces de la feuille ${feuille} du manuel` : pose ? (pose.pose.reseau ? 'Vrai réservoir, vrais boyaux et composants de cette foreuse' : pose.pose.libre ? `Schéma de principe, ${pose.pose.libre}` : pose.pose.haut ? "Schéma de principe, relié par un trait à sa pièce" : `Schéma de principe${vraie ? `, à la place de : ${vraie}` : ', à sa place dans la foreuse'}`) : 'Schéma de principe : intérieur simplifié, pas à l\'échelle';
  $('piece').textContent = surFeuille ? noms._titres?.[feuille] || meca[0] : meca[0];
  $('texte').textContent = surFeuille ? "Les vraies pièces de cette foreuse. Touchez Éclater ou Couper pour voir l'intérieur, et une pièce pour lire son nom." : `${meca[3]}${pose?.objets.length && !pose.pose.libre ? ` Le trait blanc entoure ${pose.objets.length > 1 ? 'les vraies pièces' : 'la vraie pièce'}.` : ''}${pose ? branchements(pose) : ''}${pose?.pose.note ? ` ${pose.pose.note}` : ''}`;
  $('feuille').hidden = !feuille;
  $('feuille').textContent = surFeuille ? 'Revenir au mécanisme' : 'Voir les vraies pièces';
  $('place').hidden = surFeuille || (!pose && !placees.has(meca));
  if (meca.trajet && !surFeuille) {
    $('huile').hidden = false;
    $('huile').textContent = huile ? 'Carters pleins' : `Suivre ${meca.fluide}`;
    const cle = (c, t) => { const e = el('span', ''), i = el('i', ''); i.style.background = c; e.append(i, t); return e; }, legende = el('p', ''), ol = el('ol', '');
    if (/huile/.test(meca.fluide) || /^Pompe à eau/.test(meca[0])) legende.append(cle('#e0261d', 'huile sous pression'), cle('#2368d8', 'retour ou aspiration'));
    ol.append(...meca.trajet.map((t) => el('li', t)));
    $('trajet').hidden = false; enfants($('trajet'), [el('h2', `Le trajet de ${meca.fluide}`), legende, ol]);
  }
  if (meca.etapes && !surFeuille) {
    const legende = el('p', ''), ol = (l) => { const o = el('ol', ''); o.append(...l); return o; }, phases = COULEURS.phases.map((c, i) => [c, `phase ${i + 1}`]);
    const cles = meca.schema ? [...phases, ...circuitsDe(meca.schema).map((c) => [CIRCUITS[c][0], CIRCUITS[c][1].replace(/^[A-Z](?=[a-z])/, (l) => l.toLowerCase())])] : [...phases, [COULEURS.terre, 'terre']];
    legende.append(...[...cles, ['#4a525b', 'hors tension']].map(([c, t]) => { const e = el('span', ''), i = el('i', ''); i.style.background = c; e.append(i, t); return e; }));
    $('trajet').hidden = false;
    enfants($('trajet'), [el('h2', 'La démonstration, étape par étape'), Object.assign(ol(meca.etapes.map((e) => { const li = el('li', ''); li.append(el('strong', `${e.titre}. `), e.texte); return li; })), { id: 'etapes' }), legende, el('p', 'Couleurs du dessin : ce ne sont pas celles des vrais fils.'),
      ...(meca.schema ? [listeComposants(meca.schema)] : [el('h2', 'Le trajet du courant'), ol(meca.courant.map((t) => el('li', t)))]), el('h2', 'Sécurité'), el('p', meca.securite)]);
    etape = -1; suivreEtape();
  }
  $('place').textContent = pose ? 'Voir seul, en grand' : 'Voir dans la foreuse';
}
const circuitsDe = (id) => Object.keys(CIRCUITS).filter((c) => SCHEMAS[id].fils.some(([f]) => String(f) === c) || SCHEMAS[id].champ.some((q) => String(q[5]) === c));
/** Tous les composants du schéma électrique ; en toucher un le cerne et dit son rôle. */
function listeComposants(id) {
  const l = composants(id), d = Object.assign(el('details', ''), { id: 'composants' }), dessinee = (n) => viewer.resolve([meca[0], n]).length > 0;
  const li = (q) => { const n = piece(q.rep, q.nom), o = el('li', ''); o.append(dessinee(n) ? el('button', n, { onclick: () => choisir([meca[0], n]) }) : el('span', `${n}. Sa place sur la foreuse reste à trouver ; « Voir seul, en grand » le montre.`)); return o; };
  d.append(el('summary', `Les ${l.length} composants du schéma`), ...[['coffret', 'Dans le coffret'], ['porte', 'Sur la porte'], ['foreuse', 'Sur la foreuse']].flatMap(([ou, t]) => { const u = el('ul', ''); u.append(...l.filter((q) => q.ou.startsWith(ou)).map(li)); return [el('h3', t), u]; }));
  return d;
}
let etape = -1; // étape en cours de la démonstration électrique
function suivreEtape() {
  const l = $('etapes')?.children, t = horloge % (meca?.fin || 1); if (!l || !meca?.etapes) return;
  const n = Math.max(0, meca.etapes.findLastIndex((e) => e.de <= t)); if (n === etape) return;
  etape = n; [...l].forEach((li, i) => (i === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
}
/** Pose l'alimentation ou le circuit de commande, du vrai coffret au vrai moteur : en marche dans la vue d'ensemble, sa démonstration quand on le choisit. */
function brancher(model, m) {
  const base = fiche.base || fiche.id, q = ELECTRIQUES[base], s = SCHEMAS[base], lieu = placeElectrique(model.root, base, trouver), suite = [];
  if (m.schema) lieu.champ = placeChamp(model.root, base, trouver);
  const cm = (x, e) => [-e, 0, e].map((d) => (x + d) / 100), detail = s ? { xe: cm(s.entree, 1), xs: cm(s.sortie, 2) } : null; // vue d'ensemble : le coffret du schéma remplace le coffret simplifié
  const { cadres, regards } = m.schema ? viseesCommande(lieu, base) : visees(lieu), vise = m.schema ? 'coffret' : 'tout';
  const poser = (marche) => {
    const n = monter([m[0], m[1], m.schema ? { id: base, lieu, marche } : { lieu, demarreur: lieu.demarreur, marche, detail: marche ? detail : null }]), r = n.model.root;
    r.traverse((o) => { o.renderOrder = 2; }); suite.push((t) => { if (r.visible) for (const f of n.suite) f(t); });
    Object.assign(r.userData, { partRef: m[0], basePos: new THREE.Vector3(), explode: new THREE.Vector3(), noLabel: true, mecanisme: true });
    model.root.add(r); model.root.userData.parts.push(r); return r;
  };
  const r = poser(false), v = poser(true); model.refs.set(m[0], [r, v]);
  return { meca: m, pose: { nom: m.schema ? 'Coffret électrique' : 'Coffret et moteur électrique' }, racines: [r], veille: [v], traits: [], objets: [q.coffret, m.schema ? null : q.moteur].filter(Boolean).flatMap((c) => trouver(model.root, c).slice(0, 1)), boyaux: [], cadre: cadres[vise], regard: regards[vise].clone().normalize(), suite };
}
/** Ce que montrent les boyaux autour du mécanisme choisi. */
function branchements(p) {
  const n = boyauxDe(p).length;
  if (p.pose.reseau) return ` ${n} boyaux du modèle sont allumés${fiche.suppose ? ', avec des trajets supposés faute de schéma hydraulique' : ''}.`;
  return n ? ` ${n > 1 ? `Les ${n} boyaux allumés sont ceux qui s'y branchent` : "Le boyau allumé est celui qui s'y branche"} sur le modèle.` : '';
}
/** Dans la foreuse : s'approche d'un mécanisme et cerne la vraie pièce qui le contient ; null : tous. */
function viserMecanisme(m, cadrer = true) {
  const p = m && places.find((q) => q.meca === m);
  if (m && !p) { meca = m; seul = true; montrer(); return; }
  meca = m || null; choix = null;
  for (const q of places) for (const o of [...q.racines, ...q.traits]) o.visible = !!(p ? q === p || (p.pose.reseau && HYDRAULIQUE.test(q.meca[0]) && !q.pose.dedans) : !q.veille && !q.pose.dedans && !q.pose.reseau); // les voisins cacheraient celui qu'on regarde
  for (const q of places) for (const o of q.veille || []) o.visible = !p;
  couler(boyauxDe(p), !p); // vue d'ensemble : boyaux pâles, pour laisser voir les mécanismes
  viewer.setSelected(null);
  if (p && !p.pose.libre && !p.pose.reseau) { viewer.selectedObjs = p.objets; viewer._refreshStates(); }
  $('isoler').hidden = $('ouvrir').hidden = $('fermer').hidden = $('liste').hidden = $('feuille').hidden = $('place').hidden = $('huile').hidden = $('trajet').hidden = true;
  marquer();
  ficheMecanisme();
  if (!cadrer) return;
  tourner(false);
  if (!p || p.pose.reseau) { viewer.frame({ box: viewer.model.view.cadre ? ensemble(viewer.model.view.cadre) : null, dir: viewer.model.view.dir }); return; } // machine réelle : aussi le groupe et la console, qui ont leurs mécanismes
  const boite = p.cadre?.clone() || new THREE.Box3().setFromObject(p.racines[0]);
  if (/^Vérin d'avance/.test(m[0])) for (const o of p.objets) boite.expandByObject(o); // toute la course
  viewer.frame({ box: boite.expandByScalar(boite.getSize(new THREE.Vector3()).length() * 0.06), dir: p.regard.toArray() });
}
/** Cadre de la foreuse, élargi à tous ses mécanismes. */
function ensemble({ min, max }) {
  const b = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max)); for (const q of places) if (!q.meca.schema && !q.pose.reseau) b.union(q.cadre || new THREE.Box3().setFromObject(q.racines[0])); return b;
}
const HYDRAULIQUE = /^(Moteur (électrique|diesel) et pompes?|Distributeur|Soupape|Filtre|Accumulateur|Pompe à engrenages)/; // composants du circuit entier
const marquer = () => { for (const b of $('ensembles').children) { const oui = b.dataset.ref === (meca?.[0] || ''); appuye(b, oui); if (oui) b.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
/** Construit un mécanisme animé : P pose une pièce nommée, T enregistre un mouvement ; place : sur la foreuse, sous sa forme ramassée. */
function monter(m, garder = () => true, place = false) {
  const [nom, fonction, options] = m, voir = huile && !!m.trajet, suite = [], groupes = [], b = { [nom]: (api) => {
    fonction({ P: (n, ...o) => { const g = new THREE.Group(); g.add(...o); if (garder(n)) { api.part(n, g, null, { noLabel: true }); groupes.push(g); } return g; }, T: (f) => suite.push(f) }, place ? { ...options, place } : options || {});
    for (const f of suite) f(0.6);
    if (voir) for (const g of groupes) vitrer(g, m.plein);
    return { view: { dir: (typeof fonction.vue === 'function' ? fonction.vue(options) : fonction.vue) || [0.45, 0.5, 1] } };
  } };
  suivre(voir);
  try { return { model: buildProcedural(b, nom), suite }; } finally { suivre(false); }
}

// ------------------------------------------------------------------ animation
let voyage = null; // mouvement de la tête, préparé au premier départ
/** Repère cherché dans une pièce qui enveloppe son sous-assemblage. */
function dansLaPiece(c) { const [p] = viewer.resolve(c.slice(0, 1)); if (c.length < 2 || !p || p.userData.isAssembly) return []; let a = null; p.traverse((o) => { if (!a && o.userData.isAssembly) a = o; }); return a ? a.children.filter((o) => o.userData.partRef === c.at(-1)) : []; }
function animer(oui) {
  anime = !!oui;
  if (anime && mode === 'machine') {
    if (reglage) regler(reglage);
    // chemin de repères ; « @nom » : objet nommé dans la pièce
    const m = fiche.mouvement?.[vue[0]];
    if (!voyage && m) { viewer.explodeAll(0); const trouver = (l) => l.flatMap((c) => { const n = c.at(-1); return n[0] === '@' ? viewer.resolve(c.slice(0, -1)).map((o) => o.getObjectByName(n.slice(1))).filter(Boolean) : viewer.resolve(c).length ? viewer.resolve(c) : dansLaPiece(c); }); voyage = mouvement(viewer.model.root, { mobiles: trouver(m.mobiles), mat: trouver(m.mat), vers: trouver(m.vers), fixes: trouver(m.boyaux || []), embouts: trouver(m.embouts || []), course: m.course }); if (voyage) window.voyage = voyage; }
    if (voyage) tics = [(t) => voyage.regler(t)];
  }
  if (!anime && mode === 'machine' && voyage) { voyage.regler(0); horloge = 0; }
  appuye($('animer'), anime);
  $('animer').textContent = anime ? 'Pause' : 'Animer';
  viewer.invalidate();
}
let avant = 0;
function battre(maintenant) {
  requestAnimationFrame(battre);
  const dt = Math.min(0.06, (maintenant - avant) / 1000); avant = maintenant;
  if (!anime || !viewer.model || document.hidden) return;
  avancer(dt * vitesse);
}
function avancer(dt) {
  if (mode === 'mecanismes' && huile && !surFeuille) dt *= meca?.allure || (meca ? 1 : 0.6); // assez lent pour suivre le fluide
  horloge += dt;
  for (const f of tics) f(horloge);
  if (meca?.etapes) suivreEtape();
  if (mode === 'systemes' || places.length) for (const m of flux) m.emissiveMap.offset.x -= dt * 0.7;
  viewer.invalidate();
}
window.avancer = avancer;
requestAnimationFrame(battre);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

function eclater(t, animate) {
  eclat = t;
  if (vue[2]) viewer.setGroupExplode([vue[2]], t, { animate });
  else viewer.setExplode(t, { animate });
}

function regler(mode) {
  reglage = reglage === mode ? null : mode;
  appuye($('eclater'), reglage === 'eclater');
  appuye($('couper'), reglage === 'couper');
  $('reglage').hidden = !reglage;
  $('axe').hidden = reglage !== 'couper';
  document.querySelector('#reglage label').textContent = reglage === 'couper' ? 'Plan de coupe' : 'Écartement';
  if (reglage === 'couper') {
    // Plan en long, tourné vers l'œil : la moitié du côté de la caméra est retirée.
    const axis = largeur(), oeil = viewer.camera.position[axis] - viewer.controls.target[axis];
    viewer.setSection({ on: true, scope: 'all', axis, pos: 0.5, flip: oeil < 0 });
  } else viewer.setSection({ on: false });
  if (reglage === 'eclater') { eclater(0.6, true); viewer.frame(); } else if (eclat) { eclater(0, true); viewer.frame(); }
  $('curseur').value = reglage === 'eclater' ? 0.6 : 0.5;
}

function taille() { return new THREE.Box3().setFromObject(viewer.model.root).getSize(new THREE.Vector3()); }
/** Axe horizontal le plus court du modèle : le côté de la machine se regarde le long de cet axe. */
function largeur() { const t = taille(); return t.x >= t.z ? 'z' : 'x'; }

let sens = 1, dernier = '';
function regarder(angle) {
  sens = dernier === angle ? -sens : 1; // deuxième toucher : l'autre côté, l'autre bout
  dernier = angle;
  const court = largeur();
  const axe = angle === 'cote' ? court : court === 'z' ? 'x' : 'z';
  const dir = angle === 'dessus' ? [0.001, 1, 0.02] : axe === 'x' ? [sens, 0.12, 0.001] : [0.001, 0.12, sens];
  tourner(false);
  viewer.frame({ dir });
}

function tourner(oui) {
  viewer.controls.autoRotate = oui;
  viewer.controls.autoRotateSpeed = 1.4;
  appuye($('tourner'), oui);
  viewer.invalidate();
}
viewer.controls.addEventListener('start', () => tourner(false));

const puce = (ref, nom, couleur, action) => { const b = el('button', '', { onclick: action }); if (couleur) { const i = el('i', ''); i.style.background = couleur; b.append(i); } b.append(nom); b.dataset.ref = ref; appuye(b, false); return b; };

/** Affiche une vue de la foreuse, un système ou un mécanisme ; l'avis d'attente est peint avant, la construction bloque la page une à quelques secondes. */
async function montrer(v = vue) {
  vue = v;
  $('attente').hidden = false;
  $('attente').textContent = mode === 'mecanismes' && seul && !surFeuille ? 'Assemblage du mécanisme…' : 'Assemblage de la foreuse en 3D…';
  for (const b of document.querySelectorAll('[data-mode]')) appuye(b, b.dataset.mode === mode);
  for (const b of $('vues').children) appuye(b, b.dataset.id === v[0]);
  document.body.classList.toggle('cote', mode !== 'machine');
  $('vues').hidden = mode === 'mecanismes' || fiche.vues.length < 2;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  try {
    await builders.preload?.();
    if (reglage) regler(reglage);
    if (viewer.model) { isoler(false); viewer.setSelected(null); }
    choix = null; eclat = 0; tics = []; voyage = null; systemes = []; horloge = 0; envergure = 0; flux.length = 0; places = []; boyaux = []; mailles = [];
    if (mode === 'mecanismes') {
      if (surFeuille) viewer.setModel(buildProcedural(builders, meca[4]));
      else if (seul) { const { model, suite } = monter(meca); viewer.setModel(model); tics = suite; horloge = 0.6; } else {
        const model = buildProcedural(builders, vueMecas[0]);
        completer(model, fiche.id, builders);
        boyaux = lireBoyaux(model.root);
        model.root.traverse((o) => { if (o.isMesh && !o.userData.garde) mailles.push(o); });
        pieceMat.clear(); if (MAT_NET[fiche.id]) for (const o of trouver(model.root, MAT_NET[fiche.id])) o.traverse((e) => pieceMat.add(e));
        const posees = placerMecanismes(model, table(fiche), LISTE, monter);
        posees.unshift(...LISTE.filter((m) => m.etapes).map((m) => brancher(model, m)));
        viewer.setModel(model);
        places = posees; placees = new Set(places.map((p) => p.meca)); tics = places.flatMap((p) => p.suite); horloge = 0.6;
      }
      enfants($('ensembles'), [puce('', 'Tous, dans la foreuse', null, () => { meca = null; if (places.length) viserMecanisme(null); else { seul = surFeuille = false; montrer(); } }),
        ...LISTE.map((m) => puce(m[0], m[0], null, () => { if (places.length) viserMecanisme(m); else { meca = m; surFeuille = false; seul = !placees.has(m); montrer(); } }))]); // on revient toujours sur la foreuse
      marquer();
      if (places.length) viserMecanisme(meca); else choisir(null);
      animer(!calme && !surFeuille);
    } else {
      const model = buildProcedural(builders, v[0]);
      if (refonte?.usure?.vue === v[0]) usureCubex(model.root, refonte.usure.options || { neuve: true });
      viewer.setModel(model);
      if (mode === 'systemes') {
        systemes = lireSystemes(model.root, nomDans);
        enfants($('ensembles'), [puce('', 'Tous', null, () => montrerSysteme(null)), ...systemes.map((s) => puce(s.id, s.nom, s.couleur, () => montrerSysteme(s)))]);
        montrerSysteme(null);
        animer(!calme);
      } else {
        enfants($('ensembles'), [...model.refs.keys()].map((ref) => puce(ref, nomDe([ref]), null, () => { if (choix?.length === 1 && choix[0] === ref) { choisir(null); viewer.frame(); } else { choisir([ref]); viewer.focusPath([ref]); } })));
        choisir(null);
        animer(false);
      }
    }
    $('animer').hidden = $('allure').hidden = (mode === 'machine' && !fiche.mouvement?.[v[0]]) || (mode === 'mecanismes' && surFeuille);
    $('attente').hidden = true;
  } catch (e) {
    console.error(e);
    $('attente').textContent = "La 3D n'a pas pu s'ouvrir sur cet appareil. Fermez d'autres onglets, puis rouvrez la page.";
  }
}
function changer(m) {
  if (m === mode) return;
  const memeVue = m === 'systemes' && fiche.systemes && !['mecanismes'].includes(m) ? fiche.vues.find((v) => v[0] === fiche.systemes) : vue;
  if (m === 'mecanismes' && mode === 'systemes') meca = null;
  mode = m; surFeuille = seul = false; dernier = ''; tourner(false);
  viewer.restoreBaseMaterials();
  montrer(memeVue);
}
window.changer = changer; window.viser = (i) => viserMecanisme(i < 0 ? null : LISTE[i]);
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => changer(b.dataset.mode);
$('animer').onclick = () => animer(!anime);
$('vitesse').oninput = (e) => { vitesse = +e.target.value; if (!anime) animer(true); };
$('feuille').onclick = () => { surFeuille = !surFeuille; montrer(); };
$('huile').onclick = () => { huile = !huile; montrer(); };
$('place').onclick = () => { seul = places.length > 0; surFeuille = false; montrer(); };

enfants($('vues'), fiche.vues.map((v) => { const b = el('button', v[1], { onclick: () => { if (v !== vue) montrer(v); } }); b.dataset.id = v[0]; return b; }));
$('vues').hidden = fiche.vues.length < 2;
$('eclater').onclick = () => { if (mode === 'machine' && voyage) animer(false); regler('eclater'); };
$('couper').onclick = () => regler('couper');
$('tourner').onclick = () => tourner(!viewer.controls.autoRotate);
$('recadrer').onclick = () => { dernier = ''; tourner(false); if (reglage) regler(reglage); if (mode === 'machine') animer(false); if (places.length) viserMecanisme(null); else choisir(null); if (mode === 'systemes') montrerSysteme(null); viewer.explodeAll(0); viewer.frame(); };
for (const b of document.querySelectorAll('[data-angle]')) b.onclick = () => regarder(b.dataset.angle);
$('curseur').oninput = (e) => { const t = +e.target.value; if (reglage === 'couper') viewer.setSection({ pos: 0.02 + 0.96 * t }); else eclater(t, false); };
$('curseur').onchange = () => { if (reglage === 'eclater') viewer.frame(); };
$('axe').onclick = () => {
  const suite = ['z', 'x', 'y'], axis = suite[(suite.indexOf(viewer.section.axis) + 1) % 3];
  viewer.setSection({ axis, flip: viewer.camera.position[axis] < viewer.controls.target[axis] });
};
$('isoler').onclick = () => { isoler(!isolee); viewer.focusPath(choix); };
$('ouvrir').onclick = () => { viewer.setGroupExplode(choix, viewer.isExpanded(choix) ? 0 : 1); viewer.focusPath(choix); choisir(choix); viewer.setSelected(null); };
$('fermer').onclick = () => { choisir(null); if (mode === 'machine') viewer.frame(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('autres').open = false; if (places.length) viserMecanisme(choix ? meca : null, !choix); else choisir(null); } });
document.addEventListener('pointerdown', (e) => { for (const d of [$('autres'), $('note')]) if (!d.contains(e.target)) d.open = false; });
montrer(vue);
