// Matières, impressions et formes communes aux quatre lots (air, eau, électricité, balisage). Cotes en mètres.
// Dans Node (contrôles), aucune image : couleurs unies du même nom.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { mat } from '../../viewer/materials.js';
import { outil } from '../../models/patine-outils.js';

export const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
export const Y = new THREE.Vector3(0, 1, 0);
export const grp = (...o) => S.group(...o);
export const poser = (o, p, d = Y) => { o.position.copy(V(p)); o.quaternion.setFromUnitVectors(Y, V(d).normalize()); return o; };

// ------------------------------------------------------------------ impressions

const NAV = typeof document !== 'undefined';
const TOILES = new Map();
/** Image dessinée une fois ; undefined dans Node. */
export function toile(nom, l, h, dessin, { repete = false, donnee = false } = {}) {
  if (!NAV) return undefined;
  let t = TOILES.get(nom);
  if (!t) {
    const c = document.createElement('canvas'); c.width = l; c.height = h;
    dessin(c.getContext('2d'), l, h);
    t = new THREE.CanvasTexture(c);
    if (!donnee) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    TOILES.set(nom, t);
  }
  return t;
}
/** Hasard reproductible. */
export const des = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Mouchetures et voile de poussière sur une image. */
export function salir(g, l, h, { n = 200, voile = 6, teinte = '112,104,92', graine = 5, force = 0.25 } = {}) {
  const r = des(graine);
  for (let i = 0; i < voile; i++) {
    const x = r() * l, y = r() * h, R = (0.15 + 0.3 * r()) * Math.min(l, h * 2.5), d = g.createRadialGradient(x, y, 0, x, y, R);
    d.addColorStop(0, `rgba(${teinte},${force * (0.4 + 0.6 * r())})`); d.addColorStop(1, `rgba(${teinte},0)`);
    g.fillStyle = d; for (const dx of [-l, 0, l]) { g.save(); g.translate(dx, 0); g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore(); }
  }
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${teinte},${0.15 + 0.5 * r()})`; g.beginPath(); g.ellipse(r() * l, r() * h, 0.6 + 2.2 * r() ** 3, 0.5 + 1.8 * r() ** 3, r() * 3, 0, 7); g.fill(); }
}
export function ecrire(g, txt, x, y, taille, coul, { gras = 900, aligne = 'center', etroit = 1, police = 'Arial, Helvetica, sans-serif' } = {}) {
  g.save(); g.translate(x, y); g.scale(etroit, 1); g.fillStyle = coul; g.textAlign = aligne; g.textBaseline = 'middle'; g.font = `${gras} ${taille}px ${police}`; g.fillText(txt, 0, 0); g.restore();
}
/** Autocollant : image sur un plan l × h face à +Z, posé 0,5 mm devant la face. */
export function etiquette(nom, l, h, pos, dessin, { fond = 0xffffff, rot = null, px = 512, decoupe = false, metal = 0, rugosite = 0.5 } = {}) {
  const cle = `aee-${nom}`;
  let m = MATS.get(cle);
  if (!m) {
    const t = toile(cle, px, Math.round((px * h) / l), dessin);
    m = new THREE.MeshStandardMaterial({ color: t ? 0xffffff : fond, map: t || null, roughness: rugosite, metalness: metal, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...(decoupe && t ? { alphaTest: 0.5 } : {}) });
    m.name = cle; MATS.set(cle, m);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(l, h), m);
  o.position.copy(V(pos)); if (rot) o.rotation.set(...rot);
  o.userData.noEdges = true;
  return o;
}

/** Saleté à cause, en calque transparent l × h face à +Z : dessin(g, l, h, al) en pixels, 1 px = 1/res m. */
export function calque(nom, l, h, pos, dessin, { rot = null, res = 460, graine = 3, rugosite = 0.6, metal = 0 } = {}) {
  const cle = `aee-c-${nom}`;
  let m = MATS.get(cle);
  if (!m) {
    const t = toile(cle, Math.round(l * res), Math.round(h * res), (g, a, b) => dessin(g, a, b, des(graine)));
    m = new THREE.MeshPhysicalMaterial({ map: t || null, transparent: true, opacity: t ? 1 : 0, roughness: rugosite, metalness: metal, specularIntensity: 0.12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    m.name = cle; MATS.set(cle, m);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(l, h), m);
  o.position.copy(V(pos)); if (rot) o.rotation.set(...rot);
  o.userData.noEdges = true;
  return o;
}
/** Coulure : part de (x, y), descend de L en s'amincissant, goutte au bout. */
export function coulure(g, al, x, y, L, w, teinte, a) {
  const n = 14, d = g.createLinearGradient(0, y, 0, y + L); d.addColorStop(0, `rgba(${teinte},${a})`); d.addColorStop(0.55, `rgba(${teinte},${a * 0.7})`); d.addColorStop(0.93, `rgba(${teinte},${a * 0.45})`); d.addColorStop(1, `rgba(${teinte},0)`);
  const ph = al() * 6, bord = [];
  for (let i = 0; i <= n; i++) { const t = i / n, c = x + 0.6 * w * Math.sin(ph + t * 4) * t, e = (w / 2) * (t < 0.12 ? 1.7 - 5.8 * t : 1 - 0.55 * t) * (0.8 + 0.4 * al()); bord.push([c - e, c + e, y + L * t]); }
  g.fillStyle = d; g.beginPath(); bord.forEach(([a0, , Y0], i) => (i ? g.lineTo(a0, Y0) : g.moveTo(a0, Y0))); [...bord].reverse().forEach(([, b0, Y0]) => g.lineTo(b0, Y0)); g.closePath(); g.fill();
}
/** Boue projetée du sol : dense en bas, gouttes de plus en plus rares en montant (H px). */
export function projections(g, al, l, h, H, n, teinte = '92,86,77', a = 0.7) {
  const d = g.createLinearGradient(0, h - H * 0.55, 0, h); d.addColorStop(0, `rgba(${teinte},0)`); d.addColorStop(1, `rgba(${teinte},${a})`); g.fillStyle = d; g.fillRect(0, h - H * 0.55, l, H * 0.55);
  for (let i = 0; i < n; i++) { const t = al() ** 2.2, r = 0.5 + 2.6 * al() ** 4 * (1.2 - t); g.fillStyle = `rgba(${teinte},${a * (0.35 + 0.6 * al())})`; g.beginPath(); g.ellipse(al() * l, h - t * H, r, r * (1 + al()), 0, 0, 7); g.fill(); }
}

// ------------------------------------------------------------------ matières

const MATS = new Map();
const boyauTexte = (nom, fond, bande, textes, encre, { voile = '128,124,115', force = 0.42 } = {}) => toile(nom, 2048, 256, (g, l, h) => {
  // u : 2 m le long du boyau ; v : tour complet, haut de l'image au-dessus, 60° vers l'avant à 1/6 de sa hauteur.
  g.fillStyle = fond; g.fillRect(0, 0, l, h);
  const r = des(9 + nom.length), repeter = (f) => { for (const dx of [-l, 0, l]) for (const dy of [-h, 0, h]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
  // Teinte inégale du caoutchouc vieilli, en longues plages.
  for (let i = 0; i < 22; i++) { const x = r() * l, y = r() * h, a = 120 + 330 * r(), c = r() < 0.6 ? '0,0,0' : '255,255,255', f = 0.05 + 0.09 * r(); repeter(() => tache(g, x, y, a, 30 + 60 * r(), c, f)); }
  const y = h / 6;
  if (bande) { g.fillStyle = bande; g.fillRect(0, y - 11, l, 22); }
  ecrire(g, textes, l * 0.25, y + 1, 19, encre, { gras: 700 }); ecrire(g, textes, l * 0.75, y + 1, 19, encre, { gras: 700 });
  // Frottements en long, voiles étirés de poussière incrustée, grains ; la boue du chantier est une peau à part (souple).
  for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? '26,23,20' : '200,196,186'},${0.06 + 0.2 * r()})`; g.lineWidth = 0.7 + 1.8 * r() ** 2; const X = r() * l, Q = r() * h; g.beginPath(); g.moveTo(X, Q); g.lineTo(X + 16 + 120 * r() ** 2, Q + 7 * (r() - 0.5)); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = r() * l, q = r() * h, a = 60 + 240 * r() ** 2, b = 14 + 40 * r(), f = force * (0.3 + 0.6 * r()); repeter(() => tache(g, x, q, a, b, voile, f)); }
  salir(g, l, h, { n: 700, voile: 0, graine: 11, teinte: voile });
}, { repete: true });
/** Voile fondu, étiré : rx en long, ry autour. */
function tache(g, x, y, rx, ry, teinte, a) {
  g.save(); g.translate(x, y); g.scale(rx, ry);
  const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(${teinte},${a})`); d.addColorStop(0.55, `rgba(${teinte},${a * 0.55})`); d.addColorStop(1, `rgba(${teinte},0)`);
  g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore();
}

/** Matière propre au lot : clone de la palette, image éventuelle, patine à l'échelle de l'outil. */
function M0(nom, base, couleur, image, params, fini, reglages, pat) {
  const t = image?.();
  return outil(`aee-${nom}`, base, { color: t ? 0xffffff : couleur, ...(t ? { map: t } : {}), ...params }, fini, reglages, pat);
}
const boyau = { arete: 0, eclats: 0, eraflures: 0.25, poussiere: 0.22, crasse: 0.12, f: 3 };
const DEFS = {
  // Boyaux et câbles (noms lus par l'audit des raccords : boyau, gaine, tresse).
  'boyau-jaune': () => M0('boyau-jaune', 'hose', 0xd2a922, () => boyauTexte('air-bp', '#c9a126', null, 'AIR BASSE PRESSION   2 po   ID 51 mm', '#231f16'), { roughness: 0.72, clearcoat: 0.04, vertexColors: true }, 'rubber', { fine: 0.05 }, boyau),
  'boyau-hp': () => M0('boyau-hp', 'hose', 0x2b2a29, () => boyauTexte('air-hp', '#2d2c2b', '#8e2a22', 'AIR HAUTE PRESSION   2 po   ID 51 mm', '#d8d0c2'), { roughness: 0.68, clearcoat: 0.06, vertexColors: true }, 'rubber', { fine: 0.06 }, boyau),
  'boyau-eau': () => M0('boyau-eau', 'hose', 0x43678c, () => boyauTexte('eau', '#43678c', null, 'EAU   1 po   ID 25 mm', '#dfe4e8'), { roughness: 0.68, clearcoat: 0.06, vertexColors: true }, 'rubber', { fine: 0.06 }, boyau),
  'gaine-600v': () => M0('gaine-600v', 'hose', 0x242424, () => boyauTexte('gaine600', '#2b2b2c', null, 'CÂBLE MINIER 600 V   TYPE SHD-GC', '#a19f98', { voile: '134,133,129', force: 0.55 }), { roughness: 0.6, clearcoat: 0.12, vertexColors: true }, 'rubber', { fine: 0.04 }, boyau),
  'gaine-commande': () => M0('gaine-commande', 'hose', 0x232323, null, { roughness: 0.6 }, 'rubber', null, { ...boyau, f: 8 }),
  // Conduit étanche gris de la photo : gaine lisse mate, poussière de roc collée.
  'gaine-grise': () => M0('gaine-grise', 'grey', 0x85888a, null, { roughness: 0.62, clearcoat: 0.08 }, 'plastic', { fine: 0.03 }, { ...boyau, poussiere: 0.45, crasse: 0.45, f: 7 }),
  // Câble armé (feuillard enroulé), sombre et gras sur la photo.
  'gaine-armee': () => M0('gaine-armee', 'steel', 0x77756c, null, { metalness: 0.75, roughness: 0.46 }, 'machined', { stretch: 1, fine: 0.02 }, { ...boyau, poussiere: 0.15, crasse: 0.75, f: 10, fond: 0xb4b0a4 }),
  spirale: () => M0('spirale', 'grey', 0x7e8183, null, { roughness: 0.5, clearcoat: 0.2 }, 'plastic', { fine: 0.02 }, { ...boyau, poussiere: 0.5, crasse: 0.35, f: 6 }),
  'tresse-inox': () => {
    // Tresse : faisceaux de fils croisés, 0,15 m par image en long, tour complet en travers.
    const dessin = (relief) => (g, l, h) => {
      g.fillStyle = relief ? '#000' : '#3a3835'; g.fillRect(0, 0, l, h);
      const nx = 16, ny = 24, a = l / nx, b = h / ny;
      for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) for (const s of [0, 1]) {
        // Chaque losange : cinq fils parallèles, tantôt d'un sens, tantôt de l'autre (dessus-dessous).
        if (((i + j) & 1) !== s) continue;
        g.save(); g.beginPath(); const X = i * a, Q = j * b;
        g.moveTo(X, Q + b / 2 - b * 0.5); g.rect(X, Q, a, b); g.clip();
        for (let k = -1; k < 6; k++) {
          const t = (k + 0.5) / 5;
          g.lineWidth = b / 5.6; g.lineCap = 'butt';
          for (const [w, c] of relief ? [[1, '#777'], [0.45, '#fff']] : [[1, '#77746e'], [0.62, '#a8a59d'], [0.24, '#dcd9d0']]) {
            g.lineWidth = (b / 5.4) * w; g.strokeStyle = c; g.beginPath();
            if (s) { g.moveTo(X - 2, Q + b * t - b * 0.25); g.lineTo(X + a + 2, Q + b * t + b * 0.25); } else { g.moveTo(X - 2, Q + b * t + b * 0.25); g.lineTo(X + a + 2, Q + b * t - b * 0.25); }
            g.stroke();
          }
        }
        g.restore();
      }
    };
    const map = toile('tresse', 1024, 1024, dessin(false), { repete: true }), bumpMap = toile('tresse-r', 1024, 1024, dessin(true), { repete: true, donnee: true });
    return M0('tresse-inox', 'inox', 0x8f8b83, () => map, { metalness: 0.7, roughness: 0.42, vertexColors: true, ...(bumpMap ? { bumpMap, bumpScale: 1.2 } : {}) }, 'machined', { stretch: 1, fine: 0.01 }, { ...boyau, poussiere: 0.14, crasse: 0.4 });
  },
  toron: () => M0('toron', 'steel', 0xa9aaa6, null, { roughness: 0.42, metalness: 0.9 }, 'machined', { stretch: 1 }, { ...boyau, poussiere: 0.12, crasse: 0.55, f: 14 }),
  // Pièces de fonte et d'acier zingué des raccords.
  fonteZinc: () => M0('fonteZinc', 'galva', 0xaaaca8, null, { roughness: 0.52, metalness: 0.78 }, 'cast', { fine: 0.05, wave: 0.01 }, { arete: 0.0007, eclats: 0.05, eraflures: 0.3, poussiere: 0.46, crasse: 0.75, f: 9, fond: 0xb9b8b1, fondMetal: 0.9, fondRugosite: 0.35 }),
  acierZinc: () => M0('acierZinc', 'zinc', 0xb3b4ae, null, { roughness: 0.38, metalness: 0.92 }, 'machined', null, { arete: 0.0004, eclats: 0, eraflures: 0.3, poussiere: 0.2, crasse: 0.5, f: 12, fond: 0xdadad4 }),
  boulon: () => M0('boulon', 'zinc', 0xb8b6a8, null, { roughness: 0.42 }, 'machined', null, { arete: 0.0003, eclats: 0, poussiere: 0.15, crasse: 0.5, f: 20 }),
  bouchon: () => M0('bouchon', 'red', 0xb3271d, null, { roughness: 0.5, clearcoat: 0.15 }, 'plastic', null, { arete: 0.0004, eclats: 0, poussiere: 0.3, crasse: 0.3, f: 10, fond: 0xd06a5c, fondMetal: 0 }),
  // Électricité.
  rouge: () => M0('rouge', 'red', 0x740d13, null, { roughness: 0.46, clearcoat: 0.35 }, 'paint', { fine: 0.02 }, { arete: 0.0009, eclats: 0.05, eraflures: 0.25, poussiere: 0.12, crasse: 0.1, f: 2.6, fond: 0x5d4f46, fondMetal: 0.35, fondRugosite: 0.6 }),
  // Paroi : treillis galvanisé terni, plaques rouillées.
  treillis: () => M0('treillis', 'galva', 0xcfccc2, null, { roughness: 0.6, metalness: 0.15 }, 'galva', null, { arete: 0, eclats: 0, poussiere: 0.25, crasse: 0.4, f: 5 }),
  plaqueRouille: () => M0('plaqueRouille', 'steel', 0x6d4a38, null, { roughness: 0.82, metalness: 0.25 }, 'cast', { fine: 0.06 }, { arete: 0.0008, eclats: 0.3, poussiere: 0.3, crasse: 0.5, f: 9, fond: 0x8b857b }),
  boulonNoir: () => M0('boulonNoir', 'steel', 0x5b5650, null, { roughness: 0.62, metalness: 0.6 }, 'machined', null, { arete: 0.0004, eclats: 0, poussiere: 0.25, crasse: 0.45, f: 14 }),
  galva: () => M0('galva', 'galva', 0x9a9c95, null, { roughness: 0.55 }, 'galva', null, { arete: 0.0008, eclats: 0.1, poussiere: 0.25, crasse: 0.6, f: 7, fond: 0xc6c6be }),
  inox: () => M0('inox', 'inox', 0xb9b6ac, null, { roughness: 0.36, metalness: 0.92 }, 'machined', { stretch: 12, fine: 0.018 }, { arete: 0.0005, eclats: 0, eraflures: 0.4, poussiere: 0.12, crasse: 0.55, f: 5, fond: 0xe0ded6, fondMetal: 0.9 }),
  gris: () => M0('gris', 'grey', 0x7f8487, null, { roughness: 0.5, clearcoat: 0.25 }, 'paintSatin', null, { arete: 0.0009, eclats: 0.18, eraflures: 0.35, poussiere: 0.25, crasse: 0.4, f: 6, fond: 0x8d8a84, fondMetal: 0.7, fondRugosite: 0.45 }),
  blancTole: () => M0('blancTole', 'white', 0xd9d9d2, null, { roughness: 0.5, clearcoat: 0.2 }, 'paintSatin', null, { arete: 0.0003, eclats: 0, eraflures: 0.1, poussiere: 0.12, crasse: 0.25, f: 7 }),
  ivoire: () => M0('ivoire', 'white', 0xcfcdc2, null, { roughness: 0.48, clearcoat: 0.1 }, 'plastic', null, { arete: 0, eclats: 0, eraflures: 0.15, poussiere: 0.14, crasse: 0.25, f: 14 }),
  goulotte: () => M0('goulotte', 'grey', 0x767b7f, null, { roughness: 0.55, clearcoat: 0 }, 'plastic', null, { arete: 0, eclats: 0, eraflures: 0.1, poussiere: 0.2, crasse: 0.2, f: 12 }),
  noir: () => M0('noir', 'plastic', 0x2a2b2d, null, { roughness: 0.48 }, 'plastic', null, { arete: 0.0003, eclats: 0, poussiere: 0.22, crasse: 0.2, f: 14, fond: 0x77777a, fondMetal: 0 }),
  jaunePlast: () => M0('jaunePlast', 'yellow', 0xe0ab12, null, { roughness: 0.42, clearcoat: 0.2 }, 'plastic', null, { arete: 0.0004, eclats: 0, eraflures: 0.3, poussiere: 0.22, crasse: 0.35, f: 12, fond: 0xf0d27a, fondMetal: 0 }),
  rougeBouton: () => M0('rougeBouton', 'red', 0xc4141a, null, { roughness: 0.28, clearcoat: 0.6 }, 'plastic', null, { arete: 0.0002, eclats: 0, eraflures: 0.2, poussiere: 0.12, crasse: 0.15, f: 14, fond: 0xd86a64, fondMetal: 0 }),
  // Balisage.
  orangePeint: () => M0('orangePeint', 'orange', 0xd9551a, null, { roughness: 0.42, clearcoat: 0.45 }, 'paint', null, { arete: 0.0011, eclats: 0.32, eraflures: 0.45, poussiere: 0.24, crasse: 0.35, f: 7, fond: 0x7d766e, fondMetal: 0.7, fondRugosite: 0.45 }),
  orangePlast: () => M0('orangePlast', 'orange', 0xdd5a17, null, { roughness: 0.46, clearcoat: 0.12 }, 'plastic', { fine: 0.05 }, { arete: 0.0006, eclats: 0, eraflures: 0.5, poussiere: 0.27, crasse: 0.32, f: 5, fond: 0xe9a076, fondMetal: 0, fondRugosite: 0.6 }),
};
/** Matière du lot, ou de la palette commune. */
export function M(nom) {
  if (typeof nom !== 'string') return nom;
  if (!MATS.has(nom)) MATS.set(nom, DEFS[nom] ? DEFS[nom]() : mat(nom));
  return MATS.get(nom);
}
export const boite = (l, h, p, m, pos, r = 0, rot) => S.box(l, h, p, M(m), { r, pos, rot });
export const cyl = (r, l, m, pos, axis = 'y', o = {}) => S.cyl(r, l, M(m), { axis, pos, ...o });
export const tour = (profil, m, pos, axis = 'y', seg = 32) => S.lathe(profil, M(m), { axis, seg, pos });

// ------------------------------------------------------------------ souples

const hache = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Bruit lisse, périodique en y (période p). */
function bruit(x, y, p) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w), m = (k) => ((k % p) + p) % p;
  return (hache(i, m(j)) * (1 - a) + hache(i + 1, m(j)) * a) * (1 - b) + (hache(i, m(j + 1)) * (1 - a) + hache(i + 1, m(j + 1)) * a) * b;
}
const TERRE = new THREE.Color(0x76736b);
let PEAU = null;
/** Boue de forage collée sur un souple : peau mince, grenue, transparente là où il n'y en a pas (alpha par sommet). */
function peau() {
  if (PEAU) return PEAU;
  const t = toile('peau-boue', 256, 256, (g, l, h) => {
    const im = g.createImageData(l, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) { const b = (f, q) => { const x = (i / l) * f, y = (j / h) * f, a = Math.floor(x), c = Math.floor(y), u = x - a, w = y - c, m = (k) => ((k % f) + f) % f, s = u * u * (3 - 2 * u), v = w * w * (3 - 2 * w); return (hache(m(a) + q, m(c)) * (1 - s) + hache(m(a + 1) + q, m(c)) * s) * (1 - v) + (hache(m(a) + q, m(c + 1)) * (1 - s) + hache(m(a + 1) + q, m(c + 1)) * s) * v; }; const n = 0.4 * b(9, 3) + 0.34 * b(28, 60) + 0.26 * b(84, 200), k = 200 + 55 * b(40, 400); im.data.set([k, k, k, 255 * Math.min(1, Math.max(0, (n - 0.24) * 2.6))], (j * l + i) * 4); }
    g.putImageData(im, 0, 0);
  }, { repete: true });
  PEAU = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t || null, vertexColors: true, transparent: true, opacity: t ? 1 : 0, depthWrite: false, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  PEAU.name = 'aee-peau-boue';
  return PEAU;
}
/**
 * Boyau ou câble : tube ouvert le long des points. relief(θ, s) : rayon local (feuillard, toron, spirale). tuile : mètres
 * par image. film : part du voile gris au-dessus de la boue (1 = plein). boue : [, hauteur salie] : boue séchée en bas, par plaques.
 */
export function souple(points, r, m, { pas = 0.02, radial = 20, relief = null, tuile = 2, boue = null, graine = 0, haut = Y, torsion = 0, film: voile = 1 } = {}) {
  const c = points.isCurve ? points : new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal');
  c.arcLengthDivisions = Math.max(400, points.length ? points.length * 8 : 400);
  const L = c.getLength(), n = Math.max(8, Math.round(L / pas)), P = c.getSpacedPoints(n);
  const pos = [], uv = [], idx = [], T = new THREE.Vector3(), N = haut.clone(), B = new THREE.Vector3(), v = new THREE.Vector3();
  const teinte = [];
  for (let i = 0; i <= n; i++) {
    T.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
    N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); B.crossVectors(T, N);
    const s = (i / n) * L;
    // Gaine un peu vrillée : la bande et l'inscription tournent lentement autour du boyau.
    const vrille = torsion * (0.09 * Math.sin(s * 1.1 + graine * 2) + 0.045 * s), plage = bruit(s * 0.9 + graine * 5.3, 0.5, 1e6), ligneBoue = boue ? boue[1] * (0.45 + 0.85 * plage) : 0;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * 2 * Math.PI, R = relief ? relief(a, s) : r;
      v.copy(P[i]).addScaledVector(N, Math.cos(a) * R).addScaledVector(B, Math.sin(a) * R);
      pos.push(v.x, v.y, v.z); uv.push(s / tuile, 1 - j / radial + vrille);
      if (boue) {
        // Boue de sol : croûte jusqu'à une ligne déchiquetée, film gris au-dessus, éclaboussures rares, plages plus ou moins sales.
        const u = j / radial, b1 = bruit(s * 5 + graine * 17, u * 6, 6), b2 = bruit(s * 19 + graine, u * 14, 14), h = (v.y - ligneBoue + 0.35 * boue[1] * (b1 + b2 - 1)) / (0.3 * boue[1]);
        const bas = Math.min(1, Math.max(0, 0.5 - h)), film = v.y < 0.4 ? 0.3 + 0.62 * plage * b1 : (0.1 + 0.34 * plage) * b1, ecl = v.y < 0.6 ? Math.max(0, b2 - 0.62) * 2 * plage : 0;
        // Poussière de roc posée sur le dessus, retenue par plaques.
        const dessus = Math.max(0, Math.cos(a) * N.y + Math.sin(a) * B.y), poudre = dessus * (0.16 + 0.62 * b1 * (0.4 + 0.6 * plage));
        const t = Math.min(1, Math.max(bas * (0.8 + 0.4 * b2), (film + poudre * (1 - film)) * voile + ecl)), sec = 0.72 + 0.34 * b2 + 0.42 * dessus * (1 - 0.6 * bas);
        teinte.push(TERRE.r * sec, TERRE.g * sec, TERRE.b * sec, t);
      }
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mt = M(m);
  if (mt.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx); g.computeVertexNormals();
  const nn = g.attributes.normal; // couture refermée
  for (let i = 0; i <= n; i++) { const a = i * (radial + 1), b = a + radial; v.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, v.x, v.y, v.z); nn.setXYZ(b, v.x, v.y, v.z); }
  const o = new THREE.Mesh(g, mt); o.userData.noEdges = true; g.userData.edgeAngle = 180;
  if (teinte.length) {
    // Même tube, 0,5 mm plus gros.
    const b = g.clone(), p = b.attributes.position, q = b.attributes.normal, w = b.attributes.uv, tour = Math.max(1, Math.round((2 * Math.PI * r) / 0.16));
    for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) + 0.0005 * q.getX(i), p.getY(i) + 0.0005 * q.getY(i), p.getZ(i) + 0.0005 * q.getZ(i)); w.setXY(i, (w.getX(i) * tuile) / 0.16, w.getY(i) * tour); }
    b.setAttribute('color', new THREE.Float32BufferAttribute(teinte, 4)); b.userData.edgeAngle = 180;
    const m = new THREE.Mesh(b, peau()); m.userData.noEdges = true; o.add(m);
  }
  o.userData.longueur = L;
  return o;
}
/** Souple qui a servi : petites ondulations inégales autour d'un tracé, nulles aux points tenus (crochets, raccords). */
export function vivre(points, amp, graine, tenus, d0 = 0.24) {
  const c = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.05), T = tenus.map(V);
  const onde = (s, g) => bruit(s * 1.9 + g * 3.7, g + 0.5, 1e6) - 0.5 + 0.45 * (bruit(s * 4.3 + g, g + 2.5, 1e6) - 0.5);
  return c.getSpacedPoints(n).map((p, i) => { const s = (i / n) * L, q = Math.min(1, ...T.map((t) => t.distanceTo(p) / d0)), e = 2 * amp * q * q * (3 - 2 * q); return p.add(V([e * onde(s, graine), e * onde(s, graine + 11), 0.7 * e * onde(s, graine + 23)])); });
}
/** Relief d'un feuillard enroulé (câble armé, gaine spiralée) : bourrelets inclinés au pas p. */
export const feuillard = (r, h, p, creux = 0.35) => (a, s) => { const f = (((s / p - a / (2 * Math.PI)) % 1) + 1) % 1; return r - (f < creux ? h * Math.sin((f / creux) * Math.PI) : 0); };
/** Relief d'un câble d'acier à six torons, pas p. */
export const torons = (r, p) => (a, s) => r * (0.8 + 0.2 * Math.abs(Math.cos(3 * (a - (2 * Math.PI * s) / p))) ** 0.7);

/**
 * Souple posé au sol : part de p0 (y = hauteur du raccord) au cap a0 (rad, 0 = +X, sens de +Z), sur la longueur L, virage
 * kappa(s) (1/m), appuis bosses [s, hauteur de l'axe, demi-longueur]. Il descend du raccord au sol, et passe par-dessus lui-même s'il se croise.
 */
export function auSol(p0, a0, L, r, kappa, { yBout = p0[1], ds = 0.02, droit = 0.1, bosses = [] } = {}) {
  const n = Math.round(L / ds), h = L / n, P = [];
  let x = p0[0], z = p0[2], a = a0;
  for (let i = 0; i <= n; i++) { P.push([x, z]); const s = (i + 0.5) * h; a += kappa(s) * h; x += Math.cos(a) * h; z += Math.sin(a) * h; }
  const y = new Float64Array(n + 1).fill(r), bas = new Float64Array(n + 1).fill(r);
  // Appuis : le brin déjà posé.
  for (let i = 0; i <= n; i++) for (let j = 0; j < i - 0.35 / h; j++) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < 2 * r) bas[i] = Math.max(bas[i], r + 2 * r * Math.sqrt(1 - (d / (2 * r)) ** 2) + 0.001); }
  for (const [s, hb, demi = 0.02] of bosses) for (let i = 0; i <= n; i++) if (Math.abs(i * h - s) < demi) bas[i] = Math.max(bas[i], hb);
  const k = Math.round(droit / h);
  // Poutre pesante posée sur ses appuis : portées raides, contact au sol.
  const fixe = (i) => i <= k || i >= n - k;
  for (let i = 0; i <= n; i++) y[i] = i <= k ? p0[1] : i >= n - k ? yBout : bas[i];
  for (let t = 0; t < 1500; t++) for (let i = k + 1; i < n - k; i++) {
    if (fixe(i)) continue;
    const e = (4 * (y[i - 1] + y[i + 1]) - (y[i - 2] + y[i + 2])) / 6 - 0.0000022;
    y[i] = Math.max(bas[i], e * 0.6 + 0.4 * y[i]);
  }
  return P.map(([X, Z], i) => new THREE.Vector3(X, y[i], Z));
}

// ------------------------------------------------------------------ quincaillerie

/** Presse-étoupe posé en p (face d'appui), sortie selon d, pour un câble de rayon r. Le câble part de `bout`. */
export function presseEtoupe(p, d, r, m = 'acierZinc', { contre = true } = {}) {
  const g = new THREE.Group(), D = V(d).normalize();
  if (contre) g.add(poser(S.nut(3.05 * r, 0.32 * r, M(m)), [0, 0.16 * r, 0]));
  g.add(tour([[1.02 * r, 0.1 * r], [1.3 * r, 0.1 * r], [1.3 * r, 0.9 * r], [1.02 * r, 0.9 * r], [1.02 * r, 0.1 * r]], m));
  const e = S.extrude(Array.from({ length: 6 }, (_, i) => [1.62 * r * Math.cos((i * Math.PI) / 3), 1.62 * r * Math.sin((i * Math.PI) / 3)]), 0.75 * r, M(m), { holes: [[0, 0, 1.02 * r]] });
  e.rotation.x = -Math.PI / 2; e.position.y = 0.95 * r; g.add(e);
  g.add(tour([[1.03 * r, 1.3 * r], [1.46 * r, 1.3 * r], [1.46 * r, 1.95 * r], [1.4 * r, 2.1 * r], [1.16 * r, 2.45 * r], [1.03 * r, 2.5 * r], [1.03 * r, 1.3 * r]], m));
  // Bague de caoutchouc serrée sur le câble.
  g.add(tour([[0.99 * r, 2.3 * r], [1.12 * r, 2.3 * r], [1.1 * r, 2.62 * r], [0.99 * r, 2.66 * r], [0.99 * r, 2.3 * r]], 'noir'));
  poser(g, p, D);
  g.userData.bout = V(p).addScaledVector(D, 0.6 * r);
  return g;
}
/** Vis à tête fendue, face à +Z. */
export function visFendue(r, pos, a = 0.5, m = 'boulon') {
  const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, r, 0, 2 * Math.PI);
  g.add(tour([[0, 0], [r, 0], [r, 0.5 * r], [0.85 * r, 0.68 * r], [0, 0.72 * r]], m, [0, 0, 0], 'z', 24));
  const f = boite(1.9 * r, 0.24 * r, 0.03 * r, 'noir', [0, 0, 0.735 * r]); f.rotation.z = a; g.add(f);
  g.position.copy(V(pos));
  return g;
}
export { S, THREE };
