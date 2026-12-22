// Travailleurs réalistes : les mêmes que la visite du plancher DD (Visite-Plancher-MRI, t1_web) et le jeu du chantier
// Cubex (Chantier-Cubex-ITH, js/scene.js v42) : visage MetaHuman exporté d'Unreal, couvre-tout haute visibilité, casque
// à lampe, lunettes, gants, bottes, ceinture et batterie. Jamais de silhouettes simplifiées.
// T1 = foreur ; T2 = variante du projet DD (barbe, cheveux et sourcils, peau, casque orange, carrure), l'aide.
// Postures par les os (debout, mains, porte, accroupi, pousse), marche (jambes et bras qui balancent), semelles au sol.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const TAILLE_T1 = 0.966;   // 1,72 m, comme dans la visite DD
const PIEDS = ['foot_l', 'foot_r', 'ball_l', 'ball_r'];
// postures : [os, axe du travailleur (X latéral, Z avant), angle]. Les bras sont d'abord ramenés le long du corps
// (le personnage est exporté bras écartés).
const BRAS_LE_LONG = [['upperarm_l', 'Z', -0.62], ['upperarm_r', 'Z', 0.62], ['lowerarm_l', 'X', -0.14], ['lowerarm_r', 'X', -0.14]];
const deuxP = (n, x, a) => [[n + '_l', x, a], [n + '_r', x, a]];
export const POSTURES = {
  debout: [...BRAS_LE_LONG],
  mains: [...BRAS_LE_LONG, ['spine_01', 'X', 0.22], ['spine_03', 'X', 0.2], ['neck_01', 'X', -0.15],
    ...deuxP('thigh', 'X', -0.25), ...deuxP('calf', 'X', 0.42), ...deuxP('foot', 'X', -0.17), ...deuxP('upperarm', 'X', -1.05), ...deuxP('lowerarm', 'X', -0.25)],
  porte: [...BRAS_LE_LONG, ['spine_01', 'X', 0.08], ...deuxP('upperarm', 'X', -0.25), ...deuxP('lowerarm', 'X', -0.85)],
  accroupi: [...BRAS_LE_LONG, ...deuxP('thigh', 'X', -1.75), ...deuxP('calf', 'X', 2.2), ...deuxP('foot', 'X', -0.45),
    ['spine_01', 'X', 0.3], ['spine_03', 'X', 0.2], ['neck_01', 'X', -0.35], ...deuxP('upperarm', 'X', -0.75), ...deuxP('lowerarm', 'X', -0.7)],
  // télécommande ERIS tenue devant soi, coudes pliés, tête un peu penchée vers les manettes
  commande: [...BRAS_LE_LONG, ['spine_03', 'X', 0.06], ['neck_01', 'X', 0.12], ...deuxP('upperarm', 'X', -0.32), ...deuxP('lowerarm', 'X', -1.05)],
  // bras levé, la main vers l'avant : signal d'arrêt à un travailleur qui approche
  signal: [...BRAS_LE_LONG, ['upperarm_r', 'X', -1.45], ['lowerarm_r', 'X', -0.2], ['upperarm_l', 'X', -0.2]],
};
const T2_VARIANTE = { cheveux: [0.030, 0.024, 0.021], sourcils: [0.022, 0.018, 0.016], peau: [0.93, 0.86, 0.80], casque: [1.0, 0.36, 0.20], carrure: 1.04 };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// forme du visage de T2 (repère du maillage : mètres, x latéral, y haut, z avant) : nez plus large, joues pleines, mâchoire
function t2Champ(x, y, z, nx, ny, nz, d) {
  const ax = Math.abs(x);
  const wn = (1 - ss(0.020, 0.034, ax)) * ss(1.594, 1.602, y) * (1 - ss(1.632, 1.655, y)) * ss(0.095, 0.112, z);
  const wp = (1 - ss(0.008, 0.020, ax)) * ss(1.598, 1.606, y) * (1 - ss(1.626, 1.640, y)) * ss(0.130, 0.145, z);
  const wj = ss(0.035, 0.050, ax) * (1 - ss(0.075, 0.088, ax)) * ss(1.565, 1.590, y) * (1 - ss(1.625, 1.645, y)) * ss(0.02, 0.05, z);
  const wm = ss(1.505, 1.525, y) * (1 - ss(1.555, 1.585, y)) * ss(0.03, 0.06, ax) * ss(-0.03, 0.0, z);
  return d.set(x * (0.16 * wn + 0.05 * wm) + nx * 0.0025 * wj, -0.0015 * wp + ny * 0.0025 * wj, 0.003 * wp + nz * 0.0025 * wj);
}
function t2Deforme(o) {
  const g = o.geometry = o.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { t2Champ(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), d); p.setXYZ(i, p.getX(i) + d.x, p.getY(i) + d.y, p.getZ(i) + d.z); }
  p.needsUpdate = true;
}

