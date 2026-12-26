const banglaMonths = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"];
const bnNumber = new Intl.NumberFormat("bn-BD", { useGrouping: false });
const arNumber = new Intl.NumberFormat("ar", { numberingSystem: "arab", useGrouping: false });
export const banglaNumber = (n: number) => bnNumber.format(n);
export const arabicNumber = (n: number) => arNumber.format(n);
const dayMs = 86400000;
const leap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);

// Bangladesh's revised 2019 calendar starts on 14 April.
export function banglaDate(year: number, month: number, day: number) {
  const date = Date.UTC(year, month - 1, day);
  const startYear = date >= Date.UTC(year, 3, 14) ? year : year - 1;
  let remaining = Math.floor((date - Date.UTC(startYear, 3, 14)) / dayMs);
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, leap(startYear + 1) ? 30 : 29, 30];
  let index = 0;
  while (index < 11 && remaining >= lengths[index]) remaining -= lengths[index++];
  return { day: remaining + 1, month: banglaMonths[index], year: startYear - 593 };
}

export function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
