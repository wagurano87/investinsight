import { GoogleGenAI } from "@google/genai";
import { ScoreBreakdown, YearMetric } from "@/lib/types";

type GeminiAnalysis = {
  summary: string;
  strengths: string[];
  risks: string[];
  actionPoints: string[];
};

export async function analyzeWithGemini(
  companyName: string,
  metrics: YearMetric[],
  scores: ScoreBreakdown,
): Promise<GeminiAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_KEY_MISSING");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = "gemini-2.5-flash";
  const prompt = `
너는 재무 데이터를 쉽게 설명하는 한국어 투자 코치야.
아래 회사의 최근 5개년 데이터를 바탕으로 쉬운 해설을 작성해줘.

회사명: ${companyName}
지표(JSON): ${JSON.stringify(metrics)}
점수(JSON): ${JSON.stringify(scores)}

출력 형식은 반드시 JSON만:
{
  "summary": "누구나 이해할 수 있는 3~4문장 설명",
  "strengths": ["강점1", "강점2", "강점3"],
  "risks": ["주의점1", "주의점2", "주의점3"],
  "actionPoints": ["확인할 점1", "확인할 점2", "확인할 점3"]
}
`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  const text = response.text ?? "";
  const jsonCandidate = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(jsonCandidate) as GeminiAnalysis;
  return parsed;
}
