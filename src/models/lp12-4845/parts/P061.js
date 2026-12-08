// P061 — Siège à suspension 1013808 (manuel 2011076, pages 36 et 37) : siège à suspension mécanique basse
// « MSG65 » à soufflet, coussins en vinyle noir, dossier inclinable avec rallonge, boîte à documents au dos,
// accoudoirs relevables, glissières de réglage avant-arrière, ceinture à enrouleur.
// Repère (composant) : origine au centre de la base, sous les glissières (niveau du plancher où le siège est
// posé) ; x vers l'avant (l'occupant regarde vers +x), y vers le haut, z vers la droite de l'occupant.
// Hors tout ≈ 0,71 (x, poignées et boîte à documents comprises) × 1,09 (y, rallonge comprise) × 0,66 (z, accoudoirs compris) m.
// Cotes : aucune n'est imprimée au manuel ; dimensions d'un siège à suspension basse du commerce de ce type
// (assise 0,50 m de large et 0,47 m de profondeur, dossier 0,62 m, suspension de 0,12 m sous l'assise,
// glissières entraxe 0,28 m, course ±0,08 m) — estimées. Formes et ordre des pièces d'après la vue éclatée
// (page 36) ; couleurs d'après la photo de la cabine (vinyle noir, levier chromé, embase noire).
// La trousse 27 (ceinture et visserie, encadrée à part sur le dessin) remplace la ceinture 21 : non dessinée.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, withFinish } from '../../../viewer/materials.js';

// Vinyle noir des coussins : légèrement satiné.
const VINYLE = withFinish(new THREE.MeshPhysicalMaterial({ color: 0x1d1e21, metalness: 0, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.45 }), 'plastic');
VINYLE.name = 'lp12-vinyle';
VINYLE.polygonOffset = true; VINYLE.polygonOffsetFactor = 1; VINYLE.polygonOffsetUnits = 1;

/**
 * Coussin rembourré : boîte w × h × d (x, y, z) centrée, arêtes arrondies de rayon r finement facettées,
 * déformée ensuite par deform(p) (p = [x, y, z] modifié sur place : bombé, bourrelets, galbe lombaire).
 */
export function coussin(w, h, d, r, material, deform = null, { nIn = 8, nArc = 3 } = {}) {
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...H);
  const I = H.map((x) => Math.max(x - r, 0));
  const samp = (a) => {
    const o = [];
    for (let k = nArc; k >= 1; k--) o.push(-I[a] - r * Math.tan((k / nArc) * Math.PI / 4));
    if (I[a] < 1e-6) o.push(0);
    else for (let j = 0; j <= nIn; j++) o.push(-I[a] + (2 * I[a] * j) / nIn);
    for (let k = 1; k <= nArc; k++) o.push(I[a] + r * Math.tan((k / nArc) * Math.PI / 4));
    return o;
  };
  const S3 = [samp(0), samp(1), samp(2)];
  const pos = [], idx = [];
  const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
  const p = [0, 0, 0];
  for (const [k, u, v, s] of faces) {
    const base = pos.length / 3, su = S3[u], sv = S3[v];
    for (let j = 0; j < sv.length; j++) {
      for (let i = 0; i < su.length; i++) {
        p[k] = s * H[k]; p[u] = su[i]; p[v] = sv[j];
        const q = p.map((c, a) => Math.max(-I[a], Math.min(I[a], c)));
        const n = p.map((c, a) => c - q[a]);
        const l = Math.hypot(...n) || 1;
        const o = q.map((c, a) => c + (n[a] / l) * r);
        if (deform) deform(o);
        pos.push(...o);
      }
    }
    const nu = su.length;
    for (let j = 0; j < sv.length - 1; j++) {
      for (let i = 0; i < nu - 1; i++) {
        const a = base + j * nu + i, b = a + 1, c = a + nu, e = c + 1;
        if (s > 0) idx.push(a, b, e, a, e, c);
        else idx.push(a, e, b, a, c, e);
      }
    }
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo = mergeVertices(geo, 1e-5);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat(material));
}

