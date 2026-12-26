type HijriDay = { day: string; month: string; year: string };
type Holiday = { date: string; name: string };

async function fetchData(url: string) {
  const response = await fetch(url, {
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Calendar provider unavailable");
  return response.json();
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const year = Number(params.get("year"));
  const month = Number(params.get("month"));
  if (!Number.isInteger(year) || year < 1900 || year > 2100 ||
      !Number.isInteger(month) || month < 1 || month > 12) {
    return Response.json({ error: "Invalid month or year" }, { status: 400 });
  }

  const [hijriResult, holidayResult, nextResult] = await Promise.allSettled([
    fetchData(`https://api.aladhan.com/v1/gToHCalendar/${month}/${year}`),
    fetchData(`https://api.worldpublicholiday.com/v1/holidays?country=BD&year=${year}`),
    fetchData(`https://api.worldpublicholiday.com/v1/holidays?country=BD&year=${year + 1}`),
  ]);

  const hijri: Record<string, HijriDay> = {};
  let hijriAvailable = false;
  if (hijriResult.status === "fulfilled" && Array.isArray(hijriResult.value?.data)) {
    for (const entry of hijriResult.value.data) {
      const parts = String(entry?.gregorian?.date ?? "").split("-");
      const h = entry?.hijri;
      if (parts.length !== 3 || !h?.day || !h?.month?.en || !h?.year) continue;
      hijri[`${parts[2]}-${parts[1]}-${parts[0]}`] = {
        day: String(h.day), month: String(h.month.en), year: String(h.year),
      };
    }
    hijriAvailable = Object.keys(hijri).length > 0;
  }
  const holidays: Holiday[] = [];
  function collect(result: PromiseSettledResult<unknown>) {
    if (result.status !== "fulfilled") return false;
    const data = result.value as { data?: { holidays?: Array<{ date?: string; name?: string; type?: string }> } };
    if (!Array.isArray(data?.data?.holidays)) return false;
    for (const item of data.data.holidays) {
      const date = item.date?.slice(0, 10);
      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && item.name && item.type === "public") {
        holidays.push({ date, name: item.name });
      }
    }
    return true;
  }
  const currentAvailable = collect(holidayResult);
  const nextAvailable = collect(nextResult);
  const unique = [...new Map(holidays.map(h => [`${h.date}|${h.name}`, h])).values()]
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  return Response.json({ hijri, holidays: unique, hijriAvailable, holidaysAvailable: currentAvailable, nextYearAvailable: nextAvailable });
}
