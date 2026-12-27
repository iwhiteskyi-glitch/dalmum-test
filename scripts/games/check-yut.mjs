// 윷놀이 검증: 윷 판정·길·잡기·업기·빽도·컴퓨터·오늘의 윷·가족 판 저장. 실행: node scripts/games/check-yut.mjs [quick]
// 페이지에 쓴 숫자(윷이 나올 확률, 컴퓨터가 이길 확률, 한 판 길이)도 여기서 계산해 보여 줘요(씨앗 고정이라 다시 돌려도 같아요).
// quick을 붙이면 판을 적게 돌려서 빨리 끝나요(숫자를 페이지에 옮겨 적을 때는 quick 없이).
import { readFileSync } from "node:fs";
import { BOT_LEVELS, pickMove } from "../../lib/games/yut/ai.js";
import { canThrow, choicesOf, DEFAULT_YUT_RULES, newYutPlay, spendThrow, throwYut } from "../../lib/games/yut/game.js";
import { SPOT_AT, lotOf } from "../../lib/games/yut/layout.js";
import { moveFrames, stickMotion, stickRest } from "../../lib/games/yut/motion.js";
import { keyOf, targetsOf, tapAt } from "../../lib/games/yut/picking.js";
import { answerFrom, giftsOn, isStuck, playPuzzle, startPuzzle } from "../../lib/games/yut/puzzle.js";
import { tapBoard, tapThrow, NO_PICK } from "../../lib/games/yut/puzzlePicking.js";
import { eventMs } from "../../lib/games/yut/timing.js";
import {
  addVsStreak,
  addVsWin,
  clearVsSaved,
  isVsLegend,
  isVsOpen,
  loadRecord,
  VS_LEVELS,
} from "../../lib/games/yut/record.js";
import { DEFAULT_OPTIONS, loadFamily, MINUTES, saveFamily, sticksFor } from "../../lib/games/yut/family.js";
import {
  allHome,
  BACK,
  CENTER_SPOT,
  HOME,
  homeCount,
  movePieces,
  movesFor,
  pathOf,
  ROUTES,
  SPOTS,
  spotOf,
  stepsLeft,
  throwChances,
  throwOf,
  tossSticks,
  WAITING,
  walk,
} from "../../lib/games/yut/yut.js";
import { addDays, levelOf, puzzleFor, PUZZLE_EPOCH } from "../../lib/games/daily.js";
import { seededRandom } from "../../lib/games/slide/slide.js";

const QUICK = process.argv.includes("quick");
let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "통과" : "실패"}  ${name}`);
  if (!ok) failed++;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`;
const NAMES = { [-1]: "빽도", 1: "도", 2: "개", 3: "걸", 4: "윷", 5: "모" };

/* ---------- 윷 판정 ---------- */
const sticks = (text) => [...text].map((c) => c === "배");
check(
  "배가 나온 개수만큼 도·개·걸·윷, 모두 등이면 모",
  same(["등배등등", "배배등등", "등배배배", "배배배배", "등등등등"].map((s) => throwOf(sticks(s), true)), [1, 2, 3, 4, 5]),
);
check("표시된 가락 하나만 배면 빽도, 빽도 없는 판이면 도", throwOf(sticks("배등등등"), true) === BACK && throwOf(sticks("배등등등"), false) === 1);
for (const back of [true, false]) {
  const counted = new Map();
  for (let bits = 0; bits < 16; bits++) {
    const shape = [0, 1, 2, 3].map((i) => !!(bits & (1 << i)));
    const chance = shape.reduce((p, flat) => p * (flat ? 0.54 : 0.46), 1);
    const result = throwOf(shape, back);
    counted.set(result, (counted.get(result) ?? 0) + chance);
  }
  const chances = throwChances(back);
  check(
    `확률표가 모양 16가지를 모두 센 값과 같음(빽도 ${back ? "있음" : "없음"})`,
    chances.every(({ result, chance }) => Math.abs((counted.get(result) ?? 0) - chance) < 1e-10) &&
      Math.abs(chances.reduce((sum, c) => sum + c.chance, 0) - 1) < 1e-10,
  );
}
console.log("\n[윷이 나올 확률] (배가 나올 확률 54%)");
for (const back of [true, false]) {
  const list = throwChances(back).filter((c) => c.chance > 0);
  console.log(`  빽도 ${back ? "있음" : "없음"}: ${list.map((c) => `${NAMES[c.result]} ${pct(c.chance)}`).join(" · ")}`);
  const again = list.filter((c) => c.result >= 4).reduce((sum, c) => sum + c.chance, 0);
  const steps = list.reduce((sum, c) => sum + c.result * c.chance, 0);
  console.log(`    한 번 더(윷·모) ${pct(again)} · 한 번 던져 평균 ${steps.toFixed(2)}칸`);
}
console.log("");

