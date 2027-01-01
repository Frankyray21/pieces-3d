// Sources citées par plusieurs leçons, et rappels de sécurité communs. Une source qui ne sert qu'à une famille reste dans le fichier de cette famille.
export const S = {
  a11vo: ['Bosch Rexroth, pompe A11VO', 'https://hydraulicsonline.com/wp-content/uploads/2019/03/Bosch-Rexroth-A11VO.pdf'],
  a4vg: ['Bosch Rexroth, pompe A4VG', 'https://hydraulicsonline.com/wp-content/uploads/2019/03/Bosch-Rexroth-A4VG-Series-40.pdf'],
  a6vm: ['Bosch Rexroth, moteur AA6VM', 'https://hydraulicsonline.com/wp-content/uploads/2019/12/Bosch-Rexroth-AA6VM-Series-63.pdf'],
  kf: ['Pratissoli, pompes KF', 'https://www.johnbrooks.ca/hubfs/JohnBrooks/Resources/Pratissoli-Series-KF-High-Pressure-Plunger-Pumps.pdf'],
  hatz: ['Hatz 3H50TIC, fiche technique', 'https://www.lectura-specs.com/en/model/components/engines-hatz/3h50tic-11703113'],
  orb: ['Danfoss, moteurs orbitaux', 'https://pdf.directindustry.com/pdf/danfoss-power-solutions/general-orbital-motors-technical-information/4998-430311.html'],
  sun: ["Sun Hydraulics, valve d'équilibrage CBCA", 'https://cdn.shopify.com/s/files/1/0492/5138/5505/files/Sun_Hydraulics_CBCALHN_Metric_Datasheet.pdf'],
  helac: ['Helac (Parker), actionneurs hélicoïdaux', 'https://discover.parker.com/helac-actuators'],
  u6: ['Epiroc, brochure Diamec Smart 6', 'https://www.epiroc.com/content/dam/epiroc/surface-and-exploration/2-exploration-drill-rigs/diamec/diamec-smart-range/web_pdf_diamecsmart6/9868%200158%2001d%20Diamec%20Smart%206%20Epiroc%20brochure_WEB.pdf'],
  cchst: ['CCHST, sécurité des systèmes hydrauliques', 'https://www.cchst.ca/oshanswers/safety_haz/garages/hydraulic_general.pdf'],
  m4: ['Bosch Rexroth, distributeur M4-12', 'https://paro.nl/library//storage/datasheets/BoschRexroth/EN/re64276.pdf/datasheet.html'],
  pvg: ['Danfoss, distributeurs PVG 32 (coupe et légende)', 'https://assets.danfoss.com/documents/406946/BC152886483664en-001602.pdf'],
  sd25: ['Walvoil, distributeur SD25', 'https://hydraulicsonline.com/wp-content/uploads/2021/07/Walvoil-SD25.pdf'],
  ls: ['Bosch Rexroth, commande à détection de charge M4-12', 'https://www.slideshare.net/slideshow/load-sensing-control-2m412pdf/251578895'],
  vis: ["Couronne d'orientation à vis (Wikipédia)", 'https://en.wikipedia.org/wiki/Slewing_drive'],
  gft: ['Bosch Rexroth, frein à disques des réducteurs GFT', 'https://manualslib.com/manual/2874381/Bosch-Rexroth-Mobilex-Gft-W-30-Series.html?page=21'],
  dth: ['Marteau fond de trou (Wikipédia)', 'https://en.wikipedia.org/wiki/Down-the-hole_drill'],
  poc: ['Poclain, moteurs à pistons radiaux MS08', 'https://poclain.com/sites/default/files/2023-07/801478189C.pdf'],
  ssw: ['WEG, démarreur progressif SSW07 : rampe de tension, dérivation intégrée', 'https://cdn.automationdirect.com/static/specs/ssw07softstarter.pdf'],
  cadenas: ['CNESST, travail sur des installations électriques', 'https://www.cnesst.gouv.qc.ca/fr/prevention-securite/identifier-corriger-risques/liste-informations-prevention/travail-sur-installations-electriques'],
  croix: ['Vis à filets croisés (Firgelli)', 'https://www.firgelliauto.com/en-ee/blogs/mechanisms/self-reversing-motion-contrivance'],
};
export const PRESSION = "L'huile peut rester sous pression moteur arrêté. Fais tomber la pression avant de desserrer un raccord, et cherche une fuite avec un carton, jamais avec la main : un jet fin traverse la peau. Une injection d'huile est une urgence médicale.";
export const CHARGE = "Bloque ou soutiens la charge avant d'ouvrir le circuit : une fois la valve dévissée, plus rien d'hydraulique ne la retient.";
