// 타로 검사: 카드 22장의 글, 그림 파일, 카드 이름 글꼴, 섞기, 지난 카드 저장을 확인해요.
// 실행: node scripts/fortune/check-tarot.mjs [--all]   (--all: 그림이 22장 다 있어야 통과. 공개하기 전에 이걸로)
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(ROOT, p));

// 사이트 코드에서 쓰는 "@/…" 주소와 .json 가져오기를 node도 알아듣게 해요
registerHooks({
  resolve(spec, context, next) {
    if (!spec.startsWith("@/")) return next(spec, context);
    const path = join(ROOT, spec.slice(2));
    return next(pathToFileURL(existsSync(path) ? path : `${path}.js`).href, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".json")) return next(url, context);
    return { format: "module", shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), "utf8")}` };
  },
});
const { CARDS, SPREAD, hasArt, loadDraws, saveDraw, shuffled } = await import("../../lib/fortune/tarot.js");

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log("실패 " + msg);
  }
};
const same = (got, want, msg) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`);

// 1) 번호와 이름: 많이 쓰는 차례(8 힘, 11 정의)
const NAMES = {
  "The Fool": "바보", "The Magician": "마법사", "The High Priestess": "여사제", "The Empress": "여황제", "The Emperor": "황제",
  "The Hierophant": "교황", "The Lovers": "연인", "The Chariot": "전차", Strength: "힘", "The Hermit": "은둔자",
  "Wheel of Fortune": "운명의 수레바퀴", Justice: "정의", "The Hanged Man": "매달린 사람", Death: "죽음", Temperance: "절제",
  "The Devil": "악마", "The Tower": "탑", "The Star": "별", "The Moon": "달", "The Sun": "태양", Judgement: "심판", "The World": "세계",
};
same(CARDS.map((c) => [c.no, c.en, c.name]), Object.entries(NAMES).map(([en, name], no) => [no, en, name]), "카드 차례와 이름");

