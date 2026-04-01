import { readFile } from "node:fs/promises";
import path from "node:path";
import { XMLParser } from "fast-xml-parser";
import { CorpItem } from "@/lib/types";

type CorpXml = {
  result?: {
    list?: CorpItem | CorpItem[];
  };
};

let corpCache: CorpItem[] | null = null;

function normalizeCorpCode(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.padStart(8, "0").slice(-8);
}

function normalizeStockCode(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.padStart(6, "0").slice(-6);
}

async function loadCorpList(): Promise<CorpItem[]> {
  if (corpCache) return corpCache;

  const filePath = path.join(process.cwd(), "corp.xml");
  const xml = await readFile(filePath, "utf-8");
  const parser = new XMLParser({
    ignoreAttributes: false,
    trimValues: true,
    parseTagValue: false,
  });
  const parsed = parser.parse(xml) as CorpXml;
  const rawList = parsed.result?.list ?? [];
  const list = Array.isArray(rawList) ? rawList : [rawList];

  corpCache = list
    .filter((item) => item?.corp_code && item?.corp_name)
    .map((item) => ({
      corp_code: normalizeCorpCode(item.corp_code),
      corp_name: String(item.corp_name ?? ""),
      corp_eng_name: String(item.corp_eng_name ?? ""),
      stock_code: normalizeStockCode(item.stock_code),
    }));

  return corpCache;
}

export async function searchCompanies(query: string, limit = 20): Promise<CorpItem[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const list = await loadCorpList();
  return list
    .filter((item) => {
      const nameMatch = item.corp_name.toLowerCase().includes(q);
      const engMatch = (item.corp_eng_name ?? "").toLowerCase().includes(q);
      const stockMatch = String(item.stock_code ?? "").includes(q);
      return nameMatch || engMatch || stockMatch;
    })
    .slice(0, limit);
}
