export type Ogun = 'kahvalti' | 'ogle' | 'ara' | 'aksam';
export const OGUNLER: { id: Ogun; ad: string; ekle: string }[] = [
  { id: 'kahvalti', ad: 'Kahvaltı', ekle: 'Kahvaltıya ekle' },
  { id: 'ogle', ad: 'Öğle', ekle: 'Öğleye ekle' },
  { id: 'ara', ad: 'Ara öğün', ekle: 'Ara öğüne ekle' },
  { id: 'aksam', ad: 'Akşam', ekle: 'Akşama ekle' },
];

export type Birim = { ad: string; gram: number; kaynak: string };

export type Yiyecek = {
  id: string;
  ad: string;
  /** Aynı ailedeki çeşitler tek düğmede toplanır (sade/ballı, çiğ/pişmiş). */
  aile: string;
  cesit: string | null;
  durum: 'cig' | 'pismis' | 'hazir';
  /** null: güvenilir değer yok, kullanıcıdan bekleniyor. */
  kcal100: number | null;
  protein100: number | null;
  kaynak: string;
  kaynakNo: string | null;
  kaynakAd: string | null;
  not: string | null;
  grup: 'ezme' | null;
  birimler: Birim[];
  varsayilanMiktar: number;
  varsayilanBirim: string;
  /** Kullanıcının kendi eklediği yiyecek. */
  kendi?: boolean;
  /** Değerleri kullanıcı düzeltti. */
  duzeltildi?: boolean;
};

/** Kalori ve protein giriş anında saklanır; yiyecek sonradan düzeltilse de geçmiş değişmez. */
export type Kayit = {
  id: number;
  gun: string;
  ogun: Ogun;
  yiyecekId: string;
  ad: string;
  miktar: number;
  birim: string;
  gram: number;
  kcal: number;
  protein: number;
  tahmini: boolean;
  hizli: boolean;
};
export type YeniKayit = Omit<Kayit, 'id'>;

export type SablonKalemi = { yiyecekId: string; miktar: number; birim: string };
export type Sablon = { id: number; ad: string; ogun: Ogun; kalemler: SablonKalemi[] };

export type Ayarlar = {
  kcalHedef: number;
  kcalAlt: number;
  kcalUst: number;
  proteinHedef: number;
  suAltMl: number;
  suUstMl: number;
  bardakMl: number;
  kreatinGram: number;
  tozGram: number;
  ezmeSinirKasik: number;
  profil: { cinsiyet: string; yas: number | null; boyCm: number | null; kiloKg: number | null; yagYuzde: number | null; amac: string };
};