/**
 * Ceinture ajustée sur le couvre-tout. Dans le fichier, la ceinture est un anneau rigide plus large que la taille
 * (1,5 à 3,5 cm d'air autour, surtout au dos et sur les côtés) : elle flottait autour du travailleur. Par secteur
 * d'angle autour de la taille, on mesure le dessous de la sangle et le dessus du couvre-tout à la même hauteur, puis
 * on rentre la sangle, la boucle, l'anneau en D et le passant d'autant, plus 4 mm (une ceinture serrée écrase le tissu). L'épaisseur de la sangle
 * est gardée. Fait une fois par géométrie (les copies du modèle partagent les mêmes).
 */
const CEINTURE_FAITE = new WeakSet();
function serrerCeinture(modele) {
  const ceinture = [], couvre = [];
  modele.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const nm = m.material?.name || '';
    if (/^M_(Sangle_Rhino|Laiton|Cuir_Passant)$/.test(nm)) ceinture.push(m);
    else if (/Couvre/.test(nm)) couvre.push(m);
  });
  const sangle = ceinture.find((m) => m.material.name === 'M_Sangle_Rhino');
  if (!sangle || !couvre.length || CEINTURE_FAITE.has(sangle.geometry)) return;
  const N = 72, JEU = -0.004, ps = sangle.geometry.attributes.position;
  let cx = 0, cz = 0, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < ps.count; i++) { cx += ps.getX(i); cz += ps.getZ(i); y0 = Math.min(y0, ps.getY(i)); y1 = Math.max(y1, ps.getY(i)); }
  cx /= ps.count; cz /= ps.count;
  const secteur = (x, z) => ((Math.atan2(x - cx, z - cz) / (2 * Math.PI) + 1) * N) % N;   // réel dans [0, N[
  const dedans = new Array(N).fill(Infinity), dessus = new Array(N).fill(0);
  for (let i = 0; i < ps.count; i++) { const k = Math.floor(secteur(ps.getX(i), ps.getZ(i))); dedans[k] = Math.min(dedans[k], Math.hypot(ps.getX(i) - cx, ps.getZ(i) - cz)); }
  for (const m of couvre) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); if (y < y0 - 0.005 || y > y1 + 0.005) continue;
      const r = Math.hypot(p.getX(i) - cx, p.getZ(i) - cz); if (r > 0.3) continue;       // manches (bras écartés au repos)
      const k = Math.floor(secteur(p.getX(i), p.getZ(i))); dessus[k] = Math.max(dessus[k], r);
    }
  }
  const tour = (k) => (k + N) % N;
  // dessus du couvre-tout élargi de ±2 secteurs (aucun pli ne traverse la sangle), puis retrait permis par secteur
  const retrait = dedans.map((d, k) => {
    let c = 0; for (let j = -2; j <= 2; j++) c = Math.max(c, dessus[tour(k + j)]);
    return Number.isFinite(d) && c > 0 ? Math.max(0, d - c - JEU) : 0;
  });
  // lissage sans jamais dépasser le retrait permis : minimum glissant puis moyenne glissante
  const mini = retrait.map((_, k) => { let v = Infinity; for (let j = -2; j <= 2; j++) v = Math.min(v, retrait[tour(k + j)]); return v; });
  const lisse = mini.map((_, k) => { let v = 0; for (let j = -2; j <= 2; j++) v += mini[tour(k + j)]; return v / 5; });
  for (const m of ceinture) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - cx, z = p.getZ(i) - cz, r = Math.hypot(x, z); if (r < 1e-6) continue;
      const s = secteur(p.getX(i), p.getZ(i)) - 0.5, k = Math.floor(s), f = s - k;
      const d = lisse[tour(k)] * (1 - f) + lisse[tour(k + 1)] * f, q = (r - d) / r;
      p.setXYZ(i, cx + x * q, p.getY(i), cz + z * q);
    }
    p.needsUpdate = true;
    m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
    CEINTURE_FAITE.add(m.geometry);
  }
}

