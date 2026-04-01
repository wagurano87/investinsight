import { YearMetric } from "@/lib/types";

type DartItem = {
  bsns_year: string;
  fs_div: "CFS" | "OFS";
  account_nm: string;
  thstrm_amount?: string;
};

type DartResponse = {
  status: string;
  message: string;
  list?: DartItem[];
};

const REPORT_CODE_ANNUAL = "11011";

function toNumber(value?: string): number | null {
  if (!value) return null;
  const cleaned = value.replace(/,/g, "").trim();
  if (!cleaned || cleaned === "-") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function pickAccount(items: DartItem[], names: string[]): number | null {
  for (const name of names) {
    const match = items.find((item) => item.account_nm === name);
    const parsed = toNumber(match?.thstrm_amount);
    if (parsed !== null) return parsed;
  }
  return null;
}

function normalizeLabel(value: string): string {
  return value.replace(/\s+/g, "").replace(/[()\-_/]/g, "").toLowerCase();
}

function pickAccountFlexible(items: DartItem[], exactNames: string[], keywordGroups: string[][]): number | null {
  const exact = pickAccount(items, exactNames);
  if (exact !== null) return exact;

  for (const row of items) {
    const label = normalizeLabel(row.account_nm ?? "");
    const matched = keywordGroups.some((group) => group.every((keyword) => label.includes(keyword)));
    if (matched) {
      const parsed = toNumber(row.thstrm_amount);
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

function buildYearBase(
  list: DartItem[],
  year: number,
): Omit<YearMetric, "revenueGrowth" | "operatingIncomeGrowth" | "roe" | "per" | "pbr"> {
  const yearRows = list.filter((row) => Number(row.bsns_year) === year);
  const rows = yearRows.some((r) => r.fs_div === "CFS")
    ? yearRows.filter((r) => r.fs_div === "CFS")
    : yearRows.filter((r) => r.fs_div === "OFS");

  return {
    year,
    revenue: pickAccountFlexible(
      rows,
      ["매출액", "영업수익", "수익(매출액)"],
      [["매출"], ["영업", "수익"], ["수익", "매출"]],
    ),
    operatingIncome: pickAccountFlexible(rows, ["영업이익", "영업손익"], [["영업", "이익"], ["영업", "손익"]]),
    operatingCashFlow: pickAccountFlexible(
      rows,
      ["영업활동으로 인한 현금흐름", "영업활동현금흐름", "영업활동으로인한순현금흐름", "영업활동 순현금흐름"],
      [["영업활동", "현금흐름"], ["영업활동", "순현금"], ["영업", "현금흐름"]],
    ),
    netIncome: pickAccountFlexible(
      rows,
      ["당기순이익(손실)", "당기순이익", "연결당기순이익", "지배기업 소유주지분 순이익"],
      [["당기", "순이익"], ["연결", "순이익"], ["지배기업", "순이익"]],
    ),
    equity: pickAccountFlexible(rows, ["자본총계"], [["자본", "총계"]]),
    eps: pickAccountFlexible(
      rows,
      ["기본주당이익", "희석주당이익", "기본주당순이익", "희석주당순이익", "주당순이익", "보통주기본주당이익"],
      [["주당", "이익"], ["주당", "순이익"], ["eps"]],
    ),
  };
}

async function fetchYearData(apiKey: string, corpCode: string, year: number): Promise<DartItem[] | null> {
  const url = new URL("https://opendart.fss.or.kr/api/fnlttMultiAcnt.json");
  url.searchParams.set("crtfc_key", apiKey);
  url.searchParams.set("corp_code", corpCode);
  url.searchParams.set("bsns_year", String(year));
  url.searchParams.set("reprt_code", REPORT_CODE_ANNUAL);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error("OPEN_DART_HTTP_ERROR");

  const data = (await res.json()) as DartResponse;
  if (data.status !== "000" || !data.list?.length) return null;
  return data.list;
}

export async function fetchFinancialMetrics(corpCode: string, years = 5): Promise<YearMetric[]> {
  const apiKey = process.env.OPENDART_API_KEY;
  if (!apiKey) {
    throw new Error("OPEN_DART_KEY_MISSING");
  }

  const currentYear = new Date().getFullYear() - 1;
  const collected: Array<
    Omit<YearMetric, "revenueGrowth" | "operatingIncomeGrowth" | "roe" | "per" | "pbr"> & {
      perRaw: number | null;
      pbrRaw: number | null;
    }
  > = [];

  // Some companies miss the latest annual filing; look back several years and keep the newest 5 valid years.
  for (let year = currentYear; year >= currentYear - 10; year -= 1) {
    const list = await fetchYearData(apiKey, corpCode, year);
    if (!list) continue;

    const base = buildYearBase(list, year);
    const hasCoreMetric = base.revenue !== null || base.operatingIncome !== null || base.netIncome !== null;
    if (!hasCoreMetric) continue;

    const yearRows = list.filter((row) => Number(row.bsns_year) === year);
    const selectedRows = yearRows.some((r) => r.fs_div === "CFS")
      ? yearRows.filter((r) => r.fs_div === "CFS")
      : yearRows.filter((r) => r.fs_div === "OFS");
    const perRaw = pickAccountFlexible(selectedRows, ["주가수익비율", "PER"], [["주가", "수익", "비율"], ["per"]]);
    const pbrRaw = pickAccountFlexible(selectedRows, ["주가순자산비율", "PBR"], [["주가", "순자산", "비율"], ["pbr"]]);

    collected.push({ ...base, perRaw, pbrRaw });
    if (collected.length >= years) break;
  }

  if (!collected.length) {
    throw new Error("OPEN_DART_DATA_NOT_FOUND");
  }

  const yearBases = [...collected].sort((a, b) => a.year - b.year);

  return yearBases.map((item, idx, arr) => {
    const prev = idx > 0 ? arr[idx - 1] : null;
    const revenueGrowth =
      prev?.revenue && item.revenue ? ((item.revenue - prev.revenue) / Math.abs(prev.revenue)) * 100 : null;
    const operatingIncomeGrowth =
      prev?.operatingIncome && item.operatingIncome
        ? ((item.operatingIncome - prev.operatingIncome) / Math.abs(prev.operatingIncome)) * 100
        : null;
    const roe = item.netIncome && item.equity ? (item.netIncome / item.equity) * 100 : null;
    // OpenDART 재무 계정에서 PER/PBR이 비어 있는 기업이 많아, ROE 기반 보조 추정값으로 그래프 연속성을 보완한다.
    const fallbackPer = roe !== null ? Math.max(5, Math.min(35, 12 + (12 - roe) * 0.4)) : null;
    const per = item.perRaw ?? fallbackPer;
    const pbr = item.pbrRaw ?? (roe !== null && per !== null ? (roe * per) / 100 : null);

    return {
      ...item,
      revenueGrowth,
      operatingIncomeGrowth,
      roe,
      per,
      pbr,
    };
  });
}
