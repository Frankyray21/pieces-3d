// Fiches de la DU311-T (fenêtre #point) : la zone à vérifier avant de rouler (inspection-zone.js) et la vanne d'entrée d'eau
// de la mine, chacune avec la caméra qui s'y place, et le repère cliquable de la vanne sur la machine. Mêmes fiches, mêmes
// textes et mêmes réponses que la DU311 (main.js).
import * as THREE from 'three';
import { FICHES_ZONE, MESSAGES_ZONE, REPONSES_ZONE, repondreZone } from '../inspection-zone.js';
import { t, en } from '../i18n.js';

/** Titre de la fiche et bouton du panneau de la mission. */
export const VANNE = { fr: 'Arrivée d’eau de la mine : vanne d’entrée de l’unité', en: 'Mine water inlet: unit inlet valve' };
// d'où la vanne se voit (rayons tirés vers elle sur la machine en transport), dans le repère de la machine
const VUE_VANNE = [-3.2, 0.95, -0.2];
// bouts de la foreuse en transport (m, repère de la machine) : la caméra se place juste au-delà
const BOUTS = { devant: 3.1, derriere: -2.65 };

/**
 * opts : ctx, partie() ; camera, canvas, machine (racine du modèle) ; vanne (Vector3, repère de la machine) ;
 *   aller(pos, cible) déplace la caméra ; ouvrir(), rendreFocus() : fenêtre #point ; ecarter(cote) fait marcher l'aide ;
 *   toast, son ; suite(verifiee) : fiche répondue (verifiee : la zone vient d'être libre).
 */
