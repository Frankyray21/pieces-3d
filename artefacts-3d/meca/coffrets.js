// Circuit de commande d'une foreuse électrique, d'après son vrai schéma (schemas.js) : chaque composant du coffret, sa porte levée au-dessus,
// les fils colorés par circuit et les appareils posés sur la foreuse. Un fil ne s'éclaire que quand le schéma le met sous tension.
// Repère du coffret : celui d'electricite.js (X à droite, Y en haut, Z vers la porte, 0,62 × 0,82 m) ; la porte occupe Y 0,45 à 0,65.
// Les formes sont des principes ; le tracé des fils et les cotes sont supposés.
import * as THREE from 'three';
import { M, TAU, RAD, groupe, maille, en, boite, barre, tuyau, flux, courbe, teinter } from './outils.js';
import { COULEURS } from './electricite.js';
import { SCHEMAS, piece } from './schemas.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CM = 0.01;
const std = (color, k = 0.6, plus = {}) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.45, ...plus });
/** Couleur de chaque circuit : loin du rouge et du bleu, gardés pour l'huile. */
export const CIRCUITS = { terre: ['#e8edf2', 'Contrôle de terre'], 600: ['#ffd23a', '600 V'], 120: ['#ff7ab8', '120 V'], depart: ['#ff9d3c', 'Chaîne de démarrage'], 24: ['#2fd3c0', '24 V ou 12 V continu'], sortie: ['#b6f03c', 'Sorties vers les appareils'], can: ['#c9a6ff', 'Réseau CAN'], mesure: ['#9fb4c8', 'Mesures'] };
const VIF = {}, GRAIN = {}, MORT = std(0x56606b, 0); for (const [k, [c]] of Object.entries(CIRCUITS)) { VIF[k] = std(c, 0.45); GRAIN[k] = std(c, 1.1); }
const PH = COULEURS.phases.map((c) => std(c, 0.45)), PHG = COULEURS.phases.map((c) => std(c, 0.9));
const LED = { off: std(0x39414a, 0), vert: std(0x37d067, 1.1), rouge: std(0xff3a30, 1.2), jaune: std(0xffc53a, 1) };
const mat = (c, r = 0.55, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const N = { boitier: mat(0x2a2f36), clair: mat(0xc9ced4), gris: mat(0x8b939c), bleu: mat(0x2f5e8f), vert: mat(0x3a7a55), beige: mat(0xd6cfbb), jaune: mat(0xf0b91e), rouge: mat(0xc3221c), rail: mat(0xaab2ba, 0.35, 0.7), fond: mat(0xe3e6e8, 0.8) };
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };
const rond = (r, h, m) => maille(new THREE.CylinderGeometry(r, r, h, 24).rotateX(Math.PI / 2), m);

// ---------------------------------------------------------------- horloge du circuit
/** Instants (s) : contrôle de terre, 120 V, départ, sorties, défaut, arrêt d'urgence. */
export const TEMPS = { boucle: 5.2, mine: 6.8, ferme: 9.8, depart: 15, compresseur: 16.8, sorties: 22, defaut: 27.8, coupe: 28.9, rearme: 32, repart: 32.7, urgence: 35, fin: 40 };
/** État du circuit à l'instant t : ce qui est sous tension, collé ou allumé. */
export function etat(t, s) {
  const Q = TEMPS, arret = t > Q.urgence, gc = t > (s.bouton ? Q.boucle + 0.2 : 4.4) && !arret, sous = gc && t > Q.mine, disj = t > Q.ferme, v600 = sous && disj;
  const v120 = v600 && t > Q.ferme + 0.5, dc = v120 && t > Q.ferme + 1.2, sur = dc && !arret, fauteR = v120 && t > Q.coupe && t < Q.rearme;
  const depuis = !sur || fauteR ? -1 : t > Q.repart ? t - Q.repart : t > Q.depart && t < Q.coupe ? t - Q.depart : -1, run = depuis > 0.15;
  const dC = s.deux && sur && t > Q.compresseur ? t - Q.compresseur : -1, runC = dC > 0.15;
  return { toujours: true, jamais: false, v0: sous, sous, disj, gc, v600, v120, dc, dc2: v120 && t > Q.ferme + 1.2, sur, fauteR, pret: v120 && !fauteR, arret, run, runC, repos: dc && !run,
    gcb: s.bouton && t > Q.boucle && t < Q.boucle + 0.8, dep: (t > Q.depart - 0.1 && t < Q.depart + 0.6) || (t > Q.repart - 0.1 && t < Q.repart + 0.6), depC: s.deux && t > Q.compresseur - 0.1 && t < Q.compresseur + 0.6, reset: t > Q.rearme && t < Q.rearme + 0.5,
    etoile: run && depuis < 2.1, triangle: run && depuis > 2.35, etoileC: runC && dC < 2.1, triangleC: runC && dC > 2.35, chaine: sur && !fauteR && (depuis > -0.5 && depuis !== -1), chaineC: runC,
    faute: t > Q.defaut && t < Q.coupe, force: run ? (depuis < 2 ? 1.5 : 1) : 0, ordre: sur && ((t > Q.sorties && t < Q.sorties + 2.1) || (t > Q.sorties + 2.9 && t < Q.sorties + 4.9)) };
}

