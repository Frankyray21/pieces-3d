// Contrôle du contenu des fiches du catalogue (public/equipment/<id>/*.json et animations), sans navigateur : ce que dit
// une fiche doit être vrai et suivre le manuel. Chaque ligne cite la page du manuel qui fait foi.
//
// Usage : node scripts/check-fiches.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { etapes } from '../src/ui/features/_etapes.js';
import { pointsDeLaVue } from '../src/ui/features/_points.js';

const EQUIPEMENTS = join(import.meta.dirname, '..', 'public', 'equipment');
const lire = (eq, f) => JSON.parse(readFileSync(join(EQUIPEMENTS, eq, `${f}.json`), 'utf8'));
const avec = (f) => JSON.parse(readFileSync(join(EQUIPEMENTS, 'index.json'), 'utf8')).equipment.map((e) => e.id)
  .filter((eq) => existsSync(join(EQUIPEMENTS, eq, `${f}.json`)));
/** [équipement, équipement dont il prend le fichier] : une unité réelle reprend les données de sa machine (« stm-1500/entretien »). */
const EXTRAS = (f) => JSON.parse(readFileSync(join(EQUIPEMENTS, 'index.json'), 'utf8')).equipment
  .flatMap((e) => (e.extras || []).filter((x) => x.split('/').pop() === f).map((x) => [e.id, x.includes('/') ? x.split('/')[0] : e.id]));
let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };
const tableaux = (eq) => lire(eq, 'donnees').groupes.flatMap((g) => g.tableaux || []);

// ---------------------------------------------------------------- entretien (STM-1500, fiche d'inspection MA4657056)
{
  const e = lire('stm-1500', 'entretien'), graisseurs = e.points.filter((p) => p.type === 'graisseur');
  const textes = JSON.stringify(e.points);
  verifie(graisseurs.length > 0 && graisseurs.every((p) => /Avant le démarrage, groupe hydraulique arrêté/.test(JSON.stringify(p))),
    `STM-1500 : les ${graisseurs.length} graisseurs se graissent avant le démarrage, groupe hydraulique arrêté (MA4657056, item 16)`);
  verifie(!/rotation coupée/i.test(textes) && !!e.avant?.lien, 'STM-1500 : aucun point ne se contente de la rotation coupée ; le bandeau renvoie à la fiche MA4657056');
  verifie(e.points.some((p) => (p.marqueurs || []).some((m) => m.assemblage === 'P052')), 'STM-1500 : le graisseur du mandrin (P052, repère 1) a son point');
}

// ---------------------------------------------------------------- entretien : aucun point du manuel ne manque à la liste de la machine
for (const [eq, base] of EXTRAS('entretien')) {
  const { root, assemblies: A } = lire(eq, 'data'), points = lire(base, 'entretien').points;
  const lies = new Map(Object.entries(A).map(([id, a]) => [id, { children: a.parts.map((r) => r[4]?.link).filter((k) => k in A) }]));
  // Le pire cas, rien de dessiné : chaque point reste dans la liste, dit « pas dessiné ». Seul un assemblage qu'aucune liste n'appelle n'en est pas.
  const liste = pointsDeLaVue(points, lies, root, () => ({ objs: [], marks: [] })), sans = points.filter((p) => !liste.some((l) => l.def === p));
  const appele = (id) => [...lies.values()].some((a) => a.children.includes(id));
  verifie(liste.length > 0 && liste.every((l, i) => l.absent && l.n === i + 1) && sans.every((p) => p.assemblage in A && !appele(p.assemblage)),
    `${eq} : ${liste.length} points d'entretien sur la machine complète, sur ${points.length} au manuel${sans.length ? ` (${sans.map((p) => p.id).join(', ')} : assemblage qu'aucune liste n'appelle)` : ''}`);
}

