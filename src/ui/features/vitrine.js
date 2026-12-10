// Catalogue des équipements (adresse « #equipements ») : les machines entières, par famille (foreuses, air comprimé,
// eau de forage, place de travail), plutôt que leurs pièces. Demande de François (2026-12-10) : « Je veux juste voir les
// équipements pas les pièces » puis « Réalise l'idée du catalogue d'équipement ».
//
// Chaque fiche : vignette, fabricant, caractéristiques clés (tirées de la fiche technique de data.json), marques
// « 3D », « Simulation interactive » et « Manuel d'opération », et trois accès : « Voir l'équipement » (vue
// « équipement seul »), la simulation s'il y en a une, et les pièces (le catalogue de pièces habituel).
//
// Vue « équipement seul » (adresse « #<équipement>.equipement ») : la machine entière en 3D sur toute la fenêtre, sans
// arbre des assemblages, sans liste de pièces, sans repères ni outils d'éclatement ; barre du haut : retour au catalogue
// des équipements, nom, « Voir les pièces ». Émet « vitrine:seul » ({ on }) : simulation.js y ouvre le panneau de
// commande du R-55 et du surcompresseur.
import './vitrine.css';
import { FICHES as SIMULES } from './simulation.js';

const ID = 'vitrine';
const PAGE = 'equipements';
const SEUL = 'equipement';

// Familles, dans l'ordre de la page. Les équipements absents de l'index sont ignorés.
const FAMILLES = [
  { id: 'foreuses', titre: 'Foreuses', texte: 'Foreuses souterraines long-trou ITH et au diamant : la machine complète, porteur, mât et tête.',
    ids: ['cubex-mri-5200', 'cubex-mri-6200', 'du311-std', 'du311', 'lp12-4845', 'stm-1500', 'dr1500-u', 'cubex-5200-cao'] },
  { id: 'air', titre: 'Air comprimé', texte: 'Le compresseur R-55 alimente le surcompresseur R-55 Booster, qui alimente le marteau ITH de la Cubex.',
    ids: ['compresseur-r55', 'surcompresseur-r55'] },
  { id: 'eau', titre: 'Eau de forage', texte: 'Pompe à pistons et bac à eau de la foreuse.', ids: ['pompe-bean-420', 'tube-eau'] },
  { id: 'place', titre: 'Place de travail', texte: 'Services, plancher, sécurité et premiers soins autour de la foreuse.',
    ids: ['air-eau-electricite', 'plancher-dd', 'securite-chantier', 'poste-secours', 'porte-1801020'] },
];

// Vue 3D de la machine entière, quand ce n'est pas l'assemblage racine.
const VUES = {};
// Caractéristiques clés montrées sur la fiche (libellés de la fiche technique, dans cet ordre).
const CLES = {
  'cubex-mri-5200': ['Moteur électrique', 'Débit d\'air requis', 'Pression d\'air max. de travail', 'Longueur hors-tout'],
  'cubex-mri-6200': ['Dimensions (modèle SolidWorks, sans chenilles ni mât)', 'Ce qui distingue la 6200 de la 5200'],
  'cubex-5200-cao': ['Dimensions (mesurées sur le modèle)', 'Contenu'],
  'du311-std': ['Porteur', 'Groupe de pompage électrique', 'Tête de rotation', 'Surpresseur d\'air'],
  du311: ['Groupe de pompage électrique', 'Moteur diesel', 'Tête de rotation', 'Surpresseur d\'air'],
  'lp12-4845': ['Porteur', 'Moteur du porteur', 'Glissière', 'Groupe de forage'],
  'stm-1500': ['Moteur électrique', 'Tête de forage', 'Treuil de câble', 'Groupe hydraulique'],
  'dr1500-u': ['Tête de forage', 'Moteur de rotation', 'Treuil de câble', 'Groupe hydraulique'],
  'compresseur-r55': ['Usage', 'Hors tout', 'Poids'],
  'surcompresseur-r55': ['Moteur', 'Débit', 'Pression', 'Poids à vide'],
  'pompe-bean-420': ['Type', 'Débit', 'Pression maximale', 'Puissance'],
  'tube-eau': ['Usage', 'Contenance', 'Longueur hors tout'],
  'air-eau-electricite': ['Boyau d\'air basse pression', 'Boyau d\'air haute pression', 'Câble 600 V'],
  'plancher-dd': ['Plancher complet', 'Hauteur du plancher', 'Garde-corps'],
  'securite-chantier': ['Barricade', 'Cadenassage', 'Antichute'],
  'poste-secours': ['Cadre', 'Armoire', 'Extincteur'],
  'porte-1801020': ['Largeur hors tout', 'Hauteur hors tout', 'Ouverture'],
};

/** Texte coupé au mot, environ n caractères. */
const court = (t, n = 110) => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return `${c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)).replace(/[ ,;:(]+$/, '')}…`;
};

