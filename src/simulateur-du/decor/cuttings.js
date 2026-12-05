// Cuttings du forage ITH et roches détachées, modelés dans Blender d'après des scans 3D (Poly Haven, CC0) : fil
// « Refaire les roches dans Blender », version 7 (LISEZMOI du 2026-12-04).
//
// Règle du terrain (François, 2026-12-04) : le marteau fond de trou fracasse la roche et donne surtout du petit
// gravier de moins de 5 mm, avec un peu de boue au travers, pas une nappe de boue. Aucun amas de roche au milieu de la
// galerie : la chargeuse-navette a enlevé le gros après le sautage, le peu qui reste est poussé au fond ou sur les
// côtés.
//
// - couronne_cuttings_ith.glb (v8) : couronne mince de gravier fin autour d'un trou de 10 po (crête de 2 à 4 cm, étalée
//   sur 1,0 × 0,8 m), posée sur chaque trou déjà foré, sous le cône posé à l'envers. Un matériau à atlas propre (UV dans
//   0 à 1, WebP), alphaMode MASK : le bord s'égrène en grains sur le sol ; son matériau est gardé tel quel. Les foreurs arrosent entre chaque
//   tige : les cuttings restent en couche mince (trous de 20 à 40 m, 6 à 10 po, d'après François). Objet séparé à
//   pivot au sol : l'arrosage pourra l'aplatir (échelle en y).
// - roches_ith.glb : 9 éclats de 17 à 30 cm (eclat_01 à 09) et 5 cailloux de 3 à 7 cm (gravier_01 à 05), semés à
//   plusieurs tailles et teintes (v719, photos de places de travail) : cordon de blocs au pied des parois et aux
//   fronts, éclats plats, cailloux partout ; jamais d'amas au milieu, ni de bloc dans la voie de la foreuse ou au
//   poste de l'opérateur. Un InstancedMesh par forme ; chaque roche est enfoncée de 1 à 3 cm dans le sol.
// - cuttings_ITH_couleur.jpg : texture de cuttings tuilable (1,3 m), mêlée au sol généré (decor/sol.js).
//
// Les textures embarquées sont réduites à 1024 px (poids et mémoire du téléphone, hors ligne sous terre).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Pose les cuttings et les roches dans la scène (asynchrone : les modèles se chargent pendant la construction du
 * décor). collets : trous déjà forés [{ x, z }] ; eviter : lieux à garder libres [{ x, z, r }] (trou à forer, poste,
 * travailleurs) ; hauteurSol(x, z) ; W : demi-largeur de la galerie ; x0, x1 : ses deux fronts.
 */
