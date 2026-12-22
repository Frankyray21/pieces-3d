// Papier imprimé manipulé (carte de forage, fiche d'inspection) : deux faces d'après une même déformation (la tranche,
// de 0,1 à 0,25 mm, est plus mince qu'un pixel) ;
// les faces sont les pages du PDF publiées, nettes ; doigts, plis mous et fibres restent légers pour que tout se lise.
import * as THREE from 'three';
import { hasard, toile, bruit, lisse } from './plastique.js';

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
/** Page publiée `nom` de la fiche `eq` ; moitie : 0 gauche, 1 droite, null : page entière. Les deux moitiés partagent l'image. */
function page(eq, nom, moitie) {
  if (typeof document === 'undefined') return null;
  const cle = `${eq}|${nom}`, clef = `${cle}|${moitie}`;
  if (!sources.has(cle)) {
    const s = { attente: [], mip: null };
    sources.set(cle, s);
    new THREE.ImageLoader().load(`${(import.meta.env && import.meta.env.BASE_URL) || './'}equipment/${eq}/pages/${nom}.webp`, (image) => { s.mip = niveaux(image); s.attente.forEach((f) => f()); redessiner(); });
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

/** Relief : fibres très fines et quelques plis mous laissés par la main (surtout aux coins). */
const relief = (graine) => toile(`papier-${graine}`, 1024, 1536, (g, L, H) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, L, H);
  const h = hasard(graine);
  for (const [x, y, a, l] of [[0.9, 0.93, 2.3, 0.2], [0.1, 0.05, 2.4, 0.16], [0.72, 0.55, 0.25, 0.3], [0.2, 0.82, -0.4, 0.22]]) {
    g.save(); g.translate(L * (x + 0.06 * (h() - 0.5)), H * (y + 0.06 * (h() - 0.5))); g.rotate(a + 0.3 * (h() - 0.5));
    const d = l * L * (0.7 + 0.6 * h()), w = 10 + 14 * h(), q = g.createLinearGradient(0, -w, 0, w);
    q.addColorStop(0, 'rgba(128,128,128,0)'); q.addColorStop(0.45, 'rgba(206,206,206,.6)'); q.addColorStop(0.55, 'rgba(60,60,60,.6)'); q.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, d, w, 0, 0, 7); g.fill(); g.restore();
  }
  for (let i = 0; i < 9000; i++) { const a = h() * Math.PI, l = 3 + h() * 8, x = h() * L, y = h() * H; g.strokeStyle = h() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}, { couleur: false });

/**
 * Feuille w × h (m), d'épaisseur t : groupe { recto (+Z), verso (−Z) }, centrée. forme(u, v) : creux en mètres
 * (u de −1 à gauche à 1 à droite, v de −1 en bas à 1 en haut). pli : côté du pli (−1, 1) ou 0. Les positions de départ
 * sont gardées dans userData.sommets : les panneaux du site s'en servent pour courber la page qu'on tourne.
 */
export function feuille({ w, h, t, eq, recto, verso, forme, pli = 0, graine = 1, n = 48, m = 72 }) {
  const g = new THREE.Group(), br = bruit(graine, 5, 5, 4);
  // Papier un peu ivoire, terni aux bords et là où les pouces le tiennent (bas des côtés) ; jamais assez pour gêner la lecture.
  const ton = (u, v) => {
    const b = br(u * 0.5 + 0.5, v * 0.5 + 0.5), bord = Math.max(Math.abs(u), Math.abs(v)) ** 22;
    const pouce = (x, y, r) => Math.exp(-(((u - x) / r) ** 2) - ((v - y) / (r * 0.8)) ** 2) * lisse(0.35, 0.65, b);
    const usure = pli ? lisse(0.985, 1, u * pli) * 0.6 : 0; // pli blanchi puis gris
    const k = Math.min(1, 0.55 * bord * (0.4 + b) + 0.55 * (pouce(1, -0.45, 0.16) + pouce(-1, -0.5, 0.14) + pouce(0.95, 0.9, 0.1)) + 0.16 * lisse(0.6, 0.8, b) + usure);
    return [1 - 0.2 * k, 1 - 0.24 * k, 1 - 0.32 * k];
  };
  const pose = (geo, cote) => {
    const p = geo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
      p.setZ(i, (cote ?? Math.sign(p.getZ(i))) * t / 2 + forme(u, v));
      c.set(ton(u, v), 3 * i);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
  };
  const ajoute = (nom, geo, matiere) => {
    const o = new THREE.Mesh(geo, matiere);
    o.name = nom; o.userData.noEdges = true; o.userData.sommets = Float32Array.from(geo.attributes.position.array);
    g.add(o);
  };
  for (const [nom, face, dos] of [['recto', recto, false], ['verso', verso, true]]) {
    const geo = new THREE.PlaneGeometry(w, h, n, m);
    if (dos) geo.rotateY(Math.PI); // le verso se lit sans miroir vu de derrière
    pose(geo, dos ? -1 : 1);
    const map = page(eq, ...face), bumpMap = relief(graine + (dos ? 1 : 0));
    ajoute(nom, geo, new THREE.MeshStandardMaterial({ color: 0xf3f7ff, ...(map ? { map, bumpMap, bumpScale: 0.4 } : {}), vertexColors: true, roughness: 0.82, metalness: 0 }));
  }
  return g;
}
