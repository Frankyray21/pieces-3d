// Coupe du trou (coupe.js) : « Capture d'écran » donne la vue montrée, avec ses noms et la phrase de l'étape (elle donnait
// la foreuse, cachée derrière la coupe agrandie). Le dessin est copié de sa toile, qui garde la dernière image ; ce qui est
// écrit par-dessus est une copie du document, posée dans une image SVG avec les styles et les polices de la page, à la même
// taille de fenêtre. Un navigateur qui refuse de relire cette image (Safari) donne le dessin seul.
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const enDonnees = (blob) => new Promise((ok, non) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = non; l.readAsDataURL(blob); });
// ni boutons, ni repère, ni consignes : une image à projeter ou à coller dans un document
const SANS = `*, *::before, *::after { animation: none !important; transition: none !important; }
  .sm-coupe { background: none !important; border-color: transparent !important; box-shadow: none !important; }
  .sm-coupe :is(.sm-btn, .sm-repere, .sm-coupe-geste, .sm-coupe-avis, .sm-coupe-cadrages, .sm-seq-barre, .sm-seq-info > small, .sm-coupe-tete) { visibility: hidden !important; }`;

let polices = null; // règles @font-face des polices chargées, fichiers compris
async function lirePolices() {
  const cle = (f) => [f.family.replace(/["']/g, ''), f.weight, f.style, (f.unicodeRange || '').replace(/\s/g, '').toLowerCase()].join('|');
  const la = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => cle(f).split('|').slice(0, 3).join('|')));
  const regles = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].filter((r) => r.type === 5).map((r) => [r, s.href || document.baseURI]); } catch { return []; } });
  const l = await Promise.all(regles.map(async ([r, base]) => {
    const v = (n) => r.style.getPropertyValue(n), plage = v('unicode-range');
    if (!la.has([v('font-family').replace(/["']/g, ''), v('font-weight') || 'normal', v('font-style') || 'normal'].join('|')) || (plage && !/U\+0{0,4}-|U\+0?0?0?0-/i.test(plage))) return '';
    const u = /url\(["']?([^"')]+)/.exec(v('src'))?.[1];
    if (!u) return '';
    const d = u.startsWith('data:') ? u : await fetch(new URL(u, base)).then((x) => (x.ok ? x.blob() : Promise.reject(x.status))).then(enDonnees);
    return `@font-face { font-family: ${v('font-family')}; font-weight: ${v('font-weight') || 'normal'}; font-style: ${v('font-style') || 'normal'}; src: url(${d}); }`;
  }).map((p) => p.catch(() => '')));
  return l.join('\n');
}

/** Image PNG (Blob) de la vue de la coupe et de la phrase qui l'accompagne. panneau : fenêtre de la coupe ; toile : son dessin. */
export async function imageDeCoupe(panneau, toile) {
  const P = panneau.getBoundingClientRect(), T = toile.getBoundingClientRect(), seq = panneau.querySelector('.sm-seq').getBoundingClientRect();
  const bas = Math.max(T.bottom, seq.height ? seq.bottom : 0), k = Math.max(1, Math.min(2, toile.width / T.width));
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.round(T.width * k); c.height = Math.round((bas - T.top) * k);
  g.scale(k, k); g.translate(-T.left, -T.top);
  const fond = g.createLinearGradient(0, P.top, 0, P.bottom); // (dégradé du panneau : ecran.css)
  fond.addColorStop(0, '#56636f'); fond.addColorStop(1, '#3c4651');
  g.fillStyle = fond; g.fillRect(T.left, T.top, T.width, bas - T.top);
  g.drawImage(toile, T.left, T.top, T.width, T.height);
  const enImage = () => new Promise((ok) => c.toBlob(ok, 'image/png'));
  const seul = document.createElement('canvas'); seul.width = c.width; seul.height = c.height; seul.getContext('2d').drawImage(c, 0, 0);
  try {
    // copie de ce qui est écrit, prise tout de suite (la vue continue pendant que l'image se prépare)
    let copie = panneau.cloneNode(true);
    copie.querySelectorAll('canvas').forEach((x) => x.remove());
    copie.inert = false;
    for (let a = panneau.parentElement; a && a !== document.body; a = a.parentElement) { const p = a.cloneNode(false); p.style.setProperty('background', 'none', 'important'); p.append(copie); copie = p; }
    const styles = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].filter((r) => r.type !== 5).map((r) => r.cssText); } catch { return []; } }).join('\n');
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), l = innerWidth, h = innerHeight;
    svg.setAttribute('width', l); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${l} ${h}`);
    const cadre = document.createElementNS(NS, 'foreignObject'), corps = document.createElement('div'), st = document.createElement('style');
    cadre.setAttribute('width', l); cadre.setAttribute('height', h);
    const sb = getComputedStyle(document.body);
    corps.style.cssText = `position:relative;width:${l}px;height:${h}px;font:${sb.font};color:${sb.color}`;
    st.textContent = `${await (polices ||= lirePolices())}\n${styles}\n${SANS}`;
    corps.append(st, copie); cadre.append(corps); svg.append(cadre);
    const im = new Image();
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    await im.decode();
    const essai = document.createElement('canvas'); essai.width = essai.height = 8;
    essai.getContext('2d').drawImage(im, 0, 0, 8, 8); await attendre(150); // (les polices de l'image arrivent après son premier dessin)
    g.drawImage(im, 0, 0, l, h);
    return await enImage();
  } catch (e) {
    console.warn('Capture de la coupe : le dessin seul.', e);
    return new Promise((ok) => seul.toBlob(ok, 'image/png'));
  }
}
