// Sons synthétisés (Web Audio, aucun fichier) : moteur électrique ou groupe hydraulique, sifflement de la rotation,
// frappe du marteau fond-de-trou, eau de forage, souffle de l'air comprimé, treuil de câble, ventilation de la
// galerie. Le son démarre au premier geste (règle des navigateurs) ; coupé par défaut, l'utilisateur l'active d'un
// bouton : rien n'est créé (aucun AudioContext) avant ce geste.
//
// Sons de manœuvre (foreuses au diamant avec enceinte : STM-1500, DR1500), déclenchés par les changements d'état que
// la machine donne dans son() :
//   - porte de la clôture (porte : { ouvre, verrou, point }) : grincement des pentures tant que le battant bouge, choc
//     du battant qui se ferme contre le cadre, clic du verrou d'interverrouillage poussé (voyant vert) ou tiré ;
//   - mandrin et serre-tiges (mandrin, serre : booléens) : chuintement d'huile puis coup sourd de la pièce qui se ferme
//     ou s'ouvre ; la pompe hydraulique prend un peu de charge pendant la manœuvre.
// Le volume baisse avec la distance de la caméra à la machine (oreille.machine) et à la porte (porte.point) ; la
// ventilation de la galerie (bruit de fond) n'en dépend pas.
// Coupe du trou : ses propres sons (coupe-sons.js : le coup de chaque étape) passent par ce même appareil (atelier). Pendant
// que sa séquence joue, la machine derrière baisse (devant) : la séquence n'est pas la machine.
// Pause : tout se tait (ecran.js donne un état de silence). Page cachée (autre onglet, téléphone verrouillé) : l'image
// s'arrête, donc le son aussi (contexte suspendu) ; au retour, il repart, au toucher suivant si l'appareil le demande.
// Timbres, durées et volumes : valeurs non validées (sons de synthèse sobres, pas d'enregistrement de référence).
const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;

// Atténuation selon la distance (m) entre la caméra et la source : pleine jusqu'à 3 m, moitié à 8 m, plancher 0,2
// (valeurs non validées).
const PROCHE = 3, MOITIE = 5, PLANCHER = 0.2;
const attenuation = (d) => Math.max(PLANCHER, 1 / (1 + Math.max(0, d - PROCHE) / MOITIE));
// Verrou de la barrure : la languette entre dans la tête d'interverrouillage aux 2/3 de la course (porte-cloture.js)
const SEUIL_VERROU = 0.35;
const VOLUME = 0.9;
const GESTES = ['pointerup', 'touchend', 'keydown']; // gestes qui permettent de reprendre un son interrompu

/**
 * Essais seulement : contexte (un OfflineAudioContext, pour enregistrer le signal) et horloge (fonction : instant du
 * signal, s, à la place de ctx.currentTime, pour un cycle avancé hors du temps réel).
 */
