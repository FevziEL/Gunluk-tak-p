import { StyleSheet } from 'react-native';

export const R = {
  zemin: '#f6f8f8', kart: '#ffffff', yazi: '#14262b', soluk: '#53676c', ana: '#0b6b6f', anaAcik: '#dcebeb', protein: '#b4541a',
  su: '#2b6fb3', cizgi: '#e3e9ea', kenar: '#a9b9bc', ray: '#d6dfe0', uyari: '#fff0d6', koyu: '#14262b', vurgu: '#8fdcd8',
};

export const S = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: R.zemin },
  ic: { padding: 16, paddingBottom: 32, gap: 14 },
  satir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  sar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  baslik: { fontSize: 24, fontWeight: '700', color: R.yazi },
  alt: { fontSize: 17, fontWeight: '700', color: R.yazi },
  yazi: { fontSize: 16, color: R.yazi },
  soluk: { fontSize: 14, color: R.soluk },
  kart: { backgroundColor: R.kart, borderRadius: 14, paddingHorizontal: 14 },
  giris: { borderWidth: 1.5, borderColor: R.kenar, borderRadius: 12, backgroundColor: R.kart, paddingHorizontal: 14, minHeight: 48, fontSize: 16, color: R.yazi },
  uyari: { backgroundColor: R.uyari, borderRadius: 12, padding: 12 },
});
