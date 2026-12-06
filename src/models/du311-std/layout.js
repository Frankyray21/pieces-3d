// Repère machine du DU311 s/n 10703, commun au porteur (P208), au pont arrière
// (P416), à la glissière (P164) et aux options (P012, P020) : origine au sol
// sous l'axe de l'articulation centrale, X vers l'avant (avance), Y vers le
// haut, +Z à droite (côté cabine).
// Le manuel ne cote pas la machine : longueurs et largeurs sont mesurées sur
// les vues de dessus et de dessous (pages 12 et 212) à l'échelle des pneus
// 12.00-20 (Ø 1,12 m), les hauteurs estimées sur la vue générale (page 10).
import * as THREE from 'three';

export const WHEEL = { r: 0.56, w: 0.31, z: 0.86 };
export const AXLE = { front: 1.65, rear: -1.63, y: WHEEL.r };

export const M = {
  frameZ: 0.48, // flancs des châssis avant et arrière
  frameBot: 0.42,
  frameTop: 1.0,
  fender: 1.2, // dessus des garde-boue avant
  nose: 2.2, // nez du châssis avant (appui de la glissière)
  cab: { x0: -1.05, x1: -0.15, z0: -0.38, z1: 0.98, top: 2.22 },
  engine: { x0: -2.75, x1: -1.1, top: 1.95 },
  rear: -4.4, // arrière du pont arrière
  jackX: -2.5, // vérins de stabilisation arrière
};

// ------------------------------------------------------------------ pneu 12.00-20

// Pneu minier 12.00-20 à barrettes (type traction et roc, monté chambre à air sur jante à cercle de verrouillage),
// neuf : barrettes en chevrons à arêtes nettes et flancs en dépouille, épaulement à contreforts, flancs avec bourrelet
// de protection de jante, filet de moulage et inscriptions moulées en relief (dimension, nombre de plis, catégorie
// de sculpture, montage), gomme noire mate. La boue grise des cuttings vient de l'usure du simulateur (usure.js :
// profil propre au pneu, boue jusque dans les creux de la sculpture).

// Profil de la carcasse (demi-profil [r, z] du talon à la bande de roulement) : flanc bombé, épaulement arrondi,
// bande de roulement plate de 0,18 m (rayon 0,528 m sous les barrettes).
const CARCASSE = [[0.262, -0.092], [0.29, -0.118], [0.34, -0.143], [0.4, -0.155], [0.46, -0.1519], [0.5, -0.1395], [0.518, -0.1194], [0.528, -0.0899]];
/** Rayon de la carcasse à la distance axiale z du plan médian (bande de roulement puis épaulement). */
function rayonCarcasse(z) {
  z = Math.abs(z);
  if (z <= 0.0899) return 0.528;
  for (let i = CARCASSE.length - 1; i > 0; i--) {
    const [r0, z0] = CARCASSE[i], [r1, z1] = CARCASSE[i - 1];
    if (z <= -z1) return r0 + (r1 - r0) * (z - -z0) / (-z1 - -z0);
  }
  return 0.4;
}
/** Distance axiale du flanc au plan médian, au rayon r (flanc entre le talon et l'épaulement). */
function flancZ(r) {
  for (let i = 1; i < 5; i++) {
    const [r0, z0] = CARCASSE[i - 1], [r1, z1] = CARCASSE[i];
    if (r <= r1) return -(z0 + (z1 - z0) * (Math.max(r, r0) - r0) / (r1 - r0));
  }
  return 0.155;
}

/** Triangles fermés, orientés vers « dehors » (normales justes) ; geo() les rend en maillage. */
function triangles() {
  const pos = [];
  const tri = (a, b, c, dehors) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    if (nx * dehors[0] + ny * dehors[1] + nz * dehors[2] < 0) pos.push(...a, ...c, ...b);
    else pos.push(...a, ...b, ...c);
  };
  const quad = (a, b, c, d, dehors) => { tri(a, b, c, dehors); tri(a, c, d, dehors); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g);
  };
  return { tri, quad, geo };
}

