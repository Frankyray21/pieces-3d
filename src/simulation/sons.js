// Sons synthétisés (Web Audio, aucun fichier) : moteur électrique ou groupe hydraulique, sifflement de la rotation,
// frappe du marteau fond-de-trou, eau de forage, souffle de l'air comprimé, treuil de câble, ventilation de la
// galerie. Le son démarre au premier geste (règle des navigateurs) ; coupé par défaut, l'utilisateur l'active d'un
// bouton.
const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;

export function creerSons() {
  let ctx = null, maitre = null, actif = false;
  const v = {};
  let tFrappe = 0;

  function construire() {
    if (ctx || !AC) return;
    ctx = new AC();
    maitre = ctx.createGain();
    maitre.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    maitre.connect(comp).connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let x = 0;
    for (let i = 0; i < d.length; i++) { x = 0.96 * x + 0.04 * (Math.random() * 2 - 1); d[i] = (Math.random() * 2 - 1) * 0.5 + x * 3; }
    const bruit = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
    const gain = () => { const g = ctx.createGain(); g.gain.value = 0; g.connect(maitre); return g; };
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
    bruit().connect(fF).connect(gF).connect(maitre);
    v.frappe = { g: gF };
    // couronne diamantée dans le roc (forage au diamant) : grondement grave et rugueux, modulé lentement
    const gC = gain(), fC = filtre('bandpass', 260, 1.6);
    bruit().connect(fC).connect(gC);
    const lfo = osc('sine', 0.7), gL = ctx.createGain(); gL.gain.value = 60;
    lfo.connect(gL).connect(fC.frequency);
    v.roc = { g: gC, f: fC };
    // pompe hydraulique (groupe des foreuses au diamant) : sifflement aigu et régulier
    const gP = gain(), oP = osc('sine', 1180), fP = filtre('bandpass', 1180, 12);
    oP.connect(fP).connect(gP);
    v.pompe = { g: gP, o: oP };
    // ventilation de la galerie (conduit et ventilateur auxiliaire) : grondement grave et continu, ambiance de mine
    const gV = gain(), fV = filtre('lowpass', 140, 0.7);
    bruit().connect(fV).connect(gV);
    v.ventilation = { g: gV };
    // treuil de câble : moteur hydraulique qui chante avec la vitesse du câble
    const gT = gain(), oT = osc('sawtooth', 70), fT = filtre('bandpass', 420, 3);
    oT.connect(fT).connect(gT);
    v.treuil = { g: gT, o: oT };
  }

  const vers = (p, x, tau = 0.08) => p.setTargetAtTime(x, ctx.currentTime, tau);

  return {
    get actif() { return actif; },
    basculer() {
      construire();
      if (!ctx) return false;
      actif = !actif;
      if (ctx.state === 'suspended') ctx.resume();
      vers(maitre.gain, actif ? 0.7 : 0, 0.1);
      return actif;
    },
    /**
     * e : { moteur (0-1), hz (fréquence du moteur), rotation (0-1), trMin, eau (0-1), air (0-1), frappe (Hz, 0 : arrêt),
     *       roc (0-1 : couronne qui coupe le roc), pompe (0-1 : pompe hydraulique en charge),
     *       treuil (0-1 : vitesse du câble), ventilation (0-1 : bruit de fond de la galerie) }.
     */
    maj(e, dt) {
      if (!ctx || !actif) return;
      vers(v.moteur.g.gain, 0.22 * (e.moteur || 0));
      const hz = e.hz || 30;
      v.moteur.o[0].frequency.setTargetAtTime(hz, ctx.currentTime, 0.2);
      v.moteur.o[1].frequency.setTargetAtTime(hz * 2, ctx.currentTime, 0.2);
      v.moteur.o[2].frequency.setTargetAtTime(hz * 4, ctx.currentTime, 0.2);
      vers(v.rotation.g.gain, 0.12 * (e.rotation || 0));
      const f = 300 + Math.min(1200, (e.trMin || 0)) * 1.4;
      v.rotation.f.frequency.setTargetAtTime(f, ctx.currentTime, 0.2);
      v.rotation.o.frequency.setTargetAtTime(f / 4, ctx.currentTime, 0.2);
      vers(v.eau.g.gain, 0.1 * (e.eau || 0));
      vers(v.air.g.gain, 0.16 * (e.air || 0));
      vers(v.roc.g.gain, 0.3 * (e.roc || 0), 0.25);
      vers(v.pompe.g.gain, 0.025 * (e.pompe || 0), 0.3);
      v.pompe.o.frequency.setTargetAtTime(1100 + 160 * (e.pompe || 0), ctx.currentTime, 0.4);
      vers(v.ventilation.g.gain, 0.07 * (e.ventilation || 0), 0.5);
      vers(v.treuil.g.gain, 0.05 * (e.treuil || 0), 0.15);
      v.treuil.o.frequency.setTargetAtTime(60 + 90 * (e.treuil || 0), ctx.currentTime, 0.15);
      if (e.frappe > 0) {
        tFrappe -= dt;
        if (tFrappe <= 0) {
          tFrappe += 1 / e.frappe;
          if (tFrappe < 0) tFrappe = 0;
          const t = ctx.currentTime;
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
