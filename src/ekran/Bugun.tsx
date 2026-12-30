import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Baglanti, Cip, Cubuk, Kart } from '../bilesen/parcalar';
import { R, S } from '../bilesen/stil';
import { kaloriDurumu, sayiYaz, topla, yuvarla } from '../cekirdek/besin';
import { gunKaydir, gunYaz } from '../cekirdek/gun';
import { OGUNLER, type Ogun } from '../cekirdek/tipler';
import { useVeri } from '../veri/baglam';
import * as V from '../veri/db';
import { PROTEIN_TOZU } from '../veri/tohum';

export function Bugun({ ekle }: { ekle: (o: Ogun) => void }) {
  const v = useVeri();
  const { ayarlar: a, kayitlar, gun, bugun, db, yap } = v;
  const [acik, setAcik] = useState<Ogun | null>(null);
  const t = topla(kayitlar);
  const kal = kaloriDurumu(t.kcal, a);
  const pKalan = yuvarla(a.proteinHedef) - yuvarla(t.protein);
  const kreatin = v.isaretler.includes('kreatin');
  const toz = kayitlar.some((k) => k.yiyecekId === PROTEIN_TOZU && k.hizli);

  const kreatinBas = () => yap(async () => {
    await V.isaretle(db, gun, 'kreatin', !kreatin);
    return { metin: kreatin ? 'Kreatin işareti kaldırıldı' : 'Kreatin işaretlendi', geriAl: () => V.isaretle(db, gun, 'kreatin', kreatin) };
  });
  const tozBas = () => yap(async () => {
    await V.tozIsaretle(db, gun, !toz, v.yiyecekler, a.tozGram);
    return { metin: toz ? 'Protein tozu çıkarıldı' : 'Protein tozu ara öğüne eklendi', geriAl: () => V.tozIsaretle(db, gun, toz, v.yiyecekler, a.tozGram) };
  });
  const suBas = () => yap(async () => {
    const id = await V.suEkle(db, gun, a.bardakMl);
    return { metin: `${a.bardakMl} ml su eklendi`, geriAl: () => V.suSil(db, id) };
  });
  const suGeri = () => yap(async () => {
    const ml = await V.sonSuyuSil(db, gun);
    return ml ? { metin: `Son ${ml} ml su silindi`, geriAl: () => V.suEkle(db, gun, ml) } : undefined;
  });

  return (
    <ScrollView style={S.ekran} contentContainerStyle={S.ic}>
      <View style={S.satir}>
        <View style={{ flex: 1 }}>
          <Text style={S.baslik}>{gun === bugun ? 'Bugün' : gun === gunKaydir(bugun, -1) ? 'Dün' : 'Geçmiş gün'}</Text>
          <Text style={S.soluk}>{gunYaz(gun)}</Text>
        </View>
        <Baglanti ad="‹ Önceki" etiket="Önceki gün" bas={() => v.gunSec(gunKaydir(gun, -1))} />
        {gun < bugun && <Baglanti ad="Bugün ›" etiket="Bugüne dön" bas={() => v.gunSec(bugun)} />}
      </View>

      <View style={{ gap: 5 }}>
        <View style={S.satir}>
          <Text style={S.yazi}>Kalori</Text>
          <Text style={S.yazi}><Text style={{ fontSize: 21, fontWeight: '700' }}>{yuvarla(t.kcal)}</Text> / {a.kcalHedef} kcal</Text>
        </View>
        <Cubuk oran={t.kcal / a.kcalHedef} renk={R.ana} etiket="Kalori" />
        <Text style={S.soluk}>{kal.metin}</Text>
      </View>
      <View style={{ gap: 5 }}>
        <View style={S.satir}>
          <Text style={S.yazi}>Protein</Text>
          <Text style={S.yazi}><Text style={{ fontSize: 21, fontWeight: '700' }}>{yuvarla(t.protein)}</Text> / {a.proteinHedef} g</Text>
        </View>
        <Cubuk oran={t.protein / a.proteinHedef} renk={R.protein} etiket="Protein" />
        <Text style={S.soluk}>{pKalan > 0 ? `${pKalan} g kaldı` : 'Protein hedefi tamam'}</Text>
      </View>
      <View style={{ gap: 5 }}>
        <View style={S.satir}>
          <Text style={S.yazi}>Su</Text>
          <Text style={S.yazi}><Text style={{ fontSize: 21, fontWeight: '700' }}>{sayiYaz(v.su / 1000, 2)}</Text> / {sayiYaz(a.suAltMl / 1000, 1)}-{sayiYaz(a.suUstMl / 1000, 1)} L</Text>
        </View>
        <Cubuk oran={v.su / a.suAltMl} renk={R.su} etiket="Su" />
        <View style={[S.satir, { justifyContent: 'flex-end' }]}>
          <Text style={[S.soluk, { flex: 1 }]}>{v.su >= a.suAltMl ? 'Su hedefi tamam' : `${sayiYaz((a.suAltMl - v.su) / 1000, 2)} L kaldı`}</Text>
          {v.su > 0 && <Baglanti ad="Sonuncuyu sil" etiket="Son su girişini sil" bas={suGeri} />}
          <Pressable accessibilityRole="button" onPress={suBas} style={({ pressed }) => [{ backgroundColor: R.su, borderRadius: 24, minHeight: 46, paddingHorizontal: 18, justifyContent: 'center' }, pressed && { opacity: 0.6 }]}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>+{a.bardakMl} ml</Text>
          </Pressable>
        </View>
      </View>

      <Text style={S.alt}>Tek dokunuş</Text>
      <View style={S.sar}>
        <Cip onay ad={`Kreatin ${sayiYaz(a.kreatinGram, 1)} g`} secili={kreatin} bas={kreatinBas} />
        <Cip onay ad={`Protein tozu ${sayiYaz(a.tozGram, 1)} g`} secili={toz} bas={tozBas} />
      </View>

      <Text style={S.alt}>Öğünler</Text>
      <Kart>
        {OGUNLER.map((o, i) => {
          const bu = kayitlar.filter((k) => k.ogun === o.id);
          const ot = topla(bu);
          return (
            <View key={o.id} style={{ borderTopWidth: i ? 1 : 0, borderColor: R.cizgi, paddingVertical: 6 }}>
              <View style={S.satir}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik === o.id }} disabled={!bu.length}
                  onPress={() => setAcik(acik === o.id ? null : o.id)} style={{ flex: 1, paddingVertical: 8 }}>
                  <Text style={S.yazi}>{o.ad}</Text>
                  <Text style={S.soluk}>{bu.length ? `${yuvarla(ot.kcal)} kcal, ${yuvarla(ot.protein)} g protein  ${acik === o.id ? '▴' : '▾'}` : 'Henüz giriş yok'}</Text>
                </Pressable>
                <Baglanti ad="Ekle" etiket={o.ekle} bas={() => ekle(o.id)} />
              </View>
              {acik === o.id && bu.map((k) => (
                <View key={k.id} style={S.satir}>
                  <View style={{ flex: 1 }}>
                    <Text style={[S.yazi, { fontSize: 15 }]}>{k.ad}</Text>
                    <Text style={S.soluk}>{sayiYaz(k.miktar, 2)} {k.birim}, {yuvarla(k.kcal)} kcal, {sayiYaz(k.protein, 1)} g protein</Text>
                  </View>
                  <Baglanti ad="Sil" etiket={`${k.ad} kaydını sil`} bas={() => yap(async () => {
                    await V.kayitSil(db, [k.id]);
                    return { metin: `${k.ad} silindi`, geriAl: () => V.kayitEkle(db, [k]) };
                  })} />
                </View>
              ))}
            </View>
          );
        })}
      </Kart>
    </ScrollView>
  );
}
