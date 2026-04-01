import { NextRequest, NextResponse } from "next/server";
import { searchCompanies } from "@/lib/corp-index";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("query") ?? "";
  if (!query.trim()) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchCompanies(query, 20);
    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json(
      { error: "회사 검색 중 오류가 발생했습니다.", detail: (error as Error).message },
      { status: 500 },
    );
  }
}
