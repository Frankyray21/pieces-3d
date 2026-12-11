// Page Simulation (simulation/) : séparée du catalogue des équipements.
//   - accueil : les simulations 3D animées (foreuses au diamant STM-1500 et DR1500-U sur le plancher de forage, forage ITH Cubex MRI 5200, avec
//     en option le compresseur R-55 et le surcompresseur), puis les simulateurs et jeux déjà publiés (simulateur DU, jeu
//     Chantier Cubex ITH ; les panneaux des compresseurs restent dans le catalogue) ;
//   - #<machine>[+option] : la simulation plein écran (ex. #cubex-mri-5200+compresseurs) (scène, cycle de travail en boucle, mesures, vues, son).
// Chaque machine est un module chargé à la demande : seul le modèle choisi est construit.
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/500.css';
import './sim.css';
import { appareil, creerScene, creerGalerie } from './scene.js';
import { creerParticules } from './particules.js';
import { creerSons } from './sons.js';

const MACHINES = {
  'stm-1500': {
    charger: () => import('./stm-1500.js'),
    titre: 'Foreuse au diamant STM-1500',
    image: '../equipment/stm-1500/vitrine.webp',
    resume: 'Forage au diamant (DD) sur le plancher de forage : mât basculé à −30°, broche à 900 tr/min, deux courses de l\'avance par tige de 10 pi, reprise de course, ajout de tige par l\'arrière de la broche, eau boueuse au collet.',
  },
  'dr1500-u': {
    charger: () => import('./dr1500.js'),
    titre: 'Foreuse au diamant DR1500-U',
    image: '../equipment/dr1500-u/vitrine.webp',
    resume: 'Forage au diamant (DD) sur le plancher de forage : DR Fabrication DR1500-U, mât basculé à −30°, tête XBH à 900 tr/min, deux courses de 60 po par tige de 10 pi, reprise de course, ajout de tige par l\'arrière, eau boueuse au collet.',
  },
  'cubex-mri-5200': {
    charger: () => import('./cubex-5200.js'),
    titre: 'Cubex MRI 5200 : forage ITH',
    image: '../equipment/cubex-mri-5200/vitrine.webp',
    resume: 'Forage fond-de-trou vers le bas : rotation à 40 tr/min, frappe du marteau, poussière et éclats au collet, soufflage, tables, dévissage du saver sub et ajout des tiges de 5 pi.',
    // option : compresseur R-55 et surcompresseur derrière la foreuse, la demande d'air suivant le forage
    options: { compresseurs: 'Avec les compresseurs (R-55 et surcompresseur)' },
  },
};

const AUTRES = [
  {
    titre: 'Simulateur d\'opérateur DU', image: '../equipment/du311-std/vitrine.webp', lien: '../simulateur-du/', bouton: 'Ouvrir le simulateur',
    resume: 'Sandvik DU311 sur roues : console ERIS, déplacement, mise en place du mât et forage, avec scénarios guidés et démonstration. Utilisable sans réseau sous terre.',
  },
  {
    titre: 'Jeu Chantier Cubex ITH', image: '../equipment/cubex-mri-5200/vitrine.webp', lien: 'https://frankyray21.github.io/Chantier-Cubex-ITH/', bouton: 'Ouvrir le jeu', externe: true,
    resume: 'Jeu de formation SST : forage long-trou ITH avec la Cubex MRI 5200 (PRO-OP-ITH-004). Piloter la Cubex par ses commandes, ajouter et remonter les tiges.',
  },
];

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let courante = null; // simulation ouverte : { fermer() }

function accueil() {
  document.title = 'Simulation · Pièces 3D';
  app.innerHTML = `
  <header class="sm-entete"><div class="in"><strong>Pièces 3D · Simulation</strong><a href="../">Catalogue des équipements</a></div></header>
  <main class="sm-accueil">
    <h1>Simulation</h1>
    <p class="lede">Les grands équipements de forage en action, d'après les modèles 3D du catalogue : mouvements mécaniques du manuel, vitesses réelles, galerie de mine. Touchez et glissez pour tourner autour de la machine.</p>
    <h2 class="sm-section">Simulations 3D animées</h2>
    <ul class="sm-cartes">
      ${Object.entries(MACHINES).map(([id, m]) => `<li class="sm-carte">
        <img src="${m.image}" alt="" loading="lazy">
        <div class="cb"><h3>${esc(m.titre)}</h3><p>${esc(m.resume)}</p>
        ${Object.entries(m.options || {}).map(([k, t]) => `<label class="sm-option"><input type="checkbox" data-option="${k}" data-machine="${id}"> ${esc(t)}</label>`).join('')}
        <a class="ouvrir" href="#${id}" data-lien="${id}">Lancer la simulation</a></div></li>`).join('')}
    </ul>
    <h2 class="sm-section">Simulateurs et jeux</h2>
    <ul class="sm-cartes">
      ${AUTRES.map((m) => `<li class="sm-carte">
        <img src="${m.image}" alt="" loading="lazy">
        <div class="cb"><h3>${esc(m.titre)}</h3><p>${esc(m.resume)}</p>
        <a class="ouvrir secondaire" href="${m.lien}"${m.externe ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(m.bouton)}</a></div></li>`).join('')}
    </ul>
  </main>`;
  // options cochées : ajoutées au lien de la carte (#cubex-mri-5200+compresseurs)
  app.querySelectorAll('[data-option]').forEach((c) => c.addEventListener('change', () => {
    const id = c.dataset.machine;
    const opts = [...app.querySelectorAll(`[data-machine="${id}"]:checked`)].map((x) => x.dataset.option);
    app.querySelector(`[data-lien="${id}"]`).href = `#${[id, ...opts].join('+')}`;
  }));
  window.scrollTo(0, 0);
}

const attendre = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

async function simulation(id, options = []) {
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
  courante = { fermer() { ferme = true; sc.detruire(); sons.detruire(); } };
  const progres = (k, txt) => { $('#chJauge').style.width = `${Math.round(k * 100)}%`; $('#chTexte').textContent = txt; };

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
}

function router() {
  if (courante) { courante.fermer(); courante = null; }
  let [id, ...options] = decodeURIComponent(location.hash.slice(1)).split('+');
  // ancienne simulation des compresseurs : maintenant une option de la Cubex
  if (id === 'compresseurs') { id = 'cubex-mri-5200'; options = ['compresseurs']; }
  if (MACHINES[id]) simulation(id, options.filter((o) => MACHINES[id].options?.[o]));
  else accueil();
}
window.addEventListener('hashchange', router);
router();
