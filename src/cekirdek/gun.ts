const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const iki = (n: number) => String(n).padStart(2, '0');

/** Telefonun yerel saatine göre gün anahtarı (UTC değil: gece yarısı sonrası doğru güne yazılsın). */
export const gunAnahtari = (d: Date) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;

export function gunTarihi(gun: string): Date {
  const [y, a, g] = gun.split('-').map(Number);
  return new Date(y, a - 1, g, 12);
}

export function gunKaydir(gun: string, fark: number): string {
  const d = gunTarihi(gun);
  d.setDate(d.getDate() + fark);
  return gunAnahtari(d);
}

export function gunYaz(gun: string): string {
  const d = gunTarihi(gun);
  return `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]}`;
}
