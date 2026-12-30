import Constants from 'expo-constants';
import { openDatabaseAsync } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { gunAnahtari, gunKaydir } from '../cekirdek/gun';
import type { Ayarlar, Kayit, Sablon, Yiyecek } from '../cekirdek/tipler';
import * as V from './db';

type Durum = { yiyecekler: Yiyecek[]; ayarlar: Ayarlar; kayitlar: Kayit[]; su: number; isaretler: string[]; sablonlar: Sablon[]; sik: Record<string, number> };
type Bildirim = { metin: string; geriAl?: () => Promise<unknown> };
type Baglam = Durum & {
  db: V.Db;
  bugun: string;
  gun: string;
  gunSec: (g: string) => void;
  bildirim: Bildirim | null;
  bildirimKapat: () => void;
  /** İşi yapar, ekranı tazeler, istenirse "Geri al" şeridini gösterir. */
  yap: (is: () => Promise<Bildirim | void>) => Promise<void>;
};

const C = createContext<Baglam | null>(null);
export const useVeri = () => useContext(C)!;

export function VeriSaglayici({ children, bekle }: { children: ReactNode; bekle: (hata: string | null) => ReactNode }) {
  const [db, setDb] = useState<V.Db | null>(null);
  const [bugun, setBugun] = useState(() => gunAnahtari(new Date()));
  const [gun, setGun] = useState(bugun);
  const [durum, setDurum] = useState<Durum | null>(null);
  const [bildirim, setBildirim] = useState<Bildirim | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const saat = useRef<ReturnType<typeof setTimeout>>(undefined);
  const istek = useRef(0);

  useEffect(() => {
    (async () => {
      const d = (await openDatabaseAsync('gunluk.db')) as unknown as V.Db;
      await V.hazirla(d);
      setDb(d);
    })().catch((e) => setHata(String(e?.message ?? e)));
  }, []);

  const tazele = useCallback(async (d: V.Db, g: string) => {
    const no = ++istek.current;
    const [yiyecekler, ayarlar, kayitlar, su, isaretler, sablonlar, sik] = await Promise.all([
      V.yiyecekleriOku(d), V.ayarlariOku(d, Constants.expoConfig?.extra?.profil), V.kayitlariOku(d, g), V.suOku(d, g),
      V.isaretleriOku(d, g), V.sablonlariOku(d), V.sikYenenler(d, gunKaydir(g, -60)),
    ]);
    // Gün hızlı değiştirilirse geç gelen eski yanıt yenisini ezmesin.
    if (no === istek.current) setDurum({ yiyecekler, ayarlar, kayitlar, su, isaretler, sablonlar, sik });
  }, []);

  useEffect(() => { if (db) tazele(db, gun).catch((e) => setHata(String(e?.message ?? e))); }, [db, gun, tazele]);

  // Uygulama arka plandan dönünce ya da açıkken gece yarısı geçince yeni güne geç.
  useEffect(() => {
    const bak = () => {
      const g = gunAnahtari(new Date());
      if (g !== bugun) { setBugun(g); setGun((e) => (e === bugun ? g : e)); }
    };
    const a = AppState.addEventListener('change', (d) => { if (d === 'active') bak(); });
    const t = setInterval(bak, 30_000);
    return () => { a.remove(); clearInterval(t); };
  }, [bugun]);

  const goster = useCallback((b: Bildirim) => {
    clearTimeout(saat.current);
    setBildirim(b);
    saat.current = setTimeout(() => setBildirim(null), 8000);
  }, []);

  if (!db || !durum || hata) return <>{bekle(hata)}</>;

  const yap: Baglam['yap'] = async (is) => {
    try {
      const b = await is();
      await tazele(db, gun);
      if (b) goster(b);
    } catch (e: any) {
      goster({ metin: `Kaydedilemedi: ${e?.message ?? e}` });
    }
  };
  return (
    <C.Provider value={{ ...durum, db, bugun, gun, gunSec: (g) => { setBildirim(null); setGun(g); }, bildirim, bildirimKapat: () => setBildirim(null), yap }}>
      {children}
    </C.Provider>
  );
}
