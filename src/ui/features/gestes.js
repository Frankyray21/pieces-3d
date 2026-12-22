// Gestes de la vue 3D, dits une fois : au doigt, ou sur un écran trop étroit pour la consigne du bas de la scène (.hint).
// La consigne se range en bas de la scène, hors de la machine (marge de cadrage) ; « Compris » la ferme pour de bon sur
// cet appareil.
import './gestes.css';

const CLE = 'pieces3d.gestes';

export default {
  id: 'gestes',
  order: 95,

  init(ctx) {
    try { if (localStorage.getItem(CLE)) return; } catch { /* préférence non disponible : la consigne revient à chaque visite */ }
    const petit = window.matchMedia('(pointer: coarse), (max-width: 1180px)');
    const doigt = window.matchMedia('(pointer: coarse)');
    const el = document.createElement('div');
    el.className = 'gestes';
    el.hidden = true;
    ctx.ui.stage.appendChild(el);
    ctx.ui.setInsets('gestes', el);
    let ferme = false;
    let texte = null;
    const maj = () => {
      const v = ctx.view;
      el.hidden = ferme || !petit.matches || !v?.is3d;
      if (el.hidden) return;
      // Page d'accueil 3D (place de travail) : un toucher ouvre l'outil ; ailleurs, la fiche de la pièce.
      const gestes = doigt.matches
        ? [['Un doigt', 'tourner'], ['Deux doigts', 'approcher, déplacer'], ['Un toucher', v.home ? 'ouvrir l\'outil' : 'voir la pièce'], ...(v.home ? [] : [['Deux touchers', 'ouvrir un groupe']])]
        : [['Glisser', 'tourner'], ['Molette', 'approcher'], ['Un clic', v.home ? 'ouvrir l\'outil' : 'voir la pièce'], ...(v.home ? [] : [['Double-clic', 'ouvrir un groupe']])];
      const html = `<ul>${gestes.map(([g, quoi]) => `<li><b>${g}</b> ${quoi}</li>`).join('')}</ul><button type="button" class="btn">Compris</button>`;
      if (html !== texte) { texte = html; el.innerHTML = html; }
    };
    el.addEventListener('click', (e) => {
      if (!e.target.closest('button')) return;
      ferme = true;
      maj();
      ctx.ui.setInsets('gestes', null);
      try { localStorage.setItem(CLE, '1'); } catch { /* préférence non disponible */ }
    });
    ctx.on('view', maj);
    petit.addEventListener('change', maj);
    doigt.addEventListener('change', maj);
  },
};
