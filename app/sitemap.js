import { SITE } from "@/lib/site";
import { READS } from "@/lib/reads";
import { COUNTRIES, cityPath } from "@/lib/travel/data";
import { ILGAN_SLUGS, ilganHref } from "@/lib/fortune/ilgan";
import { PAGE_IDS as DREAM_PAGE_IDS, dreamHref } from "@/lib/dream/pageIds";
import { TTI_SLUGS } from "@/lib/fortune/tti";
import { hiddenFromGoogle } from "@/lib/googleIndex";

export default function sitemap() {
  const now = new Date();
  const staticRoutes = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/guide", priority: 0.7, changeFrequency: "monthly" },
    { path: "/reads", priority: 0.6, changeFrequency: "weekly" },
    { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
    { path: "/contact", priority: 0.3, changeFrequency: "yearly" },
  ];

  const cornerRoutes = [
    { path: "/face", priority: 0.9, changeFrequency: "weekly" },
    { path: "/maker", priority: 0.4, changeFrequency: "monthly" },
  ];

  // 운세 코너: 오늘의 운세·띠별 운세(모음 + 12띠)·신년운세·내 사주 + 일간 10종 소개 페이지. 매일 바뀌는 "오늘의 운세"는
  // changeFrequency를 daily로 둡니다.
  const fortuneRoutes = [
    { path: "/fortune", priority: 0.9, changeFrequency: "daily" },
    { path: "/fortune/tti", priority: 0.85, changeFrequency: "daily" },
    ...TTI_SLUGS.map((slug) => ({ path: `/fortune/tti/${slug}`, priority: 0.6, changeFrequency: "daily" })),
    { path: "/fortune/saeun", priority: 0.85, changeFrequency: "monthly" },
    { path: "/fortune/saju", priority: 0.8, changeFrequency: "weekly" },
    { path: "/fortune/tarot", priority: 0.8, changeFrequency: "weekly" },
    ...ILGAN_SLUGS.map((_, i) => ({
      path: ilganHref(i),
      priority: 0.5,
      changeFrequency: "monthly",
    })),
  ];

  // 궁합 코너: 사주 엔진을 재사용하는 네 번째 코너.
  const gunghapRoutes = [
    { path: "/gunghap", priority: 0.85, changeFrequency: "weekly" },
    { path: "/gunghap/mbti", priority: 0.8, changeFrequency: "weekly" },
    { path: "/gunghap/name", priority: 0.8, changeFrequency: "weekly" },
  ];

  // 관상 코너: 닮은꼴의 얼굴 인식 엔진을 재사용하는 다섯 번째 코너.
  const gwansangRoutes = [{ path: "/gwansang", priority: 0.85, changeFrequency: "weekly" }];

  // 꿈해몽 코너: 사진·생년월일 없이 상징 선택만으로 보는 여섯 번째 코너.
  const dreamRoutes = [
    { path: "/dream", priority: 0.85, changeFrequency: "weekly" },
    ...DREAM_PAGE_IDS.map((id) => ({ path: dreamHref(id), priority: 0.5, changeFrequency: "monthly" })),
  ];

  // 미니게임 코너: 게임 목록 + 게임별 페이지.
  const gamesRoutes = [
    { path: "/games", priority: 0.8, changeFrequency: "weekly" },
    { path: "/games/yut", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/sea", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/omok", priority: 0.75, changeFrequency: "monthly" },
    { path: "/games/othello", priority: 0.75, changeFrequency: "monthly" },
    { path: "/games/janggi", priority: 0.75, changeFrequency: "monthly" },
    { path: "/games/chess", priority: 0.75, changeFrequency: "monthly" },
    { path: "/games/sudoku", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/spot", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/link", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/stack", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/baseball", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/bingo", priority: 0.7, changeFrequency: "weekly" },
    { path: "/games/onecard", priority: 0.7, changeFrequency: "weekly" },
    { path: "/games/thief", priority: 0.7, changeFrequency: "weekly" },
    { path: "/games/tiles", priority: 0.7, changeFrequency: "weekly" },
    { path: "/games/dingdong", priority: 0.7, changeFrequency: "weekly" },
    { path: "/games/dice", priority: 0.7, changeFrequency: "weekly" },
    { path: "/games/slide", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/puzzle", priority: 0.75, changeFrequency: "daily" },
    { path: "/games/puzzle/omok", priority: 0.7, changeFrequency: "daily" },
    { path: "/games/puzzle/janggi", priority: 0.7, changeFrequency: "daily" },
    { path: "/games/puzzle/chess", priority: 0.7, changeFrequency: "daily" },
  ];

  // 여행 이름 섹션: 시작 페이지 + 나라 페이지 + 도시 페이지.
  const travelRoutes = [
    { path: "/travel", priority: 0.8, changeFrequency: "weekly" },
    ...COUNTRIES.flatMap((country) => [
      { path: `/travel/${country.code}`, priority: 0.6, changeFrequency: "monthly" },
      ...country.cities.map((city) => ({
        path: cityPath(country.code, city.city_code),
        priority: 0.5,
        changeFrequency: "monthly",
      })),
    ]),
  ];

  // lastmod(수정일)는 날마다 내용이 바뀌는 페이지에만 적어요. 예전엔 모든 페이지에 배포 시각을 적어서
  // 배포할 때마다 313쪽이 전부 "방금 바뀜"으로 보였고, 그러면 구글이 이 값을 믿지 않게 돼요(2026-11).
  const entry = (r) => ({
    url: `${SITE.url}${r.path}`,
    ...(r.changeFrequency === "daily" ? { lastModified: now } : {}),
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  });

  // 구글 검색에서 빼는 페이지는 여기 말고 /sitemap-recheck.xml에 적어요(lib/googleIndex.js).
  const shown = (r) => !hiddenFromGoogle(r.path);

  return [
    ...staticRoutes.map(entry),
    ...cornerRoutes.map(entry),
    ...fortuneRoutes.filter(shown).map(entry),
    ...gunghapRoutes.map(entry),
    ...gwansangRoutes.map(entry),
    ...dreamRoutes.filter(shown).map(entry),
    ...gamesRoutes.map(entry),
    ...travelRoutes.filter(shown).map(entry),
    ...READS.map((r) => ({
      url: `${SITE.url}/reads/${r.slug}`,
      lastModified: new Date(r.date),
      changeFrequency: "monthly",
      priority: 0.5,
    })),
  ];
}
