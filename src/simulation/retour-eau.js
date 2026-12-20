// Retour d'eau boueuse au collet (sludge), commun à la STM-1500 et à la DR1500-U (lot 5, 2026-12-18).
//
// L'eau de forage descend dans les tiges jusqu'à la couronne, remonte entre les tiges et la paroi du trou chargée de
// poudre de roc, et ressort au collet : le trou (bouche sombre autour des tiges), une collerette d'eau grise qui en
// déborde, un jet qui sort du trou par le bas et tombe jusqu'au plancher (plus loin du front quand le débit est fort),
// un mince filet qui coule sur le front juste sous le trou, puis l'eau qui s'étale sur le plancher jusqu'à la flaque.
// L'eau sort DU TROU, pas de la paroi autour (demande de François, 2026-12-20). Les tiges qui tournent projettent un
// peu de boue autour d'elles. Pompe arrêtée : les filets ralentissent, le collet s'égoutte
// quelques secondes, puis plus rien ; le roc reste mouillé (sombre). Plus le débit est fort, plus les filets sont
// larges, clairs et rapides.
//
// Cinq maillages minces (bouche, collerette, jet, front, plancher), des matières déjà compilées au chargement : seules des valeurs
// changent pendant le forage (opacité, teinte, décalage des textures) : rien ne recompile, aucune lumière ajoutée.
// Aspect (teintes, vitesses, taux de gouttes, temps d'égouttage) : valeurs non validées, réglées à l'œil.
import * as THREE from 'three';

// Teintes (avant le rendu) : boue qui coule (gris roc clair, comme la boue de la coupe, eau-forage.js) et roc mouillé
// (sombre) ; valeurs non validées
const BOUE_VIVE = new THREE.Color(0xaaa398); // poudre de roc dans l'eau : plus claire que le roc sombre du front
const MOUILLE = new THREE.Color(0x34312d);

/** Texture des traînées qui défilent dans les filets (gris moyen, traits clairs et sombres le long de l'écoulement). */
function textureTrainees() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = 'rgb(205,203,199)';
  x.fillRect(0, 0, 64, 256);
  for (let k = 0; k < 46; k++) {
    const u = Math.random() * 64, v = Math.random() * 256, l = 18 + Math.random() * 70, w = 1.5 + Math.random() * 4;
    const clair = Math.random() < 0.6;
    for (const dv of [0, -256]) { // raccord en v : la texture se répète le long du filet
      const g = x.createLinearGradient(0, v + dv, 0, v + dv + l);
      const t = clair ? '255,254,250' : '150,148,144';
      g.addColorStop(0, `rgba(${t},0)`); g.addColorStop(0.35, `rgba(${t},0.9)`); g.addColorStop(1, `rgba(${t},0)`);
      x.fillStyle = g;
      x.fillRect(u - w / 2, v + dv, w, l);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Forme des filets (texture d'opacité, haut = départ de l'eau) : traits qui partent groupés (x0 ± ecart0) et
 * s'écartent en descendant (x1 ± ecart1). bords : part des filets poussés vers les bords (eau qui sort de part et
 * d'autre de la plaque de pied).
 */
function textureFilets({ n = 11, ecart0 = 0.12, ecart1 = 0.8, bords = 0, fin = 0.25 } = {}) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const x = c.getContext('2d');
  x.filter = 'blur(1px)'; // bords fondus (ignoré là où ce n'est pas pris en charge)
  for (let k = 0; k < n; k++) {
    const x0 = 64 + (Math.random() - 0.5) * 128 * ecart0;
    const bord = Math.random() < bords;
    const x1 = bord ? 64 + Math.sign(Math.random() - 0.5) * (38 + Math.random() * 18) : 64 + (Math.random() - 0.5) * 128 * ecart1;
    const l = (bord ? 3.5 : 2) + Math.random() * 4.5;
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.75, 'rgba(255,255,255,0.85)'); g.addColorStop(1, `rgba(255,255,255,${fin})`);
    x.strokeStyle = g; x.lineWidth = l; x.lineCap = 'round';
    x.beginPath(); x.moveTo(x0, 4);
    if (bord) { // l'eau s'écarte tout de suite vers le bord de la plaque de pied, puis descend le long de son bord
      x.bezierCurveTo(x0, 50, x1, 70, x1, 170);
      x.bezierCurveTo(x1 + (Math.random() - 0.5) * 16, 300, x1 + (Math.random() - 0.5) * 24, 420, x1 + (Math.random() - 0.5) * 20, 508);
    } else x.bezierCurveTo(x0 + (Math.random() - 0.5) * 24, 150, x1 + (Math.random() - 0.5) * 30, 330, x1, 508);
    x.stroke();
  }
  return new THREE.CanvasTexture(c);
}

