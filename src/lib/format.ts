export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
}

export function formatTime(d: Date | string | null | undefined): string {
  if (!d) return '';
  return new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
}

/** Contoh: "Sabtu, 20 Desember 2025 · 08.00–11.00 WIB". */
export function formatDateTimeRange(start: Date | string, end?: Date | string | null): string {
  const startDate = new Date(start);
  const day = startDate.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
  const startTime = formatTime(startDate);
  if (!end) return `${day} · ${startTime} WIB`;
  const endDate = new Date(end);
  const sameDay = startDate.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) === endDate.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
  const endLabel = sameDay ? formatTime(endDate) : `${formatDate(endDate)} ${formatTime(endDate)}`;
  return sameDay ? `${day} · ${startTime}–${endLabel} WIB` : `${day} · ${startTime} WIB s.d. ${endLabel} WIB`;
}

/** Nilai `yyyy-mm-dd` untuk input type=date, aman untuk Date maupun string dari MySQL. */
export function toDateInput(d: Date | string | null | undefined): string {
  if (!d) return '';
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Nilai untuk input `datetime-local` berdasarkan zona waktu Asia/Jakarta. */
export function toJakartaInput(d: Date | string | null | undefined): string {
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(d));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}
