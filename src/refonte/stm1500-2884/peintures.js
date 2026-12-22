// Peintures de l'unité 2884, relevées sur les photos 60900 à 60903.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { peinture, repeindre, user } from '../_machines/peinture.js';

const rouge = (nom, c, rust, rs) => peinture(`2884-${nom}`, 'rougeMine', c, { rust, rs, rz: 0.85, re: 0.6, rh: 0.8, rc: 0.4 }, { clearcoat: 0.12, roughness: 0.72 });
const noir = (nom, c, rust, rs) => peinture(`2884-${nom}`, 'blackCast', c, { rust, rs, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.2 }, { clearcoat: 0, roughness: 0.82 });
const tous = (m, autres = {}) => ({ red: m, redDark: m, umBlue: m, redRust: m, ...autres });

/** { repère de P010: { matière d'origine: matière } }. */
export function peintures() {
  const poutre = rouge('poutre', 0x5e1c1e, 0.12, 9), table = rouge('table', 0x8e2125, 0.16, 8), tete = rouge('tete', 0xbd151b, 0.004, 8);
  const brun = rouge('poulie', 0x86572b, 0.42, 6), pied = rouge('pied', 0x6f5a4c, 0.3, 7), sup = noir('support', 0x3a3027, 0.22, 7);
  const traineau = noir('traineau', 0x3a332a, 0.26, 7), treuil = noir('treuil', 0x3d3324, 0.2, 7), verin = noir('verin', 0x352a24, 0.22, 9);
  const brunN = { blackOxide: brun, zinc: brun, steel: brun, black: brun, gunmetal: brun, orange: brun };
  return {
    1: tous(traineau, { black: traineau, blackCast: traineau }), 4: tous(treuil, { black: treuil, blackCast: treuil }), 5: tous(sup, { black: sup }),
    2: tous(poutre, { grey: poutre }), 3: tous(pied), 10: tous(brun, brunN), 11: tous(table), 9: tous(tete),
    12: tous(verin, { black: verin }), 15: tous(brun), 16: { black: verin }, 17: tous(verin, { black: verin }), 18: tous(verin, { black: verin }), 19: { red: poutre },
  };
}
// neuve : sans la poussière pâle ni les éclats de l'usure « service » ; la rouille et la boue viennent alors de la peinture.
export const usure = { 1: { graisse: 0.5, haut: 0.9, neuve: true }, 4: { graisse: 0.6, neuve: true }, 2: { graisse: 0.7 }, 11: { graisse: 0.55 }, 9: { graisse: 0.25, neuve: true }, 10: { graisse: 0.35 }, 5: { graisse: 0.6, neuve: true } };

/** Moteur de rotation beige taché (60901) ; levier rouge du guide de tiges (60901, 60902) ; lettres « STM » du flanc. */
export function retouche(ref, o) {
  if (ref === '9') for (const c of o.children) {
    if (c.userData.partRef !== '17') continue;
    const m = peinture('2884-moteur', 'castIron', 0xa08f72, { rust: 0.34, rs: 13, rz: 0.5, re: 0.8, rh: 1, rc: 0.1 }, { metalness: 0.05, roughness: 0.8 });
    repeindre(c, { blackCast: m, castAlu: m, castIron: m });
  }
  if (ref === '2') o.add(lettres());
  return o;
}

let ENCRE = null;
function lettres() {
  if (!ENCRE) {
    ENCRE = new THREE.MeshStandardMaterial({ color: 0x9a6a4c, roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    ENCRE.name = 'lettres-stm-2884';
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
      const c = cv.getContext('2d'); c.font = 'bold 168px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.letterSpacing = '22px';
      c.fillText('STM', 262, 100);
      // Peinture usée : éclats partis.
      c.globalCompositeOperation = 'destination-out';
      let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 260; i++) { c.globalAlpha = 0.3 + 0.7 * r(); c.beginPath(); c.ellipse(r() * 512, r() * 192, 2 + r() * 12, 1 + r() * 5, r() * 3, 0, 7); c.fill(); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ENCRE.map = t;
    } else ENCRE.opacity = 0;
  }
  // Flanc −Z de la poutre, repère du mât (m), entre la table et la plaque passe-boyaux.
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), ENCRE);
  m.position.set(0.93, 0.845, -0.2415); m.rotation.y = Math.PI; m.userData.noEdges = true;
  return m;
}

