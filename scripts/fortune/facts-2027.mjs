// 읽을거리 "2027년 정미년" 글에 쓰는 숫자를 사이트의 사주 계산 코드로 뽑아요. 글의 숫자는 모두 이 출력에서 가져와요.
// 실행: node scripts/fortune/facts-2027.mjs
import {
  STEMS,
  STEMS_HANJA,
  BRANCHES,
  BRANCHES_HANJA,
  ANIMALS,
  ELEMENTS,
  STEM_ELEMENT,
  BRANCH_ELEMENT,
  TEN_GODS,
  ELEMENT_COLORS,
  tenGod,
  branchRelation,
  saeunYear,
  saeunMonths,
  saeunReading,
  calcSaju,
  lunarToSolar,
  solarToLunar,
} from "../../lib/fortune/saju.js";

const Y = 2027;
const yp = saeunYear(Y);
const s = yp.stem;
const b = yp.branch;
console.log(`[${Y}년 세운] ${STEMS[s]}${BRANCHES[b]}(${STEMS_HANJA[s]}${BRANCHES_HANJA[b]}) — 천간 ${STEMS[s]}: ${ELEMENTS[STEM_ELEMENT[s]]}·${s % 2 ? "음" : "양"}, 색 ${ELEMENT_COLORS[STEM_ELEMENT[s]]} / 지지 ${BRANCHES[b]}: ${ANIMALS[b]}띠, ${ELEMENTS[BRANCH_ELEMENT[b]]}·${b % 2 ? "음" : "양"}`);
console.log(`앞뒤 해: 2026 ${(() => { const p = saeunYear(2026); return STEMS[p.stem] + BRANCHES[p.branch]; })()} · 2028 ${(() => { const p = saeunYear(2028); return STEMS[p.stem] + BRANCHES[p.branch]; })()}`);

// 언제부터 정미년인가: 입춘(월운 첫 달 시작일)과 설날(음력 1월 1일)
const months = saeunMonths(Y);
console.log(`\n[시작] 입춘(사주 기준 새해): ${months[0].start.year}-${months[0].start.month}-${months[0].start.day}`);
const seol = lunarToSolar(Y, 1, 1, false);
console.log(`설날(음력 1월 1일): ${JSON.stringify(seol)}`);
console.log(`다음 입춘(정미년 끝): ${(() => { const m = saeunMonths(Y + 1)[0].start; return `${m.year}-${m.month}-${m.day}`; })()}`);
console.log(`다음 설날(음력 기준 정미년 끝 다음 날): ${JSON.stringify(lunarToSolar(Y + 1, 1, 1, false))}`);

// 입춘·설날 앞뒤로 태어난 아기의 해 간지(사주 기준)와 음력 날짜
for (const [m, d] of [[2, 3], [2, 4], [2, 5], [2, 6], [2, 7]]) {
  const r = calcSaju({ calendar: "solar", year: Y, month: m, day: d, leap: false, hour: 12, minute: 0 });
  const yp2 = r.pillars.year;
  const lunar = solarToLunar(Y, m, d);
  console.log(`  ${Y}-${m}-${d} 낮 12시생: 사주 해 ${STEMS[yp2.stem]}${BRANCHES[yp2.branch]}(${ANIMALS[yp2.branch]}띠), 음력 ${JSON.stringify(lunar)}`);
}

// 지난 정미년·양띠 해
console.log("\n[같은 간지·같은 띠]");
const same = [];
const sheep = [];
for (let y = 1900; y <= 2050; y++) {
  const p = saeunYear(y);
  if (p.stem === s && p.branch === b) same.push(y);
  if (p.branch === b) sheep.push(`${y} ${STEMS[p.stem]}${BRANCHES[p.branch]}`);
}
console.log(`정미년: ${same.join(", ")}`);
console.log(`양띠(미년): ${sheep.join(" · ")}`);

// 일간 10가지에게 2027년(丁)은 어떤 십신인가
console.log("\n[일간별 2027년 십신] (정화가 내 일간에게)");
for (let d = 0; d < 10; d++) console.log(`  ${STEMS[d]}(${STEMS_HANJA[d]}, ${ELEMENTS[STEM_ELEMENT[d]]}) → ${TEN_GODS[tenGod(d, s)]}`);

// 태어난 날 아랫글자(일지) 12가지와 미(未)의 관계
console.log("\n[일지·띠 글자와 未의 관계]");
for (let x = 0; x < 12; x++) console.log(`  ${BRANCHES[x]}(${ANIMALS[x]}) → ${branchRelation(x, b)}`);

// 신년운세에서 실제로 쓰는 계산(saeunReading)과 같은지 한 사람으로 확인
const sample = calcSaju({ calendar: "solar", year: 1990, month: 5, day: 15, leap: false, hour: null, minute: null });
const rd = saeunReading(sample, Y);
console.log(`\n[확인] 1990-05-15생 일간 ${STEMS[sample.dayMaster]} → 2027 세운 십신 ${TEN_GODS[rd.year.tenGod]} (tenGod 직접 계산 ${TEN_GODS[tenGod(sample.dayMaster, s)]})`);
