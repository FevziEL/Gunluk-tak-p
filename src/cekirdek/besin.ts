import type { Ayarlar, Kayit, Ogun, Sablon, YeniKayit, Yiyecek } from './tipler';

export const yuvarla = (n: number, basamak = 0) => {
  const k = 10 ** basamak;
  return Math.round((n + Number.EPSILON) * k) / k;
};

/** Türkçe sayı yazımı: 1.5 -> "1,5" */
export const sayiYaz = (n: number, basamak = 0) => String(yuvarla(n, basamak)).replace('.', ',');

/** "1,5" ve "1.5" kabul edilir. Boş, negatif ya da sayı olmayan girişte null döner. */
export function sayiOku(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(t)) return null;
  return Number(t);
}

export const degerHazir = (y: Yiyecek) => y.kcal100 !== null && y.protein100 !== null;

export function gramHesapla(y: Yiyecek, miktar: number, birim: string): number {
  const b = y.birimler.find((x) => x.ad === birim);
  if (!b) throw new Error(`${y.ad} için "${birim}" ölçüsü yok`);
  return miktar * b.gram;
}

export function besinHesapla(y: Yiyecek, miktar: number, birim: string) {
  if (y.kcal100 === null || y.protein100 === null) throw new Error(`${y.ad} için besin değeri girilmemiş`);
  const gram = gramHesapla(y, miktar, birim);
  return { gram, kcal: (gram * y.kcal100) / 100, protein: (gram * y.protein100) / 100 };
}

export function kayitOlustur(y: Yiyecek, gun: string, ogun: Ogun, miktar: number, birim: string, hizli = false): YeniKayit {
  return { gun, ogun, yiyecekId: y.id, ad: y.ad, miktar, birim, tahmini: false, hizli, ...besinHesapla(y, miktar, birim) };
}

/** Yuvarlama yalnızca ekranda yapılır; burada ham değerler toplanır ki hata birikmesin. */
export function topla(kayitlar: Pick<Kayit, 'kcal' | 'protein'>[]) {
  return kayitlar.reduce((t, k) => ({ kcal: t.kcal + k.kcal, protein: t.protein + k.protein }), { kcal: 0, protein: 0 });
}

export function kaloriDurumu(kcal: number, a: Pick<Ayarlar, 'kcalHedef' | 'kcalUst'>) {
  const kalan = yuvarla(a.kcalHedef) - yuvarla(kcal);
  if (yuvarla(kcal) > a.kcalUst) return { kalan, ustSinirAsildi: true, metin: `Üst sınırın ${yuvarla(kcal) - a.kcalUst} kcal üzerinde. Yarın yeni bir gün.` };
  if (kalan < 0) return { kalan, ustSinirAsildi: false, metin: `Hedefe ulaştın, ${a.kcalUst - yuvarla(kcal)} kcal payın var` };
  return { kalan, ustSinirAsildi: false, metin: `${kalan} kcal kaldı` };
}

/** Bir öğüne kayıtlı şablonu uygular; değeri olmayan ya da silinmiş yiyecekleri atlayıp bildirir. */
export function sablonUygula(s: Sablon, yiyecekler: Yiyecek[], gun: string, ogun: Ogun) {
  const kayitlar: YeniKayit[] = [];
  const atlanan: string[] = [];
  for (const k of s.kalemler) {
    const y = yiyecekler.find((x) => x.id === k.yiyecekId);
    if (y && degerHazir(y) && y.birimler.some((b) => b.ad === k.birim)) kayitlar.push(kayitOlustur(y, gun, ogun, k.miktar, k.birim));
    else atlanan.push(y?.ad ?? k.yiyecekId);
  }
  return { kayitlar, atlanan };
}

/** 1 silme yemek kaşığı ezme (USDA: 2 tbsp = 32 g). */
export const EZME_KASIK_GRAM = 16;

/** Fındık ve fıstık ezmesi birlikte sayılır. Yeni miktarla sınır aşılıyorsa uyarı metni döner. */
export function ezmeUyarisi(kayitlar: Kayit[], yiyecekler: Yiyecek[], yeni: { yiyecek: Yiyecek; gram: number }, sinirKasik: number): string | null {
  if (yeni.yiyecek.grup !== 'ezme' || yeni.gram <= 0) return null;
  const ezmeler = new Set(yiyecekler.filter((y) => y.grup === 'ezme').map((y) => y.id));
  const gram = kayitlar.filter((k) => ezmeler.has(k.yiyecekId)).reduce((t, k) => t + k.gram, 0) + yeni.gram;
  const kasik = yuvarla(gram / EZME_KASIK_GRAM, 1);
  if (kasik <= sinirKasik) return null;
  return `Bugünkü ezme miktarı ${sayiYaz(kasik, 1)} yemek kaşığı oluyor. Günlük sınırın ${sayiYaz(sinirKasik, 1)} kaşık. İstersen yine de ekleyebilirsin.`;
}

export const adim = (birim: string) => (birim === 'gram' ? 10 : birim === 'su bardağı' || birim === 'yemek kaşığı' ? 0.5 : 1);
