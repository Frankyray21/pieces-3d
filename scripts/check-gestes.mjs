// Contrôle des gestes de la page « Simulation » (STM-1500, DR1500-U, Cubex MRI 5200), sans navigateur ni dessin : joue
// des cycles complets, image par image (60 images/s), et vérifie
//   - à-coups : aucune articulation des deux travailleurs et aucun objet visible ne fait, d'une image à l'autre, un pas
//     plus grand de 2 cm que ceux des images voisines (la tige neuve comptée dans le train, décalée d'une longueur de
//     tige exacte, ne se voit pas : elle est exclue) ;
//   - rack à tiges : le nombre de tiges ne monte jamais, et une tige qui en part est reprise au même endroit par une
//     autre pièce (dans les mains, sur le support, dans le train) : rien n'apparaît ni ne disparaît ;
//   - fin : quand le rack est vide, la séquence finit (m.fini) et reste où elle est ; recommencer() remet le départ ;
//   - mains : une main qui tient a le poignet à moins de 3 cm de sa prise ;
//   - pieds : la cheville ne passe pas à plus de PIED_BAS cm sous le sol qui est sous elle ;
//   - porte de la clôture (STM-1500, DR1500-U) : la porte en 3D, le panneau (« Porte de l'enceinte », « Hydraulique »,
//     voyant), la ligne « En ce moment » et la consigne disent la même chose à chaque instant ; personne dans
//     l'enceinte porte verrouillée ; la broche ne tourne que porte verrouillée.
//
// Usage : node scripts/check-gestes.mjs [stm-1500] [dr1500-u] [cubex-mri-5200] [--cycles=3] [--ips=60] [--sans-objets]
// (--cycles=99 : jusqu'à la fin de la séquence ; --depuis=10 : les 10 premiers cycles passent sans être regardés)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import * as THREE from 'three';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODULES = { 'stm-1500': 'stm-1500.js', 'dr1500-u': 'dr1500.js', 'cubex-mri-5200': 'cubex-5200.js' };
const options = process.argv.slice(2), opt = (n, d) => Number(options.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d);
const machines = options.filter((a) => !a.startsWith('--')), CYCLES = opt('cycles', 3), DEPUIS = opt('depuis', 0), IPS = opt('ips', 60), OBJETS = !options.includes('--sans-objets');
const ACCEL = 60; // (forage accéléré ; les gestes restent en temps réel)
const SAUT = 0.02, MAIN = 0.03, PIED_BAS = 0.08, TIGE = 3.048;

// ------------------------------------------------------------ une machine à la fois, chacune dans son processus
if (machines.length !== 1) {
  const { spawnSync } = await import('node:child_process');
  let echec = 0;
  for (const id of machines.length ? machines : Object.keys(MODULES)) echec |= spawnSync(process.execPath, [fileURLToPath(import.meta.url), id, ...options.filter((a) => a.startsWith('--'))], { stdio: 'inherit' }).status ? 1 : 0;
  process.exit(echec);
}
const id = machines[0];
if (!MODULES[id]) { console.error(`machine inconnue : ${id} (${Object.keys(MODULES).join(', ')})`); process.exit(2); }