let JAUNE = null;
/** Boyau d'eau jaune, terni de boue. (« caoutchouc » dans le nom : l'audit des raccords le suit.) */
export function boyauJaune() {
  if (!JAUNE) { JAUNE = mat('hose').clone(); JAUNE.name = 'caoutchouc-jaune-2884'; JAUNE.color.setHex(0xab9026); JAUNE.userData = { ...JAUNE.userData, usee: true }; JAUNE.clearcoat = 0; JAUNE.roughness = 0.75; }
  return JAUNE;
}

const PLAQUES = new Map();
/** Dos de la console (60903) : plaques des raccords jaunes, tachées de rouille et de boue. Les autres plaques restent. */
export function plaquesJaunes(cons) {
  // Tôles de la console noircies et rouillées, boîte de jonction salie (60901, 60903).
  repeindre(cons, {
    stmToleInox: peinture('2884-tole-console', 'blackCast', 0x4b463d, { rust: 0.1, rs: 13, rz: 0.7, re: 0.7, rh: 0.6, rc: 0.3 }, { clearcoat: 0, roughness: 0.8, metalness: 0.15 }),
    stmBoiteGrise: peinture('2884-boite', 'grey', 0x8d8a78, { rust: 0.06, rs: 14, rz: 0.7, re: 0.6, rh: 0.8, rc: 0.4 }, { clearcoat: 0, roughness: 0.8 }),
  });
  user(cons, { graisse: 0.45, neuve: true });
  cons.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !/dos(Bas|Haut|Setup)/.test(o.material.name || '')) return;
    const a = o.material;
    if (!PLAQUES.has(a)) {
      const m = a.clone(); m.name = `${a.name}-2884`; m.roughness = 0.7; PLAQUES.set(a, m);
      if (a.map?.image && typeof document !== 'undefined') {
        const s = a.map.image, cv = document.createElement('canvas'); cv.width = s.width; cv.height = s.height;
        const c = cv.getContext('2d'), W = cv.width, H = cv.height, e = H / 300;
        c.drawImage(s, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#e8ee50'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
        let g = 5 + W; const r = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
        const tache = (x, y, R, t, k) => { const q = c.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${t},${k})`); q.addColorStop(0.55, `rgba(${t},${k * 0.6})`); q.addColorStop(1, `rgba(${t},0)`); c.fillStyle = q; c.fillRect(x - R, y - R, 2 * R, 2 * R); };
        for (let i = 0; i < 26; i++) tache(r() * W, r() * H, (14 + r() * 40) * e, r() < 0.5 ? '96,74,40' : '70,62,50', 0.2 + r() * 0.35);
        for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H; for (let j = 0; j < 9; j++) { c.fillStyle = `rgba(${r() < 0.6 ? '92,62,30' : '60,52,42'},${0.35 + r() * 0.45})`; c.beginPath(); c.ellipse(x + (r() - 0.5) * 26 * e, y + (r() - 0.5) * 20 * e, (0.8 + r() * 3.4) * e, (0.6 + r() * 2.4) * e, r() * 3, 0, 7); c.fill(); } }
        for (let i = 0; i < 30; i++) { const y = r() < 0.5 ? r() * 14 * e : H - r() * 14 * e; tache(r() * W, y, (12 + r() * 26) * e, '74,56,36', 0.55); }
        const t = a.map.clone(); t.image = cv; t.needsUpdate = true; m.map = t;
      } else m.color.setHex(0xd8d23a);
    }
    o.material = PLAQUES.get(a);
  });
}
