// Gaine de protection des hoses hydrauliques : manchon de nylon tissé noir enfilé sur le boyau (demande de François,
// 2026-12-20 : « il y a une gaine sur certaines des hoses hydrauliques… ajoute-les sur toutes »). La hose d'eau reste
// en caoutchouc nu.
// La gaine est un matériau : tissage fin (fils croisés en biais) en couleur et en relief, mat, sans reflet de
// caoutchouc. Les maillages sans coordonnées de texture utilisables (décor, modèle de la foreuse) en reçoivent par
// projection, à l'échelle du monde, pour que le tissage ait partout la même taille.
import * as THREE from 'three';

/** Taille d'un motif du tissage (m). */
export const PAS_GAINE = 0.03;

let _tex = null;
function textures() {
  if (_tex) return _tex;
  const N = 128, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#6d6f73';
  g.fillRect(0, 0, N, N);
  // fils croisés en biais : une nappe claire, une nappe plus sombre par-dessus les creux (motif qui se répète)
  const nappe = (sens, couleur, largeur) => {
    g.strokeStyle = couleur; g.lineWidth = largeur; g.lineCap = 'butt';
    for (let k = -N; k <= 2 * N; k += 32) {
      g.beginPath();
      if (sens > 0) { g.moveTo(k, 0); g.lineTo(k + N, N); } else { g.moveTo(k + N, 0); g.lineTo(k, N); }
      g.stroke();
    }
  };
  nappe(1, '#b4b6bb', 15);
  nappe(-1, '#8f9196', 15);
  nappe(1, '#2b2c2e', 2.5);
  nappe(-1, '#2b2c2e', 2.5);
  // grain du fil
  const d = g.getImageData(0, 0, N, N);
  let s = 12345;
  for (let i = 0; i < d.data.length; i += 4) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const b = ((s >> 8) % 23) - 11;
    d.data[i] += b; d.data[i + 1] += b; d.data[i + 2] += b;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const relief = new THREE.CanvasTexture(c);
  relief.wrapS = relief.wrapT = THREE.RepeatWrapping;
  relief.anisotropy = 4;
  _tex = { couleur: t, relief };
  return _tex;
}

/** Transforme un matériau (de boyau) en gaine tissée, sur place : tous les maillages qui le partagent sont gainés. */
export function gainer(mat) {
  const { couleur, relief } = textures();
  mat.color.set(0x44464a); // multiplié par le tissage : noir de nylon, un peu plus gris que le caoutchouc
  mat.map = couleur;
  mat.bumpMap = relief;
  mat.bumpScale = 2;
  mat.roughness = 0.95;
  mat.metalness = 0;
  if ('clearcoat' in mat) mat.clearcoat = 0;
  if ('sheen' in mat) mat.sheen = 0;
  mat.needsUpdate = true;
  return mat;
}

/** Coordonnées de texture par projection (axe dominant de la normale), en motifs de gaine : pour les maillages rigides
 *  dont les coordonnées n'existent pas ou ne suivent pas la longueur du boyau. */
export function uvBoite(mesh, pas = PAS_GAINE) {
  const g = mesh.geometry, P = g.attributes.position;
  if (!P) return;
  if (!g.attributes.normal) g.computeVertexNormals();
  const Nn = g.attributes.normal;
  mesh.updateWorldMatrix(true, false);
  const k = new THREE.Vector3().setFromMatrixColumn(mesh.matrixWorld, 0).length() / pas;
  const uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) * k, y = P.getY(i) * k, z = P.getZ(i) * k;
    const ax = Math.abs(Nn.getX(i)), ay = Math.abs(Nn.getY(i)), az = Math.abs(Nn.getZ(i));
    if (ax >= ay && ax >= az) { uv[2 * i] = y; uv[2 * i + 1] = z; }
    else if (ay >= az) { uv[2 * i] = x; uv[2 * i + 1] = z; }
    else { uv[2 * i] = x; uv[2 * i + 1] = y; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Gaine toutes les hoses hydrauliques d'un modèle : maillages dont le matériau s'appelle « hose » (catalogue), ou
 *  qui portent le matériau donné (boyaux du décor). filtre(o) : pour n'en prendre qu'une partie. */
export function gainerModele(racine, { materiau = null, filtre = null } = {}) {
  const faits = new Map();
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !o.material) return;
    const m = o.material;
    if (!(materiau ? m === materiau : m.name === 'hose')) return;
    if (filtre && !filtre(o)) return;
    uvBoite(o);
    if (materiau) return; // déjà gainé sur place (gainer)
    if (!faits.has(m)) faits.set(m, gainer(m.clone()));
    o.material = faits.get(m);
  });
}

/** Coordonnées de texture d'un tube (TubeGeometry : u le long, v autour) ramenées en motifs de gaine. */
export function uvTube(geometrie, longueur, rayon, pas = PAS_GAINE) {
  const uv = geometrie.attributes.uv;
  if (!uv) return;
  const kl = longueur / pas, ka = Math.max(1, Math.round((2 * Math.PI * rayon) / pas));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * kl, uv.getY(i) * ka);
  uv.needsUpdate = true;
}