/* ---------- 윷판의 길 ---------- */
const after = (...results) => results.reduce((place, t) => walk(place, t), WAITING);
const spotAfter = (...results) => spotOf(after(...results));
check("자리 29개, 모든 길은 참먹이에서 나가 참먹이로", new Set(ROUTES.flat()).size === SPOTS && ROUTES.every((r) => r[0] === 0 && r.at(-1) === 0));
check("첫 윷으로 1~5번 자리", same([1, 2, 3, 4, 5].map((t) => spotAfter(t)), [1, 2, 3, 4, 5]));
check("첫 모서리에 딱 서면 지름길, 지나치면 둘레", spotAfter(5, 1) === 20 && spotAfter(4, 2) === 6);
check("둘째 모서리에 딱 서면 지름길, 지나치면 둘레", spotAfter(4, 2, 4, 2) === 26 && spotAfter(4, 2, 5) === 11);
check(
  "가운데에 딱 서면 도착 쪽, 지나치면 맞은편 모서리 쪽",
  spotAfter(5, 3) === CENTER_SPOT && spotAfter(5, 3, 1) === 27 && spotAfter(5, 4) === 23 && spotAfter(5, 5, 2) === 16,
);
check("길이: 둘레 20칸 · 첫 모서리+가운데 11칸 · 둘째 모서리 16칸", same(ROUTES.map((r) => r.length - 1), [20, 16, 11, 16]));
check("도착 자리에 딱 서면 아직, 한 칸이라도 더 가면 도착", spotOf(after(5, 3, 3)) === 0 && [1, 2, 3, 4, 5].every((t) => walk(after(5, 3, 3), t) === HOME));
check("도착한 말은 못 움직임", walk(HOME, 3) === null && walk(HOME, BACK) === null);
check("빽도: 온 길로 한 칸, 판에 없는 말은 못 씀", spotAfter(3, BACK) === 2 && spotAfter(5, 3, BACK) === 21 && spotAfter(4, 2, 4, 3, BACK) === 26 && walk(WAITING, BACK) === null);
check("도에서 빽도면 도착 자리, 다음에 앞으로 가는 윷이면 도착", spotAfter(1, BACK) === 0 && walk(after(1, BACK), 1) === HOME);
{
  const places = [WAITING];
  let bad = 0;
  for (const place of places) {
    for (const t of [-1, 1, 2, 3, 4, 5]) {
      const to = walk(place, t);
      const path = pathOf(place, t);
      if (to === null ? path.length !== 0 : path.at(-1) !== (to === HOME ? HOME : spotOf(to))) bad++;
      if (to !== null && to !== HOME && !places.includes(to)) places.push(to);
    }
  }
  check(`어디서 어느 윷을 써도 지나가는 길의 끝이 멈출 자리(자리 상태 ${places.length}가지)`, bad === 0 && new Set(places.map(spotOf).filter((s) => s !== null)).size === SPOTS);
}

