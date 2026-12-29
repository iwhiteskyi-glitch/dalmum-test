// 층층 짝꿍 검증: 쌓는 모양·열린 타일·판 만들기·힌트·섞기·파워·오늘의 판. 실행: node scripts/games/check-stack.mjs
// 페이지에 쓴 숫자(타일 수·층 수, 아무 짝이나 뺐을 때 끝까지 풀리는 비율)도 여기서 계산해 보여 줘요.
import {
  breakPair,
  EMPTY,
  endlessSpec,
  isCleared,
  isOpen,
  isStuck,
  isUncovered,
  LEVELS,
  makeBoard,
  openPairs,
  removePair,
  reshuffle,
  SHAPES,
  shapeSpots,
  solve,
  tileRangeOf,
  tilesLeft,
} from "../../lib/games/stack/stack.js";
import { findWay, powerPartner } from "../../lib/games/stack/solver.js";
import { breakWithPower, newPlay, shufflePlay, takeHint, takePair } from "../../lib/games/stack/play.js";
import { DAILY_SPECS, dailyShuffleRandom, dailyStackBoard, STAGE_COUNT, starsFor } from "../../lib/games/stack/record.js";
import { STAGE_COUNT as LINK_STAGES } from "../../lib/games/link/record.js";
import { PICTURE_NAMES } from "../../lib/games/link/pictures.js";
import { TILE_PICTURES } from "../../lib/games/link/link.js";
import { seededRandom } from "../../lib/games/slide/slide.js";
import { levelOf, PUZZLE_EPOCH } from "../../lib/games/daily.js";