// ---------------------------------------------------------------- graisseurs : chaque ligne de graisseur des listes de pièces a son point
for (const eq of avec('entretien')) {
  const points = lire(eq, 'entretien').points.filter((p) => p.type === 'graisseur');
  const lignes = Object.entries(lire(eq, 'data').assemblies).flatMap(([id, a]) => a.parts.filter((r) => /\bZERK\b|GREASE (NIPPLE|FITTING)|LUBRICATING NIPPLE|GRAISSEUR/i.test(r[3])).map((r) => [id, String(r[0])]));
  // Repéré par sa pièce, ou nommé par la 3D (points A à E de la STM-1500 : détails de la page 1.04, sans marqueur).
  const oublies = lignes.filter(([id, ref]) => !points.some((p) => (p.marqueurs || []).some((m) => m.assemblage === id && String(m.repere) === ref) || (p.assemblage === id && !p.marqueurs)));
  if (lignes.length) verifie(!oublies.length, `${eq} : ${lignes.length} lignes de graisseurs dans les listes, ${oublies.length ? `sans point d'entretien : ${oublies.map(([id, ref]) => `${id} réf. ${ref}`).join(', ')}` : "toutes avec leur point d'entretien"}`);
}

// ---------------------------------------------------------------- autocollants, graisse nommée et faux moteur (DU311)
for (const eq of ['du311', 'du311-std']) {
  const e = lire(eq, 'entretien'), marque = (mot) => e.points.filter((p) => p.titre.startsWith(`Repère de ${mot}`));
  const faux = [...marque('remplissage').filter((p) => /DRAIN|PRES|FILTER|GREASE/.test(p.lieu)), ...marque('vidange').filter((p) => !/DRAIN/.test(p.lieu))];
  const moteurs = tableaux(eq).filter((t) => t.titre === 'Moteurs').flatMap((t) => t.lignes);
  verifie(!faux.length && marque('remplissage').length >= 3, `${eq} : ${marque('remplissage').length} repères de remplissage ou de niveau, ${marque('vidange').length} de vidange, aucun pour une pression ou un filtre${faux.map((p) => ` ; ${p.lieu}`).join('')}`);
  verifie(moteurs.length > 0 && !moteurs.some((l) => /660 V/.test(l.v)), `${eq} : ${moteurs.length} moteurs, aucun à 660 V (coquille de la page 151 du DU311)`);
}
{
  const e = lire('du311-std', 'entretien');
  verifie(/UNIREX EP2.*GADUS S3 V220C 2.*page P174/.test(e.points.find((p) => p.id === 'G-P174-3').consigne) && !/ni lubrifiants/.test(e.note), 'DU311 : la graisse imprimée à la page 174 est dite sur les graisseurs du vérin rotatif, et la note ne dit plus que le manuel n\'en donne aucune');
}

// ---------------------------------------------------------------- noms français des assemblages et des schémas (toutes les machines)
for (const eq of ['stm-1500', 'lp12-4845', 'cubex-mri-5200', 'dr600-mu', 'du311', 'du311-std']) {
  const d = lire(eq, 'data'), tous = [...Object.entries(d.assemblies), ...d.documents.map((x) => [x.id, x])];
  const anglais = tous.filter(([, a]) => !a.titleFr || !a.title || (/^du311/.test(eq) && (a.titleFr === a.title || /\b(ASSY|ASSEMBLY|KIT|HOSE|PUMP|CYLINDER|TANK|FRAME|PANEL|BOX)\b/i.test(a.titleFr))));
  const pages = /^du311/.test(eq) ? Object.entries(d.sheetTitles).filter(([, t]) => /\b(ASSY|ASSEMBLY|KIT|VALVE|HOSE|PUMP|CYLINDER|TANK|SCHEMATICS?)\b/.test(t)) : [];
  verifie(!anglais.length && !pages.length, `${eq} : ${tous.length} assemblages et schémas nommés en français, le titre du manuel gardé à côté${anglais.map(([id, a]) => ` ; ${id} ${a.titleFr}`).join('')}${pages.map(([s, x]) => ` ; page ${s} ${x}`).join('')}`);
}

// ---------------------------------------------------------------- serre-tiges de pied (STM-1500, page 1.0) et ses 4 unités
const STM = ['stm-1500', 'stm1500-2873', 'stm1500-2877', 'stm1500-2884', 'stm1500-2885'];
for (const eq of STM) {
  const A = lire(eq, 'data').assemblies, l = ['P010', 'P013'].map((p) => A[p].parts.find((r) => /FOOT CLAMP BOYLES/.test(r[3])));
  verifie(l.every((r) => r?.[1] === 'UM-079-100A-12 HH' && r[3] === 'FOOT CLAMP BOYLES'), `${eq} : le serre-tiges de pied porte le numéro de la page 1.0, UM-079-100A-12 HH`);
  verifie(['UM-021-01-01 B', 'UM-021-01-02 N', 'UM-021-01-03 H', 'UM-021-01-04 BW'].every((pn, i) => A.P052.parts[i + 1][1] === pn), `${eq} : les quatre jeux de mâchoires du mandrin portent leur numéro entier, lettre comprise (page 2.6)`);
  verifie(/ne pas souder sur la tête/.test(A.P048.note) && /appeler Usinage Marcotte/.test(A.P052.note) && /Ne jamais utiliser sans eau/.test(A.P029.note), `${eq} : avertissements imprimés dits à la tête, au mandrin (page 2.4) et à l'émerillon d'eau (page 1.16)`);
}

// ---------------------------------------------------------------- réglages imprimés en anglais, dits en français (STM-1500, page 1.15, P043 et P044)
for (const eq of STM) {
  const d = lire(eq, 'data'), oeil = d.assemblies.P028.note || '', bras = d.documents.find((x) => x.id === 'P043').note || '';
  const trous = [10, 20, 30, 40, 50, 60, 70].map((a) => bras.match(new RegExp(`n° (\\d+) pour ${a}°`))?.[1]).join();
  verifie(/Bon passage[^.]* du côté où le câble sort\. Mauvais passage[^.]* par-dessus le tambour/.test(bras) && trous === '10,9,8,7,9,8,7', `${eq} : bras du treuil, bon passage du câble et trou de chaque angle, 10° à 70° (${trous || 'aucun'})`);
  verifie(/2\. Desserrer l'écrou JN1\. 3\. [^.]*éloigner la tête du serre-tiges de pied\. 4\. Serrer l'écrou JN1\. 5\. .*HP1000/.test(oeil), `${eq} : œil du vérin supérieur, les cinq étapes de la page 1.15, tête éloignée du serre-tiges à l'étape 3`);
  verifie(d.assemblies.P041.parts.filter((r) => /^UM-032-11[56]F$/.test(r[1])).every((r) => r[4]?.see?.join() === 'P043,P044'), `${eq} : les bras du treuil (P041) ouvrent leurs pages de réglage`);
  const cuve = d.assemblies.P072.parts.find((r) => r[1] === 'UM-064-301TD')[4];
  verifie(/page 4\.14\) écrit 150 gallons : vérifier sur le réservoir avant de commander/.test(cuve?.note) && /110 gal.*150 gallons/.test(d.specs.find(([l]) => l === 'Réservoir')[1]), `${eq} : réservoir hydraulique, 110 gal à la page 3.6 et 150 au schéma, à vérifier (P072, repère 10, et fiche technique)`);
  const b = ['13', '14', '15', '25'].map((ref) => d.assemblies.P079.parts.find((r) => r[0] === ref));
  verifie(b.every((r) => /page 4\.3.*50 Hz, sous l'accumulateur de 1 gal/.test(r[4]?.note)) && !/Non dessiné/.test(JSON.stringify(d.assemblies.P079)), `${eq} : les raccords du détail B (P079, repères 13, 14, 15 et 25) disent où ils sont dessinés, modèle 50 Hz`);
  const renvois = [['P010', 'FBRA-002-515ZZ', 'P019'], ['P068', 'UM-064-600PP', 'P071']], collecteur = d.assemblies.P071;
  verifie(renvois.every(([p, pn, page]) => d.assemblies[p].parts.find((r) => r[1] === pn)?.[4]?.see?.join() === page), `${eq} : le vérin d'inclinaison et le collecteur de retour ouvrent la page qui les détaille (« SEE PAGE 1.9 », « SEE DETAILS PAGE 3.5 »)`);
  verifie(/UM-064-600PN est devenu H2505H09003SFU.*UM-064-600P est devenu UM-064-600PP/.test(collecteur.note) && /UM-064-600PN/.test(collecteur.parts.find((r) => r[1] === 'H2505H09003SFU')?.[3]), `${eq} : les deux anciens numéros du collecteur (tableau de la page 3.5) mènent aux nouveaux`);
}

// ---------------------------------------------------------------- STM-1500 : consignes des pages 2.3, 3.3, 4.3 et 4.14, transmission Funk (P054 à P056), anciens numéros du treuil
for (const eq of STM) {
  const { assemblies: A, documents } = lire(eq, 'data'), doc = (id) => documents.find((x) => x.id === id), ligne = (p, pn) => A[p].parts.find((r) => r[1] === pn), sd25 = /AA11VO130 doit être réglée 500 psi plus haut que la soupape de décharge du distributeur SD25/;
  verifie(/aspiration de la pompe toujours au port « B ».*forer vers le haut, basculer la poignée de la valve 3 voies UM-10B-TR#6 \(réf\. 31\)/.test(A.P049.note) && ligne('P049', 'UM-10B-TR#6')[0] === '31', `${eq} : tête, aspiration au port B et valve 3 voies à basculer pour forer vers le haut (page 2.3)`);
  verifie([A.P069.note, ligne('P069', 'CT125504NPBBW22')[4]?.note].every((t) => /arbre doit être coupé, à 6 1\/8 po de la face de la bride/.test(t)) && /cartouche seule ou l'ensemble complet avec le bloc/.test(A.P079.note), `${eq} : arbre d'un moteur neuf à couper (page 3.3), cartouche seule ou bloc complet à préciser (page 4.3)`);
  verifie(sd25.test(doc('P096').note) && [ligne('P069', 'A11VO130'), ligne('P079', 'SD25')].every((r) => sd25.test(r[4]?.note) && r[4].see?.join() === 'P096'), `${eq} : la pompe AA11VO130 se règle 500 psi au-dessus du SD25 (page 4.14), dit au schéma, à la pompe et au distributeur`);

  // Liste Funk : 83 lignes sur trois pages (36, 33 et 14), chacune avec son numéro et sa quantité, sa page et l'éclaté de son groupe.
  const F = doc('P053').parts, par = ['P054', 'P055', 'P056'].map((p) => F.filter((r) => r[4]?.see?.[0] === p).length), vue = { 1: 'P057', 2: 'P058', 3: 'P059', 4: 'P060' };
  const mal = F.filter(([ref, pn, qty, desc, x]) => !pn || !(qty > 0) || !desc || (x?.see?.[1] || '') !== (vue[ref.split('-')[0]] || ''));
  const lu = Object.entries({ '1-17': 'F65024', '1-18': '4023372', '1-12': 'F56720', '2-2': 'F65022', '2-23': 'F16202', '3-9': '4HPD7107', '4-1': '4017097', 201: 'F23309' }).every(([ref, pn]) => F.find((r) => r[0] === ref)?.[1] === pn);
  verifie(par.join() === '36,33,14' && new Set(F.map((r) => r[0])).size === 83 && !mal.length && lu, `${eq} : transmission Funk, les ${F.length} lignes des pages P054 à P056, chacune avec sa page et son éclaté${mal.map((r) => ` ; ${r[0]}`).join('')}`);
  verifie(ligne('P048', 'UM-012-143')[4]?.see?.join() === 'P054,P055,P056', `${eq} : la transmission de la tête (P048, repère 2) ouvre sa liste détaillée`);

  const anciens = { P039: { '101F': ['SP250-1250'], '168F': ['SP375-3000'] }, P041: { '143F': ['UM-032-105A'], '151F': ['UM-041-014F', 'UM-041-020F'] }, P042: { '131F': ['UM-032-101A'], '133F': ['UM-032-131FB'], '198F': ['UM-041-208F'] } };
  const manque = Object.entries(anciens).flatMap(([p, l]) => Object.entries(l).filter(([vieux, pns]) => A[p].parts.filter((r) => r[3].includes(`(OLD NUMBER: ${vieux})`)).map((r) => r[1]).join() !== pns.join()).map(([vieux]) => `${p} ${vieux}`));
  verifie(!manque.length, `${eq} : treuil, les sept anciens numéros des pages 8.1, 8.3 et 8.4 sont dans le nom de leur pièce${manque.map((x) => ` ; ${x}`).join('')}`);
}
{
  const etape = lire('stm-1500', 'procedures').procedures.find((x) => x.id === 'tete').steps.find((x) => x.sheet === 'P049').text, l = tableaux('stm-1500').flatMap((t) => t.lignes);
  verifie(/port « B ».*valve 3 voies UM-10B-TR#6 \(repère 31\)/.test(etape), 'STM-1500 : la procédure de la tête dit le port B et la valve 3 voies à l\'étape « Raccords et boyaux »');
  verifie(l.some((x) => x.p === 'P096' && /AA11VO130/.test(x.l) && /500 psi de plus.*SD25/.test(x.v)) && l.some((x) => x.p === 'P069' && /moteur neuf/.test(x.l) && x.i === '6 1/8 po'), 'STM-1500, données techniques : pompe AA11VO130 à 500 psi de plus que le SD25, arbre d\'un moteur neuf à 6 1/8 po');
}
{
  const d = lire('stm-1500', 'donnees'), cuve = [...d.cles.filter((c) => /^Réservoir/.test(c.l)).map((c) => c.s), ...tableaux('stm-1500').flatMap((t) => t.lignes).filter((l) => /UM-064-301TD/.test(l.l)).map((l) => l.n)];
  verifie(cuve.length === 2 && cuve.every((t) => /150 gallons.*vérifier sur le réservoir/.test(t)), 'STM-1500 : le chiffre clé du réservoir et sa ligne préviennent que le schéma écrit 150 gallons');
}
{
  // Les bulles de la STM portent le numéro de la pièce : sans ligne au même numéro, « Voir sur le dessin » n'entoure rien.
  const d = lire('stm-1500', 'data'), norme = (p) => String(p || '').toUpperCase().replace(/^\*/, '').replace(/\s/g, '');
  const numeros = new Set([...Object.values(d.assemblies), ...d.documents].flatMap((a) => a.parts.map((r) => norme(r[1]))));
  const pages = lire('stm-1500', 'bulles').pages, seules = Object.entries(pages).flatMap(([p, b]) => Object.keys(b).filter((n) => !numeros.has(n)).map((n) => `${p} ${n}`));
  verifie(!seules.length && ['UM-021-01-01B', 'UM-021-01-02N', 'UM-021-01-03H', 'UM-021-01-04BW'].every((n) => pages.P051[n]), `STM-1500 : chaque bulle des dessins a sa ligne, mâchoires du mandrin comprises (P051)${seules.map((x) => ` ; ${x}`).join('')}`);
}
verifie(lire('stm-1500', 'procedures').procedures.find((p) => p.id === 'tete').steps.filter((e) => /^Mandrin/.test(e.title)).every((e) => /appeler Usinage Marcotte inc\. \(page 2\.4\)/.test(e.text)), 'STM-1500 : la procédure de la tête dit d\'appeler Usinage Marcotte pour installer le mandrin');

// ---------------------------------------------------------------- chiffre clé du poids (Cubex 5200, planche F03)
{
  const c = lire('cubex-mri-5200', 'donnees').cles.find((x) => /poids|masse/i.test(JSON.stringify(x)));
  verifie(/20[\s ,]?800/.test(JSON.stringify(c)), `Cubex 5200 : poids de la machine ${JSON.stringify(c)} (20 800 lb à vide, F03)`);
}

// ---------------------------------------------------------------- épaisseur de la plaque principale (Cubex 6200, dessin 10071401, F08)
for (const eq of ['cubex-mri-6200', 'cubex6200-2819']) {
  const d = lire(eq, 'data'), fiche = d.specs.map((s) => s[1]).join(' ');
  verifie(/Plaque principale[^.]*66 po, 1 po d'épaisseur/.test(fiche) && !/66 po et 7\/8 po/.test(fiche) && Object.values(d.assemblies).some((a) => /Tôle de 1 po \(dessin 10071401\)/.test(a.note)), `${eq} : la plaque principale fait 1 po partout (dessin 10071401, F08)`);
}

// ---------------------------------------------------------------- filets API REG du train de forage (Flowtech Energy et PMC Lone Star)
{
  const f = lire('train-forage-ith', 'data').specs.find((s) => s[0] === 'Filets')[1].split('Le modèle 3D')[0];
  verifie(/2 3\/8 API REG : Ø 66,7 mm.*3 1\/2 API REG : Ø 88,9 mm.*tous deux 5 filets au pouce, conicité 1\/4/.test(f) && /Sources : /.test(f), 'train de forage : les deux filets API REG ont 5 filets au pouce et une conicité de 1/4, sources écrites');
  // Encadrés rouges de PRO-OP-ITH-016 (pages 3 et 5) et étape 11 de PRO-OP-ITH-001 (page 4).
  const A = lire('train-forage-ith', 'data').assemblies, mains = /^Avant de mettre les mains sous le marteau, valider qu'il est bien vissé au gear box \(PRO-OP-ITH-016\)/;
  verifie(mains.test(A.P06.note) && mains.test(A.P05.parts.find((r) => r[0] === '6')[4].note), 'train de forage : casse-bits et anneaux du marteau de 6 po, marteau bien vissé avant de mettre les mains dessous');
  verifie(['P04', 'P08'].every((p) => /visser la bit d'au moins 2 tours \(PRO-OP-ITH-001, étape 11\)/.test(A[p].note)), 'train de forage : la bit se visse d\'au moins 2 tours, dit avec les bits (P04) et les bits montées (P08)');
}

// ---------------------------------------------------------------- mâchoires, bagues, fusibles et disjoncteurs de la LP12 (P022, P023, P240, P256)
{
  const { assemblies: A, documents: D } = lire('lp12-4845', 'data'), T = (id) => D.find((d) => d.id === id)?.parts || [], c = lire('lp12-4845', 'consignes').consignes;
  // [taille, jeu de mâchoires, bague du mandrin (A), bague du serre-tiges (B)], numéros Copco et Mirow de la page 9.
  const lu = [['JKT/AW/AQ ROD — EW CSG', '30-16-00', '55-0046', '55-0050', '2920391', '2920401'], ['BW/BWL/BQ ROD — AW CSG', '30-16-01', '55-0047', '55-0051', '2920392', '18100012', '2920402', '3506864', '18100068'],
    ['NWL/NQ ROD', '30-16-02', '55-0048', '55-0052', '2920394', '18100135', '2920404', '3506867', '18100153'], ['BW CSG', '30-16-06', '55-0049', '55-0053', '2920395', '18100134', '2920405', '3506868', '18100206'],
    ['HW/HWL/HQ ROD / NW CSG', '30-16-03', '55-0059', '55-0054', '2920396', '18100145']];
  const faux = lu.filter(([t, m, a, s, ...autres]) => { const l = T('T022').filter((r) => r[0] === t); return l.map((r) => r[1]).join() !== [m, a, s].join() || !autres.every((n) => l.some((r) => r[3].includes(n))); }).map((x) => x[0]);
  verifie(!faux.length && T('T022').some((r) => r[1] === '30-200' && r[2] === 2) && /« N\/A ».*P023.*55-0059/.test(T('T022').find((r) => r[1] === '55-0059')?.[4].note), `LP12 : mâchoires et bagues du mandrin et du serre-tiges pour cinq tailles de tiges, anneau 30-200 (P022, P023)${faux.map((x) => ` ; ${x}`).join('')}`);
  verifie(['P022', 'P023'].every((p) => A[p].parts.some((r) => r[4].link === 'T022') && c.some((x) => x.asm === p && /9 mâchoires appariées.*seulement par jeu de 9/.test(x.fr))), 'LP12 : le mandrin et le serre-tiges mènent au tableau et disent « jeu de 9 mâchoires appariées »');
  // Repère → numéro : les deux plans ne donnent pas le même calibre partout (FU16 : 8 A sur PA6371A seulement).
  const porte = (id, rep, pn) => T(id).some((r) => r[1] === pn && r[0].split(/, | : /).includes(rep));
  const commun = [['DISJ1', 'UTS250H-FTU-250'], ['SS1', 'SSW070200T5SZ'], ['FP', 'ATDR25'], ['FVT', 'ATDR1/2'], ['CB1', 'M9F22116'], ['CB2', 'M9F22106'], ['CB3', 'M9F22110'], ['CB4', 'M9F22110'], ['CB5', 'M9F22170'], ['FU24VA', 'ATDR20'],
    ['FU1', 'GGM1/4'], ['FU6', 'GGM1'], ['FU7', 'GGM1'], ['FU13', 'GGM1'], ['FU9', 'GGM2'], ['FU10', 'GGM2'], ['FU12', 'GGM2'], ['FU15', 'GGM6'], ['FU4', 'GGM10'], ['FU5', 'GGM10'], ['FU8', 'GGM10']];
  const manque = [...commun.flatMap(([r, n]) => ['T240', 'T256'].map((id) => [id, r, n])), ['T240', 'FF2', 'ATDR20'], ['T240', 'FU14', 'GGM1'], ['T240', 'FUWP', 'GGM2'], ['T256', 'FU16', 'GGM8'], ['T256', 'FU+CONV', 'ATDR30']].filter((x) => !porte(...x));
  verifie(!manque.length && ['T238', 'T255', 'T240', 'T256'].every((id) => /P240|P256/.test(D.find((d) => d.id === id)?.note)), `LP12 : fusibles et disjoncteurs des deux plans du panneau, avec leur repère, et où lire la liste entière${manque.map((x) => ` ; ${x.join(' ')}`).join('')}`);
}

// ---------------------------------------------------------------- listes imprimées sur les dessins de la Cubex 6200 (F02, F11) et planches P07, P09, P12 de la pompe Bean
{
  const liste = (eq, id) => lire(eq, 'data').documents.find((d) => d.id === id)?.parts.map((r) => `${r[0]} ${r[1]} ${r[2]}`).join(', ');
  const f02 = '1 10062101 5, 2 10062102 2, 3 10062105 2, 4 10062109 2, 5 10062111 1, 6 10062112 1, 7 10062113 1, 8 10062115 1, 9 10062116 3, 10 10071902 1, 11 10071903 1, 12 10062110 2';
  const f11 = '1 10061628 1, 2 10061632 2, 3 10061634 1, 4 12642 1, 5 12639 3, 6 12643 1, 7 12644 1, 8 10061608 1, 9 10061609 4, 10 10061610 2, 11 10061612 1, 12 10061613 2, 13 10061614 2, 14 10061624 2, 15 10280402 1, 16 MR000030-03 2, 17 0700050 1, 18 10111801 1';
  for (const eq of ['cubex-mri-6200', 'cubex6200-2819']) {
    const A = lire(eq, 'data').assemblies, mene = (k, pn, id) => A[k].parts.some((r) => r[1] === pn && r[4]?.link === id);
    verifie(liste(eq, 'F02') === f02 && liste(eq, 'F11') === f11 && mene('P02', '10071901', 'F02') && mene('P04', '10102610', 'F11'), `${eq} : le frame de toit (12 lignes, F02) et le réservoir (18 lignes, F11) mènent à la liste de leur dessin`);
  }
  // Catalogue TIME (P07) : repères 1 à 59 et A à D tous présents ; une ligne sur le même numéro que le manuel dit son repère.
  const d = lire('pompe-bean-420', 'data'), time = d.documents.find((x) => x.id === 'P07')?.parts || [], man = [...d.assemblies.P02.parts, ...d.assemblies.P03.parts];
  const reperes = [...Array.from({ length: 59 }, (_, i) => String(i + 1)), 'A', 'B', 'C', 'D'].filter((r) => !time.some((l) => l[0] === r)), n = (l) => l[1].replace('39-', '');
  const muets = time.filter((l) => { const m = man.filter((r) => r[1] === `PPFMC ${n(l)}`).map((r) => r[0]); return m.length && !(l[4]?.note || '').startsWith(`Au manuel : PPFMC ${n(l)}, repère ${m.join(' et ')}.`); }).map((l) => l[1]);
  const seuls = ['1101418', '5260052', 'A5034M', '1280024F', '1280025F', '1280026F', 'P510831', '1252594', '1100243', 'A5046', '18743', '1105077', '1245786', '1250400', '5260958', '1251822', '1256641'];
  verifie(time.length === 70 && !reperes.length && !muets.length && seuls.every((x) => time.some((l) => n(l) === x)), `pompe Bean : la liste TIME a ses 70 lignes, avec le repère du manuel et les pièces que seul TIME donne${[...reperes, ...muets].map((x) => ` ; ${x}`).join('')}`);
  verifie(/9 y est le joint à lèvre/.test(d.documents.find((x) => x.id === 'P09')?.note) && ['3269351 1', '3269370 1', '3269398 2', '3269369 2', '3268086 4'].every((x) => liste('pompe-bean-420', 'P09').includes(`PPFMC ${x}`))
    && ['PPAM A000350000', 'PPAM A000380000', 'PPAM A000355000', 'PPFMC 3546492', 'PPFMC P513766', 'PPFMC 5260052'].every((x) => liste('pompe-bean-420', 'P12').includes(x))
    && [['P01', 'P07'], ['P01', 'P12'], ['P02', 'P09']].every(([k, id]) => d.assemblies[k].parts.some((r) => r[4]?.link === id)), 'pompe Bean : option à arbre cannelé (P09), accessoires et coupelles de rechange (P12) en listes, ouvertes depuis la pompe');
}

verifie(Object.values(lire('pince-a-sertir', 'data').assemblies).every((a) => /page P02\) écrit M12.*M8 et du M10.*n'est mesuré/.test(a.parts.find((r) => r[0] === '7')[4].note)), 'pince à sertir : les écrous disent que le M12 du relevé et le M8/M10 du modèle sont deux hypothèses');

// ---------------------------------------------------------------- systèmes (Cubex 5200, planches F05 à F07)
{
  const s = lire('cubex-mri-5200', 'systemes').assemblages;
  verifie(['F05', 'F06', 'F07'].every((k) => s[k] === 'porteur'), 'Cubex 5200 : les chenilles et leurs moteurs (F05 à F07) sont au système « Porteur et châssis »');
}

// ---------------------------------------------------------------- filtres (listes de pièces)
for (const eq of avec('donnees')) {
  const nom = /\b(FILTERS?|FILTRES?|FILTREUR|FILTRATION|AIR CLEANER|STRAINER|CRÉPINE|SEPARATOR|SÉPARATEUR|BREATHER|RENIFLARD)\b/i, non = /\bC\/W\b|LOW-PASS/i;
  const lignes = tableaux(eq).filter((t) => t.titre === 'Filtres et éléments filtrants').flatMap((t) => t.lignes);
  const points = existsSync(join(EQUIPEMENTS, eq, 'entretien.json')) ? lire(eq, 'entretien').points.filter((p) => ['filtre', 'reniflard'].includes(p.type) && /^Liste /.test(p.source || '')) : [];
  const A = lire(eq, 'data').assemblies;
  const desc = (p) => p.marqueurs.map((m) => A[m.assemblage].parts.find((r) => String(r[0]) === m.repere)?.[3] || '').join();
  const faux = [...lignes.filter((l) => !nom.test(l.l) || non.test(l.l)).map((l) => `${l.p} ${l.l}`), ...points.filter((p) => !nom.test(desc(p)) || non.test(desc(p))).map((p) => `${p.source} ${desc(p)}`)];
  if (lignes.length || points.length) verifie(!faux.length, `${eq} : ${lignes.length} filtres aux données techniques, ${points.length} à l'entretien, aucune valve ni cartouche${faux.length ? ` : ${faux.join(' ; ')}` : ''}`);
}

// ---------------------------------------------------------------- consignes des dessins : étapes numérotées
{
  const liste = avec('consignes').flatMap((eq) => lire(eq, 'consignes').consignes.map((c) => ({ ...c, eq }))), chiffres = (t) => t.replace(/\D/g, '');
  const perdus = liste.filter((c) => { const e = etapes(c.fr); return e && chiffres(e.avant + e.etapes.map((t, i) => (i + 1) + t).join('')) !== chiffres(c.fr); });
  const coupes = liste.filter((c) => /…/.test(c.fr + c.en));
  verifie(!coupes.length, `consignes : aucune n'est coupée avant la fin${coupes.map((c) => ` ; ${c.eq} ${c.sheet}`).join('')}`);
  const texte = (eq, page) => etapes(liste.find((c) => c.eq === eq && c.sheet === page).fr);
  verifie(!perdus.length && texte('lp12-4845', 'P115') === null && texte('du311', 'P140').etapes[1].endsWith('18, 25 et 26.'),
    `${liste.length} consignes : aucun chiffre perdu par la mise en étapes (LP12 P115, tolérance entière ; DU311-TVK P140, repère 26)${perdus.map((c) => ` ; ${c.eq} ${c.id}`).join('')}`);
}

// ---------------------------------------------------------------- avertissements imprimés dans les planches : aucun ne se perd en route
{
  // Le tri des textes lus gardait les blocs qui portaient un mot d'une liste : la limite de levage sous terre des overshots n'en avait aucun.
  const { status, stdout } = spawnSync('python3', ['tools/build_atelier.py', '--controle'], { cwd: join(import.meta.dirname, '..'), encoding: 'utf8' });
  verifie(status === 0, `planches lues par l'OCR : chaque phrase est traduite ou écartée par la relecture (tools/atelier/<id>.json)${stdout.trim() && ` ; ${stdout.trim()}`}`);
  const dit = (eq, page, ...mots) => lire(eq, 'consignes').consignes.some((c) => c.sheet === page && mots.every((m) => m.test(c.fr)));
  const { assemblies: A, documents: D } = lire('epiroc-ith', 'data'), note = (id) => (A[id] || D.find((x) => x.id === id)).note || '';
  const levage = tableaux('epiroc-ith').flatMap((t) => t.lignes);
  for (const p of ['P080', 'P088']) {
    verifie(dit('epiroc-ith', p, /450 kg/, /4:1/, /version de surface/) && /450 kg.*4:1/.test(note(p)) && levage.some((l) => l.p === p && l.m === '450 kg' && l.i === '992 lb' && /4:1/.test(l.l)),
      `Epiroc ${p} : l'overshot souterrain lève 450 kg (4:1) ; la capacité gravée vaut pour la surface (consigne, fiche et données techniques)`);
  }
  verifie([lire('epiroc-ith', 'consignes').consignes.find((c) => c.sheet === 'P106')?.fr || '', note('P107')].every((t) => /ne pas mélanger des tiges (de forage )?de fabricants différents/i.test(t) && /graisse à filets/.test(t)),
    'Epiroc, page 106 : ne pas mélanger les tiges de fabricants différents, graisse à filets (consigne et liste des tiges)');
  const autres = [['epiroc-ith', 'P050', /3760017518/], ['epiroc-ith', 'P100', /câble a été épissé/], ['du311-std', 'P422', /support des boyaux du compresseur/], ['du311', 'P076', /orifices du vérin/]].filter((x) => !dit(...x)).map((x) => x.slice(0, 2).join(' '));
  verifie(!autres.length, `autres avertissements des planches Epiroc et DU311 : lisibles en français${autres.map((x) => ` ; ${x}`).join('')}`);
}

// ---------------------------------------------------------------- couple des roues avant (LP12, page P183)
{
  const de = (ref) => lire('lp12-4845', 'consignes').consignes.filter((c) => c.asm === 'P183' && c.items?.includes(ref)).map((c) => c.fr);
  verifie(['3', '4', '5'].every((r) => de(r).length === 1 && /428 lbf·pi/.test(de(r)[0])) && ['8', '9', '10'].every((r) => de(r).every((t) => /^Valeur douteuse/.test(t))),
    'LP12, P183 : 428 lbf·pi va aux vis M20 du moteur de roue (réf. 3, 4, 5) ; la valeur imprimée près des vis de 3/8 po est dite douteuse');
}

// ---------------------------------------------------------------- mots du manuel : rien de plus que ce qui est imprimé
{
  const roues = tableaux('lp12-4845').flatMap((t) => t.lignes).filter((l) => /dégraisser/.test(l.n || ''));
  verifie(roues.map((l) => l.p).join() === 'P179,P181,P183' && roues.every((l) => /^ne pas (graisser|lubrifier) ni dégraisser$/.test(l.n)), 'LP12, écrous et boulons de roue : « ne pas graisser ni dégraisser », sans « à sec » que le dessin n\'écrit pas (P179)');
  const manchon = ['du311', 'du311-std'].flatMap((eq) => lire(eq, 'consignes').consignes.filter((c) => /SAVER SUB/.test(c.en)).map((c) => c.fr));
  verifie(manchon.length >= 2 && manchon.every((t) => /raccord d'usure \(saver sub\)/.test(t)), `DU311 : le « saver sub » s'appelle raccord d'usure dans les ${manchon.length} consignes des deux manuels`);
}

// ---------------------------------------------------------------- couples du module du moteur (DU311 s/n 10703, page P254)
{
  // Le dessin écrit le couple au-dessus des bulles : la consigne, ses repères à toucher et le tableau des couples disent quelles pièces.
  const c = lire('du311-std', 'consignes').consignes, couples = tableaux('du311-std').flatMap((t) => t.lignes).filter((l) => l.p === 'P254' && /lbf·ft/.test(l.i || ''));
  const pieces = [['320', 'boulon 3/4 po', ['85', '89', '96', '98']], ['200', 'vis m16', ['1', '95']]];
  verifie(couples.length === 2 && pieces.every(([v, nom, refs]) => {
    const note = c.find((x) => x.sheet === 'P254' && x.en.includes(`${v} LB*FT`)), ligne = couples.find((l) => l.i.startsWith(v)), dit = (t) => t.toLowerCase().includes(nom) && refs.every((r) => t.includes(`(${r})`));
    return dit(note.fr) && dit(ligne.l) && note.items?.join() === refs.join();
  }) && !avec('donnees').some((eq) => /Non précisé dans la note/.test(JSON.stringify(lire(eq, 'donnees')))), 'DU311-std, P254 : 320 lbf·ft va au boulon 3/4 po (réf. 85, 89, 96, 98), 200 lbf·ft à la vis M16 (réf. 1, 95) ; aucun couple sans pièce');
}

// ---------------------------------------------------------------- coupleur 600 V : douilles du côté alimentation
{
  const t = JSON.stringify(lire('coupleur-quik-loc', 'data'));
  verifie(!/douilles[^.]*hors tension/.test(t) && /douilles restent sous 600 V[^.]*tant que le câble n'est pas coupé en amont/.test(t), 'coupleur Quik-Loc : la fiche dit que les douilles restent sous 600 V tant que le câble n\'est pas coupé en amont');
}

// ---------------------------------------------------------------- animation « Dévisser une tige » (Cubex 5200)
{
  const { DUREE, ETAPES, etat, etapeA } = await import('../src/anim/cubex-mat.js');
  const images = Array.from({ length: Math.round(DUREE * 20) + 1 }, (_, i) => ({ t: i / 20, ...etat(i / 20) }));
  const casse = images.find((e) => e.angSaver > e.angHaut + 0.01), devisse = images.find((e) => e.angHaut > 0.01);
  const tournent = images.filter((e, i) => i && e.angSaver > images[i - 1].angSaver + 1e-6), coup = Math.max(...images.map((e) => e.angSaver - e.angHaut)) / (2 * Math.PI);
  verifie(casse?.t < devisse?.t && coup > 0 && coup < 1, `animation : la machine casse le joint du saver sub (étape ${etapeA(casse.t) + 1}, ${coup.toFixed(1)} tour) avant de dévisser le joint des tiges (étape ${etapeA(devisse.t) + 1})`);
  verifie(tournent.every((e) => e.ouverture < 0.001), 'animation : la tête ne tourne que tables fermées sur les méplats');
  verifie(/à la main, sans clé à tige/.test(ETAPES.at(-1).texte), 'animation : l\'aide finit à la main, sans clé à tige');
  verifie(!ETAPES.some((e) => /\d+ tours/.test(e.texte)), 'animation : aucun nombre de tours annoncé (il dépend de la conicité, 1/4 à la fiche du train de forage)');
}

// ---------------------------------------------------------------- plancher de foreuse : cotes de la 3D (PRO-DD-ST-003)
{
  const { cotes } = await import('../src/refonte/plancher-dd/cotes.js');
  const lues = cotes().map((g) => {
    const texte = g.children.map((o) => o.userData.dimText).find(Boolean), m = texte?.match(/(\d+) (po|pi)\b/);
    return m && g.children[0].geometry ? { texte, etapes: g.userData.stepOnly, dit: Number(m[1]) * (m[2] === 'pi' ? 12 : 1), mesure: g.children[0].geometry.parameters.height / 0.0254 } : null;
  }).filter((c) => c?.mesure);
  const faux = lues.filter((c) => Math.abs(c.dit - c.mesure) > (c.texte.includes('≈') ? 2 : 0.6));
  verifie(!faux.length && lues.some((c) => c.dit === 72 && c.etapes.includes(18)), `plancher : ${lues.length} cotes de la 3D mesurent ce que dit leur texte (72 × 32 po à l'étape 18)${faux.map((c) => ` ; « ${c.texte} » mesure ${c.mesure.toFixed(1)} po`).join('')}`);
  verifie(/côté sans marche doit obligatoirement avoir un garde-corps fixé solidement/.test(lire('plancher-dd', 'data').assemblies.P17.note), 'plancher secondaire : le garde-corps obligatoire d\'un côté sans marche est dit (page 17, point 1b)');
  const { ETAPES } = await import('../src/refonte/plancher-dd/etapes.js');
  verifie(/Côté sans marche : garde-corps obligatoire, fixé solidement/.test(ETAPES.find((e) => e.n === 18).text), 'plancher secondaire : l\'étape 18, celle qu\'on suit en montant, dit le garde-corps obligatoire (page 17, point 1b)');
}

// ---------------------------------------------------------------- arbre : on atteint les assemblages depuis la machine complète
{
  const atteints = (eq) => {
    const { root, assemblies: A } = lire(eq, 'data'), vus = new Set(), suit = (id) => { if (!A[id] || vus.has(id)) return; vus.add(id); for (const r of A[id].parts || []) suit(r[4]?.link); };
    suit(root);
    return { vus, reste: Object.keys(A).filter((id) => !vus.has(id)) };
  };
  const std = atteints('du311-std');
  verifie(['P246', 'P278', 'P224', 'P326', 'P266', 'P292', 'P308'].every((id) => std.vus.has(id)), 'DU311 : moteur, cabine, réservoirs, radiateur, porteur et freins sont dans l\'arbre (P208, repère 7, vers P220)');
  // P134 (vérin) et P330 (boîte de jonction) ne sont sur aucune liste du manuel, P370 répète P264 : le rail les range sous « Autres vues ».
  const connus = { 'du311-std': 'P134, P330, P370' };
  const machines = ['stm-1500', 'cubex-mri-5200', 'cubex-mri-6200', 'epiroc-ith', 'du311', 'du311-std', 'lp12-4845', 'dr1500-u'].map((eq) => ({ eq, reste: atteints(eq).reste.join(', ') }));
  const perdus = machines.filter(({ eq, reste }) => reste !== (connus[eq] || ''));
  verifie(!perdus.length, `${machines.length} machines : tous les assemblages sont dans l'arbre, sauf ${connus['du311-std']} du DU311${perdus.map((m) => ` ; ${m.eq} : ${m.reste || 'rien'}`).join('')}`);
}

// ---------------------------------------------------------------- bulles cliquables des dessins : le repère cliqué ouvre la bonne pièce
{
  const outil = (...f) => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tools', ...f), 'utf8'));
  const relues = outil('atelier', 'bulles_relues.json'), lp12 = outil('lp12', 'bulles_relues.json');
  for (const eq of avec('bulles').filter((id) => lire(id, 'bulles').reperes)) {
    const { assemblies, documents = [] } = lire(eq, 'data'), listes = {}, lp = eq === 'lp12-4845';
    // Repère tel que la liste l'écrit (« 11* ») : la vue sans 3D choisit la ligne par lui ; le dessin, lui, porte « 11 ».
    const nu = (r) => String(r).replace(/^[*#]+|[*#]+$/g, ''), norme = (p) => String(p || '').toUpperCase().replace(/^\*/, '').replace(/\s/g, '');
    for (const [id, a] of [...Object.entries(assemblies), ...documents.map((d) => [d.id, d])]) {
      for (const s of [id, ...(a.sheets || []), ...(a.lists || [])]) listes[s] ??= new Map((a.parts || []).map((r) => [String(r[0]), r]));
    }
    // LP12 : coin du chiffre lu (cadre = chiffre + 0,42 et 0,35 de sa hauteur, tools/lp12/bulles.py) ; ailleurs : centre de la bulle
    const bulles = Object.entries(lire(eq, 'bulles').reperes).flatMap(([s, l]) => l.map(([ref, x, y, w, h]) => ({ s, ref, x: x + (lp ? 0.42 * h / 1.7 : w / 2), y: y + (lp ? 0.35 * h / 1.7 : h / 2) })));
    const ici = (s, x, y, d) => bulles.filter((b) => b.s === s && Math.abs(b.x - x) < d && Math.abs(b.y - y) < d).map((b) => nu(b.ref));
    const hors = bulles.filter((b) => !listes[b.s]?.has(b.ref)).map((b) => `${b.s} : repère ${b.ref} absent de la liste`);
    // Lectures corrigées à l'œil sur l'image : [feuille, repère imprimé (« » : aucune bulle), repères publiés à cet endroit]
    const vues = lp
      ? [...Object.entries(lp12.ajouter).flatMap(([s, l]) => l.map(([ref, x, y]) => [s, ref, ici(s, x, y, 0.01).filter((r) => r === ref)])),
        ...Object.entries(lp12.retirer).flatMap(([s, l]) => l.map(([ref, x, y]) => [s, '', ici(s, x, y, 0.01).filter((r) => r === ref)]))]
      : Object.entries(relues[eq] || {}).flatMap(([s, l]) => l.map(([ref, x, y]) => [s, [...(listes[s]?.keys() || [])].some((r) => nu(r) === ref) ? ref : '', ici(s, x, y, 0.0015)]));
    const faux = vues.filter(([, ref, trouve]) => trouve.join() !== ref).map(([s, ref, trouve]) => `${s} : ${trouve.join() || 'rien'} au lieu de ${ref || 'rien'}`);
    verifie(bulles.length && vues.length && !hors.length && !faux.length, `${eq} : ${bulles.length} bulles cliquables, toutes dans la liste de leur planche ; ${vues.length} lectures corrigées à l'œil respectées${[...hors, ...faux].slice(0, 8).map((x) => ` ; ${x}`).join('')}`);
    // « Voir sur le dessin » (fiche.js) cherche la bulle par le numéro de la pièce : chaque ligne qui a une bulle doit l'avoir aussi sous son numéro.
    const parNumero = lire(eq, 'bulles').pages, muettes = [...new Set(bulles.filter((b) => { const pn = norme(listes[b.s]?.get(b.ref)?.[1]); return pn && !parNumero[b.s]?.[pn]; }).map((b) => `${b.s} réf. ${b.ref}`))];
    verifie(!muettes.length, `${eq} : chaque pièce qui a une bulle s'entoure depuis sa fiche (« Voir sur le dessin »)${muettes.length ? ` ; ${muettes.length} non : ${muettes.slice(0, 20).join(', ')}` : ''}`);
  }
}

// ---------------------------------------------------------------- filtres du Cubex 5200 : quand les changer
{
  // Le manuel de pièces ne le dit pas ; la fiche d'entretien mensuel, si (tools/atelier/cubex-mri-5200.json, « entretien »).
  const d = lire('cubex-mri-5200', 'data'), filtres = lire('cubex-mri-5200', 'entretien').points.filter((p) => p.type === 'filtre');
  const pns = new Set([...Object.values(d.assemblies), ...d.documents].flatMap((a) => (a.parts || []).map((r) => r[1])));
  const muets = filtres.filter((p) => !/entretien mensuel/.test(p.consigne || '')).map((p) => p.id);
  const inconnus = filtres.flatMap((p) => ((p.consigne || '').match(/\b\d{7}\b/g) || []).filter((n) => !pns.has(n)).map((n) => `${p.id} (${n})`));
  verifie(filtres.length === 12 && !muets.length && !inconnus.length, `cubex-mri-5200 : ${filtres.length} filtres, chacun dit quand le changer ou le vérifier (ou que la fiche ne le dit pas), numéros du manuel${muets.length ? ` ; sans consigne : ${muets.join(', ')}` : ''}${inconnus.length ? ` ; numéro inconnu : ${inconnus.join(', ')}` : ''}`);
}

// ---------------------------------------------------------------- le manuel se contredit : la fiche le dit (pompe Bean, page 36 ; Diamec U6, page 55)
{
  const b = lire('pompe-bean-420', 'data'), vis = (ref) => Object.values(b.assemblies).flatMap((a) => a.parts).find((r) => r[0] === ref)[4].note;
  verifie(/25 lb·pi/.test(vis('27')) && /10 lb·pi/.test(vis('30')) && ['27', '30'].every((r) => /se trompe de repère.*se fier à la taille/.test(vis(r))) && /Repères 27 et 28 faux/.test(b.sheetTitles.P10), 'pompe Bean : les couples des vis 27 et 30 préviennent que le tableau 7 se trompe de repère');
  const u = lire('epiroc-diamec-u6', 'data'), poids = [u.weights.find(([l]) => /PU6E/.test(l))[1], u.assemblies.P04.note];
  verifie(poids.every((t) => /1 150 kg \(2 535 lb\)\. Le manuel imprime aussi 2 315 lb \(1 050 kg\) : prendre la valeur la plus lourde/.test(t)), 'Diamec U6 : le poids du PU6E donne les deux valeurs du manuel, la plus lourde pour le levage');
}

// ---------------------------------------------------------------- filtre à air de la planche F11 : son numéro est celui d'une sonde (F27)
{
  const averti = (t) => /à vérifier avant de commander : 0400045/.test(t || '');
  const lignes = ['cubex-mri-5200', 'cubex5200-2500'].map((eq) => lire(eq, 'data').assemblies.F11.parts.find((r) => r[0] === '9'));
  const donnees = tableaux('cubex-mri-5200').flatMap((t) => t.lignes).filter((l) => l.v === '0301311');
  verifie(lignes.every((r) => r[1] === '0301311' && averti(r[4]?.note)) && donnees.length === 1 && donnees.every((l) => averti(l.n)), 'Cubex 5200 et MRI 2500 : le filtre à air F11, repère 9, dit partout que son numéro est à vérifier (0400045 à la page F21)');
}

// ---------------------------------------------------------------- avant d'ouvrir un filtre (Cubex 5200) : le mât s'appuie foreuse en marche
{
  const n = lire('cubex-mri-5200', 'entretien').note.find((t) => /Avant d'ouvrir un filtre/.test(t)) || '';
  const rangs = ['tiges sorties du trou, mât appuyé, tables ouvertes', 'arrêt à la console', 'cadenassé', 'essai de démarrage', 'Vider', 'bouger chaque levier'].map((m) => n.indexOf(m));
  verifie(n.startsWith("Avant d'arrêter : ") && rangs.every((r, i) => r > (i ? rangs[i - 1] : 0)), 'cubex-mri-5200 : tiges sorties, mât appuyé et tables ouvertes viennent avant l\'arrêt et le cadenassage');
}

// ---------------------------------------------------------------- prise en main du DU311 (console ERIS) : missions rejouées
{
  const d = lire('du311-std', 'prise-en-main');
  const { createSim } = await import('../src/ui/features/prise-en-main/eris.js');
  const { etapeFaite } = await import('../src/ui/features/prise-en-main/missions.js');
  /** Rejoue des gestes (« L:up », « R:left », « couche:outrigger ») depuis la console prête ; nombre d'étapes faites de la mission. */
  const joue = (id, gestes) => {
    const { etapes } = d.missions.find((m) => m.id === id), sim = createSim();
    let k = 0;
    const avance = () => { while (k < etapes.length && etapeFaite(sim, etapes[k].si)) k += 1; };
    sim.preparer('pret');
    sim.modeKey(true); while (sim.s.mode !== 'setup') { sim.stick('L', 1, 0); sim.stick('L', 0, 0); } sim.modeKey(false);
    avance();
    for (const g of gestes) {
      const [a, b] = g.split(':'), [x, y] = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }[b] || [];
      if (a === 'couche') sim.bouton('L', b); else { sim.stick(a, x, y); avance(); sim.stick(a, 0, 0); }
      avance();
    }
    return `${k}/${etapes.length}`;
  };
  // SETUP, couche Outrigger : Front Outrigger Down (manette poussée), Rear Outrigger Down (manette droite à gauche) ;
  // couche Feed : Dump (manette gauche, haut/bas), Swing (gauche/droite), Feed Extend (manette droite poussée).
  const avant = ['couche:outrigger', 'L:up'], arriere = ['R:left'], mat = ['couche:feed', 'L:up', 'L:left', 'R:up'], n = d.missions.find((m) => m.id === 'mettre-en-place').etapes.length;
  verifie(joue('mettre-en-place', [...avant, ...arriere, ...mat]) === `${n}/${n}`, 'mission du mât : réussie avec les stabilisateurs avant et arrière, Dump, Swing, puis Feed Extend (pages 140 et 171)');
  verifie(joue('mettre-en-place', [...avant, ...mat]) === `2/${n}`, 'mission du mât : arrêtée tant que les stabilisateurs arrière sont relevés');
  verifie(joue('mettre-en-place', [...avant, ...arriere, 'couche:feed', 'L:left', 'L:up', 'R:up']) === `4/${n}`, 'mission du mât : Swing fait avant Dump est à refaire (page 171, points 2 et 3)');
  verifie(joue('mettre-en-place', [...avant, ...arriere, 'couche:feed', 'L:up', 'L:left', 'couche:outrigger', 'R:right', 'couche:feed', 'R:up']) === `5/${n}`, 'mission du mât : pas réussie si on relève les stabilisateurs en cours de route');

  // Une étape dit toujours quelle manette, et la bonne : celle qui porte la fonction à l'écran (déplacement : p. 138).
  const sim = createSim(), flou = [];
  sim.preparer('pret');
  sim.modeKey(true); while (sim.s.mode !== 'tram') { sim.stick('L', 1, 0); sim.stick('L', 0, 0); } sim.modeKey(false);
  const cote = (f) => (Object.values(sim.axes().R).includes(f) ? 'droite' : 'gauche');
  for (const m of d.missions) for (const e of m.etapes) if (/manette(?! (?:gauche|droite))/.test(e.t) || (/^tram-/.test(e.si.action || '') && !e.t.includes(`manette ${cote(e.si.action)}`))) flou.push(`${m.id} : « ${e.t} »`);
  verifie(!flou.length, `missions : chaque étape dit quelle manette${flou.map((x) => ` ; ${x}`).join('')}`);

  // Quiz : la longueur d'un choix ne doit pas trahir la bonne réponse (toujours la plus longue, la 2e, la 3e ou la plus courte).
  const seuil = Math.ceil(d.quiz.length * 0.8), rangs = [0, 0, 0, 0];
  for (const q of d.quiz) rangs[q.r.filter((r) => r.length > q.r[q.ok].length).length] += 1;
  verifie(d.quiz.every((q) => q.r.length === 4 && new Set(q.r).size === 4) && Math.max(...rangs) <= seuil / 2,
    `quiz : choisir selon la longueur donne au mieux ${Math.max(...rangs)} bonnes réponses sur ${d.quiz.length} (il en faut ${seuil})`);
}

process.exit(failed ? 1 : 0);