/* ---------- 업기·잡기 ---------- */
const W = WAITING;
{
  const joined = movePieces([[2, W, W, W], [W]], 0, W, 2);
  const together = movePieces(joined.sides, 0, 2, 4);
  check("내 말이 있는 자리에 멈추면 업고 함께 감", joined.joined === 1 && same(together.sides[0], [6, 6, W, W]) && together.carried === 2);
  const caught = movePieces([[W, W], [3, 3, W]], 0, W, 3);
  check("상대 말이 있으면 잡아서 처음으로(업은 말은 모두)", same(caught.caught, { side: 1, count: 2 }) && same(caught.sides[1], [W, W, W]));
  check("지나가기만 하면 안 잡음", movePieces([[W], [3]], 0, W, 4).caught === null);
  check("빽도로도 잡음", same(movePieces([[4], [3]], 0, 4, BACK).caught, { side: 1, count: 1 }));
  check("업은 말은 함께 도착", same(movePieces([[after(5, 3), after(5, 3), W], [W]], 0, after(5, 3), 5).sides[0], [HOME, HOME, W]));
  check("없는 말·도착한 말은 못 움직임", movePieces([[W], [W]], 0, 7, 2) === null && movePieces([[HOME], [W]], 0, HOME, 2) === null);
  check("고를 수 있는 말: 업은 무리와 기다리는 말은 하나로", movesFor([4, 4, W, W, HOME], 1).length === 2);
}

/* ---------- 한 판의 흐름 ---------- */
{
  const yut = sticksFor(4);
  const gae = sticksFor(2);
  let p = newYutPlay(2, DEFAULT_YUT_RULES);
  p = throwYut(p, yut);
  check("윷이 나오면 한 번 더, 아직 못 움직임", canThrow(p) && choicesOf(p).length === 0 && p.turn === 0);
  p = throwYut(p, gae);
  check("다 던지면 모인 윷을 씀", !canThrow(p) && same(p.tray, [4, 2]) && choicesOf(p).length === 2);
  p = spendThrow(p, 4, W);
  p = spendThrow(p, 2, 4);
  check("모두 쓰면 다음 편 차례", p.turn === 1 && p.throws === 1 && same(p.tray, []) && same(p.sides[0], [6, W, W, W]));
  let q = throwYut({ ...newYutPlay(2, DEFAULT_YUT_RULES), sides: [[W, W, W, W], [2, W, W, W]] }, gae);
  q = spendThrow(q, 2, W);
  check("잡으면 한 번 더 던짐", q.turn === 0 && canThrow(q) && same(q.sides[1], [W, W, W, W]));
  const back = throwYut(newYutPlay(2, DEFAULT_YUT_RULES), sticksFor(BACK));
  check("쓸 말이 없는 빽도는 버리고 다음 편으로", back.turn === 1 && same(back.last.wasted, [BACK]));
  check("던질 때가 아니면 못 던지고, 없는 윷은 못 씀", throwYut(throwYut(newYutPlay(2, DEFAULT_YUT_RULES), gae), gae) === null && spendThrow(throwYut(newYutPlay(2, DEFAULT_YUT_RULES), gae), 3, W) === null);
  check("결과 버튼으로 넣은 모양이 그 결과로 읽힘(빽도 포함)", [-1, 1, 2, 3, 4, 5].every((t) => throwOf(sticksFor(t), true) === t) && [1, 2, 3, 4, 5].every((t) => throwOf(sticksFor(t), false) === t));
}

/* ---------- 말 고르기(손가락이 닿은 곳) ---------- */
{
  const p = { ...newYutPlay(2, DEFAULT_YUT_RULES), sides: [[3, 12, W, W], [105, W, W, W]], throws: 0, tray: [2, 3] };
  const targets = targetsOf(p);
  const onPiece = tapAt(p, 0, targets, null, SPOT_AT[3]);
  check("말을 누르면 고름", onPiece.pick === 3);
  const go = tapAt(p, 0, targets, 3, SPOT_AT[5]);
  check("갈 자리를 누르면 감(잡기)", go.go?.result === 2 && go.go?.kind === "catch");
  check("기다리는 말은 주기장 어디를 눌러도 고름", tapAt(p, 0, targets, null, [lotOf(0, 0, 2)[0] + 60, lotOf(0, 0, 2)[1] - 60]).pick === W);
  check("빈 곳을 누르면 고른 것이 풀림", tapAt(p, 0, targets, 3, [990, 20]).pick === null);
  check("반짝일 말의 이름표", keyOf(p, 12) === "0-1" && keyOf(p, W) === "0-2");
}

