// Mode Systèmes : chaque boyau étiqueté et chaque pièce de la machine rangés par fonction, puis coloriés, le reste estompé.
// Les étiquettes (userData.circuit, circuitLabel, circuitFrom, circuitTo) viennent des modèles ; la première règle qui convient l'emporte.
import * as THREE from 'three';

/** [id, nom, couleur, texte, règle des boyaux, règle des pièces] */
const REGLES = [
  ['incendie', "Extinction d'incendie", '#ff5a36', "Éteint un feu dans le compartiment moteur : bouteille, déclencheurs et buses.", /extinct|incendie/i, /extinct|incendie|buse/i],
  ['moteur', 'Moteur diesel', '#a9743a', "Carburant, admission d'air, refroidissement et échappement du moteur qui déplace la machine.", /carburant|eau de refroid|eau-moteur|air-moteur|admission d'air du moteur|échappement|suralimentation/i, /diesel(?! emission)|moteur cat|module du moteur|carburant|radiateur|échappement|hatz|vase d'expansion/i],
  ['graissage', 'Graissage et lubrification', '#8fbf4a', "L'huile ou la graisse atteint les roulements, la transmission et les axes, puis revient au carter.", /graiss|lubrif|reniflard|^event|transmission → couvercle|couvercle et|huile filtrée|vers le filtre$|^du-gr/i, /graiss|reniflard|lubrif/i],
  ['electrique', 'Électricité et commande', '#f2c230', "Alimentation du moteur électrique, boîtes de jonction, commandes et capteurs.", /^(?!.*(treuil|palan)).*(câble|faisceau|électr|capteur|mesure|prise de pression)/i, /électri|console|pupitre|commande|jonction|batterie|démarreur|interrupteur|arrêt d'urgence|télécommande|tableau de bord|capteur|alternateur/i],
  ['mandrin', 'Mandrin et serre-tiges', '#f08a1c', "Les ressorts (ou l'azote) serrent la tige ; l'huile sous pression la libère. Les deux ne s'ouvrent jamais ensemble.", /mandrin|serre-tige|porte-tige|\bserrage|plaque de retenue|fourrure de centrage|centreur|slip/i, /mandrin|serre-tige|porte-tige|centreur|plaque coulissante|slip plate|mâchoire/i],
  ['tiges', 'Manutention des tiges', '#b46bd6', "Amène les tiges une à une sur l'axe du trou et les retient pendant le vissage.", /manipulateur|carrousel|barillet|bras (de|à) tige|pince|RHP1|RHT1|P140|chargeur/i, /manipulateur|carrousel|bras de tige|pince|rampe à tiges|râtelier|chargeur/i],
  ['treuil', 'Treuil à câble', '#c9772b', "Le moteur du treuil enroule ou déroule le câble qui remonte le tube intérieur.", /treuil|palan/i, /treuil|\bpalan\b/i],
  ['avance', 'Avance de la tête', '#e8463a', "Pousse la tête vers le trou et la retient dans l'autre sens. L'huile entre d'un côté du vérin et sort de l'autre.", /^(?!.*(pompe 74|cloison vers)).*avance(?!ment)|recul\b|retenue et|poussée|hold/i, /vérin d'avance|avance et mât|chariot|table coulissante|table supérieure|table de forage|feed cyl|soupape d'avance|avance de/i],
  ['positionnement', 'Positionnement du mât', '#3fa7d6', "Lève, tourne, incline et appuie le mât avant de forer ; les valves de retenue gardent la position.", /bascul|pivot|glissi|tilt|relevage|positionneur|appui|extension|translation du mât|couronne|élinde|stinger|sélecteur|coulisse|^mat\b|swing|slideover|déflecteur|déviateur|inclinaison|groupe → foreuse|boyau 1\/2 po/i, /bascul|positionneur|inclinaison|pivot|glissement|actionneur rotatif|vis sans fin|tilt|pont tournant|jambe|couronne|élinde|bras de positionnement|vérins? d'appui/i],
  ['rotation', 'Rotation de la tête', '#d13ea8', "Fait tourner les tiges. L'huile entre par A et sort par B ; en inversant, la tête tourne dans l'autre sens. Le drain ramène les fuites internes.", /rotation|^m[12]$/i, /tête de|tête x|rotation de|dispositif de rotation|unité de rotation|top drive|rotation motor/i],
  ['stabilisateurs', 'Stabilisateurs', '#7a8cff', "Lèvent et calent la machine. Une valve garde l'huile dans chaque vérin, même si un boyau lâche.", /stabilisateur|patte|jack/i, /stabilisateur|jack|patte/i],
  ['translation', 'Translation, freins et direction', '#34b38a', "Déplace la machine : moteurs des chenilles ou des roues, freins à ressorts desserrés par l'huile, direction.", /translation|chenille|direction|frein|moteurs? de roue/i, /chenille|roue\b|roues\b|direction\b|frein|essieu|pont a|réducteur de roue|translation|déplacement/i],
  ['air', "Air comprimé", '#6fd8ee', "L'air de la mine est comprimé, refroidi, puis envoyé au marteau : il fait frapper le piston et remonte les déblais.", /\bair\b|refoulement du comp|comprim|déchargeur|marche à vide/i, /compresseur|surpresseur|booster|prise d'air|joint tournant d'air|\bair\b/i],
  ['eau', 'Eau de forage', '#2f8fe8', "La pompe envoie l'eau par l'émerillon et les tiges : elle refroidit l'outil et remonte les boues.", /\beau\b/i, /\beau\b|waterpack|malaxeur|émerillon/i],
  ['groupe', "Groupe hydraulique : pression, retour et drains", '#ff4d3d', "Les pompes aspirent l'huile du réservoir et l'envoient aux distributeurs. Elle revient par le refroidisseur et les filtres.", /./, /^(?!.*(surpresseur|compresseur|\bair\b|graisse|pompe à eau|diesel)).*(pompe|réservoir hydr|refroidisseur|filtre|distributeur|collecteur|power pack|groupe (hydr|de puissance|de pompage)|moteur électrique|\bvannes)/i],
];
const RETOUR = /retour|aspiration|fuites|décharge|\bT\b/i, DRAIN = /drain|fuites/i;
const CODE = /^[A-Z]?P?\d{3}[A-Z]*\.|^r (male|fem)|^P\d{3} |^te[AB]$|^m\d$|_|^P\d{3}\w*$/;
const lisible = (s) => (s && !CODE.test(s) ? s.replace(/\s*\((supposé|rang supposé|hypothèse)[^)]*\)/i, '').trim() : null);

// noms anglais des feuilles, traduits
const FR = {
  'feed cylinder': "Vérin d'avance",
  'extension feed cylinder': "Vérin d'extension de l'avance",
  'diesel engine': 'Moteur diesel',
  'diesel engine (hatz)': 'Moteur diesel Hatz',
  'rock drill oil pump lubrificator': 'Graisseur du marteau',
  'air cooler': "Refroidisseur d'huile",
  'air after cooler': "Refroidisseur final d'air",
  'air filter assembly': 'Filtre à air',
  'air filter element': 'Cartouche du filtre à air',
  'atmosphere air filter assembly': "Filtre d'admission d'air",
  'atmosphere air filter element': "Cartouche du filtre d'admission",
  'air mine pressure gauge 0-300 psi': "Manomètre de l'air de la mine, 0 à 300 lb/po²",
  'drill air pressure gauge 0-600 psi': "Manomètre de l'air de forage, 0 à 600 lb/po²",
  'air pressure regulator': "Régulateur de pression d'air",
  'air regulator gauge': 'Manomètre du régulateur',
  'air receiver': "Réservoir d'air",
  'booster': 'Surpresseur',
  'booster base plate': 'Plaque de base du surpresseur',
  'booster exhaust manifold': 'Collecteur de refoulement du surpresseur',
  'booster flywheel': "Volant d'inertie du surpresseur",
  'electrical console frame': 'Châssis de la console électrique',
  'electrical console ip67': 'Console électrique IP67',
  'rotary actuator pivot bushing': "Coussinet de pivot de l'actionneur rotatif",
  'slip plate cylinder': 'Vérin de la plaque de retenue',
  'slip plate for 3 1/2" rod': 'Plaque de retenue, tige de 3 1/2 po',
};

/** Range boyaux et pièces d'un modèle : [{ id, nom, couleur, texte, boyaux: [{ o, meshes, label, de, a, couleur }], pieces: [{ chemin, nom, objets }] }]. */
export function lireSystemes(root, nomDe) {
  const S = REGLES.map(([id, nom, couleur, texte, rc, rp]) => ({ id, nom, couleur, texte, rc, rp, boyaux: [], pieces: [] }));
  const pose = (o) => { const c = o.userData.circuit, l = o.userData.circuitLabel || ''; return S.find((s) => s.rc.test(l) || (s.id !== 'groupe' && s.rc.test(c.replace(/^(du|dr|u6)-/, '')))); };
  const visite = (o, chemin) => {
    if (o.userData.circuit) {
      const s = pose(o), l = o.userData.circuitLabel || o.userData.circuit, meshes = [];
      o.traverse((q) => { if (q.isMesh && !q.userData.isEdges) meshes.push(q); });
      const couleur = s.id === 'groupe' ? (DRAIN.test(l) ? '#2fae5b' : RETOUR.test(l) ? '#2f74ea' : s.couleur) : DRAIN.test(l) ? '#2fae5b' : s.couleur;
      s.boyaux.push({ o, meshes, label: l.replace(/^Hydraulique : /, ''), de: lisible(o.userData.circuitFrom), a: lisible(o.userData.circuitTo), couleur, inverse: /aspiration/i.test(l) && /pompe/i.test(o.userData.circuitFrom || '') });
      return;
    }
    let ch = chemin;
    if (o.userData.partRef != null && o !== root) {
      ch = [...chemin, o.userData.partRef];
      const brut = nomDe(ch, o), nom = brut && (FR[brut.toLowerCase()] || brut);
      if (nom) for (const s of S) if (s.rp.test(nom) && !/avec diesel|hood|garde moyeux|boulon|bolt|rondelle|washer|raccord|boyau|flexible|autocollant|étiquette|decal|antenna|couvercle|guard|bracket|spacer|mount|pin\b|screw|fitting|support|plaque de protection/i.test(nom)) {
        // une pièce posée plusieurs fois (roue, chenille) garde le même repère : une ligne, plusieurs objets
        const c = ch.join('>'), p = s.pieces.find((p) => c === p.cle || c.startsWith(p.cle + '>'));
        if (!p) s.pieces.push({ chemin: ch, cle: c, nom, objets: [o] }); else if (c === p.cle && !p.objets.some((q) => q === o.parent)) p.objets.push(o);
      }
    }
    for (const e of o.children) visite(e, ch);
  };
  visite(root, []);
  return S.filter((s) => s.boyaux.length || s.pieces.length);
}

const _v = new THREE.Vector3();
/**
 * Abscisse (m) le long de chaque boyau d'un maillage, posée dans uv1 : plus court chemin sur la surface, depuis le bout du premier sommet.
 * Un maillage peut fondre plusieurs boyaux et leurs embouts : morceaux = [{ sommets, L, a, b }] (a et b : sommets des deux bouts).
 */
export function abscisse(mesh) {
  const g = mesh.geometry;
  if (g.userData.abscisse) return g.userData.abscisse;
  const P = g.attributes.position, n = P.count, id = new Int32Array(n), cle = new Map();
  g.computeBoundingBox();
  const pas = Math.max(1e-6, g.boundingBox.getSize(_v).length() * 2e-5), rep = []; let m = 0;
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) / pas)},${Math.round(P.getY(i) / pas)},${Math.round(P.getZ(i) / pas)}`; if (!cle.has(k)) { cle.set(k, m++); rep.push(i); } id[i] = cle.get(k); }
  const V = Array.from({ length: m }, () => []), I = g.index, nt = I ? I.count : n;
  for (let t = 0; t + 2 < nt; t += 3) { const a = id[I ? I.getX(t) : t], b = id[I ? I.getX(t + 1) : t + 1], c = id[I ? I.getX(t + 2) : t + 2]; V[a].push(b, c); V[b].push(a, c); V[c].push(a, b); }
  const d = new Float64Array(m).fill(Infinity), ecart = (a, b) => Math.hypot(P.getX(rep[a]) - P.getX(rep[b]), P.getY(rep[a]) - P.getY(rep[b]), P.getZ(rep[a]) - P.getZ(rep[b]));
  const onde = (f, s) => { for (const i of f) d[i] = Infinity; d[s] = 0; let q = [s]; while (q.length) { const r = []; for (const a of q) for (const b of V[a]) { const e = d[a] + ecart(a, b); if (e < d[b] - 1e-7) { d[b] = e; r.push(b); } } q = r; } let loin = s; for (const i of f) if (d[i] > d[loin]) loin = i; return loin; };
  const vu = new Uint8Array(m), morceaux = [];
  for (let i = 0; i < m; i++) {
    if (vu[i]) continue;
    const f = [i]; vu[i] = 1; for (let k = 0; k < f.length; k++) for (const b of V[f[k]]) if (!vu[b]) { vu[b] = 1; f.push(b); }
    const a = onde(f, i), b = onde(f, a), L = d[b], inverse = ecart(i, a) > ecart(i, b);
    if (inverse) for (const k of f) d[k] = L - d[k];
    morceaux.push({ f, L, a: rep[inverse ? b : a], b: rep[inverse ? a : b] });
  }
  const uv = new Float32Array(2 * n), numero = new Int32Array(m); morceaux.forEach((q, k) => { for (const i of q.f) numero[i] = k; q.sommets = []; delete q.f; });
  for (let i = 0; i < n; i++) { uv[2 * i] = d[id[i]]; morceaux[numero[id[i]]].sommets.push(i); }
  g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
  return (g.userData.abscisse = { uv, morceaux });
}
/** Bande claire qui se répète le long du boyau : elle avance avec offset.x. */
let bande = null;
function image() {
  if (bande) return bande;
  const c = document.createElement('canvas'); c.width = 128; c.height = 4; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 0);
  for (const [a, v] of [[0, 105], [0.35, 105], [0.72, 255], [0.8, 255], [0.84, 105], [1, 105]]) g.addColorStop(a, `rgb(${v},${v},${v})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 4); return (bande = c);
}
export function matiereFlux(couleur, inverse, periode) {
  const t = new THREE.CanvasTexture(image()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.channel = 1; t.repeat.set(inverse ? -1 / periode : 1 / periode, 1); t.colorSpace = THREE.NoColorSpace;
  const c = new THREE.Color(couleur);
  return new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.55), roughness: 0.4, metalness: 0, emissive: c, emissiveMap: t, emissiveIntensity: 0.85 });
}
/** Fluide d'un boyau selon son étiquette, pour la vue des mécanismes : { cle, couleur, inverse } ; null pour un câble ou un tuyau du moteur diesel. */
export function fluideDe(systeme, h) {
  if (/^(electrique|incendie|moteur)$/.test(systeme.id)) return null;
  if (systeme.id === 'graissage') return { cle: 'graissage', couleur: '#e0a030', inverse: h.inverse };
  if (systeme.id === 'eau') return { cle: 'eau', couleur: '#35a7e8', inverse: false };
  if (systeme.id === 'air') return { cle: 'air', couleur: '#7fd6ec', inverse: false };
  if (DRAIN.test(h.label)) return { cle: 'drain', couleur: '#2fae5b', inverse: false };
  if (RETOUR.test(h.label)) return { cle: 'retour', couleur: '#2f74ea', inverse: h.inverse };
  const b = /(^|[\s(,:])B\d?($|[\s),:.])|recul|rentrée|rentrer/.test(h.label); // l'huile revient par B pendant qu'elle pousse par A
  return b ? { cle: 'retour', couleur: '#2f74ea', inverse: true } : { cle: 'pression', couleur: '#f0382c', inverse: false };
}
export const ESTOMPE = new THREE.MeshStandardMaterial({ color: 0xaab4be, roughness: 0.9, transparent: true, opacity: 0.1, depthWrite: false });
