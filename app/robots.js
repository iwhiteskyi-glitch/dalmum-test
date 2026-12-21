import { SITE } from "@/lib/site";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    // 두 번째는 구글 검색에서 뺀 페이지 목록 — 구글이 다시 들러 '빼 주세요' 표시를 읽게 하려고 함께 알려요.
    sitemap: [`${SITE.url}/sitemap.xml`, `${SITE.url}/sitemap-recheck.xml`],
    host: SITE.url,
  };
}
