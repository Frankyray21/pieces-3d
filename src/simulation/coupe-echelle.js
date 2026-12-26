// Coupe du trou (coupe.js) : barre d'échelle des vues de près (« 5 cm »). De tout près, rien ne dit la taille des pièces : la
// règle du tube (coupe-regle.js) s'efface, sa place est libre, et cette barre s'y pose. Sa longueur est vraie : elle est mesurée
// par la caméra elle-même, au point visé (projection de deux points), donc juste à toute distance et dans toute fenêtre.
// Elle ne passe jamais sur une pièce ni sur la légende (elle s'efface), et attend que la caméra se pose.
//
// creerEchelle(vue) rend { el, relire(), maj(…), liberer() }.
import * as THREE from 'three';
import './coupe-echelle.css';

const CM = [10, 5, 2, 1]; // longueurs possibles (cm)
const MIN = 46, MAX = 215; // longueur de la barre à l'écran (px, avant grossissement ; à l'œil)
const CALME = 0.35, FILE = 0.25; // s sans mouvement avant de se montrer ; grossissement par seconde au-delà duquel la caméra « file » (à l'œil)

export function creerEchelle(vue) {
  const el = document.createElement('p'), txt = document.createElement('b'), barre = document.createElement('i');
  el.className = 'sm-echelle'; el.setAttribute('aria-hidden', 'true'); el.append(txt, barre); vue.append(el);
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
  let vu = false, droite = false, gene = true, cm = 0, ecrit = 0, large = 0, avant = 0, calme = 0, legende = null, x0 = 0, x1 = 0, haut = 0;
  const montrer = (on) => { if (vu !== on) { vu = on; el.classList.toggle('vu', on); } };
  return {
    el,
    /** Places de la barre et de la légende, relues avec celles de la vue (au début d'une image, avant toute écriture) ; noms : ceux qui sont
     *  montrés (px de leur calque ; g : son grossissement). Un nom déjà écrit là y reste, la barre attend. */
    relire(noms, g) {
      const V = vue.getBoundingClientRect(), b = el.getBoundingClientRect();
      x0 = b.left - V.left; x1 = b.right - V.left; haut = b.top - V.top;
      legende ||= vue.querySelector('.sm-aides-legende');
      const q = legende && !legende.hidden ? legende.getBoundingClientRect() : null;
      gene = (!!q && q.width > 0 && q.left < b.right + 6 && q.right > b.left - 6 && q.top < b.bottom + 4 && q.bottom > b.top - 4)
        || (!vu && noms.some((n) => n.x0 * g < x1 + 6 && n.x1 * g > x0 - 6 && n.y0 * g < b.bottom - V.top + 4 && n.y1 * g > haut - 4));
    },
    /** À chaque image (rien d'alloué). on : la place est libre ; pivot : point visé ; objet : son axe x est l'axe du trou ; r : rayon des pièces (unités
     *  de la scène) ; bout : x où les pièces finissent (null : elles traversent la vue) ; parMetre : unités par mètre ; l, h : vue (px) ; g : grossissement ;
     *  dt (s ; 0 : image arrêtée) ; d : au coin droit. */
    maj(on, camera, pivot, objet, r, bout, parMetre, l, h, g, dt, d) {
      if (!on) { montrer(false); calme = 0; return; }
      if (droite !== d) { droite = d; el.classList.toggle('droite', d); }
      _a.copy(pivot).project(camera);
      _b.copy(pivot).addScaledVector(_d.setFromMatrixColumn(camera.matrixWorld, 0), 0.01).project(camera);
      const px = Math.abs(_b.x - _a.x) * 50 * l, parCm = (px * parMetre) / 100; // (px par unité ; par centimètre)
      if (dt > 0) calme = Math.abs(Math.log(px / (avant || px))) > FILE * dt ? 0 : calme + dt;
      avant = px;
      let mieux = 0;
      for (const c of CM) if (c * parCm <= 0.92 * MAX * g) { mieux = c; break; }
      if (mieux > cm || cm * parCm > MAX * g) cm = mieux; // (la plus longue qui tient ; 8 % de jeu : elle n'hésite pas entre deux)
      if (cm * parCm < MIN * g) { montrer(false); return; } // (trop loin : la règle du tube suffit)
      const w = Math.round(cm * parCm);
      if (w !== large) { large = w; barre.style.width = `${w}px`; }
      if (cm !== ecrit) { ecrit = cm; txt.textContent = `${cm}\u00a0cm`; }
      // le bas des pièces, au droit de la barre : l'axe, et le rayon dessous
      objet.worldToLocal(_a.copy(pivot)); _a.set(_a.x, 0, 0).applyMatrix4(objet.matrixWorld);
      _b.copy(_a).addScaledVector(_d.set(1, 0, 0).transformDirection(objet.matrixWorld), 30 / px).project(camera); _a.project(camera);
      const ax = ((_a.x + 1) / 2) * l, ay = ((1 - _a.y) / 2) * h, dx = ((_b.x + 1) / 2) * l - ax, dy = ((1 - _b.y) / 2) * h - ay;
      const pente = Math.abs(dx) > 6 ? dy / dx : 0, ep = r * px * Math.hypot(1, pente), bas = ep + ay + Math.max(pente * (x0 - ax), pente * (x1 - ax));
      const libre = bas < haut - 4 || (bout != null && ((_b.set(bout, 0, 0).applyMatrix4(objet.matrixWorld).project(camera).x + 1) / 2) * l + 1.2 * r * px < x0);
      montrer(!gene && libre && (dt > 0 ? calme > CALME : true));
    },
    liberer() { el.remove(); },
  };
}
