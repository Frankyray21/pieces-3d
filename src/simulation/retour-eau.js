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
// Six maillages minces (bouche, collerette, jet, couronne d'impact, front, plancher), des matières déjà compilées au chargement : seules des valeurs
// changent pendant le forage (opacité, teinte, décalage des textures) : rien ne recompile, aucune lumière ajoutée.
// Aspect (teintes, vitesses, taux de gouttes, temps d'égouttage) : valeurs non validées, réglées à l'œil.
import * as THREE from 'three';
import { horsOcclusion } from './faisceaux.js';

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
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); // alphaMap lit le vert : fond noir, sinon les dégradés sont perdus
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
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); // alphaMap lit le vert : fond noir, sinon les dégradés sont perdus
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

/** Opacité de l'eau étalée sur le plancher : taches molles, pleines près du front (haut du dessin), qui se perdent
 *  vers la flaque. Pas de traits nets : sur une tôle ils faisaient des bandes en escalier. */
function textureNappe() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); // alphaMap lit le vert : fond noir, sinon les dégradés sont perdus
  for (let k = 0; k < 26; k++) {
    const v = Math.random() ** 1.4, cx = 64 + (Math.random() - 0.5) * (40 + 60 * v), cy = 6 + v * 112, r = 12 + Math.random() * 22;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(255,255,255,${0.55 * (1 - 0.6 * v)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

/** Opacité de la couronne d'impact (u : angle, v : du centre vers le bord) : pleine au centre, frangée au bord. */
function textureImpact() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); // alphaMap lit le vert : fond noir, sinon les dégradés sont perdus
  let r = 0.75;
  for (let u = 0; u < 64; u++) {
    r = Math.min(1, Math.max(0.5, r + (Math.random() - 0.5) * 0.14)); // bord qui ondule doucement, pas en étoile
    const g = x.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(r * 0.45, 'rgba(255,255,255,0.4)'); g.addColorStop(r, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(u, 0, 1, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  return t;
}

/**
 * Matière du jet : de l'eau boueuse en chute libre. La parabole est calculée dans le nuanceur (vitesse de sortie
 * uV, m/s) : la section ne s'écrase plus quand le débit baisse. Nappe large à la lèvre, qui se resserre en filet,
 * ondule puis se déchire en gouttes vers le bas ; reflets sur les bords et traînées claires qui descendent.
 * Compilée au chargement (objet présent dès le départ) : seules des valeurs changent ensuite.
 */
function matiereJet(tChute) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uV: { value: 0.2 }, uT: { value: tChute }, uQ: { value: 8e-4 }, uTemps: { value: 0 }, uDebit: { value: 0 }, uFront: { value: 1 },
      // eau de retour : laiteuse, grise de poudre de roc, presque opaque (teintes non validées)
      uCorps: { value: new THREE.Color(0x8d887e) }, uReflet: { value: new THREE.Color(0xe6e3dc) },
      ...THREE.UniformsLib.fog,
    },
    vertexShader: `
      uniform float uV, uT, uQ, uTemps;
      varying float vS; varying vec2 vC; varying vec3 vN, vVue;
      #include <fog_pars_vertex>
      void main() {
        float s = position.x, t = s * uT;
        vec2 c = vec2(uV * t, -4.905 * t * t);
        vec2 tg = normalize(vec2(uV, -9.81 * t));
        vec2 nn = vec2(-tg.y, tg.x);
        // section : le débit uQ (m³/s) passe partout, donc l'aire = débit / vitesse : le jet s'amincit en accélérant.
        // Nappe large et mince à la lèvre, filet presque rond ensuite.
        float r = sqrt(uQ / (3.1416 * sqrt(uV * uV + 96.2 * t * t)));
        float f = smoothstep(0.0, 0.2, s);
        float rw = r * mix(1.45, 1.0, f);
        float rt = r * mix(0.7, 1.0, f);
        // ondulation qui grandit en tombant (le filet se tord avant de se déchirer)
        // (s = temps de chute / uT : un pli porté par l'eau garde s − temps / uT ; ralenti à 0,6 pour l'œil)
        float o = s * s, u = s - 0.6 * uTemps / uT;
        float dz = o * 0.016 * sin(-u * 17.0) + o * 0.007 * sin(-u * 41.0);
        float dx = o * 0.010 * sin(-u * 13.0 + 1.7);
        vec3 p = vec3(c + nn * (position.y * rt) + vec2(dx, 0.0), position.z * rw + dz);
        vec3 n = normalize(vec3(nn * (position.y * rw), position.z * rt));
        vec4 pm = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * n);
        vVue = cameraPosition - pm.xyz;
        vS = s; vC = position.yz;
        vec4 mvPosition = viewMatrix * pm;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uTemps, uDebit, uT, uFront; uniform vec3 uCorps, uReflet;
      varying float vS; varying vec2 vC; varying vec3 vN, vVue;
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bruit(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec3 N = normalize(vN), V = normalize(vVue);
        float k = max(0.0, 1.0 - abs(dot(N, V))), fr = k * k;
        float vA = abs(atan(vC.y, vC.x)); // angle autour du jet, sans couture
        // motifs portés par l'eau : ils descendent avec elle et s'étirent vers le bas, où elle va plus vite
        float d = (vS - 0.6 * uTemps / uT) * 9.0;
        float n1 = bruit(vec2(vA * 1.3, d * 2.2));
        float n2 = bruit(vec2(vA * 5.0 + 5.0, d * 1.6)); // reflets étirés le long de la chute, pas des pois
        vec3 col = uCorps * (0.7 + 0.4 * n1) + uReflet * (0.3 * fr + 0.28 * smoothstep(0.62, 0.95, n2));
        float a = 0.8 + 0.2 * fr;
        // déchirure : des trous s'ouvrent dans le bas du jet, de plus en plus
        float dech = smoothstep(0.5, 1.0, vS);
        a *= 1.0 - smoothstep(0.62 - 0.5 * dech, 0.8 - 0.5 * dech, n1 * 0.55 + n2 * 0.45) * step(0.001, dech);
        // l'eau naît dans la bouche (pas de bord de tube visible) et le jet descend du trou quand la pompe repart
        a *= uDebit * (1.0 - smoothstep(0.93, 1.0, vS)) * smoothstep(0.0, 0.02, vS) * (1.0 - smoothstep(uFront - 0.06, uFront, vS));
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, min(1.0, a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
  });
}

/** Maillage du jet : chaque sommet = (s le long de la chute, cos a, sin a autour de la section) ; le nuanceur le
 *  pose sur la parabole. */
function geometrieJet(nS = 56, nA = 12) {
  const P = [], I = [];
  for (let i = 0; i <= nS; i++) for (let j = 0; j <= nA; j++) { const a = (j / nA) * Math.PI * 2; P.push(i / nS, Math.cos(a), Math.sin(a)); }
  for (let i = 0; i < nS; i++) for (let j = 0; j < nA; j++) {
    const a = i * (nA + 1) + j, b = a + nA + 1;
    I.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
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
  const R0 = rTige * 1.02, R1 = rTrou * 1.3; // à peine plus large que le trou : de l'eau, pas un bout de tuyau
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
  // hors de la passe d'occlusion ambiante : elle redessine sans le nuanceur et verrait un cylindre de 1 m
  const jet = horsOcclusion(new THREE.Mesh(geometrieJet(), matiereJet(tChute)));
  jet.frustumCulled = false; // forme calculée dans le nuanceur
  jet.renderOrder = 3;
  jet.visible = false;
  const jetG = new THREE.Group();
  jetG.add(jet);
  jetG.rotation.y = Math.PI; // x du groupe vers la galerie (−x du parent)
  jetG.position.set(xCollet + 0.006, yLevre, collet.z); // départ juste derrière la surface du roc

  // Couronne d'impact : l'eau qui s'écrase et s'étale là où le jet touche le sol (suit le point de chute)
  const RI = 0.085;
  const geoI = new THREE.RingGeometry(0.001, RI, 28, 2).rotateX(-Math.PI / 2);
  { const pi = geoI.attributes.position, ui = geoI.attributes.uv;
    for (let i = 0; i < pi.count; i++) { const X = pi.getX(i), Z = pi.getZ(i); ui.setXY(i, (Math.atan2(Z, X) / (Math.PI * 2) + 1) % 1, Math.hypot(X, Z) / RI); } }
  const impact = new THREE.Mesh(geoI, matiere(textureImpact(), trainees, 0.35, 2));
  impact.renderOrder = 3;
  impact.position.set(xCollet - 0.05, solJet + 0.012, collet.z);

  // Mince filet sur le front, juste sous le trou : l'eau qui colle au roc en sortant de la lèvre
  const H = hJet, LF = 0.34;
  const geoF = new THREE.PlaneGeometry(LF, H, 6, 8).rotateY(-Math.PI / 2).translate(front - 0.02, solJet + H / 2, collet.z);
  draper(geoF, rocs, X, 0.01);
  const face = new THREE.Mesh(geoF, matiere(textureFilets({ n: 5, ecart0: 0.12, ecart1: 0.45, fin: 0.1 }), trainees, H / 0.45, LF / 0.2));
  face.renderOrder = 2;

  // Eau au pied du front : film sombre et luisant au fond, là où le jet tombe (rigole entre le plancher et le roc).
  // Les sommets qui toucheraient plus haut (bord du plancher, roc) restent au fond, cachés dans le plein : pas de
  // feuille tendue comme une bâche entre deux hauteurs.
  const LP = 0.5, WP = 1.1;
  const geoP = new THREE.PlaneGeometry(WP, LP, 22, 12).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(xCollet - 0.02 - LP / 2, solJet + 0.007, collet.z);
  draper(geoP, sols, Ybas, 0.008);
  { const P = geoP.attributes.position;
    for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - solJet) > 0.05) P.setY(i, solJet + 0.007);
    geoP.computeVertexNormals(); }
  const plancher = new THREE.Mesh(geoP, matiere(textureNappe(), trainees, LP / 0.6, WP / 0.5));
  plancher.renderOrder = 2;

  for (const m of [...rocs, ...sols]) { m.geometry.dispose(); m.material.dispose(); }
  for (const o of [bouche, coll, jet, impact, face, plancher]) o.userData.eauCollet = true; // repère pour les essais
  parent.add(bouche, coll, jetG, impact, face, plancher);
  const couches = [
    // k : opacité de l'eau qui coule ; mouille : opacité du roc mouillé ; teinte : jusqu'où la boue claire monte
    // (plancher : film d'eau boueuse plus mince et plus sombre que les filets du front)
    { m: coll, k: 0.55, mouille: 0.45, teinte: 0.45 }, // eau qui déborde de la bouche : sombre, pas une rondelle claire
    { m: face, k: 0.45, mouille: 0.45, teinte: 0.55 }, // peu d'eau colle au roc : le gros part dans le jet
    { m: plancher, k: 0.7, mouille: 0.55, teinte: 0.2 }, // film sombre et luisant, pas des bandes claires
  ];

  // État : retour (eau qui revient au collet, en retard sur la pompe : le trou se vide après l'arrêt), flux des
  // textures (s), gouttes en reste
  let tete = 1.2, retour = 0, flux = 0, gouttes = 0, projetees = 0, flaqueV = 0, temps = 0, eclats = 0, embruns = 0;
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
    const U = jet.material.uniforms, v = vitesseJet();
    U.uDebit.value = Math.min(1, j * 3); U.uV.value = v; U.uTemps.value = temps;
    U.uQ.value = 8e-4 * (0.15 + 0.85 * j); // débit montré à pleine pompe (valeur non validée) ; pompe réduite : jet plus mince
    U.uFront.value = tete;
    jet.visible = j > 0;
    // couronne d'impact au point de chute
    impact.position.x = xCollet + 0.006 - v * tChute;
    impact.material.opacity = 0.85 * j * (tete > 1 ? 1 : 0);
    impact.material.color.lerpColors(MOUILLE, BOUE_VIVE, 0.75);
    impact.visible = j > 0;
    impact.scale.setScalar(0.6 + 0.4 * j);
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
    impact.material.map.offset.y = -flux * 5; // l'eau s'écarte du point de chute
    temps += dt; if (temps > 600) temps -= 600;
    // tête du jet : part du trou quand l'eau revient et met le temps de chute à toucher le sol
    tete = retour > 0.15 ? Math.min(1.2, tete + dt / tChute) : 0;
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
    if (!jet.visible || tete < 1) return;
    const v = vitesseJet(), force = Math.min(1, Math.max(0, (retour - 0.15) / 0.6));
    // gouttes qui se détachent du bas du jet, là où il se déchire (elles gardent la vitesse de l'eau)
    embruns += dt * 26 * force;
    while (embruns >= 1) {
      embruns -= 1;
      const t = tChute * (0.55 + 0.4 * Math.random());
      _p.set(xCollet + 0.006 - v * t, yLevre - 4.905 * t * t, collet.z + (Math.random() - 0.5) * 0.03).applyMatrix4(M);
      fx.emettre('eau', 1, _p, vMonde(_v.set(-v, -9.81 * t, 0), M), 0.12);
    }
    // éclaboussures en couronne là où le jet frappe le sol : beaucoup de petites gouttes, basses et rapides
    eclats += dt * 55 * force;
    while (eclats >= 1) {
      eclats -= 1;
      const a = Math.random() * Math.PI * 2, vr = 0.25 + Math.random() * 0.55;
      _p.set(xCollet + 0.006 - v * tChute + Math.cos(a) * 0.02, solJet + 0.02, collet.z + Math.sin(a) * 0.02).applyMatrix4(M);
      fx.emettre(Math.random() < 0.3 ? 'boue' : 'eau', 1, _p, vMonde(_v.set(Math.cos(a) * vr - 0.1, 0.35 + Math.random() * 0.75, Math.sin(a) * vr), M), 0.06);
    }
  }

  return { poser, effets, objets: [bouche, coll, jet, impact, face, plancher], get retour() { return retour; } };
}
