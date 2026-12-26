// Carte qui n'attend plus un clic (François, 2026-12-25 : « pas trop de clique ») : sans réponse, son bouton principal fait le
// geste lui-même ; un trait se remplit dessous pour le dire. La souris qui passe sur la carte, le doigt ou une touche l'arrête :
// la carte attend alors comme avant. Mouvements réduits (réglage du système) : pas de trait, elle attend toujours un clic.
import './compte.css';

const GESTES = ['pointermove', 'pointerdown', 'wheel', 'keydown'];
/** carte, bouton : la carte ouverte et son bouton ; s : durée (s) ; agir() : ce que le bouton fait. Rend de quoi l'arrêter
 *  (à appeler aussi en fermant la carte). Onglet caché : le navigateur garde la fin pour le retour. */
export function compter(carte, bouton, s, agir) {
  const arreter = () => {
    bouton.classList.remove('sm-compte');
    bouton.removeEventListener('animationend', fin);
    for (const e of GESTES) carte.removeEventListener(e, geste);
  };
  function geste(ev) { if (ev.type !== 'pointermove' || ev.movementX || ev.movementY) arreter(); }
  function fin(ev) { if (ev.target === bouton) { arreter(); agir(); } }
  bouton.style.setProperty('--compte', `${s}s`);
  bouton.classList.add('sm-compte');
  bouton.addEventListener('animationend', fin);
  for (const e of GESTES) carte.addEventListener(e, geste, { passive: true });
  return arreter;
}