/**
 * Aisselles du couvre-tout : dans le fichier, le dessous de la manche (poids sur le bras seul) touche le flanc (poids
 * sur le tronc seul) sans transition : deux sommets à 1,5 cm l'un de l'autre s'écartaient de 32 cm bras tendu vers
 * l'avant, et le tissu s'ouvrait sous le bras (trou noir). Les poids sont étalés de proche en proche le long du tissu,
 * de part et d'autre de cette couture (part entière au plus près, nulle au-delà de AISSELLE_R m ; rayon et nombre de
 * passes : valeurs réglées à l'œil). Les os d'appoint jamais posés (torsion du bras, dorsal, pectoral…) sont remplacés
 * par l'os posé qui les porte ; celui de l'épaule, posé à mi-chemin entre clavicule et bras, et spine_04 par leurs deux
 * voisins : quatre os par sommet suffisent alors. Fait une fois par géométrie.
 */
const AISSELLE_FAITE = new WeakSet();
const AISSELLE = [0.2, 1.235, 0.01], AISSELLE_R = 0.2, AISSELLE_PLEIN = 0.09, AISSELLE_PASSES = 80;
const OS_APPOINT = [[/^upperarm_(twist|bicep|tricep)/, 'upperarm'], [/^upperarm_(in|out|fwd|bck|correctiveRoot)_/, 'clavicle', 'upperarm'],
  [/^lowerarm_(in|out|fwd|bck|correctiveRoot)_/, 'lowerarm'], [/^clavicle_(scap|out)_/, 'clavicle'], [/^(clavicle_pec|spine_04_latissimus)_/, 'spine_05'],
  [/^thigh_/, 'pelvis'], [/^spine_04$/, 'spine_03', 'spine_05']];
