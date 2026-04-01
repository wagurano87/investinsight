import { NextRequest, NextResponse } from "next/server";
import { fetchFinancialMetrics } from "@/lib/opendart";
import { scoreByGrowthPrinciples } from "@/lib/metrics";
import { analyzeWithGemini } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { corpCode, companyName } = (await req.json()) as { corpCode?: string; companyName?: string };
    if (!corpCode) {
      return NextResponse.json({ error: "corpCode가 필요합니다." }, { status: 400 });
    }

    const metrics = await fetchFinancialMetrics(corpCode, 5);
    const scores = scoreByGrowthPrinciples(metrics);

    let ai = null;
    try {
      ai = await analyzeWithGemini(companyName ?? corpCode, metrics, scores);
    } catch (error) {
      ai = {
        summary: "AI 분석을 생성하지 못했습니다. API 키와 쿼터를 확인해 주세요.",
        strengths: [],
        risks: [(error as Error).message],
        actionPoints: [],
      };
    }

    return NextResponse.json({ companyName, corpCode, metrics, scores, ai });
  } catch (error) {
    const message = (error as Error).message;
    const readable =
      message === "OPEN_DART_KEY_MISSING"
        ? "OpenDART API 키가 설정되지 않았습니다."
        : message === "OPEN_DART_HTTP_ERROR"
          ? "OpenDART 호출에 실패했습니다."
          : message === "OPEN_DART_DATA_NOT_FOUND"
            ? "해당 기업의 최근 공시 재무데이터를 찾지 못했습니다. 다른 기업을 선택하거나 잠시 후 다시 시도해 주세요."
          : `분석 요청 실패: ${message}`;

    return NextResponse.json({ error: readable }, { status: 500 });
  }
}
