import { CalculationMethod, Coordinates, Madhab, PrayerTimes, CalculationParameters } from 'adhan';
import { DayKey, addDays, parseKey } from './date';

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYERS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_NAME: Record<PrayerKey | 'sunrise', string> = {
  fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
};

export const METHODS = {
  Egyptian: 'الهيئة المصرية العامة للمساحة',
  UmmAlQura: 'أم القرى (مكة)',
  MuslimWorldLeague: 'رابطة العالم الإسلامي',
  Karachi: 'جامعة العلوم الإسلامية بكراتشي',
  Dubai: 'دبي',
  Qatar: 'قطر',
  Kuwait: 'الكويت',
  Turkey: 'تركيا (ديانت)',
  NorthAmerica: 'أمريكا الشمالية (ISNA)',
  MoonsightingCommittee: 'لجنة رؤية الهلال',
} as const;
export type MethodKey = keyof typeof METHODS;

export interface PrayerSettings {
  lat: number; lng: number; city: string;
  method: MethodKey;
  asr: 'shafi' | 'hanafi';
  adjust: Partial<Record<PrayerKey, number>>; // minutes
}

export const CITIES: { name: string; lat: number; lng: number }[] = [
  { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  { name: 'الجيزة', lat: 30.0131, lng: 31.2089 },
  { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
  { name: 'المنصورة', lat: 31.0409, lng: 31.3785 },
  { name: 'طنطا', lat: 30.7865, lng: 31.0004 },
  { name: 'الزقازيق', lat: 30.5877, lng: 31.502 },
  { name: 'بورسعيد', lat: 31.2653, lng: 32.3019 },
  { name: 'الإسماعيلية', lat: 30.5965, lng: 32.2715 },
  { name: 'السويس', lat: 29.9668, lng: 32.5498 },
  { name: 'الفيوم', lat: 29.3084, lng: 30.8428 },
  { name: 'المنيا', lat: 28.0871, lng: 30.7618 },
  { name: 'أسيوط', lat: 27.1809, lng: 31.1837 },
  { name: 'سوهاج', lat: 26.5591, lng: 31.6957 },
  { name: 'الأقصر', lat: 25.6872, lng: 32.6396 },
  { name: 'أسوان', lat: 24.0889, lng: 32.8998 },
  { name: 'الغردقة', lat: 27.2579, lng: 33.8116 },
  { name: 'شرم الشيخ', lat: 27.9158, lng: 34.33 },
  { name: 'مرسى مطروح', lat: 31.3543, lng: 27.2373 },
  { name: 'العين السخنة', lat: 29.6, lng: 32.32 },
  { name: 'الساحل الشمالي (العلمين)', lat: 30.83, lng: 28.95 },
];

function params(s: PrayerSettings): CalculationParameters {
  const p = (CalculationMethod as any)[s.method]?.() ?? CalculationMethod.Egyptian();
  p.madhab = s.asr === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  p.adjustments = { ...p.adjustments, ...s.adjust };
  return p;
}

export function timesFor(day: DayKey, s: PrayerSettings) {
  const { y, m, d } = parseKey(day);
  // adhan reads the calendar day from local Y/M/D; we pass the Cairo day explicitly.
  const pt = new PrayerTimes(new Coordinates(s.lat, s.lng), new Date(y, m - 1, d), params(s));
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
}

export function nextPrayer(now: Date, today: DayKey, s: PrayerSettings): { key: PrayerKey; at: Date; current: PrayerKey | null } {
  const t = timesFor(today, s);
  let current: PrayerKey | null = null;
  for (const k of PRAYERS) {
    if (t[k] > now) return { key: k, at: t[k], current };
    current = k;
  }
  const tm = timesFor(addDays(today, 1), s);
  return { key: 'fajr', at: tm.fajr, current: 'isha' };
}

export function countdownLabel(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  const ar = (n: number) => new Intl.NumberFormat('ar-EG').format(n);
  const hs = h === 0 ? '' : h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : `${ar(h)} ساعات`;
  const ms_ = m === 0 ? '' : m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m <= 10 ? `${ar(m)} دقايق` : `${ar(m)} دقيقة`;
  if (!hs && !ms_) return `${ar(sec)} ثانية`;
  return [hs, ms_].filter(Boolean).join(' و');
}

export function clockLabel(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}
