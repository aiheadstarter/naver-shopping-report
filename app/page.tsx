"use client";

import { useState } from "react";

type Item = {
  검색어: string;
  상품명: string;
  최저가: number;
  쇼핑몰명: string;
  브랜드: string;
  제조사: string;
  카테고리1: string;
  카테고리2: string;
  카테고리3: string;
  카테고리4: string;
  상품링크: string;
  이미지링크: string;
};

export default function Home() {
  const [query, setQuery] = useState("에키네시아팔리다");
  const [n, setN] = useState(100);
  const [sort, setSort] = useState("sim");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);

  async function search() {
    setLoading(true);

    const res = await fetch(`/api/search?query=${encodeURIComponent(query)}&n=${n}&sort=${sort}`);
    const data = await res.json();

    setItems(data.items || []);
    setLoading(false);
  }

  function downloadExcel() {
    window.location.href = `/api/excel?query=${encodeURIComponent(query)}&n=${n}&sort=${sort}`;
  }

  const minPrice = items.length ? Math.min(...items.map((x) => x.최저가)) : 0;
  const maxPrice = items.length ? Math.max(...items.map((x) => x.최저가)) : 0;
  const avgPrice = items.length
    ? Math.round(items.reduce((sum, x) => sum + x.최저가, 0) / items.length)
    : 0;

  return (
    <main style={{ maxWidth: 1200, margin: "40px auto", padding: 24 }}>
      <h1>네이버 스마트스토어 경쟁상품 비교 AI</h1>

      <div style={{ display: "flex", gap: 12, margin: "24px 0", flexWrap: "wrap" }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="상품명 입력"
          style={{ padding: 12, minWidth: 260 }}
        />

        <input
          type="number"
          value={n}
          min={10}
          max={1000}
          step={10}
          onChange={(e) => setN(Number(e.target.value))}
          style={{ padding: 12, width: 120 }}
        />

        <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ padding: 12 }}>
          <option value="sim">정확도순</option>
          <option value="date">날짜순</option>
          <option value="asc">가격 낮은순</option>
          <option value="dsc">가격 높은순</option>
        </select>

        <button onClick={search} style={{ padding: 12 }}>
          {loading ? "분석 중..." : "분석하기"}
        </button>

        <button onClick={downloadExcel} style={{ padding: 12 }}>
          엑셀 다운로드
        </button>
      </div>

      <section style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <div>수집 상품 수: <b>{items.length}</b></div>
        <div>최저가: <b>{minPrice.toLocaleString()}원</b></div>
        <div>평균가: <b>{avgPrice.toLocaleString()}원</b></div>
        <div>최고가: <b>{maxPrice.toLocaleString()}원</b></div>
      </section>

      <div style={{ overflowX: "auto" }}>
        <table border={1} cellPadding={8} style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th>순위</th>
              <th>이미지</th>
              <th>상품명</th>
              <th>최저가</th>
              <th>쇼핑몰명</th>
              <th>브랜드</th>
              <th>카테고리</th>
              <th>링크</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={`${item.상품링크}-${idx}`}>
                <td>{idx + 1}</td>
                <td>
                  {item.이미지링크 && (
                    <img src={item.이미지링크} alt="" style={{ width: 60, height: 60, objectFit: "cover" }} />
                  )}
                </td>
                <td>{item.상품명}</td>
                <td>{item.최저가.toLocaleString()}원</td>
                <td>{item.쇼핑몰명}</td>
                <td>{item.브랜드}</td>
                <td>{item.카테고리1} / {item.카테고리2}</td>
                <td>
                  <a href={item.상품링크} target="_blank">보기</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}