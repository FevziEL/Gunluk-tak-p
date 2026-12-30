import type { Ayarlar, Yiyecek } from '../cekirdek/tipler';
import usda from './yiyecekler.json';

export const PROTEIN_TOZU = 'protein-tozu';

/** USDA kaynaklı yiyecekler ve ambalaj değeri verilen protein tozu. */
export const TOHUM: Yiyecek[] = [
  ...(usda as unknown as Yiyecek[]),
  {
    id: PROTEIN_TOZU, ad: 'Fellas protein tozu (çikolatalı)', aile: 'Protein tozu', cesit: null, durum: 'hazir',
    kcal100: 403, protein100: 68, kaynak: 'Ambalaj (senin verdiğin değer)', kaynakNo: null, kaynakAd: null, not: null, grup: null,
    birimler: [{ ad: 'porsiyon', gram: 30, kaynak: 'Senin verdiğin porsiyon' }, { ad: 'gram', gram: 1, kaynak: '' }],
    varsayilanMiktar: 1, varsayilanBirim: 'porsiyon',
  },
];

export const VARSAYILAN_AYARLAR: Ayarlar = {
  kcalHedef: 2300, kcalAlt: 2200, kcalUst: 2400, proteinHedef: 130,
  suAltMl: 2500, suUstMl: 3000, bardakMl: 250, kreatinGram: 5, tozGram: 30, ezmeSinirKasik: 2,
  profil: { cinsiyet: '', yas: null, boyCm: null, kiloKg: null, yagYuzde: null, amac: '' },
};