export async function poserCuttings({ scene, url, collets = [], eviter = [], hauteurSol, W, x0, x1, uniforms = null, mobile = false }) {
  const loader = new GLTFLoader();
  const [couronne, roches, tex] = await Promise.all([
    loader.loadAsync(`${url}couronne_cuttings_ith.glb`),
    loader.loadAsync(`${url}roches_ith.glb`),
    uniforms ? new THREE.TextureLoader().loadAsync(`${url}cuttings_ITH_couleur.jpg`) : null,
  ]);
  // texture des cuttings sur tout le sol (shader du sol, decor/sol.js : uCuttings, uCutAmt)
  if (tex) {
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = mobile ? 4 : 8;
    uniforms.uCuttings.value = tex; uniforms.uCutAmt.value = 1;
  }
  const groupe = new THREE.Group(); groupe.name = 'Cuttings_ITH';
  let alea = 31; const rnd = () => (alea = (alea * 16807) % 2147483647) / 2147483647;
  const mats = new Set(), matsCouronne = new Set();
  const regler = (ens) => (o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    for (const m of [].concat(o.material)) ens.add(m);
  };
  couronne.scene.traverse(regler(matsCouronne));
  roches.scene.traverse(regler(mats));
  // matériaux cuits de Blender : pas de métal, couleur en sRGB (GLTFLoader) ; roches : textures répétées (UV hors de
  // 0 à 1) ; couronne : atlas gardé tel quel (bords non répétés), découpe alpha du GLB (MASK), couleur à 0,92 pour ne pas paraître plus claire que le sol sous
  // les projecteurs pour suivre le sol
  for (const m of [...mats, ...matsCouronne]) {
    m.metalness = 0;
    for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) if (t) {
      if (mats.has(m)) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      else t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = mobile ? 2 : 8; t.needsUpdate = true;
    }
  }
  for (const m of matsCouronne) m.color.multiplyScalar(0.92);

  // ---- couronnes : une par trou déjà foré, centrée sur le trou, enfoncée de 1 cm ----
  const proto = [];
  couronne.scene.traverse((o) => { if (o.isMesh) proto.push(o); });
  // Sous la base carrée du cône (demi-côté 0,134 m, coins à 0,19 m ; dessus à 4 mm au-dessus du sol), rien ne doit
  // dépasser : le gravier y est arasé à 12 mm au-dessus du pivot (≤ 4 mm au-dessus du sol, couronne enfoncée de 1 cm et
  // haussée de 15 % au plus), puis remonte à sa hauteur entre 0,215 et 0,27 m du trou (0,19 m à l'échelle 0,9).
  couronne.scene.updateMatrixWorld(true);
  const vm = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (const m of proto) {
    const P = m.geometry.attributes.position;
    inv.copy(m.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) {
      vm.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      const r = Math.hypot(vm.x, vm.z), f = THREE.MathUtils.smoothstep(r, 0.215, 0.27), y0 = Math.min(vm.y, 0.012);
      if (f >= 1) continue;
      vm.y = y0 + (vm.y - y0) * f;
      vm.applyMatrix4(inv);
      P.setXYZ(i, vm.x, vm.y, vm.z);
    }
    P.needsUpdate = true;
    m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
  }
  for (const c of collets) {
    const g = new THREE.Group();
    for (const m of proto) { const k = m.clone(); k.castShadow = !mobile; g.add(k); }
    // étalement irrégulier : orientation au hasard
    g.rotation.y = rnd() * Math.PI * 2;
    const s = 0.9 + rnd() * 0.1;
    g.scale.set(s, 0.85 + rnd() * 0.3, s);
    g.position.set(c.x, hauteurSol(c.x, c.z) - 0.01, c.z);
    g.name = 'Couronne_Cuttings';
    groupe.add(g);
  }

  // ---- roches détachées (v719, d'après 12 photos de places de travail) ----
  // Sur le terrain, le sol de cuttings fins est semé de roches de toutes tailles : cailloux de 3 à 9 cm un peu partout,
  // éclats plats de 8 à 18 cm, blocs anguleux de 15 à 45 cm en cordon au pied des parois et aux fronts (la
  // chargeuse-navette y a poussé ce qu'elle n'a pas ramassé), quelques blocs de 50 cm. Roc gris foncé, gris moyen
  // poussiéreux, blocs clairs de quartz, quelques faces rouillées. Jamais d'amas au milieu de la galerie.
  const formes = {};
  // nœuds eclat_01 à 09 et gravier_01 à 05 (un maillage chacun)
  roches.scene.traverse((o) => { if (o.isMesh) formes[o.name] = o; });
  const parNom = (pre) => Object.entries(formes).filter(([n]) => n.startsWith(pre)).map(([, m]) => m);
  const eclats = parNom('eclat'), cailloux = parNom('gravier');
  // voie de la foreuse (|z| < 1,4 m) : seulement de petits cailloux ; près d'un trou foré : rien sous le cône ni sur la
  // crête de la couronne ; lieux à garder libres : en entier pour les blocs, à moitié pour les cailloux
  const libre = (x, z, r, petit) => (petit || Math.abs(z) > 1.4 + r) && Math.abs(z) < W - 0.12 - r
    && !collets.some((c) => Math.hypot(x - c.x, z - c.z) < (petit ? 0.5 : 1.0) + r)
    && !eviter.some((e) => Math.hypot(x - e.x, z - e.z) < e.r * (petit ? 0.55 : 1) + r);
  const places = [];
  const tirer = (n, essais, f) => { let k = 0; for (let e = 0; e < essais && k < n; e++) { const p = f(); if (p && libre(p.x, p.z, p.r, p.petit) && !places.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < (q.r + p.r) * 0.85)) { places.push(p); k++; } } return k; };
  const long = () => x0 + 1 + rnd() * (x1 - x0 - 2);
  const pied = (r, large = 0.45) => (rnd() < 0.5 ? -1 : 1) * (W - 0.3 - rnd() * large - r);
  // teintes (couleur d'instance, multipliée à la texture sombre du scan) : [poids, r, g, b, écart]
  const TEINTES = [[0.36, 1, 1, 1.02, 0.25], [0.31, 1.7, 1.7, 1.73, 0.35], [0.18, 3.0, 2.96, 2.82, 0.6], [0.08, 1.8, 1.45, 1.1, 0.25], [0.07, 0.62, 0.63, 0.66, 0.1]];
  const teinte = () => { let t = rnd(), k = 0; while (k < TEINTES.length - 1 && t > TEINTES[k][0]) t -= TEINTES[k++][0]; const [, r, g, b, e] = TEINTES[k], f = 1 + (rnd() - 0.5) * e; return [r * f, g * f, b * f]; };
  const bloc = (x, z, s, plus = {}) => ({ x, z, s, r: 0.12 * s, type: 'eclat', kf: Math.floor(rnd() * eclats.length), plat: 0.8 + rnd() * 0.4, c: teinte(), ...plus });
  const caillou = (x, z, s, plus = {}) => ({ x, z, s, r: 0.03 * s, type: 'caillou', kf: Math.floor(rnd() * cailloux.length), plat: 0.7 + rnd() * 0.5, c: teinte(), petit: true, ...plus });
  // 1) cordon au pied des parois : blocs par groupes de 2 à 5, un gros entouré de plus petits
  for (let g = 0, ng = mobile ? 12 : 26; g < ng; g++) {
    const cx = long(), cote = rnd() < 0.5 ? -1 : 1, gros = rnd() < 0.3 ? 1.5 + rnd() * 0.45 : 0.9 + rnd() * 0.5;
    tirer(1, 30, () => bloc(cx + (rnd() - 0.5) * 0.3, cote * (W - 0.34 - 0.12 * gros - rnd() * 0.2), gros));
    tirer(1 + Math.floor(rnd() * 4), 60, () => { const s = 0.45 + rnd() * 0.6; return bloc(cx + (rnd() - 0.5) * 1.5, cote * (W - 0.3 - 0.12 * s - rnd() * 0.55), s); });
  }
  // 2) blocs isolés le long des parois et aux deux fronts (où le godet ne va pas)
  tirer(mobile ? 8 : 18, 3000, () => { const s = 0.6 + rnd() * 0.7; return bloc(long(), pied(0.12 * s), s); });
  tirer(mobile ? 6 : 12, 3000, () => {
    const s = 0.6 + rnd() * rnd() * 1.3, bout = rnd() < 0.5;
    return bloc(bout ? x0 + 0.45 + rnd() * 1.9 : x1 - 0.45 - rnd() * 1.9, (rnd() - 0.5) * 2 * (W - 0.5), s, { front: true });
  });
  // 3) éclats plats épars (8 à 18 cm, couchés), hors de la voie
  tirer(mobile ? 26 : 70, 9000, () => { const s = 0.32 + rnd() * 0.3, z = (rnd() < 0.5 ? -1 : 1) * (1.45 + rnd() * (W - 1.7)); return bloc(long(), z, s, { plat: 0.35 + rnd() * 0.25 }); });
  // blocs moyens isolés (12 à 25 cm) restés sur la place de travail, hors de la voie et loin des trous
  tirer(mobile ? 8 : 22, 6000, () => { const s = 0.5 + rnd() * 0.45, z = (rnd() < 0.5 ? -1 : 1) * (1.55 + rnd() * (W - 1.9)); return bloc(long(), z, s); });
  // 4) cailloux qui se sont détachés avec les blocs, autour d'eux
  for (const p of places.slice()) {
    if (p.s < 0.7) continue;
    const nb = 1 + Math.floor(rnd() * 4);
    for (let i = 0; i < nb; i++) {
      const a = rnd() * Math.PI * 2, d = p.r + 0.08 + rnd() * 0.4, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (p.front || Math.abs(z) > 1.4) tirer(1, 1, () => caillou(x, z, 0.7 + rnd() * 0.9));
    }
  }
  // 5) cailloux semés sur toute la place de travail (3 à 9 cm), plus serrés vers les parois ; quelques-uns dans la voie
  tirer(mobile ? 120 : 420, 40000, () => {
    const x = long(), z = (rnd() * 2 - 1) * (W - 0.2), bord = Math.abs(z) / W;
    if (rnd() > 0.22 + 0.78 * bord * bord) return null;
    return caillou(x, z, Math.abs(z) < 1.4 ? 0.6 + rnd() * 0.6 : 0.8 + rnd() * rnd() * 1.9);
  });

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), po = new THREE.Vector3();
  const haut = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), coul = new THREE.Color();
  const instancier = (liste, type, enf) => {
    const lot = places.filter((p) => p.type === type);
    liste.forEach((m, kf) => {
      const miens = lot.filter((p) => p.kf === kf);
      if (!miens.length) return;
      const im = new THREE.InstancedMesh(m.geometry, m.material, miens.length);
      miens.forEach((p, i) => {
        // assise : suit la pente du sol, enfoncée de 1 à 3 cm (blocs) ou de quelques millimètres (cailloux)
        const d = 0.12, h0 = hauteurSol(p.x, p.z);
        n.set(hauteurSol(p.x - d, p.z) - hauteurSol(p.x + d, p.z), 2 * d, hauteurSol(p.x, p.z - d) - hauteurSol(p.x, p.z + d)).normalize();
        qp.setFromUnitVectors(haut, n);
        e.set((rnd() - 0.5) * 0.25, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.25); q.setFromEuler(e).premultiply(qp);
        sc.set(p.s, p.s * p.plat, p.s);
        po.set(p.x, h0 - (enf[0] + rnd() * (enf[1] - enf[0])) * p.s, p.z);
        im.setMatrixAt(i, m4.compose(po, q, sc));
        im.setColorAt(i, coul.setRGB(p.c[0], p.c[1], p.c[2]));
      });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
      im.castShadow = type === 'eclat' && !mobile; im.receiveShadow = true;
      im.computeBoundingSphere();
      im.name = `Roches_${m.name}`;
      groupe.add(im);
    });
  };
  instancier(eclats, 'eclat', [0.012, 0.03]);
  instancier(cailloux, 'caillou', [0.003, 0.008]);
  scene.add(groupe);
  return { groupe, places };
}
