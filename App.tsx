import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { R, S } from './src/bilesen/stil';
import type { Ogun, Yiyecek } from './src/cekirdek/tipler';
import { Ayarlar } from './src/ekran/Ayarlar';
import { Bugun } from './src/ekran/Bugun';
import { YemekEkle } from './src/ekran/YemekEkle';
import { YiyecekDuzenle } from './src/ekran/YiyecekDuzenle';
import { useVeri, VeriSaglayici } from './src/veri/baglam';

const SEKMELER = [{ id: 'bugun', ad: 'Bugün' }, { id: 'ayarlar', ad: 'Ayarlar' }] as const;

function Icerik() {
  const { bildirim, bildirimKapat, yap, gun } = useVeri();
  const [sekme, setSekme] = useState<(typeof SEKMELER)[number]['id']>('bugun');
  const [ogun, setOgun] = useState<Ogun | null>(null);
  const [duzen, setDuzen] = useState<{ y: Yiyecek | null } | null>(null);

  // Telefonun geri tuşu: önce düzenleme, sonra yemek ekleme, sonra Bugün sekmesi, en son çıkış.
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => {
      if (duzen) setDuzen(null);
      else if (ogun) setOgun(null);
      else if (sekme !== 'bugun') setSekme('bugun');
      else return false;
      return true;
    });
    return () => b.remove();
  }, [duzen, ogun, sekme]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View style={{ flex: 1 }}>
        {/* Düzenleme açıkken yemek ekranı arkada kalır; seçim ve arama kaybolmaz. */}
        {ogun && <View style={{ flex: 1, display: duzen ? 'none' : 'flex' }}><YemekEkle key={`${ogun}-${gun}`} ogun={ogun} kapat={() => setOgun(null)} duzenle={(y) => setDuzen({ y })} /></View>}
        {!ogun && !duzen && sekme === 'bugun' && <Bugun ekle={setOgun} />}
        {!ogun && sekme === 'ayarlar' && <View style={{ flex: 1, display: duzen ? 'none' : 'flex' }}><Ayarlar duzenle={(y) => setDuzen({ y })} /></View>}
        {duzen && <YiyecekDuzenle yiyecek={duzen.y} kapat={() => setDuzen(null)} />}
      </View>
      {bildirim && (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: R.koyu, paddingHorizontal: 16, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ color: '#fff', fontSize: 15, flex: 1, paddingVertical: 8 }}>{bildirim.metin}</Text>
          <Pressable accessibilityRole="button" hitSlop={8} style={{ minHeight: 48, justifyContent: 'center' }}
            onPress={() => { const g = bildirim.geriAl; bildirimKapat(); if (g) yap(async () => { await g(); }); }}>
            <Text style={{ color: R.vurgu, fontSize: 16, fontWeight: '700' }}>{bildirim.geriAl ? 'Geri al' : 'Tamam'}</Text>
          </Pressable>
        </View>
      )}
      {!ogun && !duzen && (
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: R.kart, borderTopWidth: 1, borderColor: R.ray }}>
          {SEKMELER.map((t) => (
            <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: sekme === t.id }} onPress={() => setSekme(t.id)}
              style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, color: sekme === t.id ? R.ana : R.soluk, fontWeight: sekme === t.id ? '700' : '400' }}>{t.ad}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={S.ekran}>
        <VeriSaglayici bekle={(hata) => (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            {hata ? <Text style={S.yazi}>Kayıtlar açılamadı: {hata}</Text> : <ActivityIndicator color={R.ana} />}
          </View>
        )}>
          <Icerik />
        </VeriSaglayici>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
