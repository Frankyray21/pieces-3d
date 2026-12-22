// « Suis la goutte » : les étapes du chemin de l'eau dans la tête (chapitre 4), nommées l'une après l'autre. Une goutte claire fait
// tout le trajet pendant le chapitre (eau-tete.js : la lueur blanche de l'eau) ; une étiquette, sous la pièce, dit où elle passe :
// « 6/10 · Through the indicator bushing (par la bague indicatrice) ». Anglais d'abord, comme les autres noms (coupe-noms.js).
//
// L'étiquette reste sous le dessin, à l'écart des noms des pièces (posés au-dessus) ; elle garde sa place le temps d'être lue (TENIR),
// même si la goutte va plus vite entre deux pièces voisines, puis elle passe à l'étape suivante.
import * as THREE from 'three';
import './eau-etapes.css';

const TENIR = 0.95; // s : temps de lecture d'une étape, au moins (valeur non validée, à l'œil)
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

export function creerGoutte(vue) {
  const calque = document.createElement('div');
  calque.className = 'sm-goutte';
  calque.setAttribute('aria-hidden', 'true');
  calque.innerHTML = '<u></u><i></i><p><span></span><b></b><small></small></p>';
  vue.appendChild(calque);
  const [trait, point, boite] = calque.children, [num, en, fr] = boite.children;
  const _v = new THREE.Vector3();
  let n = -1, tenu = 0, vu = false, w = 0, haut = 0, lVu = 0, x = 0, y = 0;
  const montrer = (on) => { if (on !== vu) { vu = on; calque.classList.toggle('vu', on); } };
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
      const E = eau.etapes, f = eau.front(), i = Math.max(0, E.findIndex((q) => q.id === f.id));
      tenu += o.dt;
      const avant = n;
      if (n < 0 || i < n || i > n + 3 || !(o.dt > 0)) n = i; else if (i > n && tenu >= TENIR) n++;
      if (n !== avant || l !== lVu) {
        if (n !== avant) tenu = 0;
        lVu = l;
        num.textContent = `${n + 1}/${E.length}`; en.textContent = E[n].en; fr.textContent = E[n].nom;
        w = boite.offsetWidth; haut = boite.offsetHeight;
      }
      const g = ecran(eau, o.camera, f.x, f.r, l, h), a = ecran(eau, o.camera, E[n].x, E[n].r, l, h);
      if (!a || a.x < -40 || a.x > l + 40) { montrer(false); return null; }
      // boîte : sous le dessin, au droit de l'étape ; elle glisse d'une étape à l'autre, sans toucher les cartes posées en bas
      const ax = borne(a.x, 14, l - 14), bas = (b) => Math.min(h - haut - 8, Math.max(o.bords.bas(b), o.bords.bas(b + w)) + 15); // (de très près : l'étiquette reste dans la vue)
      let bx = borne(ax - 0.35 * w, 8, l - w - 8), by = bas(bx);
      for (const z of o.zones) if (z.y0 > h * 0.5 && bx < z.x1 + 6 && bx + w > z.x0 - 6 && by < z.y1 + 6 && by + haut > z.y0 - 6) { bx = z.x0 > l / 2 ? z.x0 - w - 8 : z.x1 + 8; by = bas(bx); }
      const k = vu && o.dt > 0 ? 1 - Math.exp(-o.dt * 11) : 1;
      x += (bx - x) * k; y += (by - y) * k;
      montrer(true);
      boite.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const x0 = borne(ax, x + 10, x + w - 10), dx = ax - x0, dy = a.y - y;
      trait.style.transform = `translate(${x0.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)}deg)`;
      trait.style.width = `${Math.hypot(dx, dy).toFixed(1)}px`;
      point.style.opacity = g && g.x > 4 && g.x < l - 4 ? 1 : 0;
      if (g) point.style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px)`;
      const y0 = Math.min(o.bords.bas(0), o.bords.bas(l));
      return { x0: 0, x1: l, y0, y1: h, trait: false };
    },
  };
}
