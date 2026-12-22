// STM-1500 refaite à neuf par Opus 5.6 d'après le manuel et les photos de vraies machines (voir RELEVE.md).
import console_ from './console/index.js';
import foreuse from './foreuse/index.js';

export default { ...console_, ...foreuse };
export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel de la STM-1500 (pages 1.01 à 8.4) et photos de machines réelles',
  usure: { vue: 'P002', options: { neuve: true } },
};
