// Catalogue des équipements (adresse « #equipements ») : les machines entières, par secteur de forage (DD puis ITH),
// plutôt que leurs pièces. Demande de François (2026-12-10) : « Je veux juste voir les
// équipements pas les pièces » puis « Réalise l'idée du catalogue d'équipement ».
//
// Présentation épurée (demande du 2026-12-10) : chaque fiche n'a que l'image, le nom, le fabricant et ses accès,
// « Voir l'équipement » (vue « équipement seul ») et la simulation s'il y en a une.
//
// Vue « équipement seul » (adresse « #<équipement>.equipement ») : la machine entière en 3D sur toute la fenêtre, sans
// arbre des assemblages, sans liste de pièces, sans repères ni outils d'éclatement ; barre du haut : retour au catalogue
// des équipements, nom, « Voir les pièces ». Émet « vitrine:seul » ({ on }) : simulation.js y ouvre le panneau de
// commande du R-55 et du surcompresseur.
import './vitrine.css';
import { FICHES as SIMULES } from './simulation.js';
import { SECTEURS } from '../../data/vitrine.js';

const ID = 'vitrine';
const PAGE = 'equipements';
const SEUL = 'equipement';

// Mêmes secteurs que l'accueil (src/data/vitrine.js) : foreuses et power packs ou compresseurs, DD puis ITH.
const FAMILLES = SECTEURS.map((s, i) => ({ id: i ? 'ith' : 'dd', titre: s.titre, ids: s.ids }));

