// Plancher de la place de travail (hors manuel, d'après les photos des machines réelles) : planches brutes 3 × 8 po sur
// madriers 6 × 6, dessus à y = 0. Bois brun mouillé, boue dans les joints ; veines, nœuds et taches dessinés au canevas.
import * as THREE from 'three';

const PO = 0.0254, EP = 3 * PO, LARG = 8 * PO, MAD = 6 * PO, ENTRAXE = 32 * PO, JOUR = 0.005, CH = 0.006;
const LT = 4.9, BANDES = 8;             // une bande de texture = une planche de 16 pi
const alea = (graine) => { let s = (graine * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

let BOIS = null, FOND = null;
function matiereBois() {
  if (BOIS) return BOIS;
  BOIS = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  BOIS.name = 'planches-place';
  if (typeof document === 'undefined') { BOIS.color.setHex(0x8a6a47); return BOIS; }
  const W = 2048, H = 1024, h = H / BANDES, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  for (let b = 0; b < BANDES; b++) {
    const r = alea(b + 11), y0 = b * h, t = 112 + r() * 26;
    c.save(); c.beginPath(); c.rect(0, y0, W, h); c.clip();
    c.fillStyle = `rgb(${t + 26},${t},${t * 0.72})`; c.fillRect(0, y0, W, h);
    const noeuds = Array.from({ length: 2 + (r() * 3 | 0) }, () => [r() * W, y0 + h * (0.2 + 0.6 * r()), 5 + r() * 7]);
    // Fil du bois : longues lignes presque droites, déviées autour des nœuds.
    for (let i = 0; i < 95; i++) {
      const y = y0 + (i / 95) * h + (r() - 0.5) * 2, ph = r() * 6, am = 1 + r() * 2.5, f = r() < 0.55;
      c.strokeStyle = f ? `rgba(52,34,18,${0.1 + r() * 0.28})` : `rgba(226,196,150,${0.06 + r() * 0.16})`;
      c.lineWidth = 0.6 + r() * 1.7; c.beginPath();
      for (let x = 0; x <= W; x += 32) {
        let d = Math.sin((x / W) * 2 * Math.PI + ph) * am + Math.sin((x / W) * 6 * Math.PI + ph * 2) * am * 0.4;
        for (const [nx, ny, nr] of noeuds) { const u = (x - nx) / (nr * 4); d += Math.sign(y - ny) * nr * 1.1 * Math.exp(-u * u) * Math.exp(-Math.abs(y - ny) / (nr * 2.5)); }
        if (x) c.lineTo(x, y + d); else c.moveTo(x, y + d);
      }
      c.stroke();
    }
    for (const [x, y, n] of noeuds) { const g = c.createRadialGradient(x, y, 1, x, y, n * 1.5); g.addColorStop(0, 'rgba(38,22,12,0.95)'); g.addColorStop(0.6, 'rgba(74,46,24,0.8)'); g.addColorStop(1, 'rgba(74,46,24,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, n * 1.9, n * 1.2, 0, 0, 7); c.fill(); }
    // Éclats pâles, éraflures, boue tassée, gravillons.
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(214,186,144,${0.12 + r() * 0.25})`; const x = r() * W, y = y0 + r() * h, L = 14 + r() * 90; c.beginPath(); c.ellipse(x, y, L, 0.8 + r() * 2.4, (r() - 0.5) * 0.05, 0, 7); c.fill(); }
    for (let i = 0; i < 34; i++) { const x = r() * W, y = y0 + r() * h, R = 14 + r() * 70, g = c.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, `rgba(66,58,48,${0.12 + r() * 0.26})`); g.addColorStop(1, 'rgba(66,58,48,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.6 ? 'rgba(40,34,28,0.5)' : 'rgba(170,160,146,0.45)'; c.fillRect(r() * W, y0 + r() * h, 1 + r() * 2.4, 1 + r() * 1.6); }
    for (const [y, s] of [[y0, 1], [y0 + h, -1]]) { const g = c.createLinearGradient(0, y, 0, y + s * h * 0.09); g.addColorStop(0, 'rgba(24,17,11,0.75)'); g.addColorStop(1, 'rgba(24,17,11,0)'); c.fillStyle = g; c.fillRect(0, s > 0 ? y : y - h * 0.09, W, h * 0.09); }
    c.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  BOIS.map = t; BOIS.bumpMap = t; BOIS.bumpScale = 1.4;
  return BOIS;
}
const fond = () => (FOND ??= Object.assign(new THREE.MeshBasicMaterial({ color: 0x1c150e, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 }), { name: 'boue-joints' }));

/** Taches d'eau et de boue, continues d'une planche à l'autre : 0 sec, 1 mouillé. */
function mouille(x, z, q) {
  const f = (a, b, p) => Math.sin(x * a + z * b + p) * Math.sin(x * b * 0.7 - z * a * 1.1 + p * 1.7);
  const v = 0.5 + 0.28 * f(1.1, 0.8, q) + 0.2 * f(2.7, 2.1, q + 2) + 0.14 * f(6.3, 5.2, q + 4);
  const t = Math.min(1, Math.max(0, (v - 0.44) / 0.26));
  return t * t * (3 - 2 * t);
}

/** Pièce de bois à arêtes émoussées ; repère : longueur selon v, largeur selon u, dessus à y. */
function piece(B, u0, u1, v0, v1, y, ep, g, eau, q) {
  const r = alea(g), band = (r() * BANDES) | 0, dec = r(), ton = 0.78 + 0.34 * r(), ch = 0.97 + 0.07 * r(), n = Math.max(1, Math.round((v1 - v0) / 0.3)), biais = [(r() - 0.5) * 0.02, (r() - 0.5) * 0.02];
  const profil = [[u0, y - ep], [u0, y - CH], [u0 + CH, y], [u1 - CH, y], [u1, y - CH], [u1, y - ep]];
  const nor = [[-1, 0], [-0.7, 0.7], [0, 1], [0.7, 0.7], [1, 0]];
  const pt = (i, k) => { const [u, h] = profil[i], e = k === 0 ? biais[0] : k === n ? biais[1] : 0; return [u, h, v0 + ((v1 - v0) * k) / n + e * ((u - u0) / (u1 - u0) - 0.5)]; };
  const tri = (P, N, f) => { for (const j of [0, 1, 2, 0, 2, 3]) { const [u, h, v] = P[j], w = eau * mouille(B.t ? v : u, B.t ? u : v, q); B.p.push(u, h, v); B.n.push(...N); B.uv.push(dec + (v + h) / LT, 1 - (band + 0.04 + 0.92 * Math.min(1, Math.max(0, (u - u0) / (u1 - u0)))) / BANDES); const F = f * ton * (1 - 0.46 * w); B.c.push(F * ch * (1 + 0.05 * w), F, F * (2 - ch) * (1 - 0.05 * w)); } };
  for (let k = 0; k < n; k++) for (let i = 0; i < 5; i++) tri([pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)], [nor[i][0], nor[i][1], 0], i === 2 ? 1 : 0.72);
  for (const [k, s] of [[0, -1], [n, 1]]) { const c = [0, 1, 2, 3, 4, 5].map((i) => pt(i, k)); for (const l of [[0, 1, 4, 5], [1, 2, 3, 4]]) tri((s < 0 ? l : l.slice().reverse()).map((i) => c[i]), [0, 0, s], 0.62); }
}
function maillage(B, m, t) {
  const g = new THREE.BufferGeometry(), a = (nom, l, k) => g.setAttribute(nom, new THREE.BufferAttribute(new Float32Array(l), k));
  if (t) for (const l of [B.p, B.n]) for (let i = 0; i < l.length; i += 3) { const x = l[i]; l[i] = l[i + 2]; l[i + 2] = x; }
  a('position', B.p, 3); a('normal', B.n, 3); a('uv', B.uv, 2); a('color', B.c, 3);
  if (t) { for (const att of Object.values(g.attributes)) { const s = att.itemSize, A = att.array; for (let i = 0; i < att.count; i += 3) for (let k = 0; k < s; k++) { const x = A[(i + 1) * s + k]; A[(i + 1) * s + k] = A[(i + 2) * s + k]; A[(i + 2) * s + k] = x; } } }
  return new THREE.Mesh(g, m);
}

/**
 * Plancher x0..x1, z0..z1 (m), dessus à y = 0. sens : axe des planches, 'z' ou 'x' ; coupe : rangs coupés sur une même
 * ligne quand la place est plus longue que les planches ; eau : 0 sec à 1 mouillé ; larg : largeur des planches (m) ; graine : autre bois, autres taches.
 */
export function plancher({ x0, x1, z0, z1, sens = 'z', eau = 0.8, graine = 1, larg = LARG }) {
  const t = sens === 'x', [u0, u1, v0, v1] = t ? [z0, z1, x0, x1] : [x0, x1, z0, z1], g = new THREE.Group(), r = alea(graine + 77);
  const vide = () => ({ p: [], n: [], uv: [], c: [], t }), H = vide(), n = Math.max(1, Math.round((u1 - u0) / larg)), pas = (u1 - u0) / n;
  const m = Math.max(2, Math.round((v1 - v0 - MAD) / ENTRAXE) + 1), axes = Array.from({ length: m }, (_, k) => v0 + MAD / 2 + (k * (v1 - v0 - MAD)) / (m - 1));
  const pans = Math.max(1, Math.ceil((v1 - v0) / 5.6)), rive = Array.from({ length: n + 1 }, (_, i) => u0 + i * pas + (i && i < n ? (r() - 0.5) * 0.02 : 0));
  const coupes = Array.from({ length: pans + 1 }, (_, k) => (k === 0 ? v0 : k === pans ? v1 : axes[Math.round((k * (m - 1)) / pans)]));
  for (let i = 0; i < n; i++) for (let k = 0; k < pans; k++) {
    const a = coupes[k] + (k ? 0.004 + r() * 0.008 : r() * 0.03), b = coupes[k + 1] - (k < pans - 1 ? 0.004 + r() * 0.008 : r() * 0.03), j = JOUR * (0.4 + r());
    piece(H, rive[i] + j / 2, rive[i + 1] - j / 2, a, b, -0.0025 * r(), EP, graine * 1000 + i * 17 + k, eau, graine);
  }
  g.add(maillage(H, matiereBois(), t));
  const M = { p: [], n: [], uv: [], c: [], t: !t };
  axes.forEach((v, k) => piece(M, v - MAD / 2, v + MAD / 2, u0 + 0.02, u1 - 0.02, -EP - 0.003, MAD, graine * 1000 + 700 + k, 0.4, graine));
  g.add(maillage(M, matiereBois(), !t));
  const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.1, 0.002, z1 - z0 - 0.1), fond());
  b.position.set((x0 + x1) / 2, -0.032, (z0 + z1) / 2); b.userData.noEdges = true;
  g.add(b);
  return g;
}
