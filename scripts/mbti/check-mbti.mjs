// MBTI 궁합 검사: 256가지 조합 × 사이 5가지 전부 계산해 보고, 문장 빠짐·겹침·점수 범위·링크 왕복을 확인해요.
// 실행: node scripts/mbti/check-mbti.mjs   (끝에 글에 쓸 숫자도 찍어요)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AXES,
  TYPES,
  RELATIONS,
  SCORE_TABLE,
  BASE,
  mbtiReading,
  scoreBand,
  temperament,
  encodeMbtiLink,
  decodeMbtiLink,
} from "../../lib/mbti/mbti.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const TEXTS = JSON.parse(readFileSync(join(ROOT, "lib/mbti/mbtiTexts.json"), "utf8"));
const REL_ALL = [...RELATIONS, "all"];

let fails = 0;
const fail = (msg) => {
  fails++;
  console.log("실패 " + msg);
};

// 1) 문장 묶음이 빠짐없이 있는지
if (TYPES.length !== 16 || new Set(TYPES).size !== 16) fail("유형 16개가 아니에요");
for (const type of TYPES) {
  const info = TEXTS.types[type];
  if (!info || info.keywords?.length !== 3 || !info.text || !info.wants) fail(`유형 설명 빠짐 ${type}`);
}
if (Object.keys(TEXTS.types).length !== 16) fail("types에 남는 유형이 있어요");
for (const axis of AXES) {
  for (const state of ["same0", "same1", "diff"]) {
    const s = TEXTS.axes[axis.key]?.[state];
    if (!s) {
      fail(`줄 풀이 빠짐 ${axis.key} ${state}`);
      continue;
    }
    for (const k of ["label", "text", "good", "care", "together"]) if (!s[k]) fail(`${axis.key} ${state} ${k} 빠짐`);
    for (const r of RELATIONS) if (!s.rel?.[r]) fail(`${axis.key} ${state} ${r} 빠짐`);
    // 같은 줄 풀이에 다른 줄 글자가 섞이지 않았는지(예: E/I 풀이에 "J인 쪽")
    const others = AXES.filter((x) => x !== axis).flatMap((x) => x.letters);
    const all = [s.text, ...Object.values(s.rel), s.good, s.care, s.together].join(" ");
    for (const l of others) if (new RegExp(`(^|[^A-Z])${l}인 쪽`).test(all)) fail(`${axis.key} ${state}에 다른 줄 글자 ${l}`);
  }
}
if (TEXTS.bands.length !== 5) fail("점수대 제목이 5개가 아니에요");
if (TEXTS.sameSummary.length !== 5) fail("같은 글자 수 요약이 5개가 아니에요");
for (const t of ["SJ", "SP", "NF", "NT"]) if (!TEXTS.temperaments[t]) fail(`기질 ${t} 빠짐`);
if (Object.keys(TEXTS.temperamentPairs).length !== 10) fail("기질 짝이 10개가 아니에요");

// 2) 같은 문장이 두 번 나오지 않는지(문장 단위)
const sentences = new Map();
const addText = (where, text) => {
  for (const s of text.split(/(?<=[.?!요])\s+/)) {
    const k = s.trim();
    if (k.length < 12) continue;
    if (sentences.has(k)) fail(`같은 문장 두 번: "${k}" (${sentences.get(k)} · ${where})`);
    else sentences.set(k, where);
  }
};
TEXTS.sameSummary.forEach((s, i) => addText(`요약${i}`, s));
for (const [k, s] of Object.entries(TEXTS.axes))
  for (const [st, v] of Object.entries(s)) {
    addText(`${k}.${st}.text`, v.text);
    for (const [r, x] of Object.entries(v.rel)) addText(`${k}.${st}.${r}`, x);
  }
for (const [k, [, text]] of Object.entries(TEXTS.temperamentPairs)) addText(`기질 ${k}`, text);
for (const [k, v] of Object.entries(TEXTS.types)) addText(`유형 ${k}`, v.text);
// 짧은 문구(잘 맞는 점·조심할 점·함께 하면 좋은 것)도 겹치지 않게 — 한 결과에 네 개씩 같이 나와요
for (const field of ["good", "care", "together"]) {
  const seen = new Set();
  for (const s of Object.values(TEXTS.axes)) for (const v of Object.values(s)) {
    if (seen.has(v[field])) fail(`${field} 겹침: ${v[field]}`);
    seen.add(v[field]);
  }
}

// 3) 다른 사이트(16personalities)의 유형 별명을 쓰지 않았는지
const NICK = ["전략가", "논리술사", "통솔자", "변론가", "옹호자", "중재자", "선도자", "활동가", "현실주의자", "수호자", "경영자", "집정관", "장인", "모험가", "사업가", "연예인"];
const allText = JSON.stringify(TEXTS);
for (const n of NICK) if (allText.includes(n)) fail(`다른 사이트 별명 "${n}"`);

