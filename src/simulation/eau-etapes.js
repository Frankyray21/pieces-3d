// « Suis la goutte » : le chemin de l'eau dans la tête (chapitre 4), en cinq arrêts nommés l'un après l'autre. Une goutte claire fait
// tout le trajet pendant le chapitre (eau-tete.js : la lueur blanche de l'eau) ; une étiquette, sous la pièce, dit où elle passe :
// « 4 · Through the bushing, past the ball (par la bague, autour de la bille) ». Anglais d'abord, comme les autres noms
// (coupe-noms.js). Le trait va de l'étiquette à la goutte : l'œil la retrouve toujours.
//
// L'étiquette reste sous le dessin, à l'écart des noms des pièces (posés au-dessus) ; elle ne bouge pas pendant un arrêt. À la fin,
// la caméra a reculé sur toute la tête : les cinq numéros se posent sur le trajet.
import * as THREE from 'three';
import './eau-etapes.css';

const borne = (v, a, b) => Math.max(a, Math.min(b, v));

export function creerGoutte(vue) {
  const calque = document.createElement('div');
  calque.className = 'sm-goutte';
  calque.setAttribute('aria-hidden', 'true');
  calque.innerHTML = `<u></u><i></i><p><span></span><b></b><small></small></p>${[1, 2, 3, 4, 5].map((n) => `<em>${n}</em>`).join('')}`;
  vue.appendChild(calque);
  const [trait, point, boite, ...numeros] = calque.children, [num, en, fr] = boite.children;
  const _v = new THREE.Vector3();
  let n = -1, vu = false, w = 0, haut = 0, lVu = 0, x = 0, y = 0;
  const montrer = (on) => { if (on !== vu) { vu = on; calque.classList.toggle('vu', on); } };
  let bilan = false; // fin du chapitre : les cinq arrêts numérotés, sur tout le trajet
  /** Point (x, r) de l'eau à l'écran, du côté le plus bas (px du calque) ; null : hors de la vue. */
  function ecran(eau, camera, px, pr, l, h) {
    let b = null;
    for (const s of [1, -1]) {
      eau.lieu(_v, px, s * pr).project(camera);
      const p = { x: ((_v.x + 1) / 2) * l, y: ((1 - _v.y) / 2) * h };
      if (_v.z < 1 && (!b || p.y > b.y)) b = p;
    }
    return b;
  }
  return {
    cacher() { montrer(false); n = -1; },
    /** o : { on, eau (TT.eau), camera, l, h (calque), bords (bordsCylindre), zones (places prises), dt (s ; 0 : image arrêtée) }.
     *  Rend la place à laisser libre (sous le dessin), ou null. */
    maj(o) {
      const { eau, l, h } = o;
      if (!o.on || !o.bords) { this.cacher(); return null; }
      const E = eau.arrets, f = eau.front(), avant = n;
      n = Math.max(0, f.arret);
      if (n !== avant || l !== lVu) {
        lVu = l;
        num.textContent = n + 1; en.textContent = E[n].en; fr.textContent = E[n].nom;
        w = boite.offsetWidth; haut = boite.offsetHeight;
      }
      const g = ecran(eau, o.camera, f.x, f.r, l, h), a = ecran(eau, o.camera, E[n].x, E[n].r, l, h);
      if (f.fin > 0.5 !== bilan) { bilan = !bilan; calque.classList.toggle('bilan', bilan); }
      if (bilan) numeros.forEach((el, i) => { const q = ecran(eau, o.camera, E[i].x, E[i].r, l, h); if (q) el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`; });
      if (!a || a.x < -40 || a.x > l + 40) { montrer(false); return null; }
      // boîte : sous le dessin, au droit de l'étape ; elle glisse d'une étape à l'autre, sans toucher les cartes posées en bas
      const ax = borne(a.x, 14, l - 14), bas = (b) => Math.min(h - haut - 8, Math.max(o.bords.bas(b), o.bords.bas(b + w)) + 15); // (de très près : l'étiquette reste dans la vue)
      let bx = borne(ax - 0.35 * w, 8, l - w - 8), by = bas(bx);
      for (const z of o.zones) if (z.y0 > h * 0.5 && bx < z.x1 + 6 && bx + w > z.x0 - 6 && by < z.y1 + 6 && by + haut > z.y0 - 6) { bx = z.x0 > l / 2 ? z.x0 - w - 8 : z.x1 + 8; by = bas(bx); }
      const k = vu && o.dt > 0 ? 1 - Math.exp(-o.dt * 11) : 1;
      x += (bx - x) * k; y += (by - y) * k;
      montrer(true);
      boite.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const p = g || a, gx = borne(p.x, 4, l - 4), x0 = borne(gx, x + 10, x + w - 10), dx = gx - x0, dy = p.y - y;
      trait.style.transform = `translate(${x0.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)}deg)`;
      trait.style.width = `${Math.hypot(dx, dy).toFixed(1)}px`;
      point.style.opacity = g && !f.cache && g.x > 4 && g.x < l - 4 ? 1 : 0; // (elle passe derrière un verrou, pas dessus)
      if (g) point.style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px)`;
      const y0 = Math.min(o.bords.bas(0), o.bords.bas(l));
      return { x0: 0, x1: l, y0, y1: h, trait: false };
    },
  };
}