// ------------------------------------------------------------ faux navigateur (toiles et images vides, fichiers de public/)
const G = globalThis, rien = () => {};
const contexte = (canvas) => new Proxy({ canvas }, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'measureText') return (s) => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
    if (k === 'getImageData') return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(128) });
    if (k === 'createImageData') return (w, h) => (typeof w === 'object' ? { width: w.width, height: w.height, data: new Uint8ClampedArray(w.width * w.height * 4) } : { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
    if (typeof k === 'string' && /Gradient$|createPattern/.test(k)) return () => ({ addColorStop: rien });
    if (k === 'isPointInPath') return () => false;
    return rien;
  },
  set(t, k, v) { t[k] = v; return true; },
});
const element = (nom) => {
  const e = { tagName: String(nom).toUpperCase(), style: { setProperty: rien }, width: 300, height: 150, children: [], dataset: {}, classList: { add: rien, remove: rien, toggle: rien, contains: () => false },
    addEventListener(t, f) { if (t === 'load' && nom === 'img') setTimeout(() => f.call(e, {}), 0); }, removeEventListener: rien, setAttribute: rien, getAttribute: () => null, removeAttribute: rien, append: rien, remove: rien, insertBefore: rien,
    appendChild: (c) => c, removeChild: (c) => c, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, width: 300, height: 150 }), toDataURL: () => 'data:,', toBlob: (f) => f(null) };
  if (nom === 'canvas') e.getContext = (t) => (/webgl/.test(t) ? null : (e.contexte ||= contexte(e)));
  return e;
};
// (dossier de la page dans public/ : celui qui porte les modèles de la place de travail)
const DOSSIER = fs.readdirSync(path.join(RACINE, 'public')).find((d) => fs.existsSync(path.join(RACINE, 'public', d, 'plancher/place-travail.glb')));
const ADRESSE = `http://localhost/pieces-3d/${DOSSIER}/`;
G.window = G; G.self = G;
G.document = { createElement: element, createElementNS: (n, t) => element(t), baseURI: ADRESSE, body: element('body'), documentElement: element('html'), head: element('head'), addEventListener: rien, removeEventListener: rien, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
G.addEventListener = rien; G.removeEventListener = rien;
G.matchMedia = () => ({ matches: false, addEventListener: rien, removeEventListener: rien });
G.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0);
G.localStorage = { getItem: () => null, setItem: rien, removeItem: rien };
Object.assign(G, { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, screen: { width: 1280, height: 720 }, location: new URL(ADRESSE) });
G.ImageData ??= class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } };
G.createImageBitmap = async () => ({ width: 4, height: 4, close: rien });
G.HTMLCanvasElement ??= class {}; G.HTMLImageElement ??= class {}; G.ImageBitmap ??= class {};
G.ProgressEvent ??= class { constructor(t, o) { this.type = t; Object.assign(this, o); } };
G.Image ??= class { constructor() { this.width = 1; this.height = 1; } set src(v) { setTimeout(() => (this.onload || this.onerror)?.({}), 0); } addEventListener(t, f) { if (t === 'load') setTimeout(() => f.call(this, {}), 0); } removeEventListener() {} };
const fetchVrai = G.fetch;
G.fetch = async (r, o) => {
  const u = typeof r === 'string' ? r : r.url ?? String(r);
  if (/^(blob|data):/.test(u)) return fetchVrai(r, o);
  const f = path.join(RACINE, 'public', decodeURIComponent(new URL(u, ADRESSE).pathname.replace('/pieces-3d', '')));
  if (!f.startsWith(path.join(RACINE, 'public')) || !fs.existsSync(f)) { console.error(`fichier introuvable : ${u}`); return new Response('', { status: 404 }); }
  const b = fs.readFileSync(f);
  return new Response(b, { status: 200, headers: { 'Content-Length': String(b.length) } });
};