// 4) 모든 조합 계산
for (const r of REL_ALL) {
  const best = AXES.reduce((s, a) => s + Math.max(...SCORE_TABLE[r][a.key]), 0);
  if (r !== "all" && BASE + best !== 100) fail(`${r} 최고점이 100이 아니에요(${BASE + best})`);
}
const stats = {};
for (const r of REL_ALL) {
  const scores = [];
  for (const a of TYPES)
    for (const b of TYPES) {
      const x = mbtiReading(a, b, r);
      if (!x) {
        fail(`계산 실패 ${a} ${b} ${r}`);
        continue;
      }
      if (x.score < BASE || x.score > 100) fail(`점수 범위 ${a} ${b} ${r} ${x.score}`);
      const y = mbtiReading(b, a, r);
      if (y.score !== x.score || y.temperaments !== x.temperaments) fail(`방향에 따라 달라요 ${a} ${b} ${r}`);
      if (!TEXTS.temperamentPairs[x.temperaments]) fail(`기질 짝 문장 없음 ${x.temperaments}`);
      for (const ax of x.axes) if (!TEXTS.axes[ax.key][ax.state]) fail(`줄 상태 문장 없음 ${ax.key} ${ax.state}`);
      const link = encodeMbtiLink(a, b, r);
      const back = decodeMbtiLink(link);
      if (!back || back.me !== a || back.partner !== b || back.relation !== r) fail(`링크 왕복 ${link}`);
      scores.push(x.score);
    }
  stats[r] = scores;
}
for (const bad of ["", "#m=", "#m=ABCD-INFP-love", "#m=INFP-INFP-boss", "#m=infp-INFP-love", "#g2=1"]) {
  if (decodeMbtiLink(bad)) fail(`잘못된 링크를 받아들임 ${bad}`);
}
if (temperament("ESTJ") !== "SJ" || temperament("ISFP") !== "SP" || temperament("ENFP") !== "NF" || temperament("INTJ") !== "NT")
  fail("기질 묶기가 틀렸어요");

// 5) 글에 쓸 숫자
console.log("\n[사이별 점수] 256가지(순서 있는 짝) 기준");
const pct = (n, d) => `${((n / d) * 100).toFixed(1)}%`;
for (const r of REL_ALL) {
  const s = stats[r];
  const min = Math.min(...s);
  const max = Math.max(...s);
  const avg = s.reduce((p, q) => p + q, 0) / s.length;
  const bands = [0, 0, 0, 0, 0];
  s.forEach((v) => bands[scoreBand(v)]++);
  console.log(`${r}: 최저 ${min} 최고 ${max} 평균 ${avg.toFixed(1)} · 점수대 ${bands.map((b) => pct(b, s.length)).join(" / ")}`);
}
console.log("\n[같은 글자 수] 256가지 중");
const same = [0, 0, 0, 0, 0];
for (const a of TYPES) for (const b of TYPES) same[mbtiReading(a, b).sameCount]++;
same.forEach((n, k) => console.log(`${k}글자 같음: ${n}가지 (${pct(n, 256)})`));
console.log("\n[연인·썸 최고점·최저점 조합]");
const love = TYPES.flatMap((a) => TYPES.map((b) => [a, b, mbtiReading(a, b, "love").score]));
const top = Math.max(...love.map((x) => x[2]));
const low = Math.min(...love.map((x) => x[2]));
console.log(`최고 ${top}: ${love.filter((x) => x[2] === top).map((x) => `${x[0]}-${x[1]}`).join(", ")}`);
console.log(`최저 ${low}: ${love.filter((x) => x[2] === low).map((x) => `${x[0]}-${x[1]}`).join(", ")}`);
console.log("\n[같은 두 사람, 사이에 따라 점수 차이]");
// 점수는 유형 이름이 아니라 줄마다 같음/다름으로만 정해져서, 같은 차이가 나는 짝이 여럿일 수 있어요 — 모두 셉니다.
const gaps = TYPES.flatMap((a) =>
  TYPES.filter((b) => a < b).map((b) => {
    const v = RELATIONS.map((r) => mbtiReading(a, b, r).score);
    return { pair: `${a}-${b}`, v, gap: Math.max(...v) - Math.min(...v) };
  })
);
const maxGap = Math.max(...gaps.map((x) => x.gap));
const topGap = gaps.filter((x) => x.gap === maxGap);
console.log(`가장 큰 차이 ${maxGap}점: ${topGap.length}쌍 — ${topGap.map((x) => x.pair).join(", ")}`);
console.log(`  예: ${topGap[0].pair} (${RELATIONS.map((r, i) => `${r} ${topGap[0].v[i]}`).join(", ")})`);
console.log("\n[같은 점수가 서로 다른 같음/다름 조합에서 나오는 경우] 사이별");
for (const r of RELATIONS) {
  const byScore = new Map();
  for (let mask = 0; mask < 16; mask++) {
    const score = BASE + AXES.reduce((s, ax, i) => s + SCORE_TABLE[r][ax.key][(mask >> i) & 1], 0);
    const label = AXES.map((ax, i) => `${ax.key}${(mask >> i) & 1 ? "다름" : "같음"}`).join("·");
    byScore.set(score, [...(byScore.get(score) || []), label]);
  }
  const multi = [...byScore].filter(([, l]) => l.length > 1).sort((x, y) => y[0] - x[0]);
  console.log(`${r}: ${multi.map(([sc, l]) => `${sc}점(${l.join(" / ")})`).join(" · ") || "없음"}`);
}

console.log(fails ? `\n실패 ${fails}개` : "\n모두 통과");
process.exit(fails ? 1 : 0);
