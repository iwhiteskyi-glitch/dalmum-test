// 구글 검색에서 빼는 페이지(lib/googleIndex.js)가 실제 화면에 맞게 적용됐는지 검사.
// 사용: node scripts/check-google-index.mjs [주소]   (기본 http://localhost:3457)
//  - 두 사이트맵이 겹치지 않고, 남기는 페이지는 구글에 그대로·빼는 페이지는 googlebot에만 noindex인지
//  - 모든 페이지의 robots(네이버·다음이 보는 값)는 index 그대로인지
import { hiddenFromGoogle, KEPT_PATHS } from "../lib/googleIndex.js";

const base = (process.argv[2] || "http://localhost:3457").replace(/\/$/, "");
const SITE = "https://www.jaemirobom.com";
const errors = [];
const bad = (m) => errors.push(m);

const get = async (p) => {
  const res = await fetch(base + p, { redirect: "manual" });
  return { status: res.status, html: await res.text() };
};
const locs = async (p) => {
  const { status, html } = await get(p);
  if (status !== 200) bad(`${p} 응답 ${status}`);
  return [...html.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    if (!m[1].startsWith(SITE)) bad(`${p}: 다른 주소 ${m[1]}`);
    return m[1].slice(SITE.length) || "/";
  });
};

const shown = await locs("/sitemap.xml");
const hidden = await locs("/sitemap-recheck.xml");
const robotsTxt = (await get("/robots.txt")).html;
for (const f of ["sitemap.xml", "sitemap-recheck.xml"])
  if (!robotsTxt.includes(`Sitemap: ${SITE}/${f}`)) bad(`robots.txt에 ${f} 없음`);
if (/disallow:\s*\/\S*/i.test(robotsTxt)) bad("robots.txt가 막는 주소가 있음 — noindex를 읽으려면 열려 있어야 해요");

const all = [...shown, ...hidden];
if (new Set(all).size !== all.length) bad("두 사이트맵에 겹치는 주소가 있음");
for (const p of shown) if (hiddenFromGoogle(p)) bad(`sitemap.xml에 빼는 페이지: ${p}`);
for (const p of hidden) if (!hiddenFromGoogle(p)) bad(`sitemap-recheck.xml에 남기는 페이지: ${p}`);
for (const p of KEPT_PATHS) if (!shown.includes(p)) bad(`남기는 목록에 있는데 없는 페이지: ${p}`);

const meta = (html, name) =>
  [...html.matchAll(new RegExp(`<meta name="${name}" content="([^"]*)"`, "gi"))].map((m) => m[1]);
let i = 0;
await Promise.all(
  Array.from({ length: 12 }, async () => {
    while (i < all.length) {
      const p = all[i++];
      const { status, html } = await get(p);
      const head = html.slice(0, html.indexOf("</head>"));
      if (status !== 200) bad(`${p} 응답 ${status}`);
      const robots = meta(head, "robots");
      const gb = meta(head, "googlebot");
      if (robots.length !== 1 || robots[0] !== "index, follow") bad(`${p} robots=${JSON.stringify(robots)}`);
      const want = hiddenFromGoogle(p) ? ["noindex, follow"] : [];
      if (JSON.stringify(gb) !== JSON.stringify(want)) bad(`${p} googlebot=${JSON.stringify(gb)}`);
      const canon = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      if (canon !== SITE + (p === "/" ? "" : p)) bad(`${p} canonical=${canon}`);
    }
  })
);

const count = (list, re) => list.filter((p) => re.test(p)).length;
const KINDS = [["꿈 상세", /^\/dream\/./], ["여행 나라", /^\/travel\/[^/]+$/], ["여행 도시", /^\/travel\/[^/]+\/./], ["띠별", /^\/fortune\/tti\/./], ["일간", /^\/fortune\/ilgan\/./]];
console.log(`검사한 곳 ${base}: 전체 ${all.length}쪽 = 구글에 남김 ${shown.length} + 구글에서 뺌 ${hidden.length}`);
for (const [k, re] of KINDS) console.log(`  ${k}: 남김 ${count(shown, re)} · 뺌 ${count(hidden, re)}`);
if (errors.length) {
  console.log(`문제 ${errors.length}개`);
  console.log(errors.slice(0, 30).join("\n"));
  process.exit(1);
}
console.log("모두 통과");
