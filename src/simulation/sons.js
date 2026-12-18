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
// Timbres, durées et volumes : valeurs non validées (sons de synthèse sobres, pas d'enregistrement de référence).
const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;

// Atténuation selon la distance (m) entre la caméra et la source : pleine jusqu'à 3 m, moitié à 8 m, plancher 0,2
// (valeurs non validées).
const PROCHE = 3, MOITIE = 5, PLANCHER = 0.2;
const attenuation = (d) => Math.max(PLANCHER, 1 / (1 + Math.max(0, d - PROCHE) / MOITIE));
// Verrou de la barrure : la languette entre dans la tête d'interverrouillage aux 2/3 de la course (porte-cloture.js)
const SEUIL_VERROU = 0.35;

/**
 * Essais seulement : contexte (un OfflineAudioContext, pour enregistrer le signal) et horloge (fonction : instant du
 * signal, s, à la place de ctx.currentTime, pour un cycle avancé hors du temps réel).
 */
export function creerSons({ contexte = null } = {}) {
  let ctx = null, maitre = null, actif = false, horloge = null;
  const maintenant = () => (horloge ? horloge() : ctx.currentTime);
  const v = {};
  let tFrappe = 0;
  let busMachine = null, busPorte = null, bruitBuf = null;
  // état précédent (détection des manœuvres) ; recaler : la prochaine image reprend l'état sans jouer de son
  let prec = null, recaler = true, coupPompe = 0;
  const journal = { liste: null }; // essais : tableau des sons joués (instant de l'étape, nom)

  function construire() {
    if (ctx || !(AC || contexte)) return;
    ctx = contexte || new AC();
    maitre = ctx.createGain();
    maitre.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    maitre.connect(comp).connect(ctx.destination);
    busMachine = ctx.createGain(); busMachine.connect(maitre);
    busPorte = ctx.createGain(); busPorte.connect(maitre);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let x = 0;
    for (let i = 0; i < d.length; i++) { x = 0.96 * x + 0.04 * (Math.random() * 2 - 1); d[i] = (Math.random() * 2 - 1) * 0.5 + x * 3; }
    bruitBuf = buf;
    const bruit = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
    const gain = (vers = busMachine) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(vers); return g; };
    const filtre = (type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };

    // moteur : fondamentale et harmoniques filtrées
    const gM = gain(), fM = filtre('lowpass', 500, 0.8);
    const oM = [osc('sawtooth', 30), osc('sine', 60), osc('sine', 120)];
    oM.forEach((o) => o.connect(fM));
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
    // frappe : bruit court filtré, déclenché à la fréquence de frappe
    const fF = filtre('lowpass', 900, 1.5);
    const gF = ctx.createGain(); gF.gain.value = 0;
    bruit().connect(fF).connect(gF).connect(busMachine);
    v.frappe = { g: gF };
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
      if (ctx.state === 'suspended' && !contexte) ctx.resume();
      vers(maitre.gain, actif ? 0.7 : 0, 0.1);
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
      if (!ctx || !actif) return;
      // volume selon la distance de la caméra (machine, porte)
      const cam = oreille?.position;
      vers(busMachine.gain, cam && oreille.machine ? attenuation(cam.distanceTo(oreille.machine)) : 1, 0.2);
      vers(busPorte.gain, cam && e.porte?.point ? attenuation(cam.distanceTo(e.porte.point)) : 1, 0.2);
      const vPorte = e.etape !== undefined ? manoeuvres(e, dt) : 0;
      coupPompe = Math.max(0, coupPompe - dt / 0.6);
      vers(v.moteur.g.gain, 0.22 * (e.moteur || 0));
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
      vers(v.ventilation.g.gain, 0.07 * (e.ventilation || 0), 0.5);
      vers(v.treuil.g.gain, 0.05 * (e.treuil || 0), 0.15);
      v.treuil.o.frequency.setTargetAtTime(60 + 90 * (e.treuil || 0), maintenant(), 0.15);
      // battant : 1/2,4 s pour 90° (enceinte.js) ; grincement léger, plus haut quand la porte est ouverte
      vers(v.grincement.g.gain, 0.018 * Math.min(1, vPorte / 0.5), 0.06);
      v.grincement.o.frequency.setTargetAtTime(470 + 110 * (e.porte?.ouvre || 0), maintenant(), 0.1);
      if (e.frappe > 0) {
        tFrappe -= dt;
        if (tFrappe <= 0) {
          tFrappe += 1 / e.frappe;
          if (tFrappe < 0) tFrappe = 0;
          const t = maintenant();
          v.frappe.g.gain.cancelScheduledValues(t);
          v.frappe.g.gain.setValueAtTime(0.55, t);
          v.frappe.g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        }
      }
    },
    couper() { if (ctx && actif) vers(maitre.gain, 0, 0.05); },
    detruire() { if (ctx) ctx.close(); ctx = null; actif = false; },
  };
}