// Vue 3D de la machine entière, quand ce n'est pas l'assemblage racine.
const VUES = {};
export default {
  id: ID,
  order: 80,

  init(ctx) {
    const { esc } = ctx;
    const { icon } = ctx.icons;

    // ---------------------------------------------------------------- accès : en-tête et page d'accueil
    const lien = document.createElement('a');
    lien.className = 'btn vitrine-entete';
    lien.href = `#${PAGE}`;
    lien.title = 'Catalogue des équipements : les machines entières';
    lien.innerHTML = `${icon('cube', { size: 16 })}<span>Équipements</span>`;
    ctx.ui.searchSlot.appendChild(lien);
    // ---------------------------------------------------------------- page « Catalogue des équipements »
    const fiche = (e) => {
      const sim = !!SIMULES[e.id];
      return `<article class="vitrine-fiche" data-id="${esc(e.id)}">
        <a class="vitrine-img" href="${esc(ctx.hashFor(SEUL, e.id))}" aria-label="Voir l'équipement : ${esc(e.name)}"><img src="equipment/${esc(e.id)}/vitrine.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='${esc(e.thumbnail)}'"></a>
        <div class="vitrine-corps">
          <h3>${esc(e.name)}</h3>
          <p class="vitrine-fab">${esc(e.manufacturer)}</p>
          <div class="vitrine-acces">
            <a class="btn primary" href="${esc(ctx.hashFor(SEUL, e.id))}">${icon('cube', { size: 16 })} Voir l'équipement</a>
            ${sim ? `<a class="btn" href="${esc(ctx.hashFor('simulation', e.id))}">Simulation</a>` : ''}
          </div>
        </div>
      </article>`;
    };

    ctx.registerRoute(PAGE, () => {
      const parId = new Map(ctx.index.map((e) => [e.id, e]));
      const familles = FAMILLES.map((f) => ({ ...f, eqs: f.ids.map((id) => parId.get(id)).filter(Boolean) })).filter((f) => f.eqs.length);
      const n = familles.reduce((s, f) => s + f.eqs.length, 0);
      const page = document.createElement('div');
      page.className = 'vitrine';
      page.innerHTML = `
        <header class="vitrine-tete">
          <p class="vitrine-kicker">Catalogue des équipements</p>
          <h2>Les machines entières</h2>
          <p>${n} équipements, par secteur.</p>
          <nav class="vitrine-nav" aria-label="Secteurs">${familles.map((f) => `<a class="chip" href="#vitrine-${f.id}" data-vitrine-fam="${f.id}">${esc(f.titre)} <b>${f.eqs.length}</b></a>`).join('')}</nav>
        </header>
        ${familles.map((f) => `<section class="vitrine-famille" id="vitrine-${f.id}">
          <h3 class="vitrine-titre">${esc(f.titre)}</h3>
          <div class="vitrine-grille">${f.eqs.map((e) => fiche(e)).join('')}</div>
        </section>`).join('')}`;
      // Ancres des familles : défilement dans la page, sans changer l'adresse.
      page.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-vitrine-fam]');
        if (!a) return;
        ev.preventDefault();
        page.querySelector(`#vitrine-${a.dataset.vitrineFam}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      document.title = 'Catalogue équipement 3D';
      ctx.ui.showPage('Catalogue des équipements', page, { icon: 'cube' });
    });

    // ---------------------------------------------------------------- vue « équipement seul »
    let seul = false;
    let seulApres = null; // assemblage attendu après l'adresse « .equipement »
    let titreVue = ''; // titre de la fenêtre de la vue 3D (assemblage), rendu en sortant
    const barre = document.createElement('div');
    barre.className = 'vitrine-barre';
    barre.hidden = true;
    ctx.ui.stage.appendChild(barre);
    // Bas de la barre (--vitrine-bas) : le dock (bouton Simuler) et le panneau latéral se placent dessous
    // (vitrine.css), sinon le bouton « Équipements » cachait le haut du bouton Simuler.
    new ResizeObserver(() => {
      if (!barre.hidden) ctx.ui.stage.style.setProperty('--vitrine-bas', `${barre.offsetTop + barre.offsetHeight + 8}px`);
    }).observe(barre);
    // Cadrage de la machine sous la barre (le haut d'un mât n'y passe plus dessous) ; barre cachée : aucune marge.
    ctx.ui.setInsets?.('vitrine', barre);
    const majBarre = () => {
      const eq = ctx.equipment;
      const sim = eq && SIMULES[eq.id];
      barre.innerHTML = `
        <a class="btn" href="#${PAGE}" aria-label="Retour au catalogue des équipements">${icon('gauche', { size: 16 })}<span class="vitrine-long"> Équipements</span></a>
        <span class="vitrine-nom">${esc(eq?.name || '')}</span>
        <span class="vitrine-barre-fin">
          ${sim ? `<a class="btn" href="${esc(ctx.hashFor('simulation', eq.id))}">Fiche de simulation</a>` : ''}
          <button type="button" class="btn" data-vitrine-pieces>${icon('liste', { size: 16 })}<span class="vitrine-long"> Voir les pièces</span><span class="vitrine-court"> Pièces</span></button>
        </span>`;
    };
    function entre() {
      seul = true;
      document.body.classList.add('vitrine-seul');
      ctx.ui.setPane('stage');
      majBarre();
      barre.hidden = false;
      // Fenêtre ou onglet : le nom de la machine (plutôt que celui de l'assemblage d'ensemble).
      titreVue = document.title;
      if (ctx.equipment) document.title = `${ctx.equipment.name} · Catalogue équipement 3D`;
      ctx.viewer.select(null);
      ctx.ui.sidePanel.closeAll();
      ctx.emit('vitrine:seul', { on: true });
      setTimeout(() => { window.dispatchEvent(new Event('resize')); ctx.viewer.frame(); }, 80);
    }
    function sort() {
      if (!seul) return;
      seul = false;
      document.body.classList.remove('vitrine-seul');
      barre.hidden = true;
      if (titreVue && document.title === `${ctx.equipment?.name} · Catalogue équipement 3D`) document.title = titreVue;
      ctx.emit('vitrine:seul', { on: false });
      setTimeout(() => { window.dispatchEvent(new Event('resize')); ctx.viewer.frame(); }, 80);
    }
    barre.addEventListener('click', (e) => { if (e.target.closest('[data-vitrine-pieces]')) sort(); });

    // Retour à la machine entière depuis les pièces (après « Voir les pièces ») : bouton du dock sur les vues 3D des
    // machines du catalogue des équipements.
    const MACHINES = FAMILLES.flatMap((f) => f.ids);
    const outil = ctx.ui.addTool({
      id: 'vitrine-tool', rank: 95, label: 'Machine entière', icon: 'cube',
      title: 'Voir la machine entière, sans les pièces',
      onClick: () => { if (ctx.equipment) ctx.go(ctx.hashFor(SEUL, ctx.equipment.id)); },
    });
    outil.hidden = true;
    const majOutil = () => { outil.hidden = seul || !MACHINES.includes(ctx.equipment?.id) || !ctx.viewer.is3d; };
    ctx.on('view', majOutil);
    ctx.on('vitrine:seul', majOutil);
    ctx.registerRoute(SEUL, () => {
      const eq = ctx.equipment;
      if (!eq) return;
      const vue = VUES[eq.id] || eq.root;
      if (!ctx.has3d(vue)) { location.replace(ctx.hashFor('apercu')); return; }
      seulApres = vue;
      // L'adresse « .equipement » cède la place à celle de la vue (le bouton Retour ne revient pas ici).
      location.replace(ctx.hashFor(vue));
    });
    ctx.on('assembly', ({ is3d, id }) => {
      if (seulApres) {
        const attendu = seulApres;
        seulApres = null;
        if (is3d && id === attendu) { setTimeout(entre, 0); return; }
      }
      if (seul && (!is3d || id !== (VUES[ctx.equipment?.id] || ctx.equipment?.root))) sort();
    });
    ctx.on('page', ({ open }) => { if (open && seul) sort(); });
    // Pièce cliquée dans la vue « équipement seul » : on passe au catalogue des pièces, sa fiche ouverte.
    ctx.on('select', ({ ref, source }) => { if (seul && ref && source === '3d') sort(); });
    ctx.ui.onEscape(() => { if (!seul) return false; sort(); return true; }, 25);
  },
};
