// Page d'un artefact 3D : une foreuse du catalogue, seule, avec la visionneuse et le modèle du site.
// « virtual:foreuse » est écrit par scripts/build-artefacts-3d.mjs : modèle, usure de sa vue d'ensemble, noms des pièces.
import * as THREE from 'three';
import { builders, refonte, fiche, noms, autres } from 'virtual:foreuse';
import { Viewer } from '../src/viewer/Viewer.js';
import { buildProcedural } from '../src/viewer/assembly.js';
import { usureCubex } from '../src/viewer/usure.js';

const $ = (id) => document.getElementById(id);
const appuye = (b, oui) => b.setAttribute('aria-pressed', String(!!oui));
const enfants = (el, liste) => el.replaceChildren(...liste);
const el = (balise, texte, props = {}) => Object.assign(document.createElement(balise), { textContent: texte }, props);

document.querySelector('h1').textContent = fiche.nom;
$('type').textContent = fiche.type;
$('scene').setAttribute('aria-label', `Modèle 3D de la foreuse ${fiche.nom}`);
enfants($('autres').querySelector('nav'), autres.map((a) => (a.ici ? el('span', a.nom) : el('a', a.nom, { href: a.lien, target: '_blank', rel: 'noopener' }))));
$('autres').hidden = autres.length < 2;

let vue = fiche.vues[0];
let reglage = null; // 'eclater' ou 'couper' : ce que règle le curseur
let choix = null; // chemin de repères de la pièce choisie
let eclat = 0;
let isolee = false; // seule la pièce choisie est montrée

const viewer = new Viewer($('scene'), {
  onSelect: (chemin, { double }) => { choisir(chemin); if (double && chemin) viewer.focusPath(chemin); },
  insets: () => ({ top: 64, bottom: 8 }),
});
viewer.setLabels(false);
window.viewer = viewer;

/** Nom d'une pièce, lu dans la liste de l'assemblage où elle est posée. */
function nomDe(chemin) {
  const ref = chemin.at(-1);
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
  const dedans = isolee && chemin?.length; // pièce touchée dans l'ensemble isolé : le reste demeure caché
  choix = chemin?.length ? chemin : null;
  if (!dedans) isoler(false);
  viewer.setSelected(choix);
  $('fiche').hidden = !choix;
  if (choix) {
    $('chemin').textContent = choix.slice(0, -1).map((_, i) => nomDe(choix.slice(0, i + 1))).join(' › ');
    $('piece').textContent = nomDe(choix);
    $('ouvrir').hidden = !viewer.isGroup(choix);
    $('ouvrir').textContent = viewer.isExpanded(choix) ? 'Rassembler' : 'Voir ses pièces';
  }
  for (const b of $('ensembles').children) {
    const oui = choix?.[0] === b.dataset.ref;
    appuye(b, oui);
    if (oui) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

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

/** Construit une vue de la foreuse ; l'avis d'attente est peint avant, la construction bloque la page une à quelques secondes. */
async function montrer(v) {
  vue = v;
  $('attente').hidden = false;
  for (const b of $('vues').children) appuye(b, b.dataset.id === v[0]);
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  try {
    await builders.preload?.();
    const model = buildProcedural(builders, v[0]);
    if (refonte?.usure?.vue === v[0]) usureCubex(model.root, refonte.usure.options || { neuve: true });
    if (reglage) regler(reglage);
    choisir(null);
    eclat = 0;
    viewer.setModel(model);
    enfants($('ensembles'), [...model.refs.keys()].map((ref) => {
      const b = el('button', nomDe([ref]), { onclick: () => { if (choix?.length === 1 && choix[0] === ref) { choisir(null); viewer.frame(); } else { choisir([ref]); viewer.focusPath([ref]); } } });
      b.dataset.ref = ref;
      appuye(b, false);
      return b;
    }));
    $('attente').hidden = true;
  } catch (e) {
    console.error(e);
    $('attente').textContent = "La 3D n'a pas pu s'ouvrir sur cet appareil. Fermez d'autres onglets, puis rouvrez la page.";
  }
}

enfants($('vues'), fiche.vues.map((v) => { const b = el('button', v[1], { onclick: () => { if (v !== vue) montrer(v); } }); b.dataset.id = v[0]; return b; }));
$('vues').hidden = fiche.vues.length < 2;
$('eclater').onclick = () => regler('eclater');
$('couper').onclick = () => regler('couper');
$('tourner').onclick = () => tourner(!viewer.controls.autoRotate);
$('recadrer').onclick = () => { dernier = ''; tourner(false); if (reglage) regler(reglage); choisir(null); viewer.explodeAll(0); viewer.frame(); };
for (const b of document.querySelectorAll('[data-angle]')) b.onclick = () => regarder(b.dataset.angle);
$('curseur').oninput = (e) => { const t = +e.target.value; if (reglage === 'couper') viewer.setSection({ pos: 0.02 + 0.96 * t }); else eclater(t, false); };
$('curseur').onchange = () => { if (reglage === 'eclater') viewer.frame(); };
$('axe').onclick = () => {
  const suite = ['z', 'x', 'y'], axis = suite[(suite.indexOf(viewer.section.axis) + 1) % 3];
  viewer.setSection({ axis, flip: viewer.camera.position[axis] < viewer.controls.target[axis] });
};
$('isoler').onclick = () => { isoler(!isolee); viewer.focusPath(choix); };
$('ouvrir').onclick = () => { viewer.setGroupExplode(choix, viewer.isExpanded(choix) ? 0 : 1); viewer.focusPath(choix); choisir(choix); viewer.setSelected(null); };
$('fermer').onclick = () => { choisir(null); viewer.frame(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('autres').open = false; choisir(null); } });
document.addEventListener('pointerdown', (e) => { if (!$('autres').contains(e.target)) $('autres').open = false; });
montrer(vue);
