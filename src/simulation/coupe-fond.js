// Coupe du trou (coupe.js) : la paroi du trou et le fond du trou autour de la souche (saignée de la couronne, kerf).
//
// creerFond(ctx) rend { matParoi, groupe, dessiner(tex), maj(etat), liberer() } :
//  - matParoi : matière de toute la paroi du trou, du collet au fond (le demi-tube est posé par coupe.js, qui lui donne
//    aussi son plan de coupe au collet) ; BackSide, transparente (elle s'efface en vue « Pièces »), relief du creux ;
//  - groupe : pièces du fond du trou (fond de la saignée ; dépôt de boue si DEPOT_BOUE), posé par coupe.js dans le
//    groupe de la souche (caché en vue « Pièces ») ;
//  - dessiner(tex) : textures du roc (coupe-roc.js) et rainures, une seule fois, à la première ouverture ;
//  - maj(etat) : à chaque image (état de la coupe, coupe.js accroche A12).
//
// La paroi est du roc foré : le même granite que le roc coupé, sombre (le carottier l'ombre) mais jamais noir, mouillé
// (satiné, il prend les reflets : sa courbure se lit), avec les fines traces circulaires laissées par la couronne et
// l'alésoir (relief seul, fixes sur le roc : elles défilent avec lui).
import * as THREE from 'three';
import { TUILE, ombreDuVoile, reliefDuVoile } from './coupe-roc.js';
import { COULEURS_EAU } from './eau-forage.js';

// Dépôt de boue de roc (sludge) au fond du trou, du côté bas, quand la pompe est arrêtée ; l'eau l'emporte quand elle
// repart. Éteint tant que François ne l'a pas vu et validé.
export const DEPOT_BOUE = false;

// Réglages de la paroi (valeurs non validées, réglées à l'œil sur les captures)
const PAROI = {
  plancher: 0.34, // occlusion du creux au plus sombre (0,22 pour les tubes, relief-coupe.js)
  rugosite: 0.6, // roc mouillé : satiné
  couleur: 0x6f6964, // teinte sous le granite (0xa39b94 sur l'ancien roc ; un peu plus sombre sur le granite neuf : le creux se détache des faces coupées, la souche se lit ; le granite se devine dans l'ombre)
  lueur: 0.14, // part du granite rendue sans lumière (emissive × carte) : jamais de noir pur au fond du creux
  raies: 1.6, // force des traces circulaires, relative au relief du grain
  pasRaies: 0.25, // longueur de trou couverte par une tuile de rainures (m, vraie longueur ; ajustée pour tomber juste sur TUILE)
  // saignée de la couronne (kerf) : la paroi s'assombrit sur les derniers centimètres avant le fond du trou (fente
  // étroite et profonde entre la souche et la paroi, que la couronne vient de quitter) : vue de face, elle se lit comme un
  // creux de chaque côté de la souche, et non comme la tranche du roc. Pendant le forage, la couronne la cache.
  fondSombre: 0.16, // clarté gardée contre le fond du trou
  fondLong: 0.05, // longueur de l'assombrissement (m, le long du trou)
};

