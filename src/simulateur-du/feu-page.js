// Incendie sur la foreuse, dans la page (scénario « La foreuse prend feu ») : relie la logique (feu.js) et l'image
// (feu-effets.js) à la scène, aux deux travailleurs, au panneau de la mission et à la démonstration. main.js n'en appelle
// que les entrées ci-dessous.
//
// L'opérateur (T1) se déplace à pied, la caméra à ses yeux en vue de l'opérateur : par la galerie libre quand il s'éloigne
// (p. 51, étape 6 ; p. 54), puis à 4 m des flammes, extincteur en main (p. 53). L'aide (T2) quitte la zone quand le système
// est activé.
import * as THREE from 'three';
import { nouveauFeu, pasFeu, repondreFeu, gesteActionneur, panneauFeu, interdit, brule, MESSAGES } from './feu.js';
import { creerFlammes, FOYER } from './feu-effets.js';
import { t } from './i18n.js';

// Places au sol, écart au marquage du trou (m) : recul, d'où la foreuse se voit encore ; surveillance, à 4 m du foyer ;
// aide (en contournant le trou déjà foré). SORTI : reculé jusque-là à pied, l'opérateur a pris l'issue. LOIN : jet inutile.
const RECUL = [8.5, 1.95], VEILLE = [-2.6, 2.15], AIDE = [[7.2, -2.15], [9.4, -1.3]], SORTI = 7.5, LOIN = 6;

/**
 * ctx, partie() : partie en cours ; T1, T2, gT1, gT2 : travailleurs et leurs gestes ; marcheur : marche.js ; cible :
 * marquage du trou ; suivre() : la caméra suit l'opérateur s'il est en vue de l'opérateur ; quitterMarche() : l'apprenant
 * qui marche rend l'opérateur au simulateur, là où il est ; surChange() : panneau et console à rafraîchir.
 */