// ---------------------------------------------------------------- étiquettes : une seule image pour tout le coffret
function planche(textes) {
  if (typeof document === 'undefined') return () => null;
  const col = 4, L = 256, H = 64, n = Math.ceil(textes.length / col), c = document.createElement('canvas'); c.width = L * col; c.height = H * n;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  textes.forEach((t, i) => { const X = (i % col) * L, Y = Math.floor(i / col) * H; x.fillStyle = '#12161b'; x.fillRect(X, Y, L, H); x.fillStyle = '#ffffff'; let p = 50; do { x.font = `700 ${p}px "Arial Narrow", Arial, sans-serif`; p -= 2; } while (x.measureText(t).width > L - 16); x.fillText(t, X + L / 2, Y + H / 2 + 2); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  return (t, l) => { const i = textes.indexOf(t), g = new THREE.PlaneGeometry(l, l / 4), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % col) + uv.getX(k)) / col, 1 - (Math.floor(i / col) + 1 - uv.getY(k)) / n); return new THREE.Mesh(g, m); };
}

// ---------------------------------------------------------------- composants : { g, w, h, maj(allumé, état, t) }, en mètres, dos contre la plaque (z = 0)
const led = (x, y, z, r = 0.0032) => en(maille(new THREE.SphereGeometry(r, 12, 8), LED.off), x, y, z);
const bloc = (w, h, d, m, y = 0) => en(boite(w, h, d, m), 0, y, d / 2);
const bornes = (w, h, d, n = 3) => [-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => en(rond(Math.min(0.004, (w / n) * 0.3), 0.003, M.acier), ((i + 0.5) / n - 0.5) * w * 0.86, s * h * 0.43, d)));
const temoin = (w, h, corps, l, couleur = 'vert') => ({ g: groupe(...corps, l), w, h, maj: (on) => teinter(l, on ? LED[couleur] : LED.off) });
const disjoncteur = (w, h) => { const lev = groupe(en(boite(w * 0.2, h * 0.16, 0.022, N.clair), 0, 0, 0.01)); lev.position.set(0, 0, 0.056); return { g: groupe(bloc(w, h, 0.05, N.boitier), bloc(w * 0.5, h * 0.34, 0.058, N.gris), ...bornes(w, h, 0.051), lev), w, h, maj: (on, s) => { lev.position.y = (s.disj ? 1 : -1) * h * 0.08; } }; };
const COMPOSANTS = {
  disj: () => disjoncteur(0.09, 0.15), disj2: () => disjoncteur(0.075, 0.12),
  mcb: () => { const lev = en(boite(0.007, 0.012, 0.012, N.boitier), 0, 0, 0.046); return { g: groupe(bloc(0.018, 0.075, 0.04, N.clair), bloc(0.018, 0.036, 0.046, N.clair), ...bornes(0.018, 0.075, 0.041, 1), lev), w: 0.018, h: 0.075, maj: (on) => { lev.position.y = on ? 0.007 : -0.007; } }; },
  fus: () => temoin(0.018, 0.07, [bloc(0.018, 0.07, 0.036, N.beige), en(rond(0.0055, 0.05, M.verre).rotateX(Math.PI / 2), 0, 0, 0.04), ...bornes(0.018, 0.07, 0.037, 1)], led(0, 0.022, 0.038, 0.0026), 'jaune'),
  ssw: () => { // démarreur progressif : trois ponts de thyristors derrière une façade ouverte
    const puces = [], corps = [bloc(0.15, 0.24, 0.02, N.boitier), ...[-1, 1].map((s) => en(boite(0.15, 0.05, 0.075, N.boitier), 0, s * 0.095, 0.045)), ...[-1, 1].map((s) => en(boite(0.006, 0.14, 0.075, N.boitier), s * 0.072, 0, 0.045)), ...bornes(0.13, 0.24, 0.084)];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const p = en(rond(0.013, 0.014, PH[i].clone()), (i - 1) * 0.044, s * 0.026, 0.034); puces.push([p, i, s]); corps.push(p); }
    for (let i = 0; i < 3; i++) corps.push(en(boite(0.012, 0.13, 0.006, M.cuivre), (i - 1) * 0.044, 0, 0.024));
    const l = led(0.05, 0.095, 0.084, 0.005); return { g: groupe(...corps, l), w: 0.15, h: 0.24, maj: (on, s, t) => { teinter(l, s.fauteR ? LED.rouge : s.v120 ? LED.vert : LED.off); puces.forEach(([p, i, d]) => { p.material.emissiveIntensity = on ? Math.max(0, Math.sin(t * TAU * 0.75 - (i * TAU) / 3) * d) * 1.1 : 0.02; }); } };
  },
  cont: () => { const nez = groupe(bloc(0.03, 0.036, 0.016, N.gris), ...[-1, 0, 1].map((i) => en(boite(0.006, 0.03, 0.004, M.cuivre), i * 0.009, 0, 0.017))), l = led(0.015, -0.03, 0.052); nez.position.z = 0.056; return { g: groupe(bloc(0.046, 0.09, 0.05, N.boitier), bloc(0.036, 0.05, 0.054, N.clair), ...bornes(0.046, 0.09, 0.051), nez, l), w: 0.046, h: 0.09, maj: (on) => { nez.position.z = on ? 0.046 : 0.058; teinter(l, on ? LED.vert : LED.off); } }; },
  ol: () => temoin(0.046, 0.05, [bloc(0.046, 0.05, 0.05, N.clair), en(rond(0.008, 0.006, N.bleu), -0.01, 0.004, 0.052), en(rond(0.005, 0.006, N.rouge), 0.012, -0.012, 0.052), ...bornes(0.046, 0.05, 0.051)], led(0.014, 0.012, 0.052, 0.004), 'rouge'),
  rel: () => { const lame = groupe(en(boite(0.004, 0.022, 0.003, M.cuivre), 0, 0.011, 0)), bob = barre(-0.009, 0.009, 0.0085, M.cuivre); lame.position.set(0.005, 0.002, 0.04); bob.rotation.z = Math.PI / 2; bob.position.set(-0.004, -0.004, 0.026); const l = led(-0.008, 0.022, 0.05); return { g: groupe(bloc(0.03, 0.066, 0.014, N.boitier), en(boite(0.026, 0.05, 0.034, M.verre), 0, 0.002, 0.032), bob, lame, en(rond(0.003, 0.006, M.acier), -0.002, 0.022, 0.04), l), w: 0.03, h: 0.066, maj: (on) => { lame.rotation.z = on ? 14 * RAD : -10 * RAD; teinter(l, on ? LED.vert : LED.off); } }; },
  min: () => { const ai = groupe(en(boite(0.002, 0.01, 0.002, N.rouge), 0, 0.005, 0)); ai.position.set(0, 0.008, 0.05); const l = led(0, -0.02, 0.048), o = temoin(0.03, 0.07, [bloc(0.03, 0.07, 0.046, N.clair), en(rond(0.011, 0.003, N.fond), 0, 0.008, 0.047), ai], l, 'jaune'), m = o.maj; o.maj = (on, s, t) => { m(on); ai.rotation.z = on ? -t * 2.6 : 0; }; return o; },
  trans: () => ({ g: groupe(...[-1, 1].map((s) => en(boite(0.09, 0.016, 0.04, M.sombre), 0, s * 0.036, 0.025)), ...[-1, 0, 1].map((s) => en(boite(0.014, 0.06, 0.04, M.sombre), s * 0.038, 0, 0.025)), ...[-1, 1].map((s) => { const b = barre(-0.026, 0.026, s < 0 ? 0.017 : 0.013, M.cuivre); b.rotation.z = Math.PI / 2; return en(b, s * 0.019, 0, 0.026); })), w: 0.09, h: 0.09, maj() {} }),
  tore: () => { const o = maille(new THREE.TorusGeometry(0.062, 0.01, 12, 40), N.boitier); o.rotation.x = Math.PI / 2; o.scale.y = 0.62; o.position.z = 0.03; return { g: groupe(o), w: 0.14, h: 0.02, maj: (on, s) => teinter(o, s.faute && s.tore ? LED.rouge : N.boitier) }; },
  tc: () => ({ g: groupe(...[[-0.03, 0], [0.03, 0], [0, -0.022]].map(([x, y]) => { const o = maille(new THREE.TorusGeometry(0.014, 0.006, 10, 28), N.boitier); o.rotation.x = Math.PI / 2; return en(o, x, y, 0.03); })), w: 0.09, h: 0.03, maj() {} }),
  trd: () => temoin(0.06, 0.056, [bloc(0.06, 0.056, 0.03, N.clair), ...[-1, 0, 1].map((i) => en(boite(0.009, 0.034, 0.006, N.vert), i * 0.018, 0, 0.032))], led(0.024, 0.022, 0.032)),
  det: () => temoin(0.026, 0.07, [bloc(0.026, 0.07, 0.045, N.clair), en(rond(0.006, 0.003, N.bleu), 0, 0.004, 0.047)], led(0, 0.022, 0.047)),
  bender: () => { const l = led(-0.016, 0.02, 0.046, 0.004), r = led(0.016, 0.02, 0.046, 0.004); return { g: groupe(bloc(0.062, 0.07, 0.044, N.gris), en(boite(0.04, 0.018, 0.002, N.boitier), 0, -0.002, 0.045), l, r), w: 0.062, h: 0.07, maj: (on, s) => { teinter(l, on ? LED.vert : LED.off); teinter(r, s.fauteR ? LED.rouge : LED.off); } }; },
  zener: () => ({ g: groupe(bloc(0.03, 0.03, 0.008, N.beige), en(barre(-0.008, 0.008, 0.0045, N.boitier), 0, 0, 0.014), en(barre(0.004, 0.006, 0.0048, N.clair), 0, 0, 0.014), en(barre(-0.016, 0.016, 0.001, M.acier), 0, 0, 0.014)), w: 0.03, h: 0.03, maj() {} }),
  ps: () => temoin(0.08, 0.08, [bloc(0.08, 0.08, 0.05, N.gris), ...Array.from({ length: 6 }, (_, i) => en(boite(0.056, 0.003, 0.002, N.boitier), 0, 0.022 - i * 0.008, 0.051))], led(0.03, -0.03, 0.052, 0.004)),
  plc: () => { const l = Array.from({ length: 8 }, (_, i) => led(-0.021 + (i % 4) * 0.014, 0.018 - Math.floor(i / 4) * 0.012, 0.042, 0.003)); return { g: groupe(bloc(0.066, 0.085, 0.04, N.boitier), en(boite(0.05, 0.03, 0.002, N.gris), 0, 0.012, 0.0405), ...[-1, 1].map((s) => en(boite(0.024, 0.016, 0.01, N.vert), s * 0.015, -0.028, 0.043)), ...l), w: 0.066, h: 0.085, maj: (on, s) => l.forEach((q, i) => teinter(q, on && (i < 2 || (i < 4 && s.run) || (i > 5 && s.ordre)) ? LED[i > 5 ? 'jaune' : 'vert'] : LED.off)) }; },
  radio: () => { const o = temoin(0.08, 0.09, [bloc(0.08, 0.09, 0.05, N.jaune), en(barre(0, 0.06, 0.003, M.noir), 0, 0, 0)], led(0.026, -0.03, 0.052, 0.004)); const a = o.g.children[1]; a.rotation.z = Math.PI / 2; a.position.set(-0.026, 0.045, 0.03); return o; },
  born: () => ({ g: groupe(en(boite(0.13, 0.008, 0.008, N.rail), 0, 0, 0.004), ...Array.from({ length: 14 }, (_, i) => en(boite(0.0078, 0.04, 0.03, i > 11 ? N.vert : i % 5 === 4 ? N.bleu : N.beige), -0.0585 + i * 0.009, 0, 0.02))), w: 0.13, h: 0.04, maj() {} }),
  prise: () => temoin(0.05, 0.075, [bloc(0.05, 0.075, 0.02, N.fond), ...[-1, 1].flatMap((s) => [-1, 1].map((t) => en(boite(0.003, 0.01, 0.002, N.boitier), t * 0.007, s * 0.02, 0.021)))], led(0.016, 0, 0.021, 0.0025)),
  boite: () => temoin(0.09, 0.08, [bloc(0.09, 0.08, 0.05, N.gris), bloc(0.08, 0.07, 0.053, N.clair)], led(0.03, 0.025, 0.055, 0.004)),
  pb: (c = 0x2b2f35) => { const b = en(rond(0.012, 0.014, mat(c, 0.4)), 0, 0, 0.018); return { g: groupe(en(rond(0.0165, 0.01, M.acier), 0, 0, 0.005), b), w: 0.034, h: 0.034, maj: (on, s, t, f) => { b.position.z = on && f ? 0.011 : 0.018; } }; },
  led: (c) => { const b = en(rond(0.012, 0.01, LED.off), 0, 0, 0.012); return { g: groupe(en(rond(0.0165, 0.01, M.acier), 0, 0, 0.005), b), w: 0.034, h: 0.034, maj: (on) => teinter(b, on ? LED[c] : LED.off) }; },
  au: () => { const b = groupe(en(maille(new THREE.CylinderGeometry(0.022, 0.017, 0.014, 28).rotateX(Math.PI / 2), N.rouge), 0, 0, 0.03), en(rond(0.009, 0.026, N.boitier), 0, 0, 0.014)); return { g: groupe(en(rond(0.032, 0.004, N.jaune), 0, 0, 0.002), b), w: 0.064, h: 0.064, maj: (on) => { b.position.z = on ? -0.009 : 0; } }; },
  // appareils posés sur la foreuse
  moteur: () => { const r = groupe(barre(-0.13, 0.13, 0.012, M.acier), ...[0, 1, 2, 3].map((i) => { const p = groupe(en(boite(0.008, 0.055, 0.02, N.jaune), 0.125, 0.035, 0)); p.rotation.x = i * 90 * RAD; return p; })); r.position.z = 0.08; return { g: groupe(en(barre(-0.1, 0.1, 0.07, N.bleu), 0, 0, 0.08), ...[-1, 0, 1].map((i) => en(barre(i * 0.05 - 0.004, i * 0.05 + 0.004, 0.075, N.bleu), 0, 0, 0.08)), en(boite(0.07, 0.04, 0.05, N.boitier), 0, 0.08, 0.08), en(boite(0.18, 0.012, 0.12, N.boitier), 0, -0.075, 0.08), r), w: 0.24, h: 0.17, maj: (on, s, t) => { if (on) r.rotation.x = t * 7; } }; },
  valve: () => { const ti = barre(-0.028, 0.028, 0.006, M.chrome), b = barre(-0.02, 0.02, 0.018, LED.off); ti.position.set(0.02, 0, 0.03); b.position.set(-0.045, 0, 0.03); return { g: groupe(en(boite(0.07, 0.045, 0.045, M.verre), 0.018, 0, 0.03), ti, b, en(boite(0.02, 0.018, 0.02, N.boitier), -0.045, 0.026, 0.03)), w: 0.13, h: 0.06, maj: (on) => { teinter(b, on ? GRAIN.sortie : N.gris); ti.position.x = on ? 0.032 : 0.02; } }; },
  capteur: () => { const b = barre(-0.03, 0.02, 0.011, N.clair), n = barre(0.02, 0.03, 0.009, M.bronze); return temoin(0.07, 0.04, [en(b, 0, 0, 0.02), en(n, 0, 0, 0.02)], led(-0.022, 0.012, 0.02, 0.004)); },
  lampe: () => { const f = en(rond(0.026, 0.006, LED.off), 0, 0, 0.034); return { g: groupe(en(rond(0.032, 0.03, N.boitier), 0, 0, 0.016), f), w: 0.064, h: 0.064, maj: (on) => teinter(f, on ? LED.jaune : LED.off) }; },
  ecran: () => { const e = en(boite(0.08, 0.05, 0.002, LED.off), 0, 0.012, 0.031); return { g: groupe(bloc(0.11, 0.09, 0.03, N.boitier), e, ...[-1, 0, 1].map((i) => en(rond(0.006, 0.004, N.gris), i * 0.025, -0.03, 0.031))), w: 0.11, h: 0.09, maj: (on) => teinter(e, on ? VIF[24] : LED.off) }; },
  ventil: () => { const p = groupe(...[0, 1, 2, 3, 4].map((i) => { const q = groupe(en(boite(0.02, 0.04, 0.003, N.boitier), 0, 0.024, 0)); q.children[0].rotation.y = 0.5; q.rotation.z = (i * TAU) / 5; return q; })); p.position.z = 0.02; return { g: groupe(en(maille(new THREE.TorusGeometry(0.052, 0.005, 8, 36), N.gris), 0, 0, 0.02), p), w: 0.11, h: 0.11, maj: (on, s, t) => { if (on) p.rotation.z = -t * 9; } }; },
  batterie: () => temoin(0.11, 0.07, [bloc(0.11, 0.06, 0.06, N.boitier), en(rond(0.007, 0.02, M.sombre).rotateX(Math.PI / 2), -0.035, 0.036, 0.03), en(rond(0.007, 0.02, N.rouge).rotateX(Math.PI / 2), 0.035, 0.036, 0.03)], led(0, 0.01, 0.062, 0.004)),
};

