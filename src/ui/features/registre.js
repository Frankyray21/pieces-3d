// Registre des équipements réels (adresse « #registre ») : les machines de la flotte modélisées d'après leurs propres
// photos (docs/registre.md). Demande de François (2026-12-11) : le catalogue sert aussi de registre, mais seules y
// figurent les machines modélisées d'après les photos de la machine elle-même.
//
// Une unité est une entrée de ctx.index qui porte le champ « unite » ({ numero, base, type, photos }, écrit par
// tools/unites/genere.mjs) : elle paraît ici sans autre inscription. Chaque fiche : image du catalogue, numéro d'unité
// (« MRI 2877 »), type et fabricant, « Voir la machine » (vue « équipement seul »), ses autres vues s'il y en a
// (« Position de forage », vuesDe de src/data/registre.js) et, quand l'unité a un modèle de base, « Modèle du manuel ». Même langage visuel que le catalogue des équipements (classes de vitrine.css), rangement
// par secteur dès qu'il y en a plus d'un. Accès : bouton « Registre » de l'en-tête (ici), section de l'accueil
// (renderCatalogue, src/main.js), lien de la page « #equipements » et barre de la vue « équipement seul » (vitrine.js).
import { mentionRefonte } from '../../data/refonte.js';
import './registre.css';
import { unites, numeroDe, typeDe, secteurDe, vuesDe } from '../../data/registre.js';

const PAGE = 'registre';

export default {
  id: 'registre',
  order: 85, // après vitrine.js (80) : le bouton « Registre » se place à droite de « Équipements » dans l'en-tête

  init(ctx) {
    const { esc } = ctx;
    const { icon } = ctx.icons;

    // ---------------------------------------------------------------- accès : en-tête
    const lien = document.createElement('a');
    lien.className = 'btn vitrine-entete registre-entete';
    lien.href = `#${PAGE}`;
    lien.title = 'Registre : les machines réelles, modélisées d\'après leurs propres photos';
    lien.innerHTML = `${icon('etiquette', { size: 16 })}<span>Registre</span>`;
    ctx.ui.searchSlot.appendChild(lien);

    // ---------------------------------------------------------------- page
    const fiche = (e) => {
      const voir = ctx.hashFor('equipement', e.id);
      const base = e.unite.base && ctx.index.some((x) => x.id === e.unite.base) ? e.unite.base : null;
      const type = typeDe(e);
      return `<article class="vitrine-fiche registre-fiche" data-id="${esc(e.id)}">
        <a class="vitrine-img" href="${esc(voir)}" aria-label="Voir la machine : ${esc(numeroDe(e))}, ${esc(type)}"><img src="equipment/${esc(e.id)}/vitrine.webp" alt="" loading="lazy" onerror="if(this.dataset.repli){this.onerror=null;this.style.visibility='hidden'}else{this.dataset.repli=1;this.src='${esc(e.thumbnail)}'}"></a>
        <div class="vitrine-corps">
          <h3 class="registre-numero">${esc(numeroDe(e))}</h3>
          <p class="registre-type">${esc(type)}</p>
          <p class="vitrine-fab">${esc(e.manufacturer)}</p>
          ${mentionRefonte(e.id)}
          <div class="vitrine-acces">
            <a class="btn primary" href="${esc(voir)}">${icon('cube', { size: 16 })} Voir la machine</a>
            ${vuesDe(e).map((v) => `<a class="btn" href="${esc(ctx.hashFor(v.adresse || v.id, e.id))}">${esc(v.nom)}</a>`).join('')}
            ${base ? `<a class="btn" href="${esc(ctx.hashFor('equipement', base))}">Modèle du manuel</a>` : ''}
          </div>
        </div>
      </article>`;
    };

    ctx.registerRoute(PAGE, () => {
      const liste = unites(ctx.index);
      // Secteurs : celui du modèle de base ou de la machine (src/data/vitrine.js), « Autres machines » sinon.
      const groupes = [];
      for (const e of liste) {
        const titre = secteurDe(e)?.titre || 'Autres machines';
        let g = groupes.find((x) => x.titre === titre);
        if (!g) groupes.push((g = { id: `registre-s${groupes.length}`, titre, eqs: [] }));
        g.eqs.push(e);
      }
      const parSecteur = groupes.length > 1;
      const n = liste.length;
      const page = document.createElement('div');
      page.className = 'vitrine registre';
      page.innerHTML = `
        <header class="vitrine-tete">
          <p class="vitrine-kicker">Registre des équipements réels</p>
          <h2>Les machines réelles</h2>
          <p>Seules les machines modélisées d'après leurs propres photos figurent au registre.</p>
          <nav class="vitrine-nav" aria-label="Registre">
            ${parSecteur ? groupes.map((g) => `<a class="chip" href="#${g.id}" data-registre-sec="${g.id}">${esc(g.titre)} <b>${g.eqs.length}</b></a>`).join('') : ''}
            <a class="chip registre-vers" href="#equipements">${icon('cube', { size: 14 })} Catalogue des équipements</a>
          </nav>
        </header>
        ${n ? groupes.map((g) => `<section class="vitrine-famille" id="${g.id}" aria-label="${esc(g.titre)}">
          ${parSecteur ? `<h3 class="vitrine-titre">${esc(g.titre)}</h3>` : ''}
          <div class="vitrine-grille">${g.eqs.map(fiche).join('')}</div>
        </section>`).join('') : '<p class="registre-vide">Aucune machine au registre pour l\'instant.</p>'}`;
      // Ancres des secteurs : défilement dans la page, sans changer l'adresse.
      page.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-registre-sec]');
        if (!a) return;
        ev.preventDefault();
        page.querySelector(`#${a.dataset.registreSec}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      document.title = 'Registre · Catalogue équipement 3D';
      ctx.ui.showPage('Registre des équipements réels', page, { icon: 'etiquette' });
    });
  },
};