let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "통과" : "실패"}  ${name}`);
  if (!ok) failed++;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const countsOf = (cells) => {
  const counts = new Map();
  for (const v of cells) if (v !== EMPTY) counts.set(v, (counts.get(v) || 0) + 1);
  return counts;
};
/** 느린 컴퓨터에서도 결과가 같게 시간 한도 없이 찾아요 */
const SURE = { limitMs: Infinity };
const layersOf = (spots) => Math.max(...spots.map((s) => s.z)) + 1;

/* ---------- 쌓는 모양 ---------- */
{
  let ok = true;
  for (const shape of Object.keys(SHAPES))
    for (let layers = 1; layers <= 6; layers++) {
      const spots = shapeSpots(shape, layers);
      if (spots.length % 2) ok = false;
      for (const s of spots) {
        if (s.x < 0 || s.x + 2 > 16) ok = false;
        const below = spots.filter((t) => t.z === s.z - 1 && Math.abs(t.x - s.x) < 2 && Math.abs(t.y - s.y) < 2);
        if (s.z > 0 && below.length !== 4) ok = false;
      }
      // 화면은 뒤에 있는 타일이 위에 그려지게 이 순서를 그대로 써요
      if (spots.some((s, i) => i && s.z < spots[i - 1].z)) ok = false;
    }
  check(`모양 ${Object.keys(SHAPES).length}가지: 짝수 장·가로 8칸 안·윗층은 아래 네 장이 받침·아래층부터 놓임`, ok);
  check("그림 이름은 36가지, 순서는 그림 목록과 같은 수", PICTURE_NAMES.length === TILE_PICTURES.length);
  check("단계 수는 짝꿍 잇기와 같음(기록 계산을 함께 써요)", STAGE_COUNT === LINK_STAGES && STAGE_COUNT === 10);
}

/* ---------- 열린 타일·파워 ---------- */
{
  // 한 줄에 세 장(가운데는 양옆이 막힘), 오른쪽 끝 위에 한 장 더
  const row = [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 4, y: 0, z: 0 },
    { x: 4, y: 0, z: 1 },
  ];
  const b = { shape: "star", spots: row, cells: [1, 2, 1, 2] };
  check("한쪽 옆이 비면 열림, 양옆이 막히거나 위에 있으면 닫힘", same([0, 1, 2, 3].map((i) => isOpen(b, i)), [true, false, false, true]));
  check("옆만 막힌 타일과 위에 얹힌 타일을 구분(안내 글)", isUncovered(b, 1) && !isUncovered(b, 2));
  check("닫힌 타일은 못 빼고, 뺄 짝이 없으면 막힘", removePair(b, 0, 2) === null && removePair(b, 1, 3) === null && isStuck(b));
  check("파워는 위·양옆 상관없이 깨고, 못 빼던 짝부터", powerPartner(b, 1) === 3 && powerPartner(b, 2) === 0);
  check("막힌 걸 깨면 아래가 열림", removePair(breakPair(b, 1, 3), 0, 2) !== null);
  const under = breakPair(b, 0, 2);
  check("밑이 빠져도 윗층 타일은 그대로 남고 뺄 수 있음", same(under.cells, [EMPTY, 2, EMPTY, 2]) && isOpen(under, 3));
  const two = { shape: "star", spots: row.slice(0, 2), cells: [1, 1] };
  check("같은 타일·다른 그림·빈자리는 못 뺌", removePair(two, 0, 0) === null && removePair({ ...two, cells: [1, 2] }, 0, 1) === null && removePair(removePair(two, 0, 1), 0, 1) === null);
  check("다 빼면 막힘이 아니라 성공", takePair(newPlay(two), 0, 1).stuck === false && isCleared(removePair(two, 0, 1)));
  const flat = { shape: "star", spots: [row[2], row[3]], cells: [5, 5] };
  check("위아래로 겹친 마지막 두 장은 안 풀림", solve(flat) === "no" && isStuck(flat));
}

/* ---------- 단계 판: 그림 장 수·끝까지 풀림 ---------- */
const stats = [];
for (const [i, spec] of LEVELS.entries()) {
  const [min, max] = tileRangeOf(spec);
  let fair = 0;
  let hinted = 0;
  const N = 12;
  for (let k = 0; k < N; k++) {
    const board = makeBoard(spec, seededRandom(1000 + i * 100 + k));
    const counts = [...countsOf(board.cells).values()];
    const n = board.cells.length;
    if (board.cells.every((v) => v !== EMPTY && v < TILE_PICTURES.length) && counts.every((c) => c === 2 || c === 4) && n >= min && n <= max) fair++;
    // 힌트만 따라가면 끝까지 풀려요
    let now = board;
    while (!isCleared(now)) now = removePair(now, ...findWay(now, SURE));
    hinted++;
  }
  // 아무 짝이나 무작위로 빼면(섞기·파워 없이) 끝까지 풀리는 판이 얼마나 되는지, 막히면 몇 장이 남는지
  const M = 400;
  let through = 0;
  let left = 0;
  for (let k = 0; k < M; k++) {
    const random = seededRandom(50000 + i * 1000 + k);
    let b = makeBoard(spec, random);
    for (;;) {
      const pairs = openPairs(b);
      if (!pairs.length) break;
      b = removePair(b, ...pairs[Math.floor(random() * pairs.length)]);
    }
    if (isCleared(b)) through++;
    else left += tilesLeft(b);
  }
  const layers = spec.picks.map((p) => layersOf(shapeSpots(p.shape, p.layers)));
  stats.push({ n: i + 1, min, max, layers: [Math.min(...layers), Math.max(...layers)], seconds: spec.seconds, through: through / M, left: M - through ? left / (M - through) : 0 });
  check(`${i + 1}단계 ${min}~${max}장: 그림마다 2장이나 4장 ${fair}/${N}, 힌트만 따라가면 끝까지 풀림 ${hinted}/${N}`, fair === N && hinted === N);
}
check("단계가 오를수록 타일이 많아짐", stats.every((s, i) => !i || s.min > stats[i - 1].min));
{
  const ratio = (level) => {
    const counts = [...countsOf(makeBoard(LEVELS[level - 1], seededRandom(7)).cells).values()];
    return counts.filter((c) => c === 4).length / counts.length;
  };
  check("1단계는 같은 그림이 모두 2장, 10단계는 거의 4장", ratio(1) === 0 && ratio(10) > 0.8);
}
check("무한 도전은 5분에서 판마다 10초씩, 3분 아래로는 안 줄어요", endlessSpec(1).seconds === 300 && endlessSpec(2).seconds === 290 && endlessSpec(13).seconds === 180 && endlessSpec(50).seconds === 180);
check("★: 절반 넘게 남으면 3개, 4분의 1 넘게 2개", starsFor(80000, 180) === 3 && starsFor(100000, 180) === 2 && starsFor(170000, 180) === 1);

/* ---------- 힌트·섞기 ---------- */
{
  let found = 0;
  let good = 0;
  for (let seed = 1; seed <= 60 && found < 5; seed++) {
    const random = seededRandom(seed);
    let b = makeBoard(LEVELS[3], random);
    while (!isCleared(b) && solve(b) === "yes") {
      const pairs = openPairs(b);
      if (pairs.some(([x, y]) => solve(removePair(b, x, y)) === "no")) {
        found++;
        if (solve(removePair(b, ...findWay(b, SURE))) === "yes") good++;
        break;
      }
      b = removePair(b, ...pairs[Math.floor(random() * pairs.length)]);
    }
  }
  check(`빼면 갇히는 짝이 있을 때 힌트는 끝까지 풀리는 짝을 고름 ${good}/${found}`, found >= 3 && good === found);

  // 아무렇게나 몇 짝 빼다 만 판: 아주 오래 찾아보면 풀리는 판을 힌트가 놓치지 않는지
  let solvable = 0;
  let missed = 0;
  for (let k = 0; k < 80; k++) {
    const random = seededRandom(33000 + k);
    let b = makeBoard(LEVELS[6 + (k % 4)], random);
    for (let s = Math.floor(random() * b.cells.length * 0.35); s > 0; s--) {
      const pairs = openPairs(b);
      if (!pairs.length) break;
      b = removePair(b, ...pairs[Math.floor(random() * pairs.length)]);
    }
    if (isCleared(b) || !findWay(b, { tries: 20000, limitMs: Infinity })) continue;
    solvable++;
    if (!findWay(b, SURE)) missed++;
  }
  check(`빼다 만 큰 판에서 풀리는 판 ${solvable}개 중 놓친 것 ${missed}`, solvable > 30 && missed === 0);

  let play = newPlay(makeBoard(LEVELS[2], seededRandom(11)));
  for (let k = 0; k < 6; k++) play = takePair(play, ...openPairs(play.board)[0]).play;
  let ok = true;
  for (let k = 3; k > 0; k--) {
    const before = play;
    play = shufflePlay(play, seededRandom(k));
    if (play.shufflesLeft !== k - 1 || solve(play.board) !== "yes" || tilesLeft(play.board) !== tilesLeft(before.board)) ok = false;
    if (!same([...countsOf(play.board.cells)].sort(), [...countsOf(before.board.cells)].sort())) ok = false;
    play.ids.forEach((id, i) => {
      if (id === EMPTY ? play.board.cells[i] !== EMPTY : before.board.cells[before.ids.indexOf(id)] !== play.board.cells[i]) ok = false;
    });
  }
  check("섞기: 남은 그림 그대로·다시 끝까지 풀림·이름표가 타일을 따라감·3번까지", ok && shufflePlay(play, Math.random) === null);
  let h = newPlay(makeBoard(LEVELS[2], seededRandom(12)));
  for (let k = 3; k > 0; k--) h = takeHint(h).play;
  check("힌트는 3번까지", h.hintsLeft === 0 && takeHint(h) === null);

  // 네 장 가운데 엉뚱한 둘을 빼서 이미 갇힌 판(뺄 짝은 남아 있음): 섞기가 있으면 섞으라고, 없으면 아무 짝이나
  let trapped = null;
  for (let k = 0; k < 200 && !trapped; k++) {
    const random = seededRandom(4000 + k);
    let b = makeBoard(LEVELS[3], random);
    for (let s = 0; s < 14 && !trapped; s++) {
      const pairs = openPairs(b);
      if (!pairs.length) break;
      b = removePair(b, ...pairs[Math.floor(random() * pairs.length)]);
      if (openPairs(b).length && solve(b) === "no") trapped = b;
    }
  }
  const lost = newPlay(trapped);
  const told = takeHint(lost, SURE);
  const none = takeHint({ ...lost, shufflesLeft: 0 }, SURE);
  check("이미 갇힌 판의 힌트: 섞기가 있으면 섞으라고만(힌트 그대로), 없으면 뺄 수 있는 짝", told.pair === null && told.play.hintsLeft === 3 && none.play.hintsLeft === 2 && removePair(trapped, ...none.pair) !== null);

  // 마지막 두 장이 위아래로 겹쳐 갇혔을 때도 섞으면 풀려요
  const spots = shapeSpots("diamond", 2);
  const top = spots.findIndex((s) => s.z === 1);
  const below = spots.findIndex((s) => s.z === 0 && Math.abs(s.x - spots[top].x) < 2 && Math.abs(s.y - spots[top].y) < 2);
  const cells = spots.map((_, i) => (i === top || i === below ? 3 : EMPTY));
  const fixed = reshuffle({ shape: "diamond", spots, cells }, seededRandom(2)).board;
  check("갇힌 마지막 두 장도 섞으면 풀림", isStuck({ shape: "diamond", spots, cells }) && solve(fixed) === "yes" && tilesLeft(fixed) === 2);

  // 아무 짝이나 빼다 막힌 판을 섞으면 늘 다시 풀 수 있어요
  let stuck = 0;
  let healed = 0;
  for (let k = 0; k < 60; k++) {
    const random = seededRandom(900 + k);
    let b = makeBoard(LEVELS[9], random);
    for (let pairs = openPairs(b); pairs.length; pairs = openPairs(b)) b = removePair(b, ...pairs[Math.floor(random() * pairs.length)]);
    if (isCleared(b)) continue;
    stuck++;
    if (solve(reshuffle(b, random).board) === "yes") healed++;
  }
  check(`10단계에서 막힌 판 ${stuck}개를 섞으면 모두 다시 풀림 ${healed}/${stuck}`, stuck > 10 && healed === stuck);

  const p = newPlay(makeBoard(LEVELS[5], seededRandom(21)));
  const covered = p.board.cells.findIndex((_, i) => !isUncovered(p.board, i));
  const broken = breakWithPower(p, covered);
  check("파워로 깔린 타일도 같은 그림 하나와 함께 깨짐", tilesLeft(broken.play.board) === p.board.cells.length - 2 && broken.removed[0].picture === broken.removed[1].picture);
}

/* ---------- 앱과 같은 판(판 만들기가 앱과 달라지지 않았는지) ---------- */
{
  // 앱의 daily.test.ts가 지키는 세 날짜. 앱의 씨앗: 날짜 번호(10월 1일이 1) × 7919 + 404
  const number = (key) => (Date.parse(`${key}T00:00:00Z`) - Date.parse(`${PUZZLE_EPOCH}T00:00:00Z`)) / 86400000 + 1;
  const PINNED = [
    ["2026-10-27", { picks: LEVELS[1].picks, fours: 0.2 }, "tree", 50, "23,12,35,18,16,10,28,2,24,3,15,23"],
    ["2026-12-02", { picks: LEVELS[3].picks, fours: 0.5 }, "rocket", 66, "24,18,4,34,10,24,22,21,11,34,6,19"],
    ["2026-12-05", { picks: LEVELS[5].picks, fours: 0.7 }, "jet", 90, "29,31,31,10,32,10,31,19,30,9,24,15"],
  ];
  const ok = PINNED.filter(([key, spec, shape, count, head]) => {
    const b = makeBoard(spec, seededRandom(number(key) * 7919 + 404));
    return b.shape === shape && b.cells.length === count && b.cells.slice(0, 12).join(",") === head;
  }).length;
  check(`앱의 오늘의 퍼즐 세 날짜와 똑같은 판 ${ok}/3`, ok === 3);
}

/* ---------- 오늘의 판 ---------- */
{
  const day = (n) => new Date(Date.parse("2026-12-27T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  let ok = 0;
  let solvable = 0;
  const seen = new Set();
  const N = 200;
  for (let n = 0; n < N; n++) {
    const key = day(n);
    const a = dailyStackBoard(key);
    const [min, max] = tileRangeOf(DAILY_SPECS[levelOf(key)]);
    if (same(a, dailyStackBoard(key)) && a.cells.length >= min && a.cells.length <= max) ok++;
    if (solve(a) !== "no") solvable++;
    seen.add(JSON.stringify(a.cells));
  }
  check(`오늘의 판 ${N}일: 다시 만들어도 같음·크기 맞음 ${ok}/${N}, 못 푸는 판 없음 ${solvable}/${N}, 모두 다름 ${seen.size}`, ok === N && solvable === N && seen.size === N);
  const a = dailyShuffleRandom("2026-12-27");
  const b = dailyShuffleRandom("2026-12-27");
  check("오늘의 판은 섞는 순서도 같음", [1, 2, 3].every(() => a() === b()));
  // 공개한 뒤 지난 날짜의 판이 바뀌지 않게 지켜요
  const PINNED = [
    "2026-12-27 jet 90 13,4,14,34,33,12,6,14,4,21,3,20",
    "2026-12-28 house 70 11,18,21,26,27,15,11,28,27,28,26,16",
  ];
  const now = PINNED.map((pin) => {
    const key = pin.slice(0, 10);
    const b = dailyStackBoard(key);
    return `${key} ${b.shape} ${b.cells.length} ${b.cells.slice(0, 12).join(",")}`;
  });
  check(`오늘의 판 고정: 정해 둔 두 날짜가 그대로${same(now, PINNED) ? "" : `\n      ${now.join("\n      ")}`}`, same(now, PINNED));
}

console.log("\n단계별: 타일 수 · 층 · 제한 시간 · 아무 짝이나 빼면(섞기·파워 없이) 끝까지 풀리는 판 · 막히면 남는 타일");
for (const s of stats)
  console.log(`${String(s.n).padStart(2)}단계 ${s.min}~${s.max}장 ${s.layers[0]}~${s.layers[1]}층 ${s.seconds}초  ${(s.through * 100).toFixed(1)}%  평균 ${s.left.toFixed(1)}장`);
console.log(failed ? `\n실패 ${failed}개` : "\n모두 통과");
process.exit(failed ? 1 : 0);
