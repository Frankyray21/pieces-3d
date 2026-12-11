// Accueil de la page Simulation : cartes des simulations 3D animées (vignette tirée de la simulation, accroche,
// repères, option en interrupteur), puis la liste compacte des simulateurs et jeux publiés ailleurs.
// La carte entière mène à la simulation (lien « Lancer la simulation » étendu à toute la carte) ; l'interrupteur
// d'une option reste au-dessus et ajoute l'option au lien (#cubex-mri-5200+compresseurs).
import './accueil.css';
import { MACHINES, AUTRES } from './machines.js';
import { esc } from './outils.js';

// cube du catalogue (même dessin que la marque de l'en-tête de Catalogue équipement 3D)
const CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3 6.6 3.7L12 11.7 5.4 8 12 4.3ZM5 9.7l6 3.4v6.6l-6-3.3V9.7Zm8 10v-6.6l6-3.4v6.7l-6 3.3Z"/></svg>';
const FLECHE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
// espace insécable devant les deux-points, comme en typographie française (pas de « : » seul en début de ligne)
const fr = (t) => esc(t).replace(/ :/g, '&nbsp;:');
const EXTERNE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

/** Carte d'une simulation 3D. */
function carte(id, m) {
  const titre = m.modele ? `<span class="famille">${esc(m.famille)}</span> <span class="modele">${esc(m.modele)}</span>` : esc(m.titre);
  const options = Object.entries(m.options || {}).map(([k, t]) => {
    const court = t.replace(/\s*\(.*\)$/, ''); // « Avec les compresseurs (R-55 et surcompresseur) » → « Avec les compresseurs »
    const aide = m.optionsAide?.[k];
    return `<button type="button" class="sm-interrupteur" role="switch" aria-checked="false" data-option="${k}" data-machine="${id}"${aide ? ` aria-describedby="aide-${id}-${k}"` : ''}>
      <span class="txt"><span class="nom">${esc(court)}</span>${aide ? `<span class="aide" id="aide-${id}-${k}">${esc(aide)}</span>` : ''}</span>
      <span class="piste" aria-hidden="true"><i></i></span></button>`;
  }).join('');
  return `<li class="sm-carte">
    <div class="photo">
      <img src="${esc(m.image)}" alt="Simulation de la ${esc(m.modele || m.titre)} en cours de forage" width="1200" height="800" loading="lazy" decoding="async">
      ${m.lieu ? `<span class="lieu">${esc(m.lieu)}</span>` : ''}
    </div>
    <div class="cb">
      <h3>${titre}</h3>
      ${m.accroche ? `<p class="accroche">${fr(m.accroche)}</p>` : ''}
      ${m.reperes?.length ? `<dl class="reperes">${m.reperes.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${options}
      <a class="ouvrir" href="#${id}" data-lien="${id}"><span>Lancer la simulation${options ? '<span class="avec" hidden> avec les compresseurs</span>' : ''}</span></a>
    </div></li>`;
}

/** Ligne d'un simulateur ou d'un jeu publié ailleurs. */
function autre(m) {
  return `<li><a class="sm-autre" href="${esc(m.lien)}"${m.externe ? ' target="_blank" rel="noopener noreferrer"' : ''}>
    <img src="${esc(m.vignette || m.image)}" alt="" width="72" height="72" loading="lazy" decoding="async">
    <span class="txt">
      <span class="sorte">${esc(m.sorte || '')}${m.externe ? ' sur un autre site' : ''}</span>
      <strong>${esc(m.titre)}</strong>
      <span class="resume">${fr(m.accroche || m.resume)}</span>
    </span>
    ${m.externe ? `${EXTERNE}<span class="sr"> (s'ouvre dans un nouvel onglet)</span>` : FLECHE}
  </a></li>`;
}

export function accueil(app) {
  document.title = 'Simulation · Catalogue équipement 3D';
  app.innerHTML = `
  <header class="sm-entete"><div class="in">
    <a class="marque" href="./">${CUBE}<span>Simulation</span></a>
    <a class="catalogue" href="../">Catalogue<span class="long">&nbsp;équipement 3D</span></a>
  </div></header>
  <main class="sm-accueil">
    <div class="intro">
      <h1>Simulation</h1>
      <p class="lede">Les foreuses du catalogue en plein cycle de travail, d'après leurs manuels. Touchez et glissez pour tourner autour de la machine.</p>
    </div>
    <section aria-labelledby="t-sim">
      <h2 class="sm-section" id="t-sim">Simulations 3D</h2>
      <ul class="sm-cartes">${Object.entries(MACHINES).map(([id, m]) => carte(id, m)).join('')}</ul>
    </section>
    <section class="sm-autres" aria-labelledby="t-autres">
      <h2 class="sm-section" id="t-autres">Simulateurs et jeux</h2>
      <ul>${AUTRES.map(autre).join('')}</ul>
    </section>
  </main>
  <footer class="sm-pied"><div class="in">
    <p>Modèles 3D construits d'après les manuels des équipements.</p>
    <a href="../">Catalogue équipement 3D</a>
  </div></footer>`;
  // interrupteur d'une option : ajoutée au lien de la carte (#cubex-mri-5200+compresseurs)
  app.querySelectorAll('.sm-interrupteur').forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true'));
    const id = b.dataset.machine;
    const opts = [...app.querySelectorAll(`.sm-interrupteur[data-machine="${id}"][aria-checked="true"]`)].map((x) => x.dataset.option);
    const lien = app.querySelector(`[data-lien="${id}"]`);
    lien.href = `#${[id, ...opts].join('+')}`;
    const avec = lien.querySelector('.avec');
    if (avec) avec.hidden = !opts.includes('compresseurs');
  }));
  window.scrollTo(0, 0);
}
