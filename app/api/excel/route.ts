import { NextRequest } from "next/server";
import * as XLSX from "xlsx";

function cleanHtml(text: string) {
  return text.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').trim();
}

async function fetchItems(query: string, n: number, sort: string) {
  const env = process.env as unknown as Record<string, string | undefined>;
  const clientId = env.NAVER_CLIENT_ID;
  const clientSecret = env.NAVER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("네이버 API 환경변수가 설정되지 않았습니다.");
  }

  const results: any[] = [];
  let start = 1;

  while (results.length < n && start <= 1000) {
    const display = Math.min(100, n - results.length);

    const url = new URL("https://openapi.naver.com/v1/search/shop.json");
    url.searchParams.set("query", query);
    url.searchParams.set("display", String(display));
    url.searchParams.set("start", String(start));
    url.searchParams.set("sort", sort);

    const res = await fetch(url.toString(), {
      headers: {
        "X-Naver-Client-Id": clientId,
        "X-Naver-Client-Secret": clientSecret,
      },
      cache: "no-store",
    });

    if (!res.ok) throw new Error("네이버 쇼핑 API 호출 실패");

    const data = await res.json();
    const items = data.items || [];

    if (items.length === 0) break;

    for (const item of items) {
      results.push({
        검색어: query,
        상품명: cleanHtml(item.title || ""),
        최저가: Number(item.lprice || 0),
        쇼핑몰명: item.mallName || "",
        브랜드: item.brand || "",
        제조사: item.maker || "",
        카테고리1: item.category1 || "",
        카테고리2: item.category2 || "",
        카테고리3: item.category3 || "",
        카테고리4: item.category4 || "",
        상품링크: item.link || "",
        이미지링크: item.image || "",
      });
    }

    start += display;
  }

  return results;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const query = searchParams.get("query") || "";
  const n = Math.min(Number(searchParams.get("n") || 100), 1000);
  const sort = searchParams.get("sort") || "sim";

  if (!query) {
    return new Response("검색어가 필요합니다.", { status: 400 });
  }

  const items = await fetchItems(query, n, sort);

  const priceSorted = [...items].sort((a, b) => a.최저가 - b.최저가);

  const storeMap = new Map<string, number[]>();
  for (const item of items) {
    const store = item.쇼핑몰명 || "미상";
    if (!storeMap.has(store)) storeMap.set(store, []);
    storeMap.get(store)!.push(item.최저가);
  }

  const storeSummary = [...storeMap].map(([store, prices]) => ({
    쇼핑몰명: store,
    상품수: prices.length,
    최저가: Math.min(...prices),
    평균가: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
    최고가: Math.max(...prices),
  }));

  const wb = XLSX.utils.book_new();

  const minPrice = items.length ? Math.min(...items.map((x) => x.최저가)) : 0;
  const avgPrice = items.length ? Math.round(items.reduce((a, b) => a + b.최저가, 0) / items.length) : 0;
  const maxPrice = items.length ? Math.max(...items.map((x) => x.최저가)) : 0;

  const reportData: any[][] = [
    ["항목", "값"],
    ["검색어", query],
    ["수집상품수", items.length],
    ["최저가", minPrice],
    ["평균가", avgPrice],
    ["최고가", maxPrice],
    ["생성일", new Date().toLocaleString("ko-KR")],
    [],
    [
      "순위",
      "검색어",
      "상품명",
      "최저가",
      "쇼핑몰명",
      "브랜드",
      "제조사",
      "카테고리1",
      "카테고리2",
      "카테고리3",
      "카테고리4",
      "상품링크",
      "이미지링크",
    ],
  ];

  items.forEach((item, index) => {
    reportData.push([
      index + 1,
      item.검색어,
      item.상품명,
      item.최저가,
      item.쇼핑몰명,
      item.브랜드,
      item.제조사,
      item.카테고리1,
      item.카테고리2,
      item.카테고리3,
      item.카테고리4,
      item.상품링크,
      item.이미지링크,
    ]);
  });

  const reportSheet = XLSX.utils.aoa_to_sheet(reportData);
  XLSX.utils.book_append_sheet(wb, reportSheet, "리포트");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(priceSorted), "가격순");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(storeSummary), "스토어별집계");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(query)}_competition_report.xlsx"`,
    },
  });
}