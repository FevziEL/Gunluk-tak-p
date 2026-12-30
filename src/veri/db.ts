import { kayitOlustur } from '../cekirdek/besin';
import type { Ayarlar, Kayit, Ogun, Sablon, SablonKalemi, YeniKayit, Yiyecek } from '../cekirdek/tipler';
import { PROTEIN_TOZU, TOHUM, VARSAYILAN_AYARLAR } from './tohum';

/** expo-sqlite'ın kullandığımız kısmı. Testte node:sqlite ile karşılanır. */
export type Db = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, p?: any): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, p?: any): Promise<T[]>;
  getFirstAsync<T>(sql: string, p?: any): Promise<T | null>;
  withTransactionAsync(is: () => Promise<void>): Promise<void>;
};

const GOCLER = [
  `CREATE TABLE yiyecek (id TEXT PRIMARY KEY, veri TEXT NOT NULL, kendi INTEGER NOT NULL DEFAULT 1, silindi INTEGER NOT NULL DEFAULT 0);
   CREATE TABLE kayit (id INTEGER PRIMARY KEY AUTOINCREMENT, gun TEXT NOT NULL, ogun TEXT NOT NULL, yiyecekId TEXT NOT NULL, ad TEXT NOT NULL,
     miktar REAL NOT NULL, birim TEXT NOT NULL, gram REAL NOT NULL, kcal REAL NOT NULL, protein REAL NOT NULL,
     tahmini INTEGER NOT NULL DEFAULT 0, hizli INTEGER NOT NULL DEFAULT 0);
   CREATE INDEX kayit_gun ON kayit(gun);
   CREATE TABLE su (id INTEGER PRIMARY KEY AUTOINCREMENT, gun TEXT NOT NULL, ml INTEGER NOT NULL);
   CREATE INDEX su_gun ON su(gun);
   CREATE TABLE isaret (gun TEXT NOT NULL, kalem TEXT NOT NULL, zaman TEXT NOT NULL, PRIMARY KEY (gun, kalem));
   CREATE TABLE sablon (id INTEGER PRIMARY KEY AUTOINCREMENT, ad TEXT NOT NULL, ogun TEXT NOT NULL, kalemler TEXT NOT NULL);
   CREATE TABLE ayar (anahtar TEXT PRIMARY KEY, deger TEXT NOT NULL);`,
];

export async function hazirla(db: Db) {
  const v = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version;
  for (let i = v; i < GOCLER.length; i++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(GOCLER[i]);
      await db.execAsync(`PRAGMA user_version = ${i + 1}`);
    });
  }
}

/** Hazır liste + kullanıcının düzelttiği ve eklediği yiyecekler. */
export async function yiyecekleriOku(db: Db): Promise<Yiyecek[]> {
  const satir = await db.getAllAsync<{ id: string; veri: string; kendi: number; silindi: number }>('SELECT * FROM yiyecek');
  const m = new Map(satir.map((s) => [s.id, s]));
  const hazir = TOHUM.map((y) => {
    const s = m.get(y.id);
    return s ? { ...y, ...JSON.parse(s.veri), duzeltildi: true } : y;
  });
  const kendi = satir.filter((s) => s.kendi && !s.silindi).map((s) => ({ ...JSON.parse(s.veri), kendi: true }));
  return [...hazir, ...kendi];
}

export async function yiyecekKaydet(db: Db, y: Yiyecek) {
  const kendi = TOHUM.some((t) => t.id === y.id) ? 0 : 1;
  await db.runAsync(
    'INSERT INTO yiyecek (id, veri, kendi, silindi) VALUES (?, ?, ?, 0) ON CONFLICT(id) DO UPDATE SET veri = excluded.veri, silindi = 0',
    [y.id, JSON.stringify(y), kendi],
  );
}

/** Kendi yiyeceği gizler, hazır yiyeceği ilk değerine döndürür. */
export async function yiyecekKaldir(db: Db, id: string) {
  await db.runAsync('DELETE FROM yiyecek WHERE id = ? AND kendi = 0', [id]);
  await db.runAsync('UPDATE yiyecek SET silindi = 1 WHERE id = ? AND kendi = 1', [id]);
}

export async function kayitlariOku(db: Db, gun: string): Promise<Kayit[]> {
  const s = await db.getAllAsync<any>('SELECT * FROM kayit WHERE gun = ? ORDER BY id', [gun]);
  return s.map((k) => ({ ...k, tahmini: !!k.tahmini, hizli: !!k.hizli }));
}

