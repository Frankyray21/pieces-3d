// Accueil de la page Simulation : choix de la catégorie en tête (DD : forage au diamant, ITH : fond-de-trou), puis
// les cartes des simulations 3D animées de cette catégorie (vignette, nom, option en interrupteur) et la liste
// compacte de ses simulateurs et jeux publiés ailleurs. Le choix est gardé (localStorage sim-categorie) pour
// retrouver la même catégorie au retour d'une simulation.
// La carte entière mène à la simulation (lien « Lancer la simulation » étendu à toute la carte) ; l'interrupteur
// d'une option reste au-dessus et ajoute l'option au lien (#cubex-mri-5200+compresseurs).
import './accueil.css';
import { MACHINES, AUTRES, CATEGORIES } from './machines.js';
/* global __VERSION__ */
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'dev';
const CLE = 'sim-categorie';
const lireCat = () => { try { const c = localStorage.getItem(CLE); return CATEGORIES[c] ? c : null; } catch { return null; } };
import { esc, ponctuer } from './outils.js';
import { blocHorsLigne } from './hors-ligne.js';
import { progressionAccueil } from './jeu.js'; // points, badges et étoiles des cartes (jeu.js)

// cube du catalogue (même dessin que la marque de l'en-tête de Catalogue équipement 3D)
const CUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3 6.6 3.7L12 11.7 5.4 8 12 4.3ZM5 9.7l6 3.4v6.6l-6-3.3V9.7Zm8 10v-6.6l6-3.4v6.7l-6 3.3Z"/></svg>';
const FLECHE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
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
  return `<li class="sm-carte" data-cat="${m.cat}">
    <div class="photo">
      <img src="${esc(m.image)}" alt="${m.carte ? esc(m.titre) : `Simulation de la ${esc(m.modele || m.titre)} en cours de forage`}" width="1200" height="800" loading="lazy" decoding="async">
      ${m.lieu ? `<span class="lieu">${esc(m.lieu)}</span>` : ''}
    </div>
    <div class="cb">
      <h3>${titre}</h3>
      ${options}
      ${m.coupe ? `<a class="coupe" href="#${id}+coupe+grande+sequence" title="Le fond du trou vu en coupe : le film du carottier, étape par étape">Coupe du trou</a>` : ''}
      <a class="ouvrir" href="${m.carte ? esc(m.lien) : `#${id}`}" data-lien="${id}"><span>${esc(m.bouton || 'Lancer la simulation')}${options ? '<span class="avec" hidden> avec les compresseurs</span>' : ''}</span></a>
    </div></li>`;
}

/** Ligne d'un simulateur ou d'un jeu publié ailleurs. */
function autre(m) {
  return `<li data-cat="${m.cat}"><a class="sm-autre" href="${esc(m.lien)}"${m.externe ? ' target="_blank" rel="noopener noreferrer"' : ''}>
    <img src="${esc(m.vignette || m.image)}" alt="" width="72" height="72" loading="lazy" decoding="async">
    <span class="txt">
      <span class="sorte">${esc(m.sorte || '')}${m.externe ? ' sur un autre site' : ''}</span>
      <strong>${esc(m.titre)}</strong>
    </span>
    ${m.externe ? `${EXTERNE}<span class="sr"> (s'ouvre dans un nouvel onglet)</span>` : FLECHE}
  </a></li>`;
}

export function accueil(app) {
  document.title = 'Simulation (bêta) · Catalogue équipement 3D';
  app.innerHTML = ponctuer(`
  <header class="sm-entete"><div class="in">
    <a class="marque" href="#">${CUBE}<span>Simulation</span></a><span class="beta" title="Version bêta privée : ne pas partager l'adresse">Bêta</span>
    <a class="catalogue" href="../">Catalogue<span class="long">&nbsp;équipement 3D</span></a>
  </div></header>
  <main class="sm-accueil">
    <div class="intro">
      <h1>Simulation</h1>
      <p class="lede">Choisis le type de forage.</p>
    </div>
    <nav class="sm-choix" aria-label="Type de forage">${Object.entries(CATEGORIES).map(([k, c]) => `<button type="button" data-choix="${k}" aria-pressed="false">
      <span class="txt"><strong>${esc(c.sigle)}</strong><span>${esc(c.nom)}</span></span></button>`).join('')}</nav>
    <section class="sm-sims" aria-labelledby="t-sim">
      <h2 class="sm-section" id="t-sim">Simulations 3D</h2>
      <ul class="sm-cartes">${Object.entries(MACHINES).map(([id, m]) => carte(id, m)).join('')}${AUTRES.filter((m) => m.carte).map((m, i) => carte(`autre-${i}`, m)).join('')}</ul>
    </section>
    <section class="sm-autres" aria-labelledby="t-autres">
      <h2 class="sm-section" id="t-autres">Simulateurs et jeux</h2>
      <ul>${AUTRES.filter((m) => !m.carte).map(autre).join('')}</ul>
    </section>
    <section class="sm-hl" id="horsLigne" aria-label="Utiliser sans réseau"></section>
  </main>
  <footer class="sm-pied"><div class="in">
    <p>Modèles 3D construits d'après les manuels des équipements.</p>
    <span class="version" title="Version du site">v${esc(VERSION)}</span>
    <a href="../">Catalogue équipement 3D</a>
  </div></footer>`);
  // choix de la catégorie : montre seulement ses simulations, simulateurs et jeux
  const choisir = (cat) => {
    app.querySelectorAll('[data-choix]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.choix === cat)));
    app.querySelectorAll('.sm-cartes > li, .sm-autres li').forEach((li) => { li.hidden = li.dataset.cat !== cat; });
    app.querySelector('.sm-autres').hidden = !app.querySelector(`.sm-autres li[data-cat="${cat}"]`);
    app.querySelector('.sm-sims').hidden = !app.querySelector(`.sm-cartes > li[data-cat="${cat}"]`);
  };
  app.querySelectorAll('[data-choix]').forEach((b) => b.addEventListener('click', () => {
    choisir(b.dataset.choix);
    try { localStorage.setItem(CLE, b.dataset.choix); } catch { /* navigation privée */ }
  }));
  choisir(lireCat() || 'dd'); // (rien de retenu : les foreuses au diamant ; l'autre type reste à un clic, en haut)
  blocHorsLigne(app.querySelector('#horsLigne'));
  progressionAccueil(app);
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
