// P153 — Pressostat du système d'extinction 1014892 (manuel 2011076, pages 128 et 129 ; photo du manuel et photo de
// la cabine de la MRI 4845 : étiquette « PRESSURE SWITCH FIRE SYSTEM »).
// Pressostat 1016996 : corps noir à bague d'étiquette blanche, six-pans et queue inox 1/4 NPT, câble noir à deux
// conducteurs ; trousse de connecteurs 1016997 : fiche grise surmoulée et manchon noir au bout du câble.
// Repère : origine au bout de la queue filetée (orifice de pression), axe du pressostat selon +y, câble vers +x.
// Cotes estimées (photo) : corps Ø 30 × 48 mm, six-pans 22 mm, queue 1/4 NPT 14 mm ; câble Ø 6 mm ; fiche
// Ø 24 × 70 mm.
export function pressostat(api) {
  const { S } = api;
  const { at, group, cyl, lathe } = S;
  const g = group();
  // Queue 1/4 NPT inox et six-pans.
  g.add(at(lathe([[0, 0], [0.0065, 0], [0.0069, 0.014], [0, 0.014]], 'chrome', { seg: 16 }), [0, 0, 0]));
  g.add(at(S.nut(0.022, 0.012, 'chrome'), [0, 0.02, 0]));
  g.add(at(cyl(0.009, 0.008, 'chrome'), [0, 0.03, 0]));
  // Corps noir, bague d'étiquette blanche, chapeau bombé et presse-étoupe.
  g.add(at(lathe([[0, 0], [0.013, 0], [0.015, 0.003], [0.015, 0.045], [0.012, 0.05], [0, 0.05]], 'blackCast', { seg: 28 }), [0, 0.034, 0]));
  g.add(at(S.shell(0.0153, 0.0148, 0.018, 'white', { seg: 28 }), [0, 0.058, 0]));
  g.add(at(cyl(0.006, 0.012, 'blackCast'), [0, 0.09, 0]));
  return g;
}

export default function P153(api) {
  const { S } = api;
  const { at, group, cyl } = S;
  // 1 — pressostat 1016996 et son câble (sortie par le haut, boucle vers +x, comme sur les photos).
  const sw = pressostat(api);
  sw.add(S.cable([[0, 0.096, 0], [0, 0.13, 0], [0.04, 0.18, 0.01], [0.13, 0.2, 0.03], [0.22, 0.16, 0.03], [0.26, 0.1, 0.02]], 0.003, { material: 'black' }));
  api.part('1', sw, [0, 0, 0]);
  // 2 — trousse de connecteurs 1016997 : fiche grise surmoulée, manchon noir, bouchon gris.
  const k = group(
    at(cyl(0.012, 0.025, 'lightGrey', { axis: 'y', seg: 6 }), [0, 0.0125, 0]),
    at(cyl(0.011, 0.045, 'blackCast', { axis: 'y' }), [0, 0.047, 0]),
    at(cyl(0.012, 0.022, 'lightGrey', { axis: 'y', seg: 6 }), [0, 0.08, 0]),
    at(cyl(0.009, 0.012, 'lightGrey', { axis: 'y' }), [0, 0.097, 0]),
  );
  api.part('2', at(k, [0.262, 0.098, 0.02], [0, 0, Math.PI]), [0.12, -0.08, 0]);
  return { view: { dir: [0.6, 0.5, 1] } };
}
