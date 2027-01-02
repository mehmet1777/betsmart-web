export const SMART_COUPON_FILTER_OPTIONS = [
  {
    value: 'very_strict',
    label: 'Çok sıkı',
    description: 'Hücum farkı ≥ 1,00 ve savunma farkı ≥ 0,80',
    attackMin: 1.0,
    defenseMin: 0.8,
  },
  {
    value: 'slightly_relaxed',
    label: 'Biraz daha gevşek',
    description: 'Hücum farkı ≥ 0,80 ve savunma farkı ≥ 0,60',
    attackMin: 0.8,
    defenseMin: 0.6,
  },
  {
    value: 'more_relaxed',
    label: 'Bir tık daha gevşek',
    description: 'Hücum farkı ≥ 0,70 ve savunma farkı ≥ 0,50',
    attackMin: 0.7,
    defenseMin: 0.5,
  },
  {
    value: 'all',
    label: 'Tüm maçlar',
    description: 'Varsayılan: bültendeki tüm maçlar mevcut kuralla analiz edilir.',
    attackMin: null,
    defenseMin: null,
  },
] as const;

export type SmartCouponFilterMode = (typeof SMART_COUPON_FILTER_OPTIONS)[number]['value'];

export const DEFAULT_SMART_COUPON_FILTER_MODE: SmartCouponFilterMode = 'all';
export const SMART_COUPON_FILTER_STORAGE_KEY = 'smartCouponFilterMode';

export function isSmartCouponFilterMode(value: unknown): value is SmartCouponFilterMode {
  return SMART_COUPON_FILTER_OPTIONS.some((option) => option.value === value);
}

export function getSmartCouponFilterOption(mode: SmartCouponFilterMode) {
  return SMART_COUPON_FILTER_OPTIONS.find((option) => option.value === mode)
    ?? SMART_COUPON_FILTER_OPTIONS.find((option) => option.value === DEFAULT_SMART_COUPON_FILTER_MODE)!;
}
