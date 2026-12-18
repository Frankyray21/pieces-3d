// Rendu image par image de la vidéo explicative (Simulation STM-1500 ou DR1500-U, versions b53ac7a et 2271c0f), horloge de la page pilotée :
// chaque image avance l'heure de la page de 1/FPS s (performance.now et requestAnimationFrame remplacés), puis la page
// est capturée en JPEG. Aucun temps réel : la machine chargée ne change rien au résultat.
// Env : OUT (dossier des images), W, H (fenêtre), FPS, ESSAI=1 (images fixes de contrôle puis attente du fichier
// OUT/GO pour continuer ; OUT/STOP pour arrêter), SEGS (ex. 1,2,3), MACHINE (stm-1500 par défaut, ou dr1500-u).
const fs = require('fs');
const { ouvrir, horlogeVirtuelle, CSS_SANS_UI } = require('./commun.cjs');
const OUT = process.env.OUT || '/tmp/video-simulation';
const W = +(process.env.W || 960), H = +(process.env.H || 540), FPS = +(process.env.FPS || 12);
const SEGS = (process.env.SEGS || '1,2,3').split(',').map(Number);
const MACHINE = process.env.MACHINE || 'stm-1500'; // ancre de la page : stm-1500 ou dr1500-u
const DT = 1000 / FPS;
fs.mkdirSync(`${OUT}/img`, { recursive: true });
fs.mkdirSync(`${OUT}/essai`, { recursive: true });
// coupe agrandie en plein cadre pour la vidéo : sans barre de titre, boutons ni texte (les titres sont incrustés au
// montage) ; le cadran de pression reste, en haut à droite
const CSS_COUPE = `.sm-coupe.grande{top:0!important;left:0!important;right:0!important;bottom:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
.sm-coupe-tete,.sm-seq,.sm-coupe-lire,.sm-coupe-depart,.sm-coupe-entiere,.sm-coupe-geste{display:none!important}
.sm-coupe-pied{position:absolute!important;top:8px;right:8px;background:rgba(13,17,22,.55)!important;border-radius:8px}`;
// Séquence de la coupe : [chapitre (compté de 1), u de départ, durée montrée (s)]
const PLAN_SEQ = process.env.PLAN_SEQ ? JSON.parse(process.env.PLAN_SEQ) : [[11, 0.35, 3], [12, 0.2, 5.5], [13, 0.25, 5], [14, 0.15, 3.5], [17, 0.3, 4], [18, 0.4, 4.5], [19, 0.3, 4.5]];
const journal = [], tImages = [];
const LIMITE = +(process.env.LIMITE || 0); // heure limite du rendu (ms depuis 1970) : cadence de la Séquence ajustée
let n = fs.readdirSync(`${OUT}/img`).length; // reprise : numérotation après les images déjà faites
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

