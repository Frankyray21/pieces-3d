// Papier imprimé manipulé (carte de forage, fiche d'inspection) : deux faces et leur tranche d'après une même déformation ;
// les faces sont les pages du PDF publiées, nettes. La saleté est posée sur l'image, dans les marges et là où la main tient la
// feuille (doigts gras, coins ternis) ; le texte reste lisible. Les plis sont dans la forme, jamais dessinés sur l'imprimé.
import * as THREE from 'three';
import { hasard, toile, bruit, lisse, voile, frottis } from './plastique.js';

// Texture chargée après coup : la visionneuse (rendu à la demande) doit redessiner.
const redessiner = () => window.dispatchEvent(new Event('pieces3d:redessiner'));
const sources = new Map(), pages = new Map();
/**
 * Niveaux réduits d'une page imprimée, calculés sur ses valeurs d'écran puis un peu accentués. Ceux de la carte graphique
 * moyennent la lumière : un trait noir fin sur du blanc y pâlit et le petit texte devient gris à la distance d'ouverture.
 */
function niveaux(image) {
  const out = []; let W = image.width, H = image.height, avant = image;
  for (let k = 0; ; k++) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: k > 0 });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(avant, 0, 0, W, H);
    avant = c;
    if (k && k < 5) { // accentuation : la page moins sa moyenne sur 3 × 3 ; l'original reste la source du niveau suivant
      const net = document.createElement('canvas'); net.width = W; net.height = H;
      const im = g.getImageData(0, 0, W, H), s = im.data, d = new Uint8ClampedArray(s), f = k === 1 ? 0.45 : 0.7;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (let q = (y * W + x) * 4, e = q + 3; q < e; q++) {
        const m = (s[q - 4] + s[q + 4] + s[q - 4 * W] + s[q + 4 * W]) * 0.25;
        d[q] = s[q] + f * (s[q] - m);
      }
      net.getContext('2d').putImageData(new ImageData(d, W, H), 0, 0); out.push(net);
    } else out.push(c);
    if (W === 1 && H === 1) return out;
    W = Math.max(1, W >> 1); H = Math.max(1, H >> 1);
  }
}
/** Empreinte de doigt gras : ovale de crêtes courbes, inégalement appuyé. x, y (px), r demi-hauteur, a angle. */
function doigt(g, h, x, y, r, a, f) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(0.72, 1);
  const d = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); d.addColorStop(0, `rgba(96,86,72,${f * 0.7})`); d.addColorStop(0.55, `rgba(96,86,72,${f * 0.4})`); d.addColorStop(1, 'rgba(96,86,72,0)');
  g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, r * 0.95, 0, 7); g.clip();
  const cx = r * 0.15 * (h() - 0.5), cy = r * 0.35; g.lineWidth = r * 0.045;
  for (let k = 1; k < 17; k++) for (let i = 0; i < 26; i++) { const t = (i / 26) * 6.283, R = r * 0.085 * k; if (h() < 0.55) continue; g.strokeStyle = `rgba(70,60,48,${f * 0.35 * h()})`; g.beginPath(); g.ellipse(cx, cy, R, R * 1.25, 0, t, t + 0.25); g.stroke(); }
  g.restore();
}
/** Saleté d'une page tenue à la main : doigts sur les bords libres et le bas, coins ternis, poussière fine frottée. moities : feuille pliée. */
function salir(image, graine, moities) {
  const c = document.createElement('canvas'), L = c.width = image.width, H = c.height = image.height, g = c.getContext('2d'), h = hasard(graine), K = H / 215.9; // px par mm
  g.drawImage(image, 0, 0); g.globalCompositeOperation = 'multiply';
  const W = moities ? L / 2 : L, n = moities ? 2 : 1;
  voile(g, L, H, [150, 138, 118], (u, v, b) => {
    const x = (u * n) % 1, s = moities ? (u < 0.5 ? x : 1 - x) : Math.min(x, 1 - x), d = Math.min(s * W / K, v * 215.9, (1 - v) * 215.9); // distance au bord libre, mm
    const coin = Math.hypot(Math.min(s * W / K, 60), Math.min(v * 215.9, (1 - v) * 215.9, 60)), pliure = moities ? Math.abs(u - 0.5) * L / K : 99;
    return (0.25 + 0.75 * lisse(0.3, 0.85, b)) * (0.13 * lisse(5, 0, d) + 0.2 * lisse(22, 0, coin)) + 0.05 * lisse(0.5, 0.8, b) + 0.4 * (0.3 + b) * lisse(1, 0, pliure);
  }, { graine, p: 14, q: 20, o: 6, l: 1024, h: 1024 });
  for (let m = 0; m < n; m++) { // pouce sur le bord libre, deux ou trois doigts au bas, un frottement
    const libre = moities ? (m ? L - 9 * K : 9 * K) : (h() < 0.5 ? 9 * K : L - 9 * K), sens = libre < L / 2 ? 1 : -1;
    doigt(g, h, libre - 1.5 * K * sens, H * (0.62 + 0.1 * h()), 10 * K, sens * 1.25, 0.26); doigt(g, h, libre - 3 * K * sens, H * (0.76 + 0.05 * h()), 8.5 * K, sens * 1.1, 0.15);
    for (let i = 0; i < 2; i++) doigt(g, h, W * m + W * (0.3 + 0.5 * h()), H - (4 + 4 * h()) * K, 8 * K, 0.5 * (h() - 0.5), 0.15);
  }
  frottis(g, L, H, 6 * n, 16 * K, '130,122,110', { graine: graine + 1, force: 0.2, e: 0.25 * K, penche: 0.6 });
  g.globalCompositeOperation = 'source-over';
  return c;
}
/** Page publiée `nom` de la fiche `eq` ; moitie : 0 gauche, 1 droite, null : page entière. Les deux moitiés partagent l'image. */
function page(eq, nom, moitie) {
  if (typeof document === 'undefined') return null;
  const cle = `${eq}|${nom}`, clef = `${cle}|${moitie}`;
  if (!sources.has(cle)) {
    const s = { attente: [], mip: null };
    sources.set(cle, s);
    new THREE.ImageLoader().load(`${(import.meta.env && import.meta.env.BASE_URL) || './'}equipment/${eq}/pages/${nom}.webp`, (image) => { s.mip = niveaux(salir(image, eq.length * 31 + nom.charCodeAt(2), moitie != null)); s.attente.forEach((f) => f()); redessiner(); });
  }
  if (!pages.has(clef)) {
    const s = sources.get(cle), t = new THREE.Texture();
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = false;
    if (moitie != null) { t.repeat.set(0.5, 1); t.offset.set(moitie * 0.5, 0); }
    const pret = () => { t.image = s.mip[0]; t.mipmaps = s.mip; t.needsUpdate = true; };
    if (s.mip) pret(); else s.attente.push(pret);
    pages.set(clef, t);
  }
  return pages.get(clef);
}

