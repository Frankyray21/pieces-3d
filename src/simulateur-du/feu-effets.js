// Feu sur la foreuse, à l'image (scénario « La foreuse prend feu ») : fumée d'abord, puis flammes au bord droit du capot,
// poudre des six buses du système extincteur, jet de l'extincteur portatif, fumée qui traîne une fois le feu éteint. L'état
// du feu vient de feu.js ; ici, rien n'est noté.
//
// Tout est créé une fois au chargement et jamais retiré. Rien ne paraît ni ne disparaît d'un coup : le feu grandit et
// baisse, chaque bouffée naît et se dissipe. Aucune lumière n'est ajoutée (leur nombre ne change jamais, feux.js) : la lueur
// éclaircit ce qui est autour du foyer. La machine n'est pas marquée par le feu. maj() renvoie vrai tant que l'image change
// (rendu à la demande). Vitesses, tailles et débits : estimés, le manuel n'en donne pas.
import * as THREE from 'three';

/** Foyer (repère machine, m) : bord droit du dessus du capot, vu du poste, du recul et de l'endroit d'où l'on surveille. */
export const FOYER = new THREE.Vector3(-2.1, 1.94, 0.74);
// Buses du système extincteur (P016) : place et sens du jet, repère machine
const BUSES = [[-2.3, 1.85, 0.1, 0, -1, 0], [-2.36, 1.84, 0.5, 0, 0, -1], [-3.06, 1.86, 0.4, -1, 0, 0], [-1.2, 1.0, -0.1, 0, -1, 0], [0.82, 1.13, -0.42, 0, -1, 0], [1.0, 1.13, -0.37, 0, 0, 1]];
// Langues de feu : écart au foyer (x, z), largeur et hauteur à pleine force (m)
const LANGUES = [[0, 0, 1.25, 1.75], [-0.38, -0.12, 1, 1.25], [0.38, -0.1, 0.95, 1.15], [-0.18, 0.16, 0.8, 0.85], [0.2, 0.14, 0.75, 0.75], [0.02, -0.2, 1.1, 1.45]];
const FUMEE = { vie: [4.5, 7], taille: [0.28, 1.5], alpha: 0.3 }, POUDRE = { vie: [3.5, 7], taille: [0.12, 1.35], alpha: 0.34 }, JET = { vie: [0.9, 1.7], taille: [0.05, 0.75], alpha: 0.42 };
const NOIRE = [0.045, 0.04, 0.037], GRISE = [0.17, 0.16, 0.15], BLANCHE = [0.62, 0.59, 0.5];

const BRUIT = `
  float hasard(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hasard(i), hasard(i + vec2(1.0, 0.0)), f.x), mix(hasard(i + vec2(0.0, 1.0)), hasard(i + vec2(1.0, 1.0)), f.x), f.y); }
  float nuage(vec2 p) { return 0.5 * bruit(p) + 0.3 * bruit(p * 2.1 + 7.3) + 0.2 * bruit(p * 4.3 + 2.9); }`;

/** Bouffée : disque flou aux bords irréguliers, sur un canevas (aucun fichier à mettre en cache pour le hors-ligne). */
function bouffee() {
  const c = document.createElement('canvas'), N = 128;
  c.width = c.height = N;
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = i < 6 ? 8 : 14 + (i % 5) * 4, x = N / 2 + Math.cos(a) * r, y = N / 2 + Math.sin(a) * r, R = 20 + (i * 7) % 13;
    const d = g.createRadialGradient(x, y, 0, x, y, R);
    d.addColorStop(0, 'rgba(255,255,255,0.16)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d; g.fillRect(0, 0, N, N);
  }
  return new THREE.CanvasTexture(c);
}