/** Nombre pseudo-aléatoire reproductible dans [0, 1) (usure propre à chaque barrette, même à chaque chargement). */
const hasard = (a) => { const x = Math.sin(a * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Bande de roulement : deux rangées de 20 barrettes décalées d'un demi-pas, inclinées de 25° (chevrons), de 4,5 cm de
 * large au centre et 6,5 cm à l'épaulement, flancs en dépouille (le dessus est 18 % plus étroit que la base). Chaque
 * barrette suit la carcasse : base noyée de 4 mm sur toute sa longueur, et elle descend sur l'épaulement en contrefort
 * (rien ne flotte au-dessus du flanc). Axe selon Z.
 * Pneu en service (François, 2026-12-06 : « ajoute réalisme usure et saleté ») : 32 mm de sculpture à neuf, il en
 * reste 22 à 26 selon la barrette ; arêtes du dessus arrondies par le roc (chanfrein de 4 mm), usure en dents de scie
 * (le bord d'attaque plus bas de 2 à 4 mm), et une barrette sur quatre écornée par le roc (morceau de gomme arraché,
 * 7 à 13 mm de profond sur 3 cm).
 */
function bandeRoulement() {
  const n = 20, K = 10, z0 = 0.004, z1 = 0.148, prof = 0.032, Rmax = WHEEL.r, pente = Math.tan((25 * Math.PI) / 180), ch = 0.004;
  const { tri, quad, geo } = triangles();
  const P = (th, r, z) => [r * Math.cos(th), r * Math.sin(th), z];
  for (let i = 0; i < n; i++) {
    for (const s of [1, -1]) {
      const id = i * 2 + (s > 0 ? 0 : 1);
      const use = 0.006 + 0.004 * hasard(id), dent = 0.002 + 0.002 * hasard(id + 0.31);
      const ecorne = hasard(id + 0.73) < 0.25 ? { k: 1 + Math.floor(hasard(id + 0.91) * 7), p: 0.007 + 0.006 * hasard(id + 0.47) } : null;
      const th0 = ((i + (s > 0 ? 0 : 0.5)) / n) * Math.PI * 2;
      const sec = [];
      for (let k = 0; k <= K; k++) {
        const t = k / K, za = z0 + t * (z1 - z0), z = s * za, rc = rayonCarcasse(z);
        const th = th0 + ((za - z0) * pente) / 0.53;
        const db = (0.0225 + t * 0.01) / rc, dt = db * 0.82, c = ch / rc;
        const rb = rc - 0.004;
        const creux = ecorne && (k === ecorne.k || k === ecorne.k + 1) ? ecorne.p : 0;
        const rL = Math.max(rb + 0.008, Math.min(Rmax, rc + prof) - use - creux), rR = Math.max(rb + 0.007, rL - dent);
        sec.push({
          th, z,
          Lb: P(th - db, rb, z), Rb: P(th + db, rb, z),
          Rm: P(th + dt, rR - ch, z), Rt: P(th + dt - c, rR, z), Lt: P(th - dt + c, rL, z), Lm: P(th - dt, rL - ch, z),
        });
      }
      const contour = ['Lb', 'Rb', 'Rm', 'Rt', 'Lt', 'Lm'];
      for (let k = 0; k < K; k++) {
        const a = sec[k], b = sec[k + 1], thm = (a.th + b.th) / 2;
        const rad = [Math.cos(thm), Math.sin(thm), 0], tan = [-Math.sin(thm), Math.cos(thm), 0];
        const sens = [rad.map((x) => -x), tan, rad.map((x, j) => x + tan[j]), rad, rad.map((x, j) => x - tan[j]), tan.map((x) => -x)];
        contour.forEach((q, j) => { const q2 = contour[(j + 1) % 6]; quad(a[q], a[q2], b[q2], b[q], sens[j]); });
      }
      // bouts : éventail depuis le milieu de la section
      for (const [c, sz] of [[sec[0], -s], [sec[K], s]]) {
        const m = [0, 1, 2].map((j) => contour.reduce((acc, q) => acc + c[q][j], 0) / 6);
        contour.forEach((q, j) => tri(m, c[q], c[contour[(j + 1) % 6]], [0, 0, sz]));
      }
    }
  }
  return geo();
}

// Police bâton des inscriptions moulées (cellule 4 × 6, traits en polylignes).
const GLYPHES = {
  0: [[[0, 0], [4, 0], [4, 6], [0, 6], [0, 0]]], 1: [[[1, 5], [2, 6], [2, 0]], [[1, 0], [3, 0]]],
  2: [[[0, 6], [4, 6], [4, 3], [0, 3], [0, 0], [4, 0]]], 4: [[[0, 6], [0, 3], [4, 3]], [[3, 6], [3, 0]]],
  '.': [[[1.6, 0.4], [2.4, 0.4]]], '-': [[[0.8, 3], [3.2, 3]]],
  B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]],
  C: [[[4, 6], [0, 6], [0, 0], [4, 0]]], E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3, 3]]],
  K: [[[0, 6], [0, 0]], [[4, 6], [0, 3], [4, 0]]], L: [[[0, 6], [0, 0], [4, 0]]], O: [[[0, 0], [4, 0], [4, 6], [0, 6], [0, 0]]],
  P: [[[0, 0], [0, 6], [4, 6], [4, 3], [0, 3]]], R: [[[0, 0], [0, 6], [4, 6], [4, 3], [0, 3]], [[1.5, 3], [4, 0]]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], U: [[[0, 6], [0, 0], [4, 0], [4, 6]]], Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
};
// Inscriptions de chaque flanc : [texte, angle du milieu (°), hauteur des lettres (m)]
const INSCRIPTIONS = [['12.00-20', 90, 0.034], ['12.00-20', 270, 0.034], ['20 PR', 10, 0.022], ['L-4 ROCK', 170, 0.022], ['TUBE TYPE', 215, 0.018], ['TUBE TYPE', 325, 0.018]];