/** Relief : grain du papier non couché, fibres très fines ; aucun pli dessiné. */
const relief = () => toile('papier-grain', 512, 512, (g, L, H) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, L, H); const h = hasard(77);
  for (let i = 0; i < 9000; i++) { const a = h() * Math.PI, l = 2 + h() * 7, x = h() * L, y = h() * H; g.strokeStyle = h() < 0.5 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.14)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}, { couleur: false, repete: true });

/**
 * Feuille w × h (m), d'épaisseur t : groupe { recto (+Z), verso (−Z), tranche }, centrée. forme(u, v) : creux en mètres
 * (u de −1 à gauche à 1 à droite, v de −1 en bas à 1 en haut). pli : côté du pli (−1, 1) ou 0 ; le carton y est rainé (gorge
 * de 0,6 mm). Les positions de départ sont gardées dans userData.sommets : les panneaux du site s'en servent pour courber la page.
 */
export function feuille({ w, h, t, eq, recto, verso, forme, pli = 0, graine = 1, n = 56, m = 84 }) {
  const g = new THREE.Group(), br = bruit(graine, 5, 5, 4), mou = bruit(graine + 1, 3, 4, 3);
  // Colonnes : régulières, sauf cinq rapprochées au pli (0,3 à 3 mm) pour que la rainure ait une forme.
  const serre = [0.0003, 0.0007, 0.0012, 0.002, 0.0035], colonne = (i) => { const k = pli > 0 ? n - i : i; if (!pli) return -w / 2 + (w * i) / n; const x = k === 0 ? 0 : k <= 5 ? serre[k - 1] : serre[4] + ((w - serre[4]) * (k - 5)) / (n - 5); return pli > 0 ? w / 2 - x : -w / 2 + x; };
  const Z = (x, y) => {
    const u = x / (w / 2), v = y / (h / 2), s = pli ? Math.min(1, (1 - u * pli) * 3) : 1; // carton mou : bosses larges, rien au pli
    return forme(u, v) + s * 0.0016 * (mou(u * 0.33 + 0.5, v * 0.5 + 0.5) - 0.5);
  };
  const ton = (x, y, cote) => {
    const d = pli ? Math.abs(x - pli * w / 2) : 1, b = br(x / w + 0.5, y / h + 0.5), k = 0.035 * lisse(0.45, 0.8, b);
    const r = 0.3 * Math.exp(-((d / 0.0006) ** 2)) - 0.03 * Math.exp(-(((d - 0.0016) / 0.0007) ** 2)); // fond de rainure ombré, lèvre blanchie
    return [1 - k * 0.9 - r, 1 - k - r, 1 - k * 1.5 - r * 1.05];
  };
  const face = (cote) => {
    const pos = [], uv = [], col = [], idx = [], M = n + 1;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const x = colonne(i), y = -h / 2 + (h * j) / m, d = pli ? Math.abs(x - pli * w / 2) : 1;
      pos.push(x, y, Z(x, y) + cote * (t / 2 - 0.35 * t * Math.exp(-((d / 0.0006) ** 2)))); // rainure écrasée
      uv.push(cote > 0 ? x / w + 0.5 : 0.5 - x / w, j / m); col.push(...ton(x, y, cote)); // le verso se lit sans miroir vu de derrière
      if (i && j) { const a = j * M + i; if (cote > 0) idx.push(a - M - 1, a - M, a, a - M - 1, a, a - 1); else idx.push(a - M - 1, a, a - M, a - M - 1, a - 1, a); }
    }
    return { pos, uv, col, idx };
  };
  const ajoute = (nom, { pos, uv, col, idx }, matiere) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, matiere);
    o.name = nom; o.userData.noEdges = true; o.userData.sommets = Float32Array.from(pos);
    g.add(o);
  };
  // Papier mat : presque aucun reflet.
  const mat = (plus) => new THREE.MeshPhysicalMaterial({ color: 0xf3f7ff, vertexColors: true, roughness: 0.96, specularIntensity: 0.25, metalness: 0, ...plus });
  const A = face(1), B = face(-1);
  for (const [nom, page0, f] of [['recto', recto, A], ['verso', verso, B]]) {
    const map = page(eq, ...page0), grain = relief(); if (grain) grain.repeat.set(3, 4.6);
    ajoute(nom, f, mat(map ? { map, bumpMap: grain, bumpScale: 0.25 } : {}));
  }
  // Tranche : pourtour fermé, pli compris (par sa fente, on verrait le dos des pages) ; blanche et mate, un peu grisée par les
  // mains ; au pli, l'ombre du fond de rainure.
  const tour = []; for (let i = 0; i <= n; i++) tour.push(i); for (let j = 1; j <= m; j++) tour.push(j * (n + 1) + n); for (let i = n - 1; i >= 0; i--) tour.push(m * (n + 1) + i); for (let j = m - 1; j >= 0; j--) tour.push(j * (n + 1));
  const T = { pos: [], uv: [], col: [], idx: [] };
  for (let k = 1; k < tour.length; k++) {
    const a = tour[k - 1], b = tour[k], xa = A.pos[3 * a], xb = A.pos[3 * b], auPli = pli && Math.abs(xa - pli * w / 2) < 1e-6 && Math.abs(xb - pli * w / 2) < 1e-6;
    const o = T.pos.length / 3; for (const [F, q] of [[B, a], [B, b], [A, b], [A, a]]) { T.pos.push(...F.pos.slice(3 * q, 3 * q + 3)); T.uv.push(0, 0); const c = 0.86 + 0.08 * br(k / tour.length, 0.5); T.col.push(...(auPli ? F.col.slice(3 * q, 3 * q + 3) : [c, c * 0.985, c * 0.95])); }
    T.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  ajoute('tranche', T, mat({ emissive: 0x3a3936 })); // aussi claire que le papier : à l'écran elle fait moins d'un pixel
  return g;
}