/** Panneaux tournés vers la caméra : places [x, y, z, largeur, hauteur, phase, bas (0 : posé sur sa place ; -1 : centré)]. */
function panneaux(places) {
  const geo = new THREE.BufferGeometry(), P = [], F = [], C = [], I = [];
  places.forEach(([x, y, z, l, h, ph, y0], i) => {
    for (const [cx, cy] of [[-1, y0], [1, y0], [1, 1], [-1, 1]]) { P.push(x, y, z); F.push(l, h, ph); C.push(cx, cy); }
    I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('forme', new THREE.Float32BufferAttribute(F, 3));
  geo.setAttribute('coin', new THREE.Float32BufferAttribute(C, 2));
  geo.setIndex(I);
  return geo;
}

/**
 * machine : racine de la foreuse ; hToit(x, z) : hauteur du toit ; leger : moins de bouffées (téléphone et tablette).
 */
export function creerFlammes({ scene, machine, hToit = () => 4, leger = false }) {
  // ---------------------------------------------------------------- flammes et lueur
  const U = { temps: { value: 0 }, force: { value: 0 }, foyer: { value: FOYER }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) };
  const autour = [FOYER.x, FOYER.y + 0.45, FOYER.z];
  // les langues de feu, et un voile chaud autour (phase négative)
  const flammes = new THREE.Mesh(panneaux([[...autour, 6.2, 2.6, -1, -1], ...LANGUES.map(([x, z, l, h], i) => [FOYER.x + x, FOYER.y, FOYER.z + z, l, h, i * 3.7, 0])]), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      attribute vec3 forme; attribute vec2 coin; varying vec2 vC; varying float vPh;
      uniform float force; uniform vec3 foyer;
      #include <fog_pars_vertex>
      void main() {
        vC = coin; vPh = forme.z;
        vec4 mvPosition = modelViewMatrix * vec4(foyer + (position - foyer) * (0.5 + 0.5 * force), 1.0);
        vec3 haut = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), droite = normalize(cross(haut, normalize(-mvPosition.xyz)));
        mvPosition.xyz += droite * coin.x * forme.x * 0.5 * (0.45 + 0.55 * force) + haut * coin.y * forme.y * force;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec2 vC; varying float vPh; uniform float temps, force;
      #include <fog_pars_fragment>
      ${BRUIT}
      void main() {
        float t = temps * 1.25, x = vC.x, y = vC.y, a;
        vec3 c;
        if (vPh < 0.0) { a = max(0.0, 1.0 - length(vC)); c = vec3(0.0105, 0.003, 0.0006); a *= a; }
        else {
          // la flamme ondule de plus en plus vers le haut, s'y déchire et s'y éteint
          float n = nuage(vec2(x * 1.2 + vPh, y * 1.7 - t * 1.4)), f = nuage(vec2(x * 2.7 - vPh * 2.0, y * 2.5 - t * 2.2 + vPh));
          float coeur = clamp(1.0 - abs(x + ((n - 0.5) * 1.6 + (f - 0.5) * 0.6) * y) / mix(0.92, 0.16, pow(y, 0.7)), 0.0, 1.0);
          float d = coeur * (1.3 - 1.05 * y) + (f - 0.52) * (0.25 + 1.3 * y) * min(1.0, coeur * 4.0);
          d = clamp(d * (1.0 - smoothstep(0.62, 1.0, y) * (0.55 + 0.45 * f)) - smoothstep(0.86, 1.0, y), 0.0, 1.0) * smoothstep(-0.02, 0.14, y);
          c = mix(mix(vec3(0.5, 0.035, 0.002), vec3(1.0, 0.17, 0.012), smoothstep(0.12, 0.42, d)), vec3(1.0, 0.42, 0.06), smoothstep(0.45, 1.0, d));
          a = 0.68 * smoothstep(0.12, 0.5, d);
        }
        a *= min(1.0, force * 5.0);
        #if defined(USE_FOG) && defined(FOG_EXP2)
          a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #endif
        if (a < 0.004) discard;
        gl_FragColor = vec4(c * a, 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, fog: true,
  }));
  // Lueur : multiplie ce qui est déjà à l'image autour du foyer (tôle, paroi, toit), comme le ferait une lumière chaude
  const lueur = new THREE.Mesh(panneaux([[...autour, 3.1, 2.6, 0, -1]]), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      attribute vec3 forme; attribute vec2 coin; varying vec2 vC; uniform float force;
      void main() {
        vC = coin;
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        float L = length(p.xyz);
        p.xyz *= max(0.5, L - 1.0) / L;
        p.xy += coin * forme.xy * (0.5 + 0.5 * force);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 vC; uniform float temps, force;
      ${BRUIT}
      void main() {
        float a = max(0.0, 1.0 - length(vC));
        a *= a * min(1.0, force * 2.6) * (0.78 + 0.44 * bruit(vec2(temps * 5.0, 3.0)));
        gl_FragColor = vec4(vec3(1.0, 0.5, 0.17) * a, 0.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
  }));
  const groupe = new THREE.Group();
  groupe.name = 'feu';
  groupe.matrixAutoUpdate = false;
  groupe.add(lueur, flammes);
  lueur.renderOrder = 1; flammes.renderOrder = 4;
  for (const o of [lueur, flammes]) { o.frustumCulled = false; o.visible = false; }

  // ---------------------------------------------------------------- bouffées : fumée, poudre, jet
  const n = leger ? 170 : 380, pos = new Float32Array(n * 3), taille = new Float32Array(n), teinte = new Float32Array(n * 4), tour = new Float32Array(n);
  const P = Array.from({ length: n }, () => null);   // { s (sorte), v, age, vie, a, b (teintes), k (grosseur) }
  const geo = new THREE.BufferGeometry();
  for (const [nom, x, k] of [['position', pos, 3], ['taille', taille, 1], ['teinte', teinte, 4], ['tour', tour, 1]]) geo.setAttribute(nom, new THREE.BufferAttribute(x, k).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { carte: { value: null }, echelle: { value: 400 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
    vertexShader: `
      attribute float taille, tour; attribute vec4 teinte; varying vec4 vT; varying vec2 vR; uniform float echelle;
      #include <fog_pars_vertex>
      void main() {
        vT = teinte; vR = vec2(cos(tour), sin(tour));
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float d = max(0.05, -mvPosition.z);
        // tout près de l'œil, la bouffée s'efface au lieu de couvrir l'écran
        vT.a *= smoothstep(0.5, 1.8, d);
        gl_PointSize = taille > 0.0 ? min(${leger ? '180.0' : '300.0'}, taille * echelle / d) : 0.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D carte; varying vec4 vT; varying vec2 vR;
      #include <fog_pars_fragment>
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float a = texture2D(carte, mat2(vR.x, vR.y, -vR.y, vR.x) * q + 0.5).a * smoothstep(0.5, 0.36, length(q)) * vT.a;
        if (a < 0.006) discard;
        gl_FragColor = vec4(vT.rgb, a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'fumée et poudre';
  points.frustumCulled = false; points.visible = false;
  points.renderOrder = 3;
  scene.add(groupe, points);

  const alea = (a, b) => a + Math.random() * (b - a), W = new THREE.Vector3(), D = new THREE.Vector3();
  let vivantes = 0, libre = 0, vue = 0, calme = 99;   // calme : secondes depuis la dernière flamme
  const reste = { fumee: 0, poudre: 0, jet: 0 };
  function naitre(s, p, v, a, b, k = 1) {
    for (let j = 0; j < n; j++) {
      const i = (libre + j) % n;
      if (P[i]) continue;
      libre = (i + 1) % n;
      P[i] = { s, v: [v.x, v.y, v.z], age: 0, vie: alea(...s.vie), a, b, k, r: alea(-0.5, 0.5) };
      pos.set([p.x, p.y, p.z], i * 3); tour[i] = alea(0, 6.28); taille[i] = 0; teinte[i * 4 + 3] = 0;
      vivantes++;
      return;
    }
  }
  /** Bouffées à émettre à ce pas pour un débit par seconde. */
  const combien = (quoi, debit, dt) => { reste[quoi] += debit * dt * (leger ? 0.45 : 1); const m = Math.floor(reste[quoi]); reste[quoi] -= m; return m; };

  function avancer(dt) {
    vivantes = 0;
    for (let i = 0; i < n; i++) {
      const q = P[i], j = i * 3;
      if (!q) continue;
      const u = (q.age += dt) / q.vie;
      if (u >= 1) { P[i] = null; taille[i] = 0; teinte[i * 4 + 3] = 0; continue; }
      const { v, s } = q, f = Math.exp(-(s === FUMEE ? 0.45 : s === JET ? 1.6 : 1.9) * dt), g = (s.taille[0] + (s.taille[1] - s.taille[0]) * Math.sqrt(u)) * q.k;
      v[0] *= f; v[2] *= f;
      if (s === FUMEE) v[1] = Math.max(0.12, v[1] * f + 0.3 * dt); else v[1] = v[1] * f - (s === JET ? 0.6 : 0.1) * dt;
      // sous le toit, la fumée s'étale le long de la galerie, puis suit l'aérage (dérive estimée)
      const libreH = hToit(pos[j], pos[j + 2]) - g * 0.3 - pos[j + 1];
      if (libreH < 0.35) { const k = 1 - Math.max(0, libreH) / 0.35; v[0] += Math.sign(q.r) * k * 1.5 * dt; v[2] += q.r * k * dt; v[1] *= 1 - k; }
      v[0] += 0.05 * dt;
      pos[j] += v[0] * dt; pos[j + 1] += v[1] * dt; pos[j + 2] = Math.max(-2.5, Math.min(2.5, pos[j + 2] + v[2] * dt));
      tour[i] += q.r * dt; taille[i] = g;
      const w = Math.min(1, u * 1.8);
      for (let k = 0; k < 3; k++) teinte[i * 4 + k] = q.a[k] + (q.b[k] - q.a[k]) * w;
      teinte[i * 4 + 3] = s.alpha * Math.min(1, u * 9) * (1 - u) ** 1.2;
      vivantes++;
    }
    for (const k of ['position', 'taille', 'teinte', 'tour']) geo.attributes[k].needsUpdate = true;
  }

  return {
    objets: { flammes, lueur, points },
    /**
     * F : état du feu (feu.js), ou null ; jet : { de, vers } (monde), bout de l'extincteur et point visé, ou null.
     * Renvoie vrai si l'image a changé.
     */
    maj(dt, F, jet = null) {
      if (!dt) return false;
      const brule = !!F?.parti && F.force > 0;
      calme = brule ? 0 : calme + dt;
      const traine = F?.parti ? Math.max(0, 5 - calme * 0.3) : 0;   // le foyer éteint fume encore un moment
      if (!brule && !vivantes && vue < 0.004 && !traine && !(F?.decharge && !F.eteint)) return false;
      groupe.matrix.copy(machine.matrixWorld); groupe.matrixWorldNeedsUpdate = true;
      mat.uniforms.carte.value ??= bouffee();
      // la fumée paraît d'abord ; les flammes sortent ensuite, déjà assez hautes pour se voir du poste, et grandissent
      const age = F?.eteint ? F.ageFoyer : F?.age ?? 0, sort = Math.min(1, Math.max(0, (age - 0.7) / 1.6));
      vue += ((brule ? sort * (0.4 + 0.6 * F.force) : 0) - vue) * (1 - Math.exp(-3.5 * dt));
      U.temps.value += dt; U.force.value = vue;
      const monde = (x, y, z) => machine.localToWorld(W.set(x, y, z));
      // fumée noire du feu ; claire et rare une fois éteint
      for (let k = combien('fumee', brule && !F.decharge ? 9 + 17 * F.force : traine, dt); k > 0; k--) {
        naitre(FUMEE, monde(FOYER.x + alea(-0.45, 0.45), FOYER.y + 0.1 + vue * alea(0.1, 0.8), FOYER.z + alea(-0.2, 0.15)), D.set(alea(-0.15, 0.15), alea(0.9, 1.7), alea(-0.15, 0.1)), brule ? NOIRE : GRISE, GRISE, brule ? 0.75 + 0.5 * F.force : 0.6);
      }
      // poudre : chaque buse souffle dans son sens, le nuage déborde du capot
      if (F?.decharge && !F.eteint) {
        for (let k = combien('poudre', 62, dt); k > 0; k--) {
          const [x, y, z, ax, ay, az] = BUSES[Math.floor(Math.random() * BUSES.length)], h = Math.random() < 0.45;
          // (une partie sort par le dessus et le côté droit du capot, autour des flammes)
          if (h) naitre(POUDRE, monde(FOYER.x + alea(-0.8, 0.8), FOYER.y + 0.05, FOYER.z + alea(-0.6, 0.25)), D.set(alea(-0.7, 0.7), alea(0.5, 1.6), alea(-0.2, 1.1)), BLANCHE, BLANCHE);
          else naitre(POUDRE, monde(x, y, z), D.set(ax * 3 + alea(-0.9, 0.9), ay * 3 + alea(-0.2, 0.9), az * 3 + alea(-0.9, 0.9)), BLANCHE, BLANCHE);
        }
      }
      if (jet) {
        for (let k = combien('jet', 70, dt); k > 0; k--) {
          D.copy(jet.vers).sub(jet.de);
          const T = Math.max(0.35, D.length() / 8);   // le jet atteint la base des flammes, freiné par l'air
          D.multiplyScalar(1.6 / (1 - Math.exp(-1.6 * T))).add(W.set(alea(-0.5, 0.5), alea(-0.3, 0.5), alea(-0.5, 0.5)));
          naitre(JET, jet.de, D, BLANCHE, BLANCHE);
        }
      }
      avancer(dt);
      flammes.visible = lueur.visible = vue > 0.004;
      points.visible = vivantes > 0;
      return true;
    },
    /** Nouveau scénario : la scène repart sans feu ni fumée. */
    vider() {
      P.fill(null); taille.fill(0); vivantes = 0; vue = 0; calme = 99; U.force.value = 0;
      Object.assign(reste, { fumee: 0, poudre: 0, jet: 0 });
      geo.attributes.taille.needsUpdate = true;
      flammes.visible = lueur.visible = points.visible = false;
    },
    /** Échelle des bouffées : hauteur du canevas en pixels / (2 tan(fov/2)). */
    taille(hPx, fov) { mat.uniforms.echelle.value = hPx / (2 * Math.tan((fov * Math.PI) / 360)); },
    vivantes: () => vivantes,
    /** Grandeur des flammes à l'image, de 0 à 1 (essais). */
    flamme: () => vue,
  };
}