export function creerFichesT({ ctx, partie, camera, canvas, machine, vanne, aller, ouvrir, rendreFocus, ecarter, toast, son, suite }) {
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fiche = $('#point');
  let ouverte = null;   // 'vanne', 'devant' ou 'derriere'
  const monde = (x, y, z) => machine.localToWorld(new THREE.Vector3(x, y, z));

  // repère cliquable de la vanne (scénario de démarrage), comme sur la DU311
  const repere = document.createElement('button');
  repere.type = 'button'; repere.className = 'insp-m'; repere.hidden = true; repere.dataset.id = 'vanne-eau';
  repere.innerHTML = '<span aria-hidden="true">?</span>';
  repere.addEventListener('click', () => ouvrirVanne());
  $('#vue').appendChild(repere);

  // fiche ouverte : la caméra cadre la vanne au milieu de la place libre, son repère s'efface (sim.css)
  function majOuverte() {
    const on = !fiche.hidden;
    $('#vue').classList.toggle('fiche-ouverte', on);
    repere.classList.toggle('ouvert', on && ouverte === 'vanne');
  }
  new MutationObserver(majOuverte).observe(fiche, { attributes: true, attributeFilter: ['hidden'] });

  /** Caméra en cam : où viser pour que vu vienne au milieu de ce que la fiche laisse libre de la vue (comme main.js, viser). */
  function viser(cam, vu) {
    const R = (s) => $(s).getBoundingClientRect(), V = R('#vue'), F = R('#point'), E = R('#ce-ecran-boite'), H = V.height || 1, milieu = (V.left + V.right) / 2;
    const flotte = ['#barre', '#etat'].map(R).filter((r) => r.bottom < F.top && r.left < milieu + 60 && r.right > milieu - 60);
    const dessus = [Math.max(V.top, ...flotte.map((r) => r.bottom)), F.top], dessous = [F.bottom, V.bottom];
    const [a, b] = dessus[1] - dessus[0] > dessous[1] - dessous[0] ? dessus : dessous, y = (a + b) / 2;
    const g = vu.clone().sub(cam), L = g.length(), monte = new THREE.Vector3(0, 1, 0).projectOnPlane(g.normalize()).normalize();
    if (b - a > 0.12 * H) {
      const x = E.width && y > E.top && y < E.bottom ? Math.min(milieu, E.left - 24) : milieu, parPixel = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (H / 2);
      const droite = new THREE.Vector3().crossVectors(g, monte);
      g.addScaledVector(monte, (y - V.top - H / 2) * parPixel).addScaledVector(droite, (milieu - x) * parPixel).normalize();
    }
    // bornes des commandes (scene.js) : jamais plus haut que l'horizon ; cible à 1,2 m au moins
    g.y = Math.min(g.y, -Math.cos(Math.PI * 0.49) - 0.002);
    return g.setLength(Math.max(1.25, L)).add(cam);
  }

  const dire = (quoi) => { const [x, ton] = MESSAGES_ZONE[quoi]; toast(t(x), ton); };
  const entete = (titre) => `<div class="f-tete"><b id="point-t">${esc(titre)}</b><button class="fermer" data-ferme="point" aria-label="${esc(t('fermer'))}">✕</button></div>`;

  /** Contenu de la fiche ouverte (aussi au changement de langue, caméra laissée en place). */
  function remplir() {
    if (ouverte === 'vanne') {
      fiche.innerHTML = `${entete(t(VANNE))}
        <p class="obs">${esc(t('vanne_texte'))}</p>
        <p class="obs"><b>${esc(t(ctx.eauMine ? 'vanne_ouverte' : 'vanne_fermee'))}</b></p>
        <p class="note">${esc(t('page'))} 169, 152</p>
        <div class="btns"><button class="btn ok" data-vanne="1">${esc(t(ctx.eauMine ? 'vanne_fermer' : 'vanne_ouvrir'))}</button></div>`;
      fiche.querySelector('[data-vanne]').addEventListener('click', () => {
        ctx.eauMine = !ctx.eauMine;
        son('tige');
        fiche.hidden = true;
        suite(false);
        rendreFocus();
      });
      return;
    }
    const cote = ouverte, F = FICHES_ZONE[cote];
    fiche.innerHTML = `${entete(t(F.t))}
      <p class="obs">${esc(t(F.obs))}</p>
      <p class="note">${esc(t('page'))} 161, 39</p>
      <div class="btns"><button class="btn ok" data-zone="libre">${esc(t(REPONSES_ZONE.libre))}</button><button class="btn ko" data-zone="ecarter">${esc(t(REPONSES_ZONE.ecarter))}</button></div>`;
    fiche.querySelectorAll('[data-zone]').forEach((b) => b.addEventListener('click', () => {
      const r = repondreZone(ctx, partie(), cote, b.dataset.zone);
      fiche.hidden = true;
      if (r === 'part') ecarter(cote);
      if (MESSAGES_ZONE[r]) dire(r);
      suite(!!ctx.zoneLibre);
      rendreFocus();
    }));
  }
  function montrer(quoi, cam, vu) {
    ouverte = quoi;
    remplir();
    ouvrir();
    majOuverte();
    aller(cam, viser(cam, vu));
  }
  function ouvrirVanne() { montrer('vanne', monde(...VUE_VANNE), machine.localToWorld(vanne.clone())); }
  /** Regarder devant ou derrière la foreuse, à hauteur d'yeux ; la fiche demande ce qu'on voit, sans le dire. */
  function regarderZone(cote) {
    const s = cote === 'devant' ? 1 : -1, x0 = BOUTS[cote];
    montrer(cote, monde(x0, 1.75, 1.35), monde(x0 + s * 9, 0.95, 0));
  }

  const _p = new THREE.Vector3();
  let tr = '';
  return {
    dire, ouvrirVanne, regarderZone,
    langue: () => { if (!fiche.hidden && ouverte) remplir(); },
    /** Repère de la vanne à l'écran (à chaque image dessinée). on : le scénario en a un. */
    placer(on) {
      if (repere.hidden === on) repere.hidden = !on;
      if (!on) return;
      const w = canvas.clientWidth, h = canvas.clientHeight, q = machine.localToWorld(_p.copy(vanne)).project(camera);
      const x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h, cv = canvas.getBoundingClientRect();
      // sous un panneau, il ne serait pas cliquable : masqué (le bouton du panneau ouvre la même fiche)
      const sous = [...document.querySelectorAll('#mission, .m-pied .btn, #ce-ecran-boite, #btn-console, #barre > *')].map((n) => n.getBoundingClientRect())
        .some((r) => r.width && cv.left + x > r.left && cv.left + x < r.right && cv.top + y > r.top && cv.top + y < r.bottom);
      const vu = q.z < 1 && x > 11 && x < w - 11 && y > 11 && y < h - 11 && !sous, disp = vu ? '' : 'none';
      if (repere.style.display !== disp) repere.style.display = disp;
      const place = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      if (tr !== place) { tr = place; repere.style.transform = place; }
      const txt = ctx.eauMine ? '✔' : '?', nom = ctx.eauMine ? `${t(VANNE)}${en() ? ':' : ' :'} ${t('vanne_ouverte')}` : t(VANNE);
      repere.classList.toggle('fait', ctx.eauMine);
      if (repere.firstChild.textContent !== txt) repere.firstChild.textContent = txt;
      if (repere.title !== t(VANNE)) repere.title = t(VANNE);
      if (repere.getAttribute('aria-label') !== nom) repere.setAttribute('aria-label', nom);
    },
  };
}
