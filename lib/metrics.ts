import { ScoreBreakdown, YearMetric } from "@/lib/types";

function clampScore(n: number): number {
  return Math.max(0, Math.min(10, Number(n.toFixed(1))));
}

function avg(values: Array<number | null>): number {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (!valid.length) return 0;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

export function scoreByGrowthPrinciples(metrics: YearMetric[]): ScoreBreakdown {
  const growth = clampScore(
    (avg(metrics.map((m) => m.revenueGrowth)) + avg(metrics.map((m) => m.operatingIncomeGrowth))) / 8,
  );
  const profitability = clampScore(avg(metrics.map((m) => m.roe)) / 2);
  const valuation = clampScore(10 - avg(metrics.map((m) => m.per)) / 4 - avg(metrics.map((m) => m.pbr)) / 2);

  const negatives = metrics.filter(
    (m) => (m.operatingIncome !== null && m.operatingIncome < 0) || (m.netIncome !== null && m.netIncome < 0),
  ).length;
  const stability = clampScore(10 - negatives * 2);
  const total = clampScore((growth + profitability + valuation + stability) / 4);

  return { growth, profitability, valuation, stability, total };
}
