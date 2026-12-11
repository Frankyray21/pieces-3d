// Accueil de la page Simulation : cartes des simulations 3D animées (avec leurs options), puis simulateurs et jeux.
import './accueil.css';
import { MACHINES, AUTRES } from './machines.js';
import { esc } from './outils.js';

export function accueil(app) {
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
