// Page « Mécanismes des foreuses » : une leçon par mécanisme, étapes animées et légendées, vue de dehors, quiz.
import * as THREE from 'three';
import { Viewer } from '../../src/viewer/Viewer.js';
import { buildProcedural } from '../../src/viewer/assembly.js';
import { fermer, suivre, vitrer } from '../meca/outils.js';
import { MACHINES, LIEUX } from 'virtual:machines'; // écrit par scripts/build-lecons-mecanismes.mjs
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
let numero = 0; // montage en cours : un montage plus récent annule les autres

$('sous').textContent = `${LECONS.length} mécanismes expliqués. Schémas de principe, pas à l'échelle. 3D faite par Opus 5.6.`;

// ------------------------------------------------------------------ scène
const viewer = new Viewer($('scene'), {
  onSelect: (chemin) => { if (lieu) { viewer.setSelected(lieu.chemin); return; } touche = mode === 'lecons' && chemin?.[0] !== touche ? chemin?.[0] || null : null; viewer.setSelected(touche && [touche]); legender(); },
  insets: () => { const l = $('scene').clientWidth; return l >= 620 ? { top: 24, bottom: 76, left: 165, right: 165 } : { top: 14, bottom: 112, left: 14, right: 14 }; },
});
viewer.setLabels(false);

