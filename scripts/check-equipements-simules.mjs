// Contrôle de l'outil « Simuler » (compresseur R-55 et surcompresseur R-55 Booster), sans navigateur : le vrai panneau
// (src/ui/features/simulation.js) et la vraie logique (simulation/machines.js) sont joués bouton par bouton, à la main et
// en démonstration, sur une page réduite à ce qu'ils touchent.
//
// Usage : node scripts/check-equipements-simules.mjs
//         JEU=<dépôt Chantier-Cubex-ITH> node scripts/check-equipements-simules.mjs   (compare aussi machines.js à l'original)
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const RACINE = join(import.meta.dirname, '..');
let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };

// ---------------------------------------------------------------- page réduite
class El {
  constructor(t) { this.tagName = t; this.children = []; this.dataset = {}; this.style = { setProperty() {} }; this.q = new Map(); this.txt = ''; const C = this.C = new Set(); this.classList = { add: (c) => C.add(c), remove: (c) => C.delete(c), toggle: (c, v) => { if (v ?? !C.has(c)) C.add(c); else C.delete(c); }, contains: (c) => C.has(c) }; }
  get textContent() { return this.txt || this.children.map((c) => c.textContent || '').join(''); } set textContent(v) { this.txt = String(v); this.children = []; }
  get firstChild() { return this.children[0] || (this.innerHTML ? {} : null); }
  appendChild(c) { this.children.push(c); return c; } append(...c) { this.children.push(...c); } replaceChildren(...c) { this.children = c; this.txt = ''; }
  setAttribute() {} addEventListener() {} remove() {} scrollIntoView() {} closest() { return null; }
  querySelector(s) { if (!this.q.has(s)) this.q.set(s, new El(s)); return this.q.get(s); } querySelectorAll() { return []; }
  getBoundingClientRect() { return { width: 100, height: 20, left: 0, top: 0, right: 100, bottom: 20 }; }
  tous() { return this.children.flatMap((c) => [c, ...(c.tous?.() || [])]); }
}
let suite = null, horloge = 0;
Object.assign(globalThis, {
  window: globalThis, innerWidth: 1200, requestAnimationFrame: (f) => { suite = f; },
  document: { createElement: (t) => new El(t), body: new El('body'), addEventListener() {}, querySelector: () => null },
});
globalThis.location ??= { search: '', hash: '', href: 'http://localhost/' };
Object.defineProperty(globalThis, 'performance', { value: { now: () => horloge }, configurable: true });
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {} }, configurable: true });

const vite = await createServer({
  root: RACINE, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: join(tmpdir(), 'pieces-3d-check-equipements'),
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] },
});

