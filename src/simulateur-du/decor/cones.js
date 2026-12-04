// Cône posé à l'envers dans un trou déjà foré (règle du chantier : pointe dans le trou, base carrée à ras du sol,
// rien ne dépasse, pas de risque de trébucher). Même cône que le jeu du chantier Cubex (SM_SEC_P04_Cone_Collet :
// 18 po, base de 0,27 m, corps de 0,24 m) : base rouge salie de boue grise et de poussière, intérieur du corps
// visible par l'ouverture, bout ouvert sur le trou foré (noir).
import * as THREE from 'three';

const BASE = 0.267, EP = 0.019, H = 0.457, R_BAS = 0.122, R_POINTE = 0.026, R_OUV = 0.112;

let mats = null;
function materiaux() {
  if (mats) return mats;
  // base : plastique rouge, boue grise séchée en éclaboussures, traces de bottes, poussière dans les coins
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8f2417'; g.fillRect(0, 0, 256, 256);
  let a = 11; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 140; k++) {
    const x = r() * 256, y = r() * 256, s = 2 + r() ** 2 * 26, l = 70 + r() * 40;
    g.fillStyle = `rgba(${l},${l},${l - 4},${0.15 + r() * 0.45})`;
    g.beginPath(); g.ellipse(x, y, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7); g.fill();
  }
  const bord = g.createRadialGradient(128, 128, 60, 128, 128, 180); bord.addColorStop(0, 'rgba(90,90,88,0)'); bord.addColorStop(1, 'rgba(92,92,90,0.75)');
  g.fillStyle = bord; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.repeat.set(1 / BASE, 1 / BASE); t.offset.set(0.5, 0.5);
  mats = {
    base: new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0, name: 'Cone_Base' }),
    corps: new THREE.MeshStandardMaterial({ color: 0x9a2a1a, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, name: 'Cone_Rouge' }),
    trou: new THREE.MeshBasicMaterial({ color: 0x020202, name: 'Trou_Fore' }),
  };
  return mats;
}

/** Cône retourné : origine au centre du dessus de la base (à poser à la hauteur du sol). */
export function creerConeInverse(rotation = 0) {
  const M = materiaux();
  const g = new THREE.Group(); g.name = 'Cone_Inverse';
  // base carrée à coins arrondis, percée de l'ouverture du corps
  const s = new THREE.Shape(), b = BASE / 2, rc = 0.02;
  s.moveTo(-b + rc, -b); s.lineTo(b - rc, -b); s.quadraticCurveTo(b, -b, b, -b + rc); s.lineTo(b, b - rc); s.quadraticCurveTo(b, b, b - rc, b);
  s.lineTo(-b + rc, b); s.quadraticCurveTo(-b, b, -b, b - rc); s.lineTo(-b, -b + rc); s.quadraticCurveTo(-b, -b, -b + rc, -b);
  const trou = new THREE.Path(); trou.absarc(0, 0, R_OUV, 0, Math.PI * 2, true); s.holes.push(trou);
  const gb = new THREE.ExtrudeGeometry(s, { depth: EP, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 20 });
  gb.rotateX(Math.PI / 2);          // extrusion vers le bas : dessus à y = 0
  gb.translate(0, -0.003, 0);
  const base = new THREE.Mesh(gb, M.base); base.receiveShadow = true;
  // corps ouvert (on en voit l'intérieur), jusqu'à la pointe, puis le trou foré
  const gc = new THREE.CylinderGeometry(R_BAS, R_POINTE, H - EP, 28, 1, true); gc.translate(0, -EP - (H - EP) / 2, 0);
  const corps = new THREE.Mesh(gc, M.corps); corps.receiveShadow = true;
  const fond = new THREE.Mesh(new THREE.CircleGeometry(R_POINTE, 16).rotateX(-Math.PI / 2).translate(0, -H + 0.002, 0), M.trou);
  g.add(base, corps, fond);
  g.rotation.y = rotation;
  return g;
}