/* ---------- 연출 ---------- */
{
  const before = [[2, W, W, W], [5, 5, W, W]];
  const event = { kind: "move", side: 0, result: 3, from: 2, to: walk(2, 3), carried: 1, joined: 0, caught: { side: 1, count: 2 }, wasted: [] };
  const moved = movePieces([[2, W, W, W], [105, 105, W, W]], 0, 2, 3);
  const frames = moveFrames([[2, W, W, W], [105, 105, W, W]], moved.sides, event, 0);
  const inOrder = [...frames.values()].every((list) => list.every((f, i) => i === 0 || f.at >= list[i - 1].at));
  check("움직인 말과 잡힌 말의 연출이 시간 순서대로, 끝나는 때 안에", frames.size === 3 && inOrder && [...frames.values()].every((list) => list.at(-1).at <= eventMs(event)));
  let ok = before.length === 2;
  for (let i = 0; i < 4; i++) {
    for (const [wasFlat, isFlat] of [[true, false], [false, false], [true, true], [false, true]]) {
      const m = stickMotion(i, stickRest(1, i), stickRest(2, i), wasFlat, isFlat);
      if (m.flat.value.at(-1) !== (isFlat ? 1 : 0) || m.flat.value[0] !== (wasFlat ? 1 : 0)) ok = false;
    }
  }
  check("윷가락은 나온 면으로 끝남", ok);
}

/* ---------- 컴퓨터 ---------- */
const TOP = BOT_LEVELS;
const still = () => 0;
const withSides = (mine, theirs, tray, rules = DEFAULT_YUT_RULES) => ({ ...newYutPlay(2, rules), sides: [mine, theirs], throws: 0, tray });
check("단계 수가 기록과 같음", BOT_LEVELS === VS_LEVELS);
check("가장 센 컴퓨터: 멀리 온 상대 말은 잡음", same(pickMove(withSides([2, 12, W, W], [105, W, W, W], [3]), TOP, still), { result: 3, from: 2 }));
check("가장 센 컴퓨터: 마지막 말이 도착할 수 있으면 도착", same(pickMove(withSides([19, HOME, HOME, HOME], [8, W, W, W], [2]), TOP, still), { result: 2, from: 19 }));
check("가장 센 컴퓨터: 업을 수 있으면 업음", same(pickMove(withSides([3, 12, W, W], [W, W, W, W], [3]), TOP, still), { result: 3, from: W }));
check("가장 센 컴퓨터: 쓰는 순서까지 따짐", same(pickMove(withSides([3, HOME, HOME, HOME], [W, W, W, W], [3, 2]), TOP, still), { result: 2, from: 3 }));
{
  const many = withSides([3, 12, 105, W], [8, 16, 208, W], [5, 4, 5, 4, 5, 4, 3, 2, 1, -1]);
  const began = performance.now();
  const move = pickMove(many, TOP, still);
  check("윷이 아주 많이 모여도 1초 안에 고름", move !== null && performance.now() - began < 1000);
}

const computer = (level) => (play, random) => pickMove(play, level, random);
/** 처음 하는 사람 흉내: 잡을 수 있으면 잡고, 업을 수 있으면 업고, 도착할 수 있으면 도착하고, 아니면 아무거나 */
const beginner = (play, random) =>
  choicesOf(play)
    .map((choice) => {
      const { caught, joined } = movePieces(play.sides, play.turn, choice.from, choice.result);
      return { ...choice, score: (caught ? 3 : 0) + (joined ? 2 : 0) + (choice.to === HOME ? 1 : 0) + random() };
    })
    .reduce((best, choice) => (choice.score > best.score ? choice : best));

