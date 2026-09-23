const STORE_TIME_ZONE = 'Asia/Jakarta';
const NUMBER_PADDING = 4;

export function orderNumberPeriod(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: STORE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);

  const year = parts.find((part) => part.type === 'year')?.value ?? '0000';
  const month = parts.find((part) => part.type === 'month')?.value ?? '00';

  return `${year}${month}`;
}

export function formatOrderNumber(
  sequenceValue: number,
  now: Date = new Date(),
): string {
  return `INV-${orderNumberPeriod(now)}-${String(sequenceValue).padStart(NUMBER_PADDING, '0')}`;
}