/** Construit un mécanisme animé, ouvert ou fermé : P pose une pièce nommée, T enregistre un mouvement. */
function monter({ nom, f, o, vue, plein }, ferme, suivie) {
  const suite = [], groupes = [];
  fermer(ferme); suivre(suivie);
  try {
    const b = { [nom]: (api) => {
      f({ P: (n, ...q) => { const g = new THREE.Group(); g.add(...q); if (ferme) g.traverse((c) => { if (c.userData.flux) c.scale.setScalar(0); }); groupes.push(g); api.part(n, g, null, { noLabel: true }); return g; }, T: (t) => suite.push(t) }, { ...o, dehors: ferme });
      for (const t of suite) t(0.6);
      if (suivie) groupes.forEach((g) => vitrer(g, plein));
      return { view: { dir: vue || (typeof f.vue === 'function' ? f.vue(o) : f.vue) || [0.45, 0.5, 1] } };
    } };
    return { model: buildProcedural(b, nom), suite };
  } finally { fermer(false); suivre(false); }
}
let affiche = null; // leçon dont le mécanisme est à l'écran
function cadrer() { viewer.frame({ dir: viewer.model.view.dir, instant: true }); if (affiche.zoom) viewer.camera.position.lerp(viewer.controls.target, 1 - 1 / affiche.zoom); viewer.invalidate(); }
const huileMontree = () => huile && !clos && !lieu && mode === 'lecons' && !!lecon.trajet;
async function montrer(l, ferme, garder = false) {
  const moi = ++numero; lieu = null; boutonDehors();
  $('attente').textContent = 'Assemblage du mécanisme…'; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)));
  if (moi !== numero) return;
  try {
    const { model, suite } = monter(l, ferme, huile && !ferme && mode === 'lecons' && !!l.trajet);
    viewer.setModel(model); tics = suite; affiche = l; if (!garder) cadrer(); touche = null; ancres.clear(); preparerCalque();
    $('scene').setAttribute('aria-label', mode === 'quiz' ? 'Mécanisme à reconnaître, en 3D' : `Schéma 3D animé : ${l.nom}${ferme ? ', vu de dehors' : ', ouvert'}`);
    $('attente').hidden = true;
    rembobiner();
  } catch (e) { console.error(e); $('attente').textContent = "La 3D n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}

const PALE = new THREE.MeshStandardMaterial({ color: 0x93a0ac, roughness: 0.9, transparent: true, opacity: 0.16, depthWrite: false });
/** Place d'une ligne « Sur les foreuses » : [vue de la machine, repères à suivre], ou null si elle n'est pas posée sur le modèle entier. */
function place([id, , , feuille, , ref]) {
  if (ref === '!') return null;
  if (ref?.includes(':')) { const [vue, chemin] = ref.split(':'); return [vue, chemin.split('>')]; }
  const l = feuille && LIEUX[`${id}.${feuille}`]; if (!l) return null;
  return ref || l[1].length ? [l[0], [...l[1], ...(ref ? [ref] : [])]] : null;
}
/** Montre la foreuse entière, estompée, et le composant de la leçon à sa place, dans ses vraies couleurs. */
async function situerSurMachine(ligne) {
  const moi = ++numero, [id, nom] = ligne, [vue, repereComplet] = place(ligne);
  $('attente').textContent = `Assemblage de la ${FOREUSES[id]}…`; $('attente').hidden = false;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  if (moi !== numero) return;
  try {
    await MACHINES[id].preload?.();
    const model = buildProcedural(MACHINES[id], vue);
    if (moi !== numero) return;
    viewer.setModel(model); tics = []; touche = null; clos = false;
    let chemin = repereComplet, objets = viewer.resolve(chemin);
    while (chemin.length && !objets.length) { chemin = chemin.slice(0, -1); objets = chemin.length ? viewer.resolve(chemin) : []; } // pièce d'un seul bloc : l'ensemble qui la contient
    lieu = { id, nom, chemin: chemin.length ? chemin : null, objets, pres: false, exact: chemin.length === repereComplet.length };
    const vifs = new Set(), mat = new Map(); for (const o of objets) o.traverse((q) => vifs.add(q));
    if (objets.length) model.root.traverse((o) => { if (o.isMesh && !o.userData.isEdges && !vifs.has(o)) mat.set(o, PALE); });
    viewer.setBaseMaterials(mat); if (lieu.chemin) viewer.setSelected(lieu.chemin);
    $('scene').setAttribute('aria-label', `${nom} à sa place sur la ${FOREUSES[id]}, en 3D`);
    $('attente').hidden = true; boutonDehors(); viewer.frame({ instant: true }); vueSituee = ''; legender();
    if (innerWidth <= 1080) document.querySelector('main').scrollIntoView({ block: 'start' });
  } catch (e) { console.error(e); $('attente').textContent = "La foreuse n'a pas pu s'ouvrir sur cet appareil. Ferme d'autres onglets, puis rouvre la page."; }
}
let vueSituee = ''; // caméra du dernier repérage sur la machine : rien à refaire tant qu'elle ne bouge pas

// ------------------------------------------------------------------ horloge
const etape = () => (mode === 'lecons' && !lieu ? lecon.etapes[pas] : null);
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
  pieces = [...viewer.model.refs.keys()]; mailles = [];
  pieces.forEach((p, i) => { for (const o of viewer.resolve([p])) o.traverse((m) => { if (m.isMesh && !m.userData.isEdges) mailles.push([m, encres[i]]); }); });
}
/** Sur la machine : le milieu du composant, même s'il est minuscule ou caché. */
function situerLieu() {
  const o = lieu.objets[0]; if (!o) return;
  const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(viewer.camera), a = ancres.get('#lieu') || {}; ancres.set('#lieu', a);
  a.vu = Math.abs(c.x) < 1 && Math.abs(c.y) < 1; a.vx = ((c.x + 1) / 2) * $('scene').clientWidth; a.vy = ((1 - c.y) / 2) * $('scene').clientHeight; if (a.x == null) { a.x = a.vx; a.y = a.vy; }
}
function situer() {
  if (!reperes.length) return;
  if (lieu) { const v = viewer.camera.matrixWorld.elements.map((x) => x.toFixed(3)).join() + $('scene').clientWidth; if (v !== vueSituee) { vueSituee = v; situerLieu(); } return; }
  const voulues = new Set(huileMontree() ? reperes.map(({ piece }) => encres[pieces.indexOf(piece)]) : []); // une pièce transparente ne cache pas les repères des autres
  const r = viewer.renderer, mats = mailles.map(([m]) => m.material), caches = [];
  mailles.forEach(([m, e]) => { if (m.material.transparent && m.material.opacity < 0.6 && !voulues.has(e)) { if (m.visible) { caches.push(m); m.visible = false; } } else m.material = e; });
  const fond = viewer.scene.background, alpha = r.getClearAlpha(), couleur = r.getClearColor(new THREE.Color());
  r.setRenderTarget(calque); r.setClearColor(0x000000, 0); r.clear(); r.render(viewer.model.root, viewer.camera);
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
  if (lieu) { if (lieu.objets.length) l.push(['#lieu', lieu.nom]); } else if (viewer.model && mode === 'lecons') {
    if (!clos) for (const [debut, texte] of etape()?.[3] || []) { const p = [...viewer.model.refs.keys()].find((k) => k.startsWith(debut)) || [...viewer.model.refs.keys()].find((k) => k.includes(debut)); l.push([p, texte]); }
    if (touche && !l.some(([p]) => p === touche)) l.push([touche, touche]);
  }
  $('reperes').replaceChildren(); $('traits').replaceChildren(); ancres.clear();
  const points = $('reperes').classList.contains('points');
  reperes = l.map(([piece, texte], i) => { const chip = el('span', points ? String(i + 1) : texte), trait = document.createElementNS(NS, 'line'), point = document.createElementNS(NS, 'circle'); point.setAttribute('r', 4.5); $('reperes').append(chip); $('traits').append(trait, point); return { piece, texte, chip, trait, point }; });
  if (points && (touche || lieu) && reperes.length) { const d = reperes.at(-1); if (d.piece === touche || lieu) { d.chip.textContent = d.texte; d.chip.className = 'nom'; d.chip.style.cssText = 'width:max-content;height:auto;border-radius:5px;padding:2px 8px'; } }
  if (viewer.model) { vueSituee = ''; viewer.camera.updateMatrixWorld(); situer(); placer(); }
}
function placer() {
  const L = $('scene').clientWidth, H = $('scene').clientHeight, points = L < 620;
  if (points !== $('reperes').classList.contains('points')) { $('reperes').classList.toggle('points', points); document.body.classList.toggle('large', !points); legender(); return; }
  const cotes = [[], []];
  for (const r of reperes) {
    const a = ancres.get(r.piece), vu = !!a?.vu; r.chip.hidden = !vu; r.trait.style.display = r.point.style.display = vu && !points ? '' : 'none';
    if (!vu) continue;
    a.x += (a.vx - a.x) * 0.2; a.y += (a.vy - a.y) * 0.2;
    if (points && lieu) { r.chip.style.transform = `translate(${(L - r.chip.offsetWidth) / 2}px, 10px)`; continue; } // le nom en haut : il ne cache pas la pièce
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
  montrer(l, clos);
}
function allerA(n) { pas = n; ecrireEtape(); if (clos || lieu) { clos = false; lieu = null; boutonDehors(); montrer(lecon, false); } else rembobiner(); }
function ecrireEtape() {
  const [titre, texte, , rep] = lecon.etapes[pas], n = lecon.etapes.length;
  $('etape').replaceChildren(el('small', `Étape ${pas + 1} sur ${n}`), el('h3', titre), el('p', texte),
    el('ol', '', {}, ...rep.map(([, t], i) => el('li', '', {}, el('b', String(i + 1)), t))),
    el('div', '', { className: 'pas' }, el('button', 'Précédente', { disabled: !pas, onclick: () => allerA(pas - 1) }), el('button', pas < n - 1 ? 'Étape suivante' : 'Revoir du début', { className: 'plein', onclick: () => allerA((pas + 1) % n) })));
}
/** Ligne que montre le bouton « Sur la foreuse » : la foreuse choisie dans le menu, sinon la première qui a une place. */
const ligneOu = () => { const l = lecon.sur.filter(place); return l.find(([d]) => d === foreuse) || l[0]; };
function boutonDehors() {
  $('retour').hidden = $('pres').hidden = !lieu; $('jouer').hidden = !!lieu; $('ou').hidden = !!lieu || mode === 'quiz' || !ligneOu(); $('allure').style.display = lieu ? 'none' : '';
  if (lieu) $('pres').textContent = lieu.pres ? 'Toute la foreuse' : "S'approcher";
  $('huile').hidden = mode === 'quiz' || !lecon.trajet || !!lieu || clos; $('huile').textContent = huile ? 'Voir les pièces' : `Voir ${lecon.fluide}`;
  $('dehors').hidden = mode === 'quiz' || !lecon.dehors || !!lieu; appuye($('dehors'), clos); $('dehors').textContent = clos ? "Voir l'intérieur" : 'Vu de dehors';
}
function ecrire() {
  const l = lecon, ici = foreuse ? [...l.sur].sort((a, b) => (b[0] === foreuse) - (a[0] === foreuse)) : l.sur;
  $('lecon').replaceChildren(
    el('h2', l.nom), el('p', l.role, { className: 'role' }), el('section', '', { id: 'etape' }),
    ...(l.trajet && (l.fluide === "l'huile" || l.id === 'triplex') ? [el('div', '', { className: 'huiles' }, ...[['#e0261d', 'huile sous pression'], ['#2368d8', 'retour ou aspiration']].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', '', {}, i, t); }))] : []),
    ...(l.trajet ? [el('h3', `Le trajet de ${l.fluide}`), el('ol', '', { className: 'trajet' }, ...l.trajet.map((s) => el('li', s)))] : []),
    el('h3', 'Le reconnaître de dehors'), el('ul', '', {}, ...l.signes.map((s) => el('li', s))),
    ...(l.confondre ? [el('p', '', {}, el('b', 'Ne pas confondre. '), l.confondre)] : []),
    el('h3', 'Sur les foreuses'),
    el('dl', '', {}, ...ici.map((ligne) => { const [d, quoi, st, feuille, plus] = ligne; return el('div', '', {},
      el('dt', '', {}, FOREUSES[d], el('span', STATUTS[st][0], { className: `statut ${st}`, title: STATUTS[st][1] })),
      el('dd', '', {}, `${quoi}. `, ...(plus ? [el('small', plus)] : []),
        ...(feuille || place(ligne) ? [el('div', '', { className: 'ou' }, ...(place(ligne) ? [el('button', 'Voir sur la foreuse', { onclick: () => situerSurMachine(ligne) })] : []), ...(feuille ? [lien('Feuille du manuel', `${SITE}${d}.${feuille}`)] : []))] : []))); })),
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
  const tous = LECONS.filter(surForeuse), dehors = melanger(tous.filter((l) => l.dehors)).slice(0, 5), noms = LECONS.filter((l) => l.dehors);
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
$('foreuse').onchange = (e) => { foreuse = e.target.value; if (surForeuse(lecon)) { menu(); ecrire(); } else ouvrir(LECONS.find(surForeuse)); };
$('choix').onchange = (e) => ouvrir(LECONS.find((l) => l.id === e.target.value));
$('jouer').onclick = () => jouer(!joue);
$('dehors').onclick = () => { clos = !clos; boutonDehors(); montrer(lecon, clos); };
$('huile').onclick = () => { huile = !huile; boutonDehors(); montrer(lecon, false, true); };
$('recadrer').onclick = () => { if (lieu) { lieu.pres = false; boutonDehors(); viewer.frame({ dir: viewer.model.view.dir }); } else cadrer(); };
$('ou').onclick = () => situerSurMachine(ligneOu());
$('retour').onclick = () => { clos = false; montrer(lecon, false); };
$('pres').onclick = () => { lieu.pres = !lieu.pres; boutonDehors(); if (lieu.pres) viewer.focusObjects(lieu.objets); else viewer.frame({ dir: viewer.model.view.dir }); };
$('vitesse').oninput = (e) => { vitesse = +e.target.value; if (!joue) jouer(true); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && touche) { touche = null; viewer.setSelected(null); legender(); } });
document.body.classList.toggle('large', $('scene').clientWidth >= 620); $('reperes').classList.toggle('points', $('scene').clientWidth < 620);
window.essai = { situerSurMachine, place, lieu: () => lieu, viewer, cadrer, LECONS, ouvrir, allerA, jouer, avancer, ancres, voir: () => reperes.map((r) => [r.piece, r.texte, !!ancres.get(r.piece)?.vu]), pret: () => $('attente').hidden, situer, changer, quiz: () => quiz };
ouvrir(lecon);