/** Opacité de la collerette (u : angle autour des tiges, v : du bord des tiges vers l'extérieur) : plus large vers le
 *  bas, où l'eau déborde du collet. */
function textureCollerette() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  for (let u = 0; u < 128; u++) {
    const a = (u / 128) * Math.PI * 2; // 0 : +z, π/2 : haut (repère de l'anneau)
    const bas = Math.max(0, -Math.sin(a)); // 1 en bas
    const r = 64 * (0.42 + 0.5 * bas * bas + 0.12 * Math.random());
    const g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(Math.min(0.98, r / 64 * 0.7), 'rgba(255,255,255,0.85)');
    g.addColorStop(Math.min(1, r / 64), 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(u, 0, 1, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false; // v = 0 (bord des tiges) en haut du dessin : l'eau est pleine contre les tiges
  return t;
}

/** Opacité du jet (u : autour du jet, v : du trou vers le plancher) : bandes plus ou moins pleines le long de la
 *  chute, plus mince et déchiré en bas. */
function textureJet() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const x = c.getContext('2d');
  for (let u = 0; u < 64; u++) {
    const a = 0.55 + 0.45 * Math.random();
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.7, `rgba(255,255,255,${a * (0.6 + 0.4 * Math.random())})`);
    g.addColorStop(1, `rgba(255,255,255,${0.15 * Math.random()})`);
    x.fillStyle = g;
    x.fillRect(u, 0, 1, 256);
  }
  return new THREE.CanvasTexture(c);
}

function matiere(alphaMap, map, repV, repU = 1) {
  const m = map.clone();
  m.repeat.set(repU, repV);
  return new THREE.MeshStandardMaterial({
    color: MOUILLE.clone(), map: m, alphaMap, transparent: true, opacity: 0, depthWrite: false,
    roughness: 0.14, metalness: 0, envMapIntensity: 1.8,
    // dessinée par-dessus le roc qu'elle mouille (relief du front à quelques centimètres près)
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16,
  });
}

/**
 * Crée le retour d'eau au collet, dans le repère de la foreuse (parent).
 * front : x du front de taille ; collet : point du collet (Vector3) ; rTige : rayon des tiges ; sol : y du plancher ;
 * decor : groupe du décor (roc du front et sol, pour y poser les filets) ; rTrou : rayon du trou au collet ;
 * axe : direction du trou (repère du parent, vers le fond) : la bouche est une ellipse sur le front.
 * → { poser(flaque), effets(dt, fx, debit, rotation), objets }
 *   debit : 0 → 1 (eau qui revient au collet, pompe en marche) ; rotation : 0 → 1 (tiges qui tournent) ;
 *   flaque : 0 → 1 (le roc et le plancher se mouillent avec le temps de forage).
 */