/**
 * Inscriptions moulées des deux flancs : traits de 4 à 6 mm en relief de 1,5 mm, lettres debout (le haut vers
 * l'extérieur du pneu), lisibles de l'extérieur de chaque flanc, sur un cercle de 0,385 m.
 */
function inscriptions() {
  const { quad, geo } = triangles();
  const rB = 0.385, relief = 0.0015;
  for (const f of [1, -1]) {
    for (const [texte, deg, h] of INSCRIPTIONS) {
      const u = h / 6, w = Math.max(0.004, u * 0.85), avance = 6 * u;
      const total = texte.length * avance - 2 * u;
      [...texte].forEach((ch, i) => {
        const tr = GLYPHES[ch];
        if (!tr) return;
        // milieu de la lettre : abscisse curviligne depuis le milieu du texte ; vu de l'extérieur du flanc, la lecture
        // va dans le sens horaire en haut
        const sx = -total / 2 + i * avance + 2 * u;
        const th = (deg * Math.PI) / 180 - f * sx / rB;
        const ur = [Math.cos(th), Math.sin(th)], ut = [f * Math.sin(th), -f * Math.cos(th)];
        const pt = (X, Y, dz) => {
          const x = ur[0] * (rB + Y) + ut[0] * X, y = ur[1] * (rB + Y) + ut[1] * X;
          return [x, y, f * (flancZ(Math.hypot(x, y)) + dz)];
        };
        for (const ligne of tr) {
          for (let k = 0; k < ligne.length - 1; k++) {
            const [ax, ay] = ligne[k].map((v) => v * u), [bx, by] = ligne[k + 1].map((v) => v * u);
            const L = Math.hypot(bx - ax, by - ay) || 1e-6, dx = (bx - ax) / L, dy = (by - ay) / L, nx = -dy * w / 2, ny = dx * w / 2;
            const e = w / 2, A = [ax - dx * e - 2 * u, ay - dy * e], B = [bx + dx * e - 2 * u, by + dy * e];
            const c = [[A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny], [A[0] - nx, A[1] - ny]];
            const bas = c.map(([X, Y]) => pt(X, Y, -0.001)), haut = c.map(([X, Y]) => pt(X, Y, relief));
            const dehorsZ = [0, 0, f];
            quad(haut[0], haut[1], haut[2], haut[3], dehorsZ);
            for (let j = 0; j < 4; j++) {
              const j2 = (j + 1) % 4, m = [(c[j][0] + c[j2][0]) / 2 - (c[0][0] + c[2][0]) / 2, (c[j][1] + c[j2][1]) / 2 - (c[0][1] + c[2][1]) / 2];
              const d3 = [ut[0] * m[0] + ur[0] * m[1], ut[1] * m[0] + ur[1] * m[1], 0];
              quad(bas[j], bas[j2], haut[j2], haut[j], d3);
            }
          }
        }
      });
    }
  }
  return geo();
}

