// empreinte.js — ce que la foreuse et les objets posés occupent, lu sur la carte graphique.
//
// La simulation de lavage (lavage.js) et le boyau (boyau.js) doivent savoir où la machine touche le sol (roues, patins
// des stabilisateurs, pied du mât) et où son châssis passe au-dessus. Les maillages de la machine sont fusionnés et,
// aux niveaux de qualité moyen et bas, leurs sommets ont quitté la mémoire JS (fusion.js) : on ne peut plus les
// parcourir. On les dessine donc en profondeur, vus de dessous par une caméra orthographique, dans une petite image
// d'un pixel par case : chaque pixel donne la hauteur de la surface la plus basse au-dessus de cette case.
//
// Les objets pleins sont marqués dans des couches de rendu à part (COUCHE) : la caméra de mesure ne voit qu'eux. Les
// lampes sont visibles dans ces couches aussi (marquerLampes) : three.js garde ainsi le même jeu de lampes pour les
// rendus de mesure et pour l'image, et ne revérifie pas les programmes de tous les matériaux après chaque mesure.
import * as THREE from 'three';

export const COUCHE = {
  SOLIDE: 7,   // machine, train de tiges, accessoires, cônes : obstacles au sol et à la visée
  PAROI: 8,    // roc de la galerie : arrête le jet, ne compte pas comme obstacle au sol
  RELIEF: 9,   // couronnes de cuttings des trous déjà forés : relief fixe ajouté au sol dur
};

const MAT_PROF = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
const _coul = new THREE.Color(), _taille = new THREE.Vector2();

// profondeur 0..1 relue de ses 4 octets (packDepthToRGBA de three r169 : l'octet rouge est le plus significatif)
const profondeur = (o, q) => o[q] / 256 + o[q + 1] / 65536 + o[q + 2] / 16777216 + o[q + 3] / 4278190080;

/** Un maillage est-il plein (ni vitre, ni halo, ni gabarit invisible) ? */
function plein(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.layers.mask === 0) return false;
  for (const m of [].concat(o.material || [])) if (!m || m.visible === false || m.depthWrite === false || (m.transparent && m.opacity < 0.9)) return false;
  return true;
}

/** Marque les maillages pleins sous `racine` dans la couche donnée (en plus de la leur). Renvoie leur nombre. */
export function marquer(racine, couche = COUCHE.SOLIDE) {
  let n = 0;
  racine?.traverse?.((o) => { if (plein(o)) { o.layers.enable(couche); n++; } });
  return n;
}

/** Les lampes de la scène sont vues aussi par les caméras de mesure (voir l'en-tête). */
export function marquerLampes(scene) {
  scene.traverse((o) => { if (o.isLight) for (const c of Object.values(COUCHE)) o.layers.enable(c); });
}

// Rendu de mesure : profondeur seule, fond blanc (= rien), sans toucher aux ombres ni à l'état du rendu de l'image.
function rendre(renderer, scene, camera, cible) {
  const om = scene.overrideMaterial, fond = scene.background, nu = renderer.shadowMap.needsUpdate, rt = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  renderer.getClearColor(_coul);
  scene.overrideMaterial = MAT_PROF; scene.background = null; renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(cible); renderer.setClearColor(0xffffff, 1); renderer.clear();
  try { renderer.render(scene, camera); } finally {
    renderer.setRenderTarget(rt); renderer.setClearColor(_coul, alpha);
    scene.overrideMaterial = om; scene.background = fond; renderer.shadowMap.needsUpdate = nu;
  }
}

const cibleOctets = (l, h) => new THREE.WebGLRenderTarget(l, h, {
  type: THREE.UnsignedByteType, format: THREE.RGBAFormat, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false,
});

// Lecture sans bloquer l'image. three (r169) laisse son tampon de lecture lié pendant l'attente : une lecture immédiate
// (readRenderTargetPixels) faite entre-temps échouerait. On le délie donc aussitôt ; three le relie pour finir.
function lirePlusTard(renderer, cible, l, h, octets) {
  const p = renderer.readRenderTargetPixelsAsync(cible, 0, 0, l, h, octets);
  const gl = renderer.getContext();
  if (gl.PIXEL_PACK_BUFFER !== undefined) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  return p;
}

/**
 * Hauteurs lues sur une grille au sol. grille : { x0, z0, nx, nz, pas } (m, monde) ; la tranche de hauteurs yBas..yHaut
 * est seule regardée. deDessus : faux = la surface la plus BASSE de chaque case (vue de dessous : ce qui touche le sol,
 * le dessous du châssis) ; vrai = la plus HAUTE (vue de dessus : un relief posé). Rien dans la case : ±Infinity.
 */
