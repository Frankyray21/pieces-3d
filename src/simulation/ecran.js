// Écran de simulation (plein écran) : scène 3D, cycle de travail en boucle, étape en cours, mesures, vues, son.
// Contrat d'un module de machine (stm-1500.js, dr1500.js, cubex-5200.js) : INFO { id, titre, sous, accel, accelDefaut }
// et charger({ qualite, pause, progres }) → { decor?, galerie?, objet, etapes, vues, vueDepart, suivre?, avancer(dt, accel),
// poser(t), effets(dt, fx), son(), tremblement(), mesures(accel), etape, estForage() }.
import './ecran.css';
import { MACHINES } from './machines.js';
import { esc } from './outils.js';
import { appareil, creerScene, creerGalerie } from './scene.js';
import { creerParticules } from './particules.js';
import { creerSons } from './sons.js';

const attendre = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

/** Ouvre la simulation d'une machine dans `app`. Rend tout de suite { fermer() } ; le chargement se poursuit en arrière-plan. */
export function ouvrirSimulation(app, id, options = []) {
  const M = MACHINES[id];
  document.title = `${M.titre} · Simulation`;
  app.innerHTML = `
  <div class="sm-sim">
    <div class="sm-vue" id="vue"></div>
    <header class="sm-barre">
      <a class="sm-retour" href="#" aria-label="Retour aux simulations">‹ Simulation</a>
      <div class="sm-titre"><strong>${esc(M.titre)}</strong><span id="sous"></span></div>
      <button type="button" class="sm-btn" id="son" aria-pressed="false" title="Son">Son</button>
    </header>
    <section class="sm-mesures" id="mesures" aria-label="Mesures"></section>
    <section class="sm-etape" aria-live="polite">
      <ol class="sm-points" id="points"></ol>
      <h2 id="etTitre"></h2>
      <p id="etTexte"></p>
    </section>
    <nav class="sm-commandes" aria-label="Commandes">
      <button type="button" class="sm-btn primaire" id="lecture">Pause</button>
      <label class="sm-vitesse">Forage <select id="accel"></select></label>
      <span class="sm-vues" id="vues"></span>
      <button type="button" class="sm-btn" id="suivre" aria-pressed="false">Suivre la tête</button>
      ${Object.entries(M.options || {}).map(([k]) => `<button type="button" class="sm-btn" data-bascule="${k}" aria-pressed="${options.includes(k)}">${options.includes(k) ? '✓ ' : '+ '}${k === 'compresseurs' ? 'Option compresseurs' : esc(k)}</button>`).join('')}
    </nav>
    <div class="sm-chargement" id="chargement"><div><p id="chTexte">Chargement…</p><div class="sm-jauge"><i id="chJauge"></i></div></div></div>
  </div>`;
  const $ = (s) => app.querySelector(s);
  const qualite = appareil();
  const sc = creerScene($('#vue'), qualite);
  const sons = creerSons();
  let ferme = false;
  const courante = { fermer() { ferme = true; sc.detruire(); sons.detruire(); } };
  const progres = (k, txt) => { $('#chJauge').style.width = `${Math.round(k * 100)}%`; $('#chTexte').textContent = txt; };

  (async () => {
  let mod, m;
  try {
    mod = await M.charger();
    if (ferme) return;
    m = await mod.charger({ qualite, pause: attendre, progres });
    if (options.includes('compresseurs')) {
      const C = await import('./compresseurs.js');
      if (ferme) return;
      const c = await C.charger({ qualite, pause: attendre, progres: (k, t) => progres(k, `Compresseurs : ${t}`) });
      m = C.joindre(m, c);
    }
  } catch (err) {
    console.error(err);
    if (!ferme) $('#chTexte').textContent = `La simulation n'a pas pu se charger : ${err.message}`;
    return;
  }
  if (ferme) return;
  const { INFO } = mod;
  $('#sous').textContent = INFO.sous;
  sc.scene.add(m.objet);
  // décor : galerie et plancher de la visite (foreuses au diamant) ou galerie procédurale
  let gal;
  if (m.decor) {
    gal = m.decor;
    sc.scene.add(gal.groupe);
    sc.limiter(gal.limites);
  } else {
    gal = creerGalerie({ ...m.galerie, qualite });
    sc.scene.add(gal.groupe);
    const G = { largeur: 6, hauteur: 4.2, longueur: 16, x0: -8, ...m.galerie };
    sc.limiter({ x0: G.x0, x1: G.front ?? G.x0 + G.longueur, demi: G.largeur / 2, hauteur: G.hauteur });
  }
  const fx = creerParticules(sc.scene, qualite.particules);
  // projecteur de travail tourné vers la machine
  sc.projecteur.target.position.set(0, 0.8, 0);
  // un décor peut placer lui-même l'éclairage de la scène (place de travail de la visite : plancher.js)
  gal.eclairer?.(sc);
  const v0 = m.vues[m.vueDepart];
  sc.allerA(v0.pos, v0.cible, true);

  // ---------------------------------------------------------------- commandes

  let pause = false, accel = INFO.accelDefaut, suivi = false;
  const selA = $('#accel');
  selA.innerHTML = INFO.accel.map((a) => `<option value="${a}"${a === accel ? ' selected' : ''}>${a === 1 ? 'temps réel' : `accéléré ×${a}`}</option>`).join('');
  selA.addEventListener('change', () => { accel = Number(selA.value); });
  if (INFO.accel.length < 2) selA.parentElement.hidden = true;
  app.querySelectorAll('[data-bascule]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.bascule;
    const opts = options.includes(k) ? options.filter((x) => x !== k) : [...options, k];
    location.hash = [id, ...opts].join('+');
  }));
  $('#lecture').addEventListener('click', () => {
    pause = !pause;
    $('#lecture').textContent = pause ? 'Lecture' : 'Pause';
  });
  $('#vues').innerHTML = Object.entries(m.vues).map(([k, v]) => `<button type="button" class="sm-btn" data-vue="${k}">${esc(v.nom)}</button>`).join('');
  $('#vues').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-vue]');
    if (!b) return;
    const v = m.vues[b.dataset.vue];
    suivi = false; sc.suivre(null); $('#suivre').setAttribute('aria-pressed', 'false');
    sc.allerA(v.pos, v.cible);
  });
  const bSuivre = $('#suivre');
  if (!m.suivre) bSuivre.hidden = true;
  bSuivre.addEventListener('click', () => {
    suivi = !suivi;
    bSuivre.setAttribute('aria-pressed', String(suivi));
    sc.suivre(suivi ? m.suivre : null);
  });
  $('#son').addEventListener('click', () => {
    const on = sons.basculer();
    $('#son').setAttribute('aria-pressed', String(on));
    $('#son').textContent = on ? 'Son ✓' : 'Son';
  });
  $('#points').innerHTML = m.etapes.map((x, i) => `<li data-i="${i}" title="${esc(x.titre)}"></li>`).join('');

  // ---------------------------------------------------------------- boucle

  let etapeAff = -1, tHud = 0;
  const silence = { moteur: 0, rotation: 0, eau: 0, air: 0, frappe: 0 };
  sc.surImage((dt, t) => {
    if (!pause) m.avancer(dt, accel);
    m.poser(t);
    if (!pause) m.effets(dt, fx);
    fx.maj(pause ? 0 : dt, 0);
    fx.echelle(sc.renderer.domElement.height / (2 * Math.tan((sc.camera.fov * Math.PI) / 360)));
    sons.maj(pause ? silence : m.son(), dt);
    sc.trembler(pause ? 0 : m.tremblement());
    if (m.etape !== etapeAff) {
      etapeAff = m.etape;
      const E = m.etapes[etapeAff];
      $('#etTitre').textContent = E.titre;
      $('#etTexte').textContent = E.texte;
      app.querySelectorAll('#points li').forEach((li, i) => li.classList.toggle('actif', i === etapeAff));
    }
    tHud -= dt;
    if (tHud <= 0) {
      tHud = 0.25;
      $('#mesures').innerHTML = m.mesures(accel).map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
    }
  });
  // accès pour les essais automatisés (scripts de capture)
  window.__sim = { sc, m, gal, fx };
  $('#chargement').classList.add('fini');
  setTimeout(() => $('#chargement')?.remove(), 600);
  })();
  return courante;
}
