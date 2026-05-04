import { NextRequest, NextResponse } from "next/server";

function cleanHtml(text: string) {
  return text.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').trim();
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const query = searchParams.get("query") || "";
  const n = Math.min(Number(searchParams.get("n") || 100), 1000);
  const sort = searchParams.get("sort") || "sim";

  if (!query) {
    return NextResponse.json({ error: "검색어가 필요합니다." }, { status: 400 });
  }

  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: "네이버 API 환경변수가 설정되지 않았습니다." },
      { status: 500 }
    );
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

    if (!res.ok) {
      return NextResponse.json(
        { error: "네이버 쇼핑 API 호출 실패" },
        { status: res.status }
      );
    }

    const data = await res.json();
    const items = data.items || [];

    if (items.length === 0) break;

    for (const item of items) {
      results.push({
        검색어: query,
        상품명: cleanHtml(item.title || ""),
        최저가: Number(item.lprice || 0),
        최고가: Number(item.hprice || 0),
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

  return NextResponse.json({ items: results });
}