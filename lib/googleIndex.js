/**
 * 구글 검색에만 내보내지 않는 "같은 틀" 페이지 (2026-12-22)
 *
 * 꿈 상세·여행 나라/도시·띠별처럼 같은 틀에 내용만 바꿔 넣은 페이지가 사이트의 72%(250/348쪽)였어요.
 * 그중 구글 검색에 거의 안 나오던 180쪽은 구글에만 "검색에 넣지 마세요"(noindex)라고 알려요.
 *  - 페이지는 그대로 열리고, 사이트 안의 링크도 그대로예요.
 *  - robots는 index로 두고 googlebot에만 noindex를 적어요. 네이버·다음 검색에서는 빠지지 않아요
 *    (robots를 noindex로 바꾸면 네이버에서도 빠지니 바꾸지 마세요 — 방문이 가장 많이 오는 곳이 네이버예요).
 *  - 남기는 기준: 서치 콘솔 3개월(2026-09-29~12-20) 노출 10번 이상 또는 클릭 1번 이상(56쪽),
 *    노출은 적어도 그 페이지만의 글이 충분한 곳(일본·베트남·미국·스페인, 일간 10쪽).
 *  - 다시 내보내려면 아래 목록에 이름만 더하면 돼요. 새로 만든 같은 틀 페이지는 목록에 넣기 전까지 저절로 숨겨져요.
 * 검사: node scripts/check-google-index.mjs [주소]
 */
const KEEP = {
  dream: new Set([
    "dog", "shark", "cat", "rain", "snow", "ghost", "flood", "corpse", "baby", "crying",
    "laughing", "turtle", "butterfly", "rat", "nails", "dragon", "crowd", "snake", "cow", "celebrity",
    "accident", "clothes", "bug", "flower", "war", "fish", "water", "fruit", "lottery", "romance",
    "birth", "toilet", "lightning", "prison", "swim",
  ]),
  travel: new Set([
    // 나라
    "taiwan", "singapore", "mongolia", "hongkong", "italy", "macau", "china", "czech", "france", "switzerland", "turkey",
    // 나라 — 노출은 적지만 '이름 부르는 법' 글을 따로 쓴 곳
    "japan", "vietnam", "usa", "spain",
    // 도시
    "singapore/singapore", "china/qingdao", "italy/rome", "china/shanghai", "macau/macau",
    "japan/yufuin", "spain/barcelona", "vietnam/nhatrang", "hongkong/hongkong", "switzerland/zurich",
  ]),
};

/** 구글에 noindex를 알리기 시작한 날. /sitemap-recheck.xml의 수정일로 써서 구글이 다시 들르게 해요. */
export const HIDDEN_SINCE = "2026-12-22";

/** 이 주소가 구글 검색에서 빼는 페이지인지. 코너 첫 화면(/dream, /travel, /fortune/tti)은 해당 없음. */
export function hiddenFromGoogle(path) {
  const [, corner, a, b] = path.split("/");
  if (corner === "dream" && a) return !KEEP.dream.has(a);
  if (corner === "travel" && a) return !KEEP.travel.has(b ? `${a}/${b}` : a);
  if (corner === "fortune" && a === "tti" && b) return true;
  return false;
}

/**
 * 페이지 metadata에 펼쳐 넣는 값. 빼는 페이지가 아니면 빈 객체라 최상위 레이아웃의 robots가 그대로 쓰여요.
 * (robots: undefined를 넘기면 레이아웃 값까지 지워지므로 꼭 펼쳐서(...) 넣어요.)
 */
export function googleRobots(path) {
  if (!hiddenFromGoogle(path)) return {};
  return { robots: { index: true, follow: true, googleBot: { index: false, follow: true } } };
}

/** 검사용 — 목록에 적힌 이름이 실제 페이지인지 확인할 때 써요. */
export const KEPT_PATHS = [
  ...[...KEEP.dream].map((id) => `/dream/${id}`),
  ...[...KEEP.travel].map((id) => `/travel/${id}`),
];
