// Catalogue des équipements (adresse « #equipements ») : les machines entières, par secteur de forage (DD puis ITH),
// plutôt que leurs pièces. Demande de François (2026-12-10) : « Je veux juste voir les
// équipements pas les pièces » puis « Réalise l'idée du catalogue d'équipement ».
//
// Présentation épurée (demande du 2026-12-10) : chaque fiche n'a que l'image, le nom, le fabricant et ses accès,
// « Voir l'équipement » (vue « équipement seul ») et la simulation s'il y en a une.
//
// Vue « équipement seul » (adresse « #<équipement>.equipement ») : la machine entière en 3D sur toute la fenêtre, sans
// arbre des assemblages, sans liste de pièces, sans repères ni outils d'éclatement ; barre du haut : retour au catalogue
// des équipements, nom, « Voir les pièces ». Unité réelle du registre (entrée de l'index avec « unite », registre.js) :
// la barre dit « Unité réelle » avec son numéro, offre « Modèle du manuel » (#<base>.equipement) quand l'unité a un
// modèle de base, et le retour ramène au registre ; modèle du manuel qui a des unités au registre : accès à ses unités
// réelles (« MRI 2877 », ou « Unités réelles » vers le registre s'il y en a plusieurs). Émet « vitrine:seul » ({ on }) : simulation.js y ouvre le panneau de
// commande du R-55 et du surcompresseur.
// Unité qui a d'autres vues (« unite.vues », vuesDe de src/data/registre.js ; BTI LP12 MRI 4845 : position de forage) :
// la barre nomme la vue affichée et donne accès aux autres sans quitter la vue « équipement seul » ; chaque vue a son
// adresse (« #lp12-4845.forage »).
import './vitrine.css';
import { FICHES as SIMULES } from './simulation.js';
import { SECTEURS } from '../../data/vitrine.js';
import { mentionRefonte } from '../../data/refonte.js';
import { estUnite, unitesDe, numeroDe, typeDe, vuesDe } from '../../data/registre.js';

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
          ${mentionRefonte(e.id)}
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
      const nReg = ctx.index.filter(estUnite).length;
      const page = document.createElement('div');
      page.className = 'vitrine';
      page.innerHTML = `
        <header class="vitrine-tete">
          <p class="vitrine-kicker">Catalogue des équipements</p>
          <h2>Les machines entières</h2>
          <p>${n} équipements, par secteur.</p>
          <nav class="vitrine-nav" aria-label="Secteurs">${familles.map((f) => `<a class="chip" href="#vitrine-${f.id}" data-vitrine-fam="${f.id}">${esc(f.titre)} <b>${f.eqs.length}</b></a>`).join('')}${nReg ? `<a class="chip vitrine-vers-registre" href="#registre">${icon('etiquette', { size: 14 })} Registre : machines réelles <b>${nReg}</b></a>` : ''}</nav>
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
    let vueSeule = null; // assemblage montré dans la vue « équipement seul » : la vue d'ensemble ou une autre vue de l'unité
    let titreVue = ''; // titre de la fenêtre de la vue 3D (assemblage), rendu en sortant
    let titrePose = ''; // titre posé en entrant (rendu seulement si personne ne l'a changé depuis)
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
      const entree = eq && ctx.index.find((e) => e.id === eq.id);
      const unite = estUnite(entree) ? entree : null;
      const base = unite?.unite.base && ctx.index.some((e) => e.id === unite.unite.base) ? unite.unite.base : null;
      const reelles = !unite && eq ? unitesDe(ctx.index, eq.id) : [];
      // Modèle du manuel qui a des unités au registre : une seule, on y va ; plusieurs, le registre les montre.
      const versUnites = reelles.length === 1
        ? `<a class="btn vitrine-reelles" href="${esc(ctx.hashFor(SEUL, reelles[0].id))}" title="Unité réelle de ce modèle, modélisée d'après ses photos">${icon('etiquette', { size: 16 })}<span><span class="vitrine-long">Unité réelle </span>${esc(numeroDe(reelles[0]))}</span></a>`
        : reelles.length > 1
          ? `<a class="btn vitrine-reelles" href="#registre" title="Unités réelles de ce modèle, au registre">${icon('etiquette', { size: 16 })} Unités réelles <b>${reelles.length}</b></a>`
          : '';
      // Unité qui a d'autres vues (MRI 4845 : position de forage) : nom de la vue affichée, accès aux autres.
      const racine = eq ? VUES[eq.id] || eq.root : null;
      const vues = unite && vuesDe(unite).length
        ? [{ id: racine, nom: unite.unite.vueRacine?.nom || 'Vue d\'ensemble', court: unite.unite.vueRacine?.court }, ...vuesDe(unite)].filter((v) => ctx.has3d(v.id))
        : [];
      const ici = vueSeule || racine;
      const nomVue = vues.find((v) => v.id === ici)?.nom || '';
      const versVues = vues.filter((v) => v.id !== ici)
        .map((v) => `<a class="btn vitrine-vue" href="${esc(ctx.hashFor(v.id, eq.id))}" data-vitrine-vue="${esc(v.id)}" title="La même machine : ${esc(v.nom.toLowerCase())}">${icon('cube', { size: 16 })}<span class="vitrine-long"> ${esc(v.nom)}</span><span class="vitrine-court"> ${esc(v.court || v.nom)}</span></a>`)
        .join('');
      barre.innerHTML = `
        ${unite
    ? `<a class="btn" href="#registre" aria-label="Retour au registre">${icon('gauche', { size: 16 })}<span class="vitrine-long"> Registre</span></a>`
    : `<a class="btn" href="#${PAGE}" aria-label="Retour au catalogue des équipements">${icon('gauche', { size: 16 })}<span class="vitrine-long"> Équipements</span></a>`}
        ${unite
    ? `<span class="vitrine-nom vitrine-nom-unite"><small>Unité réelle${nomVue ? ` · ${esc(nomVue)}` : ''}</small><span>${esc(numeroDe(unite))} <em>${esc(typeDe(unite))}</em></span></span>`
    : `<span class="vitrine-nom">${esc(eq?.name || '')}</span>`}
        ${eq ? mentionRefonte(eq.id) : ''}
        <span class="vitrine-barre-fin">
          ${versVues}
          ${base ? `<a class="btn vitrine-modele" href="${esc(ctx.hashFor(SEUL, base))}" title="Le modèle du manuel de pièces dont cette unité reprend les listes">${icon('page', { size: 16 })}<span class="vitrine-long"> Modèle du manuel</span><span class="vitrine-court"> Modèle</span></a>` : ''}
          ${versUnites}
          ${sim ? `<a class="btn" href="${esc(ctx.hashFor('simulation', eq.id))}">Fiche de simulation</a>` : ''}
          <button type="button" class="btn" data-vitrine-pieces>${icon('liste', { size: 16 })}<span class="vitrine-long"> Voir les pièces</span><span class="vitrine-court"> Pièces</span></button>
        </span>`;
    };
    // Titre de la fenêtre de la vue « équipement seul » : le nom de la machine ; pour une unité du registre, son
    // numéro et son type, comme François les dit (« MRI 2877 · STM-1500 · Catalogue équipement 3D »).
    const titreSeul = () => {
      const eq = ctx.equipment;
      if (!eq) return '';
      const entree = ctx.index.find((e) => e.id === eq.id);
      const autre = vuesDe(entree).find((v) => v.id === vueSeule)?.nom;
      const nom = estUnite(entree) ? [numeroDe(entree), typeDe(entree), autre].filter(Boolean).join(' · ') : eq.name;
      return `${nom} · Catalogue équipement 3D`;
    };
    function entre() {
      seul = true;
      document.body.classList.add('vitrine-seul');
      ctx.ui.setPane('stage');
      majBarre();
      barre.hidden = false;
      // Fenêtre ou onglet : le nom de la machine (plutôt que celui de l'assemblage d'ensemble).
      titreVue = document.title;
      if (ctx.equipment) document.title = titrePose = titreSeul();
      ctx.viewer.select(null);
      ctx.ui.sidePanel.closeAll();
      // Machine entière : assemblée et sans coupe (les outils pour en sortir sont masqués dans cette vue).
      ctx.viewer.cut(null);
      ctx.viewer.assemble({ animate: false });
      ctx.emit('vitrine:seul', { on: true });
      setTimeout(() => { window.dispatchEvent(new Event('resize')); ctx.viewer.frame(); }, 80);
    }
    function sort() {
      if (!seul) return;
      seul = false;
      vueSeule = null;
      document.body.classList.remove('vitrine-seul');
      barre.hidden = true;
      if (titreVue && document.title === titrePose) document.title = titreVue;
      ctx.emit('vitrine:seul', { on: false });
      setTimeout(() => { window.dispatchEvent(new Event('resize')); ctx.viewer.frame(); }, 80);
    }
    barre.addEventListener('click', (e) => {
      // Autre vue de l'unité (position de forage, position de transport) : on reste dans la vue « équipement seul ».
      const a = e.target.closest('[data-vitrine-vue]');
      if (a) { e.preventDefault(); seulApres = a.dataset.vitrineVue; ctx.go(ctx.hashFor(seulApres)); return; }
      if (e.target.closest('[data-vitrine-pieces]')) sort();
    });

    // Retour à la machine entière depuis les pièces (après « Voir les pièces ») : bouton du dock sur les vues 3D des
    // machines du catalogue des équipements.
    const MACHINES = FAMILLES.flatMap((f) => f.ids);
    const outil = ctx.ui.addTool({
      id: 'vitrine-tool', rank: 95, label: 'Machine entière', icon: 'cube',
      title: 'Voir la machine entière, sans les pièces',
      onClick: () => {
        const eq = ctx.equipment;
        if (!eq) return;
        // Sur une autre vue de l'unité (position de forage) : la machine seule dans cette vue, pas la vue d'ensemble.
        const ici = ctx.view?.id;
        if (vuesDe(ctx.index.find((e) => e.id === eq.id)).some((v) => v.id === ici)) { vueSeule = ici; entre(); return; }
        ctx.go(ctx.hashFor(SEUL, eq.id));
      },
    });
    outil.hidden = true;
    const machine = (id) => MACHINES.includes(id) || estUnite(ctx.index.find((e) => e.id === id));
    const majOutil = () => { outil.hidden = seul || !machine(ctx.equipment?.id) || !ctx.viewer.is3d; };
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
    // Adresses des autres vues des unités (« #lp12-4845.forage », vuesDe) : la machine seule, dans cette vue ; sur un
    // équipement qui n'a pas cette vue, sa vue d'ensemble.
    for (const adresse of new Set(ctx.index.flatMap((e) => vuesDe(e).map((v) => v.adresse)).filter(Boolean))) {
      ctx.registerRoute(adresse, () => {
        const eq = ctx.equipment;
        if (!eq) return;
        const v = vuesDe(ctx.index.find((e) => e.id === eq.id)).find((x) => x.adresse === adresse);
        const vue = v && ctx.has3d(v.id) ? v.id : VUES[eq.id] || eq.root;
        if (!ctx.has3d(vue)) { location.replace(ctx.hashFor('apercu')); return; }
        seulApres = vue;
        location.replace(ctx.hashFor(vue));
      });
    }
    ctx.on('assembly', ({ is3d, id, lecture }) => {
      if (seulApres) {
        const attendu = seulApres;
        seulApres = null;
        // Réseau lent : la 3D arrive alors que la personne lit déjà la liste ; la liste reste à l'écran.
        if (is3d && id === attendu && !lecture) { vueSeule = id; setTimeout(entre, 0); return; }
      }
      if (seul && (!is3d || id !== (vueSeule || VUES[ctx.equipment?.id] || ctx.equipment?.root))) sort();
    });
    ctx.on('page', ({ open }) => { if (open) { seulApres = null; if (seul) sort(); } });
    // Autre équipement (lien, recherche, adresse tapée) : la barre de la machine précédente ne doit pas rester sur
    // lui ; sa propre adresse « .equipement » la remet en place (route SEUL, après cet événement).
    ctx.on('equipment', () => { seulApres = null; if (seul) sort(); });
    // Retour à l'accueil avant l'arrivée de la machine : la prochaine planche ouverte ne passe pas dans cette vue.
    ctx.on('route', ({ token }) => { if (token === 'catalogue') seulApres = null; });
    // Pièce cliquée dans la vue « équipement seul » : on passe au catalogue des pièces, sa fiche ouverte.
    ctx.on('select', ({ ref, source }) => { if (seul && ref && source === '3d') sort(); });
    ctx.ui.onEscape(() => { if (!seul) return false; sort(); return true; }, 25);
  },
};