const CHAINE = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'spine_05', 'neck', 'clavicle', '', '', 'upperarm', 'lowerarm'];
function adoucirAisselles(modele) {
  modele.traverse((m) => {
    if (!m.isSkinnedMesh || !/Couvre/.test(m.material?.name || '') || AISSELLE_FAITE.has(m.geometry)) return;
    const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, os = m.skeleton.bones;
    AISSELLE_FAITE.add(g);
    const parNom = new Map(os.map((b, i) => [b.name, i]));
    const porteurs = os.map((b, i) => {
      const e = OS_APPOINT.find(([re]) => re.test(b.name)); if (!e) return [i];
      const L = e.slice(1).map((n) => parNom.get(n) ?? parNom.get(n + b.name.slice(-2)));
      return L.some((n) => n === undefined) ? [i] : L;
    });
    // place de chaque os dans la chaîne tronc → bras (côté droit à la suite)
    const place = (b) => { const n = os[b].name, k = CHAINE.findIndex((c) => c && n.startsWith(c)); return (k < 0 ? CHAINE.length : k) + (n.endsWith('_r') ? 20 : 0); };
    // sommets de la zone, réunis quand ils sont au même endroit (coutures de la texture) ; w : poids par os de la zone
    const points = new Map(), liste = [], de = new Int32Array(p.count).fill(-1), rang = new Map();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(Math.abs(x) - AISSELLE[0], y - AISSELLE[1], z - AISSELLE[2]);
      if (d > AISSELLE_R + 0.05) continue;
      const cle = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
      let s = points.get(cle);
      if (s === undefined) { points.set(cle, s = liste.length); liste.push({ i, part: 1 - ss(AISSELLE_PLEIN, AISSELLE_R, d), voisins: new Set() }); }
      de[i] = s;
      for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > 0) for (const b of porteurs[si.getComponent(i, k)]) if (!rang.has(b)) rang.set(b, rang.size);
    }
    for (let t = 0; t < g.index.count; t += 3) {
      const tri = [0, 1, 2].map((k) => de[g.index.getX(t + k)]);
      for (const a of tri) for (const b of tri) if (a >= 0 && b >= 0 && a !== b) liste[a].voisins.add(b);
    }
    // pièces cousues par-dessus (poches, bandes : maille à part) : reliées à ce qu'elles touchent (8 mm, même face)
    const nr = g.attributes.normal, px = (s, k) => p.getComponent(liste[s].i, k), nx = (s, k) => nr.getComponent(liste[s].i, k);
    for (let s = 0; s < liste.length; s++) for (let u = 0; u < s; u++) {
      const dx = px(s, 0) - px(u, 0); if (dx > 0.008 || dx < -0.008) continue;
      if (Math.hypot(dx, px(s, 1) - px(u, 1), px(s, 2) - px(u, 2)) > 0.008) continue;
      if (nx(s, 0) * nx(u, 0) + nx(s, 1) * nx(u, 1) + nx(s, 2) * nx(u, 2) > 0.5) { liste[s].voisins.add(u); liste[u].voisins.add(s); }
    }
    const N = rang.size, osZone = [...rang.keys()], voisins = liste.map((s) => [...s.voisins]);
    let w = new Float32Array(liste.length * N);
    liste.forEach(({ i }, s) => { for (let k = 0; k < 4; k++) { const v = sw.getComponent(i, k), L = porteurs[si.getComponent(i, k)]; if (v > 0) for (const b of L) w[s * N + rang.get(b)] += v / L.length; } });
    let suite = w.slice();
    for (let n = 0; n < AISSELLE_PASSES; n++) {
      for (let s = 0; s < liste.length; s++) {
        const part = liste[s].part, V = voisins[s]; if (!part || !V.length) continue;
        for (let b = 0; b < N; b++) {
          let v = 0; for (let j = 0; j < V.length; j++) v += w[V[j] * N + b];
          suite[s * N + b] = w[s * N + b] * (1 - part) + v * part / V.length;
        }
      }
      [w, suite] = [suite, w];
    }
    for (let i = 0; i < p.count; i++) {
      const s = de[i]; if (s < 0 || !liste[s].part || !voisins[s].length) continue;
      // quatre os par sommet : les deux os les plus proches dans la chaîne et les moins pesants n'en font plus qu'un
      // (abandonner le plus petit poids dentelait le tissu)
      const q = osZone.map((b, j) => [b, w[s * N + j]]).filter((e) => e[1] > 1e-4).sort((a, b) => place(a[0]) - place(b[0]));
      while (q.length > 4) {
        let k = 0, c = Infinity;
        for (let j = 0; j < q.length - 1; j++) { const v = Math.min(q[j][1], q[j + 1][1]) * (place(q[j + 1][0]) - place(q[j][0])); if (v < c) { c = v; k = j; } }
        const fort = q[k][1] >= q[k + 1][1] ? q[k] : q[k + 1]; fort[1] = q[k][1] + q[k + 1][1]; q.splice(k, 2, fort);
      }
      const total = q.reduce((v, e) => v + e[1], 0);
      for (let k = 0; k < 4; k++) { si.setComponent(i, k, q[k] ? q[k][0] : 0); sw.setComponent(i, k, q[k] ? q[k][1] / total : 0); }
    }
    si.needsUpdate = true; sw.needsUpdate = true;
  });
}

const hauteurOs = (o, b) => { o.updateMatrixWorld(true); return o.worldToLocal(b.getWorldPosition(new THREE.Vector3())).y; };

