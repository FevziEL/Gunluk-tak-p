import { adim, besinHesapla, ezmeUyarisi, kaloriDurumu, kayitOlustur, sablonUygula, sayiOku, sayiYaz, topla } from '../src/cekirdek/besin';
import { gunAnahtari, gunKaydir, gunYaz } from '../src/cekirdek/gun';
import type { Kayit } from '../src/cekirdek/tipler';
import { PROTEIN_TOZU, TOHUM } from '../src/veri/tohum';

const G = '2026-12-30';
const y = (id: string) => TOHUM.find((x) => x.id === id)!;
const k = (id: string, m: number, b: string): Kayit => ({ ...kayitOlustur(y(id), G, 'kahvalti', m, b), id: 1 });

describe('kalori ve protein hesabı', () => {
  test('protein tozu: 30 g = 120,9 kcal ve 20,4 g protein', () => {
    const s = besinHesapla(y(PROTEIN_TOZU), 1, 'porsiyon');
    expect(s.kcal).toBeCloseTo(120.9);
    expect(s.protein).toBeCloseTo(20.4);
  });
  test('2 yumurta: 100 g üzerinden USDA değeri', () => {
    expect(besinHesapla(y('yumurta'), 2, 'adet')).toEqual({ gram: 100, kcal: 155, protein: 12.58 });
  });
  test('günlük toplam ham değerlerle yapılır, yuvarlama birikmez', () => {
    const t = topla([k('yumurta', 2, 'adet'), k('ekmek-tam-bugday', 1, 'dilim'), k('zeytinyagi', 1, 'yemek kaşığı'), k('zeytin-siyah', 5, 'adet')]);
    expect(t.kcal).toBeCloseTo(155 + 80.64 + 119.34 + 25.52);
    expect(t.protein).toBeCloseTo(12.58 + 3.984 + 0 + 0.1848);
  });
  test('boş gün sıfırdır', () => expect(topla([])).toEqual({ kcal: 0, protein: 0 }));
  test('çiğ ve pişmiş aynı gramda farklı sonuç verir', () => {
    expect(besinHesapla(y('tavuk-gogus'), 150, 'gram').protein).toBeCloseTo(46.53);
    expect(besinHesapla(y('tavuk-gogus-cig'), 150, 'gram').protein).toBeCloseTo(33.75);
  });
  test('değeri bilinmeyen yiyecek sessizce 0 sayılmaz', () => {
    expect(() => besinHesapla(y('lor'), 100, 'gram')).toThrow('besin değeri girilmemiş');
    expect(() => besinHesapla(y('yumurta'), 1, 'dilim')).toThrow('ölçüsü yok');
  });
});

describe('kalori durumu', () => {
  const a = { kcalHedef: 2300, kcalUst: 2400 };
  test.each([
    [1286, 1014, false, '1014 kcal kaldı'],
    [2300, 0, false, '0 kcal kaldı'],
    [2350, -50, false, 'Hedefe ulaştın, 50 kcal payın var'],
    [2400, -100, false, 'Hedefe ulaştın, 0 kcal payın var'],
    [2401, -101, true, 'Üst sınırın 1 kcal üzerinde. Yarın yeni bir gün.'],
  ])('%i kcal', (kcal, kalan, ustSinirAsildi, metin) => expect(kaloriDurumu(kcal, a)).toEqual({ kalan, ustSinirAsildi, metin }));
});

describe('ezme sınırı', () => {
  const e = (kayitlar: Kayit[], id: string, gram: number) => ezmeUyarisi(kayitlar, TOHUM, { yiyecek: y(id), gram }, 2);
  test('tam 2 kaşık uyarmaz, fazlası uyarır', () => {
    expect(e([], 'fistik-ezmesi-sade', 32)).toBeNull();
    expect(e([], 'fistik-ezmesi-sade', 40)).toContain('2,5 yemek kaşığı');
  });
  test('fındık ve fıstık ezmesi birlikte sayılır', () => {
    expect(e([k('findik-ezmesi-sade', 2, 'yemek kaşığı')], 'fistik-ezmesi-sade', 16)).toContain('3 yemek kaşığı');
  });
  test('başka yiyecek eklerken uyarmaz', () => expect(e([k('findik-ezmesi-sade', 5, 'yemek kaşığı')], 'yumurta', 50)).toBeNull());
});

test('kayıtlı öğün: değeri olmayan yiyecek atlanır ve bildirilir', () => {
  const s = { id: 1, ad: 'x', ogun: 'kahvalti' as const, kalemler: [{ yiyecekId: 'yumurta', miktar: 2, birim: 'adet' }, { yiyecekId: 'lor', miktar: 50, birim: 'gram' }] };
  const r = sablonUygula(s, TOHUM, G, 'kahvalti');
  expect(r.kayitlar.map((x) => x.kcal)).toEqual([155]);
  expect(r.atlanan).toEqual(['Lor']);
});

test('sayı okuma ve yazma Türkçe virgülü destekler', () => {
  expect(['1,5', '1.5', ' 30 ', '', '-3', 'abc', '1,2,3'].map(sayiOku)).toEqual([1.5, 1.5, 30, null, null, null, null]);
  expect(sayiYaz(1.25, 1)).toBe('1,3');
  expect(adim('gram')).toBe(10);
});

test('gün anahtarı yerel saatle hesaplanır, ay ve yıl geçişi doğrudur', () => {
  expect(gunAnahtari(new Date(2026, 11, 31, 0, 30))).toBe('2026-12-31');
  expect(gunAnahtari(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  expect(gunKaydir('2026-12-31', 1)).toBe('2027-01-01');
  expect(gunKaydir('2027-03-01', -1)).toBe('2027-02-28');
  expect(gunYaz(G)).toBe('30 Aralık Çarşamba');
});

describe('yiyecek listesi', () => {
  test('her yiyeceğin kaynağı var; değeri olanların kayıt numarası da var', () => {
    for (const x of TOHUM) {
      expect(x.kaynak).toBeTruthy();
      if (x.kcal100 !== null && x.id !== PROTEIN_TOZU) expect(x.kaynakNo).toMatch(/^\d{6}( \+ \d{6})*$/);
      expect(x.birimler.some((b) => b.ad === x.varsayilanBirim)).toBe(true);
    }
    expect(new Set(TOHUM.map((x) => x.id)).size).toBe(TOHUM.length);
  });
  test('değeri bekleyenler tam olarak bilinen altı üründür', () => {
    expect(TOHUM.filter((x) => x.kcal100 === null).map((x) => x.id)).toEqual(
      ['lor', 'kefir-tam-yagli', 'fistik-ezmesi-balli', 'fistik-ezmesi-hurmali', 'findik-ezmesi-balli', 'findik-ezmesi-hurmali']);
  });
});