// ------------------------------------------------------------ machine (vite rend les modules ; les travailleurs sont gardés)
const FIN = 'return { objet, poser, oublier, articulations: J, mesures, pret };';
const PIED = 'out.pieds[i].set(x + Math.sin(yaw) * df, yp, z + Math.cos(yaw) * df);';
const suivi = { name: 'suivi-gestes', transform(code, nom) {
  if (!/simulation\/personnage\.js/.test(nom)) return null;
  if (!code.includes(FIN) || !code.includes(PIED)) throw new Error('personnage.js a changé : adapter scripts/check-gestes.mjs (FIN, PIED)');
  return code.replace(PIED, `${PIED} globalThis.__pied?.(i, yp - (sd ? solPied(sd, x, z, yaw, false) : sol(x, z)) - (th >= 0 ? TALON * Math.sin(th) + CHEVILLE * Math.cos(th) : H_PLANTE + PLANTE * Math.sin(-th) + (CHEVILLE - H_PLANTE) * Math.cos(th)));`)
    .replace(FIN, 'return (globalThis.__gens ??= {})[nom] = { objet, poser, oublier, articulations: J, mesures, pret, get derniere() { return derniere; } };');
} };
const vite = await createServer({ root: RACINE, configFile: false, plugins: [suivi], cacheDir: path.join(RACINE, 'node_modules/.vite-gestes'), logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
const { charger } = await vite.ssrLoadModule(`/src/simulation/${MODULES[id]}`);
const qualite = { niveau: 'basse', tactile: false, auto: false, appareil: 'ordinateur', raison: '', carteGraphique: null, dpr: 1, ombres: false, carte: 512, facettes: 0.5, particules: 300, aa: false, post: false, texture: 256, note: '' };
const m = await charger({ qualite, pause: async () => {}, progres: rien, compiler: async () => {}, profondeur: 150 });
// pièces du catalogue (tête du carottier, overshot), chargées après la scène : on les attend vraiment. Une durée fixe (2,5 s)
// les laissait hors du contrôle sur un ordinateur occupé (3,2 s mesurées, DR1500-U) : un saut de l'overshot passait sans être vu.
const recuperation = m.objet.getObjectByName('recuperation-cable'), attend = (ms) => new Promise((r) => setTimeout(r, ms));
const catalogueLa = () => { let la = !recuperation; recuperation?.traverse((o) => { la ||= /^P\d{3}/.test(o.name); }); return la; };
await attend(2500);
for (let n = 0; !catalogueLa() && n < 600; n++) await attend(200);
if (!catalogueLa()) { console.error(`${id} : les pièces du catalogue (tête, overshot) ne sont jamais arrivées`); process.exit(1); }
await attend(200); // (posées à la fin du même chargement)
const gens = G.__gens ?? {};

// ------------------------------------------------------------ relevés
let t = 0, tE = 0, cycle = 0, etape = m.etape;
const dt = 1 / IPS, defauts = new Map();
const quand = () => `cycle ${cycle + 1}, étape ${m.etape + 1} + ${tE.toFixed(2)} s`;
/** Note un défaut (un par sorte et par demi-seconde, avec le pire). */
function defaut(sorte, valeur, ou, texte) {
  const l = defauts.get(sorte) ?? defauts.set(sorte, []).get(sorte), d = l[l.length - 1];
  if (d && t - d.t < 0.5) { d.t = t; if (valeur > d.valeur) Object.assign(d, { valeur, ou, texte }); } else l.push({ t, valeur, ou, texte });
}
const pires = { corps: { v: 0, ou: '' }, objet: { v: 0, ou: '' }, main: { v: 0, ou: '' }, pied: { v: 0, ou: '' } };
const pire = (k, v, ou) => { if (v > pires[k].v) pires[k] = { v, ou }; };
/** À-coup d'un point suivi : pas de l'image d'avant, moins le plus grand des pas voisins. */
function acoup(s, d, sorte, nom) {
  if (s.d1 !== undefined && s.d2 !== undefined) {
    const ex = s.d1 - Math.max(s.d2, d);
    if (ex > 0.002 && Math.abs(s.d1 - TIGE) > SAUT) { pire(sorte, ex, `${nom}, ${s.ou}`); if (ex > SAUT) defaut(`${sorte} : à-coup de plus de 2 cm`, ex, s.ou, nom); }
  }
  s.d2 = s.d1; s.d1 = d; s.ou = quand();
}
// articulations des travailleurs
const points = [];
for (const [nom, p] of Object.entries(gens)) for (const [k, v] of Object.entries(p.articulations)) (Array.isArray(v) ? v : [v]).forEach((w, i) => {
  if (w?.isVector3 && k !== 'vise') points.push({ w, nom: `${nom}, ${k}${Array.isArray(v) ? (i ? ' droit' : ' gauche') : ''}`, p: new THREE.Vector3(), pret: false });
});
// objets : bouts de l'axe long de la boîte (pièce rigide), quelques sommets (géométrie refaite à chaque image), instances
const objets = [], _v = new THREE.Vector3(), _m = new THREE.Matrix4();
const racines = [m.objet, m.decor?.groupe].filter((o, i, a) => o?.isObject3D && a.indexOf(o) === i);
const nomDe = (o) => { const a = []; for (let x = o; x && a.length < 4; x = x.parent) if (x.name) a.unshift(x.name); return a.join('/') || o.type; };
if (OBJETS) for (const r of racines) r.traverse((o) => {
  if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return;
  o.geometry.computeBoundingBox();
  const b = o.geometry.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  if (!Number.isFinite(c.x + c.y + c.z + s.x + s.y + s.z)) return;
  const ax = s.x >= s.y && s.x >= s.z ? 'x' : s.y >= s.z ? 'y' : 'z', a = c.clone(), d = c.clone();
  a[ax] = b.min[ax]; d[ax] = b.max[ax];
  objets.push({ o, nom: nomDe(o), pts: [a, d], M: new Float64Array(16), P: null, visible: false, version: o.geometry.attributes.position.version });
});
const visible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
function relever(s) {
  const { o } = s, pos = o.geometry.attributes.position;
  if (o.isInstancedMesh) { const P = []; for (let i = 0; i < Math.min(o.count, 40); i++) { o.getMatrixAt(i, _m); P.push(new THREE.Vector3().setFromMatrixPosition(_m).applyMatrix4(o.matrixWorld)); } return P; }
  if (pos.version !== s.version) { s.souple = true; s.version = pos.version; }
  if (s.souple) { const P = []; for (let i = 0; i < 16; i++) P.push(new THREE.Vector3().fromBufferAttribute(pos, Math.floor((i / 16) * pos.count)).applyMatrix4(o.matrixWorld)); return P; }
  return s.pts.map((p) => p.clone().applyMatrix4(o.matrixWorld));
}
// porte : le battant en 3D (pièces mobiles de porte-cloture.js), le panneau, les textes, la place de l'aide-foreur
const battants = [];
m.decor?.groupe.traverse((o) => { if (o.isMesh && /_mobile$/.test(o.name)) battants.push(o); });
const aide = gens['aide-foreur']?.articulations;
let ferme0 = null, vuPorte = 0; const etats = new Set();
function porte() {
  const M = Object.fromEntries(m.mesures().map((l) => [l[0], l]));
  const P = M['Porte de l\'enceinte'], H = M['Hydraulique'];
  if (!P || !H) return;
  vuPorte++;
  const p = P[1], h = H[1], v = P[3], ok = p === 'verrouillée', ou = quand();
  const texte = [m.phase?.(), m.consigne?.()].filter(Boolean).join(' ¦ ');
  etats.add(`${p}/${h}/${v}`);
  const faux = (quoi) => defaut(`porte : ${quoi}`, 1, ou, `panneau : ${p}, hydraulique ${h}, voyant ${v} ; textes : ${texte}`);
  if ((h === 'permise') !== ok || (v === 'vert') !== ok) faux('le panneau se contredit');
  if (/porte ouverte/i.test(texte) && p !== 'ouverte') faux('un texte dit « porte ouverte »');
  if (/porte fermée et verrouillée|^Voyant vert|¦ Voyant vert/i.test(texte) && !ok) faux('un texte dit « verrouillée, voyant vert »');
  if (/voyant rouge/i.test(texte) && ok) faux('un texte dit « voyant rouge »');
  if (/hydraulique (ne marche|bloquée)/i.test(texte) && h !== 'bloquée') faux('un texte dit « hydraulique bloquée »');
  const dedans = aide && aide.bassin.x > X_PORTE + 0.15;
  if (dedans && ok) faux('l\'aide-foreur est dans l\'enceinte, porte verrouillée');
  if (dedans && /personne dans l'enceinte\.|tout le monde est dehors/i.test(texte)) faux('un texte dit « personne dans l\'enceinte »');
  if (battants.length) {
    const q = battants[0].matrixWorld;
    if (ok && !ferme0) ferme0 = q.clone();
    if (ferme0) {
      _m.copy(ferme0).invert().premultiply(q); // rotation du battant depuis la porte verrouillée
      const a = Math.acos(Math.max(-1, Math.min(1, (_m.elements[0] + _m.elements[5] + _m.elements[10] - 1) / 2))) * 180 / Math.PI;
      if ((ok || p === 'fermée') ? a > 1 : p === 'ouverte' ? a < 85 : a < 0.2 || a > 89.99) faux(`le battant est à ${a.toFixed(0)}° en 3D`);
    }
  }
}
const X_PORTE = -3; // ligne de la porte de la clôture (m, repère de la simulation : galerie des deux carottiers)

// racks à tiges (maillages instanciés de ce nom, dont le nombre change) : jamais une de plus, jamais une qui disparaît
const racks = objets.filter((s) => s.o.isInstancedMesh && /rack/i.test(s.nom)).map((s) => ({ s, n: s.o.count, P: null }));
if (OBJETS && !racks.length) defaut('rack : introuvable (nom changé ?)', 1, 'au départ', id);
const comptes = [];
function verifierRacks() {
  for (const r of racks) {
    const n = r.s.o.count, P = r.s.P;
    if (n > r.n) defaut('rack : des tiges apparaissent', n - r.n, quand(), `${r.s.nom} : ${r.n} → ${n}`);
    if (n < r.n && r.P && P) {
      comptes.push(`${r.s.nom.split('/').pop()} ${n} (${quand()})`);
      const reste = r.P.filter((a) => !P.some((b) => a.distanceTo(b) < SAUT));
      for (const a of reste) {
        const suite = objets.some((s) => s !== r.s && s.visible && s.P?.some((b) => a.distanceTo(b) < 0.03));
        if (!suite) defaut('rack : une tige disparaît', 1, quand(), `${r.s.nom}, à ${a.toArray().map((x) => x.toFixed(2)).join(' ; ')}`);
      }
    }
    r.n = n; r.P = P;
  }
}

// ------------------------------------------------------------ les cycles
G.__pied = (i, haut) => { const v = -haut; pire('pied', v, `${i ? 'droit' : 'gauche'}, ${quand()}`); if (v > PIED_BAS) defaut('pied sous le sol', v, quand(), i ? 'droit' : 'gauche'); };
const T0 = Date.now(); let images = 0;
// (--depuis : comme « Suivant » jusqu'au début de ce cycle, sans rien poser)
for (let k = 0; cycle < DEPUIS && !m.fini && k < 4e5; k++) { m.avancer(1 / 30, ACCEL); if (m.etape < etape) cycle++; etape = m.etape; }
m.avancer(0, ACCEL); m.poser(0);
for (const r of racks) r.n = r.s.o.count;
while (cycle < CYCLES && !m.fini) {
  m.avancer(dt, ACCEL); t += dt; tE += dt; images++;
  if (m.etape !== etape) { if (m.etape < etape) cycle++; etape = m.etape; tE = 0; }
  m.poser(t);
  for (const s of points) {
    if (!Number.isFinite(s.w.x + s.w.y + s.w.z)) { defaut('corps : valeur invalide', 1, quand(), s.nom); continue; }
    if (s.pret) acoup(s, s.p.distanceTo(s.w), 'corps', s.nom);
    s.p.copy(s.w); s.pret = true;
  }
  for (const [nom, p] of Object.entries(gens)) {
    const d = p.derniere;
    for (let i = 0; d && i < 2; i++) if (d.mains?.[i] && (d.poids?.[i] ?? 1) > 0.98) {
      const e = p.articulations.poignet[i].distanceTo(p.articulations.vise[i]);
      pire('main', e, `${nom}, ${i ? 'droite' : 'gauche'}, ${quand()}`);
      if (e > MAIN) defaut('main à plus de 3 cm de sa prise', e, quand(), `${nom}, main ${i ? 'droite' : 'gauche'}`);
    }
  }
  if (typeof m.mesures === 'function' && images % 3 === 0) { if (battants.length) m.decor.groupe.updateMatrixWorld(true); porte(); }
  if (!OBJETS) continue;
  for (const r of racines) r.updateMatrixWorld(true);
  for (const s of objets) {
    const v = visible(s.o);
    if (!v) { s.visible = false; s.d1 = s.d2 = undefined; continue; }
    const e = s.o.matrixWorld.elements; let pareil = s.visible && !s.o.isInstancedMesh && s.o.geometry.attributes.position.version === s.version;
    for (let i = 0; pareil && i < 16; i++) pareil = e[i] === s.M[i];
    if (pareil) { acoup(s, 0, 'objet', s.nom); continue; }
    s.M.set(e);
    const P = relever(s); let d = 0;
    if (s.visible && s.P?.length === P.length) for (let i = 0; i < P.length; i++) d = Math.max(d, P[i].distanceTo(s.P[i]));
    if (s.visible) acoup(s, d, 'objet', s.nom);
    s.P = P; s.visible = true;
  }
  verifierRacks();
}
if (m.fini) {
  // fin de la séquence : elle ne repart pas toute seule, une étape passée reste accessible, recommencer() remet le départ
  cycle++;
  const E = m.etape, tiges = () => m.mesures().find((l) => l[0] === 'Tiges')?.[1], fin = tiges();
  for (let i = 0; i < 600; i++) m.avancer(dt, ACCEL);
  if (!m.fini || m.etape !== E || tiges() !== fin) defaut('fin : la séquence repart toute seule', 1, quand(), `étape ${m.etape + 1}, ${tiges()} tiges`);
  m.allerEtape(1); if (m.fini || m.etape !== 1) defaut('fin : une étape passée ne se reprend pas', 1, quand(), `étape ${m.etape + 1}`);
  m.recommencer(); m.poser(t);
  const plein = racks.filter((r) => r.n !== r.s.o.count).length;
  if (m.fini || m.etape !== 0 || !plein) defaut('fin : « recommencer » ne remet pas le chantier', 1, quand(), `étape ${m.etape + 1}, ${plein} rack regarni`);
  console.log(`${id} : fin de la séquence au cycle ${cycle}, étape ${E + 1}, ${fin} tiges ; après « recommencer » : étape ${m.etape + 1}, ${tiges()} tiges`);
}
if (comptes.length) console.log(`  tiges qui restent : ${[...new Set(comptes)].join(', ')}`);
console.log(`${id} : ${Math.min(CYCLES, cycle)} cycle(s), ${t.toFixed(0)} s simulées, ${images} images, ${points.length} articulations, ${objets.length} objets (${((Date.now() - T0) / 1000).toFixed(0)} s de calcul)`);
const cm = (p) => `${(p.v * 100).toFixed(1)} cm${p.ou ? ` (${p.ou})` : ''}`;
console.log(`  pire à-coup du corps : ${cm(pires.corps)}`);
if (OBJETS) console.log(`  pire à-coup d'un objet : ${cm(pires.objet)}`);
console.log(`  pire main à côté de sa prise : ${cm(pires.main)}`);
console.log(`  pire pied sous le sol : ${cm(pires.pied)}`);
if (vuPorte) console.log(`  porte, panneau et textes comparés ${vuPorte} fois ; états vus : ${[...etats].join(', ')}`);
let n = 0;
for (const [sorte, l] of defauts) {
  n += l.length;
  console.log(`  ✗ ${sorte} : ${l.length} fois`);
  for (const d of l.sort((a, b) => b.valeur - a.valeur).slice(0, 8)) console.log(`      ${d.ou}${/porte/.test(sorte) ? '' : `, ${(d.valeur * 100).toFixed(1)} cm`} : ${d.texte}`);
}
console.log(n ? `${id} : ${n} défaut(s)` : `${id} : OK`);
await vite.close();
process.exit(n ? 1 : 0);
