// Animation de la Cubex MRI 5200 : dévisser une tige (adresse #cubex-mri-5200.devissage).
// Page plein écran : la machine en action (src/anim/cubex-devissage.js), barre de lecture
// (Lecture / Pause, Recommencer, curseur, vitesse), étapes à droite (en bas sur téléphone),
// vues prédéfinies. Une carte sur la page de la Cubex et un bouton du dock y mènent.
import './animation-cubex.css';

const ID = 'animation-cubex';
const EQ = 'cubex-mri-5200';
const ROUTE = 'devissage';
const VITESSES = [0.5, 1, 2];

export default {
  id: ID,
  order: 120,

  init(ctx) {
    const { esc } = ctx;

    // Carte de la page de l'équipement.
    const card = document.createElement('section');
    card.className = 'card-box anc-card';
    card.hidden = true;
    ctx.ui.equipmentHomeTop.appendChild(card);
    ctx.on('equipment', ({ equipment: eq }) => {
      card.hidden = eq?.id !== EQ;
      if (card.hidden) return;
      card.innerHTML = `<div><span class="anc-kicker">Animation 3D</span>
        <h3>Dévisser une tige</h3>
        <p>La machine en action : remontée du train, fermeture des tables, rotation inverse, joint libéré.</p></div>
        <button type="button" class="btn primary" data-go="${ROUTE}">Voir l'animation</button>`;
    });

    // Bouton du dock (vues 3D de la Cubex).
    const btn = ctx.ui.addTool({
      label: 'Animer', icon: 'engrenage', title: 'Animation : dévisser une tige', rank: 95,
      onClick: () => ctx.go(ROUTE),
    });
    const maj = () => { btn.hidden = ctx.equipment?.id !== EQ; };
    ctx.on('equipment', maj);
    ctx.on('assembly', maj);
    maj();

    ctx.registerRoute(ROUTE, () => {
      if (ctx.equipment?.id !== EQ) { ctx.toast('Animation offerte pour la Cubex MRI 5200 seulement.'); return; }
      const el = document.createElement('div');
      el.className = 'anc';
      el.innerHTML = `
        <div class="anc-scene"><div class="anc-vue" aria-label="Animation 3D de la foreuse"></div>
          <div class="anc-charge">Chargement de la machine…</div>
          <div class="anc-vues" role="group" aria-label="Vues">
            <button type="button" class="chip" data-vue="ensemble">Ensemble</button>
            <button type="button" class="chip" data-vue="tables">Tables</button>
            <button type="button" class="chip" data-vue="tete">Tête</button>
          </div>
          <p class="anc-legende" aria-live="polite"></p>
        </div>
        <aside class="anc-panneau">
          <ol class="anc-etapes"></ol>
          <p class="anc-note">Pièces et mouvements d'après le manuel de la Cubex (tables F15, chariot F14 / F16, tête F18)
          et les vidéos de chantier. Durées raccourcies ; ordre des opérations à valider. Version ${__VERSION__}.</p>
        </aside>
        <div class="anc-barre">
          <button type="button" class="btn primary anc-lire">Pause</button>
          <button type="button" class="btn anc-zero" title="Recommencer">↺</button>
          <input type="range" class="anc-temps" min="0" max="1000" value="0" aria-label="Moment de l'animation">
          <span class="mono anc-chrono">0,0 s</span>
          <button type="button" class="btn anc-vitesse" title="Vitesse">×1</button>
        </div>`;
      let anim = null, raf = 0, fini = false;
      const page = ctx.ui.showPage('Cubex — dévisser une tige', el, {
        icon: 'engrenage',
        onClose: () => { fini = true; cancelAnimationFrame(raf); anim?.detruire(); anim = null; },
      });
      import('../../anim/cubex-devissage.js').then((m) => {
        if (fini) return;
        el.querySelector('.anc-charge').remove();
        anim = m.monter(el.querySelector('.anc-vue'));
        const $ = (s) => el.querySelector(s);
        const liste = $('.anc-etapes');
        liste.innerHTML = m.ETAPES.map((e, i) => `<li><button type="button" data-i="${i}"><b>${i + 1}</b><span><strong>${esc(e.titre)}</strong>${esc(e.texte)}</span></button></li>`).join('');
        let t = 0, joue = true, vitesse = 1, avant = performance.now(), etape = -1;
        const afficher = () => {
          anim.poser(t);
          $('.anc-temps').value = String(Math.round((t / m.DUREE) * 1000));
          $('.anc-chrono').textContent = `${t.toFixed(1).replace('.', ',')} s`;
          const i = m.etapeA(t);
          if (i !== etape) {
            etape = i;
            liste.querySelectorAll('li').forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('fait', k < i); });
            $('.anc-legende').textContent = `${i + 1}. ${m.ETAPES[i].titre}`;
            // Les tables et le joint se voient mieux de près pendant la fermeture et le dévissage.
            if (joue && i === 1) anim.vue('tables');
            if (joue && i === 4) anim.vue('ensemble');
          }
        };
        const boucle = (now) => {
          if (fini) return;
          const dt = Math.min(0.1, (now - avant) / 1000);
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
        afficher();
        raf = requestAnimationFrame(boucle);
      }).catch((err) => {
        console.error(err);
        const c = el.querySelector('.anc-charge');
        if (c) c.textContent = 'La machine n\'a pas pu être chargée.';
      });
      return page;
    });
  },
};