export default {
  id: ID,
  order: 80,

  init(ctx) {
    const { esc } = ctx;
    const { icon } = ctx.icons;
    const donnees = new Map(); // id → Promise<data.json>
    const charge = (id) => {
      if (!donnees.has(id)) donnees.set(id, fetch(`equipment/${id}/data.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
      return donnees.get(id);
    };

    // ---------------------------------------------------------------- accès : en-tête et page d'accueil
    const lien = document.createElement('a');
    lien.className = 'btn vitrine-entete';
    lien.href = `#${PAGE}`;
    lien.title = 'Catalogue des équipements : les machines entières';
    lien.innerHTML = `${icon('cube', { size: 16 })}<span>Équipements</span>`;
    ctx.ui.searchSlot.appendChild(lien);
    // Bandeau en tête de la liste de l'accueil (rendue par main.js à chaque passage).
    ctx.on('route', ({ token }) => {
      if (token !== 'catalogue') return;
      const inner = document.querySelector('#catalogue .cat-inner');
      if (!inner || inner.querySelector('.vitrine-bandeau')) return;
      const b = document.createElement('a');
      b.className = 'card-box vitrine-bandeau';
      b.href = `#${PAGE}`;
      b.innerHTML = `<span><strong>Catalogue des équipements</strong><small>Les machines entières en 3D, par famille : foreuses, air comprimé, eau, place de travail. Sans les pièces.</small></span>${icon('droite', { size: 20 })}`;
      inner.children[1] ? inner.insertBefore(b, inner.children[1].nextSibling) : inner.appendChild(b);
    });

    // ---------------------------------------------------------------- page « Catalogue des équipements »
    const fiche = (e, fam) => {
      const sim = !!SIMULES[e.id];
      const man = (e.extras || []).includes('utilisation');
      return `<article class="vitrine-fiche" data-id="${esc(e.id)}">
        <a class="vitrine-img" href="${esc(ctx.hashFor(SEUL, e.id))}" aria-label="Voir l'équipement : ${esc(e.name)}"><img src="equipment/${esc(e.id)}/vitrine.webp" alt="" loading="lazy" onerror="this.onerror=null;this.src='${esc(e.thumbnail)}'"></a>
        <div class="vitrine-corps">
          <span class="vitrine-fam">${esc(fam.titre)}</span>
          <h3>${esc(e.name)}</h3>
          <p class="vitrine-fab">${esc(e.manufacturer)}${e.category ? ` · ${esc(e.category)}` : ''}</p>
          <dl class="vitrine-specs" aria-busy="true"></dl>
          <p class="vitrine-marques"><span class="chip">3D</span>${sim ? '<span class="chip vitrine-sim">Simulation interactive</span>' : ''}${man ? '<span class="chip">Manuel d\'opération</span>' : ''}</p>
          <div class="vitrine-acces">
            <a class="btn primary" href="${esc(ctx.hashFor(SEUL, e.id))}">${icon('cube', { size: 16 })} Voir l'équipement</a>
            ${sim ? `<a class="btn" href="${esc(ctx.hashFor('simulation', e.id))}">Simulation</a>` : ''}
            <a class="btn" href="${esc(ctx.hashFor('apercu', e.id))}">Pièces</a>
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
          <p>${n} équipements en 3D, par famille. « Voir l'équipement » montre la machine seule, sans liste de pièces ; les pièces restent à un clic.</p>
          <nav class="vitrine-nav" aria-label="Familles">${familles.map((f) => `<a class="chip" href="#vitrine-${f.id}" data-vitrine-fam="${f.id}">${esc(f.titre)} <b>${f.eqs.length}</b></a>`).join('')}</nav>
        </header>
        ${familles.map((f) => `<section class="vitrine-famille" id="vitrine-${f.id}">
          <h3 class="vitrine-titre">${esc(f.titre)}</h3><p class="vitrine-texte">${esc(f.texte)}</p>
          <div class="vitrine-grille">${f.eqs.map((e) => fiche(e, f)).join('')}</div>
        </section>`).join('')}`;
      // Ancres des familles : défilement dans la page, sans changer l'adresse.
      page.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-vitrine-fam]');
        if (!a) return;
        ev.preventDefault();
        page.querySelector(`#vitrine-${a.dataset.vitrineFam}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      for (const f of familles) {
        for (const e of f.eqs) {
          charge(e.id).then((d) => {
            const dl = page.querySelector(`.vitrine-fiche[data-id="${CSS.escape(e.id)}"] .vitrine-specs`);
            if (!dl) return;
            dl.removeAttribute('aria-busy');
            const specs = new Map(d?.specs || []);
            const cles = (CLES[e.id] || []).filter((k) => specs.has(k));
            const choix = cles.length ? cles : [...specs.keys()].filter((k) => !/^(source|sources|rendu|usure|unités|état)$/i.test(k)).slice(0, 3);
            dl.innerHTML = choix.map((k) => `<div><dt>${esc(k)}</dt><dd>${esc(court(specs.get(k)))}</dd></div>`).join('');
          });
        }
      }
      document.title = 'Catalogue des équipements · Pièces 3D';
      ctx.ui.showPage('Catalogue des équipements', page, { icon: 'cube' });
    });

    // ---------------------------------------------------------------- vue « équipement seul »
    let seul = false;
    let seulApres = null; // assemblage attendu après l'adresse « .equipement »
    const barre = document.createElement('div');
    barre.className = 'vitrine-barre';
    barre.hidden = true;
    ctx.ui.stage.appendChild(barre);
    const majBarre = () => {
      const eq = ctx.equipment;
      const sim = eq && SIMULES[eq.id];
      barre.innerHTML = `
        <a class="btn" href="#${PAGE}">${icon('gauche', { size: 16 })} Équipements</a>
        <span class="vitrine-nom">${esc(eq?.name || '')}</span>
        <span class="vitrine-barre-fin">
          ${sim ? `<a class="btn" href="${esc(ctx.hashFor('simulation', eq.id))}">Fiche de simulation</a>` : ''}
          <button type="button" class="btn" data-vitrine-pieces>${icon('liste', { size: 16 })} Voir les pièces</button>
        </span>`;
    };
    function entre() {
      seul = true;
      document.body.classList.add('vitrine-seul');
      ctx.ui.setPane('stage');
      majBarre();
      barre.hidden = false;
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
      ctx.emit('vitrine:seul', { on: false });
      setTimeout(() => { window.dispatchEvent(new Event('resize')); ctx.viewer.frame(); }, 80);
    }
    barre.addEventListener('click', (e) => { if (e.target.closest('[data-vitrine-pieces]')) sort(); });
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