try {
  const simulation = (await vite.ssrLoadModule('/src/ui/features/simulation.js')).default;

  /** Un panneau neuf ouvert sur `id`, avec ce qu'une personne peut faire : appuyer, attendre, lire. */
  function panneau(id) {
    const dits = [], ecoute = {}, montres = []; let page = null; suite = null;
    const cote = { owner: null, isOpen: false, open: ({ owner, content }) => { cote.owner = owner; cote.isOpen = true; page = content; }, release: () => { cote.owner = null; cote.isOpen = false; }, has: (o) => cote.owner === o };
    simulation.init({
      esc: (t) => t, icons: { icon: () => '' }, equipment: { id, root: 'P01', name: id }, view: { type: 'assembly', id: 'P01' }, toast: (t) => dits.push(t),
      viewer: { is3d: true, highlight: (r) => montres.push(r.join()), clear() {} }, go() {}, hashFor: () => '', registerRoute() {}, on: (e, f) => { (ecoute[e] ||= []).push(f); },
      ui: { equipmentHomeTop: new El('div'), sidePanel: cote, showPage() {}, addTool: (o) => { ecoute.outil = o.onClick; return new El('button'); } },
    });
    ecoute.outil();
    const dans = (s) => page.querySelector(s).tous(), lib = (t) => String(t).replace(/[  ]/g, ' ');
    const P = {
      dits, montres,
      attend(s) { for (let i = 0; i < s * 10; i++) { horloge += 100; const f = suite; suite = null; f(horloge); } },
      appuie(cmd) { const b = dans('.simulation-groupes').find((x) => x.dataset.cmd === cmd); b.onclick(); P.attend(0.2); return lib(dits.at(-1)); },
      bouton: (t) => dans('.simulation-scen').find((x) => x.tagName === 'button' && lib(x.textContent) === t),
      lance(titre, geste) { const c = dans('.simulation-scen').find((x) => x.className === 'simulation-scenario' && lib(x.children[0].textContent) === titre); c.tous().find((x) => x.tagName === 'button' && lib(x.textContent) === geste).onclick(); P.attend(0.2); },
      machine(nom) { page.querySelector('.simulation-machines').tous().find((x) => lib(x.textContent) === nom).onclick(); P.attend(0.2); },
      etape: () => lib(dans('.simulation-quefaire')[0]?.textContent || dans('.simulation-scen').find((x) => x.className === 'simulation-quefaire')?.children[0].textContent || ''),
      bilan: () => { const d = dans('.simulation-scen').find((x) => x.className === 'simulation-bilan'); return d ? lib(d.tous().filter((x) => ['b', 'p', 'li'].includes(x.tagName)).map((x) => x.textContent).join(' | ')) : null; },
      suivant() { P.bouton('Continuer').onclick(); P.attend(0.2); },
      cible: () => dans('.simulation-groupes').filter((b) => b.C.has('cible')).map((b) => b.dataset.cmd),
      /** Laisse la démonstration jouer jusqu'au bilan ; rend le bilan, ou l'étape où elle reste bloquée. */
      fini(max = 1200) { for (let t = 0; t < max; t += 2) { if (P.bilan()) return P.bilan(); P.attend(2); } return `BLOQUÉ : ${P.etape()}`; },
    };
    return P;
  }
  const PARFAIT = /: 100 \/ 100 \| Aucune faute : séquence complète et sécuritaire\.(?! \| Attention)/;
  // Vanne fermée et machine purgée : le boyau d'après est encore plein. Le bilan le dit, au lieu de « sécuritaire ».
  const RESTE = { 'compresseur-r55': 'le boyau après la vanne de sortie est encore plein', 'surcompresseur-r55': 'le boyau vers la foreuse et le boyau qui vient du R-55 sont encore pleins' };
  const avecReste = (id) => new RegExp(`: 100 / 100 \\| Aucune faute : séquence complète\\. \\| Attention : ${RESTE[id]} d'air sous pression\\. [^|]*N'y touchez pas avant 0 psi\\.`);
  /** Le bilan attendu d'un scénario joué sans faute. */
  const parfait = (id, titre) => (/^Démarrer/.test(titre) ? PARFAIT : avecReste(id));
  /** Les fautes écrites au bilan. */
  const fautes = (bilan) => bilan.split(' | ').slice(1).filter((t) => t && !/^(À retenir :|Aucune faute|Attention :|Démonstration)/.test(t));

  // ---------------------------------------------------------------- démarrer, arrêter, redémarrer, en démonstration
  for (const [id, demarrer] of [['compresseur-r55', 'Démarrer et mettre en pression'], ['surcompresseur-r55', 'Démarrer et alimenter la foreuse']]) {
    const P = panneau(id), bilans = [];
    const titres = [demarrer, 'Arrêter et cadenasser', demarrer], bons = () => bilans.every((b, i) => parfait(id, titres[i]).test(b));
    for (const titre of titres) { P.lance(titre, '▶ Démonstration'); bilans.push(P.fini()); if (P.bilan()) P.suivant(); else break; }
    verifie(bilans.length === 3 && bons(), `${id}, démonstration : démarrer, arrêter et cadenasser (le bilan dit quel boyau reste plein), redémarrer, sans blocage ni faute${bons() ? '' : ` (${bilans.join(' ; ')})`}`);
  }

  // ---------------------------------------------------------------- à la main : la commande de chaque étape, rien d'autre
  {
    const { MACHINES } = await vite.ssrLoadModule('/src/ui/features/simulation/machines.js');
    const main = (P, M, titre) => {
      const S = M.scenarios.find((s) => s.titre === titre); P.lance(titre, 'Jouer');
      for (let n = 0; n < 900 && !P.bilan(); n++) { const e = S.etapes.find((x) => P.etape().startsWith(x.titre)); if (e?.cmd) P.appuie(e.cmd); P.attend(e?.cmd === 'sortie' ? 4 : 1); }
      return P.bilan() || `BLOQUÉ : ${P.etape()}`;
    };
    const [R, B] = MACHINES, bilans = [], attendus = [], P = panneau('surcompresseur-r55');
    const joue = (M, titre) => { attendus.push(parfait(M === R ? 'compresseur-r55' : 'surcompresseur-r55', titre)); bilans.push(main(P, M, titre)); if (P.bilan()) P.suivant(); };
    const bons = () => bilans.every((b, i) => attendus[i].test(b));
    P.machine(R.nom); joue(R, 'Démarrer et mettre en pression'); P.machine('Surcompresseur');
    for (const t of ['Démarrer et alimenter la foreuse', 'Arrêter et cadenasser', 'Démarrer et alimenter la foreuse', 'Arrêter et cadenasser']) joue(B, t);
    P.machine(R.nom); for (const t of ['Arrêter et cadenasser', 'Démarrer et mettre en pression', 'Panne : haute température', 'Démarrer et mettre en pression']) joue(R, t);
    verifie(bilans.length === 9 && bons(), `à la main : neuf scénarios de suite sur les deux machines, chacun à 100 / 100${bons() ? '' : ` (${bilans.join(' ; ')})`}`);
  }

  // ---------------------------------------------------------------- panne : essai de démarrage, cadenas, message vrai
  {
    const P = panneau('compresseur-r55'); P.lance('Démarrer et mettre en pression', '▶ Démonstration'); P.fini(); P.suivant();
    P.lance('Panne : haute température', 'Jouer'); P.appuie('arret');
    verifie(/n'est pas cadenassé/.test(P.appuie('signaler')), 'panne : signaler avant de cadenasser dit que le compresseur n\'est pas cadenassé');
    for (const c of ['sortie', 'sect', 'cadenas', 'purge']) { P.appuie(c); P.attend(4); }
    for (let n = 0; n < 300 && /^Attendre 0 psi/.test(P.etape()); n++) P.attend(1);
    verifie(!P.bilan() && /^Essayer de démarrer/.test(P.etape()), `panne : cadenassée, vidée et signalée, elle demande encore l'essai de démarrage (${P.etape()})`);
    P.appuie('cadenas'); P.appuie('sect');
    verifie(!P.bilan() && /sectionneur à OFF/.test(P.etape()), `panne : cadenas retiré et courant remis, on revient en arrière (${P.etape()})`);
    for (const c of ['sect', 'cadenas', 'demarrer']) P.appuie(c);
    verifie(/: 94 \/ 100 \| À retenir :.*Retirer mon cadenas.*Mettre le sectionneur à ON/.test(P.bilan() || ''), `panne : elle se finit cadenassée et essayée ; retirer le cadenas et remettre le courant sont comptés (${(P.bilan() || `BLOQUÉ : ${P.etape()}`).split(' | ')[0]})`);
    P.suivant(); P.lance('Démarrer et mettre en pression', '▶ Démonstration'); P.fini(); P.suivant(); P.lance('Panne : haute température', 'Jouer');
    let dit = ''; for (let n = 0; n < 900 && !P.bilan(); n++) { const c = { Arrêter: 'arret', Fermer: 'sortie', Mettre: 'sect', Poser: 'cadenas', Ouvrir: 'purge', Essayer: 'demarrer', Signaler: 'signaler' }[P.etape().split(' ')[0]]; if (c) dit = P.appuie(c); P.attend(c === 'sortie' ? 4 : 1); }
    verifie(P.dits.some((d) => /machine cadenassée en attendant le mécanicien/.test(d)) && avecReste('compresseur-r55').test(P.bilan() || ''), `panne jouée dans l'ordre : « machine cadenassée » est dit une fois que c'est vrai (${dit})`);
  }

  // ---------------------------------------------------------------- panne : réarmer est une faute, à chaud comme à froid ; obéir à un message n'en est pas une
  {
    const { MACHINES: [R] } = await vite.ssrLoadModule('/src/ui/features/simulation/machines.js');
    const { agir } = R; let etat = null; R.agir = (s, ...reste) => { etat = s; return agir.call(R, s, ...reste); };
    const enMarche = (titre) => { const P = panneau('compresseur-r55'); P.lance('Démarrer et mettre en pression', '▶ Démonstration'); P.fini(); P.suivant(); P.lance(titre, 'Jouer'); return P; };
    const vide = (P) => { for (let n = 0; n < 600 && etat.p >= 1; n++) P.attend(1); };
    const panne = (attente, gestes) => {
      const P = enMarche('Panne : haute température'), dit = [];
      for (let n = 0; n < 600 && !etat.defaut; n++) P.attend(1);
      P.attend(attente); const T = Math.round(etat.T);
      for (const c of gestes) dit.push(P.appuie(c));
      for (const c of ['arret', 'sortie']) { P.appuie(c); P.attend(4); }
      for (const c of ['sect', 'cadenas', 'purge']) P.appuie(c);
      vide(P); P.appuie('demarrer'); P.appuie('signaler');
      return { T, dit, bilan: P.bilan() || `BLOQUÉ : ${P.etape()}` };
    };
    const temoin = panne(0, []).bilan, bon = avecReste('compresseur-r55').test(temoin); verifie(bon, `panne : compresseur arrêté par l'alarme, cadenassé, vidé, essayé et signalé, sans faute${bon ? '' : ` (${temoin})`}`);
    for (const [attente, gestes] of [[0, ['rearmer', 'demarrer']], [0, ['demarrer']], [20, ['rearmer']]]) {
      const { T, dit, bilan } = panne(attente, gestes);
      verifie(/: 75 \/ 100 \| À retenir : \| Réarmer ou redémarrer sans connaître la cause/.test(bilan) && fautes(bilan).length === 1 && dit.every((d) => /^⚠ Réarmer ou redémarrer.*Cadenassez, puis avisez le superviseur/.test(d)), `panne, ${T} °C, ${gestes.join(' puis ')} : une faute grave, une seule, et le message dit quoi faire (${bilan.split(' | ')[0]} ; « ${dit.at(-1)} »)`);
    }
    const P = enMarche('Arrêter et cadenasser');
    verifie(/^Moteur en marche : arrêtez d'abord avec le bouton Arrêt/.test(P.appuie('cadenas')), `cadenas demandé moteur en marche : le message dit l'Arrêt d'abord (« ${P.dits.at(-1)} »)`);
    P.appuie('sortie'); P.attend(4); for (const c of ['urgence', 'sect', 'cadenas', 'purge']) P.appuie(c);
    vide(P); const dit = P.appuie('demarrer'); P.appuie('urgence'); P.appuie('demarrer');
    verifie(/^Arrêt d'urgence enfoncé : tirez-le d'abord/.test(dit) && /\| À retenir : \| Hors de l'ordre : « Arrêt d'urgence » avant « Arrêter avec le bouton Arrêt »\./.test(P.bilan() || '') && fautes(P.bilan()).length === 1, `tirer l'arrêt d'urgence quand le message le demande n'est pas compté (${P.bilan() || `BLOQUÉ : ${P.etape()}`})`);
    const V = panneau('compresseur-r55'); V.lance('Démarrer et mettre en pression', 'Jouer');
    for (const c of ['v_huile', 'v_courroie', 'v_boyaux', 'purge', 'purge', 'cadenas', 'sect', 'demarrer']) V.appuie(c);
    V.attend(4); V.appuie('sortie'); const ouvre = etat.sortie; V.appuie('sortie'); V.attend(4);
    verifie(ouvre > 0 && etat.sortie === 0, `vanne de sortie touchée une deuxième fois pendant qu'elle s'ouvre : elle se referme (${ouvre.toFixed(2)} puis ${etat.sortie.toFixed(2)})`);
    R.agir = agir;
  }

  // ---------------------------------------------------------------- une fausse manœuvre, à n'importe quelle étape : le bouton entouré ramène au bout
  {
    const { MACHINES } = await vite.ssrLoadModule('/src/ui/features/simulation/machines.js');
    const ID = { r55: 'compresseur-r55', surcompresseur: 'surcompresseur-r55' }, pris = [], cher = [];
    /** Quelqu'un qui ne touche que le bouton entouré (ou « Montrer le bouton »), sauf un geste de travers à l'étape k ; il le retouche s'il reste entouré 15 s. */
    const suit = (P, S, k, faux) => {
      let n = -1, vue = '', fait = !faux, der = '', refus = 0, depuis = 0;
      for (let t = 0; t < 400 && !P.bilan(); t++) {
        const e = P.etape(); if (e !== vue) { vue = e; der = ''; if (S.etapes[n + 1] && e.startsWith(S.etapes[n + 1].titre)) n += 1; }
        if (!fait && n === k) { fait = true; der = ''; P.appuie(faux); }
        if (!P.bilan() && !P.cible().length) P.bouton('Montrer le bouton')?.onclick();
        const [c] = P.bilan() ? [] : P.cible();
        if (c && (der !== c || t - depuis > 15)) { der = c; depuis = t; const dit = P.appuie(c); if (/d'abord|avant de/.test(dit)) { der = ''; refus += 1; if (refus > 2) return `« ${c} » entouré et refusé : ${dit}`; } P.attend(c === 'sortie' ? 4 : 0.3); }
        else P.attend(1);
      }
      return P.bilan() ? '' : `pris à « ${P.etape()} »`;
    };
    let parcours = 0;
    for (const M of MACHINES) for (const S of M.scenarios) for (const faux of [null, 'cadenas', 'urgence', 'sortie', 'sect', 'entree', 'arret', 'demarrer']) for (let k = 0; k < (faux ? S.etapes.length : 1); k++) {
      if (faux && !M.groupes.some((g) => g.commandes.some((c) => c.id === faux))) continue;
      const P = panneau(ID[M.id]);
      if (!S.id.endsWith('-demarrer')) { P.lance(M.scenarios[0].titre, '▶ Démonstration'); P.fini(); P.suivant(); }
      else if (M.id !== 'r55') { P.machine(MACHINES[0].nom); P.lance(MACHINES[0].scenarios[0].titre, '▶ Démonstration'); P.fini(); P.suivant(); P.machine('Surcompresseur'); }
      P.lance(S.titre, 'Jouer'); parcours += 1; const ou = `${S.id}, étape ${k + 1}, ${faux}`, r = suit(P, S, k, faux);
      if (r) pris.push(`${ou} : ${r}`); else if (fautes(P.bilan()).length > (faux ? 1 : 0)) cher.push(`${ou} : ${P.bilan()}`);
    }
    verifie(!pris.length, `${parcours} parcours avec une fausse manœuvre : le bouton entouré ramène toujours au bout${pris.length ? ` ; ${pris.length} pris : ${pris.slice(0, 5).join(' ; ')}` : ''}`);
    verifie(!cher.length, `un seul geste de travers ne coûte qu'une faute${cher.length ? ` ; ${cher.length} : ${cher.slice(0, 4).join(' ; ')}` : ''}`);
  }

  // ---------------------------------------------------------------- vérifications, arrêt d'urgence oublié, bouton entouré
  {
    const P = panneau('surcompresseur-r55'); P.lance('Démarrer et alimenter la foreuse', '▶ Démonstration'); P.fini(); P.suivant();
    verifie(/^Moteur en marche/.test(P.appuie('v_boyaux')), 'vérifier les boyaux HP en marche, sous 300 psi, est refusé');
    P.machine('Compresseur R-55'); verifie(/^Moteur en marche/.test(P.appuie('v_courroie')), 'vérifier la courroie moteur en marche est refusé');
    const Q = panneau('compresseur-r55'); Q.appuie('urgence'); Q.lance('Démarrer et mettre en pression', '▶ Démonstration');
    verifie(PARFAIT.test(Q.fini()), 'arrêt d\'urgence resté enfoncé : la démonstration le tire, puis démarre');
    const V = panneau('compresseur-r55'); V.lance('Démarrer et mettre en pression', 'Jouer'); const avant = V.cible().join();
    V.appuie('demarrer'); const apres = V.cible().join(); V.appuie('v_huile'); V.bouton('Montrer le bouton').onclick();
    verifie(avant === '' && apres === 'v_huile' && V.cible().join() === 'v_courroie', '« Jouer » : le bouton ne s\'entoure qu\'après une erreur ou sur demande');
  }

  // ---------------------------------------------------------------- copie du jeu
  if (process.env.JEU) {
    const jeu = readFileSync(join(process.env.JEU, 'js', 'equipements', 'machines.js'), 'utf8');
    verifie(readFileSync(join(RACINE, 'src/ui/features/simulation/machines.js'), 'utf8').endsWith(jeu), 'machines.js : identique à celui du jeu, sauf l\'en-tête');
  }
} finally { await vite.close(); }
process.exit(failed ? 1 : 0);
