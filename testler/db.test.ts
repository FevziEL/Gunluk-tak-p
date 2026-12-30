import { kayitOlustur, topla } from '../src/cekirdek/besin';
import * as V from '../src/veri/db';
import { PROTEIN_TOZU, TOHUM } from '../src/veri/tohum';
import { testDb } from './testDb';

const G = '2026-12-30';
let db: V.Db;
beforeEach(async () => { db = testDb(); await V.hazirla(db); });
const y = (id: string) => TOHUM.find((x) => x.id === id)!;

test('hazirla ikinci açılışta veriyi bozmaz', async () => {
  await V.suEkle(db, G, 250);
  await V.hazirla(db);
  expect(await V.suOku(db, G)).toBe(250);
});

test('eklenen öğün toplama girer, geri alınca çıkar, diğer güne karışmaz', async () => {
  const [a] = await V.kayitEkle(db, [kayitOlustur(y('yumurta'), G, 'kahvalti', 2, 'adet')]);
  const ikinci = await V.kayitEkle(db, [kayitOlustur(y('muz'), G, 'ara', 1, 'adet'), kayitOlustur(y('elma'), G, 'ara', 1, 'adet')]);
  await V.kayitEkle(db, [kayitOlustur(y('muz'), '2026-12-31', 'ara', 1, 'adet')]);
  expect(topla(await V.kayitlariOku(db, G)).kcal).toBeCloseTo(155 + 105.02 + 94.64);
  await V.kayitSil(db, ikinci);
  expect((await V.kayitlariOku(db, G)).map((k) => k.id)).toEqual([a]);
});

test('protein tozu düğmesi iki kez basılsa da tek kayıt olur, elle girilen porsiyona dokunmaz', async () => {
  await V.kayitEkle(db, [kayitOlustur(y(PROTEIN_TOZU), G, 'kahvalti', 1, 'porsiyon')]);
  await V.tozIsaretle(db, G, true, TOHUM, 30);
  await V.tozIsaretle(db, G, true, TOHUM, 30);
  expect(topla(await V.kayitlariOku(db, G)).protein).toBeCloseTo(40.8);
  await V.tozIsaretle(db, G, false, TOHUM, 30);
  expect(topla(await V.kayitlariOku(db, G)).protein).toBeCloseTo(20.4);
});

test('su: son girişi geri alma', async () => {
  await V.suEkle(db, G, 250); await V.suEkle(db, G, 500);
  expect(await V.sonSuyuSil(db, G)).toBe(500);
  expect(await V.suOku(db, G)).toBe(250);
  await V.sonSuyuSil(db, G);
  expect(await V.sonSuyuSil(db, G)).toBe(0);
  expect(await V.suOku(db, G)).toBe(0);
});

test('işaretler güne özeldir ve kaldırılabilir', async () => {
  await V.isaretle(db, G, 'kreatin', true); await V.isaretle(db, G, 'kreatin', true);
  expect(await V.isaretleriOku(db, G)).toEqual(['kreatin']);
  expect(await V.isaretleriOku(db, '2026-12-31')).toEqual([]);
  await V.isaretle(db, G, 'kreatin', false);
  expect(await V.isaretleriOku(db, G)).toEqual([]);
});

test('yiyecek düzeltmesi geçmiş kaydı değiştirmez, ilk değere dönülebilir', async () => {
  await V.kayitEkle(db, [kayitOlustur(y(PROTEIN_TOZU), G, 'ara', 1, 'porsiyon')]);
  await V.yiyecekKaydet(db, { ...y(PROTEIN_TOZU), kcal100: 390 });
  const bul = async () => (await V.yiyecekleriOku(db)).find((x) => x.id === PROTEIN_TOZU)!;
  expect((await bul()).kcal100).toBe(390);
  expect(topla(await V.kayitlariOku(db, G)).kcal).toBeCloseTo(120.9);
  await V.yiyecekKaldir(db, PROTEIN_TOZU);
  expect((await bul()).kcal100).toBe(403);
});

test('kendi yiyeceğim eklenir ve silinir', async () => {
  await V.yiyecekKaydet(db, { ...y('lor'), id: 'kendi-1', ad: 'Sütlaç', kcal100: 120, protein100: 4 });
  expect((await V.yiyecekleriOku(db)).find((x) => x.id === 'kendi-1')).toMatchObject({ ad: 'Sütlaç', kendi: true });
  await V.yiyecekKaldir(db, 'kendi-1');
  expect((await V.yiyecekleriOku(db)).length).toBe(TOHUM.length);
});

test('ayarlar: varsayılan, saklama ve şablon', async () => {
  const a = await V.ayarlariOku(db, { yas: 40 });
  expect([a.kcalHedef, a.proteinHedef, a.profil.yas]).toEqual([2300, 130, 40]);
  await V.ayarlariYaz(db, { ...a, kcalHedef: 2250 });
  expect((await V.ayarlariOku(db)).kcalHedef).toBe(2250);
  const id = await V.sablonKaydet(db, 'Her zamanki kahvaltım', 'kahvalti', [{ yiyecekId: 'yumurta', miktar: 2, birim: 'adet' }]);
  expect((await V.sablonlariOku(db))[0].kalemler[0].miktar).toBe(2);
  await V.sablonSil(db, id);
  expect(await V.sablonlariOku(db)).toEqual([]);
});
