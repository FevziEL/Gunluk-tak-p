import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Alan, Baglanti, Dugme, Kart } from '../bilesen/parcalar';
import { R, S } from '../bilesen/stil';
import { degerHazir, sayiOku, sayiYaz } from '../cekirdek/besin';
import type { Ayarlar as A, Yiyecek } from '../cekirdek/tipler';
import { useVeri } from '../veri/baglam';
import * as V from '../veri/db';
import { PROTEIN_TOZU } from '../veri/tohum';

const HEDEF = [
  ['kcalHedef', 'Kalori hedefi (kcal)', 800, 6000], ['proteinHedef', 'Protein hedefi (g)', 20, 400],
  ['kcalAlt', 'Kalori alt sınırı', 800, 6000], ['kcalUst', 'Kalori üst sınırı', 800, 6000],
  ['suAltMl', 'Su hedefi, en az (ml)', 500, 8000], ['suUstMl', 'Su hedefi, en çok (ml)', 500, 8000],
  ['bardakMl', 'Su düğmesi (ml)', 50, 2000], ['kreatinGram', 'Kreatin (g, 3-5)', 3, 5],
  ['tozGram', 'Protein tozu porsiyonu (g)', 5, 100], ['ezmeSinirKasik', 'Ezme sınırı (yemek kaşığı)', 0.5, 20],
] as const;
const PROFIL = [['yas', 'Yaş', 10, 110], ['boyCm', 'Boy (cm)', 100, 230], ['kiloKg', 'Kilo (kg)', 30, 300], ['yagYuzde', 'Yağ oranı (%)', 2, 70]] as const;

export function Ayarlar({ duzenle }: { duzenle: (y: Yiyecek | null) => void }) {
  const { ayarlar, db, yap, yiyecekler } = useVeri();
  const p = ayarlar.profil;
  const [f, setF] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(HEDEF.map(([k]) => [k, sayiYaz(ayarlar[k], 1)])),
    ...Object.fromEntries(PROFIL.map(([k]) => [k, p[k] === null ? '' : sayiYaz(p[k]!, 1)])),
    cinsiyet: p.cinsiyet, amac: p.amac,
  }));
  const alan = (k: string) => ({ deger: f[k], degis: (s: string) => setF({ ...f, [k]: s }) });
  const disinda = (k: string, alt: number, ust: number) => { const n = sayiOku(f[k]); return n === null || n < alt || n > ust; };
  const n = (k: string) => sayiOku(f[k])!;
  const kotu = HEDEF.find(([k, , alt, ust]) => disinda(k, alt, ust)) ?? PROFIL.find(([k, , alt, ust]) => f[k].trim() && disinda(k, alt, ust));
  const hata = kotu ? `${kotu[1]}: ${sayiYaz(kotu[2], 1)} ile ${kotu[3]} arasında olmalı.`
    : n('kcalAlt') > n('kcalHedef') || n('kcalHedef') > n('kcalUst') ? 'Kalori hedefi alt ve üst sınırın arasında olmalı.'
    : n('suAltMl') > n('suUstMl') ? 'En az su, en çok sudan büyük olamaz.' : null;

  const kaydet = () => yap(async () => {
    const a = {
      ...ayarlar, ...Object.fromEntries(HEDEF.map(([k]) => [k, n(k)])),
      profil: { cinsiyet: f.cinsiyet.trim(), amac: f.amac.trim(), ...Object.fromEntries(PROFIL.map(([k]) => [k, sayiOku(f[k])])) },
    } as A;
    await V.ayarlariYaz(db, a);
    return { metin: 'Ayarlar kaydedildi' };
  });

  const toz = yiyecekler.find((y) => y.id === PROTEIN_TOZU)!;
  const liste = (b: string, l: Yiyecek[]) => l.length > 0 && (
    <>
      <Text style={S.alt}>{b}</Text>
      <Kart>
        {l.map((y, i) => (
          <View key={y.id} style={[S.satir, { borderTopWidth: i ? 1 : 0, borderColor: R.cizgi, paddingVertical: 6 }]}>
            <View style={{ flex: 1 }}>
              <Text style={S.yazi}>{y.ad}</Text>
              {degerHazir(y) && <Text style={S.soluk}>100 g: {sayiYaz(y.kcal100!, 1)} kcal, {sayiYaz(y.protein100!, 1)} g protein</Text>}
            </View>
            <Baglanti ad={degerHazir(y) ? 'Düzelt' : 'Değer gir'} etiket={`${y.ad} değerleri`} bas={() => duzenle(y)} />
          </View>
        ))}
      </Kart>
    </>
  );

  return (
    <ScrollView style={S.ekran} contentContainerStyle={S.ic} keyboardShouldPersistTaps="handled">
      <Text style={S.baslik}>Ayarlar</Text>
      <Text style={S.alt}>Günlük hedefler</Text>
      <View style={S.sar}>{HEDEF.map(([k, ad]) => <Alan key={k} sayi ad={ad} {...alan(k)} />)}</View>
      <Text style={S.alt}>Profilim</Text>
      <View style={S.sar}>
        <Alan ad="Cinsiyet" {...alan('cinsiyet')} />
        {PROFIL.map(([k, ad]) => <Alan key={k} sayi ad={ad} {...alan(k)} />)}
      </View>
      <View style={S.sar}><Alan ad="Amaç" {...alan('amac')} /></View>
      {hata && <View style={S.uyari}><Text style={S.yazi}>{hata}</Text></View>}
      <Dugme ad="Kaydet" pasif={!!hata} bas={kaydet} />

      {liste('Ambalaj değeri bekleyenler', yiyecekler.filter((y) => !degerHazir(y)))}
      {liste('Protein tozum', [toz])}
      {liste('Eklediğim ve düzelttiğim yiyecekler', yiyecekler.filter((y) => degerHazir(y) && y.id !== PROTEIN_TOZU && (y.kendi || y.duzeltildi)))}

      <Text style={S.alt}>Besin değerlerinin kaynağı</Text>
      <Text style={S.soluk}>
        U.S. Department of Agriculture, Agricultural Research Service. FoodData Central (SR Legacy), fdc.nal.usda.gov. Veriler kamu malıdır (CC0 1.0).
        Her yiyeceğin kayıt numarası, miktar seçerken altında yazar. Kaşık ve bardak ölçüleri silme 15 ml ve 200 ml üzerinden hesaplanır.
      </Text>
      <Text style={S.soluk}>Tüm kayıtlar yalnızca bu telefonda durur. Uygulamayı silersen kayıtlar da silinir.</Text>
    </ScrollView>
  );
}