/**
 * Copie du modèle chargé, à ses propres os ; géométries, matières et textures partagées avec le modèle. Un seul
 * squelette par peau du fichier, partagé par tous ses maillages comme dans le fichier (SkeletonUtils.clone en donne un
 * à chaque maillage : autant de calculs d'os et de textures d'os envoyées à chaque image).
 */
function copierModele(source) {
  const copie = source.clone(), os = new Map(), peaux = [], squelettes = new Map();
  (function parallele(a, b) {
    if (a.isBone) os.set(a, b);
    if (a.isSkinnedMesh) peaux.push([a, b]);
    for (let i = 0; i < a.children.length; i++) parallele(a.children[i], b.children[i]);
  })(source, copie);
  for (const [a, b] of peaux) {
    let sq = squelettes.get(a.skeleton);
    if (!sq) { sq = new THREE.Skeleton(a.skeleton.bones.map((x) => os.get(x)), a.skeleton.boneInverses); squelettes.set(a.skeleton, sq); }
    b.bind(sq, a.bindMatrix);
  }
  return copie;
}

/**
 * Charge le fichier du travailleur une fois ; chaque travailleur en reçoit sa propre analyse (squelette propre).
 * partage (facultatif) : le fichier n'est analysé (décodé) qu'une fois ; chaque travailleur reçoit une copie du modèle
 * (copierModele : squelette et os propres) qui partage géométries, matières et textures avec les autres (une seule
 * analyse, un seul envoi des textures à la carte graphique). Ce qui change d'un travailleur à l'autre (variante T2 :
 * matières et visage) est déjà copié avant d'être modifié.
 */
