"use client";

import { useMemo, useState } from "react";
import { MetricLineChart } from "@/components/charts/MetricLineChart";
import { MetricBarChart } from "@/components/charts/MetricBarChart";
import { CorpItem, ScoreBreakdown, YearMetric } from "@/lib/types";

type AnalysisResponse = {
  companyName: string;
  corpCode: string;
  metrics: YearMetric[];
  scores: ScoreBreakdown;
  ai: {
    summary: string;
    strengths: string[];
    risks: string[];
    actionPoints: string[];
  };
};

function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/[#~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function Page() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CorpItem[]>([]);
  const [selected, setSelected] = useState<CorpItem | null>(null);
  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(value: string) {
    setQuery(value);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    const res = await fetch(`/api/companies?query=${encodeURIComponent(value)}`);
    const json = (await res.json()) as { results: CorpItem[] };
    setResults(json.results ?? []);
  }

  async function analyze(company: CorpItem) {
    setSelected(company);
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ corpCode: company.corp_code, companyName: company.corp_name }),
      });
      const json = (await res.json()) as AnalysisResponse & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "분석 중 오류가 발생했습니다.");
      setData(json);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const metricData = useMemo(() => data?.metrics ?? [], [data]);

  return (
    <main>
      <h1>기술주 분석 서비스</h1>
      <p className="sub">OpenDART 실데이터 기반 5개년 지표 + Gemini 쉬운 해설</p>

      <section className="searchBox">
        <input
          value={query}
          placeholder="회사명 또는 종목코드 검색 (예: 삼성전자, 005930)"
          onChange={(e) => void handleSearch(e.target.value)}
        />
        {results.length > 0 && (
          <div className="list">
            {results.map((corp) => (
              <button className="item" key={corp.corp_code} onClick={() => void analyze(corp)}>
                <strong>{corp.corp_name}</strong>
                <div className="meta">
                  corp_code: {corp.corp_code} {corp.stock_code ? `| stock: ${corp.stock_code}` : ""}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {loading && <p>분석 데이터를 불러오는 중입니다...</p>}
      {selected && !loading && <p className="sub">선택 회사: {selected.corp_name}</p>}
      {error && <p className="error">{error}</p>}

      {data && (
        <>
          <section className="card">
            <h3>점수 카드 (10점 만점)</h3>
            <div className="scoreGrid">
              <div className="pill">성장성: {data.scores.growth}</div>
              <div className="pill">수익성: {data.scores.profitability}</div>
              <div className="pill">밸류: {data.scores.valuation}</div>
              <div className="pill">안정성: {data.scores.stability}</div>
              <div className="pill">종합: {data.scores.total}</div>
            </div>
            <p className="meta" style={{ marginTop: 10 }}>
              평가 기준: 성장성={(`(평균 매출액증가율 + 평균 영업이익증가율) / 8`).toString()}, 수익성=
              평균ROE/2, 밸류=10-(평균PER/4)-(평균PBR/2), 안정성=10-(적자연도수×2), 종합=4개 항목 평균.
            </p>
            <p className="meta">PER/PBR은 공시 데이터가 없으면 보조 추정값으로 계산될 수 있습니다.</p>
          </section>

          <div className="grid">
            <MetricBarChart
              title="매출액/영업이익"
              data={metricData}
              bars={[
                { key: "revenue", name: "매출액", color: "#3b82f6" },
                { key: "operatingIncome", name: "영업이익", color: "#10b981" },
              ]}
            />
            <MetricLineChart
              title="매출액증가율/영업이익증가율"
              data={metricData}
              lines={[
                { key: "revenueGrowth", name: "매출액증가율", color: "#6366f1" },
                { key: "operatingIncomeGrowth", name: "영업이익증가율", color: "#ec4899" },
              ]}
              unit="%"
            />
            <MetricBarChart
              title="영업활동현금흐름"
              data={metricData}
              bars={[{ key: "operatingCashFlow", name: "영업활동현금흐름", color: "#0ea5e9" }]}
            />
            <MetricLineChart
              title="ROE/PER/PBR"
              data={metricData}
              lines={[
                { key: "roe", name: "ROE", color: "#14b8a6" },
                { key: "per", name: "PER", color: "#f97316" },
                { key: "pbr", name: "PBR", color: "#a855f7" },
              ]}
            />
          </div>

          <section className="card" style={{ marginTop: 16 }}>
            <h3>AI 쉬운 분석</h3>
            <p>{stripMarkdown(data.ai.summary)}</p>
            <h4>강점</h4>
            <ul>{data.ai.strengths.map((x, i) => <li key={`s-${i}`}>{stripMarkdown(x)}</li>)}</ul>
            <h4>주의점</h4>
            <ul>{data.ai.risks.map((x, i) => <li key={`r-${i}`}>{stripMarkdown(x)}</li>)}</ul>
            <h4>추가 확인 포인트</h4>
            <ul>{data.ai.actionPoints.map((x, i) => <li key={`a-${i}`}>{stripMarkdown(x)}</li>)}</ul>
          </section>
        </>
      )}
    </main>
  );
}
