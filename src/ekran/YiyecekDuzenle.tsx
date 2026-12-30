import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Alan, Baglanti, Dugme, Secenek } from '../bilesen/parcalar';
import { S } from '../bilesen/stil';
import { sayiOku, sayiYaz } from '../cekirdek/besin';
import type { Birim, Yiyecek } from '../cekirdek/tipler';
import { useVeri } from '../veri/baglam';
import * as V from '../veri/db';

const OLCULER = ['adet', 'dilim', 'yemek kaşığı', 'su bardağı', 'porsiyon'];
const yaz = (n: number | null) => (n === null ? '' : sayiYaz(n, 2));

/** yiyecek null ise yeni yiyecek eklenir. */
export function YiyecekDuzenle({ yiyecek, kapat }: { yiyecek: Yiyecek | null; kapat: () => void }) {
  const { db, yap, yiyecekler } = useVeri();
  const yeni = !yiyecek || !!yiyecek.kendi;
  const [ad, setAd] = useState(yiyecek?.ad ?? '');
  const [kcal, setKcal] = useState(yaz(yiyecek?.kcal100 ?? null));
  const [pro, setPro] = useState(yaz(yiyecek?.protein100 ?? null));
  const [durum, setDurum] = useState<Yiyecek['durum']>(yiyecek?.durum ?? 'hazir');
  const ilk = yiyecek?.birimler.filter((b) => b.ad !== 'gram') ?? [];
  const [olculer, setOlculer] = useState<Record<string, string>>(
    Object.fromEntries((yeni ? OLCULER : ilk.map((b) => b.ad)).map((o) => [o, yaz(ilk.find((b) => b.ad === o)?.gram ?? null)])));

  const k = sayiOku(kcal), p = sayiOku(pro);
  const bozukOlcu = Object.entries(olculer).find(([, g]) => g.trim() && !(sayiOku(g)! > 0));
  const eksikOlcu = !yeni && Object.values(olculer).some((g) => !g.trim());
  const ayniAd = yeni && yiyecekler.some((y) => y.id !== yiyecek?.id && y.ad.toLocaleLowerCase('tr-TR') === ad.trim().toLocaleLowerCase('tr-TR'));
  const hata = !ad.trim() ? 'Yiyeceğin adını yaz.'
    : ayniAd ? 'Bu adla bir yiyecek zaten var.'
    : k === null || k > 900 ? 'Kalori 0 ile 900 arasında olmalı (100 g için).'
    : p === null || p > 100 ? 'Protein 0 ile 100 arasında olmalı (100 g için).'
    : bozukOlcu || eksikOlcu ? 'Ölçülerin gramı sıfırdan büyük bir sayı olmalı.' : null;
  // 1 g protein yaklaşık 4 kcal; etiket yuvarlaması için pay bırakılır.
  const supheli = !hata && p! * 4 > k! * 1.1 + 5;

  const kaydet = () => yap(async () => {
    const birimler: Birim[] = Object.entries(olculer).filter(([, g]) => g.trim()).map(([o, g]) => {
      const eski = ilk.find((b) => b.ad === o);
      return eski && yaz(eski.gram) === g.trim() ? eski : { ad: o, gram: sayiOku(g)!, kaynak: 'Sen girdin' };
    });
    birimler.push({ ad: 'gram', gram: 1, kaynak: '' });
    const degerAyni = yiyecek && yaz(yiyecek.kcal100) === kcal.trim() && yaz(yiyecek.protein100) === pro.trim();
    const t: Yiyecek = {
      id: yiyecek?.id ?? `kendi-${Date.now()}`, aile: ad.trim(), cesit: null, kaynakNo: null, kaynakAd: null, not: null, grup: null, kaynak: 'Sen girdin',
      varsayilanMiktar: birimler[0].ad === 'gram' ? 100 : 1, varsayilanBirim: birimler[0].ad,
      ...(yiyecek ?? {}),
      ad: ad.trim(), durum, kcal100: degerAyni ? yiyecek.kcal100 : k, protein100: degerAyni ? yiyecek.protein100 : p, birimler,
      ...(degerAyni ? {} : { kaynak: 'Ambalaj (sen girdin)', kaynakNo: null, kaynakAd: null, not: null }),
    };
    if (yeni) t.aile = t.ad;
    if (!birimler.some((b) => b.ad === t.varsayilanBirim)) { t.varsayilanBirim = birimler[0].ad; t.varsayilanMiktar = birimler[0].ad === 'gram' ? 100 : 1; }
    await V.yiyecekKaydet(db, t);
    kapat();
    return { metin: `${t.ad} kaydedildi` };
  });
  const kaldir = () => yap(async () => {
    await V.yiyecekKaldir(db, yiyecek!.id);
    kapat();
    return { metin: yiyecek!.kendi ? `${yiyecek!.ad} silindi` : `${yiyecek!.ad} ilk değerine döndü`, geriAl: () => V.yiyecekKaydet(db, yiyecek!) };
  });

  return (
    <ScrollView style={S.ekran} contentContainerStyle={S.ic} keyboardShouldPersistTaps="handled">
      <View style={S.satir}>
        <Text style={[S.baslik, { flex: 1 }]}>{yiyecek ? yiyecek.ad : 'Kendi yiyeceğim'}</Text>
        <Baglanti ad="Vazgeç" bas={kapat} />
      </View>
      {yeni && <Alan ad="Yiyeceğin adı" deger={ad} degis={setAd} />}
      <Text style={S.soluk}>Ambalajdaki 100 g değerlerini yaz. İçeceklerde 100 ml değeri de olur.</Text>
      <View style={S.sar}>
        <Alan sayi ad="Kalori (kcal, 100 g)" deger={kcal} degis={setKcal} />
        <Alan sayi ad="Protein (g, 100 g)" deger={pro} degis={setPro} />
      </View>
      {yeni && (
        <View style={{ gap: 6 }}>
          <Text style={S.soluk}>Değerler ve tartı hangi hali için?</Text>
          <Secenek secenekler={[{ id: 'cig', ad: 'Çiğ' }, { id: 'pismis', ad: 'Pişmiş' }, { id: 'hazir', ad: 'Hazır ürün' }]} secili={durum} sec={setDurum} />
        </View>
      )}
      {Object.keys(olculer).length > 0 && (
        <>
          <Text style={S.alt}>Ölçüler kaç gram?</Text>
          {yeni && <Text style={S.soluk}>Yalnızca kullanacaklarını doldur. Gramla giriş her zaman açık.</Text>}
          <View style={S.sar}>
            {Object.keys(olculer).map((o) => <Alan key={o} sayi ad={`1 ${o} (g)`} deger={olculer[o]} degis={(g) => setOlculer({ ...olculer, [o]: g })} />)}
          </View>
        </>
      )}
      {supheli && <View style={S.uyari}><Text style={S.yazi}>Protein bu kaloriye göre yüksek görünüyor. Ambalajı bir daha kontrol et, doğruysa kaydedebilirsin.</Text></View>}
      {hata && (kcal || pro || ad) ? <Text style={S.soluk}>{hata}</Text> : null}
      <Dugme ad="Kaydet" pasif={!!hata} bas={kaydet} />
      {yiyecek && (yiyecek.kendi || yiyecek.duzeltildi) && <Dugme ikincil ad={yiyecek.kendi ? 'Bu yiyeceği sil' : 'İlk değerine döndür'} bas={kaldir} />}
      <Text style={S.soluk}>Değişiklik yalnızca yeni girişleri etkiler, geçmiş günler aynı kalır.</Text>
    </ScrollView>
  );
}
