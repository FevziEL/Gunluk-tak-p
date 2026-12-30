import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { R, S } from './stil';

export function Dugme({ ad, bas, ikincil, pasif }: { ad: string; bas: () => void; ikincil?: boolean; pasif?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!pasif }} disabled={pasif} onPress={bas}
      style={({ pressed }) => [s.dugme, ikincil && s.ikincil, (pressed || pasif) && { opacity: 0.55 }]}>
      <Text style={[s.dugmeYazi, ikincil && { color: R.ana }]}>{ad}</Text>
    </Pressable>
  );
}

export function Baglanti({ ad, bas, etiket }: { ad: string; bas: () => void; etiket?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiket ?? ad} onPress={bas} hitSlop={6}
      style={({ pressed }) => [s.baglanti, pressed && { opacity: 0.5 }]}>
      <Text style={s.baglantiYazi}>{ad}</Text>
    </Pressable>
  );
}

export function Cip({ ad, secili, bas, onay }: { ad: string; secili?: boolean; bas: () => void; onay?: boolean }) {
  return (
    <Pressable accessibilityRole={onay ? 'checkbox' : 'button'} accessibilityState={onay ? { checked: !!secili } : { selected: !!secili }} onPress={bas}
      style={({ pressed }) => [s.cip, secili && s.cipSecili, pressed && { opacity: 0.6 }]}>
      <Text style={[S.yazi, { fontSize: 15 }, secili && { color: '#fff' }]}>{onay && secili ? '✓ ' : ''}{ad}</Text>
    </Pressable>
  );
}

export function Secenek<T extends string>({ secenekler, secili, sec }: { secenekler: { id: T; ad: string }[]; secili: T; sec: (id: T) => void }) {
  return (
    <View style={s.secenek}>
      {secenekler.map((o) => (
        <Pressable key={o.id} accessibilityRole="button" accessibilityState={{ selected: o.id === secili }} onPress={() => sec(o.id)}
          style={[s.secenekIc, o.id === secili && { backgroundColor: R.ana }]}>
          <Text style={[S.yazi, { fontSize: 15, textAlign: 'center' }, o.id === secili && { color: '#fff' }]}>{o.ad}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Cubuk({ oran, renk, etiket }: { oran: number; renk: string; etiket: string }) {
  const y = Math.round(Math.max(0, Math.min(1, oran)) * 100);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={etiket} accessibilityValue={{ min: 0, max: 100, now: y }} style={s.ray}>
      <View style={{ width: `${y}%`, height: '100%', backgroundColor: renk }} />
    </View>
  );
}

export function Alan({ ad, deger, degis, sayi, ipucu }: { ad: string; deger: string; degis: (s: string) => void; sayi?: boolean; ipucu?: string }) {
  return (
    <View style={{ gap: 5, flex: 1, minWidth: 130 }}>
      <Text style={S.soluk}>{ad}</Text>
      <TextInput accessibilityLabel={ad} style={S.giris} value={deger} onChangeText={degis} keyboardType={sayi ? 'decimal-pad' : 'default'}
        placeholder={ipucu} placeholderTextColor={R.soluk} selectTextOnFocus={sayi} />
    </View>
  );
}

export function Kart({ children }: { children: ReactNode }) {
  return <View style={S.kart}>{children}</View>;
}

const s = StyleSheet.create({
  dugme: { backgroundColor: R.ana, borderRadius: 14, minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  ikincil: { backgroundColor: R.anaAcik },
  dugmeYazi: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  baglanti: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  baglantiYazi: { color: R.ana, fontSize: 16, fontWeight: '600' },
  cip: { borderWidth: 1.5, borderColor: R.kenar, borderRadius: 24, minHeight: 46, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: R.kart },
  cipSecili: { backgroundColor: R.ana, borderColor: R.ana },
  secenek: { flexDirection: 'row', borderWidth: 1.5, borderColor: R.kenar, borderRadius: 12, overflow: 'hidden', backgroundColor: R.kart },
  secenekIc: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  ray: { height: 12, borderRadius: 6, backgroundColor: R.ray, overflow: 'hidden' },
});
