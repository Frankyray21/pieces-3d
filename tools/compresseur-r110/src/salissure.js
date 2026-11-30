// Textures procédurales d'usure « chantier souterrain » pour le compresseur R-55.
// Référence : photos de chantier (Cubex MRI) : peinture rouge délavée et farineuse, éclats d'apprêt
// et d'acier, rouille, coulées de crasse, éclaboussures et croûtes de boue grise séchée (plus épaisses
// vers le bas), poussière de roc sur les dessus.
// Chaque jeu donne : couleur (sRGB), ORM (R = occlusion, G = rugosité, B = métal, comme glTF) et normales.
// Les textures se répètent sans couture en u et en v.
import * as THREE from 'three';

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; };
}
// bruit de valeur périodique (cells x cells)
function vnoise(N, cells, rand, cy = cells) {
  const g = new Float32Array(cells * cy).map(() => rand());
  const out = new Float32Array(N * N);
  const sm = t => t * t * (3 - 2 * t);
  for (let j = 0; j < N; j++) {
    const y = j / N * cy, y0 = Math.floor(y), fy = sm(y - y0), r0 = (y0 % cy) * cells, r1 = ((y0 + 1) % cy) * cells;
    for (let i = 0; i < N; i++) {
      const x = i / N * cells, x0 = Math.floor(x), fx = sm(x - x0), a0 = x0 % cells, a1 = (x0 + 1) % cells;
      const a = g[r0 + a0], b = g[r0 + a1], c = g[r1 + a0], d = g[r1 + a1];
      out[j * N + i] = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
  }
  return out;
}
function fbm(N, rand, base = 4, oct = 5, cyMul = 1) {
  const out = new Float32Array(N * N); let amp = 0.5, tot = 0;
  for (let k = 0; k < oct; k++) {
    const c = base << k, n = vnoise(N, c, rand, Math.max(1, Math.round(c * cyMul)));
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
// Voronoï périodique : distance au bord de cellule (pour les fissures de la boue séchée)
function cracks(N, cells, rand) {
  const pts = new Float32Array(cells * cells * 2).map(() => rand());
  const out = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N * cells, y = j / N * cells, cx = Math.floor(x), cy = Math.floor(y);
    let d1 = 9, d2 = 9;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const gx = cx + ox, gy = cy + oy, k = (((gy % cells) + cells) % cells) * cells + (((gx % cells) + cells) % cells);
      const dx = gx + pts[k * 2] - x, dy = gy + pts[k * 2 + 1] - y, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    out[j * N + i] = Math.sqrt(d2) - Math.sqrt(d1);
  }
  return out;
}
// Masque dessiné sur un canevas 2D, répété en tuile : draw(cx, at) ; at(x, y, r, f) appelle f(x', y')
// pour la position et pour ses copies décalées de ±N quand la forme déborde du bord. Flou optionnel en JS.
function maskCanvas(N, draw, blur = 0) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#000'; cx.fillRect(0, 0, N, N);
  const at = (x, y, r, f) => {
    for (const ox of [-N, 0, N]) {
      if (x + ox + r < 0 || x + ox - r > N) continue;
      for (const oy of [-N, 0, N]) { if (y + oy + r < 0 || y + oy - r > N) continue; f(x + ox, y + oy); }
    }
  };
  draw(cx, at);
  const d = cx.getImageData(0, 0, N, N).data;
  let m = new Float32Array(N * N);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4] / 255;
  if (blur > 0) m = boxBlur(m, N, Math.round(blur));
  return m;
}
// flou par boîte (2 passes, bords périodiques)
function boxBlur(src, N, r) {
  const tmp = new Float32Array(N * N), out = new Float32Array(N * N), k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass++) {
    const a = pass ? out : src, b = tmp;
    for (let y = 0; y < N; y++) { let s = 0; for (let i = -r; i <= r; i++) s += a[y * N + ((i + N) % N)]; for (let x = 0; x < N; x++) { b[y * N + x] = s * k; s += a[y * N + (x + r + 1) % N] - a[y * N + (x - r + N) % N]; } }
    for (let x = 0; x < N; x++) { let s = 0; for (let i = -r; i <= r; i++) s += b[((i + N) % N) * N + x]; for (let y = 0; y < N; y++) { out[y * N + x] = s * k; s += b[((y + r + 1) % N) * N + x] - b[((y - r + N) % N) * N + x]; } }
  }
  return out;
}
function blob(cx, rand, x, y, r, sq = 1) {
  cx.beginPath();
  const n = 12 + Math.floor(rand() * 10);
  let rr = r;
  for (let k = 0; k <= n; k++) {
    const a = k / n * Math.PI * 2;
    rr = rr * 0.55 + r * (0.5 + rand() * 0.8) * 0.45;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * sq;
    k ? cx.lineTo(px, py) : cx.moveTo(px, py);
  }
  cx.closePath(); cx.fill();
}
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function toTex(cv, srgb) {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}

