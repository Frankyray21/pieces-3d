// Poussière et projections au collet du trou en cours, pendant que l'air de forage souffle dans le trou.
//
// Manuel : le forage dégage des poussières (p. 77, 2.8.2) ; l'eau injectée, de 8 à 20 l/min, humidifie les déblais et
// les chasse du trou (p. 186) ; l'injection d'eau réduit les poussières dans l'air (p. 215, 5.8.1) ; il faut assez
// d'eau pour réduire le plus possible la poussière (p. 217). Donc :
//   - air seul : nuage de poussière grise qui monte et dérive, plus faible sans percussion (soufflage du trou) ;
//   - eau en marche : poussière rabattue (jusqu'à 90 % de moins au débit de 8 l/min et plus), gouttes et boue projetées
//     près du collet, qui retombent ;
//   - air coupé : plus rien n'est émis, les particules en vol finissent leur vie (rien ne disparaît d'un coup).
//
// Un seul THREE.Points créé au chargement et jamais retiré (le nombre d'objets ne change pas) ; sprite rond dessiné
// sur un canevas (aucun fichier à mettre en cache pour le hors-ligne). Une particule inactive a une taille nulle.
// maj(dt, état) renvoie vrai tant qu'une particule vit : le rendu à la demande dessine alors l'image suivante ; rien
// n'est demandé quand rien n'est émis. Débits et vitesses estimés (le manuel n'en donne pas).
import * as THREE from 'three';

const POUSSIERE = { debit: 110, vie: [2.2, 3.6], taille: [0.10, 0.45], couleur: new THREE.Color(0x9c958b), alpha: 0.18 };
const GOUTTES = { debit: 90, vie: [0.5, 1.1], taille: [0.012, 0.03], couleur: new THREE.Color(0x4a4239), alpha: 0.9 };
const TAILLE_MAX_PX = 96;

function sprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * scene : où poser le nuage ; n : nombre de particules (600 au niveau haut, 200 aux niveaux moyen et bas) ;
 * hSol(x, z) : hauteur du sol (les gouttes s'y arrêtent).
 */
export function creerEffets({ scene, n = 600, hSol = () => 0 }) {
  const pos = new Float32Array(n * 3), taille = new Float32Array(n), teinte = new Float32Array(n * 4);
  const vit = new Float32Array(n * 3), age = new Float32Array(n), vie = new Float32Array(n), t0 = new Float32Array(n);
  const sorte = new Uint8Array(n);   // 0 libre, 1 poussière, 2 goutte
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('taille', new THREE.BufferAttribute(taille, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('teinte', new THREE.BufferAttribute(teinte, 4).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { carte: { value: null }, echelle: { value: 400 }, tMax: { value: TAILLE_MAX_PX }, ...THREE.UniformsLib.fog },
    vertexShader: `
      attribute float taille; attribute vec4 teinte; varying vec4 vT;
      uniform float echelle, tMax;
      #include <fog_pars_vertex>
      void main() {
        vT = teinte;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = taille > 0.0 ? min(tMax, taille * echelle / max(0.05, -mvPosition.z)) : 0.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D carte; varying vec4 vT;
      #include <fog_pars_fragment>
      void main() {
        float a = texture2D(carte, gl_PointCoord).a * vT.a;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vT.rgb, a);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'poussière et projections';
  points.frustumCulled = false;
  points.renderOrder = 2;
  scene.add(points);
  let carte = null;
  let vivantes = 0, reste = { 1: 0, 2: 0 }, temps = 0, libre = 0;
  const alea = (a, b) => a + Math.random() * (b - a);

  function naitre(k, x, y, z) {
    for (let j = 0; j < n; j++) {
      const i = (libre + j) % n;
      if (sorte[i]) continue;
      libre = (i + 1) % n;
      sorte[i] = k; age[i] = 0; t0[i] = temps;
      const P = k === 1 ? POUSSIERE : GOUTTES;
      vie[i] = alea(...P.vie);
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.08;
      pos[i * 3] = x + Math.cos(a) * r; pos[i * 3 + 1] = y + 0.02; pos[i * 3 + 2] = z + Math.sin(a) * r;
      if (k === 1) { vit[i * 3] = Math.cos(a) * alea(0.1, 0.5); vit[i * 3 + 1] = alea(0.6, 1.4); vit[i * 3 + 2] = Math.sin(a) * alea(0.1, 0.5); }
      else { const h = alea(0.6, 1.8); vit[i * 3] = Math.cos(a) * h; vit[i * 3 + 1] = alea(0.8, 2.0); vit[i * 3 + 2] = Math.sin(a) * h; }
      const c = P.couleur;
      teinte.set([c.r, c.g, c.b, 0], i * 4);
      vivantes++;
      return;
    }
  }

  return {
    points,
    /**
     * e : { air (air de forage ou de collier, compresseur en marche, pas d'arrêt d'urgence), percussion, kEau (0 à 1 :
     * débit d'eau rapporté à 8 l/min), trou ({ x, y, z } du collet ou null), debris (0 à 1 : part des débris qui
     * sortent encore d'un trou qui se bloque, p. 241) }. Renvoie vrai si l'image a changé.
     */
    maj(dt, e) {
      if (!dt) return false;
      temps += dt;
      if (e.air && e.trou) {
        if (!carte && typeof document !== 'undefined') { carte = sprite(); mat.uniforms.carte.value = carte; }
        const sort = e.debris ?? 1;
        const kP = sort * (e.percussion ? 1 : 0.3) * (1 - 0.9 * e.kEau);
        const kG = sort * e.kEau * (e.percussion ? 1 : 0.5);
        reste[1] += POUSSIERE.debit * kP * dt;
        reste[2] += GOUTTES.debit * kG * dt;
        for (const k of [1, 2]) while (reste[k] >= 1) { reste[k] -= 1; naitre(k, e.trou.x, e.trou.y, e.trou.z); }
      } else reste = { 1: 0, 2: 0 };
      if (!vivantes) return false;
      vivantes = 0;
      for (let i = 0; i < n; i++) {
        if (!sorte[i]) continue;
        age[i] += dt;
        const u = age[i] / vie[i];
        const j = i * 3;
        if (sorte[i] === 1) {
          // poussière : freinée par l'air, monte en ralentissant, dérive, grossit et s'éclaircit
          const f = Math.exp(-1.2 * dt);
          vit[j] *= f; vit[j + 2] *= f; vit[j + 1] = vit[j + 1] * f + 0.05 * dt;
          vit[j] += 0.08 * dt;   // dérive estimée de la ventilation le long de la galerie
        } else {
          vit[j + 1] -= 9.81 * dt;   // gouttes : chute libre
        }
        pos[j] += vit[j] * dt; pos[j + 1] += vit[j + 1] * dt; pos[j + 2] += vit[j + 2] * dt;
        const sol = sorte[i] === 2 ? hSol(pos[j], pos[j + 2]) : -Infinity;
        if (u >= 1 || pos[j + 1] < sol) { sorte[i] = 0; taille[i] = 0; teinte[i * 4 + 3] = 0; continue; }
        const P = sorte[i] === 1 ? POUSSIERE : GOUTTES;
        taille[i] = P.taille[0] + (P.taille[1] - P.taille[0]) * (sorte[i] === 1 ? Math.sqrt(u) : 0.5);
        // fondu d'entrée et de sortie
        teinte[i * 4 + 3] = P.alpha * Math.min(1, u * 6) * (1 - u * u);
        vivantes++;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.taille.needsUpdate = true;
      geo.attributes.teinte.needsUpdate = true;
      return true;
    },
    /** Échelle des points : hauteur du canevas en pixels / (2 tan(fov/2)). */
    taille(hPx, fov) { mat.uniforms.echelle.value = hPx / (2 * Math.tan((fov * Math.PI) / 360)); },
    vivantes: () => vivantes,
    /** Particules vivantes par sorte (essais) : { poussiere, gouttes }. */
    compte() { let p = 0, g = 0; for (let i = 0; i < n; i++) { if (sorte[i] === 1) p++; else if (sorte[i] === 2) g++; } return { poussiere: p, gouttes: g }; },
  };
}
