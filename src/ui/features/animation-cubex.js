// Animations de la Cubex MRI 5200 : dévisser une tige (#cubex-mri-5200.devissage) et replier /
// déplier le mât pour le transport (#cubex-mri-5200.transport).
// Page plein écran : la machine en action (src/anim/cubex-devissage.js, src/anim/cubex-transport.js),
// barre de lecture (Lecture / Pause, Recommencer, curseur, vitesse), étapes à droite (dessous sur un
// téléphone debout), vues prédéfinies. Une carte sur la page de la Cubex et des boutons du dock y mènent.
import './animation-cubex.css';
import { chargerMorceau, LENT, relancer } from '../../data/morceaux.js';

const ID = 'animation-cubex';
const EQ = 'cubex-mri-5200';
const VITESSES = [0.5, 1, 2];

const ANIMS = [
  {
    route: 'devissage',
    titre: 'Dévisser une tige',
    resume: 'La machine casse d\'abord le joint du saver sub, remonte le train d\'une tige, dévisse le joint au-dessus des tables ; l\'aide-foreur finit à la main.',
    titrePage: 'Cubex — dévisser une tige',
    outil: { label: 'Animer', title: 'Animation : dévisser une tige', rank: 95 },
    vues: [['ensemble', 'Ensemble'], ['tables', 'Tables'], ['tete', 'Tête']],
    note: 'Pièces et mouvements d\'après le manuel de la Cubex (tables F15, chariot F14 / F16, tête F18) et les vidéos de chantier. Ordre du travail : la machine casse le joint, l\'aide finit à la main, sans clé à tige. Durées raccourcies.',
    charger: () => import('../../anim/cubex-devissage.js'),
  },
  {
    route: 'transport',
    titre: 'Replier et déplier le mât',
    resume: 'Du transport au forage et retour : bascule du mât sur le tourillon, pied posé au sol, puis mât couché sur le toit.',
    titrePage: 'Cubex — replier et déplier le mât',
    outil: { label: 'Replier', title: 'Animation : replier et déplier le mât', rank: 96 },
    vues: [['ensemble', 'Ensemble'], ['cote', 'Côté'], ['pivot', 'Pivot']],
    note: 'Pivots et vérins d\'après le manuel de la Cubex (actionneur rotatif, leviers et vérins de bascule F08, plaque d\'extension F17, vue générale F03), le modèle SolidWorks et les photos du mât replié. Durées raccourcies.',
    charger: () => import('../../anim/cubex-transport.js'),
  },
];