/**
 * Jeu de textures usées et salies.
 * o.base      couleur de la peinture (ou du métal si o.metal)
 * o.fade      0-1 délavage farineux de la peinture
 * o.wear      0-1 écaillage (éclats d'apprêt et d'acier)
 * o.rust      0-1 rouille
 * o.oil       0-1 huile et graisse
 * o.dust      0-1 voile de poussière de roc
 * o.mud       0-1 éclaboussures de boue grise
 * o.crust     0-1 croûtes de boue séchée fissurée
 * o.streaks   0-1 coulées verticales de crasse (v = hauteur sur les faces verticales)
 * o.rough     rugosité de la peinture ; o.metal métal nu ; o.rubber caoutchouc ; o.checker tôle larmée
 */
export function setUse(opts) {
  const o = { fade: 0.4, wear: 0.4, rust: 0.3, oil: 0.2, dust: 0.3, mud: 0.2, crust: 0, streaks: 0.4, rough: 0.6,
    metal: false, rubber: false, checker: false, seed: 7, N: 1024, ...opts };
  const N = o.N, rand = rng(o.seed * 7919 + 13);
  const S = N / 1024; // échelle des motifs dessinés
  const base = lin(o.base);
  const mott = fbm(N, rand, 3, 5);
  const mott2 = fbm(N, rand, 6, 4);
  const fine = vnoise(N, 256, rand);
  const grain = vnoise(N, 512, rand);
  const streakN = fbm(N, rand, 24, 3, 1 / 24); // étiré en v : coulées
  const clusters = fbm(N, rand, 4, 3);

  // éclats de peinture regroupés par plaques (zones d'impacts), petits, anguleux et allongés
  const chips = o.wear > 0 ? maskCanvas(N, (cx, at) => {
    cx.fillStyle = '#fff';
    const n = Math.round((40 + o.wear * 380) * S * S);
    for (let i = 0; i < n; i++) {
      const x = rand() * N, y = rand() * N;
      if (clusters[(Math.floor(y) % N) * N + (Math.floor(x) % N)] < 0.5 - o.wear * 0.1 && rand() > 0.04) continue;
      const r = ((rand() ** 3) * 13 * (0.4 + o.wear) + 0.9) * S, sq = 0.35 + rand() * 0.6;
      at(x, y, r * 2, (X, Y) => blob(cx, rand, X, Y, r, sq));
    }
    cx.strokeStyle = '#fff';
    for (let i = 0; i < (10 + o.wear * 50) * S; i++) {
      cx.lineWidth = (0.5 + rand() * 1.1) * S;
      const x = rand() * N, y = rand() * N, a = rand() * Math.PI * 2, l = (8 + rand() * 160) * S, w = rand() * 6;
      at(x, y, l, (X, Y) => { cx.beginPath(); cx.moveTo(X, Y); cx.quadraticCurveTo(X + Math.cos(a) * l * 0.5 + w, Y + Math.sin(a) * l * 0.5, X + Math.cos(a) * l, Y + Math.sin(a) * l); cx.stroke(); });
    }
  }) : new Float32Array(N * N);
  // rouille : halos flous et coulées (sur les faces verticales, v croissant = vers le haut : on coule vers les v plus petits)
  const rustM = o.rust > 0 ? maskCanvas(N, (cx, at) => {
    cx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < (8 + o.rust * 50) * S; i++) { const x = rand() * N, y = rand() * N, r = (2 + (rand() ** 2) * 26 * (0.5 + o.rust)) * S; at(x, y, r * 2, (X, Y) => blob(cx, rand, X, Y, r)); }
    for (let i = 0; i < (4 + o.rust * 24) * S; i++) {
      const x = rand() * N, y = rand() * N, l = (30 + rand() * 260) * S, w = (1.5 + rand() * 3.5) * S;
      at(x, y, l, (X, Y) => {
        const gr = cx.createLinearGradient(X, Y, X, Y - l);
        gr.addColorStop(0, 'rgba(255,255,255,0.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        cx.fillStyle = gr; cx.fillRect(X - S, Y - l, w, l);
      });
    }
  }, 2.5 * S) : new Float32Array(N * N);
  // huile et graisse
  const oilM = o.oil > 0 ? maskCanvas(N, (cx, at) => {
    for (let i = 0; i < (3 + o.oil * 12); i++) {
      cx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.55})`;
      const x = rand() * N, y = rand() * N, r = (10 + rand() * 90 * o.oil) * S;
      at(x, y, r * 2, (X, Y) => blob(cx, rand, X, Y, r));
    }
    for (let i = 0; i < 6 * o.oil; i++) {
      const x = rand() * N, y = rand() * N, l = (40 + rand() * 200) * S, w = (2 + rand() * 4) * S;
      at(x, y, l, (X, Y) => {
        const gr = cx.createLinearGradient(X, Y, X, Y - l);
        gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        cx.fillStyle = gr; cx.fillRect(X, Y - l, w, l);
      });
    }
  }, 5 * S) : new Float32Array(N * N);
  // éclaboussures de boue : gerbes de gouttelettes, traînées d'impact, fines projections
  const splat = o.mud > 0 ? maskCanvas(N, (cx, at) => {
    cx.fillStyle = '#fff'; cx.strokeStyle = '#fff'; cx.lineCap = 'round';
    const nG = Math.round((10 + o.mud * 70) * S);
    for (let g = 0; g < nG; g++) {
      const gx = rand() * N, gy = rand() * N, R = (20 + rand() * 120) * S, ang = rand() * Math.PI * 2;
      const k = Math.round(20 + rand() * 120 * o.mud);
      at(gx, gy, R * 1.6, (GX, GY) => {
        const r0 = rng(g * 31 + 7);
        for (let i = 0; i < k; i++) {
          const d = R * Math.sqrt(r0()), a = ang + (r0() - 0.5) * 2.2;
          const r = ((r0() ** 2.5) * 7 + 0.5) * S * (1 - d / R * 0.6);
          const x = GX + Math.cos(a) * d, y = GY + Math.sin(a) * d * 0.7;
          cx.globalAlpha = 0.7 + r0() * 0.3;
          blob(cx, r0, x, y, r, 0.6 + r0() * 0.6);
          if (r0() < 0.12) { cx.lineWidth = r * 0.7; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(a) * r * 4, y + Math.sin(a) * r * 3); cx.stroke(); }
        }
      });
    }
    cx.globalAlpha = 1;
    for (let i = 0; i < (60 + o.mud * 900) * S * S; i++) { const x = rand() * N, y = rand() * N, r = (rand() ** 3 * 2.6 + 0.45) * S; at(x, y, r * 2, (X, Y) => blob(cx, rand, X, Y, r)); }
  }) : new Float32Array(N * N);
  // croûtes de boue séchée (grandes plaques à bord irrégulier, fissurées)
  const crustN = o.crust > 0 ? fbm(N, rand, 4, 5) : null;
  const crk = o.crust > 0 ? cracks(N, 9, rand) : null;
  const crkW = o.crust > 0 ? fbm(N, rand, 8, 3) : null; // fissures interrompues

  const col = document.createElement('canvas'); col.width = col.height = N;
  const orm = document.createElement('canvas'); orm.width = orm.height = N;
  const nor = document.createElement('canvas'); nor.width = nor.height = N;
  const C = col.getContext('2d').createImageData(N, N), R = orm.getContext('2d').createImageData(N, N), Nn = nor.getContext('2d').createImageData(N, N);
  const H = new Float32Array(N * N);
  const steel = lin(0x6a6764), primer = lin(0x8a8f86), primerR = lin(0x7a3e2c), rustC = lin(0x6a3518), rustD = lin(0x3a2010),
    oilC = lin(0x0e0d0b), dustC = lin(0x8d8a84), mudC = lin(0x4b463f), mudD = lin(0x35312c), mudW = lin(0x24221e), chalk = lin(0xa9837a);
  for (let i = 0; i < N * N; i++) {
    const x = i % N, y = (i / N) | 0;
    const m = mott[i], m2 = mott2[i], f = fine[i], gr = grain[i];
    let c, rough, metal, h = 0, ao = 1;
    if (o.metal) {
      c = mul(base, 0.8 + m * 0.35 + (f - 0.5) * 0.08 + (gr - 0.5) * 0.05);
      rough = o.rough + (m2 - 0.5) * 0.25 + (gr - 0.5) * 0.08; metal = 1;
      if (chips[i] > 0.5) { c = mul(c, 1.18); rough -= 0.15; h = -0.15; }
    } else if (o.rubber) {
      c = mul(base, 0.85 + m * 0.3 + (gr - 0.5) * 0.1);
      c = mix(c, lin(0x3b3a38), sstep(0.55, 0.85, m2) * 0.5); // caoutchouc grisé
      rough = 0.88 + (f - 0.5) * 0.08; metal = 0; h = (gr - 0.5) * 0.3;
    } else {
      // peinture : délavée (farinage) par plaques, plus pâle sur les bosses du bruit
      c = mul(base, 0.8 + m * 0.32 + (f - 0.5) * 0.06 + (gr - 0.5) * 0.03);
      c = mix(c, mix(base, chalk, 0.5), sat((m - 0.3) * 1.3) * o.fade * 0.55);
      rough = o.rough + (m - 0.5) * 0.18 + (f - 0.5) * 0.06 + o.fade * 0.12; metal = 0; h = 1;
      // coulées de crasse verticales
      const st = sstep(0.55, 0.8, streakN[i]) * o.streaks;
      if (st > 0) { c = mix(c, mul(c, 0.55), st * 0.7); rough += st * 0.05; }
      const ch = chips[i];
      if (ch > 0.5) {
        const edge = ch < 0.8;
        c = edge ? (m2 > 0.5 ? primer : primerR) : mix(steel, rustC, sat(f * 1.2 - 0.1));
        c = mul(c, 0.85 + f * 0.3);
        rough = edge ? 0.7 : 0.45; metal = edge ? 0 : 0.8; h = edge ? 0.55 : 0; ao = 0.85;
      }
    }
    // rouille
    const r = rustM[i] * o.rust * (o.metal ? 0.7 : 1);
    if (r > 0.04) {
      const rc = mix(rustC, rustD, f);
      const t = sat(r * (0.6 + m * 0.7));
      c = mix(c, rc, t); rough += (0.95 - rough) * t; metal *= 1 - t; h -= t * 0.35 * gr;
    }
    // huile
    const ol = oilM[i] * o.oil;
    if (ol > 0.02) { c = mix(c, oilC, ol * 0.7); rough = rough * (1 - ol) + 0.3 * ol; }
    // voile de poussière de roc (plus présent dans les creux du bruit, mat)
    const du = o.dust * sat(0.42 + (m2 - 0.5) * 0.7 + (f - 0.5) * 0.6 + (gr - 0.5) * 0.4);
    if (du > 0) { c = mix(c, mul(dustC, 0.9 + f * 0.2), du * 0.75); rough += (0.95 - rough) * du; metal *= 1 - du; }
    // éclaboussures de boue
    const sp = splat[i] * o.mud;
    if (sp > 0.05) {
      const t = sat(sp * 1.4);
      c = mix(c, mix(mudC, mudD, f * 0.6 + gr * 0.4), t); rough += (0.93 - rough) * t; metal *= 1 - t; h += t * 0.9; ao = Math.min(ao, 1 - t * 0.1);
    }
    // croûtes de boue séchée
    if (crustN) {
      const th = 0.64 - o.crust * 0.3, cv = crustN[i] + (f - 0.5) * 0.1 + (gr - 0.5) * 0.06;
      // bordure de la croûte : projections éparses plutôt qu'un bord net
      if (cv > th - 0.09 && cv < th && fine[(i * 7) % (N * N)] > 0.62 - (cv - th + 0.09) * 3) {
        const t = 0.85; c = mix(c, mix(mudC, mudD, gr), t); rough += (0.93 - rough) * t; metal *= 1 - t; h += 0.6;
      }
      const cm = sstep(th, th + 0.04, cv);
      if (cm > 0) {
        const cr = (1 - sstep(0.004, 0.018, crk[i] + (f - 0.5) * 0.012)) * sstep(0.45, 0.6, crkW[i]); // fissure
        const wet = sstep(0.5, 0.8, m2) * 0.5;                  // zones encore humides, plus foncées
        let mc = mix(mix(mudC, mudD, gr * 0.5), mudW, wet);
        mc = mix(mc, mul(mudW, 0.7), cr * 0.85);
        c = mix(c, mc, cm); rough += (0.97 - wet * 0.35 - rough) * cm; metal *= 1 - cm;
        h += cm * (1.6 + gr * 0.6 - cr * 1.4); ao = Math.min(ao, 1 - cr * cm * 0.5);
      }
    }
    if (o.checker) {
      const u = (x % 40) - 20, v = (y % 40) - 20, s = ((x / 40 | 0) + (y / 40 | 0)) % 2 ? 1 : -1;
      const a = (u + s * v) * 0.7071, b = (u - s * v) * 0.7071;
      const d = (a / 13) ** 2 + (b / 3.4) ** 2;
      if (d < 1) { h += 1.8 * (1 - d); rough -= 0.06; c = mul(c, 1.05); }
    }
    H[i] = h;
    C.data[i * 4] = Math.min(255, sat(c[0]) ** (1 / 2.2) * 255);
    C.data[i * 4 + 1] = Math.min(255, sat(c[1]) ** (1 / 2.2) * 255);
    C.data[i * 4 + 2] = Math.min(255, sat(c[2]) ** (1 / 2.2) * 255);
    C.data[i * 4 + 3] = 255;
    R.data[i * 4] = ao * 255;
    R.data[i * 4 + 1] = Math.max(10, Math.min(255, rough * 255));
    R.data[i * 4 + 2] = Math.max(0, Math.min(255, metal * 255));
    R.data[i * 4 + 3] = 255;
  }
  const k = (o.checker ? 2.4 : 1.5) * (N / 1024 + 0.3);
  for (let i = 0; i < N * N; i++) {
    const x = i % N, y = (i / N) | 0;
    const hx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N];
    const hy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    let nx = -hx * k, ny = hy * k; const l = Math.hypot(nx, ny, 1);
    Nn.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; Nn.data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; Nn.data[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; Nn.data[i * 4 + 3] = 255;
  }
  col.getContext('2d').putImageData(C, 0, 0);
  orm.getContext('2d').putImageData(R, 0, 0);
  nor.getContext('2d').putImageData(Nn, 0, 0);
  const ormT = toTex(orm, false);
  return { map: toTex(col, true), roughnessMap: ormT, metalnessMap: ormT, aoMap: ormT, normalMap: toTex(nor, false) };
}
