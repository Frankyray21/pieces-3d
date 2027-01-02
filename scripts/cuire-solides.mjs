// Solides taillés des mécanismes (meca/solide.js), calculés une fois pour toutes : la page les reçoit déjà faits, sinon un téléphone les calculerait à chaque ouverture.
// La construction de la page appelle cuireTout() ; il partage le travail entre trois processus (« node scripts/cuire-solides.mjs <part> <sur> » écrit la part d'un seul)
// et garde le résultat dans node_modules/.cache tant que rien ne change dans meca/ et lecons/.
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const RACINE = resolve(import.meta.dirname, '..'), PARTS = 3;
const SANS_EFFET = new Set(['page.js', 'ouverture.js', 'cadre.js', 'boyaux.js', 'posage.js', 'places.js', 'placer.js', 'complet.js']); // la page et les places ne changent aucun solide : inutile de tout recalculer pour elles

async function cuirePart(part, sur) {
  const rien = new Proxy(function () {}, { get: (_, k) => (k === 'width' ? 10 : k === 'measureText' ? () => ({ width: 10 }) : k === Symbol.toPrimitive ? () => 0 : rien), apply: () => rien, set: () => true });
  globalThis.document ||= { createElement: () => ({ getContext: () => rien, width: 1, height: 1, style: {} }), createElementNS: () => ({ style: {} }) }; // les textures ne servent pas ici
  const { LECONS } = await import('../artefacts-3d/lecons/lecons.js'), { MECANISMES } = await import('../artefacts-3d/meca/liste.js'), { fermer, suivre } = await import('../artefacts-3d/meca/outils.js'), { cuits } = await import('../artefacts-3d/meca/solide.js');
  const fonctions = [...new Set(LECONS.map((l) => l.f))].filter((_, i) => i % sur === part), vus = new Set(); // par fonction : deux leçons qui la partagent partagent ses solides
  for (const l of LECONS) if (fonctions.includes(l.f)) for (const plus of [{}, ...Object.values(l.oSur || {}), ...Object.values(MECANISMES).flatMap((L) => L.filter((m) => m[1] === l.f).map((m) => m[2] || {}))]) {
    const o = { ...l.o, ...plus }, cle = `${l.f.name}|${JSON.stringify(o)}`; if (vus.has(cle)) continue; vus.add(cle);
    for (const [ferme, suivie, place] of [[false, true, false], [false, true, true], [false, false, false], ...(l.dehors ? [[true, false, false]] : [])]) {
      const tics = []; fermer(ferme); suivre(suivie);
      try { l.f({ P: (n, ...q) => q[0], T: (t) => tics.push(t) }, { ...o, dehors: ferme, place }); for (const t of [0.6, 3, 8]) for (const f of tics) f(t); } catch (e) { console.error(`${l.id} ${JSON.stringify(o)} : ${e.message}`); } finally { fermer(false); suivre(false); }
    }
  }
  return cuits();
}

/** Réunit des emballages en un seul, chaque solide une seule fois. */
function reunir(paquets) {
  const entete = [], morceaux = [], vus = new Set();
  for (const u of paquets) {
    const nt = u.readUInt32BE(0); let au = 4 + nt;
    for (const [nom, L] of JSON.parse(u.subarray(4, 4 + nt).toString())) { const de = au; for (const [, nv, ni] of L) au += nv * 9 + ni * 3; if (!vus.has(nom)) { vus.add(nom); entete.push([nom, L]); morceaux.push(u.subarray(de, au)); } }
  }
  const tete = Buffer.from(JSON.stringify(entete)), n = Buffer.alloc(4); n.writeUInt32BE(tete.length); return { octets: Buffer.concat([n, tete, ...morceaux]), nombre: vus.size };
}

/** Tous les solides de la page, réunis et comprimés : texte en base 64, prêt à être mis dans la page. */
export async function cuireTout() {
  const h = createHash('sha1'); for (const d of ['artefacts-3d/meca', 'artefacts-3d/lecons', 'scripts/cuire-solides.mjs']) for (const f of d.endsWith('.mjs') ? [d] : readdirSync(resolve(RACINE, d)).filter((f) => f.endsWith('.js') && !SANS_EFFET.has(f)).sort().map((f) => `${d}/${f}`)) h.update(f).update(readFileSync(resolve(RACINE, f)));
  const cache = resolve(RACINE, 'node_modules/.cache/solides'), fichier = `${cache}/${h.digest('hex')}.gz`; if (existsSync(fichier)) return readFileSync(fichier).toString('base64');
  const paquets = await Promise.all([...Array(PARTS).keys()].map((k) => new Promise((oui, non) => execFile('node', [import.meta.filename, k, PARTS], { encoding: 'buffer', maxBuffer: 2 ** 28 }, (e, sortie, err) => { if (err?.length) process.stderr.write(err); e ? non(e) : oui(sortie); }))));
  const { octets, nombre } = reunir(paquets), gz = gzipSync(octets, { level: 9 }); mkdirSync(cache, { recursive: true }); writeFileSync(fichier, gz);
  console.log(`${nombre} solides taillés : ${(gz.length / 1024).toFixed(0)} Ko comprimés`); return gz.toString('base64');
}

if (process.argv[1] === import.meta.filename) process.stdout.write(await cuirePart(+(process.argv[2] || 0), +(process.argv[3] || 1)));
