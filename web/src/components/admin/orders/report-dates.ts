export interface DateRangeValue {
  startDate: string;
  endDate: string;
}

export type ReportPresetId =
  "this_month" | "last_month" | "last_30_days" | "this_year";

export const MAX_REPORT_DAYS = 366;

function formatLocalYmd(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function presetDateRange(
  preset: ReportPresetId,
  now: Date = new Date(),
): DateRangeValue {
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = new Date(year, month, now.getDate());

  switch (preset) {
    case "this_month":
      return {
        startDate: formatLocalYmd(new Date(year, month, 1)),
        endDate: formatLocalYmd(today),
      };
    case "last_month": {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      return {
        startDate: formatLocalYmd(start),
        endDate: formatLocalYmd(end),
      };
    }
    case "last_30_days": {
      const start = new Date(year, month, now.getDate() - 29);
      return {
        startDate: formatLocalYmd(start),
        endDate: formatLocalYmd(today),
      };
    }
    case "this_year":
      return {
        startDate: formatLocalYmd(new Date(year, 0, 1)),
        endDate: formatLocalYmd(today),
      };
  }
}

export function validateReportRange(
  startDate: string,
  endDate: string,
): string | null {
  if (!startDate || !endDate) {
    return "Pilih tanggal mulai dan tanggal akhir dulu.";
  }
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "Format tanggal tidak valid.";
  }
  if (end < start) {
    return "Tanggal akhir harus sama atau setelah tanggal mulai.";
  }
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (days > MAX_REPORT_DAYS) {
    return `Rentang laporan maksimal ${MAX_REPORT_DAYS} hari.`;
  }
  return null;
}
