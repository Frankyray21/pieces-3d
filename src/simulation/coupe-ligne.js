// Coupe du trou (coupe.js) : la ligne des étapes au doigt. Au téléphone, une étape ne fait que 12 px de large : on touche donc
// la ligne n'importe où, ou on y glisse le doigt ; l'étape la plus proche grossit et son nom s'écrit au-dessus, en grand. On
// lâche : on y va. On s'éloigne de la ligne avant de lâcher : rien ne se passe. La souris et le clavier gardent leurs clics.
const LOIN = 90; // écart à la ligne (px) au-delà duquel lâcher n'y va pas (valeur non validée, à l'œil)

/** ligne : la liste des étapes (boutons data-chap, nom court dans data-nom). Le choix passe par le clic du bouton visé. */
export function ligneAuDoigt(ligne) {
  const points = [...ligne.querySelectorAll('[data-chap]')];
  const bulle = document.createElement('p');
  bulle.className = 'sm-ligne-bulle';
  bulle.hidden = true;
  bulle.setAttribute('aria-hidden', 'true');
  ligne.after(bulle);
  let doigt = null, vise = null, laisser = false, lache = -1e9;

  function viser(ev) {
    const L = ligne.getBoundingClientRect();
    let b = null, mieux = Infinity;
    if (ev.clientY > L.top - LOIN && ev.clientY < L.bottom + LOIN) for (const p of points) {
      const r = p.getBoundingClientRect(), d = Math.abs((r.left + r.right) / 2 - ev.clientX);
      if (d < mieux) { mieux = d; b = p; }
    }
    if (b !== vise) { vise?.classList.remove('vise'); b?.classList.add('vise'); vise = b; if (b) bulle.textContent = b.dataset.nom; }
    bulle.hidden = !b;
    if (!b) return;
    // au-dessus du point, sans sortir du panneau
    const P = ligne.parentNode.getBoundingClientRect(), r = b.getBoundingClientRect(), k = P.width / (ligne.parentNode.offsetWidth || 1), l = bulle.offsetWidth;
    bulle.style.left = `${Math.max(0, Math.min(P.width / k - l, ((r.left + r.right) / 2 - P.left) / k - l / 2)).toFixed(0)}px`;
  }
  function finir(aller) {
    const b = vise;
    vise?.classList.remove('vise'); vise = null; doigt = null; bulle.hidden = true;
    if (aller && b) { laisser = true; b.click(); laisser = false; }
  }
  ligne.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' || doigt !== null) return;
    doigt = ev.pointerId; ligne.setPointerCapture?.(doigt); viser(ev);
  });
  ligne.addEventListener('pointermove', (ev) => { if (ev.pointerId === doigt) viser(ev); });
  ligne.addEventListener('pointerup', (ev) => { if (ev.pointerId === doigt) { lache = performance.now(); finir(true); } });
  ligne.addEventListener('pointercancel', (ev) => { if (ev.pointerId === doigt) finir(false); });
  // choisie à la souris, l'étape rend le clavier : sinon son nom restait affiché sur la ligne dès la première touche
  ligne.addEventListener('click', (ev) => { if (ev.detail) ev.target.closest('button')?.blur(); });
  // le clic que le navigateur envoie après le toucher vise le bouton sous le doigt, pas toujours celui qu'on a montré : ignoré
  ligne.addEventListener('click', (ev) => { if (!laisser && performance.now() - lache < 700) { ev.stopPropagation(); ev.preventDefault(); } }, true);
}
