import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Baglanti, Cip, Dugme, Secenek } from '../bilesen/parcalar';
import { R, S } from '../bilesen/stil';
import { adim, besinHesapla, degerHazir, ezmeUyarisi, gramHesapla, kayitOlustur, sablonUygula, sayiOku, sayiYaz, topla, yuvarla } from '../cekirdek/besin';
import { OGUNLER, type Ogun, type Yiyecek } from '../cekirdek/tipler';
import { useVeri } from '../veri/baglam';
import * as V from '../veri/db';

const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');

export function YemekEkle({ ogun, kapat, duzenle }: { ogun: Ogun; kapat: () => void; duzenle: (y: Yiyecek | null) => void }) {
  const v = useVeri();
  const { yiyecekler, kayitlar, gun, db, yap, ayarlar } = v;
  const o = OGUNLER.find((x) => x.id === ogun)!;
  const [ara, setAra] = useState('');
  const [seciliId, setSeciliId] = useState<string | null>(null);
  const [miktar, setMiktar] = useState('1');
  const [birim, setBirim] = useState('gram');
  const [adKutusu, setAdKutusu] = useState<string | null>(null);

  const secili = yiyecekler.find((y) => y.id === seciliId) ?? null;
  const buOgun = kayitlar.filter((k) => k.ogun === ogun);
  const toplam = topla(buOgun);

  const aileler = useMemo(() => {
    const m = new Map<string, Yiyecek[]>();
    for (const y of yiyecekler) if (!ara || kucuk(`${y.aile} ${y.ad}`).includes(kucuk(ara.trim()))) m.set(y.aile, [...(m.get(y.aile) ?? []), y]);
    const n = (l: Yiyecek[]) => l.reduce((t, y) => t + (v.sik[y.id] ?? 0), 0);
    return [...m.entries()].map(([ad, uyeler]) => ({ ad, uyeler, n: n(uyeler) })).sort((x, y) => y.n - x.n);
  }, [yiyecekler, ara, v.sik]);

  const sec = (y: Yiyecek) => { setSeciliId(y.id); setMiktar(sayiYaz(y.varsayilanMiktar, 2)); setBirim(y.varsayilanBirim); };
  const aileSec = (uyeler: Yiyecek[]) => sec([...uyeler].sort((x, y) => (v.sik[y.id] ?? 0) - (v.sik[x.id] ?? 0) || Number(degerHazir(y)) - Number(degerHazir(x)))[0]);
  const m = sayiOku(miktar) ?? 0;
  const oynat = (yon: number) => setMiktar(sayiYaz(Math.max(0, m + yon * adim(birim)), 2));
  const birimSec = (b: string) => {
    // Ölçü değişince aynı miktar anlamsızlaşır (3 kaşık -> 3 gram); uygun bir başlangıç değeri ver.
    setMiktar(b === secili!.varsayilanBirim ? sayiYaz(secili!.varsayilanMiktar, 2) : b === 'gram' ? sayiYaz(yuvarla(gramHesapla(secili!, m, birim))) : '1');
    setBirim(b);
  };

  const cesitler = secili?.cesit ? yiyecekler.filter((y) => y.aile === secili.aile) : [];
  const hazir = secili && degerHazir(secili);
  const uyari = secili && hazir ? ezmeUyarisi(kayitlar, yiyecekler, { yiyecek: secili, gram: gramHesapla(secili, m, birim) }, ayarlar.ezmeSinirKasik) : null;
  const deger = secili && hazir ? besinHesapla(secili, m, birim) : null;

  const ekle = () => yap(async () => {
    const id = await V.kayitEkle(db, [kayitOlustur(secili!, gun, ogun, m, birim)]);
    setSeciliId(null);
    setAra('');
    return { metin: `${secili!.ad} eklendi`, geriAl: () => V.kayitSil(db, id) };
  });
  const sablonBas = (id: number) => yap(async () => {
    const s = v.sablonlar.find((x) => x.id === id)!;
    const { kayitlar: yeni, atlanan } = sablonUygula(s, yiyecekler, gun, ogun);
    const idler = await V.kayitEkle(db, yeni);
    return { metin: atlanan.length ? `${s.ad} eklendi. Değeri olmadığı için atlanan: ${atlanan.join(', ')}` : `${s.ad} eklendi`, geriAl: () => V.kayitSil(db, idler) };
  });
  const sablonKaydet = () => yap(async () => {
    const id = await V.sablonKaydet(db, adKutusu!.trim(), ogun, buOgun.map(({ yiyecekId, miktar, birim }) => ({ yiyecekId, miktar, birim })));
    const ad = adKutusu!.trim();
    setAdKutusu(null);
    return { metin: `"${ad}" kaydedildi`, geriAl: () => V.sablonSil(db, id) };
  });
  const sablonlar = [...v.sablonlar].sort((x, y) => Number(y.ogun === ogun) - Number(x.ogun === ogun));

  return (
    <View style={S.ekran}>
      {/* flex: 1 şart: liste yalnızca alttaki panelden kalan yeri alır, paneli sıkıştırmaz. */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={S.ic} keyboardShouldPersistTaps="handled">
        <View style={S.satir}>
          <View style={{ flex: 1 }}>
            <Text style={S.baslik}>{o.ekle}</Text>
            <Text style={S.soluk}>{buOgun.length ? `Şu an ${buOgun.length} yiyecek, ${yuvarla(toplam.kcal)} kcal` : 'Henüz giriş yok'}</Text>
          </View>
          <Baglanti ad="Bitti" bas={kapat} />
        </View>

        {sablonlar.map((s) => (
          <View key={s.id} style={S.satir}>
            <View style={{ flex: 1 }}><Dugme ad={`+ ${s.ad}`} bas={() => sablonBas(s.id)} /></View>
            <Baglanti ad="Sil" etiket={`${s.ad} kayıtlı öğününü sil`} bas={() => yap(async () => {
              await V.sablonSil(db, s.id);
              return { metin: `${s.ad} silindi`, geriAl: () => V.sablonKaydet(db, s.ad, s.ogun, s.kalemler) };
            })} />
          </View>
        ))}
        {buOgun.length > 0 && (adKutusu === null
          ? <Baglanti ad="Bu öğünü tek dokunuşluk kaydet" bas={() => setAdKutusu(ogun === 'kahvalti' ? 'Her zamanki kahvaltım' : `Her zamanki ${kucuk(o.ad)}`)} />
          : <View style={{ gap: 8 }}>
              <TextInput accessibilityLabel="Kayıtlı öğünün adı" style={S.giris} value={adKutusu} onChangeText={setAdKutusu} />
              <View style={S.satir}>
                <View style={{ flex: 1 }}><Dugme ikincil ad="Vazgeç" bas={() => setAdKutusu(null)} /></View>
                <View style={{ flex: 1 }}><Dugme ad="Kaydet" pasif={!adKutusu.trim()} bas={sablonKaydet} /></View>
              </View>
            </View>)}

        <TextInput accessibilityLabel="Yiyecek ara" style={S.giris} placeholder="Yiyecek ara" placeholderTextColor={R.soluk} value={ara} onChangeText={setAra} />
        <Text style={S.alt}>Sık yediklerim</Text>
        <View style={S.sar}>
          {aileler.map((x) => <Cip key={x.ad} ad={x.ad} secili={secili?.aile === x.ad} bas={() => aileSec(x.uyeler)} />)}
          <Cip ad="+ Kendi yiyeceğim" bas={() => duzenle(null)} />
        </View>
        {!aileler.length && <Text style={S.soluk}>Bu adla yiyecek yok. "Kendi yiyeceğim" ile ekleyebilirsin.</Text>}
      </ScrollView>

      {secili && (
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1, maxHeight: '80%', backgroundColor: R.kart, borderTopWidth: 1, borderColor: R.ray }} contentContainerStyle={{ padding: 16, gap: 10 }}>
          <View style={S.satir}>
            <Text style={[S.alt, { flex: 1 }]}>{secili.ad}</Text>
            <Baglanti ad="Düzelt" etiket={`${secili.ad} değerlerini düzelt`} bas={() => duzenle(secili)} />
            <Baglanti ad="Kapat" bas={() => setSeciliId(null)} />
          </View>
          {cesitler.length > 1 && (cesitler.length <= 3
            ? <Secenek secenekler={cesitler.map((y) => ({ id: y.id, ad: y.cesit! }))} secili={secili.id} sec={(id) => sec(cesitler.find((y) => y.id === id)!)} />
            : <View style={S.sar}>{cesitler.map((y) => <Cip key={y.id} ad={y.cesit!} secili={y.id === secili.id} bas={() => sec(y)} />)}</View>)}
          {hazir ? (
            <>
              {secili.birimler.length > 1 && <Secenek secenekler={secili.birimler.map((b) => ({ id: b.ad, ad: b.ad }))} secili={birim} sec={birimSec} />}
              <View style={[S.satir, { justifyContent: 'center', gap: 16 }]}>
                <Yuvarlak ad="−" etiket="Azalt" bas={() => oynat(-1)} />
                <TextInput accessibilityLabel="Miktar" style={[S.giris, { width: 92, textAlign: 'center', fontSize: 21, fontWeight: '700' }]} keyboardType="decimal-pad"
                  value={miktar} onChangeText={setMiktar} selectTextOnFocus />
                <Yuvarlak ad="+" etiket="Artır" bas={() => oynat(1)} />
              </View>
              <Text style={[S.yazi, { textAlign: 'center' }]}>
                {birim !== 'gram' ? `${sayiYaz(deger!.gram)} g, ` : ''}{yuvarla(deger!.kcal)} kcal, {sayiYaz(deger!.protein, 1)} g protein
              </Text>
              {uyari && <View accessibilityLiveRegion="polite" style={S.uyari}><Text style={S.yazi}>{uyari}</Text></View>}
              {secili.not && <Text style={S.soluk}>{secili.not}</Text>}
              <Text style={S.soluk}>Kaynak: {secili.kaynak}{secili.kaynakNo ? `, no ${secili.kaynakNo}` : ''}</Text>
              <Dugme ad="Ekle" pasif={m <= 0} bas={ekle} />
            </>
          ) : (
            <>
              <Text style={S.yazi}>Bu ürün için güvenilir bir değer bulamadım. Ambalajındaki 100 g değerlerini bir kez girmen yeterli.</Text>
              <Dugme ad="Ambalaj değerini gir" bas={() => duzenle(secili)} />
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function Yuvarlak({ ad, etiket, bas }: { ad: string; etiket: string; bas: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiket} onPress={bas}
      style={({ pressed }) => [{ width: 54, height: 54, borderRadius: 27, backgroundColor: R.anaAcik, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.5 }]}>
      <Text style={{ fontSize: 28, lineHeight: 34, color: R.ana, fontWeight: '600' }}>{ad}</Text>
    </Pressable>
  );
}