(async () => {
  const t0 = Date.now();
  const { b, p, errs } = await ouvrir(MACHINE, { W, H });
  log('chargé en', (Date.now() - t0) / 1000, 's');
  await p.addStyleTag({ content: CSS_SANS_UI + CSS_COUPE });
  await horlogeVirtuelle(p);
  // pas sans dessin (appels de dessin WebGL neutralisés) : la boucle de la page plafonne un pas à 0,1 s ; une image de
  // plus de 1/12 s est donc faite de plusieurs pas, seul le dernier est dessiné
  await p.evaluate(() => {
    const noms = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear'];
    const gls = () => [window.__sim.sc.renderer.getContext(), document.querySelector('.sm-coupe-vue canvas')?.getContext('webgl2')].filter(Boolean);
    window.__sansDessin = (on) => {
      for (const gl of gls()) {
        if (!gl.__orig) { gl.__orig = {}; for (const k of noms) gl.__orig[k] = gl[k]; }
        for (const k of noms) gl[k] = on ? () => {} : gl.__orig[k];
      }
    };
  });
  // Chronologie de l'étape 1 (sortie de l'aide-foreur) lue dans la page : instants du module (m.chrono : voyant vert,
  // démarrage) et changements de la ligne « en ce moment » (m.phase), pour caler les plans et les titres
  // (OUT/chrono.json, lu par titres.py). Pas de dessin : seul le cycle de la machine avance, puis l'étape est remise.
  const chrono = await p.evaluate(() => {
    const m = window.__sim.m;
    const c = { ...(m.chrono || {}), phases: [] };
    if (typeof m.phase !== 'function') return c;
    m.allerEtape(0);
    let avant = null;
    const fin = (c.marche || 16.6) + 1;
    for (let t = 0; t < fin; t += 0.05) {
      const ph = m.phase();
      if (ph !== avant) { c.phases.push([+t.toFixed(2), ph]); avant = ph; }
      m.avancer(0.05, 1);
    }
    m.allerEtape(0);
    return c;
  });
  fs.writeFileSync(`${OUT}/chrono.json`, JSON.stringify({ machine: MACHINE, ...chrono }, null, 1));
  log('chronologie', JSON.stringify(chrono));
  const T_VERT = chrono.vert || 15.1, T_MARCHE = chrono.marche || 16.6; // STM-1500 (lot 4) si la page ne les donne pas
  const pas = (k = 1) => p.evaluate(([k, DT]) => { for (let i = 0; i < k; i++) window.__pas(DT); }, [k, DT]);
  const capture = async (chemin) => {
    for (let essai = 0; essai < 3; essai++) {
      try { await p.screenshot({ path: chemin, type: 'jpeg', quality: 90, timeout: 180000 }); return; } catch (e) { log('capture ratée', e.message.slice(0, 80)); }
    }
  };
  const image = async (seg, quoi, dt = DT) => {
    await p.evaluate(([dt, DT]) => {
      const k = Math.max(1, Math.ceil(dt / DT - 1e-6));
      window.__sansDessin(true);
      for (let i = 0; i < k - 1; i++) window.__pas(dt / k);
      window.__sansDessin(false);
      window.__pas(dt / k);
    }, [dt, DT]);
    const nom = `${OUT}/img/f${String(++n).padStart(5, '0')}.jpg`;
    await capture(nom);
    journal.push({ n, seg, quoi, d: dt / 1000 });
    tImages.push(Date.now());
    if (n % 10 === 0) { log('image', n, seg, quoi, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); fs.writeFileSync(`${OUT}/journal-${SEGS.join('')}.json`, JSON.stringify(journal)); }
  };
  const vue = (k) => p.evaluate((k) => { const v = window.__sim.m.vues[k]; window.__sim.sc.allerA(v.pos, v.cible, true); }, k);
  // coupe : ouverte, agrandie, sans descente ; la scène principale n'est plus dessinée (cachée par la coupe)
  const ouvrirCoupe = async () => {
    await p.evaluate(() => {
      const s = window.__sim;
      if (!s.coupe.ouvert) document.querySelector('#coupe').click();
      s.coupe.agrandir(true);
      s.coupe.descendre(false);
      const r = s.sc.renderer;
      if (!r.__render) { r.__render = r.render; r.render = () => {}; }
    });
    await p.waitForFunction(() => window.__sim.coupe.piecesCatalogue, null, { timeout: 240000, polling: 1000 }).catch(() => log('(pièces du catalogue pas prêtes)'));
    await p.waitForTimeout(1500); // taille du canevas (ResizeObserver)
    await pas(2);
  };
  const fermerCoupe = () => p.evaluate(() => {
    const s = window.__sim;
    if (s.coupe.enSequence) s.coupe.sequence(false);
    if (s.coupe.ouvert) document.querySelector('#coupe').click();
    const r = s.sc.renderer;
    if (r.__render) { r.render = r.__render; delete r.__render; }
  });
  const accel = (a) => p.evaluate((a) => document.querySelector(`[data-accel="${a}"]`)?.click(), a);

  // ------------------------------------------------------------ images fixes de contrôle
  if (process.env.ESSAI) {
    // vue Porte : signe du foreur, aide-foreur qui sort ; vue Ensemble après le démarrage
    await vue('porte');
    for (const t of [1.5, 7, T_VERT + 0.3]) {
      await p.evaluate((t) => { const s = window.__sim; s.m.allerEtape(0); for (let i = 0; i < Math.round(30 * t); i++) s.m.avancer(1 / 30, 60); }, t);
      await pas(2);
      await capture(`${OUT}/essai/s1-porte-t${t.toFixed(1)}.jpg`);
    }
    await p.evaluate((t) => { const s = window.__sim; s.m.allerEtape(0); for (let i = 0; i < Math.round(30 * t); i++) s.m.avancer(1 / 30, 60); }, T_MARCHE + 0.5);
    await vue('ensemble'); await pas(2);
    await capture(`${OUT}/essai/s1-ensemble-demarrage.jpg`);
    await p.evaluate(() => { const s = window.__sim; s.m.allerEtape(1); for (let i = 0; i < 30 * 3; i++) s.m.avancer(1 / 30, 120); });
    await ouvrirCoupe();
    await pas(3);
    await capture(`${OUT}/essai/s2-forage.jpg`);
    for (const [c, u] of [[11, 0.5], [12, 0.5], [13, 0.6], [14, 0.4], [17, 0.6], [18, 0.6], [19, 0.6]]) {
      await p.evaluate(([c, u]) => window.__sim.coupe.chapitre(c - 1, u, false), [c, u]);
      await pas(2);
      await capture(`${OUT}/essai/s3-ch${c}.jpg`);
    }
    await fermerCoupe();
    log('images fixes faites : en attente de GO ou STOP');
    fs.writeFileSync(`${OUT}/essai/PRET`, '1');
    for (let i = 0; i < 600 && !fs.existsSync(`${OUT}/GO`) && !fs.existsSync(`${OUT}/STOP`); i++) await new Promise((r) => setTimeout(r, 2000));
    if (!fs.existsSync(`${OUT}/GO`)) { log('arrêt'); await b.close(); return; }
    await p.waitForTimeout(500);
  }

  // ------------------------------------------------------------ plans, cadence ajustée à l'heure limite
  // [segment, quoi, durée montrée (s de simulation), préparation]
  const PLANS = [
    [1, 'porte', T_VERT + 0.5, async () => { await accel(60); await p.evaluate(() => window.__sim.m.allerEtape(0)); await vue('porte'); await pas(3); }],
    [1, 'ensemble', T_MARCHE - T_VERT + 1.5, () => vue('ensemble')],
    [2, 'forage', 5, async () => { await accel(120); await p.evaluate(() => { const s = window.__sim; s.m.allerEtape(1); for (let i = 0; i < 30 * 1.5; i++) s.m.avancer(1 / 30, 120); }); await ouvrirCoupe(); }],
    ...PLAN_SEQ.map(([c, u, d], k) => [3, `ch${c}`, d, async () => { if (!k) await ouvrirCoupe(); await p.evaluate(([c, u]) => window.__sim.coupe.chapitre(c - 1, u, false), [c, u]); }]),
  ];
  for (const [k, [seg, quoi, d, prep]] of PLANS.entries()) {
    if (!SEGS.includes(seg)) continue;
    await prep();
    const reste = PLANS.slice(k).filter((x) => SEGS.includes(x[0])).reduce((a, x) => a + x[2], 0);
    const recents = tImages.slice(-8);
    const parImage = recents.length > 3 ? (recents[recents.length - 1] - recents[0]) / (recents.length - 1) : +(process.env.PAR_IMAGE || 10000);
    let f = FPS, dd = d;
    if (LIMITE) {
      const possibles = Math.max(1, (LIMITE - Date.now()) / parImage);
      f = Math.max(3, Math.min(FPS, Math.floor(possibles / reste)));
      if (possibles / reste < 3) dd = d * (possibles / reste) / 3; // plan raccourci
    }
    log('plan', seg, quoi, 'cadence', f, 'durée', dd.toFixed(1), 's/image', (parImage / 1000).toFixed(1));
    for (let i = 0; i < Math.max(3, Math.round(dd * f)); i++) await image(seg, quoi, 1000 / f);
  }
  fs.writeFileSync(`${OUT}/journal-${SEGS.join('')}.json`, JSON.stringify(journal));
  log('fini', n, 'images en', ((Date.now() - t0) / 1000).toFixed(0), 's');
  log('erreurs', JSON.stringify(errs.slice(0, 10)));
  await b.close();
})();
