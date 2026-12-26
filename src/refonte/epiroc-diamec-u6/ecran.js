// Dalle du pupitre de la Diamec, allumée. Le manuel (P05) la montre sans affichage ; les pages publiées ne reproduisent aucun écran :
// cadrans, tuiles et touches sont donc suggérés (rotation, avance, pression, eau), sans valeur lue sur une machine.
import * as THREE from 'three';

let MAT = null;
function matiere() {
  if (MAT) return MAT;
  MAT = new THREE.MeshStandardMaterial({ color: 0x0a0d10, roughness: 0.16, metalness: 0 });
  MAT.name = 'dalle-allumee'; MAT.userData.usee = true;   // verre essuyé : ni poussière ni usure par-dessus l'affichage
  if (typeof document === 'undefined') { MAT.color.setHex(0x3c5a6c); return MAT; }
  const W = 1024, H = 784, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), F = (g, t, x, y, k, al = 'center') => { c.fillStyle = k; c.font = `600 ${g}px Arial, sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  const boite = (x, y, w, h, r, k) => { c.fillStyle = k; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  c.fillStyle = '#9fadb5'; c.fillRect(0, 0, W, H);
  // Bandeau du haut, colonne d'icônes à gauche.
  c.fillStyle = '#1b2f3d'; c.fillRect(0, 0, W, 76); F(34, 'DIAMEC SMART 6', 30, 40, '#e8edf0', 'left');
  for (const [x, k] of [[838, '#5fb357'], [898, '#e3b02c'], [958, '#74858f']]) { c.fillStyle = k; c.beginPath(); c.arc(x, 38, 17, 0, 7); c.fill(); }
  c.fillStyle = '#33505f'; c.fillRect(0, 76, 112, H - 76);
  for (let i = 0; i < 6; i++) {
    boite(16, 94 + i * 98, 80, 80, 10, i === 1 ? '#2f86b8' : '#48697a'); c.strokeStyle = '#dfe7ea'; c.lineWidth = 6; c.beginPath();
    const x = 56, y = 134 + i * 98;
    if (i % 3 === 0) c.arc(x, y, 19, 0.6, 5.8); else if (i % 3 === 1) { c.moveTo(x - 22, y + 14); c.lineTo(x - 6, y - 10); c.lineTo(x + 6, y + 6); c.lineTo(x + 22, y - 16); } else { c.rect(x - 18, y - 12, 36, 24); }
    c.stroke();
  }
  // Trois grands cadrans : plage permise verte, limite rouge, aiguille.
  const cadran = (x, y, r, nom, unite, part, haut) => {
    c.fillStyle = '#26333b'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#eef1f1'; c.beginPath(); c.arc(x, y, r * 0.93, 0, 7); c.fill();
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, A = (p) => a0 + (a1 - a0) * p;
    for (const [p, q, k] of [[0.18, 0.72, '#4fa24b'], [0.72, 0.86, '#e0ae2a'], [0.86, 1, '#c23a2c']]) { c.strokeStyle = k; c.lineWidth = r * 0.1; c.beginPath(); c.arc(x, y, r * 0.8, A(p), A(q)); c.stroke(); }
    for (let i = 0; i <= 20; i++) { const a = A(i / 20), l = i % 5 ? 0.09 : 0.18; c.strokeStyle = '#1d262b'; c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); c.lineTo(x + Math.cos(a) * r * (0.86 - l), y + Math.sin(a) * r * (0.86 - l)); c.stroke(); }
    for (let i = 0; i <= 4; i++) { const a = A(i / 4); F(r * 0.15, String((haut * i) / 4), x + Math.cos(a) * r * 0.53, y + Math.sin(a) * r * 0.53, '#2a353b'); }
    const a = A(part); c.strokeStyle = '#b3261c'; c.lineWidth = r * 0.055; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.16, y - Math.sin(a) * r * 0.16); c.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); c.stroke();
    c.fillStyle = '#26333b'; c.beginPath(); c.arc(x, y, r * 0.1, 0, 7); c.fill();
    F(r * 0.16, unite, x, y + r * 0.42, '#46545b'); F(30, nom, x, y + r + 28, '#1d2a31');
  };
  cadran(288, 252, 148, 'ROTATION', 'tr/min', 0.52, 1200); cadran(612, 252, 148, 'AVANCE', 'kN', 0.34, 60); cadran(888, 236, 104, 'EAU', 'L/min', 0.61, 80);
  // Barres de pression et cases de chiffres.
  boite(136, 476, 512, 168, 12, '#d6dde0');
  [['P1', 0.68, '#2f86b8'], ['LS', 0.41, '#2f86b8'], ['T', 0.12, '#4fa24b']].forEach(([n, p, k], i) => { const y = 510 + i * 48; F(28, n, 160, y, '#26333b', 'left'); boite(220, y - 13, 330, 26, 5, '#8c9aa1'); boite(220, y - 13, 330 * p, 26, 5, k); F(26, `${Math.round(p * 320)} bar`, 634, y, '#26333b', 'right'); });
  for (const [i, n, v] of [[0, 'PROF.', '0,00 m'], [1, 'POSE', '3,00 m']]) { boite(676, 420 + i * 114, 324, 100, 12, '#1b2f3d'); F(26, n, 698, 470 + i * 114, '#9fb7c4', 'left'); F(46, v, 980, 470 + i * 114, '#f3f6f6', 'right'); }
  // Touches du bas.
  for (let i = 0; i < 6; i++) boite(136 + i * 146, 672, 130, 84, 12, ['#2f86b8', '#48697a', '#48697a', '#4fa24b', '#48697a', '#b1442f'][i]);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  MAT.emissive.setHex(0xffffff); MAT.emissiveMap = t; MAT.emissiveIntensity = 0.62;
  return MAT;
}
/** Face avant de la dalle, w × h (m), centrée en pos, tournée vers +Z. Hors de fondre(), qui efface les coordonnées de texture. */
export function dalle(w, h, pos) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matiere()); o.position.set(...pos); o.userData.noEdges = true;
  return o;
}