/** 끝까지 한 판. 규칙에 어긋나는 수가 나오면 멈춰요 */
function playOut(players, rules, first, random) {
  let play = newYutPlay(players.length, rules, first);
  let turns = 1;
  let throws = 0;
  let ms = 0;
  for (let i = 0; i < 5000 && play.winner === null; i++) {
    const throwing = canThrow(play);
    const move = throwing ? null : players[play.turn](play, random);
    const next = throwing ? throwYut(play, tossSticks(random)) : move && spendThrow(play, move.result, move.from);
    if (!next) throw new Error(`규칙에 어긋난 수: ${JSON.stringify({ play, move })}`);
    if (throwing) throws++;
    if (next.turn !== play.turn) turns++;
    // 화면에서 걸리는 시간: 연출 + 누르기까지 1초(말 고르기는 1.5초)로 어림해요
    ms += eventMs(next.last) + (throwing ? 1000 : 1500);
    play = next;
  }
  return { play, turns, throws, ms };
}
{
  let ok = true;
  for (let level = 1; level <= BOT_LEVELS; level++) {
    for (const sides of [2, 3, 4]) {
      const rules = { pieces: 2 + (level % 3), back: (level + sides) % 2 === 0 };
      if (playOut(Array(sides).fill(computer(level)), rules, 0, seededRandom(level * 10 + sides)).play.winner === null) ok = false;
    }
  }
  check("편 수·말 수·빽도가 어떻든 규칙에 맞게 끝까지", ok);
}

const GAMES = QUICK ? 200 : 2000;
console.log(`\n[컴퓨터와 대결] 내가 먼저 던져요. 잡기·업기만 챙기는 초보와 가장 센 컴퓨터(10단계)처럼 두는 사람이 이길 확률 (단계마다 ${GAMES}판)`);
const rates = [];
for (let level = 1; level <= BOT_LEVELS; level++) {
  const row = [beginner, computer(TOP)].map((me, k) => {
    const random = seededRandom(level * 100 + k);
    let wins = 0;
    let stars = 0;
    for (let i = 0; i < GAMES; i++) {
      const { play } = playOut([me, computer(level)], DEFAULT_YUT_RULES, 0, random);
      if (play.winner !== 0) continue;
      wins++;
      if (homeCount(play.sides[1]) === 0) stars++;
    }
    return { win: wins / GAMES, star: wins ? stars / wins : 0 };
  });
  rates.push(row);
  console.log(`  ${String(level).padStart(2)}단계: 초보 ${pct(row[0].win)} (이긴 판 가운데 ★ ${pct(row[0].star)}) · 잘 두는 사람 ${pct(row[1].win)} (★ ${pct(row[1].star)})`);
}
const spread = QUICK ? 0.12 : 0.03;
check("단계가 오를수록 이기기 어려움(초보)", rates.every((r, i) => i === 0 || r[0].win < rates[i - 1][0].win + spread) && rates[9][0].win < rates[0][0].win - 0.3);

{
  const random = seededRandom(77);
  let first = 0;
  const n = QUICK ? 300 : 4000;
  for (let i = 0; i < n; i++) if (playOut([computer(TOP), computer(TOP)], DEFAULT_YUT_RULES, 0, random).play.winner === 0) first++;
  console.log(`\n[먼저 던지는 쪽이 이길 확률] 실력이 같을 때 ${pct(first / n)} (${n}판)`);
}

console.log("\n[한 판의 길이] 편마다 두는 실력이 보통(5단계)일 때, 화면에서 걸리는 시간 어림");
const offMinutes = [];
for (const sides of [2, 3, 4]) {
  const row = [4, 3, 2].map((pieces) => {
    const random = seededRandom(sides * 10 + pieces);
    const n = QUICK ? 40 : 300;
    let ms = 0;
    let turns = 0;
    let throws = 0;
    for (let i = 0; i < n; i++) {
      const r = playOut(Array(sides).fill(computer(5)), { pieces, back: true }, 0, random);
      ms += r.ms;
      turns += r.turns;
      throws += r.throws;
    }
    // 가족끼리 화면에 보여 주는 "약 몇 분"과 맞는지(quick은 판이 적어 흔들리니 1분 반까지 봐줘요)
    const minutes = ms / n / 60000;
    if (Math.abs(minutes - MINUTES[sides][pieces]) > (QUICK ? 1.5 : 0.6)) offMinutes.push(`${sides}편 말 ${pieces}개 ${minutes.toFixed(1)}분`);
    return `말 ${pieces}개: 약 ${minutes.toFixed(1)}분 · 차례 ${(turns / n).toFixed(0)}번 · 던지기 ${(throws / n).toFixed(0)}번`;
  });
  console.log(`  ${sides}편 — ${row.join(" / ")}`);
}
check(`가족끼리 화면에 적은 한 판 시간이 맞음${offMinutes.length ? ` — 어긋남: ${offMinutes.join(", ")}` : ""}`, offMinutes.length === 0);