const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Sangle plate (ceinture) le long d'une ligne brisée ; n : normale de la face de la sangle. */
function sangle(api, pts, n, largeur = 0.048, ep = 0.0025, material = 'black') {
  const { S } = api;
  const morceaux = [];
  const N = new THREE.Vector3(...n).normalize();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]);
    const dir = b.clone().sub(a);
    const L = dir.length();
    dir.normalize();
    const nn = N.clone().sub(dir.clone().multiplyScalar(N.dot(dir))).normalize();
    const w = new THREE.Vector3().crossVectors(dir, nn);
    const m = S.box(L + ep, ep, largeur, material);
    m.matrix.makeBasis(dir, nn, w);
    m.matrix.setPosition(a.clone().add(b).multiplyScalar(0.5));
    m.matrix.decompose(m.position, m.quaternion, m.scale);
    morceaux.push(m);
  }
  return S.merged(morceaux, material);
}

/** Point du dossier (repère du dossier : origine à l'articulation, y le long du dossier) dans le repère du siège. */
const HX = -0.215, HY = 0.235, INCL = 0.17;

export default function P061(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, rod, lathe, tube, merged, extrude } = S;
  const P = (ref, obj, e, o) => api.part(ref, obj, e, o);

  // ---------------------------------------------------------------- 20 — jeu de glissières (×2 rails)
  {
    const g = [];
    for (const s of [-1, 1]) {
      const z = s * 0.14;
      // Rail fixe en U (fond percé), rail mobile en tôle emboutie, bille de roulement suggérée par les lèvres.
      g.push(box(0.4, 0.003, 0.042, 'blackCast', { pos: [0, 0.0015, z] }));
      for (const dz of [-0.019, 0.019]) g.push(box(0.4, 0.016, 0.003, 'blackCast', { pos: [0, 0.009, z + dz] }));
      for (const dz of [-0.016, 0.016]) g.push(box(0.4, 0.003, 0.008, 'blackCast', { pos: [0, 0.0165, z + dz] }));
      g.push(box(0.36, 0.018, 0.026, 'zinc', { r: 0.003, pos: [0.012, 0.026, z] }));
      for (const x of [-0.16, 0.16]) g.push(at(cyl(0.006, 0.004, 'blackOxide', { seg: 12 }), [x, -0.0005, z]));
    }
    // Peigne de verrouillage sur le rail gauche (crans) et ressort de rappel.
    for (let k = 0; k < 9; k++) g.push(box(0.006, 0.012, 0.005, 'zinc', { pos: [-0.08 + k * 0.02, 0.012, -0.14 - 0.023] }));
    g.push(S.spring(0.004, 0.0012, 0.05, 8, 'zinc', { axis: 'x', pos: [-0.15, 0.03, -0.165] }));
    P('20', merged(g, 'blackCast'), [0, -0.12, 0]);
  }

  // ---------------------------------------------------------------- 23 — visserie de fixation (rails → embase)
  {
    const pts = [];
    for (const s of [-1, 1]) for (const x of [-0.11, 0.11]) pts.push([x, 0.046, s * 0.14]);
    const vis = S.boltSet(pts, 0.008, 0.028, 'zinc', { washer: true });
    const ecrous = merged(pts.map(([x, , z]) => S.nut(0.013, 0.008, 'zinc', { pos: [x, -0.004, z] })), 'zinc');
    P('23', group(vis, ecrous), [0, -0.06, 0]);
  }

  // ---------------------------------------------------------------- 17 — bras oscillants (embase et ciseaux)
  {
    const g = [];
    g.push(S.plate(0.4, 0.36, 0.008, 'black', { r: 0.012, holes: [[-0.11, -0.14, 0.005], [0.11, -0.14, 0.005], [-0.11, 0.14, 0.005], [0.11, 0.14, 0.005]] }));
    g[0].position.y = 0.04;
    // Ciseaux : deux paires de bras croisés de chaque côté, axe central, galets aux extrémités.
    for (const s of [-1, 1]) {
      const z = s * 0.125;
      g.push(rod([-0.16, 0.05, z], [0.16, 0.148, z], 0.009, 'black'));
      g.push(rod([-0.16, 0.148, z + s * 0.018], [0.16, 0.05, z + s * 0.018], 0.009, 'black'));
      g.push(at(cyl(0.012, 0.03, 'darkSteel', { axis: 'z', seg: 16 }), [0, 0.099, z + s * 0.009]));
      for (const [x, y] of [[-0.16, 0.05], [0.16, 0.148], [-0.16, 0.148], [0.16, 0.05]]) g.push(at(cyl(0.013, 0.012, 'plastic', { axis: 'z', seg: 16 }), [x, y, z + s * 0.009]));
    }
    // Tubes de liaison entre côtés.
    for (const [x, y] of [[-0.16, 0.05], [0.16, 0.148]]) g.push(at(cyl(0.008, 0.25, 'black', { axis: 'z', seg: 12 }), [x, y, 0]));
    P('17', merged(g, 'black'), [0, -0.2, 0]);
  }

  // ---------------------------------------------------------------- 13 — soufflet (caoutchouc annelé)
  {
    const ax = 0.205, az = 0.19, rc = 0.04;
    const chemin = (k) => {
      const o = [];
      const c = [[ax - rc, az - rc, 0], [-ax + rc, az - rc, Math.PI / 2], [-ax + rc, -az + rc, Math.PI], [ax - rc, -az + rc, 1.5 * Math.PI]];
      for (const [cx, cz, a0] of c) for (let i = 0; i <= 4; i++) {
        const a = a0 + (i / 4) * Math.PI / 2;
        o.push([cx + (rc - k) * Math.cos(a), 0, cz + (rc - k) * Math.sin(a)]);
      }
      return o;
    };
    const plis = [];
    for (let i = 0; i < 5; i++) {
      const k = i % 2 ? 0.008 : 0;
      plis.push(at(tube(chemin(k), 0.0115, 'rubber', { closed: true, seg: 80, radial: 8, ends: 'none' }), [0, 0.057 + i * 0.0205, 0]));
    }
    P('13', merged(plis, 'rubber'), [0.3, 0, 0]);
  }

  // ---------------------------------------------------------------- 18 — amortisseur (dans le soufflet)
  {
    const A = [-0.14, 0.058, 0.055], B = [0.12, 0.14, 0.055];
    const Mx = [A[0] + (B[0] - A[0]) * 0.58, A[1] + (B[1] - A[1]) * 0.58, A[2]];
    P('18', group(
      rod(A, Mx, 0.014, 'black', 20),
      rod(Mx, B, 0.005, 'chrome', 12),
      at(ring(0.011, 0.005, 0.014, 'darkSteel', { axis: 'z', seg: 16 }), A),
      at(ring(0.011, 0.005, 0.014, 'darkSteel', { axis: 'z', seg: 16 }), B),
    ), [0, 0.02, 0.35]);
  }

  // ---------------------------------------------------------------- 10 — suspension MSG65 (cadre supérieur, flasques)
  {
    const g = [];
    const cadre = S.plate(0.42, 0.42, 0.006, 'black', { r: 0.02, cutouts: [[0, 0, 0.3, 0.3]] });
    cadre.position.y = 0.166;
    g.push(cadre);
    for (const s of [-1, 1]) g.push(box(0.4, 0.024, 0.004, 'black', { pos: [0, 0.156, s * 0.208] }));
    for (const x of [-0.2, 0.2]) g.push(box(0.004, 0.024, 0.4, 'black', { pos: [x, 0.156, 0] }));
    // Flasques d'articulation du dossier (de chaque côté), percées à l'axe du dossier.
    const fl = [[-0.26, 0.15], [-0.12, 0.15], [-0.12, 0.175], [-0.17, 0.26], [-0.215, 0.27], [-0.25, 0.25]];
    for (const s of [-1, 1]) g.push(at(extrude(fl, 0.005, 'black', { holes: [[HX, HY, 0.009]] }), [0, 0, s * 0.236]));
    P('10', merged(g, 'black'), [0, 0.1, 0]);
  }

  // ---------------------------------------------------------------- 25 — patins (glissement du coussin)
  P('25', merged([-1, 1].map((s) => box(0.05, 0.006, 0.022, 'lightGrey', { r: 0.003, pos: [0.15, 0.172, s * 0.15] })), 'lightGrey'), [0.15, 0.12, 0]);

  // ---------------------------------------------------------------- 9 — contacteur de présence et faisceau
  P('9', group(
    box(0.05, 0.012, 0.035, 'plastic', { r: 0.003, pos: [0.04, 0.162, 0] }),
    tube([[0.015, 0.162, 0.008], [-0.06, 0.16, 0.03], [-0.15, 0.16, 0.06], [-0.2, 0.15, 0.07]], 0.0025, 'black', { seg: 24, radial: 6 }),
  ), [0.12, 0.22, 0.1]);

  // ---------------------------------------------------------------- 24 — câble adaptateur (vers le faisceau de la cabine)
  {
    const c = S.cable([[-0.2, 0.15, 0.07], [-0.235, 0.13, 0.08], [-0.25, 0.09, 0.1], [-0.25, 0.06, 0.12]], 0.003);
    P('24', group(c, box(0.025, 0.035, 0.02, 'plastic', { r: 0.003, pos: [-0.25, 0.04, 0.12] })), [-0.2, 0, 0.1]);
  }

  // ---------------------------------------------------------------- 15 — boîtier de réglage du poids, 14 — poignée
  P('15', group(
    box(0.035, 0.07, 0.13, 'plastic', { r: 0.008, pos: [0.215, 0.1, 0] }),
    box(0.002, 0.014, 0.05, 'white', { pos: [0.2335, 0.122, 0] }),
    box(0.0025, 0.004, 0.004, 'safety', { pos: [0.2345, 0.122, 0.006] }),
  ), [0.2, 0, 0]);
  P('14', group(
    box(0.014, 0.022, 0.11, 'plastic', { r: 0.006, pos: [0.24, 0.088, 0] }),
    at(cyl(0.012, 0.012, 'darkSteel', { axis: 'x', seg: 18 }), [0.236, 0.088, 0]),
  ), [0.3, -0.04, 0]);

  // ---------------------------------------------------------------- 19 — poignée de réglage avant-arrière (étrier chromé)
  P('19', tube([[0.15, 0.03, -0.155], [0.235, 0.03, -0.155], [0.262, 0.032, -0.12], [0.268, 0.034, 0.05], [0.255, 0.036, 0.12]], 0.006, 'chrome', { seg: 40, radial: 10 }), [0.15, -0.04, 0]);

  // ---------------------------------------------------------------- 2 — coussin d'assise
  {
    const w = 0.47, h = 0.105, d = 0.5;
    const c = coussin(w, h, d, 0.04, VINYLE, (p) => {
      const f = Math.max(0, p[1] / (h / 2));
      const ux = p[0] / (w / 2), uz = Math.abs(p[2]) / (d / 2);
      // Bombé, bourrelets latéraux, panneau central piqué légèrement creusé, avant plus étroit.
      p[1] += f * (0.012 * (1 - ux * ux) + 0.028 * lisse(0.55, 0.95, uz) - 0.006 * (1 - lisse(0.5, 0.6, uz)) * (1 - lisse(0.75, 0.85, Math.abs(ux))) - 0.016 * lisse(0.55, 1, ux));
      p[2] *= 1 - 0.035 * (ux + 1) / 2;
    });
    c.position.set(0.01, 0.175 + h / 2, 0);
    // Coutures du panneau central (deux rainures transversales).
    const coutures = [-0.08, 0.08].map((x) => box(0.004, 0.002, 0.25, 'plastic', { pos: [x + 0.01, 0.175 + h - 0.004, 0] }));
    P('2', group(c, merged(coutures, 'plastic')), [0.12, 0.45, 0]);
  }

  // ---------------------------------------------------------------- dossier (repère du dossier, articulé et incliné)
  const dos = (obj) => {
    const g = group(obj);
    g.position.set(HX, HY, 0);
    g.rotation.z = INCL;
    return g;
  };

  // 4 — coque du dossier : coque emboutie, deux joues d'articulation percées.
  {
    const coque = coussin(0.045, 0.6, 0.48, 0.02, 'blackCast', (p) => {
      const uy = p[1] / 0.3;
      p[2] *= 1 + 0.04 * uy - 0.16 * lisse(0.72, 1, uy) ** 2;
      p[0] -= 0.015 * Math.abs(p[2]) / 0.24;
    }, { nIn: 6, nArc: 2 });
    coque.position.set(-0.05, 0.35, 0);
    const joues = [-1, 1].map((s) => at(extrude([[-0.035, -0.03], [0.02, -0.03], [0.02, 0.09], [-0.035, 0.12]], 0.006, 'blackCast', { holes: [[0, 0, 0.009]] }), [0, 0, s * 0.23]));
    P('4', dos(group(coque, ...joues)), [-0.3, 0.45, 0]);
  }
  // 1 — coussin de dossier : bourrelets latéraux, galbe lombaire, épaules plus larges.
  {
    const w = 0.075, h = 0.56, d = 0.46;
    const c = coussin(w, h, d, 0.03, VINYLE, (p) => {
      const f = Math.max(0, p[0] / (w / 2));
      const uy = p[1] / (h / 2), uz = Math.abs(p[2]) / (d / 2);
      p[0] += f * (0.02 * Math.exp(-(((uy + 0.35) / 0.35) ** 2)) + 0.03 * lisse(0.6, 0.95, uz) * (1 - lisse(0.4, 0.9, uy)));
      p[2] *= 1 + 0.05 * uy - 0.16 * lisse(0.72, 1, uy) ** 2;
    });
    c.position.set(0.012, 0.36, 0);
    P('1', dos(c), [0.25, 0.5, 0]);
  }
  // 3 — rallonge de dossier : coussin sur deux tiges chromées.
  {
    const c = coussin(0.09, 0.19, 0.4, 0.035, VINYLE, (p) => {
      const f = Math.max(0, p[0] / 0.045);
      p[0] += f * 0.012 * (1 - (p[2] / 0.2) ** 2);
    });
    c.position.set(-0.01, 0.755, 0);
    const tiges = [-1, 1].map((s) => at(cyl(0.006, 0.09, 'chrome', { seg: 12 }), [-0.03, 0.665, s * 0.09]));
    P('3', dos(group(c, ...tiges)), [-0.1, 0.5, 0]);
  }
  // 7 — boîte à documents au dos du dossier : bac et couvercle à loquet.
  {
    const bac = coussin(0.05, 0.36, 0.36, 0.012, 'plastic', null, { nIn: 4, nArc: 2 });
    bac.position.set(-0.1, 0.36, 0);
    P('7', dos(group(
      bac,
      box(0.004, 0.33, 0.33, 'plastic', { r: 0.002, pos: [-0.127, 0.36, 0] }),
      box(0.012, 0.03, 0.06, 'black', { r: 0.004, pos: [-0.13, 0.52, 0] }),
    )), [-0.4, 0.1, 0]);
  }
  // 5 — bouton du réglage lombaire (côté gauche de la coque).
  P('5', dos(at(lathe([[0, 0], [0.024, 0], [0.026, 0.006], [0.022, 0.018], [0.014, 0.024], [0, 0.024]], 'plastic', { axis: 'z', seg: 24 }), [-0.045, 0.2, -0.24], [Math.PI, 0, 0])), [0, 0, -0.2]);

  // ---------------------------------------------------------------- 6 — paliers du dossier (axes et bagues, deux côtés)
  {
    const g = [];
    for (const s of [-1, 1]) {
      g.push(at(cyl(0.008, 0.05, 'zinc', { axis: 'z', seg: 16 }), [HX, HY, s * 0.24]));
      g.push(at(ring(0.014, 0.008, 0.008, 'plastic', { axis: 'z', seg: 16 }), [HX, HY, s * 0.244]));
      g.push(at(S.nut(0.017, 0.008, 'zinc', { axis: 'z' }), [HX, HY, s * 0.266]));
    }
    P('6', merged(g, 'zinc'), [0, 0, 0], { labelAt: [HX, HY, 0.27] });
  }
  // 26 — mécanisme de réglage du dossier (ferrure à crans, côté droit) ; 22 — levier de réglage.
  P('26', group(
    at(cyl(0.04, 0.01, 'darkSteel', { axis: 'z', seg: 32 }), [HX, HY, 0.244]),
    at(S.gear(0.028, 0.032, 24, 0.006, 'darkSteel', { axis: 'z' }), [HX, HY, 0.25]),
  ), [0, 0, 0.25]);
  P('22', group(
    rod([HX + 0.01, HY, 0.282], [HX + 0.12, HY - 0.035, 0.29], 0.006, 'darkSteel'),
    at(box(0.07, 0.022, 0.018, 'plastic', { r: 0.008 }), [HX + 0.15, HY - 0.044, 0.292], [0, 0, -0.3]),
  ), [0.1, 0, 0.3]);

  // ---------------------------------------------------------------- 8 — caches d'articulation (×2)
  {
    const prof = [[-0.06, -0.07], [0.05, -0.07], [0.07, -0.03], [0.06, 0.03], [0.02, 0.07], [-0.04, 0.08], [-0.07, 0.03]];
    for (const s of [-1, 1]) {
      const c = extrude(prof, 0.012, 'plastic', { bevel: 0.005 });
      P('8', at(c, [HX + 0.005, HY - 0.015, s * 0.26]), [0, 0, s * 0.22]);
    }
  }

  // ---------------------------------------------------------------- 11 / 12 — accoudoirs gauche et droit
  for (const [ref, s] of [['11', -1], ['12', 1]]) {
    const pad = coussin(0.3, 0.06, 0.075, 0.026, VINYLE, (p) => {
      const f = Math.max(0, p[1] / 0.03);
      p[1] += f * 0.008 * (1 - (p[0] / 0.15) ** 2);
    });
    pad.position.set(-0.07, 0.445, s * 0.29);
    P(ref, group(
      pad,
      box(0.24, 0.012, 0.05, 'blackCast', { r: 0.004, pos: [-0.08, 0.41, s * 0.29] }),
      at(box(0.035, 0.11, 0.008, 'blackCast', { r: 0.003 }), [-0.215, 0.38, s * 0.262], [0, 0, 0.17]),
      at(cyl(0.012, 0.02, 'zinc', { axis: 'z', seg: 16 }), [-0.235, 0.345, s * 0.262]),
      at(cyl(0.011, 0.01, 'plastic', { seg: 16 }), [0.04, 0.4, s * 0.29]),
    ), [0, 0.05, s * 0.3]);
  }

  // ---------------------------------------------------------------- 21 — ceinture à enrouleur
  {
    const enrouleur = coussin(0.07, 0.09, 0.04, 0.01, 'plastic', null, { nIn: 3, nArc: 2 });
    enrouleur.position.set(-0.19, 0.22, 0.3);
    const brin = sangle(api, [[-0.17, 0.27, 0.3], [-0.1, 0.32, 0.25], [-0.0, 0.335, 0.12], [0.03, 0.33, -0.08], [0.02, 0.31, -0.2]], [0.6, 1, 0], 0.048, 0.0025, 'rubber');
    P('21', group(
      enrouleur,
      brin,
      box(0.035, 0.006, 0.05, 'chrome', { r: 0.002, pos: [0.015, 0.305, -0.22] }),
      at(box(0.09, 0.03, 0.05, 'plastic', { r: 0.008 }), [-0.02, 0.29, -0.27], [0, 0, 0.35]),
      box(0.012, 0.012, 0.03, 'safety', { pos: [0.02, 0.305, -0.27] }),
      sangle(api, [[-0.06, 0.275, -0.27], [-0.17, 0.2, -0.27]], [0, 0, 1], 0.03, 0.0025, 'rubber'),
    ), [0.15, 0.25, 0]);
  }

  // ---------------------------------------------------------------- 16 — trousses de pièces de rechange (×3)
  {
    const coins = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) coins.push([sx * 0.17, 0, sz * 0.155]);
    P('16', merged(coins.map(([x, , z]) => S.nut(0.013, 0.008, 'zinc', { pos: [x, 0.048, z] })), 'zinc'), [0, -0.3, 0.2]);
    P('16', S.boltSet(coins.map(([x, , z]) => [x * 1.05, 0.169, z * 1.2]), 0.008, 0.02, 'zinc', { washer: true }), [0, 0.3, 0.3]);
    P('16', group(
      at(cyl(0.005, 0.03, 'zinc', { axis: 'z', seg: 12 }), [-0.14, 0.058, 0.055]),
      at(cyl(0.005, 0.03, 'zinc', { axis: 'z', seg: 12 }), [0.12, 0.14, 0.055]),
    ), [0, 0.1, 0.5]);
  }

  return { view: { dir: [1, 0.7, -1] } };
}