// ---------------------------------------------------------------- places
const SEUL = () => ({ coffret: { c: V(-0.46, 0.56, 0), X: V(1), Z: V(0, 0, 1), k: 1 } });
const seulChamp = (champ) => { // appareils rangés à droite du coffret, les moteurs en bas
  const mot = champ.filter((c) => c[1] === 'moteur'), autres = champ.filter((c) => c[1] !== 'moteur'), p = new Map();
  autres.forEach((c, i) => p.set(c[0], V(0.14 + (i % 3) * 0.23, 1.14 - Math.floor(i / 3) * 0.21, 0))); mot.forEach((c, i) => p.set(c[0], V(0.2 + i * 0.36, 0.2, -0.02))); return p;
};
/** Appareils du schéma sur le modèle de la foreuse : { repère: point }, au centre de la vraie pièce. */
export function placeChamp(root, id, trouver) {
  const p = new Map(), b = new THREE.Box3();
  for (const [rep, , ref] of SCHEMAS[id]?.champ || []) { const o = ref && trouver(root, ref)[0]; if (o && !b.setFromObject(o).isEmpty()) p.set(rep, b.getCenter(V())); }
  return p;
}
/** Cadrages d'une étape : coffret entier, porte, moitiés du coffret, tout. */
export function viseesCommande(lieu, id) {
  const seul = !lieu, { c, X, Z, k } = (lieu || SEUL()).coffret, s = SCHEMAS[id], de = (x0, y0, x1, y1) => new THREE.Box3().setFromPoints([[x0, y0], [x1, y1]].flatMap(([x, y]) => [0, 0.05].map((z) => c.clone().addScaledVector(X, x * k).addScaledVector(Z, z * k).setY(c.y + y * k))));
  const champ = seul ? seulChamp(s.champ) : lieu.champ, tout = de(-0.31, -0.42, 0.31, 0.66); if (seul) tout.expandByPoint(V(0.7, 0.08, 0)); else for (const p of champ.values()) if (p.distanceTo(c) < 7) tout.expandByPoint(p);
  if (!seul) { const m = tout.getCenter(V()), T0 = tout.getSize(V()), t = T0.multiplyScalar(T0.length() > 5.5 ? 0.88 : 0.62); tout.setFromCenterAndSize(m, t).union(de(-0.2, -0.3, 0.2, 0.54)); } // au plus près : le coffret reste entier
  const face = Z.clone().addScaledVector(X, 0.16).add(V(0, 0.12)), large = seul ? face : face.clone().addScaledVector(X, 0.4).add(V(0, 0.4)), sorties = seul ? de(0.5, -0.45, 1.2, 0.66) : tout;
  return { cadres: { coffret: de(-0.2, -0.3, 0.2, 0.54), porte: de(-0.32, 0.05, 0.32, 0.66), bas: de(-0.24, -0.34, 0.28, 0.08), tout, champ: sorties }, regards: { coffret: face, porte: face, bas: face, tout: large, champ: large } };
}

