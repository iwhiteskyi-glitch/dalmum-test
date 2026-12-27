// 이름 궁합 검사: 획수 표, 계산 과정, 화면 글에 적은 숫자, 결과 문장, 이름 거르기를 확인해요.
// 실행: node scripts/name/check-name.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  METHODS,
  VOWELS,
  addDown,
  cleanName,
  compareNames,
  jamoStrokes,
  letterStrokes,
  nameProblem,
  nameReading,
  nameStrokes,
  splitLetter,
} from "../../lib/name/gunghap.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const TEXTS = JSON.parse(read("lib/name/nameTexts.json"));
// 줄바꿈용 표시(span·{" "}·&nbsp;)를 걷어 내고 글만 남겨요
const PAGE = read("app/gunghap/name/page.js")
  .replace(/<span className=\{n\.keep\}>|<\/span>|\{" "\}/g, " ")
  .replace(/&nbsp;/g, " ")
  .replace(/\s+/g, " ");

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log("실패 " + msg);
  }
};
const eq = (got, want, msg) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`);

// 1) 획수 표 — 공개된 한글 획수 라이브러리(korean-stroke, MIT)의 표와 기본 방법(line)이 같은지
const PUBLISHED = {
  ㄱ: 2, ㄲ: 4, ㄳ: 4, ㄴ: 2, ㄵ: 5, ㄶ: 5, ㄷ: 3, ㄹ: 5, ㄺ: 7, ㄻ: 9, ㄼ: 9, ㄽ: 7, ㄾ: 9, ㄿ: 9, ㅀ: 8, ㅁ: 4, ㅂ: 4, ㅄ: 6,
  ㅅ: 2, ㅆ: 4, ㅇ: 1, ㅈ: 3, ㅊ: 4, ㅋ: 3, ㅌ: 4, ㅍ: 4, ㅎ: 3, ㅏ: 2, ㅐ: 3, ㅑ: 3, ㅒ: 4, ㅓ: 2, ㅔ: 3, ㅕ: 3, ㅖ: 4, ㅗ: 2,
  ㅘ: 4, ㅙ: 5, ㅚ: 3, ㅛ: 3, ㅜ: 2, ㅝ: 4, ㅞ: 5, ㅟ: 3, ㅠ: 3, ㅡ: 1, ㅢ: 2, ㅣ: 1,
};
for (const [jamo, want] of Object.entries(PUBLISHED)) eq(jamoStrokes(jamo), want, `획수 ${jamo}`);
// 다른 이름 궁합 페이지들이 예로 든 글자
for (const [letter, want] of [["김", 7], ["박", 8], ["한", 7]]) eq(letterStrokes(letter).total, want, `획수 ${letter}`);
eq(nameStrokes("안녕"), 11, "획수 안녕");
eq(Object.keys(METHODS.pen), Object.keys(METHODS.line), "두 표의 자음");
for (const jamo of Object.keys(METHODS.line)) ok(METHODS.pen[jamo] <= METHODS.line[jamo], `${jamo}: 이어 쓴 획수가 더 많음`);

// 2) 한글 11,172자 모두: 나눈 조각을 다시 모으면 그 글자이고, 획수는 1보다 크고 조각의 합과 같음
{
  const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
  const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  let bad = 0;
  for (let c = 0xac00; c <= 0xd7a3; c++) {
    const letter = String.fromCharCode(c);
    const [a, b, d = ""] = splitLetter(letter);
    if (0xac00 + (CHO.indexOf(a) * 21 + JUNG.indexOf(b)) * 28 + JONG.indexOf(d) !== c) bad++;
    for (const method of ["line", "pen"]) {
      const s = letterStrokes(letter, method);
      if (!(s.total >= 2) || s.total !== s.parts.reduce((x, p) => x + p.n, 0)) bad++;
    }
  }
  eq(bad, 0, "한글 11,172자 가운데 잘못된 글자 수");
}

// 3) 내려가며 더한 값 = 이항계수 지름길(1,4,6,4,1 …). 줄 수·줄 길이도 확인
{
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  let bad = 0;
  for (let k = 0; k < 20000; k++) {
    const row = Array.from({ length: 3 + rnd(10) }, () => rnd(25));
    const rows = addDown(row);
    let c = [1];
    for (let i = 0; i < row.length - 2; i++) c = [1, ...c.slice(1).map((v, j) => v + c[j]), 1];
    const want = [0, 1].map((o) => c.reduce((s, v, i) => s + v * row[i + o], 0) % 10);
    if (JSON.stringify(rows.at(-1)) !== JSON.stringify(want)) bad++;
    if (rows.length !== row.length - 1 || rows.some((r, i) => r.length !== row.length - i)) bad++;
  }
  eq(bad, 0, "지름길과 다른 계산");
}

// 4) 화면 글에 적은 숫자
{
  const r = nameReading("홍길동", "성춘향");
  eq(r.letters.map((l) => l.letter).join("·"), "홍·성·길·춘·동·향", "예시 순서");
  eq(r.rows[0], [6, 5, 8, 8, 6, 7], "예시 획수");
  eq([r.tens, r.ones, r.score], [2, 6, 26], "예시 점수");
  eq(nameReading("홍길동", "성춘향", { first: "partner" }).score, 60, "예시 순서 바꾼 점수");
  eq(letterStrokes("홍").parts, [{ jamo: "ㅎ", n: 3 }, { jamo: "ㅗ", n: 2 }, { jamo: "ㅇ", n: 1 }], "홍의 획수");
  const s = r.rows[0];
  const sum = (o) => [1, 4, 6, 4, 1].reduce((x, v, i) => x + v * s[i + o], 0);
  eq([sum(0), sum(1)], [112, 116], "지름길 예시");
  for (const t of [
    "홍·성·길·춘·동·향이에요", "ㅎ 3획, ㅗ 2획, ㅇ 1획을 더해 6획", "6과 5를 더하면 11이라 1만", "마지막 줄에 2와 6이 남아서",
    "획수가 6, 5, 8, 8, 6, 7이에요", "6×1 + 5×4 + 8×6 + 8×4 + 6×1 = 112라서 2", "5×1 + 8×4 + 8×6 + 6×4 + 7×1 = 116이라서 6",
    "차례로 1, 4, 6, 4, 1을", "심·홍·청·길·동이 돼요", "ㅡ와 ㅣ는 1획, ㅏ·ㅓ·ㅗ·ㅜ는 2획, ㅑ·ㅕ·ㅛ·ㅠ는 3획", "ㅘ는 ㅗ 2획 + ㅏ 2획이라 4획이에요",
    "0점부터 99점까지 고르게 나오는",
  ])
    ok(PAGE.includes(t), `화면 글에 없음: ${t}`);
  eq(nameReading("심청", "홍길동").letters.map((l) => l.letter).join("·"), "심·홍·청·길·동", "길이가 다른 이름");
  eq(["ㅡ", "ㅣ"].map((v) => VOWELS[v]), [1, 1], "1획 모음");
  eq([..."ㅏㅓㅗㅜ"].map((v) => VOWELS[v]), [2, 2, 2, 2], "2획 모음");
  eq([..."ㅑㅕㅛㅠ"].map((v) => VOWELS[v]), [3, 3, 3, 3], "3획 모음");
}

// 5) "100만 가지를 모두 계산해 보니 저마다 1만 번씩"
{
  const count = new Array(100).fill(0);
  for (let k = 0; k < 1e6; k++) {
    const d = [];
    for (let v = k, i = 0; i < 6; i++, v = Math.floor(v / 10)) d.push(v % 10);
    const rows = addDown(d);
    count[rows.at(-1)[0] * 10 + rows.at(-1)[1]]++;
  }
  ok(count.every((c) => c === 10000), `점수마다 1만 번이 아님: ${Math.min(...count)}~${Math.max(...count)}`);
  ok(PAGE.includes("100만 가지를 모두 계산해 보니, 0점부터 99점까지 저마다 1만 번씩"), "화면 글에 없음: 100만 가지");
}

// 6) 번갈아 놓기: 짧은 이름이 끝나면 나머지를 이어 적고, 누구 글자인지 맞음. 순서를 바꾸면 서로 뒤바뀐 결과
{
  const r = nameReading("이도", "강감찬");
  eq(r.letters, [["이", true], ["강", false], ["도", true], ["감", false], ["찬", false]].map(([letter, mine]) => ({ letter, mine })), "번갈아 놓기");
  const names = ["홍길동", "성춘향", "심청", "이도", "강감찬", "콩", "두부", "선우가람바다"];
  for (const a of names)
    for (const b of names) {
      if (a.length + b.length < 3) continue;
      for (const method of ["line", "pen"]) {
        const x = nameReading(a, b, { first: "partner", method });
        const y = nameReading(b, a, { first: "me", method });
        eq([x.rows, x.score], [y.rows, y.score], `${a}×${b} 순서`);
        ok(x.letters.filter((l) => l.mine).map((l) => l.letter).join("") === a, `${a}×${b} 누구 글자`);
        ok(x.score >= 0 && x.score <= 99, `${a}×${b} 점수 범위`);
      }
    }
}

// 7) 이름 거르기
{
  const good = [["홍길동", "성춘향"], ["콩", "두부"], ["선우가람바다", "이도"]];
  for (const [a, b] of good) eq(nameProblem(a, b), null, `괜찮은 이름 ${a}×${b}`);
  const wrong = [["", "성춘향", "내 이름"], ["홍길동", "", "상대 이름"], ["홍길ㄷ", "성춘향", "내 이름"], ["홍길동", "Tom", "상대 이름"], ["홍길동1", "성춘향", "내 이름"], ["가나다라마바사", "성춘향", "내 이름"], ["콩", "별", "내 이름"], ["홍길동", "♥", "상대 이름"]];
  for (const [a, b, who] of wrong) eq(nameProblem(a, b)?.who, who, `걸러야 할 이름 ${a}×${b}`);
  eq(cleanName(" 홍 길동 "), "홍길동", "띄어쓰기");
  eq(cleanName("홍길동".normalize("NFD")), "홍길동", "풀린 한글");
  eq([cleanName(null), cleanName(undefined)], ["", ""], "빈 값");
}

// 8) 닮은 곳
eq(compareNames("홍길동", "성춘향"), { letters: [], consonants: ["ㅎ", "ㅇ"], vowels: [] }, "닮은 곳 홍길동×성춘향");
eq(compareNames("김민지", "박민지").letters, ["민", "지"], "함께 든 글자");
eq(compareNames("이이", "구구"), { letters: [], consonants: [], vowels: [] }, "겹치지 않는 이름");

// 9) 결과 문장: 빠짐·겹침·길이, 연결된 페이지가 있는지
{
  eq([TEXTS.tens.length, TEXTS.ones.length], [10, 10], "문장 수");
  const blocks = [...TEXTS.tens, TEXTS.bottom, TEXTS.top];
  for (const b of blocks) {
    ok(b.title.length >= 8 && b.title.length <= 22, `제목 길이 ${b.title.length}: ${b.title}`);
    ok(b.text.length >= 40 && b.text.length <= 90, `글 길이 ${b.text.length}: ${b.title}`);
    ok(/[요]\.$/.test(b.text), `문장 끝: ${b.title}`);
  }
  const sentences = blocks.flatMap((b) => b.text.split(/(?<=\.)\s/));
  eq(new Set(sentences).size, sentences.length, "겹치는 문장");
  eq(new Set(blocks.map((b) => b.title)).size, blocks.length, "겹치는 제목");
  eq(new Set(TEXTS.ones.map((o) => o.todo)).size, 10, "겹치는 할 일");
  for (const o of TEXTS.ones) if (o.href) ok(!!read(`app${o.href}/page.js`), `연결 ${o.href}`);
}

console.log(fails ? `\n실패 ${fails}개 / 검사 ${checks}개` : `모두 통과 — 검사 ${checks}개`);
process.exit(fails ? 1 : 0);