export class Empreinte {
  constructor(renderer, scene, grille, { yBas = -1.2, yHaut = 2.4, deDessus = false, couche = COUCHE.SOLIDE } = {}) {
    Object.assign(this, { renderer, scene, grille, yBas, yHaut, deDessus });
    const { x0, z0, nx, nz, pas } = grille, L = nx * pas, P = nz * pas;
    this.cible = cibleOctets(nx, nz);
    const cam = this.camera = new THREE.OrthographicCamera(-L / 2, L / 2, P / 2, -P / 2, 0.01, yHaut - yBas + 0.01);
    // vue de dessous : l'image a +x à droite et +z en haut (rangée 0 = z0) ; vue de dessus : +z en bas
    cam.position.set(x0 + L / 2, deDessus ? yHaut + 0.01 : yBas - 0.01, z0 + P / 2);
    cam.rotation.x = deDessus ? -Math.PI / 2 : Math.PI / 2;
    cam.layers.set(couche);
    cam.updateMatrixWorld(true);
    this.octets = new Uint8Array(nx * nz * 4);
    this.h = new Float32Array(nx * nz).fill(deDessus ? -Infinity : Infinity);
    this.enLecture = false; this.lectures = 0;
  }

  _decode() {
    const { octets: o, h, yBas, yHaut, deDessus } = this, { nx, nz } = this.grille, E = yHaut - yBas;
    for (let r = 0; r < nz; r++) {
      const j = deDessus ? nz - 1 - r : r;
      for (let i = 0, q = r * nx * 4, k = j * nx; i < nx; i++, q += 4, k++) {
        const d = profondeur(o, q);
        h[k] = d >= 0.9999999 ? (deDessus ? -Infinity : Infinity) : deDessus ? yHaut - d * E : yBas + d * E;
      }
    }
    this.lectures++;
    return h;
  }

  /** Rend et lit tout de suite. Renvoie les hauteurs (une par case, rangées en z). */
  lit() {
    const { nx, nz } = this.grille;
    rendre(this.renderer, this.scene, this.camera, this.cible);
    this.renderer.readRenderTargetPixels(this.cible, 0, 0, nx, nz, this.octets);
    return this._decode();
  }

  /**
   * Rend tout de suite, lit sans bloquer l'image (la carte graphique rend les pixels quelques images plus tard).
   * Renvoie une promesse des hauteurs, ou null si une lecture est déjà en route.
   */
  litPlusTard() {
    const r = this.renderer, { nx, nz } = this.grille;
    if (!r.readRenderTargetPixelsAsync) return Promise.resolve(this.lit());
    if (this.enLecture) return null;
    rendre(r, this.scene, this.camera, this.cible);
    this.enLecture = true;
    return lirePlusTard(r, this.cible, nx, nz, this.octets)
      .then(() => this._decode())
      .finally(() => { this.enLecture = false; });
  }

  dispose() { this.cible.dispose(); }
}

/**
 * Visée : distance du premier objet plein (couches SOLIDE et PAROI) sur l'axe de la caméra, lue dans une image d'un
 * seul pixel. Le sol, lui, est suivi par le calcul (index.js). La lecture ne bloque pas l'image : la distance connue
 * est celle d'une ou deux images plus tôt, ce qui ne se voit pas sur un jet d'eau.
 */
export class Sonde {
  constructor(renderer, scene, camera) {
    Object.assign(this, { renderer, scene, camera });
    this.cible = cibleOctets(1, 1);
    this.octets = new Uint8Array(4);
    this.distance = Infinity;
    this.enLecture = false;
  }

  mesure(synchrone = false) {
    if (this.enLecture) return;
    const r = this.renderer, cam = this.camera, T = r.getSize(_taille), masque = cam.layers.mask, vue = cam.view ? { ...cam.view } : null;
    cam.layers.set(COUCHE.SOLIDE); cam.layers.enable(COUCHE.PAROI);
    cam.setViewOffset(T.x, T.y, T.x / 2 - 0.5, T.y / 2 - 0.5, 1, 1);
    try { rendre(r, this.scene, cam, this.cible); } finally {
      cam.layers.mask = masque;
      if (vue?.enabled) cam.setViewOffset(vue.fullWidth, vue.fullHeight, vue.offsetX, vue.offsetY, vue.width, vue.height); else cam.clearViewOffset();
    }
    const lit = () => {
      const d = profondeur(this.octets, 0), n = cam.near, f = cam.far;
      this.distance = d >= 0.9999999 ? Infinity : (n * f) / (f - (f - n) * d);
    };
    if (synchrone || !r.readRenderTargetPixelsAsync) { r.readRenderTargetPixels(this.cible, 0, 0, 1, 1, this.octets); lit(); }
    else { this.enLecture = true; lirePlusTard(r, this.cible, 1, 1, this.octets).then(lit).catch(() => {}).finally(() => { this.enLecture = false; }); }
  }

  dispose() { this.cible.dispose(); }
}
