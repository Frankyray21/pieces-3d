// P022 — Trousse d'autocollants ISO du DU311 (« DECAL KIT, DU311 ISO », repère 9 de
// la finition P020), repère machine (voir layout.js). Pictogrammes ISO 7010 / 3864
// dessinés en géométrie, sans texture : avertissement (triangle jaune bordé de
// noir), obligation (disque bleu, symbole blanc), interdiction (cercle rouge barré),
// information (carré bleu) et étiquettes de texte (lignes grises), chacun avec son
// symbole simplifié. Emplacements choisis d'après l'organe concerné (capots,
// stabilisateurs, articulation, glissière, avance…) : les vues du manuel ne les
// situent pas. Les autocollants posés sur une partie mobile suivent son corps
// (simulation).
import { body } from './layout.js';

// Rotation d'un autocollant construit face à +Z pour la normale de la surface d'appui.
const FACE = {
  '+z': [0, 0, 0], '-z': [0, Math.PI, 0], '+x': [0, Math.PI / 2, 0], '-x': [0, -Math.PI / 2, 0], '+y': [-Math.PI / 2, 0, 0],
};
const NORMAL = { '+z': [0, 0, 1], '-z': [0, 0, -1], '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0] };
// Couches (hauteur au-dessus de la surface, m) : plaque, fond du pictogramme, fond
// intérieur (triangle jaune), symbole.
const Z = { plate: 0.0015, back: 0.0028, inner: 0.004, sym: 0.0052 };

/** Symboles simplifiés, dessinés dans un carré unité centré (y vers le haut). */
const SYMBOLS = {
  '!': (S) => [S.at(S.box(0.14, 0.5, 1), [0, 0.08, 0]), S.at(S.box(0.14, 0.14, 1), [0, -0.38, 0])],
  volt: (S) => [S.extrude([[0.08, 0.55], [-0.24, 0.0], [-0.02, 0.02], [-0.12, -0.52], [0.24, 0.08], [0.02, 0.06]], 1)],
  hot: (S) => [-0.22, 0, 0.22].map((x) => S.at(S.box(0.09, 0.5, 1), [x, 0.1, 0], [0, 0, 0.25])).concat(S.at(S.box(0.7, 0.1, 1), [0, -0.3, 0])),
  pinch: (S) => [S.at(S.cyl(0.2, 1, undefined, { axis: 'z', seg: 20 }), [-0.21, 0.12, 0]), S.at(S.cyl(0.2, 1, undefined, { axis: 'z', seg: 20 }), [0.21, 0.12, 0]), S.at(S.box(0.12, 0.35, 1), [0, -0.2, 0])],
  rot: (S) => [S.ring(0.36, 0.25, 1, undefined, { axis: 'z', seg: 28 }), S.at(S.extrude([[0.18, 0.1], [0.48, 0.1], [0.33, -0.1]], 1), [0, 0.05, 0])],
  laser: (S) => [0, 1, 2, 3].map((i) => S.at(S.box(0.07, 0.8, 1), [0, 0, 0], [0, 0, (i * Math.PI) / 4])).concat(S.cyl(0.13, 1, undefined, { axis: 'z', seg: 20 })),
  crush: (S) => [S.at(S.cyl(0.1, 1, undefined, { axis: 'z', seg: 16 }), [0, -0.02, 0]), S.at(S.box(0.16, 0.3, 1), [0, -0.3, 0]), S.at(S.box(0.7, 0.12, 1), [0, 0.32, 0])],
  leak: (S) => [S.at(S.box(0.16, 0.4, 1), [-0.22, -0.2, 0])].concat([[0.0, 0.25], [0.18, 0.08], [0.3, -0.12], [0.12, 0.3]].map(([x, y]) => S.at(S.cyl(0.06, 1, undefined, { axis: 'z', seg: 12 }), [x, y, 0]))),
  air: (S) => [0.22, 0, -0.22].map((y, i) => S.at(S.box(0.6 - i * 0.12, 0.08, 1), [0, y, 0])),
  person: (S) => [S.at(S.cyl(0.12, 1, undefined, { axis: 'z', seg: 16 }), [0, 0.28, 0]), S.at(S.box(0.24, 0.5, 1), [0, -0.15, 0])],
  ear: (S) => [S.at(S.ring(0.3, 0.22, 1, undefined, { axis: 'z', seg: 24 }), [0, 0.05, 0]), S.at(S.box(0.14, 0.26, 1), [-0.3, -0.12, 0]), S.at(S.box(0.14, 0.26, 1), [0.3, -0.12, 0])],
  belt: (S) => [S.at(S.cyl(0.11, 1, undefined, { axis: 'z', seg: 16 }), [0, 0.3, 0]), S.at(S.box(0.26, 0.48, 1), [0, -0.12, 0]), S.at(S.box(0.08, 0.7, 1), [0, -0.05, 0], [0, 0, 0.7])],
  book: (S) => [S.at(S.box(0.26, 0.5, 1), [-0.15, 0, 0], [0, 0, 0.1]), S.at(S.box(0.26, 0.5, 1), [0.15, 0, 0], [0, 0, -0.1])],
  climb: (S) => [S.at(S.cyl(0.1, 1, undefined, { axis: 'z', seg: 16 }), [0.05, 0.32, 0]), S.at(S.box(0.2, 0.4, 1), [0.05, 0, 0]), ...[-0.25, 0.0, 0.25].map((y) => S.at(S.box(0.5, 0.05, 1), [-0.12, y - 0.12, 0]))],
  flame: (S) => [S.extrude([[0, 0.5], [0.22, 0.12], [0.22, -0.18], [0.1, -0.35], [-0.1, -0.35], [-0.22, -0.18], [-0.22, 0.12], [-0.05, 0.22]], 1)],
  water: (S) => [S.at(S.box(0.4, 0.12, 1), [-0.15, 0.1, 0])].concat([[0.15, 0.25], [0.25, 0.08], [0.2, -0.12], [0.08, -0.25]].map(([x, y]) => S.at(S.box(0.2, 0.05, 1), [x + 0.05, y, 0], [0, 0, y]))),
  drop: (S) => [S.extrude([[0, 0.42], [0.22, 0.0], [0.2, -0.2], [0.08, -0.32], [-0.08, -0.32], [-0.2, -0.2], [-0.22, 0.0]], 1)],
  battery: (S) => [S.box(0.6, 0.36, 1), S.at(S.box(0.1, 0.08, 1), [-0.18, 0.22, 0]), S.at(S.box(0.1, 0.08, 1), [0.18, 0.22, 0])],
  fuel: (S) => [S.at(S.box(0.36, 0.56, 1), [-0.08, -0.04, 0]), S.at(S.box(0.08, 0.36, 1), [0.24, 0.0, 0]), S.at(S.box(0.2, 0.06, 1), [0.17, 0.2, 0])],
  oil: (S) => [S.at(S.box(0.5, 0.3, 1), [-0.05, -0.1, 0]), S.at(S.box(0.3, 0.06, 1), [0.3, 0.08, 0], [0, 0, 0.5]), S.at(S.cyl(0.05, 1, undefined, { axis: 'z', seg: 10 }), [0.46, -0.1, 0])],
  slope: (S) => [S.extrude([[-0.42, -0.3], [0.42, -0.3], [0.42, 0.25]], 1)],
  stop: (S) => [S.cyl(0.32, 1, undefined, { axis: 'z', seg: 28 })],
};

/**
 * Autocollant (face vers +Z, dos à z = 0). kind : 'W' avertissement, 'M' obligation,
 * 'P' interdiction, 'I' information, 'E' arrêt d'urgence, 'T' texte seul, 'D' danger
 * (bandeau rouge « DANGER », pictogramme, texte) ; sym : symbole. Les formes sont
 * fusionnées par matière (un maillage par couleur).
 */
export function decal(S, kind, sym, w, h) {
  const { box, cyl, ring, extrude, at, merged, group } = S;
  const mat = (name) => box(0.001, 0.001, 0.001, name).material; // matériau partagé d'après son nom
  const out = [at(box(w, h, Z.plate, kind === 'E' ? 'safety' : 'white'), [0, 0, Z.plate / 2])];
  const portrait = h > w * 1.25;
  const head = kind === 'D' ? h * 0.2 : 0; // bandeau « DANGER »
  const s = Math.min(w, portrait ? h * 0.55 : h) * (kind === 'D' ? 0.62 : 0.84); // taille du pictogramme
  const py = portrait ? h / 2 - head - s / 2 - w * 0.06 : 0;
  const t = Z.back - Z.plate;
  const back = (o) => at(o, [o.position.x, o.position.y + py, (Z.plate + Z.back) / 2]);
  const symbol = (name, k, color, dy = 0) => (SYMBOLS[name] || SYMBOLS['!'])(S).map((o) => {
    o.position.multiplyScalar(k);
    o.position.y += py + dy;
    o.position.z = (Z.inner + Z.sym) / 2;
    o.scale.set(k, k, Z.sym - Z.inner);
    o.traverse((m) => { if (m.isMesh) m.material = mat(color); });
    return o;
  });
  if (kind === 'W') {
    const tri = (k) => [[-k / 2, -k * 0.38], [k / 2, -k * 0.38], [0, k * 0.49]];
    out.push(back(extrude(tri(s), t, 'black')), at(extrude(tri(s * 0.76), Z.inner - Z.back, 'safety'), [0, py - s * 0.012, (Z.back + Z.inner) / 2]));
    out.push(...symbol(sym, s * 0.42, 'black', -s * 0.07));
  } else if (kind === 'M') {
    out.push(back(cyl(s * 0.48, t, 'blue', { axis: 'z', seg: 32 })), ...symbol(sym, s * 0.62, 'white'));
  } else if (kind === 'P') {
    out.push(back(ring(s * 0.48, s * 0.38, t, 'red', { axis: 'z', seg: 32 })), ...symbol(sym, s * 0.55, 'black'));
    out.push(at(box(s * 0.09, s * 0.86, 0.0012, 'red'), [0, py, Z.sym + 0.0006], [0, 0, Math.PI / 4]));
  } else if (kind === 'I') {
    out.push(back(box(s * 0.9, s * 0.9, t, 'blue')), ...symbol(sym, s * 0.62, 'white'));
  } else if (kind === 'E') {
    out.push(back(cyl(s * 0.46, t, 'red', { axis: 'z', seg: 32 })));
  } else if (kind === 'D') {
    const hy = h / 2 - head / 2 - w * 0.03;
    out.push(at(box(w * 0.92, head, t, 'red'), [0, hy, (Z.plate + Z.back) / 2]));
    out.push(at(box(w * 0.55, head * 0.3, Z.inner - Z.back, 'white'), [w * 0.08, hy, (Z.back + Z.inner) / 2]));
    out.push(at(extrude([[-head * 0.32, -head * 0.3], [head * 0.32, -head * 0.3], [0, head * 0.34]], Z.inner - Z.back, 'white'), [-w * 0.32, hy, (Z.back + Z.inner) / 2]));
    out.push(...symbol(sym, s * 0.9, 'black'));
  }
  // lignes de texte (panneau inférieur, ou toute l'étiquette pour 'T')
  const lines = kind === 'T' ? Math.max(1, Math.round(h / 0.016)) : kind === 'D' ? 5 : portrait ? 3 : 0;
  const top = kind === 'T' ? h / 2 - h / (lines + 1) : py - s / 2 - w * 0.12;
  for (let i = 0; i < lines; i++) {
    const lw = w * (kind === 'T' ? (i % 3 === 2 ? 0.55 : 0.8) : [0.8, 0.72, 0.8, 0.66, 0.5][i]);
    const step = kind === 'T' ? h / (lines + 1) : w * 0.11;
    out.push(at(box(lw, Math.min(0.006, step * 0.45), t, kind === 'T' && i === 0 ? 'black' : 'charcoal'), [kind === 'T' ? (lw - w * 0.8) / 2 : 0, top - i * step, (Z.plate + Z.back) / 2]));
  }
  // un maillage par matière
  const byMat = new Map();
  for (const o of out) {
    o.updateMatrixWorld(true);
    o.traverse((m) => { if (m.isMesh) { const l = byMat.get(m.material) || []; l.push(m); byMat.set(m.material, l); } });
  }
  return group(...[...byMat].map(([material, list]) => merged(list, material)));
}

// Lettres grasses et étroites, comme le « DU311 » de l'en-tête du manuel : contour (hauteur 1), trou, largeur, hauteur.
const TYPO = {
  D: { w: 0.6, k: 0.76, c: [[0, 0], [0.48, 0], [0.6, 0.12], [0.6, 0.88], [0.48, 1], [0, 1]], t: [[0.2, 0.18], [0.4, 0.18], [0.4, 0.82], [0.2, 0.82]] },
  U: { w: 0.6, k: 0.76, c: [[0.12, 0], [0.48, 0], [0.6, 0.12], [0.6, 1], [0.4, 1], [0.4, 0.18], [0.2, 0.18], [0.2, 1], [0, 1], [0, 0.12]] },
  3: { w: 0.6, c: [[0.1, 0], [0.5, 0], [0.6, 0.1], [0.6, 0.42], [0.52, 0.5], [0.6, 0.58], [0.6, 0.9], [0.5, 1], [0.1, 1], [0, 0.9], [0, 0.7], [0.2, 0.7], [0.2, 0.83], [0.4, 0.83], [0.4, 0.58], [0.15, 0.58], [0.15, 0.42], [0.4, 0.42], [0.4, 0.17], [0.2, 0.17], [0.2, 0.3], [0, 0.3], [0, 0.1]] },
  1: { w: 0.38, c: [[0.16, 0], [0.38, 0], [0.38, 1], [0.22, 1], [0, 0.87], [0, 0.69], [0.16, 0.75]] },
  S: { w: 0.6, c: [[0.1, 0], [0.5, 0], [0.6, 0.1], [0.6, 0.47], [0.5, 0.57], [0.2, 0.61], [0.2, 0.83], [0.4, 0.83], [0.4, 0.71], [0.6, 0.71], [0.6, 0.9], [0.5, 1], [0.1, 1], [0, 0.9], [0, 0.52], [0.1, 0.43], [0.4, 0.39], [0.4, 0.17], [0.2, 0.17], [0.2, 0.3], [0, 0.3], [0, 0.1]] },
  A: { w: 0.64, c: [[0, 0], [0.2, 0], [0.23, 0.2], [0.41, 0.2], [0.44, 0], [0.64, 0], [0.47, 1], [0.17, 1]], t: [[0.26, 0.36], [0.38, 0.36], [0.32, 0.8]] },
  N: { w: 0.62, c: [[0, 0], [0.2, 0], [0.2, 0.55], [0.42, 0], [0.62, 0], [0.62, 1], [0.42, 1], [0.42, 0.45], [0.2, 1], [0, 1]] },
  V: { w: 0.64, c: [[0.21, 0], [0.43, 0], [0.64, 1], [0.44, 1], [0.32, 0.3], [0.2, 1], [0, 1]] },
  I: { w: 0.2, c: [[0, 0], [0.2, 0], [0.2, 1], [0, 1]] },
  T: { w: 0.58, c: [[0.19, 0], [0.39, 0], [0.39, 0.82], [0.58, 0.82], [0.58, 1], [0, 1], [0, 0.82], [0.19, 0.82]] },
  '-': { w: 0.3, c: [[0, 0.36], [0.3, 0.36], [0.3, 0.54], [0, 0.54]] },
  K: { w: 0.65, c: [[0, 0], [0.2, 0], [0.2, 0.42], [0.42, 0], [0.65, 0], [0.38, 0.52], [0.65, 1], [0.42, 1], [0.2, 0.6], [0.2, 1], [0, 1]] },
};

/** Mot en lettres découpées, face +Z, dos à z = 0, centré ; hL : hauteur des grandes lettres. */
export function lettrage(S, mot, hL, material = 'black') {
  const parts = [];
  let x = 0;
  for (const ch of mot) {
    const { w, c, t, k = 1 } = TYPO[ch];
    const h = hL * (mot.startsWith('DU311') ? k : 1);
    const pts = (l) => l.map(([a, b]) => [x + a * h, b * h - hL / 2]);
    parts.push(S.extrude(pts(c), 0.0012, material, { holes: t ? [pts(t)] : [], center: false }));
    x += (w + 0.09) * h;
  }
  const m = S.merged(parts, material);
  m.position.x = -(x - 0.09 * hL) / 2;
  return S.group(m);
}

export function P022(api) {
  const S = api.S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  // Pose : position sur la surface, face (normale), corps mobile éventuel.
  const put = (obj, pos, face, bodyName) => {
    const n = NORMAL[face];
    api.S.at(obj, [pos[0] + n[0] * 0.0005, pos[1] + n[1] * 0.0005, pos[2] + n[2] * 0.0005], FACE[face]);
    return bodyName ? body(bodyName, obj) : obj;
  };
  const out = (face, k = 0.15) => NORMAL[face].map((v) => v * k);
  const sticker = (ref, kind, sym, size, places) => {
    for (const [pos, face, b] of places) {
      const [w, h] = size;
      P(ref, put(decal(S, kind, sym, w, h), pos, face, b), out(face));
    }
  };
  // Emplacements relevés sur la machine détaillée (tôle libre et plane derrière toute l'étiquette) : un organe déplacé
  // ou une porte redessinée demande de les revoir, sinon l'étiquette flotte ou disparaît dans une pièce.
  const ISO = [0.085, 0.14], SQ = [0.07, 0.07], LBL = [0.11, 0.04], PT = [0.06, 0.1];
  const D = 0.96, E = 0.98, CH = 0.4927, SO = 0.626, MZ = 0.55; // capot du surpresseur, portes du moteur, flancs, socle, mât

  // 1 — utiliser trois points d'appui : flanc de la cabine, marchepied arrière
  sticker('1', 'M', 'climb', ISO, [[[-0.75, 1.45, 0.95], '+z'], [[-4.4, 0.74, -0.3], '-x']]);
  // 2 — inclinomètres ±45° : cadre de la glissière et mât de l'avance
  const incl = () => api.S.group(
    api.S.box(0.09, 0.09, 0.03, 'black', { r: 0.006 }),
    api.S.at(api.S.gauge(0.035, { axis: 'z' }), [0, 0, 0.016]),
  );
  P('2', body('tilt', api.S.at(incl(), [3.06, 2.0, 0.855])), [0, 0, 0.2]);
  P('2', body('ext', api.S.at(incl(), [4.0, 1.635, MZ + 0.015])), [0, 0, 0.2]);
  // 3 — fluide hydraulique : réservoir hydraulique
  sticker('3', 'I', 'drop', SQ, [[[0.37, 1.42, 0.36], '+z', 'front']]);
  // 4 — air comprimé : flancs du socle de la glissière (réservoir d'air)
  sticker('4', 'W', 'air', ISO, [[[2.42, 0.86, SO], '+z', 'front'], [[2.42, 0.86, -SO], '-z', 'front']]);
  // 5 — entraînement en rotation : haut du mât de l'avance
  sticker('5', 'W', 'rot', ISO, [[[4.0, 2.45, MZ], '+z', 'ext'], [[4.0, 2.0, MZ], '+z', 'ext']]);
  // 6 — coupe-batterie : flanc du compartiment moteur
  sticker('6', 'I', 'battery', SQ, [[[-1.3, 1.12, 0.623], '+z']]);
  // 7 — surface chaude : capots du moteur et du surpresseur, flanc près du moteur électrique
  sticker('7', 'W', 'hot', ISO, [
    [[-1.27, 1.6, E], '+z'], [[-2.92, 1.6, -D], '-z'], [[-3.69, 1.67, D], '+z'], [[-4.0, 1.6, D], '+z'], [[0.88, 0.57, CH], '+z', 'front'],
  ]);
  // 8 — diesel seulement, 18 — flammes interdites : flanc gauche du châssis arrière, près du réservoir de carburant
  sticker('8', 'I', 'fuel', SQ, [[[-1.03, 0.55, -CH], '-z']]);
  sticker('18', 'P', 'flame', ISO, [[[-1.03, 0.67, -CH], '-z']]);
  // 9 — remplissage d'huile : réservoir hydraulique, capot moteur, surpresseur
  sticker('9', 'I', 'oil', SQ, [[[0.3, 1.53, 0.36], '+z', 'front'], [[-2.6, 1.95, 0.55], '+y'], [[-3.69, 1.08, D], '+z']]);
  // 10 — haute tension : châssis avant (moteur électrique 600 V), coffret électrique, soubassement et capot du surpresseur
  sticker('10', 'W', 'volt', ISO, [
    [[0.41, 0.66, 0.465], '+z', 'front'], [[-0.3, 1.31, -0.5373], '-z'], [[-3.11, 0.74, 0.8725], '+z'],
    [[-3.69, 1.5, D], '+z'], [[-3.97, 1.44, D], '+z'], [[-2.64, 1.42, E], '+z'],
  ]);
  // 11 — éloigner le personnel : bas du mât de l'avance
  sticker('11', 'P', 'person', ISO, [[[4.0, 1.47, MZ], '+z', 'ext'], [[3.99, 1.1, MZ], '+z', 'ext']]);
  // 12 — opérateur qualifié, 13 — ceinture de sécurité : paroi avant de la cabine
  sticker('12', 'M', 'book', SQ, [[[-0.145, 1.32, 0.62], '+x']]);
  sticker('13', 'M', 'belt', SQ, [[[-0.145, 1.2, 0.18], '+x']]);
  // 14 — fuite haute pression : couvercle du distributeur de mise en place
  sticker('14', 'W', 'leak', PT, [[[0.82, 1.768, 0.55], '+y', 'front']]);
  // 15 — air de respiration : flanc gauche du capot du surpresseur
  sticker('15', 'W', 'air', ISO, [[[-3.9, 1.35, -D], '-z']]);
  // 16 — relâcher la pression : couvercle du distributeur de forage, socle de la glissière
  sticker('16', 'M', 'book', SQ, [[[0.79, 1.768, -0.45], '+y', 'front'], [[2.78, 0.84, SO], '+z', 'front']]);
  // 17 — vérins des stabilisateurs : socle de la glissière (avant) et bas du capot moteur (arrière), au droit des jambes
  sticker('17', 'W', 'crush', PT, [
    [[2.44, 0.68, SO], '+z', 'front'], [[2.44, 0.68, -SO], '-z', 'front'], [[-2.5, 1.1, 1.0], '+z'], [[-2.5, 1.1, -1.0], '-z'],
  ]);
  // 19 — arbre exposé : entraînement du surpresseur (côté gauche du capot)
  sticker('19', 'W', 'rot', PT, [[[-3.0, 1.35, -D], '-z'], [[-3.72, 1.66, -D], '-z']]);
  // 20 — laser : cadre de la glissière, près du laser d'alignement
  sticker('20', 'W', 'laser', ISO, [[[2.94, 1.56, 0.84], '+z', 'tilt'], [[2.94, 1.56, -0.84], '-z', 'tilt']]);
  // 21 — point de pincement : articulation, socle et cadre de la glissière, mât
  sticker('21', 'W', 'pinch', ISO, [
    [[0.75, 0.53, CH], '+z', 'front'], [[0.36, 0.72, -0.565], '-z', 'front'], [[-0.38, 0.56, 0.7636], '+z'], [[-0.38, 0.62, -CH], '-z'],
    [[2.85, 0.71, SO], '+z', 'front'], [[2.85, 0.71, -SO], '-z', 'front'], [[3.06, 1.4, 0.84], '+z', 'tilt'], [[3.06, 1.4, -0.84], '-z', 'tilt'],
    [[4.0, 0.76, MZ], '+z', 'ext'], [[4.0, 1.8, MZ], '+z', 'ext'],
  ]);
  // 22 — protection auditive : capot du surpresseur
  sticker('22', 'M', 'ear', SQ, [[[-3.97, 1.25, D], '+z']]);
  // 23 — ne pas laver à haute pression : sous le tableau de manomètres, soubassement arrière, porte gauche du moteur,
  // capot du surpresseur
  sticker('23', 'P', 'water', SQ, [
    [[0.97, 1.21, 0.9232], '+z', 'front'], [[-3.01, 0.74, 0.8725], '+z'], [[-1.18, 1.37, -E], '-z'], [[-3.97, 1.12, D], '+z'],
  ]);
  // 24 — arrêt d'urgence : disque jaune autour du bouton de l'avance et sur la cabine
  sticker('24', 'E', 'stop', [0.1, 0.1], [[[4.0, 1.285, MZ], '+z', 'ext'], [[-0.145, 1.44, 0.6], '+x']]);
  // 25 — zone d'écrasement : réservoir hydraulique, de part et d'autre de l'articulation
  sticker('25', 'W', 'crush', ISO, [[[0.4, 1.18, 0.36], '+z', 'front'], [[0.34, 1.12, -0.36], '-z', 'front']]);
  // 26 — autocollant ISO (sans libellé au manuel) : paroi avant de la cabine
  sticker('26', 'I', 'book', SQ, [[[-0.145, 1.35, 0.44], '+x']]);
  // 27 — pente maximale : flanc droit de la cabine
  sticker('27', 'I', 'slope', [0.1, 0.07], [[[-0.55, 1.45, 0.95], '+z']]);
  // 28 — filtre à air (mine) : près du chapeau de la prise d'air ; 34 — niveau d'huile moteur, 35 — niveau de liquide
  // de refroidissement : bas de la porte gauche du moteur
  sticker('28', 'T', '', LBL, [[[-2.0, 1.95, -0.5], '+y']]);
  sticker('34', 'T', '', LBL, [[[-2.4, 1.235, -E], '-z']]);
  sticker('35', 'T', '', LBL, [[[-2.0, 1.235, -E], '-z']]);
  // 29 — filtre à huile du surpresseur : capot du surpresseur
  sticker('29', 'T', '', LBL, [[[-3.85, 1.05, D], '+z']]);
  // 30, 31 — filtres de retour hydraulique : réservoir hydraulique ; 32 — pompe de remplissage : flanc du châssis avant
  sticker('30', 'T', '', LBL, [[[0.4, 1.29, 0.36], '+z', 'front']]);
  sticker('31', 'T', '', LBL, [[[0.4, 1.34, 0.36], '+z', 'front']]);
  sticker('32', 'T', '', LBL, [[[1.02, 0.52, -CH], '-z', 'front']]);
  // 33 — pression hydraulique : sous le tableau de manomètres et sur les couvercles des distributeurs
  sticker('33', 'T', '', [0.12, 0.03], [
    [[1.12, 1.17, 1.04], '+z', 'front'], [[0.719, 1.74, 0.61], '-x', 'front'], [[0.719, 1.74, -0.6], '-x', 'front'],
  ]);
  // 36 — logo Sandvik blanc, 37 — « DU311 » : haut des flancs du capot du surpresseur
  for (const s of [1, -1]) {
    const f = s > 0 ? '+z' : '-z';
    P('36', put(lettrage(api.S, 'SANDVIK', 0.095, 'white'), [-3.86, 1.812, s * D], f), out(f));
    P('37', put(lettrage(api.S, 'DU311', 0.068, 'white'), [-3.86, 1.71, s * D], f), out(f));
  }
  return { view: { dir: [0.9, 0.5, 1.1] } };
}