export function creerSons({ contexte = null } = {}) {
  let ctx = null, maitre = null, actif = false, horloge = null;
  const maintenant = () => (horloge ? horloge() : ctx.currentTime);
  const v = {};
  let busMachine = null, busPorte = null, busCoupe = null, bruitBuf = null;
  let recul = 1; // part laissée aux sons de la machine à la prochaine image (devant)
  // état précédent (détection des manœuvres) ; recaler : la prochaine image reprend l'état sans jouer de son
  let prec = null, recaler = true, coupPompe = 0;
  const journal = { liste: null }; // essais : tableau des sons joués (instant de l'étape, nom)

  function construire() {
    if (ctx || !(AC || contexte)) return;
    ctx = contexte || new AC();
    if (!contexte) ['visibilitychange', ...GESTES].forEach((g) => document.addEventListener(g, reveiller, true));
    maitre = ctx.createGain();
    maitre.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    // garde-fou contre la saturation seulement : plus bas, il écrasait les différences entre les étapes
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
    maitre.connect(comp).connect(ctx.destination);
    busMachine = ctx.createGain(); busMachine.connect(maitre);
    busPorte = ctx.createGain(); busPorte.connect(maitre);
    // Bruit de fond commun : boucle de 7,3 s (à 2 s, on entendait le motif revenir), bouts fondus l'un dans l'autre ;
    // chaque son la lit d'un autre endroit, pour ne pas varier avec les autres.
    const n = Math.round(ctx.sampleRate * 7.3), fondu = Math.round(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let x = 0;
    const suivant = () => { x = 0.96 * x + 0.04 * (Math.random() * 2 - 1); return (Math.random() * 2 - 1) * 0.5 + x * 3; };
    for (let i = 0; i < n; i++) d[i] = suivant();
    for (let i = 0; i < fondu; i++) { const k = i / fondu; d[i] = d[i] * Math.sqrt(k) + suivant() * Math.sqrt(1 - k); }
    bruitBuf = buf;
    const bruit = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 7); return s; };
    const gain = (vers = busMachine) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(vers); return g; };
    const filtre = (type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
    busCoupe = filtre('lowpass', 7000, 0.5); busCoupe.connect(maitre); // (coupe du trou : aigus adoucis, on l'écoute en classe)

    // moteur : fondamentale et harmoniques filtrées
    // (surtout des harmoniques : un haut-parleur de téléphone ne rend pas les graves, qui ne font que prendre la place)
    const gM = gain(), fM = filtre('lowpass', 850, 0.7);
    const oM = [osc('sawtooth', 30), osc('sine', 60), osc('sine', 120)];
    oM.forEach((o, i) => { const g = ctx.createGain(); g.gain.value = [1, 0.45, 0.35][i]; o.connect(g).connect(fM); });
    fM.connect(gM);
    v.moteur = { g: gM, o: oM };
    // rotation : sifflement de la transmission (hauteur selon la vitesse)
    const gR = gain(), fR = filtre('bandpass', 800, 8);
    bruit().connect(fR).connect(gR);
    const oR = osc('triangle', 200);
    const gRo = ctx.createGain(); gRo.gain.value = 0.15; oR.connect(gRo).connect(gR);
    v.rotation = { g: gR, f: fR, o: oR };
    // eau / boue
    const gE = gain(), fE = filtre('highpass', 1800, 0.5);
    bruit().connect(fE).connect(gE);
    v.eau = { g: gE };
    // air comprimé (souffle)
    const gA = gain(), fA = filtre('bandpass', 2500, 0.7);
    bruit().connect(fA).connect(gA);
    v.air = { g: gA };
    // frappe du marteau : boucle de coups (boucleFrappe), lancée à la première frappe
    v.frappe = { g: gain(), s: null, hz: 0 };
    // couronne diamantée dans le roc (forage au diamant) : grondement grave et rugueux, modulé lentement
    const gC = gain(), fC = filtre('bandpass', 260, 1.6);
    bruit().connect(fC).connect(gC);
    const lfo = osc('sine', 0.7), gL = ctx.createGain(); gL.gain.value = 60;
    lfo.connect(gL).connect(fC.frequency);
    v.roc = { g: gC, f: fC };
    // pompe hydraulique (groupe des foreuses au diamant) : sifflement aigu et régulier, plus fort et plus haut en charge
    const gP = gain(), oP = osc('sine', 1180), fP = filtre('bandpass', 1180, 12);
    oP.connect(fP).connect(gP);
    v.pompe = { g: gP, o: oP };
    // ventilation de la galerie (conduit et ventilateur auxiliaire) : grondement grave et continu, ambiance de mine
    // (bruit de fond partout : pas d'atténuation selon la distance)
    const gV = gain(maitre), fV = filtre('lowpass', 140, 0.7);
    bruit().connect(fV).connect(gV);
    v.ventilation = { g: gV };
    // treuil de câble : moteur hydraulique qui chante avec la vitesse du câble
    const gT = gain(), oT = osc('sawtooth', 70), fT = filtre('bandpass', 420, 3);
    oT.connect(fT).connect(gT);
    v.treuil = { g: gT, o: oT };
    // grincement des pentures de la porte : son frotté, un peu tremblé, tant que le battant tourne
    const gG = gain(busPorte), oG = osc('sawtooth', 520), fG = filtre('bandpass', 1650, 7);
    const vib = osc('sine', 6.5), gVib = ctx.createGain(); gVib.gain.value = 22;
    vib.connect(gVib).connect(oG.frequency);
    oG.connect(fG).connect(gG);
    v.grincement = { g: gG, o: oG };
  }

  /** Boucle de 2 s de coups du marteau à hz coups par seconde (cadence tenue par l'horloge du son : elle ne dépend pas du
   *  nombre d'images par seconde). Un coup : choc sourd, tintement d'acier et bouffée de bruit, chacun un peu différent. */
  function boucleFrappe(hz) {
    const fe = ctx.sampleRate, nb = Math.max(1, Math.round(hz * 2)), pas = Math.round(fe / hz), n = nb * pas;
    const buf = ctx.createBuffer(1, n, fe), d = buf.getChannelData(0), duree = Math.round(0.09 * fe);
    for (let c = 0; c < nb; c++) {
      const a = 0.82 + 0.18 * Math.random(), h = 1 + 0.03 * (Math.random() - 0.5);
      let b = 0;
      for (let i = 0; i < duree; i++) {
        const t = i / fe, m = Math.min(1, t / 0.0012); // montée de 1,2 ms
        b = 0.55 * b + 0.45 * (Math.random() * 2 - 1);
        d[(c * pas + i) % n] += a * m * (0.6 * Math.sin(2 * Math.PI * h * (150 * t + 1.1 * (1 - Math.exp(-t / 0.008)))) * Math.exp(-t / 0.014)
          + 0.24 * Math.sin(2 * Math.PI * h * 930 * t) * Math.exp(-t / 0.011) + 0.12 * Math.sin(2 * Math.PI * h * 2140 * t) * Math.exp(-t / 0.007)
          + 0.5 * b * Math.exp(-t / 0.006));
      }
    }
    return buf;
  }
  function lancerFrappe(hz) {
    const F = v.frappe;
    F.s?.stop();
    F.hz = hz;
    F.s = ctx.createBufferSource();
    F.s.buffer = boucleFrappe(hz); F.s.loop = true;
    F.s.connect(F.g); F.s.start();
  }

  /** Met le contexte en marche ou en attente : en attente quand la page est cachée ; repris au retour, ou au toucher
   *  suivant (l'iPhone interrompt le son lors d'un appel ou du verrouillage et attend un geste pour le rendre). */
  function reveiller() {
    if (!ctx || contexte) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (actif && ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  const vers = (p, x, tau = 0.08) => p.setTargetAtTime(x, maintenant(), tau);

  // ------------------------------------------------------------ sons ponctuels (nœuds créés puis arrêtés)
  /** Partiel amorti : sinus de fréquence f (glisse vers f2), amplitude a, demi-vie d (s), départ t, vers la sortie. */
  function partiel(sortie, t, f, a, d, f2 = f) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f, t);
    if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d * 2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(a, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d * 5);
    o.connect(g).connect(sortie);
    o.start(t); o.stop(t + d * 5 + 0.05);
  }
  /** Bouffée de bruit filtré (type, fréquence, Q), amplitude a, montée m, demi-vie d (s), départ t. */
  function souffle(sortie, t, type, f, q, a, m, d) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruitBuf; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(a, t + m);
    g.gain.exponentialRampToValueAtTime(0.0001, t + m + d * 5);
    s.connect(b).connect(g).connect(sortie);
    s.start(t, Math.random()); s.stop(t + m + d * 5 + 0.05);
  }
  const SONS = {
    // battant d'acier qui frappe le cadre : coup métallique (partiels non harmoniques) et cliquetis du grillage
    choc(t) {
      partiel(busPorte, t, 172, 0.32, 0.07);
      partiel(busPorte, t, 447, 0.2, 0.05);
      partiel(busPorte, t, 1013, 0.1, 0.03);
      partiel(busPorte, t, 2290, 0.05, 0.015);
      souffle(busPorte, t, 'lowpass', 1400, 0.7, 0.35, 0.002, 0.012);
      souffle(busPorte, t + 0.05, 'bandpass', 3200, 1.5, 0.05, 0.01, 0.05);
    },
    // languette du verrou qui entre dans la tête d'interverrouillage (poussé) ou en sort (tiré) : clic sec
    verrouPousse(t) { this.clic(t, 1); },
    verrouTire(t) { this.clic(t, 0.78); },
    clic(t, h) {
      souffle(busPorte, t, 'highpass', 2200 * h, 0.7, 0.22, 0.001, 0.005);
      partiel(busPorte, t, 2650 * h, 0.12, 0.008);
      partiel(busPorte, t + 0.012, 3900 * h, 0.06, 0.005);
      partiel(busPorte, t, 170 * h, 0.16, 0.012);
    },
    // vérin hydraulique : chuintement de l'huile, puis la pièce qui arrive en butée (coup sourd ; un médium et un timbre
    // métallique pour qu'on l'entende aussi sur un haut-parleur de téléphone, qui ne rend pas les graves)
    hydraulique(t, grave, metal) {
      souffle(busMachine, t, 'bandpass', 3400, 0.8, 0.05, 0.03, 0.06);
      partiel(busMachine, t + 0.16, grave, 0.34, 0.035, grave * 0.55);
      partiel(busMachine, t + 0.16, grave * 3.1, 0.16, 0.022, grave * 2.2);
      partiel(busMachine, t + 0.16, metal, 0.08, 0.02);
      souffle(busMachine, t + 0.16, 'lowpass', 900, 0.7, 0.2, 0.002, 0.012);
    },
    // serre-tiges (rod holder) : mâchoires lourdes, coup plus grave
    serreFerme(t) { this.hydraulique(t, 92, 640); },
    serreOuvre(t) { this.hydraulique(t, 80, 560); },
    // mandrin Boyles (chuck) : coup plus sec, un peu métallique
    mandrinFerme(t) { this.hydraulique(t, 138, 920); },
    mandrinOuvre(t) { this.hydraulique(t, 118, 820); },
  };
  const NOMS = { choc: 'porte-fermee', verrouPousse: 'verrou-pousse', verrouTire: 'verrou-tire', serreFerme: 'serre-tiges-ferme',
    serreOuvre: 'serre-tiges-ouvert', mandrinFerme: 'mandrin-ferme', mandrinOuvre: 'mandrin-ouvert' };
  function jouer(nom, e) {
    SONS[nom](maintenant() + 0.01);
    noter(NOMS[nom] || nom, e);
  }
  function noter(nom, e) {
    if (journal.liste) journal.liste.push({ nom, etape: e.etape, t: e.t, signal: maintenant() + 0.01 });
  }

  /** Manœuvres depuis l'image précédente (porte, verrou, mandrin, serre-tiges, rotation et treuil pour le journal). */
  function manoeuvres(e, dt) {
    const p = e.porte;
    const etat = { etape: e.etape, t: e.t, ouvre: p?.ouvre, verrou: p?.verrou, mandrin: e.mandrin, serre: e.serre,
      tourne: (e.rotation || 0) > 0.02, treuil: (e.treuil || 0) > 0.05 };
    let vitesse = 0;
    if (!recaler && prec) {
      if (p && prec.ouvre !== undefined) {
        vitesse = Math.abs(p.ouvre - prec.ouvre) / Math.max(dt, 1e-3);
        if (p.ouvre < 0.005 && prec.ouvre >= 0.005) jouer('choc', e);
        if (p.verrou < SEUIL_VERROU && prec.verrou >= SEUIL_VERROU) jouer('verrouPousse', e);
        if (p.verrou >= SEUIL_VERROU && prec.verrou < SEUIL_VERROU) jouer('verrouTire', e);
        if (p.ouvre >= 0.005 && prec.ouvre < 0.005) noter('porte-ouverte', e);
      }
      if (e.serre !== undefined && e.serre !== prec.serre) { jouer(e.serre ? 'serreFerme' : 'serreOuvre', e); coupPompe = 1; }
      if (e.mandrin !== undefined && e.mandrin !== prec.mandrin) { jouer(e.mandrin ? 'mandrinFerme' : 'mandrinOuvre', e); coupPompe = 1; }
      if (etat.tourne !== prec.tourne) noter(etat.tourne ? 'rotation-depart' : 'rotation-arret', e);
      if (etat.treuil !== prec.treuil) noter(etat.treuil ? 'treuil-depart' : 'treuil-arret', e);
    }
    recaler = false;
    prec = etat;
    return vitesse;
  }

  return {
    get actif() { return actif; },
    basculer() {
      construire();
      if (!ctx) return false;
      actif = !actif;
      recaler = true; // l'état a pu changer son coupé : rien à rejouer
      if (actif) reveiller();
      vers(maitre.gain, actif ? VOLUME : 0, 0.1);
      if (!actif && !contexte) setTimeout(() => { if (ctx && !actif) ctx.suspend(); }, 700); // coupé : l'appareil se repose
      return actif;
    },
    /** L'étape a changé d'un coup (Précédent, Suivant, frise, répétition) : pas de son de manœuvre pour ce saut. */
    recaler() { recaler = true; },
    /** Essais : tableau où noter les sons joués ({ nom, etape, t (temps de l'étape), ctx }), ou null. */
    set journal(l) { journal.liste = l; },
    get journal() { return journal.liste; },
    set horloge(f) { horloge = f; },
    /**
     * e : { moteur (0-1), hz (fréquence du moteur), rotation (0-1), trMin, eau (0-1), air (0-1), frappe (Hz, 0 : arrêt),
     *       roc (0-1 : couronne qui coupe le roc), pompe (0-1 : pompe hydraulique en charge),
     *       treuil (0-1 : vitesse du câble), ventilation (0-1 : bruit de fond de la galerie),
     *       facultatifs : etape, t, mandrin, serre (booléens), porte { ouvre (0 fermée → 1), verrou (0 engagé → 1 tiré),
     *       point (monde) } }.
     * oreille (facultatif) : { position (caméra, monde), machine (point de la machine, monde) } pour le volume.
     */
    maj(e, dt, oreille) {
      const part = recul; recul = 1; // (redemandé à chaque image : coupe fermée, la machine reprend son volume)
      if (!ctx || !actif) return;
      // volume selon la distance de la caméra (machine, porte)
      const cam = oreille?.position;
      vers(busMachine.gain, part * (cam && oreille.machine ? attenuation(cam.distanceTo(oreille.machine)) : 1), 0.2);
      vers(busPorte.gain, part * (cam && e.porte?.point ? attenuation(cam.distanceTo(e.porte.point)) : 1), 0.2);
      const vPorte = e.etape !== undefined ? manoeuvres(e, dt) : 0;
      coupPompe = Math.max(0, coupPompe - dt / 0.6);
      vers(v.moteur.g.gain, 0.15 * (e.moteur || 0));
      const hz = e.hz || 30;
      v.moteur.o[0].frequency.setTargetAtTime(hz, maintenant(), 0.2);
      v.moteur.o[1].frequency.setTargetAtTime(hz * 2, maintenant(), 0.2);
      v.moteur.o[2].frequency.setTargetAtTime(hz * 4, maintenant(), 0.2);
      vers(v.rotation.g.gain, 0.12 * (e.rotation || 0));
      const f = 300 + Math.min(1200, (e.trMin || 0)) * 1.4;
      v.rotation.f.frequency.setTargetAtTime(f, maintenant(), 0.2);
      v.rotation.o.frequency.setTargetAtTime(f / 4, maintenant(), 0.2);
      vers(v.eau.g.gain, 0.1 * (e.eau || 0));
      vers(v.air.g.gain, 0.16 * (e.air || 0));
      vers(v.roc.g.gain, 0.3 * (e.roc || 0), 0.25);
      const pompe = Math.min(1, (e.pompe || 0) + (e.pompe ? 0.3 * coupPompe : 0));
      vers(v.pompe.g.gain, 0.025 * pompe, 0.3);
      v.pompe.o.frequency.setTargetAtTime(1100 + 160 * pompe, maintenant(), 0.4);
      vers(v.ventilation.g.gain, 0.07 * part * (e.ventilation || 0), 0.5);
      vers(v.treuil.g.gain, 0.05 * (e.treuil || 0), 0.15);
      v.treuil.o.frequency.setTargetAtTime(60 + 90 * (e.treuil || 0), maintenant(), 0.15);
      // battant : 1/2,4 s pour 90° (enceinte.js) ; grincement léger, plus haut quand la porte est ouverte
      vers(v.grincement.g.gain, 0.018 * Math.min(1, vPorte / 0.5), 0.06);
      v.grincement.o.frequency.setTargetAtTime(470 + 110 * (e.porte?.ouvre || 0), maintenant(), 0.1);
      if (e.frappe > 0 && e.frappe !== v.frappe.hz) lancerFrappe(e.frappe);
      vers(v.frappe.g.gain, e.frappe > 0 ? 0.5 : 0, 0.03);
    },
    /** Séquence de la coupe du trou (coupe-sons.js) : à cette image, la machine ne garde que la part k (0 à 1) de son volume. */
    devant(k) { recul = k; },
    /** De quoi fabriquer un son de la coupe : { ctx, vers (où le brancher), bruit, t (son début, s) } ; null tant qu'on
     *  n'entend rien (son coupé, appareil en attente d'un geste, page cachée : sinon les sons s'entasseraient au réveil). */
    get atelier() { return ctx && actif && (contexte || horloge || ctx.state === 'running') ? { ctx, vers: busCoupe, bruit: bruitBuf, t: maintenant() + 0.01 } : null; },
    /** Petit carillon de deux notes (badge gagné : jeu.js), seulement si le son est en marche. */
    carillon() {
      if (!ctx || !actif) return;
      [[784, 0], [1175, 0.11]].forEach(([f, d]) => {
        const t = maintenant() + 0.02 + d, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g).connect(maitre);
        o.start(t); o.stop(t + 0.25);
      });
    },
    detruire() {
      const c = ctx;
      if (c && !contexte) {
        ['visibilitychange', ...GESTES].forEach((g) => document.removeEventListener(g, reveiller, true));
        // baissé avant d'être fermé : coupé net, le son claquait
        vers(maitre.gain, 0, 0.02);
        setTimeout(() => c.close().catch(() => {}), 150);
      }
      ctx = null; actif = false;
    },
  };
}