export function creerIncendie({ scene, machine, hToit, leger, camera, ctx, partie, T1, T2, gT1, gT2, marcheur, cible, rendu, toast, suivre, quitterMarche, surChange }) {
  const flammes = creerFlammes({ scene, machine, hToit, leger });
  const foyer = (v = new THREE.Vector3()) => machine.localToWorld(v.copy(FOYER));
  const base = new THREE.Vector3(), bout = new THREE.Vector3(), droite = new THREE.Vector3();
  let pres = false;   // l'apprenant marche contre la foreuse en feu

  const dire = (nom) => { const M = MESSAGES[nom]; if (M) toast(t(M[0]), M[1]); };
  const debout = (o) => { const p = o.userData.posture || 'debout'; return p === 'debout' ? [] : [{ de: p, vers: 'debout', duree: 0.4 }]; };
  function aller([dx, z], v) {
    if (!T1) return;
    quitterMarche();
    gT1.faire([...debout(T1), { marche: marcheur.chemin({ x: T1.position.x, z: T1.position.z }, { x: cible.x + dx, z }), v, fin: 'debout', regard: foyer() }]);
    suivre();
  }
  /** Le message d'un geste ou d'une réponse, et ce que les travailleurs en font. */
  function suite(nom) {
    if (nom === 'issue') aller(RECUL, 1.5);
    if (nom === 'pris') aller(VEILLE, 1.6);
    if (nom === 'active' && T2) gT2.faire([...debout(T2), { marche: AIDE.map(([dx, z]) => [cible.x + dx, z]), v: 1.4, fin: 'debout', regard: foyer() }]);
    if (nom) dire(nom);
    const P = partie();
    if (P && !P.fini) P.pas(0);
    surChange();
  }

  return {
    flammes,
    /** Nouveau scénario : le feu part après 4 à 10 s de marche, et reprend 4 à 8 s après l'arrivée avec l'extincteur. */
    lancer(def) {
      ctx.feu = def?.feu ? nouveauFeu(4 + Math.random() * 6, 4 + Math.random() * 4) : null;
      flammes.vider(); pres = false;
    },
    /** À chaque pas d'un scénario en cours. */
    pas(dt) {
      if (!ctx.feu) return;
      if (T1) { foyer(base); ctx.feu.loin = Math.hypot(T1.position.x - base.x, T1.position.z - base.z) > LOIN; }
      pasFeu(ctx, partie(), dt);
    },
    /** Image du feu, à chaque pas de la simulation (scénario fini aussi : la fumée se dissipe). */
    image(dt) {
      let jet = null;
      if (ctx.feu?.jet) {
        // bout de l'extincteur : devant l'opérateur, à droite sous ses yeux
        camera.getWorldDirection(bout); droite.crossVectors(bout, camera.up).normalize();
        const yeux = T1 && Math.hypot(camera.position.x - T1.position.x, camera.position.z - T1.position.z) < 0.5;
        if (yeux || !T1) bout.multiplyScalar(0.45).addScaledVector(droite, 0.22).add(camera.position).y -= 0.3;
        else bout.set(T1.position.x + Math.sin(T1.rotation.y) * 0.45, T1.position.y + 1.15, T1.position.z + Math.cos(T1.rotation.y) * 0.45);
        jet = { de: bout, vers: foyer(base) };
      }
      if (flammes.maj(dt, ctx.feu, jet)) rendu.demander();
    },
    taille: (hPx, fov) => { if (flammes.vivantes()) flammes.taille(hPx, fov); },
    /** Pour sons.js : force du feu (0 à 1), poudre qui sort. */
    son: () => ({ feu: brule(ctx) ? 0.35 + 0.65 * ctx.feu.force : 0, poudre: !!ctx.feu && (!!ctx.feu.jet || (ctx.feu.decharge > 0 && !ctx.feu.eteint)) }),
    /** Geste sur l'actionneur de la console (apprenant ou démonstration). */
    actionneur: (geste) => suite(gesteActionneur(ctx, partie(), geste)),
    panneau: (esc) => panneauFeu(ctx, t, esc),
    /** Réponses du panneau de la mission. Au clavier, le focus reste au panneau : question ou bouton suivant. */
    brancher(hote) {
      hote.querySelectorAll('[data-feu]').forEach((b) => b.addEventListener('click', (ev) => {
        suite(repondreFeu(ctx, partie(), b.dataset.feu));
        if (!ev.detail) hote.querySelector('[data-feu]')?.focus({ preventScroll: true });
      }));
    },
    /** Eau demandée sur le feu : refusée, et vrai. */
    eau() {
      if (!brule(ctx) || !partie() || partie().fini) return false;
      partie().evenement({ type: 'feu-eau' });
      dire('eau');
      return true;
    },
    /** L'apprenant marche (q : où il est ; dans : contre la foreuse ou sous le mât). */
    marche(q, dans) {
      const F = ctx.feu, P = partie();
      if (!F || !P || P.fini) return;
      const p = dans && interdit(ctx);
      if (p && !pres) { P.evenement({ type: 'feu-risque' }); dire('approche'); }
      pres = p;
      if (F.actif && !F.issue && q.x > cible.x + SORTI) { repondreFeu(ctx, P, 'galerie'); dire('issue'); surChange(); }
    },
    /** Où regarde l'opérateur : le foyer, une fois qu'il s'est éloigné ; sinon null (rien n'attire l'œil sur le feu). */
    regard: () => (ctx.feu?.issue ? foyer() : null),
    /** Démonstration : c'est la réaction qui est montrée ; le doigt attend que le feu se voie. */
    attendre(g) {
      const F = ctx.feu;
      if (!F) return false;
      if (g.k === 'estop' && g.on) return !(F.parti && F.age > 2.2);
      return g.sel === '#m-feu-viser' && (!F.foyer || F.ageFoyer < 1.8 || !!F.loin);
    },
  };
}