// ---------------------------------------------------------------- le circuit
/** id : foreuse ; lieu : place du vrai coffret, avec lieu.champ ; marche : toujours en route, pour la vue d'ensemble (câble et moteur : alimentation()). */
export function commande({ P, T }, { id = 'stm-1500', lieu = null, marche = false }) {
  const s = SCHEMAS[id], L = lieu || SEUL(), { c, X, Z, k } = L.coffret, base = new THREE.Matrix4().makeBasis(X, V(0, 1), Z).scale(V(k, k, k)).setPosition(c);
  const dans = (...o) => { const g = net(groupe(...o)); g.applyMatrix4(base); return g; }, monde = (x, y, z) => V(x, y, z).applyMatrix4(base);
  const champ = lieu ? L.champ : seulChamp(s.champ), etiquette = planche([...s.porte, ...s.comp, ...s.champ].map((q) => q[0])), pose = new Map(), majs = [], fils = [];
  const FOND = -0.085;

  P('Coffret', dans(en(boite(0.62, 0.82, 0.006, N.fond), 0, 0, FOND - 0.004), en(boite(0.62, 0.2, 0.006, N.fond), 0, 0.55, FOND - 0.004), ...[[0, 0.41, 0.62, 0.008], [0, -0.41, 0.62, 0.008], [-0.31, 0, 0.008, 0.82], [0.31, 0, 0.008, 0.82], [0, 0.65, 0.62, 0.006], [0, 0.45, 0.62, 0.006], [-0.31, 0.55, 0.006, 0.2], [0.31, 0.55, 0.006, 0.2]].map(([x, y, w, h]) => en(boite(w, h, 0.02, N.gris), x, y, FOND + 0.006))));
  const ajouter = (q, z) => {
    const [rep, type, x, y, nom, , cond, plus] = q, o = COMPOSANTS[type](plus), l = etiquette(rep, Math.min(0.066, Math.max(0.03, o.w * 1.05, rep.length * 0.0072)));
    o.g.position.set(x * CM, y * CM, z); if (l) { l.position.set(0, type === 'tore' ? 0.052 : -o.h / 2 - 0.009, 0.02); o.g.add(l); }
    P(piece(rep, nom), dans(o.g)); pose.set(rep, { x: x * CM, y: y * CM, h: o.h, w: o.w }); majs.push([o, cond]);
  };
  for (const q of s.comp) ajouter(q, FOND + 0.022); for (const q of s.porte) ajouter(q, FOND + 0.004);

  // ---- fils : à angle droit, dans l'épaisseur entre la plaque et les composants, chacun à sa hauteur
  let rang = 0; const entreeY = -0.41;
  const chemin = (a, b, i) => {
    const A = pose.get(a) || { x: s.entree * CM + (s.entree > 0 ? -0.03 : 0.03), y: entreeY, h: 0, w: 0 }, B = pose.get(b), z = FOND + 0.006 + (i % 4) * 0.0035, d = ((i % 7) - 3) * 0.0045;
    const haut = A.y > B.y + 0.03, bas = A.y < B.y - 0.03, ya = A.y + (bas ? 1 : -1) * A.h / 2, yb = B.y + (haut ? 1 : -1) * B.h / 2, xa = A.x + d, xb = B.x + d * 0.8, m = haut || bas ? (ya + yb) / 2 + d : Math.min(ya, yb) - 0.022 + d;
    const Q = [[xa, ya], [xa, m], [xb, m], [xb, yb]].filter(([x, y], j, l) => !j || Math.hypot(x - l[j - 1][0], y - l[j - 1][1]) > 0.002);
    return Q.map(([x, y]) => monde(x, y, z).toArray());
  };
  const CIR = new Map();
  for (const [cir, cond, ...l] of s.fils) for (const f of l) { const n = f.split('>'); for (let i = 1; i < n.length; i++) {
    const pts = droit(chemin(n[i - 1], n[i], rang++), 0.006 * k), t = net(tuyau(pts, 0.0021 * k, VIF[cir])), g = marche ? null : net(grains(pts, GRAIN[cir], 0.0038 * k)); fils.push([t, g, cir, cond]);
    if (!CIR.has(cir)) CIR.set(cir, []); CIR.get(cir).push(t); if (g) CIR.get(cir).push(g);
  } }
  for (const [cir, o] of CIR) P(`Circuit : ${CIRCUITS[cir][1]}`, ...o);

  // ---- trois phases
  const phases = [], groupes = { v0: [], v600: [], run: [] };
  const trois = (pts, r, cond, ou) => pts.forEach((q, i) => { const t = net(tuyau(q, r, PH[i])), g = marche ? null : net(grains(q, PHG[i], r * 1.7)); phases.push([t, g, i, cond]); ou.push(t); if (g) ou.push(g); });
  for (const [cond, l, e] of s.force) trois([-1, 0, 1].map((d) => droit(l.map(([x, y]) => monde((x + d * e) * CM, (y + d * e) * CM, FOND + 0.03 + d * 0.006).toArray()), 0.012 * k)), 0.0042 * k, cond, groupes[cond] || groupes.run);
  P('Trois phases : arrivée', ...groupes.v0); P('Trois phases : coffret', ...groupes.v600); P('Trois phases : vers le moteur', ...groupes.run);

  // ---- appareils de la foreuse, avec leur câble
  const sol = lieu ? s.yc : -0.02; let n = 0;
  for (const [rep, type, , nom, , cir, cond] of s.champ) {
    const p = champ.get(rep); if (!p) continue;
    const mot = type === 'moteur', x0 = mot ? (cond === 'runC' ? s.sortieC : s.sortie) * CM : (((n * 2.3) % 40) - 20) * CM; n++;
    if (!(mot && marche && cond === 'run')) {
      const d = lieu ? 0.012 * (n % 6) : 0.007 * n, A = monde(x0, -0.41, FOND + 0.02), y = lieu ? Math.min(sol + d, A.y - 0.03) : A.y - 0.03 - d, Q = lieu ? [A, A.clone().setY(y), V(A.x, y, p.z + d), V(p.x + d, y, p.z + d), p.clone()] : [A, A.clone().setY(y), V(0.045 + d, y, A.z), V(0.045 + d, p.y - (mot ? 0.12 : 0.07) , A.z), V(p.x, p.y - (mot ? 0.12 : 0.07), A.z), V(p.x, p.y - 0.02, A.z)];
      const pts = droit(Q.filter((q, i) => !i || q.distanceTo(Q[i - 1]) > 0.004).map((q) => q.toArray()), 0.03);
      if (mot) { const e = 0.009 * k, t = []; trois([-1, 0, 1].map((i) => pts.map(([a, b, z]) => [a + i * e, b, z + i * e * 0.6])), 0.0055 * k, cond, t); P(`Câble : ${nom}`, ...t); }
      else { const t = net(tuyau(pts, (lieu ? 0.0075 : 0.003) , VIF[cir])), g = marche ? null : net(grains(pts, GRAIN[cir], lieu ? 0.014 : 0.0055)); fils.push([t, g, cir, cond === 'arret' ? 'sur' : cond]); P(`Câble : ${nom}`, t, ...(g ? [g] : [])); }
    }
    if (lieu) { // sur la foreuse, la vraie pièce est déjà là : une bague lumineuse la montre
      if (mot && marche) continue;
      const r = maille(new THREE.SphereGeometry(0.045, 16, 12), VIF[cir] || PH[0]), b = maille(new THREE.TorusGeometry(0.09, 0.011, 10, 36), VIF[cir] || PH[0]); const g = net(groupe(r, b)); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 0, 1), Z); P(piece(rep, nom), g);
      majs.push([{ maj: (on, e, t) => { const m = type === 'au' ? (on ? LED.rouge : VIF[cir]) : on ? VIF[cir] || PH[0] : MORT; teinter(r, m); teinter(b, m); g.scale.setScalar(on ? 1 + 0.18 * Math.sin(t * 5) : 1); } }, cond]);
    } else { const o = COMPOSANTS[type](), l = etiquette(rep, 0.085); o.g.position.copy(p); if (l) { l.position.set(0, -o.h / 2 - 0.016, mot ? 0.08 : 0.03); o.g.add(l); } P(piece(rep, nom), net(o.g)); majs.push([o, cond]); }
  }
  // ---- défaut : là où il se produit
  const eclat = maille(new THREE.OctahedronGeometry(0.016 * k, 0), new THREE.MeshBasicMaterial({ color: 0xff2d1f })); eclat.position.copy(monde(s.sortie * CM, -0.375, FOND + 0.05)); if (!marche) P(s.tore ? 'Fuite à la terre' : 'Moteur surchargé', net(groupe(eclat)));

  T((t0) => {
    const t = marche ? TEMPS.sorties + (Math.sin(t0 * 0.9) > 0 ? 1 : 2.5) : t0 % TEMPS.fin, e = etat(t, s), onde = t0 * TAU * 0.75; e.tore = s.tore;
    for (const [o, cond] of majs) o.maj(!!e[cond], e, t0, true);
    for (const [f, g, cir, cond] of fils) { teinter(f, e[cond] ? VIF[cir] : MORT); if (g) { g.visible = !!e[cond]; if (g.visible) g.avancer((t0 * 0.09 * (k > 0.7 ? 1 : k)) / g.L); } }
    for (const [f, g, i, cond] of phases) { const on = !!e[cond]; teinter(f, on ? PH[i] : MORT); if (g) { const va = on && (e.run || e.runC); g.visible = va; if (va) g.avancer(((0.045 * (e.force || 0.8)) / g.L) * Math.sin(onde - (i * TAU) / 3)); } }
    eclat.visible = e.faute; eclat.scale.setScalar(0.8 + 0.5 * Math.abs(Math.sin(t0 * 23)));
  });
}
commande.vue = [0.12, 0.12, 1];
/** Coins serrés : un point de part et d'autre de chaque angle, pour des fils droits. */
function droit(p, r) {
  const v = p.map((q) => V(...q)), out = [v[0]];
  for (let i = 1; i < v.length - 1; i++) { const a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), q = Math.min(r, a.length() * 0.4, b.length() * 0.4); out.push(v[i].clone().add(a.setLength(q)), v[i].clone().add(b.setLength(q))); }
  out.push(v.at(-1)); return out.map((q) => q.toArray());
}
function grains(pts, m, r) { const L = courbe(pts).getLength(), f = flux(pts, m, { n: Math.min(40, Math.max(2, Math.round(L / (r * 14)))), r }); f.L = L; return f; }
