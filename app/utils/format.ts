/** Scores travel in tenths of a point, so that sums are exact. */
export function points(tenths: number): string {
  const sign = tenths < 0 ? "−" : "";
  const value = Math.abs(tenths);
  return `${sign}${Math.floor(value / 10)}.${value % 10}`;
}

/** Digits stay Latin in Arabic, as in most offices in the Gulf. */
const tag = (locale: string) => (locale === "ar" ? "ar-AE-u-nu-latn" : "en-GB");

export function monthName(month: number, locale: string): string {
  const date = new Date(Date.UTC(Math.floor(month / 12), month % 12, 1));
  return new Intl.DateTimeFormat(tag(locale), { month: "short", year: "numeric", timeZone: "UTC" }).format(
    date,
  );
}

/** "2024-03" as the API writes it in the parameters of a finding. */
export function monthFromText(text: string): number {
  const [year = 0, month = 1] = text.split("-").map(Number);
  return year * 12 + month - 1;
}

export function dayAndTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(tag(locale), {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Text that goes from right to left as a whole, whatever the page does. */
export function isArabic(text: string): boolean {
  const arabic = text.match(/[\u0600-\u06ff]/g)?.length ?? 0;
  return arabic * 2 > text.replace(/[^\p{L}]/gu, "").length;
}
