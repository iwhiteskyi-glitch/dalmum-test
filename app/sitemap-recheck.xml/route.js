import { SITE } from "@/lib/site";
import { COUNTRIES, cityPath } from "@/lib/travel/data";
import { PAGE_IDS, dreamHref } from "@/lib/dream/pageIds";
import { TTI_SLUGS } from "@/lib/fortune/tti";
import { hiddenFromGoogle, HIDDEN_SINCE } from "@/lib/googleIndex";

export const dynamic = "force-static";

/**
 * /sitemap-recheck.xml — 구글 검색에서 뺀 페이지 목록(lib/googleIndex.js).
 * 구글은 페이지에 다시 들러야 "검색에 넣지 마세요" 표시를 읽을 수 있어서, 수정일을 적어 다시 오도록 알려요.
 * 서치 콘솔에 따로 제출하면 몇 쪽이 빠졌는지도 이 목록만 골라 볼 수 있어요.
 * 다 빠진 뒤에는 이 파일과 app/robots.js의 줄을 지워도 됩니다.
 */
export function GET() {
  const paths = [
    ...TTI_SLUGS.map((slug) => `/fortune/tti/${slug}`),
    ...PAGE_IDS.map(dreamHref),
    ...COUNTRIES.flatMap((c) => [
      `/travel/${c.code}`,
      ...c.cities.map((city) => cityPath(c.code, city.city_code)),
    ]),
  ].filter(hiddenFromGoogle);

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `<url><loc>${SITE.url}${p}</loc><lastmod>${HIDDEN_SINCE}</lastmod></url>`).join("\n")}
</urlset>
`;

  return new Response(body, {
    status: 200,
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
}