export async function kayitEkle(db: Db, yeni: YeniKayit[]): Promise<number[]> {
  const idler: number[] = [];
  await db.withTransactionAsync(async () => {
    for (const k of yeni) {
      const r = await db.runAsync(
        'INSERT INTO kayit (gun, ogun, yiyecekId, ad, miktar, birim, gram, kcal, protein, tahmini, hizli) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        [k.gun, k.ogun, k.yiyecekId, k.ad, k.miktar, k.birim, k.gram, k.kcal, k.protein, k.tahmini ? 1 : 0, k.hizli ? 1 : 0],
      );
      idler.push(r.lastInsertRowId);
    }
  });
  return idler;
}

export async function kayitSil(db: Db, idler: number[]) {
  await db.withTransactionAsync(async () => {
    for (const id of idler) await db.runAsync('DELETE FROM kayit WHERE id = ?', [id]);
  });
}

export async function suOku(db: Db, gun: string) {
  return (await db.getFirstAsync<{ t: number | null }>('SELECT SUM(ml) t FROM su WHERE gun = ?', [gun]))?.t ?? 0;
}
export async function suEkle(db: Db, gun: string, ml: number) {
  return (await db.runAsync('INSERT INTO su (gun, ml) VALUES (?, ?)', [gun, ml])).lastInsertRowId;
}
export const suSil = (db: Db, id: number) => db.runAsync('DELETE FROM su WHERE id = ?', [id]);
/** Günün son su girişini siler, sildiği miktarı döndürür. */
export async function sonSuyuSil(db: Db, gun: string): Promise<number> {
  const s = await db.getFirstAsync<{ id: number; ml: number }>('SELECT id, ml FROM su WHERE gun = ? ORDER BY id DESC LIMIT 1', [gun]);
  if (s) await suSil(db, s.id);
  return s?.ml ?? 0;
}

export async function isaretleriOku(db: Db, gun: string) {
  return (await db.getAllAsync<{ kalem: string }>('SELECT kalem FROM isaret WHERE gun = ?', [gun])).map((s) => s.kalem);
}
export async function isaretle(db: Db, gun: string, kalem: string, acik: boolean) {
  if (acik) await db.runAsync('INSERT OR IGNORE INTO isaret (gun, kalem, zaman) VALUES (?, ?, ?)', [gun, kalem, new Date().toISOString()]);
  else await db.runAsync('DELETE FROM isaret WHERE gun = ? AND kalem = ?', [gun, kalem]);
}

/** Protein tozu düğmesi: açıksa ara öğüne kayıt ekler, kapalıysa düğmenin eklediği kaydı siler. */
export async function tozIsaretle(db: Db, gun: string, acik: boolean, yiyecekler: Yiyecek[], gram: number) {
  await db.runAsync('DELETE FROM kayit WHERE gun = ? AND yiyecekId = ? AND hizli = 1', [gun, PROTEIN_TOZU]);
  if (acik) await kayitEkle(db, [kayitOlustur(yiyecekler.find((y) => y.id === PROTEIN_TOZU)!, gun, 'ara', gram, 'gram', true)]);
}

export async function sablonlariOku(db: Db): Promise<Sablon[]> {
  const s = await db.getAllAsync<any>('SELECT * FROM sablon ORDER BY id');
  return s.map((x) => ({ ...x, kalemler: JSON.parse(x.kalemler) }));
}
export async function sablonKaydet(db: Db, ad: string, ogun: Ogun, kalemler: SablonKalemi[]) {
  return (await db.runAsync('INSERT INTO sablon (ad, ogun, kalemler) VALUES (?, ?, ?)', [ad, ogun, JSON.stringify(kalemler)])).lastInsertRowId;
}
export const sablonSil = (db: Db, id: number) => db.runAsync('DELETE FROM sablon WHERE id = ?', [id]);

export async function ayarlariOku(db: Db, profil?: Partial<Ayarlar['profil']>): Promise<Ayarlar> {
  const s = await db.getFirstAsync<{ deger: string }>("SELECT deger FROM ayar WHERE anahtar = 'ayarlar'");
  const k = s ? JSON.parse(s.deger) : {};
  return { ...VARSAYILAN_AYARLAR, ...k, profil: { ...VARSAYILAN_AYARLAR.profil, ...profil, ...k.profil } };
}
export const ayarlariYaz = (db: Db, a: Ayarlar) =>
  db.runAsync("INSERT INTO ayar (anahtar, deger) VALUES ('ayarlar', ?) ON CONFLICT(anahtar) DO UPDATE SET deger = excluded.deger", [JSON.stringify(a)]);

/** Son 60 günde hangi yiyecek kaç kez girildi (sık yenenler öne gelsin diye). */
export async function sikYenenler(db: Db, basla: string): Promise<Record<string, number>> {
  const s = await db.getAllAsync<{ yiyecekId: string; n: number }>('SELECT yiyecekId, COUNT(*) n FROM kayit WHERE gun >= ? GROUP BY yiyecekId', [basla]);
  return Object.fromEntries(s.map((x) => [x.yiyecekId, x.n]));
}