/* ---------- 오늘의 윷 ---------- */
console.log("\n[오늘의 윷]");
const bank = JSON.parse(readFileSync(new URL("../../public/games/puzzles/yut.json", import.meta.url), "utf8"));
{
  const play = startPuzzle("w,27/22:1,5:b/1344b");
  check("문제 글자를 판으로: 대기·지름길 자리·덤·빽도", same(play.sides, [[W, 209], [208, 105]]) && same(play.tray, [1, 3, 4, 4, BACK]) && same(giftsOn(play), [{ place: 208, gift: 1 }, { place: 105, gift: BACK }]));
  const got = playPuzzle(startPuzzle("9,w/12:4,3:1/35"), { result: 3, from: 9 });
  check("상대를 잡으면 달려 있던 윷을 받고 그 말은 사라짐", same(got.tray, [5, 4]) && same(got.sides[1], [W, 3]) && got.throws === 0);
  check("쓸 윷이 없으면 막힌 것", isStuck({ ...startPuzzle("28,w/5:2/1b"), tray: [] }) && !isStuck(startPuzzle("28,w/5:2/1b")));
  const shape = { easy: { pieces: 2, throws: 3, rivals: [1] }, medium: { pieces: 2, throws: 4, rivals: [1, 2] }, hard: { pieces: 3, throws: 5, rivals: [2, 3] } };
  for (const [level, { pieces, throws, rivals }] of Object.entries(shape)) {
    const list = bank[level];
    const bad = list.filter((text) => {
      const start = startPuzzle(text);
      const path = answerFrom(start);
      const done = path?.reduce((p, move) => playPuzzle(p, move), start);
      return !(start.sides[0].length === pieces && start.tray.length === throws && rivals.includes(start.gifts.length) && done && allHome(done.sides[0]) && done.winner === 0 && done.tray.length === 0);
    });
    check(`${level} ${list.length}문제: 모두 풀리고, 덤까지 윷을 다 써야 풀림(내 말 ${pieces}개·윷 ${throws}개), 겹치는 문제 없음`, bad.length === 0 && new Set(list).size === list.length);
  }
  // 말 → 윷, 윷 → 말 어느 쪽부터 골라도 같은 수
  const s = startPuzzle("9,w/12:4,3:1/35");
  const all = choicesOf(s).map(({ result, from, to }) => ({ result, from, spot: to === HOME ? 0 : spotOf(to), at: SPOT_AT[to === HOME ? 0 : spotOf(to)], kind: "go" }));
  const first = tapBoard(s, all, NO_PICK, SPOT_AT[9]);
  const byThrow = tapThrow(all, NO_PICK, 3);
  check("말부터 골라도, 윷부터 골라도 움직임", same(tapThrow(all, first.pick, 3), { go: { result: 3, from: 9 } }) && same(tapBoard(s, all, byThrow.pick, SPOT_AT[9]), { go: { result: 3, from: 9 } }));

  // 날짜: 처음부터 3년 동안 문제가 비지 않고, 같은 난이도에서 한 바퀴 돌 때까지 겹치지 않아요
  const days = Array.from({ length: 365 * 3 }, (_, i) => addDays(PUZZLE_EPOCH, i));
  const daily = days.map((d) => ({ d, level: levelOf(d), text: puzzleFor(bank, d).text }));
  check("날마다 문제가 있음", daily.every((x) => typeof x.text === "string" && bank[x.level].includes(x.text)));
  const from = daily.filter((x) => x.d >= "2026-12-27");
  const firstRepeat = (() => {
    const seen = new Set();
    for (const x of from) {
      if (seen.has(x.text)) return x.d;
      seen.add(x.text);
    }
    return "없음(3년 안)";
  })();
  console.log(`  2026-12-27부터 셌을 때 처음으로 다시 나오는 날: ${firstRepeat}`);
  console.log(`  문제 수: 보통 ${bank.medium.length} · 어려움 ${bank.hard.length} · 쉬움 ${bank.easy.length}(예전 날짜에만)`);
  // 문제나 요일 표를 바꾸면 지난 문제와 푼 기록이 어긋나요. 이 값이 바뀌면 되돌릴 것
  const PINNED = {
    "2026-10-01": "w,17/1:5,6:1/1345",
    "2026-11-03": "15,24/19:1/135",
    "2026-12-27": "6,9,w/2:4,14:5,17:1/b2245",
    "2026-12-28": "w,20/1:5,12:4/b125",
    "2027-01-15": "6,w,w/28:4,5:4,10:5/b1234",
    "2027-02-07": "2,w,25/3:3,17:3,7:3/34445",
    "2027-02-08": "2,25/5:4,22:b/b124",
  };
  check("날짜마다 나오는 문제가 바뀌지 않음", Object.entries(PINNED).every(([d, text]) => puzzleFor(bank, d).text === text));
}

