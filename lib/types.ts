export type CorpItem = {
  corp_code: string;
  corp_name: string;
  corp_eng_name?: string;
  stock_code?: string;
};

export type YearMetric = {
  year: number;
  revenue: number | null;
  operatingIncome: number | null;
  operatingCashFlow: number | null;
  netIncome: number | null;
  equity: number | null;
  eps: number | null;
  roe: number | null;
  per: number | null;
  pbr: number | null;
  revenueGrowth: number | null;
  operatingIncomeGrowth: number | null;
};

export type ScoreBreakdown = {
  growth: number;
  profitability: number;
  valuation: number;
  stability: number;
  total: number;
};