export function creerAtelier(url, { onProgres, partage = false } = {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let octets = null, source = null;
  const lire = () => {
    if (!octets) {
      octets = fetch(url).then(async (r) => {
        if (!r.ok) throw new Error(`${url} : ${r.status}`);
        const total = Number(r.headers.get('content-length')) || 0;
        if (!r.body || !total || !onProgres) return r.arrayBuffer();
        const lecteur = r.body.getReader(), morceaux = []; let lu = 0;
        for (;;) { const { done, value } = await lecteur.read(); if (done) break; morceaux.push(value); lu += value.length; onProgres(lu / total); }
        const b = new Uint8Array(lu); let o = 0; for (const m of morceaux) { b.set(m, o); o += m.length; }
        return b.buffer;
      });
    }
    return octets;
  };

  /** Crée un travailleur (Group) posé à l'origine, debout. lampe : faisceau de la lampe de casque. */
  async function travailleur(nom, { t2 = false, lampe = true, mobile = false } = {}) {
    let modele;
    if (partage) {
      if (!source) source = lire().then((b) => loader.parseAsync(b, '')).catch((e) => { source = null; throw e; });
      modele = copierModele((await source).scene);
    } else modele = (await loader.parseAsync(await lire(), '')).scene;
    serrerCeinture(modele);
    adoucirAisselles(modele);
    const o = new THREE.Group(); o.name = nom;
    o.add(modele);
    const faits = {}, V = T2_VARIANTE;
    modele.traverse((m) => {
      if (!m.isMesh) return;
      m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      const nm = m.material?.name || '';
      if (/^M_(Cheveux|Sourcils|Barbe)/.test(nm)) m.castShadow = false;
      if (/^T2_/.test(m.name)) m.visible = t2;                              // barbe : T2 seulement
      if (/M_Hide|EyeShell|LacrimalFluid/.test(nm)) m.visible = false;     // couches du visage propres au rendu d'Unreal
      if (mobile && /Teeth/.test(nm)) m.visible = false;
      if (/Lunettes_Ecran/.test(nm)) Object.assign(m.material, { transparent: true, opacity: 0.1, depthWrite: false, roughness: 0.1 });
      else if (/Lunettes_/.test(nm)) Object.assign(m.material, { transparent: false, opacity: 1, depthWrite: true });
      if (/Lampe_Lentille/.test(nm)) { m.material.emissive = new THREE.Color(0xfff0d2); m.material.emissiveIntensity = 1.8; }
      if (!t2) return;
      const c = /^M_Cheveux/.test(nm) ? [1, V.cheveux] : /^M_Sourcils/.test(nm) ? [1, V.sourcils] : /Face_Skin/.test(nm) ? [0, V.peau] : /Casque_HDPE/.test(nm) ? [0, V.casque] : null;
      if (!c) return;
      if (!faits[m.material.uuid]) { const n = m.material.clone(), k = new THREE.Color(...c[1]); if (c[0]) n.color.copy(k); else n.color.multiply(k); faits[m.material.uuid] = n; }
      m.material = faits[m.material.uuid];
      if (/Face_Skin|^M_(Cheveux|Sourcils|Barbe)/.test(nm)) t2Deforme(m);
    });
    modele.scale.setScalar(TAILLE_T1);
    if (t2) modele.scale.set(TAILLE_T1 * V.carrure, TAILLE_T1, TAILLE_T1 * V.carrure);
    const os = {}; modele.traverse((b) => { if (b.isBone) os[b.name] = b; });
    if (lampe) lampeCasque(modele, os.head, o);
    modele.updateMatrixWorld(true);
    const repos = new Map(); for (const b of Object.values(os)) repos.set(b, b.quaternion.clone());
    Object.assign(o.userData, { modele, os, repos });
    posture(o, 'debout');
    // hauteur des pieds au repos (debout) : garde les semelles au sol dans les autres postures
    o.userData.pieds = PIEDS.map((n) => hauteurOs(o, os[n]));
    // semelles exportées 2,5 cm sous l'origine : le corps est remonté pour qu'elles reposent sur le sol
    let bas = Infinity; o.updateMatrixWorld(true);
    modele.traverse((m) => { if (m.isSkinnedMesh && /Semelle/.test(m.material?.name || '')) { m.computeBoundingBox(); bas = Math.min(bas, o.worldToLocal(m.boundingBox.min.clone().applyMatrix4(m.matrixWorld)).y); } });
    o.userData.leve = Number.isFinite(bas) ? -bas : 0;
    posture(o, 'debout');
    return o;
  }
  return { travailleur };
}

/** Lampe de casque allumée : faisceau attaché à la tête (il suit le regard). */
function lampeCasque(modele, tete, o) {
  let lentille = null; modele.traverse((m) => { if (m.isMesh && /Lampe_Lentille/.test(m.material?.name || '')) lentille = m; });
  if (!tete || !lentille) return;
  modele.updateMatrixWorld(true);
  lentille.geometry.computeBoundingBox();
  const c = lentille.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(lentille.matrixWorld);
  const t = tete.getWorldPosition(new THREE.Vector3()), av = new THREE.Vector3(c.x - t.x, 0, c.z - t.z).normalize();
  const l = new THREE.SpotLight(0xfff0d2, 1.15, 8, 0.5, 0.65, 1.4), vise = new THREE.Object3D();
  l.position.copy(tete.worldToLocal(c.clone().addScaledVector(av, 0.04)));
  vise.position.copy(tete.worldToLocal(c.clone().addScaledVector(av, 3).add(new THREE.Vector3(0, -1.1, 0))));
  tete.add(l, vise); l.target = vise;
  o.userData.lampe = l;
}

/**
 * Posture d'un travailleur (os du squelette, angles autour des axes du travailleur : X latéral, Z vers l'avant).
 * Chaque posture repart du squelette au repos ; le corps est remonté ou descendu pour que les bottes touchent le sol.
 * pas (facultatif) : phase de la marche en radians. vers, w : mélange progressif vers une autre posture (0 à 1).
 */
export function posture(o, nom, pas = null, vers = null, w = 0) {
  const { modele, os, repos } = o.userData;
  o.userData.posture = w >= 1 && vers ? vers : nom;
  for (const [b, q] of repos) b.quaternion.copy(q);
  modele.position.set(0, 0, 0);
  o.updateMatrixWorld(true);
  const qo = o.getWorldQuaternion(new THREE.Quaternion());
  const AXES = { X: new THREE.Vector3(1, 0, 0).applyQuaternion(qo), Z: new THREE.Vector3(0, 0, 1).applyQuaternion(qo) };
  const r = (n, axe, a) => {
    const b = os[n]; if (!b || !a) return; b.parent.updateWorldMatrix(true, false);
    const P = b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.premultiply(P.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(AXES[axe], a)).multiply(P)); b.updateMatrixWorld(true);
  };
  const A = POSTURES[nom] || [], B = vers ? (POSTURES[vers] || []) : [];
  const cles = [...new Set([...A, ...B].map(([n, x]) => `${n}|${x}`))];
  const val = (L, k) => { const e = L.find(([n, x]) => `${n}|${x}` === k); return e ? e[2] : 0; };
  for (const k of cles) { const [n, x] = k.split('|'), v = val(A, k) * (1 - (vers ? w : 0)) + (vers ? val(B, k) * w : 0); r(n, x, v); }
  if (pas !== null) {   // marche : la cuisse avance, le genou plie pendant le balancé, le bras opposé balance
    const sn = Math.sin(pas), bras = (vers ? (nom === 'debout' ? 1 - w : 0) + (vers === 'debout' ? w : 0) : nom === 'debout' ? 1 : 0.25);
    r('thigh_l', 'X', -0.34 * sn); r('thigh_r', 'X', 0.34 * sn);
    r('calf_l', 'X', 0.55 * Math.max(0, Math.cos(pas))); r('calf_r', 'X', 0.55 * Math.max(0, -Math.cos(pas)));
    r('foot_l', 'X', -0.15 * Math.max(0, Math.cos(pas))); r('foot_r', 'X', -0.15 * Math.max(0, -Math.cos(pas)));
    r('upperarm_l', 'X', 0.26 * sn * bras); r('upperarm_r', 'X', -0.26 * sn * bras);
  }
  o.updateMatrixWorld(true);
  if (o.userData.pieds) {
    let d = Infinity; PIEDS.forEach((n, i) => { d = Math.min(d, hauteurOs(o, os[n]) - o.userData.pieds[i]); });
    modele.position.y = -d / o.scale.y + o.userData.leve;
  }
  o.updateMatrixWorld(true);
  modele.traverse((m) => { if (m.isSkinnedMesh) m.boundingSphere = null; });
}