export function creerRetourEau(parent, { front, collet, rTige, rTrou = 0.045, axe = null, sol = 0, decor = null }) {
  const trainees = textureTrainees();
  parent.updateMatrixWorld(true);
  const M0 = parent.matrixWorld, rc = new THREE.Raycaster(), _a = new THREE.Vector3(), _d = new THREE.Vector3();
  // surfaces du décor près du collet : roc du front (matière « Roc_Galerie ») et tout ce qui fait le sol devant lui.
  // Seuls les triangles proches du collet sont gardés (repère du monde), dans deux maillages provisoires : les rayons
  // ne parcourent que quelques centaines de triangles au lieu des dizaines de milliers du roc de la galerie.
  let rocs = [], sols = [];
  if (decor) {
    decor.updateMatrixWorld(true);
    const zone = new THREE.Box3(new THREE.Vector3(front - 1.1, sol - 0.5, collet.z - 0.7), new THREE.Vector3(front + 0.2, collet.y + 0.3, collet.z + 0.7)).applyMatrix4(M0);
    const bb = new THREE.Box3(), tri = new THREE.Box3(), A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
    const pRoc = [], pSol = [];
    decor.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes.position) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (!bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(zone)) return;
      const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, roc = /roc/i.test(o.material?.name || '');
      for (let k = 0; k < n; k += 3) {
        A.fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(o.matrixWorld);
        B.fromBufferAttribute(P, I ? I.getX(k + 1) : k + 1).applyMatrix4(o.matrixWorld);
        Cc.fromBufferAttribute(P, I ? I.getX(k + 2) : k + 2).applyMatrix4(o.matrixWorld);
        if (!tri.makeEmpty().expandByPoint(A).expandByPoint(B).expandByPoint(Cc).intersectsBox(zone)) continue;
        pSol.push(A.x, A.y, A.z, B.x, B.y, B.z, Cc.x, Cc.y, Cc.z);
        if (roc) pRoc.push(A.x, A.y, A.z, B.x, B.y, B.z, Cc.x, Cc.y, Cc.z);
      }
    });
    const provisoire = (p) => {
      if (!p.length) return [];
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      return [new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))];
    };
    rocs = provisoire(pRoc); sols = provisoire(pSol);
  }
  /** Pose les sommets (repère du parent) sur le roc ou le plancher : rayon depuis p − dir × 0,5 le long de dir ; le
   *  sommet se place à « ecart » devant la surface touchée (sinon il reste où il est). Une seule fois au chargement. */
  function draper(geo, cibles, dir, ecart) {
    if (!cibles.length) return;
    const P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
      _a.fromBufferAttribute(P, i).addScaledVector(dir, -0.5).applyMatrix4(M0);
      _d.copy(dir).transformDirection(M0);
      rc.set(_a, _d); rc.far = 0.9;
      const h = rc.intersectObjects(cibles, false)[0];
      if (!h) continue;
      const q = parent.worldToLocal(h.point.clone()).addScaledVector(dir, -ecart);
      P.setXYZ(i, q.x, q.y, q.z);
    }
    P.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  const X = new THREE.Vector3(1, 0, 0), Ybas = new THREE.Vector3(0, -1, 0);
  // front réel au collet (le roc du front a du relief : il avance de quelques centimètres par endroits)
  let xCollet = front - 0.012;
  if (rocs.length) {
    rc.set(_a.set(front - 0.5, collet.y, collet.z).applyMatrix4(M0), _d.copy(X).transformDirection(M0)); rc.far = 0.9;
    const h = rc.intersectObjects(rocs, false)[0];
    if (h) xCollet = parent.worldToLocal(h.point.clone()).x - 0.01;
  }

  // allongement vertical de la bouche (trou incliné : ellipse sur le front)
  const ell = axe ? 1 / Math.max(0.3, Math.abs(axe.x)) : 1;
  // Bouche du trou : disque sombre posé sur le roc au collet (le front a du relief : un disque posé au front théorique
  // pouvait rester caché derrière le roc, et l'eau semblait sortir de la paroi)
  const bouche = new THREE.Mesh(new THREE.CircleGeometry(rTrou, 32), new THREE.MeshBasicMaterial({
    color: 0x070606, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  }));
  bouche.rotation.y = -Math.PI / 2;
  bouche.scale.set(1, ell, 1);
  bouche.position.set(xCollet + 0.004, collet.y, collet.z);
  bouche.renderOrder = 1;

  // Collerette autour des tiges au collet : l'eau qui remplit la bouche et en déborde (repère : anneau dans le plan du
  // front, tourné vers la galerie)
  const R0 = rTige * 1.02, R1 = rTrou * 1.7;
  const geoC = new THREE.RingGeometry(R0, R1, 40, 2);
  const pc = geoC.attributes.position, uc = geoC.attributes.uv;
  for (let i = 0; i < pc.count; i++) {
    const X = pc.getX(i), Y = pc.getY(i), r = Math.hypot(X, Y);
    uc.setXY(i, (Math.atan2(Y, X) / (Math.PI * 2) + 1) % 1, (r - R0) / (R1 - R0));
  }
  const coll = new THREE.Mesh(geoC, matiere(textureCollerette(), trainees, 0.5));
  coll.rotation.y = -Math.PI / 2;
  coll.scale.set(1, ell, 1);
  coll.position.set(xCollet, collet.y, collet.z);
  coll.renderOrder = 2;

  // Jet : l'eau déborde par le bas de la bouche et tombe jusqu'au plancher. Tracé pour une vitesse de sortie de 1 m/s
  // (repère du groupe : x vers la galerie) ; le groupe est étiré en x selon la vitesse réelle (parabole de chute).
  // sol réel sous le jet : la foreuse peut être posée plus haut que le pied du front (rigole), le jet doit y arriver
  let solJet = sol;
  if (sols.length) {
    rc.set(_a.set(xCollet - 0.1, collet.y, collet.z).applyMatrix4(M0), _d.copy(Ybas).transformDirection(M0)); rc.far = collet.y - sol + 0.5;
    const h = rc.intersectObjects(sols, false)[0];
    if (h) solJet = parent.worldToLocal(h.point.clone()).y;
  }
  const yLevre = collet.y - rTrou * ell * 0.9, hJet = Math.max(0.1, yLevre - solJet), tChute = Math.sqrt(2 * hJet / 9.81);
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = tChute * i / 16; pts.push(new THREE.Vector3(t, -4.905 * t * t, 0)); }
  const courbe = new THREE.CatmullRomCurve3(pts);
  const geoJ = new THREE.TubeGeometry(courbe, 32, 1, 8, false);
  { // section : nappe large au sortir de la lèvre, qui s'amincit en accélérant (rayons en m, valeurs non validées)
    const P = geoJ.attributes.position, U = geoJ.attributes.uv, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      const v = U.getX(i); // le long du jet (0 : lèvre)
      courbe.getPointAt(Math.min(1, v), c);
      q.fromBufferAttribute(P, i).sub(c);
      q.multiplyScalar(0.014 - 0.006 * Math.sqrt(v)); q.z *= 1.8; // plus large que profond : une nappe, sous les tiges
      P.setXYZ(i, c.x + q.x, c.y + q.y, c.z + q.z);
      U.setXY(i, U.getY(i), 1 - v); // traînées le long du jet ; haut de la texture (v = 1) à la lèvre
    }
    P.needsUpdate = true;
    geoJ.computeVertexNormals();
  }
  const jet = new THREE.Mesh(geoJ, matiere(textureJet(), trainees, hJet / 0.3, 1));
  jet.material.polygonOffset = false; // eau en chute libre : cachée par ce qui est devant elle (plaque de pied)
  jet.renderOrder = 3;
  const jetG = new THREE.Group();
  jetG.add(jet);
  jetG.rotation.y = Math.PI; // x du groupe vers la galerie (−x du parent)
  jetG.position.set(xCollet - 0.004, yLevre, collet.z);

  // Mince filet sur le front, juste sous le trou : l'eau qui colle au roc en sortant de la lèvre
  const H = hJet, LF = 0.34;
  const geoF = new THREE.PlaneGeometry(LF, H, 6, 8).rotateY(-Math.PI / 2).translate(front - 0.02, solJet + H / 2, collet.z);
  draper(geoF, rocs, X, 0.01);
  const face = new THREE.Mesh(geoF, matiere(textureFilets({ n: 6, ecart0: 0.14, ecart1: 0.55 }), trainees, H / 0.45, LF / 0.2));
  face.renderOrder = 2;

  // Eau sur le plancher : du pied du front vers la flaque (le haut de la texture est au front)
  const LP = 0.9, WP = 0.6;
  const geoP = new THREE.PlaneGeometry(WP, LP, 8, 8).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(front - LP / 2 - 0.02, sol + 0.007, collet.z);
  draper(geoP, sols, Ybas, 0.008);
  const plancher = new THREE.Mesh(geoP, matiere(textureFilets({ n: 7, ecart0: 0.4, ecart1: 0.7, fin: 0 }), trainees, LP / 0.45, WP / 0.2));
  plancher.renderOrder = 2;

  for (const m of [...rocs, ...sols]) { m.geometry.dispose(); m.material.dispose(); }
  parent.add(bouche, coll, jetG, face, plancher);
  const couches = [
    // k : opacité de l'eau qui coule ; mouille : opacité du roc mouillé ; teinte : jusqu'où la boue claire monte
    // (plancher : film d'eau boueuse plus mince et plus sombre que les filets du front)
    { m: coll, k: 0.55, mouille: 0.45, teinte: 0.45 }, // eau qui déborde de la bouche : sombre, pas une rondelle claire
    { m: face, k: 0.5, mouille: 0.4, teinte: 0.8 },
    { m: plancher, k: 0.5, mouille: 0.35, teinte: 0.5 },
  ];

  // État : retour (eau qui revient au collet, en retard sur la pompe : le trou se vide après l'arrêt), flux des
  // textures (s), gouttes en reste
  let retour = 0, flux = 0, gouttes = 0, projetees = 0, flaqueV = 0;
  const _p = new THREE.Vector3(), _v = new THREE.Vector3();
  // vitesse du repère de la foreuse vers le monde (même norme)
  const vMonde = (v, M) => { const l = v.length(); return v.transformDirection(M).multiplyScalar(l); };

  function poser(flaque = 0) {
    flaqueV = flaque;
    const r = Math.min(1, retour);
    for (const c of couches) {
      const mat = c.m.material;
      // roc mouillé (sombre) dès que l'eau a coulé ; boue claire et opaque quand elle coule
      mat.opacity = Math.min(1, Math.max(Math.min(c.mouille, flaque * 2), r * c.k * 1.1));
      mat.color.lerpColors(MOUILLE, BOUE_VIVE, Math.min(1, r * 1.15) * c.teinte);
    }
    // jet : seulement quand l'eau revient franchement (en dessous, le collet s'égoutte) ; il part plus loin du front
    // quand le débit est fort
    const j = Math.min(1, Math.max(0, (r - 0.15) / 0.6)); // pompe réduite : jet faible ; pleine pompe : jet franc
    jet.material.opacity = 0.75 * j;
    jet.material.color.lerpColors(MOUILLE, BOUE_VIVE, 0.6); // eau grise, moins claire que la boue sur le roc
    jet.visible = j > 0;
    jetG.scale.x = vitesseJet();
  }
  // vitesse de sortie du jet, m/s (valeurs non validées)
  const vitesseJet = () => 0.1 + 0.35 * Math.min(1, retour);

  /** Pas des effets (ne tourne pas en pause). */
  function effets(dt, fx, debit, rotation = 0) {
    // l'eau met environ 1 s à revenir au collet, puis le trou se vide en 4 à 5 s après l'arrêt (valeurs non validées)
    const cible = Math.max(0, Math.min(1, debit));
    retour += (cible - retour) * (1 - Math.exp(-dt * (cible > retour ? 1.2 : 0.55)));
    if (retour < 0.004) retour = 0;
    // traînées : vitesse de l'eau (m/s, le long du filet) qui croît avec le débit
    flux += dt * (0.05 + 0.5 * retour) * (retour > 0.02 ? 1 : 0);
    if (flux > 1000) flux -= 1000;
    coll.material.map.offset.y = -flux * 2.2; // vers l'extérieur
    face.material.map.offset.y = flux * (H / 0.45) / H * 0.9;
    plancher.material.map.offset.y = flux * (LP / 0.45) / LP * 0.6;
    jet.material.map.offset.y = flux * 3.5; // l'eau tombe plus vite qu'elle ne coule sur le roc
    poser(flaqueV);
    if (!fx) return;
    const M = parent.matrixWorld;
    // boue projetée par les tiges qui tournent, tout autour du collet (débit et rotation)
    projetees += dt * 45 * retour * (0.35 + 0.65 * rotation);
    while (projetees >= 1) {
      projetees -= 1;
      const a = Math.random() * Math.PI * 2, r = rTige + 0.004 + Math.random() * 0.02;
      _p.set(xCollet - 0.01 - Math.random() * 0.03, collet.y + Math.sin(a) * r, collet.z + Math.cos(a) * r).applyMatrix4(M);
      // vers l'extérieur et dans le sens de rotation (valeurs non validées)
      const vr = 0.12 + 0.45 * rotation * Math.random(), vt = 0.5 * rotation;
      _v.set(-0.05 - Math.random() * 0.12, Math.sin(a) * vr + Math.cos(a) * vt, Math.cos(a) * vr - Math.sin(a) * vt);
      fx.emettre(Math.random() < 0.75 ? 'boue' : 'eau', 1, _p, vMonde(_v, M), 0.05);
    }
    // gouttes au bord du collet : nombreuses quand l'eau coule, puis le collet s'égoutte après l'arrêt de la pompe
    const egoutte = retour * (cible < retour ? 9 : 4);
    gouttes += dt * egoutte;
    while (gouttes >= 1) {
      gouttes -= 1;
      const dz = (Math.random() - 0.5) * 0.08;
      _p.set(xCollet - 0.015, yLevre, collet.z + dz * 0.5).applyMatrix4(M);
      fx.emettre('goutte', 1, _p, vMonde(_v.set(-0.03, -0.15, 0), M), 0.04);
    }
    // éclaboussures là où le jet frappe le plancher
    if (jet.visible && Math.random() < dt * 14 * retour) {
      _p.set(xCollet - 0.004 - vitesseJet() * tChute, solJet + 0.02, collet.z + (Math.random() - 0.5) * 0.04).applyMatrix4(M);
      fx.emettre('eau', 2, _p, vMonde(_v.set(-0.2 * Math.random(), 0.6, (Math.random() - 0.5) * 0.4), M), 0.25);
    }
  }

  return { poser, effets, objets: [bouche, coll, jet, face, plancher], get retour() { return retour; } };
}
