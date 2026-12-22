// Détails de l'unité 2884 : bouchons à attache des raccords de la console (60903), gaine tressée des gros boyaux au dos de
// la console, inscription blanche des boyaux au sol (60901, 60902).
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { gaine } from '../_commun/raccords.js';

const V = THREE.Vector3;
let BLEU = null, TEXTE = null;
const bleu = () => { if (!BLEU) { BLEU = mat('plastic').clone(); BLEU.name = 'plastique-bleu-2884'; BLEU.color.setHex(0x2e6d93); } return BLEU; };

/** Bouchon rond en caoutchouc bleu pendu par sa lanière au raccord où un boyau est branché. */
export function bouchonsAttache(api, C) {
  for (const [n, t] of [['ROT_A', 0.4], ['ROT_B', -0.3], ['G_RETOUR', 0.2], ['WATER_PUMP', -0.35], ['WIRE_LINE', 0.3]]) {
    const q = C.orif(n), r = q.r, p = q.p.clone().addScaledVector(q.d, 3.2 * r), g = new THREE.Group();
    const col = new THREE.Mesh(new THREE.TorusGeometry(1.42 * r, 0.0022, 8, 28), bleu()); col.quaternion.setFromUnitVectors(new V(0, 0, 1), q.d); col.position.copy(p);
    const cote = new V(0, 1, 0).cross(q.d).normalize(), R = 1.55 * r + 0.006, c = p.clone().addScaledVector(cote, Math.sign(t) * 1.5 * r); c.y -= 1.3 * r + 0.03 + R;
    const a = p.clone().addScaledVector(cote, Math.sign(t) * 1.42 * r), b = c.clone().setY(c.y + R);
    const lan = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).addScaledVector(cote, Math.sign(t) * 0.008), b]), 14, 0.0024, 7), bleu());
    const f = q.d.clone().multiplyScalar(0.7).addScaledVector(cote, t).normalize();
    const d = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [R - 0.001, 0], [R, 0.001], [R, 0.004], [R - 0.001, 0.005], [r * 0.95, 0.005], [r * 0.95, 0.013], [r * 0.7, 0.015], [0, 0.015]].map(([x, y]) => new THREE.Vector2(x, y)), 30), bleu());
    d.quaternion.setFromUnitVectors(new V(0, 1, 0), f); d.position.copy(c);
    g.add(col, lan, d); g.traverse((o) => { o.userData.noEdges = true; }); api.add(g);
  }
}

let TOILE = null;
/** Manchons de toile brune, serrés par deux attaches, sur les gros boyaux à leur sortie du dos de la console (60903). */
export function manchons(api, C, poses) {
  if (!TOILE) { TOILE = mat('rubber').clone(); TOILE.name = 'toile-brune-2884'; TOILE.color.setHex(0x40362e); TOILE.roughness = 0.95; TOILE.userData = { ...TOILE.userData, usee: true }; }
  for (const [n, L] of [['ROT_A', 0.42], ['ROT_B', 0.3], ['G_RETOUR', 0.5], ['WATER_PUMP', 0.34]]) {
    const q = C.orif(n), b = poses.find(({ l }) => Math.min(l[0].distanceTo(q.p), l.at(-1).distanceTo(q.p)) < 0.25 && l.some((v) => v.distanceTo(q.p) < 6 * q.r));
    if (!b) continue;
    const l = b.l[0].distanceTo(q.p) < b.l.at(-1).distanceTo(q.p) ? b.l : [...b.l].reverse(), p = [];
    let s = 0; for (let i = 1; i < l.length && s < L; i++) { s += l[i].distanceTo(l[i - 1]); if (s > 4.2 * b.r) p.push(l[i].clone()); }
    if (p.length < 4) continue;
    api.add(gaine(p, b.r * 1.2, TOILE));
    for (const [a, c] of [[p[0], p[1]], [p.at(-1), p.at(-2)]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(b.r * 1.12, b.r * 0.14, 8, 24), TOILE); t.position.copy(a); t.quaternion.setFromUnitVectors(new V(0, 0, 1), c.clone().sub(a).normalize()); t.userData.noEdges = true; api.add(t); }
  }
}

function matTexte() {
  if (TEXTE) return TEXTE;
  TEXTE = new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  TEXTE.name = 'inscription-2884';
  if (typeof document === 'undefined') { TEXTE.opacity = 0; return TEXTE; }
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64;
  const c = cv.getContext('2d'); c.font = 'bold 46px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.letterSpacing = '5px';
  c.fillText('HYDRAULIC   100R2AT   MSHA  IC-293/1', 14, 34);
  c.globalCompositeOperation = 'destination-out';
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 160; i++) { c.globalAlpha = 0.25 + 0.6 * r(); c.fillRect(r() * 1024, r() * 64, 2 + r() * 14, 1 + r() * 3); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEXTE.map = t;
  return TEXTE;
}
/** Bande de texte sur le dessus des boyaux noirs couchés au sol, là où ils sont droits et posés. */
export function inscriptions(api, racine) {
  let i = 0;
  const geos = [];
  racine.traverse((o) => {
    const p = o.geometry?.parameters; if (!p?.path || !/^hose/.test(o.material.name) || p.radius < 0.012) return;
    const c = p.path, L = c.getLength(), r = p.radius, larg = r * 0.95, long = larg * 16;
    for (let s = 0.7 + (i++ % 3) * 0.25; s + long < L - 0.6; s += 1.9) {
      const P = [], U = [], F = [], n = 26, m = 3;
      let ok = true;
      for (let j = 0; j <= n && ok; j++) {
        const u = (s + (long * j) / n) / L, q = c.getPointAt(u), t = c.getTangentAt(u);
        if (Math.abs(t.y) > 0.25 || q.y > 0.2) { ok = false; break; }
        const w = new V(0, 1, 0).cross(t).normalize(), h = t.clone().cross(w).normalize();
        for (let k = 0; k <= m; k++) { const a = ((k / m - 0.5) * larg) / r, x = q.clone().addScaledVector(h, Math.cos(a) * (r + 0.0007)).addScaledVector(w, Math.sin(a) * (r + 0.0007)); P.push(x.x, x.y, x.z); U.push(j / n, k / m); if (j < n && k < m) { const A = j * (m + 1) + k; F.push(A, A + m + 1, A + 1, A + 1, A + m + 1, A + m + 2); } }
      }
      if (!ok) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(F); g.computeVertexNormals();
      const e = new THREE.Mesh(g, matTexte()); e.userData.noEdges = true; geos.push(e);
    }
  });
  geos.forEach((e) => api.add(e));
}
