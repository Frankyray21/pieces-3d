// Repères posés sur la vue de la coupe (reperesProf de coupe.js : profondeurs, « Fond 150 m », numéros des tiges) et textes dont
// les chiffres défilent. Le document n'est touché que si quelque chose change, et aucune taille n'est lue juste après une
// écriture : avant, un repère sans place dans la vue était créé, mesuré et retiré à chaque image.

/** Même phrase aux chiffres près (« Fond 149,8 m » et « Fond 149,9 m ») : rien d'alloué. */
function memeTournure(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a.charCodeAt(i), y = b.charCodeAt(i);
    if (x !== y && (x < 48 || x > 57 || y < 48 || y > 57)) return false;
  }
  return true;
}

/** Cadence d'un texte dont les chiffres défilent : rend vrai quand il faut écrire txt. Phrase nouvelle : tout de suite ; chiffres
 *  seuls : cinq fois par seconde au plus (pas, s : valeur non validée ; au-delà on ne les lit plus). La dernière valeur finit
 *  toujours écrite : chaque image compare au texte montré. */
export function creerCadence(pas = 0.2) {
  let vu = null, t = -1;
  return (txt, now) => {
    if (txt === vu || (vu !== null && txt && now - t < pas && now >= t && memeTournure(txt, vu))) return false;
    vu = txt; t = now;
    return true;
  };
}

/** Repères d'un calque : un élément par repère, gardé d'une image à l'autre (même texte, même élément). */
export function creerMarques(calque) {
  const tailles = new Map(); // classe → texte → [largeur, hauteur] (px du calque)
  const parTexte = new Map(); // classe → texte → éléments posés
  const posees = [], libres = []; // repères montrés, éléments à reprendre
  let jauge = null, image = 0, now = 0, l0 = 0, h0 = 0, ech0 = 0;
  const range = (M, a, b, neuf) => { let c = M.get(a); if (!c) M.set(a, c = new Map()); let v = c.get(b); if (v === undefined && neuf) c.set(b, v = neuf()); return v; };
  // (police arrivée après la première mesure : tailles relues)
  globalThis.document?.fonts?.ready?.then(() => tailles.clear());
  return {
    /** Début de l'image : vue l × h (px du calque), grossissement ech, heure (s). */
    debut(l, h, ech, t) {
      image++; now = t;
      if (l !== l0 || h !== h0 || ech !== ech0) { l0 = l; h0 = h; ech0 = ech; tailles.clear(); }
    },
    /** Taille [largeur, hauteur] du repère txt de la classe cl : mesurée une fois par tournure (les chiffres ont tous la même
     *  largeur dans IBM Plex Mono), puis gardée. */
    taille(txt, cl) {
      let t = range(tailles, cl, txt);
      if (t) return t;
      const g = txt.replace(/\d/g, '0');
      t = range(tailles, cl, g);
      if (!t) {
        jauge ||= document.createElement('span');
        jauge.textContent = txt; jauge.className = cl;
        calque.appendChild(jauge);
        t = [jauge.offsetWidth, jauge.offsetHeight];
        jauge.remove();
        if (t[0]) range(tailles, cl, g, () => t); // (calque caché : rien à garder)
      }
      if (t[0]) range(tailles, cl, txt, () => t);
      return t;
    },
    /** Pose le repère txt (classe cl) à l'ancre (ax, ay), trait de lg px, décalé de dx px (placerRepere de coupe.js). */
    poser(txt, cl, { lg, dx }, ax, ay) {
      const meme = range(parTexte, cl, cl === 'fond' ? '' : txt, () => []); // (le fond : toujours le même élément)
      let m = null;
      for (const q of meme) if (q.image !== image) { m = q; break; }
      if (!m) {
        m = libres.pop() || { el: document.createElement('span'), txt: null, cl: null, lg: NaN, dx: NaN, ax: NaN, ay: NaN, decale: null, image: 0, t: 0, meme: null };
        m.t = -1; m.meme = meme; meme.push(m); posees.push(m);
      }
      m.image = image;
      if (m.txt !== txt && (m.t < 0 || now - m.t >= 0.2 || now < m.t)) { m.txt = m.el.textContent = txt; m.t = now; } // (profondeur du fond : cinq fois par seconde)
      if (m.cl !== cl) m.cl = m.el.className = cl;
      if (m.lg !== lg) { m.lg = lg; m.el.style.setProperty('--l', `${lg}px`); }
      if (m.dx !== dx) { m.dx = dx; m.el.style.setProperty('--dx', `${dx}px`); }
      if (m.decale !== dx > 3) { m.decale = dx > 3; m.el.toggleAttribute('data-decale', m.decale); } // trait au milieu de la boîte : pas de bord de couleur à gauche
      if (m.ax !== ax || m.ay !== ay) { m.ax = ax; m.ay = ay; m.el.style.transform = `translate(${ax}px, ${ay}px)`; }
      if (m.el.parentNode !== calque) calque.appendChild(m.el);
    },
    /** Fin de l'image : les repères qui n'y ont plus de place sont retirés, leur élément servira au prochain. */
    fin() {
      let n = 0;
      for (const m of posees) {
        if (m.image === image) { posees[n++] = m; continue; }
        m.el.remove(); m.meme.splice(m.meme.indexOf(m), 1); m.meme = null; libres.push(m);
      }
      posees.length = n;
    },
  };
}