export default {
  id: ID,
  order: 120,

  init(ctx) {
    const { esc } = ctx;

    // Carte de la page de l'équipement : une ligne par animation.
    const card = document.createElement('section');
    card.className = 'card-box anc-card';
    card.hidden = true;
    ctx.ui.equipmentHomeTop.appendChild(card);
    ctx.on('equipment', ({ equipment: eq }) => {
      card.hidden = eq?.id !== EQ;
      if (card.hidden) return;
      card.innerHTML = ANIMS.map((A) => `<div class="anc-card-ligne"><div><span class="anc-kicker">Animation 3D</span>
        <h3>${esc(A.titre)}</h3>
        <p>${esc(A.resume)}</p></div>
        <button type="button" class="btn primary" data-go="${A.route}">Voir l'animation</button></div>`).join('');
    });

    // Boutons du dock (vues 3D de la Cubex).
    const btns = ANIMS.map((A) => ctx.ui.addTool({ ...A.outil, icon: 'engrenage', onClick: () => ctx.go(A.route) }));
    const maj = () => { for (const b of btns) b.hidden = ctx.equipment?.id !== EQ; };
    ctx.on('equipment', maj);
    ctx.on('assembly', maj);
    maj();

    const ouvrir = (A) => {
      const el = document.createElement('div');
      el.className = 'anc';
      el.innerHTML = `
        <div class="anc-scene"><div class="anc-vue" aria-label="Animation 3D de la foreuse"></div>
          <div class="anc-charge">Chargement de la machine…</div>
          <div class="anc-vues" role="group" aria-label="Vues">
            ${A.vues.map(([k, nom]) => `<button type="button" class="chip" data-vue="${k}">${esc(nom)}</button>`).join('')}
          </div>
          <p class="anc-legende" aria-live="polite"></p>
        </div>
        <aside class="anc-panneau">
          <ol class="anc-etapes"></ol>
          <p class="anc-note">${A.note} Version ${__VERSION__}.</p>
        </aside>
        <div class="anc-barre">
          <button type="button" class="btn primary anc-lire">Pause</button>
          <button type="button" class="btn anc-zero" title="Recommencer" aria-label="Recommencer">↺</button>
          <input type="range" class="anc-temps" min="0" max="1000" value="0" aria-label="Moment de l'animation">
          <span class="mono anc-chrono">0,0 s</span>
          <button type="button" class="btn anc-vitesse" title="Vitesse">×1</button>
        </div>`;
      let anim = null, raf = 0, fini = false;
      const page = ctx.ui.showPage(A.titrePage, el, {
        icon: 'engrenage',
        onClose: () => { fini = true; cancelAnimationFrame(raf); anim?.detruire(); anim = null; },
      });
      // Rien après 15 s : le message le dit, et « Réessayer » redemande la machine à côté de la première demande.
      let attend = 0;
      const tarde = () => {
        const c = el.querySelector('.anc-charge');
        if (fini || !c) return;
        c.innerHTML = `<span>La machine n'est pas encore arrivée : le réseau est lent ou coupé. Attendez encore, ou réessayez.</span><button type="button" class="btn primary">Réessayer</button>`;
        c.querySelector('button').addEventListener('click', () => {
          c.textContent = 'Chargement de la machine…';
          attend = setTimeout(tarde, LENT);
          relancer(`${ID}/${A.route}`, A.charger, () => !fini, true);
        });
      };
      const charger = (bouton) => {
        attend = setTimeout(tarde, LENT);
        return chargerMorceau(`${ID}/${A.route}`, A.charger, { encore: true, bouton }).finally(() => clearTimeout(attend));
      };
      const demarrer = (bouton) => charger(bouton).then((m) => {
        if (fini) return;
        anim = m.monter(el.querySelector('.anc-vue'));
        el.querySelector('.anc-charge').remove(); // après : si la 3D manque sur l'appareil, le message d'échec s'écrit là
        const $ = (s) => el.querySelector(s);
        const liste = $('.anc-etapes');
        liste.innerHTML = m.ETAPES.map((e, i) => `<li><button type="button" data-i="${i}"><b>${i + 1}</b><span><strong>${esc(e.titre)}</strong>${esc(e.texte)}</span></button></li>`).join('');
        // Animations réduites sur l'appareil : la lecture attend le bouton, comme les autres vues animées du site.
        let t = 0, joue = !matchMedia('(prefers-reduced-motion: reduce)').matches, vitesse = 1, avant = null, etape = -1;
        // Étape en cours toujours à l'écran : la liste seule défile, jamais la page.
        const panneau = $('.anc-panneau');
        const montrer = (li) => {
          if (!li) return;
          const haut = li.offsetTop - panneau.scrollTop;
          if (haut >= 0 && haut + li.offsetHeight <= panneau.clientHeight) return;
          panneau.scrollTo({ top: li.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        };
        new ResizeObserver(() => montrer(liste.children[etape])).observe(panneau); // appareil tourné : la place change
        const afficher = () => {
          anim.poser(t);
          $('.anc-temps').value = String(Math.round((t / m.DUREE) * 1000));
          $('.anc-chrono').textContent = `${t.toFixed(1).replace('.', ',')} s`;
          const i = m.etapeA(t);
          if (i !== etape) {
            etape = i;
            liste.querySelectorAll('li').forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('fait', k < i); });
            montrer(liste.children[i]);
            $('.anc-legende').textContent = `${i + 1}. ${m.ETAPES[i].titre}`;
            // Vue conseillée pour l'étape (lecture automatique seulement).
            const v = joue ? m.vueEtape(i) : null;
            if (v) anim.vue(v);
          }
        };
        const boucle = (now) => {
          if (fini) return;
          // La première image peut dater d'avant la fin du chargement : elle ne compte pas, et le temps ne recule jamais.
          const dt = avant == null ? 0 : Math.max(0, Math.min(0.1, (now - avant) / 1000));
          avant = now;
          if (joue) {
            t += dt * vitesse;
            if (t >= m.DUREE) { t = m.DUREE; joue = false; $('.anc-lire').textContent = 'Lecture'; }
            afficher();
          }
          raf = requestAnimationFrame(boucle);
        };
        const lire = (on) => {
          joue = on;
          if (on && t >= m.DUREE) { t = 0; anim.vue('ensemble'); }
          $('.anc-lire').textContent = on ? 'Pause' : 'Lecture';
        };
        $('.anc-lire').addEventListener('click', () => lire(!joue));
        $('.anc-zero').addEventListener('click', () => { t = 0; etape = -1; anim.vue('ensemble'); lire(true); afficher(); });
        $('.anc-temps').addEventListener('input', (ev) => { lire(false); t = (Number(ev.target.value) / 1000) * m.DUREE; afficher(); });
        $('.anc-vitesse').addEventListener('click', (ev) => {
          vitesse = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length];
          ev.target.textContent = `×${String(vitesse).replace('.', ',')}`;
        });
        liste.addEventListener('click', (ev) => {
          const b = ev.target.closest('button[data-i]');
          if (!b) return;
          t = m.ETAPES[Number(b.dataset.i)].t + 0.01;
          afficher();
        });
        el.querySelector('.anc-vues').addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-vue]');
          if (b) anim.vue(b.dataset.vue);
        });
        lire(joue);
        afficher();
        raf = requestAnimationFrame(boucle);
      }).catch((err) => {
        console.error(err);
        const c = el.querySelector('.anc-charge');
        if (!c) return;
        c.innerHTML = `<span>La machine n'a pas pu se charger. Vérifiez le réseau, puis réessayez.</span><button type="button" class="btn primary">Réessayer</button>`;
        c.querySelector('button').addEventListener('click', () => { c.textContent = 'Chargement de la machine…'; demarrer(true); });
      });
      demarrer(false);
      return page;
    };
    for (const A of ANIMS) ctx.registerRoute(A.route, () => {
      if (ctx.equipment?.id !== EQ) { ctx.toast('Animation offerte pour la Cubex MRI 5200 seulement.'); return; }
      return ouvrir(A);
    });
  },
};