/* ---------- 저장(대결 기록·가족 판) ---------- */
{
  const store = new Map();
  globalThis.window = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) } };
  check("처음엔 1단계만 열림", isVsOpen(loadRecord(), 1) && !isVsOpen(loadRecord(), 2) && !isVsLegend(loadRecord()));
  check("이기면 다음 단계가 열리고 ★은 한 번만 새로 얻음", addVsWin(1, true).newStar === true && addVsWin(1, true).newStar === false && isVsOpen(loadRecord(), 2) && same(loadRecord().stars, [1]));
  for (let n = 2; n < VS_LEVELS; n++) addVsWin(n, false);
  check("10단계를 이기면 전설(처음 한 번만 알림)", addVsWin(VS_LEVELS, false).newLegend === true && addVsWin(VS_LEVELS, false).newLegend === false && isVsLegend(loadRecord()));
  check("무한 연승 최고·이어 하기", addVsStreak(3).newBest === true && addVsStreak(2).newBest === false && same([loadRecord().vsStreakBest, loadRecord().vsStreakSaved], [3, 2]));
  clearVsSaved();
  check("판을 시작하면 이어 할 연승을 비움", loadRecord().vsStreakSaved === 0 && loadRecord().vsStreakBest === 3);
  store.set("jmb-yut-v1", JSON.stringify({ vsCleared: 99, stars: ["x", 3, 3, 40], vsStreakBest: -2 }));
  check("망가진 기록은 버림", same(loadRecord(), { vsCleared: 10, stars: [3], vsStreakBest: 0, vsStreakSaved: 0 }));

  check("가족 판: 처음엔 기본 설정", same(loadFamily(), { options: DEFAULT_OPTIONS, game: null }));
  const options = { have: "none", sides: 3, pieces: 3, back: false };
  let ok = true;
  const random = seededRandom(5);
  let play = newYutPlay(3, { pieces: 3, back: false });
  for (let i = 0; i < 400 && play.winner === null; i++) {
    const next = canThrow(play) ? throwYut(play, tossSticks(random)) : spendThrow(play, ...Object.values(pickMove(play, 5, random)));
    play = next;
    if (play.winner !== null) break;
    saveFamily(options, { play, wins: [1, 0, 2] });
    const back = loadFamily();
    if (!back.game || !same(back.game.play.sides, play.sides) || back.game.play.turn !== play.turn || !same(back.game.play.tray, play.tray) || back.game.play.throws !== play.throws || !same(back.game.wins, [1, 0, 2])) ok = false;
  }
  check("가족 판: 던지거나 옮길 때마다 저장하고 그대로 이어짐", ok && play.winner !== null);
  saveFamily(options, null);
  check("가족 판: 끝나면 설정만 남음", same(loadFamily(), { options, game: null }));
  store.set("jmb-yut-family-v1", JSON.stringify({ options: { sides: 9, have: "x" }, game: { play: { sides: [[1]] }, wins: [] } }));
  check("가족 판: 망가진 값은 버림", same(loadFamily(), { options: DEFAULT_OPTIONS, game: null }));
  delete globalThis.window;
}

/* ---------- 남은 칸 ---------- */
check("남은 칸: 기다리는 말 21, 도착한 말 0", stepsLeft(W) === 21 && stepsLeft(HOME) === 0);

console.log(failed ? `\n실패 ${failed}개` : "\n모두 통과");
process.exit(failed ? 1 : 0);