export function creerFond(ctx) {
  const { R, relief, creuxParoi, toile, alea, AGRANDI } = ctx;
  const basse = ctx.basse ?? ctx.qualite?.niveau === 'basse';

  // Rainures laissées par les diamants : traits fins tirés au hasard (reproductible), dessinés à la première ouverture.
  // Une seule texture pour le fond de la saignée (rainures concentriques) et la paroi (traces circulaires).
  const uRaies = { value: null };
  const repRaies = Math.max(1, Math.round(TUILE / PAROI.pasRaies)); // tuiles de rainures par tuile de granite (entier : sans couture au défilement)
  const uRepRaies = { value: repRaies };
  const uForceRaies = { value: PAROI.raies };

  const matParoi = new THREE.MeshStandardMaterial({
    roughness: PAROI.rugosite, color: PAROI.couleur, bumpScale: 1.2, side: THREE.BackSide, transparent: true,
    emissive: new THREE.Color(PAROI.lueur, PAROI.lueur * 0.96, PAROI.lueur * 0.92),
  });
  // traces circulaires : ajoutées au relief du granite dans le programme (même coordonnées que le relief, donc même
  // défilement ; u : le long du trou, en tuiles de granite), filtrées par les mip-maps (pas de scintillement de loin)
  matParoi.onBeforeCompile = (sh) => {
    // position le long du trou dans le demi-tube de la paroi (x local : 0 au fond du trou ; coupe.js, demiTube(…, XG, 0))
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vXFond;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vXFond = position.x;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vXFond;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { // saignée : la paroi s'assombrit contre le fond du trou (diffus et lueur)
    float kFond = mix(${PAROI.fondSombre.toFixed(3)}, 1.0, smoothstep(0.0, ${PAROI.fondLong.toFixed(4)}, -vXFond));
    diffuseColor.rgb *= kFond;
    totalEmissiveRadiance *= kFond;
  }`);
    // (voile, Transparent : ni relief ni ombre fine, coupe-roc.js)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', reliefDuVoile).replace('#include <shadowmap_pars_fragment>', ombreDuVoile.pars).replace('#include <lights_fragment_begin>', ombreDuVoile.lampes);
    sh.uniforms.tRaies = uRaies;
    sh.uniforms.uRepRaies = uRepRaies;
    sh.uniforms.uForceRaies = uForceRaies;
    sh.fragmentShader = sh.fragmentShader.replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment
      .replaceAll('texture2D( bumpMap,', 'hParoi(')
      .replace('vec2 dHdxy_fwd', `uniform sampler2D tRaies;
uniform float uRepRaies;
uniform float uForceRaies;
// relief de la paroi : grain du granite et traces circulaires (constantes autour du trou : seule la position le long du
// trou compte)
vec4 hParoi(vec2 st) {
  vec2 grain = fwidth(st) * vec2(textureSize(bumpMap, 0)); // mailles du relief par pixel : de loin, il ferait un moiré
  return vec4(texture2D(bumpMap, st).x + uForceRaies * (texture2D(tRaies, vec2(st.x * uRepRaies, 0.5)).x - 0.5)) * (1.0 - smoothstep(1.2, 3.0, max(grain.x, grain.y)));
}
vec2 dHdxy_fwd`));
  };
  matParoi.customProgramCacheKey = () => 'paroi-raies-saignee-loin-voile';
  relief.preparer(matParoi, creuxParoi, { toujours: true, plancher: PAROI.plancher });

  // fond de la saignée : rainures concentriques (relief, 2e jeu de coordonnées) sur le granite ; opaque (le groupe de la
  // souche est caché, jamais effacé)
  const matSaignee = new THREE.MeshStandardMaterial({ color: 0x9c9690, roughness: PAROI.rugosite, bumpScale: 3, transparent: true });
  // (vue de biais ou de loin, une rainure fait moins d'un pixel : leur relief s'efface, sinon il faisait un moiré et un bord en dents)
  matSaignee.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment
      .replaceAll('texture2D( bumpMap,', 'hSaignee(')
      .replace('vec2 dHdxy_fwd', `vec4 hSaignee(vec2 st) {
  float g = fwidth(st.x) * float(textureSize(bumpMap, 0).x); // mailles de rainures par pixel
  return texture2D(bumpMap, st) * (1.0 - smoothstep(0.4, 1.3, g));
}
vec2 dHdxy_fwd`));
  };
  matSaignee.customProgramCacheKey = () => 'saignee-loin';

  /** Fond de la saignée (moitié z ≤ 0, plan x = 0, du flanc de la souche à la paroi) : roc et rainures concentriques
   *  (relief en 2e jeu de coordonnées : uv1, du centre au bord). */
  function creerFondSaignee() {
    const g = new THREE.RingGeometry(R.carotte, R.trou * 1.012, 56, 3, Math.PI / 2, Math.PI); // (un peu plus large que le trou : pas de jour entre la paroi et lui)
    // anneau dans (x, y) ; rotateY(π/2) : (x, y, z) → (z, y, −x) : face vers −X, moitié x < 0 de l'anneau en z > 0 → miroir
    g.rotateY(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv, uv1 = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i);
      uv.setXY(i, y / TUILE, z / TUILE);
      uv1[2 * i] = Math.hypot(y, z) / R.trou; uv1[2 * i + 1] = 0.5;
    }
    g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    g.translate(0.0003, 0, 0); // (juste après le bout de la paroi : avant, la paroi, noire là, dépassait en pointillé)
    const m = new THREE.Mesh(g, matSaignee);
    // la moitié gardée doit être derrière le plan de coupe (z ≤ 0) et regarder le collet (−X)
    if (g.boundingBox == null) g.computeBoundingBox();
    if (g.boundingBox.max.z > 1e-4) m.scale.z = -1;
    return m;
  }
  // Fond du trou autour de la souche (saignée de la couronne, kerf) : roc frotté par les diamants, en fines rainures
  // concentriques ; visible quand les tiges montent et qu'on tourne la vue.
  const groupe = new THREE.Group();
  const fondSaignee = creerFondSaignee();
  fondSaignee.userData.pasVise = true; // (vu de dos, il ne se dessine pas : dans la bit vue de face, il cachait la moitié droite aux noms)
  groupe.add(fondSaignee);

  // ----- dépôt de boue de roc (option DEPOT_BOUE) : couche mince couchée sur la paroi, du côté bas (y < 0 : le trou
  // est presque à plat, la boue retombe sur son flanc bas), plus épaisse contre le fond du trou, entre la face de la
  // couronne levée et le fond. Forme unitaire (x de −1 à 0, hauteur de 0 à 1), mise à la longueur et à l'épaisseur du
  // moment par sa mise à l'échelle.
  const EP_BOUE = 0.006 * AGRANDI; // épaisseur contre le fond : 6 mm vrais, × AGRANDI en travers (valeur non validée)
  let boue = null, matBoue = null, qBoue = 0;
  if (DEPOT_BOUE) {
    const NX = 14, NZ = 10, hasard = alea(4);
    // largeur de la couche (demi-corde de la paroi à son épaisseur), à sa plus grande épaisseur : la forme mise à
    // l'échelle en hauteur reste dans la paroi (ce qui dépasse est caché derrière elle)
    const larg = (h) => Math.sqrt(Math.max(0, R.trou * R.trou - (R.trou - h) * (R.trou - h)));
    const prof = (s) => 0.2 + 0.8 * (1 - s) * (1 - s); // épaisseur relative : 1 contre le fond (s = 0), 0,2 sous la couronne (s = 1)
    const pos = [], idx = [];
    // dessus de la couche (z de −largeur à 0), un peu ondulé
    for (let i = 0; i <= NX; i++) {
      const s = i / NX, h = prof(s);
      for (let j = 0; j <= NZ; j++) {
        const t = j / NZ, w = larg(EP_BOUE * h) / EP_BOUE; // (en unités d'épaisseur : y et z mis à l'échelle ensemble ci-dessous)
        const bosse = i > 0 && i < NX && j < NZ ? (hasard() - 0.5) * 0.12 : 0;
        // vers la paroi (t → 1), la couche s'amincit (bord en ménisque)
        pos.push(-s, h * (1 - 0.85 * t * t) + bosse * h, -t * w);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const a = i * (NZ + 1) + j, b = a + NZ + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    // face coupée (plan z = 0) : de la paroi (hauteur 0) au dessus de la couche
    const o = pos.length / 3;
    for (let i = 0; i <= NX; i++) { const s = i / NX; pos.push(-s, 0, 0, -s, pos[(i * (NZ + 1)) * 3 + 1], 0); }
    for (let i = 0; i < NX; i++) { const a = o + 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    // orientation : dessus vers +Y, face coupée vers +Z (vers la caméra)
    g.computeVertexNormals();
    // teinte de la boue de l'eau de forage (eau-forage.js), assombrie : couche épaisse et mouillée, vue dans l'ombre du
    // trou (valeur non validée)
    const c = COULEURS_EAU.boue.clone().multiplyScalar(0.62);
    matBoue = new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0 }); // boue mouillée : satinée
    boue = new THREE.Mesh(g, matBoue);
    boue.position.y = -R.trou + 0.0005;
    boue.visible = false;
    groupe.add(boue);
  }

  function dessiner(tex) {
    // rainures : traits verticaux (u : du centre au bord dans la saignée, le long du trou sur la paroi)
    const n = basse ? 256 : 512;
    const raies = toile(n, 8, (x, l, h) => {
      x.fillStyle = '#808080'; x.fillRect(0, 0, l, h);
      const hasard = alea(2);
      for (let i = 0; i < 70 * (l / 256); i++) { const v = hasard() < 0.5 ? 40 : 200; x.fillStyle = `rgba(${v},${v},${v},${0.25 + hasard() * 0.5})`; x.fillRect(hasard() * l, 0, (1 + hasard() * 2.5) * (l / 256), h); }
    });
    raies.colorSpace = THREE.NoColorSpace;
    uRaies.value = raies;
    // paroi : le granite qui défile avec le roc (tex.carte, tex.relief : mêmes textures, même décalage)
    matParoi.map = tex.carte; matParoi.emissiveMap = tex.carte; matParoi.bumpMap = tex.relief; matParoi.needsUpdate = true;
    // fond de la saignée : fixe au fond du trou (copies qui ne défilent pas ; l'image reste partagée)
    const carte = tex.carte.clone(), rel = raies.clone();
    carte.offset.set(0, 0); carte.repeat.set(1, 1);
    rel.channel = 1;
    matSaignee.map = carte; matSaignee.bumpMap = rel; matSaignee.needsUpdate = true;
  }

  function maj(etat) {
    if (!boue) return;
    // la pompe arrêtée, la boue retombe (séquence : de la fin du forage jusqu'au pompage du tube vide ; direct : selon
    // le débit, en quelques secondes) ; elle repart d'un coup quand l'eau revient (valeurs non validées)
    const k = etat.k;
    let cible;
    if (k != null) {
      cible = THREE.MathUtils.smoothstep(k, 0.004, 0.04) * (1 - THREE.MathUtils.smoothstep(k, 0.68, 0.74));
      qBoue = cible;
    } else {
      cible = etat.debit < 0.02 ? 1 : 0;
      const tau = cible > qBoue ? 6 : 0.8; // dépôt lent, chasse rapide (s)
      qBoue += (cible - qBoue) * (1 - Math.exp(-Math.max(0, etat.dtReel || etat.dt || 0) / tau));
    }
    // entre la face de la couronne et le fond (un peu sous la couronne : son bord touche presque la paroi)
    const L = Math.min(0.06, Math.max(0, -etat.xCarottier) + 0.008);
    boue.visible = qBoue > 0.01 && L > 0.009;
    if (!boue.visible) return;
    boue.scale.set(L, EP_BOUE * qBoue, EP_BOUE);
  }
  function liberer() {
    fondSaignee.geometry.dispose();
    for (const t of [uRaies.value, matSaignee.map, matSaignee.bumpMap]) t?.dispose();
    matParoi.dispose(); matSaignee.dispose();
    if (boue) { boue.geometry.dispose(); matBoue.dispose(); }
  }
  return { matParoi, groupe, dessiner, maj, liberer };
}
