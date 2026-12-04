// Mise à jour d'un bloc HTML sans le reconstruire : seuls les textes et les attributs qui changent sont réécrits, et
// les nœuds qui ne correspondent plus sont remplacés. L'écran ERIS change ses valeurs (pressions, vitesses, cadrans)
// dix fois par seconde pendant le forage ; innerHTML refaisait tout le bloc, ses images et sa mise en page.
const modele = typeof document !== 'undefined' ? document.createElement('template') : null;

/** Le contenu de el devient html. */
export function morph(el, html) {
  modele.innerHTML = html;
  accorder(el, modele.content);
}

function accorder(a, b) {
  const ca = a.childNodes, cb = b.childNodes;
  for (let i = 0; i < cb.length; i++) {
    const nb = cb[i], na = ca[i];
    if (!na) { a.appendChild(nb.cloneNode(true)); continue; }
    if (na.nodeType !== nb.nodeType || na.nodeName !== nb.nodeName) { a.replaceChild(nb.cloneNode(true), na); continue; }
    if (nb.nodeType !== 1) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; continue; }
    for (let k = na.attributes.length - 1; k >= 0; k--) {
      const n = na.attributes[k].name;
      if (!nb.hasAttribute(n)) na.removeAttribute(n);
    }
    for (const { name, value } of nb.attributes) if (na.getAttribute(name) !== value) na.setAttribute(name, value);
    accorder(na, nb);
  }
  while (ca.length > cb.length) a.removeChild(a.lastChild);
}