// 2) 글: 빠진 칸, 길이, 부호, 쓰지 않기로 한 말
const LENGTH = { say: [8, 28], mean: [40, 100], day: [60, 105], mind: [10, 42], people: [10, 42], work: [10, 42], ask: [10, 36], tale: [60, 145], alt: [8, 48] };
// 겁주기·단정, 의료·투자·법률 조언(docs/fortune/CLAUDE.md 문장 원칙)
const BANNED = /반드시|무조건|틀림없|확실히|분명히|운이 나쁘|불행|불운|재수|저주|망하|망해|이별수|이혼|투자|주식|코인|복권|대출|수익|병원|치료|진단|약을|소송|고소|계약|조심하지 않으면|큰일/;
const seen = new Map();
for (const c of CARDS) {
  const at = `${c.no} ${c.name}`;
  ok(c.key.length === 3 && new Set(c.key).size === 3 && c.key.every((k) => k.length <= 9), `${at} 낱말 셋: ${c.key}`);
  for (const [field, [min, max]] of Object.entries(LENGTH)) {
    const text = c[field];
    if (!text) {
      ok(false, `${at} ${field} 없음`);
      continue;
    }
    ok(text.length >= min && text.length <= max, `${at} ${field} 길이 ${text.length} (${min}~${max})`);
    ok(!/ {2}|^ | $|["'`!]|\.\.|[A-Za-z]/.test(text), `${at} ${field} 부호·띄어쓰기: ${text}`);
    ok((text.match(/‘/g) || []).length === (text.match(/’/g) || []).length, `${at} ${field} 따옴표 짝: ${text}`);
    ok(!BANNED.test(text), `${at} ${field} 쓰지 않기로 한 말 '${text.match(BANNED)}': ${text}`);
    if (field === "alt") ok(!/[.?]$/.test(text), `${at} alt는 마침표 없이: ${text}`);
    else ok(/(요|죠)[.?]$/.test(text) || (field === "day" && /(고|니까)요\.$/.test(text)), `${at} ${field} 끝맺음: ${text}`);
    for (const line of field === "alt" ? [text] : text.match(/[^.?]+[.?]/g)) {
      ok(!seen.has(line.trim()), `같은 문장이 두 번: ${line.trim()} (${seen.get(line.trim())}, ${at} ${field})`);
      seen.set(line.trim(), `${at} ${field}`);
    }
  }
}

// 3) 그림: 목록에 적힌 번호마다 큰 그림과 작은 그림이 있고 크기가 맞는지
const art = JSON.parse(read("lib/fortune/tarotArt.json")).cards;
same(art, [...new Set(art)].filter((n) => Number.isInteger(n) && n >= 0 && n < 22).sort((a, b) => a - b), "그림 목록");
await Promise.all(
  art.flatMap((no) => [[`public/tarot/${no}.webp`, 480, 720, 110], [`public/tarot/s/${no}.webp`, 144, 216, 20]]).concat([["public/tarot/back.webp", 0, 0, 60]]).map(async ([path, w, h, maxKb]) => {
    if (!existsSync(join(ROOT, path))) return ok(false, `${path} 파일 없음`);
    const file = read(path);
    const meta = await sharp(file).metadata();
    if (w) same([meta.width, meta.height], [w, h], `${path} 크기`);
    ok(file.length <= maxKb * 1024, `${path} ${Math.round(file.length / 1024)}KB (${maxKb}KB까지)`);
  })
);
const missing = CARDS.map((c) => c.no).filter((no) => !hasArt(no));
if (process.argv.includes("--all")) same(missing, [], "그림이 없는 카드");

// 4) 글꼴: 카드 이름과 번호에 나오는 글자가 잘라 둔 글꼴에 모두 있는지
{
  const woff = read("components/fortune/fonts/GowunBatang-cards.woff");
  let cmap = null;
  for (let i = 0; i < woff.readUInt16BE(12); i++) {
    const e = 44 + i * 20;
    if (woff.toString("latin1", e, e + 4) !== "cmap") continue;
    const [offset, packed, full] = [4, 8, 12].map((d) => woff.readUInt32BE(e + d));
    const data = woff.subarray(offset, offset + packed);
    cmap = packed < full ? inflateSync(data) : data;
  }
  const has = new Set();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const t = cmap.readUInt32BE(4 + i * 8 + 4);
    if (cmap.readUInt16BE(t) !== 4) continue; // 유니코드 표(형식 4)
    const seg = cmap.readUInt16BE(t + 6) / 2;
    for (let s = 0; s < seg; s++) {
      const end = cmap.readUInt16BE(t + 14 + s * 2);
      const start = cmap.readUInt16BE(t + 16 + seg * 2 + s * 2);
      for (let ch = start; ch <= end && ch !== 0xffff; ch++) has.add(ch);
    }
  }
  const lack = [...new Set(CARDS.flatMap((c) => [...`${c.no}${c.name}`]))].filter((ch) => ch !== " " && !has.has(ch.codePointAt(0)));
  same(lack, [], "카드 이름 글꼴에 없는 글자");
}

// 5) 섞기: 자리마다 카드가 고르게 나오는지(2만 2천 번)
{
  let seed = 20261227;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const TIMES = 22000;
  const count = Array.from({ length: SPREAD }, () => new Map());
  let uneven = 0;
  for (let k = 0; k < TIMES; k++) {
    const deck = shuffled(random);
    const each = new Map();
    deck.forEach((no, place) => {
      each.set(no, (each.get(no) || 0) + 1);
      count[place].set(no, (count[place].get(no) || 0) + 1);
    });
    const n = [...each.values()];
    if (deck.length !== 22 || each.size !== art.length || Math.max(...n) - Math.min(...n) > (22 % art.length ? 1 : 0)) uneven++;
  }
  same(uneven, 0, "한 벌에 카드가 고르게 들어 있지 않은 횟수");
  const share = (no) => Array.from({ length: 22 }, (_, i) => art[i % art.length]).filter((x) => x === no).length / 22;
  let worst = 0;
  for (const place of count) for (const no of art) worst = Math.max(worst, Math.abs(((place.get(no) || 0) / TIMES - share(no)) / Math.sqrt((share(no) * (1 - share(no))) / TIMES)));
  ok(worst < 4.5, `자리마다 나온 횟수가 고르지 않음(표준편차의 ${worst.toFixed(1)}배)`);
}

// 6) 지난 카드 저장: 깨진 값, 한 달 지난 카드, 저장이 막힌 브라우저
{
  const a = art[0];
  const b = art.at(-1);
  let box = null;
  let blocked = false;
  globalThis.window = {
    get localStorage() {
      if (blocked) throw new Error("막힘");
      return { getItem: () => box, setItem: (_, v) => (box = v) };
    },
  };
  for (const broken of ["{", "[]", '"글"', "7", "null", '{"어제":1,"2026-02-30":1,"2026-12-01":"8","2026-12-02":99}']) {
    box = broken;
    same(loadDraws(), {}, `깨진 저장값 ${broken}`);
  }
  box = JSON.stringify({ "2026-11-25": a, "2026-11-26": a, "2026-11-27": b, "2027-05-01": a });
  same(saveDraw("2026-12-27", b), { "2026-11-27": b, "2026-12-27": b }, "31일 안의 카드만 남기기");
  same(JSON.parse(box), { "2026-11-27": b, "2026-12-27": b }, "저장된 값");
  blocked = true;
  saveDraw("2026-12-28", a);
  same(loadDraws(), { "2026-12-27": b, "2026-12-28": a }, "저장이 막혀도 이 화면에서는 기억(31일째 된 카드는 지움)");
}

console.log(`${fails ? `실패 ${fails}` : "모두 통과"} / ${checks} · 그림 ${art.length}장${missing.length ? ` (아직 없음: ${missing.join(", ")})` : ""}`);
process.exit(fails ? 1 : 0);