/** Pneu 12.00-20 complet (carcasse, bourrelets du flanc, bande de roulement, inscriptions), axe selon Z, centré à l'origine. */
export function pneu1200(S) {
  const full = [...CARCASSE, ...CARCASSE.slice().reverse().map(([r, z]) => [r, -z])];
  // anneaux moulés des flancs : bourrelet de protection de jante (Ø 0,62 m) et filet de moulage sous l'épaulement
  const anneau = (r, demi, saillie) => [-1, 1].map((f) => {
    const z = flancZ(r);
    const pr = [[r - demi, z - 0.001], [r - demi * 0.6, z + saillie], [r + demi * 0.6, z + saillie], [r + demi, z - 0.001], [r - demi, z - 0.001]];
    const q = pr.map(([a, b]) => [a, f * b]);
    return S.lathe(f > 0 ? q : q.reverse(), 'pneu', { axis: 'z', seg: 64 });
  });
  const sculpture = S.merged([bandeRoulement(), inscriptions()], 'pneu');
  const pneu = S.group(
    S.lathe([[0.258, -0.092], ...full, [0.258, 0.092], [0.258, -0.092]], 'pneu', { axis: 'z', seg: 64 }),
    ...anneau(0.308, 0.009, 0.006), ...anneau(0.448, 0.002, 0.0015),
    sculpture,
  );
  // usure du simulateur : le pneu tourne et roule dans la boue grise des cuttings ; la hauteur d'usure est la même sur
  // tout le tour (comme une chenille), boue et poussière par plaques sur les flancs, plus dans la sculpture. La machine
  // reste neuve et un peu sale, mais le pneu a roulé : gomme en service (pneu, usure.js : gomme ternie par plaques,
  // arêtes des barrettes frottées sur le roc), pas l'aspect neuf.
  pneu.traverse((o) => { if (o.isMesh) { o.userData.usureProfil = { graisse: 0.05, frotte: 0.7, neuve: false, pneu: true }; o.userData.hautUsure = 0.4; } });
  sculpture.userData.hautUsure = 0.34;
  return pneu;
}

// Roue 12.00-20 simplifiée (porteur P208, roue de secours) : pneu, jante, voile et goujons ; axe selon Z.
export function wheel(S, { side = 1 } = {}) {
  const { cyl, ring, at, group } = S;
  const { w: W } = WHEEL;
  return group(
    pneu1200(S),
    at(cyl(0.29, W * 0.62, 'lightGrey', { axis: 'z', seg: 40 }), [0, 0, 0]),
    at(ring(0.3, 0.27, 0.02, 'lightGrey', { axis: 'z', seg: 40 }), [0, 0, side * W * 0.33]),
    at(cyl(0.22, 0.03, 'lightGrey', { axis: 'z', seg: 36 }), [0, 0, side * W * 0.26]),
    at(cyl(0.11, 0.08, 'darkSteel', { axis: 'z', seg: 28 }), [0, 0, side * W * 0.32]),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return at(cyl(0.012, 0.05, 'steel', { axis: 'z', seg: 6 }), [Math.cos(a) * 0.15, Math.sin(a) * 0.15, side * W * 0.29]);
    }),
  );
}

// Étiquettes de simulation (sans effet sur le rendu du site) : corps mobile
// auquel appartient un objet, vérin entre deux corps, flexible dont chaque point
// suit un corps. Les noms de corps sont ceux de src/sim/du311-std.js ; un objet
// sans étiquette suit son parent (le châssis arrière par défaut).
export function body(name, obj) {
  obj.userData.body = name;
  return obj;
}

export function ram(id, a, b, obj) {
  obj.userData.ram = { id, a, b };
  return obj;
}

/**
 * Vérin détaillé (modélisé pièce par pièce, sans hydCylinder) : axes de l'œil arrière
 * (rear, suit le corps a) et de l'œil de tige (rod, suit le corps b) dans le repère de
 * l'objet, course (m). Les pièces côté tige sont marquées par rodSide().
 */
export function ramDetailed(id, a, b, obj, { rear, rod, stroke, closed }) {
  obj.userData.ram = { id, a, b, pins: { rear, rod }, stroke, closed };
  return obj;
}

/** Pièce côté tige d'un vérin détaillé : suit la sortie de tige (simulation). */
export function rodSide(obj) {
  obj.userData.rodSide = true;
  return obj;
}

export function flex(S, points, bodies, r, material, opts = {}) {
  const m = S.tube(points, r, material, opts);
  m.userData.flex = { points, bodies, r, material, opts };
  return m;
}