/**
 * Déplacement à pied le long d'un trajet (points [x, z]) à vitesse v (m/s) : renvoie un objet { pas(dt) → fini } qui
 * avance le travailleur, le tourne dans le sens de la marche et fait balancer jambes et bras. Aucun saut : la
 * marche part de la position actuelle du travailleur.
 */
export function marche(o, trajet, { v = 1.1, posFin = 'debout', regardFin = null, hauteur = () => 0 } = {}) {
  const pts = [[o.position.x, o.position.z], ...trajet];
  let seg = 0, phase = o.userData.phase || 0, cap = o.rotation.y;
  return {
    pas(dt) {
      if (seg >= pts.length - 1) return true;
      let reste = v * dt;
      while (reste > 0 && seg < pts.length - 1) {
        const [ax, az] = [o.position.x, o.position.z], [bx, bz] = pts[seg + 1];
        const d = Math.hypot(bx - ax, bz - az);
        if (d <= reste) { o.position.x = bx; o.position.z = bz; reste -= d; seg++; continue; }
        o.position.x += (bx - ax) / d * reste; o.position.z += (bz - az) / d * reste; reste = 0;
        const voulu = Math.atan2(bx - ax, bz - az);
        let dc = voulu - cap; while (dc > Math.PI) dc -= 2 * Math.PI; while (dc < -Math.PI) dc += 2 * Math.PI;
        cap += dc * Math.min(1, dt * 6);
      }
      o.rotation.y = cap;
      o.position.y = hauteur(o.position.x, o.position.z);
      phase += dt * v * 5.2;
      o.userData.phase = phase;
      const fini = seg >= pts.length - 1;
      if (fini) {
        if (regardFin) { const d = regardFin.clone().sub(o.position); o.rotation.y = Math.atan2(d.x, d.z); }
        posture(o, posFin);
      } else posture(o, 'debout', phase);
      return fini;
    },
  };
}
