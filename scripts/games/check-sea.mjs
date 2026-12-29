// 바다 대결 검증: 배 놓기·쏘기·컴퓨터 10단계·판 진행·오늘의 바다·기록. 실행: node scripts/games/check-sea.mjs [quick]
// 페이지에 쓴 숫자(단계마다 몇 번 만에 찾는지, 이길 확률, 오늘의 바다 성공률, 요령)도 여기서 계산해 보여 줘요
// (씨앗 고정이라 다시 돌려도 같아요). quick을 붙이면 판을 적게 돌려서 빨리 끝나요(숫자를 옮겨 적을 때는 quick 없이).
// 숫자 계산은 오래 걸려서 묶음(NUMBERS)마다 따로 띄워 함께 돌려요. 한 묶음만 보려면 이름을 붙여요: check-sea.mjs daily
import { execFile } from "node:child_process";
import { chaseCells, chooseShot, hideFleet, lengthsLeft, LEVELS, likelyCells, shownBy } from "../../lib/games/sea/ai.js";
import { addDailyShot, dailyChances, dailyFleet, dailyStateOf, dailyStatus, loadDailyShots } from "../../lib/games/sea/daily.js";
import { BOT, botCell, ME, newGame, shoot, STAR_SHOTS } from "../../lib/games/sea/game.js";
import { cellAt, moveShip, sameShip, shipThrough, stepShip, turnShip } from "../../lib/games/sea/placing.js";
import { addVsStreak, addVsWin, clearVsSaved, isVsLegend, isVsOpen, loadRecord, VS_LEVELS } from "../../lib/games/sea/record.js";
import {
  around,
  canFire,
  canPlace,
  cellOf,
  CELLS,
  colOf,
  fire,
  FLEET,
  isAllSunk,
  marksOf,
  randomFleet,
  rowOf,
  SHIP_CELLS,
  shipCells,
  sunkShips,
} from "../../lib/games/sea/sea.js";
import { addDays, levelOf } from "../../lib/games/daily.js";
import { seededRandom } from "../../lib/games/slide/slide.js";

const QUICK = process.argv.includes("quick");
const began = Date.now();
let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "통과" : "실패"}  ${name}`);
  if (!ok) failed++;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (list) => [...list].sort((a, b) => a - b);
const pct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/* ---------- 숫자 ---------- */
// 사람 흉내 셋: 아무 데나 쏘다가 찾으면 그 둘레를 쫓는 사람(3단계 방식),
// 페이지의 요령대로 쏘는 사람(6단계: 띄엄띄엄 쏘고, 찾으면 줄의 양 끝을, 남은 배가 못 들어가는 자리는 빼고), 자리를 곰곰이 따지는 사람(10단계)
const PEOPLE = [
  ["아무 데나 쏘다가 쫓는 사람", 3],
  ["요령대로 쏘는 사람", 6],
  ["자리를 따지는 사람", 10],
];
/** 이 단계 방식으로 배를 다 찾는 데 쏜 횟수 */
const solve = (fleet, level, random) => {
  const shots = [];
  while (!isAllSunk(fleet, shots)) shots.push(chooseShot(marksOf(fleet, shots), level, random));
  return shots.length;
};
const VS_GAMES = QUICK ? 60 : 1000;
/** 단계마다 무작위로 놓인 배를 다 찾는 데 쏜 횟수들 */
const spentBy = (level) => {
  const random = seededRandom(level * 7919 + 13);
  return Array.from({ length: VS_GAMES }, () => solve(randomFleet(random), level, random));
};
/** 이길 확률: 두 사람의 횟수는 서로 영향을 주지 않아서 따로 재서 견줘요. 내가 먼저면 횟수가 같아도 이겨요 */
const winRate = (mine, theirs, first = true) => {
  const at = new Map();
  for (const n of theirs) at.set(n, (at.get(n) ?? 0) + 1);
  let win = 0;
  for (const m of mine) for (const [n, count] of at) if (first ? m <= n : m < n) win += count;
  return win / (mine.length * theirs.length);
};

/** 사람 흉내 하나가 컴퓨터 열 단계를 이길 확률. 컴퓨터가 배를 숨기는 솜씨(hide)가 같은 단계는 한 번만 재요 */
function versus(who) {
  const [name, style] = PEOPLE[who];
  const mineAt = new Map();
  for (const [i, { hide }] of LEVELS.entries()) {
    if (mineAt.has(hide)) continue;
    const random = seededRandom(style * 1009 + i * 31 + 7);
    mineAt.set(
      hide,
      Array.from({ length: VS_GAMES }, () => solve(hideFleet(i + 1, random), style, random)),
    );
  }
  const spent = LEVELS.map((_, i) => spentBy(i + 1));
  const rates = (first) => LEVELS.map(({ hide }, i) => winRate(mineAt.get(hide), spent[i], first));
  const mine = mineAt.get(0);
  console.log(
    `[컴퓨터를 이길 확률] ${name}, 늘 내가 먼저, ${VS_GAMES}판씩\n  ${rates(true)
      .map((r, i) => `${i + 1}단계 ${pct(r)}`)
      .join(" · ")}`,
  );
  console.log(
    `  평균 ${mean(mine).toFixed(1)}번 · ${STAR_SHOTS}번 안에 다 찾을 확률 ${pct(mine.filter((n) => n <= STAR_SHOTS).length / mine.length)} · 컴퓨터가 먼저라면 많아야 ${pct(Math.max(...rates(true).map((r, i) => r - rates(false)[i])), 1)}p 낮아져요`,
  );
}

const NUMBERS = {
  levels() {
    const avg = LEVELS.map((_, i) => mean(spentBy(i + 1)));
    console.log(`[단계마다 배 4척을 다 찾는 데 쏜 횟수] 무작위 배치 ${VS_GAMES}판씩\n  ${avg.map((a, i) => `${i + 1}단계 ${a.toFixed(1)}`).join(" · ")}`);
    check("단계가 오를수록 적게 쏨(두 단계씩 견줌)", avg[0] > 46 && avg[9] > 24.5 && avg[9] < 27 && avg.every((a, i) => i < 2 || a < avg[i - 2] - 0.3));
  },
  casual: () => versus(0),
  spaced: () => versus(1),
  careful: () => versus(2),
  daily() {
    const days = QUICK ? 28 : 364;
    const tries = 4;
    console.log(`[오늘의 바다 성공률] 2026-12-29부터 ${days}일, 날마다 ${tries}번씩`);
    for (const [name, style] of PEOPLE) {
      const random = seededRandom(style * 555 + 3);
      const won = { medium: [0, 0], hard: [0, 0] };
      for (let d = 0, date = "2026-12-29"; d < days; d++, date = addDays(date, 1)) {
        const box = won[levelOf(date)];
        for (let k = 0; k < tries; k++) {
          box[0] += solve(dailyFleet(date), style, random) <= dailyChances(date) ? 1 : 0;
          box[1]++;
        }
      }
      console.log(`  ${name}: 월~목(35번) ${pct(won.medium[0] / won.medium[1])} · 금~일(31번) ${pct(won.hard[0] / won.hard[1])}`);
    }
  },
  tips() {
    console.log("[요령에 쓴 숫자]");
    const random = seededRandom(20261229);
    /** 가장자리에서 몇 칸 안쪽인지(0 가장자리 ~ 3 한가운데) */
    const depth = (c) => Math.min(rowOf(c), 7 - rowOf(c), colOf(c), 7 - colOf(c));
    const corner = (c) => [0, 7].includes(rowOf(c)) && [0, 7].includes(colOf(c));
    for (const [name, hide, n] of [
      ["무작위로 놓을 때", randomFleet, QUICK ? 3000 : 60000],
      ["10단계 컴퓨터가 숨길 때", (r) => hideFleet(10, r), QUICK ? 1000 : 20000],
    ]) {
      const at = new Array(CELLS).fill(0);
      for (let k = 0; k < n; k++) hide(random).forEach((ship, i) => shipCells(ship, FLEET[i]).forEach((c) => at[c]++));
      const rate = (keep) => pct(mean(at.filter((_, c) => keep(c))) / n, 1);
      console.log(
        `  ${name} 그 칸에 배가 있을 확률(${n}번): 구석 ${rate(corner)} · 가장자리 ${rate((c) => !depth(c) && !corner(c))} · 둘째 줄 ${rate((c) => depth(c) === 1)} · 안쪽 ${rate((c) => depth(c) >= 2)} (모든 칸 평균 ${pct(SHIP_CELLS / CELLS, 1)})`,
      );
    }
    // 배를 어떻게 숨기면 오래 버티는지: 다 찾았을 때 드러나는 칸이 적은 배치(가장자리에 붙음)와 많은 배치(가운데)
    const m = QUICK ? 40 : 500;
    const byShown = Array.from({ length: m * 4 }, () => randomFleet(random)).sort((a, b) => shownBy(a) - shownBy(b));
    for (const [name, fleets] of [
      ["가장자리에 붙인 배치", byShown.slice(0, m)],
      ["가운데에 놓은 배치", byShown.slice(-m)],
    ]) {
      const r = seededRandom(99);
      console.log(
        `  10단계 컴퓨터가 ${name}를 다 찾는 데 평균 ${mean(fleets.map((f) => solve(f, 10, r))).toFixed(1)}번(${m}판, 드러나는 칸 평균 ${mean(fleets.map(shownBy)).toFixed(0)})`,
      );
    }
  },
};
const only = Object.keys(NUMBERS).find((name) => process.argv.includes(name));
if (only) {
  NUMBERS[only]();
  process.exit(failed ? 1 : 0);
}

const store = new Map();
globalThis.window = {
  localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
};

const h = (row, col) => ({ row, col, vertical: false });
const v = (row, col) => ({ row, col, vertical: true });
/** 예시: 4칸 배 첫째 줄 왼쪽, 3칸 배 왼쪽 가장자리 세로, 3칸 배 맨 아래 오른쪽, 2칸 배 가운데 세로 */
const FLEET_A = [h(0, 0), v(2, 0), h(7, 5), v(4, 4)];
/** 예시: 네 척 모두 왼쪽에 가로로(한 줄씩 띄워서) */
const ROWS = [h(0, 0), h(2, 0), h(4, 0), h(6, 0)];
const isValidFleet = (fleet) => fleet.length === FLEET.length && fleet.every((ship, i) => canPlace(fleet, i, ship));

/* ---------- 배 놓기 ---------- */
check(
  "배가 차지하는 칸, 바다 밖이면 null",
  same([shipCells(h(0, 0), 4), shipCells(v(0, 0), 3), shipCells(h(0, 6), 3), shipCells(v(6, 0), 3)], [[0, 1, 2, 3], [0, 8, 16], null, null]) &&
    SHIP_CELLS === 12,
);
check("칸 둘레: 구석 3칸, 가장자리 5칸, 가운데 8칸", same([around(0).length, around(3).length, around(27).length], [3, 5, 8]));
check(
  "겹치거나 옆·대각선으로 닿으면 못 놓고, 한 칸 띄우면 놓음(자기 자리는 됨)",
  isValidFleet(FLEET_A) &&
    same(
      [h(1, 0), h(0, 4), v(1, 4), h(0, 5), FLEET_A[3]].map((s) => canPlace(FLEET_A, 3, s)),
      [false, false, false, true, true],
    ),
);
{
  let ok = true;
  for (let seed = 1; seed <= 500; seed++) ok &&= isValidFleet(randomFleet(seededRandom(seed)));
  check("무작위 배치 500번 모두 규칙에 맞고, 같은 씨앗이면 같음", ok && same(randomFleet(seededRandom(7)), randomFleet(seededRandom(7))));
}

/* ---------- 배 옮기고 돌리기 ---------- */
check(
  "끌기: 잡은 칸이 손가락을 따라가고, 바다 밖으로는 안 나감",
  same([shipThrough(4, false, cellOf(3, 5), 1), shipThrough(4, false, cellOf(3, 0), 2), shipThrough(3, true, cellOf(7, 6), 0)], [h(3, 4), h(3, 0), v(5, 6)]),
);
check("누른 자리(0~1)가 어느 칸인지, 바다 밖이면 가장자리", same([cellAt(0, 0), cellAt(0.99, 0.01), cellAt(-3, 9), cellAt(0.5, 0.5)], [0, 7, 56, 36]));
{
  // 2칸 배(5·6째 줄 세로)는 그 자리에서 가로로
  const turned = turnShip(FLEET_A, 3, 0);
  check("돌리기: 누른 칸을 축으로", same(turned[3], h(4, 4)) && isValidFleet(turned));
  let ok = true;
  let nearest = true;
  let [none, all] = [0, 0];
  for (let seed = 1; seed <= 200; seed++) {
    const fleet = randomFleet(seededRandom(seed));
    for (let i = 0; i < FLEET.length; i++) {
      const vertical = !fleet[i].vertical;
      const spots = Array.from({ length: CELLS }, (_, c) => ({ row: rowOf(c), col: colOf(c), vertical })).filter((ship) => canPlace(fleet, i, ship));
      for (let grab = 0; grab < FLEET[i]; grab++) {
        const next = turnShip(fleet, i, grab);
        const pivot = shipCells(fleet[i], FLEET[i])[grab];
        /** 누른 칸에서 배까지 몇 칸인지(0이면 누른 칸을 지나요) */
        const near = (ship) =>
          Math.min(...shipCells(ship, FLEET[i]).map((c) => Math.max(Math.abs(rowOf(c) - rowOf(pivot)), Math.abs(colOf(c) - colOf(pivot)))));
        const best = Math.min(...spots.map(near));
        all++;
        none += !next;
        nearest &&= next ? near(next[i]) === best && best <= 2 : best > 2;
        if (next) ok &&= isValidFleet(next) && next[i].vertical === vertical && next.every((s, k) => k === i || s === fleet[k]);
      }
    }
  }
  check("돌린 뒤에도 규칙에 맞고 다른 배는 안 움직임", ok);
  check(`누른 칸에서 가장 가까운 자리로, 두 칸 안에 없을 때만 null(${all}번 가운데 ${none}번)`, nearest && none > 0 && none < all * 0.16);
}
{
  const right = stepShip(FLEET_A, 3, 0, 1);
  // 2칸 배를 위로: 바로 위 3칸은 비어 있어서 한 칸씩, 4칸 배 둘레(2째 줄)에서 멈춰요
  let up = FLEET_A;
  let steps = 0;
  for (let next = stepShip(up, 3, -1, 0); next; next = stepShip(up, 3, -1, 0)) [up, steps] = [next, steps + 1];
  // 3칸 배(왼쪽 세로)를 오른쪽으로: 2칸 배(4·5째 줄)가 막아서 그 너머로 건너뛰어요
  const hop = stepShip(moveShip(FLEET_A, 1, v(3, 2)), 1, 0, 1);
  check(
    "방향키: 한 칸씩, 막히면 건너뛰고, 갈 곳이 없으면 null",
    same(right[3], v(4, 5)) && same(up[3], v(0, 4)) === false && steps > 0 && isValidFleet(up) && same(hop[1], v(3, 6)),
  );
  check("같은 자리인지", sameShip(h(1, 2), h(1, 2)) && !sameShip(h(1, 2), v(1, 2)));
}

/* ---------- 쏘기 ---------- */
{
  const a = cellOf(4, 4);
  const b = cellOf(5, 4);
  check(
    "빈 바다 · 찾음 · 다 찾음",
    same(
      [fire(FLEET_A, [], cellOf(3, 3)), fire(FLEET_A, [], a), fire(FLEET_A, [a], b)],
      [
        { result: "miss", ship: null, allSunk: false },
        { result: "hit", ship: 3, allSunk: false },
        { result: "sunk", ship: 3, allSunk: false },
      ],
    ),
  );
  const marks = marksOf(FLEET_A, [a, b]);
  check(
    "배를 다 찾으면 둘레는 저절로 빈 바다이고, 거기는 못 쏨",
    marks[a] === "sunk" &&
      marks[cellOf(3, 3)] === "water" &&
      marks[cellOf(6, 5)] === "water" &&
      marks[cellOf(2, 2)] === "unknown" &&
      !canFire(FLEET_A, [a, b], cellOf(3, 3)) &&
      same(sunkShips(FLEET_A, [a, b]), [3]),
  );
  check("찾기만 한 배의 둘레는 아직 모름", marksOf(FLEET_A, [a])[cellOf(3, 4)] === "unknown");
  check(
    "이미 쏜 칸 · 바다 밖 · 이상한 값은 못 쏨",
    [5, -1, 64, 1.5, "3", null].every((c) => fire(FLEET_A, [5], c) === null),
  );
  const all = FLEET_A.flatMap((ship, i) => shipCells(ship, FLEET[i]));
  check(
    "마지막 칸을 찾으면 모두 찾음",
    !isAllSunk(FLEET_A, all.slice(0, -1)) && fire(FLEET_A, all.slice(0, -1), all.at(-1)).allSunk === true && isAllSunk(FLEET_A, all),
  );
}

/* ---------- 컴퓨터가 따지는 법 ---------- */
check(
  "한 칸 찾으면 옆 네 칸, 나란히 두 칸이면 그 줄의 양 끝을 쫓음",
  same(sorted(chaseCells(marksOf(ROWS, [17]))), [9, 16, 18, 25]) &&
    same(sorted(chaseCells(marksOf(ROWS, [1, 2]))), [0, 3]) &&
    chaseCells(marksOf(ROWS, [1, 2]), false).includes(9) &&
    same(chaseCells(marksOf(ROWS, [63])), []),
);
check("두 배를 동시에 찾다 말았어도 배마다 따로 쫓음", same(sorted(chaseCells(marksOf(ROWS, [1, 2, 33]))), [0, 3, 25, 32, 34, 41]));
check("다 찾은 배는 남은 배에서 뺌", same(lengthsLeft(marksOf(ROWS, [])), [4, 3, 3, 2]) && same(lengthsLeft(marksOf(ROWS, [16, 17, 18, 48, 49])), [4, 3]));
{
  // 2칸 배만 남기고 그 배의 왼쪽 칸을 맞힘. 위는 다 찾은 배의 둘레, 아래는 쏴 본 빈 바다라 오른쪽에만 있을 수 있어요
  const score = likelyCells(marksOf(ROWS, [0, 1, 2, 3, 16, 17, 18, 32, 33, 34, 56, 48]), seededRandom(3));
  check(
    "꼭 배가 있는 칸만 남기고 나머지는 0",
    same(
      score.map((n, c) => (n > 0 ? c : -1)).filter((c) => c >= 0),
      [49],
    ),
  );
}
{
  let ok = true;
  const shapes = new Set();
  const random = seededRandom(77);
  for (let level = 1; level <= VS_LEVELS; level++) for (let k = 0; k < 20; k++) ok &&= isValidFleet(hideFleet(level, random));
  for (let k = 0; k < 20; k++) shapes.add(JSON.stringify(hideFleet(10, random)));
  check("숨기기: 모든 단계에서 규칙에 맞고, 높은 단계도 늘 같은 자리는 아님", ok && shapes.size > 15 && LEVELS.length === VS_LEVELS);
}

/* ---------- 판 진행 ---------- */
{
  const random = seededRandom(5);
  let ok = true;
  let ended = 0;
  for (let g = 0; g < 60; g++) {
    let game = newGame(randomFleet(random), (g % 10) + 1, random);
    ok &&= game.turn === ME && shoot(game, BOT, 0) === null;
    for (let k = 0; k < 130 && game.winner === null; k++) {
      const side = game.turn;
      const cell = side === ME ? chooseShot(marksOf(game.fleets[BOT], game.shots[ME]), 5, random) : botCell(game, (g % 10) + 1, random);
      const next = shoot(game, side, cell);
      ok &&= next !== null && next.turn === 1 - side && next.last.side === side && next.last.cell === cell && shoot(next, side, cell) === null;
      game = next;
    }
    ended += game.winner !== null ? 1 : 0;
    ok &&= isAllSunk(game.fleets[1 - game.winner], game.shots[game.winner]) && !isAllSunk(game.fleets[game.winner], game.shots[1 - game.winner]);
    ok &&= shoot(game, game.turn, 0) === null && Math.abs(game.shots[ME].length - game.shots[BOT].length) <= 1;
  }
  check("번갈아 한 칸씩, 먼저 다 찾은 쪽이 이기고 끝난 판은 더 못 쏨(60판)", ok && ended === 60);
}

/* ---------- 오늘의 바다 ---------- */
// 앱의 오늘의 바다와 같은 배 자리(앱 daily.test.ts의 PINNED). 씨앗이나 randomFleet을 바꾸면 지난 날짜의 바다가 바뀌어요
const PINNED = {
  "2026-10-01": [h(6, 3), v(0, 3), v(2, 6), h(5, 0)],
  "2026-12-14": [v(2, 7), v(5, 2), v(4, 0), h(0, 5)],
  "2026-12-20": [v(1, 2), h(3, 4), h(7, 5), v(6, 2)],
};
check(
  "날짜마다 정해진 바다: 앱의 세 날짜와 같음",
  Object.entries(PINNED).every(([date, fleet]) => same(dailyFleet(date), fleet)),
);
check("월~목 35번, 금~일 31번", same(["2026-12-28", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"].map(dailyChances), [35, 35, 31, 31, 31]));
{
  let ok = true;
  const seen = new Set();
  for (let d = 0, date = "2026-12-29"; d < 400; d++, date = addDays(date, 1)) {
    ok &&= isValidFleet(dailyFleet(date));
    seen.add(JSON.stringify(dailyFleet(date)));
  }
  check("앞으로 400일의 바다가 모두 규칙에 맞고 서로 다름", ok && seen.size === 400);
}
{
  const DAY = "2026-12-29";
  const fleet = dailyFleet(DAY);
  const ships = fleet.flatMap((ship, i) => shipCells(ship, FLEET[i]));
  const water = Array.from({ length: CELLS }, (_, c) => c).filter((c) => !ships.includes(c));
  /** 아무 기록 없이 처음부터 차례로 쏘기 */
  const play = (date, cells) => {
    store.clear();
    return cells.reduce((shots, c) => addDailyShot(date, shots, c), []);
  };
  store.clear();
  check("처음에는 아직 안 한 날", same(dailyStateOf(DAY, loadDailyShots(DAY)), { kind: "new", used: 0 }));
  const two = play(DAY, [water[0], ships[0]]);
  check(
    "쏠 때마다 저장하고, 나갔다 와도 그대로",
    same(loadDailyShots(DAY), [water[0], ships[0]]) && same(dailyStateOf(DAY, two), { kind: "playing", used: 2 }),
  );
  check(
    "같은 칸 · 바다 밖은 그대로(같은 목록)",
    addDailyShot(DAY, two, water[0]) === two && addDailyShot(DAY, two, 64) === two && addDailyShot(DAY, two, 1.5) === two,
  );
  const solved = play(DAY, [water[0], water[1], ...ships]);
  check(
    "다 찾으면 성공으로 끝나고 더 못 쏨",
    same(dailyStateOf(DAY, solved), { kind: "solved", used: SHIP_CELLS + 2 }) && addDailyShot(DAY, solved, water[2]) === solved,
  );
  check("다른 창에서 더 쏘아 둔 기록은 덮어쓰지 않고 이어받음", same(addDailyShot(DAY, [water[0]], water[5]), solved) && same(loadDailyShots(DAY), solved));
  const lost = play(DAY, water.slice(0, 35));
  check("횟수를 다 쓰면 실패로 끝나고 더 못 쏨", same(dailyStateOf(DAY, lost), { kind: "failed", used: 35 }) && addDailyShot(DAY, lost, ships[0]) === lost);
  store.set("jmb-sea-daily-v1", JSON.stringify({ [DAY]: [water[0], water[0], "a", 99, ships[0]], nope: [1], "2026-12-28": "x" }));
  check("망가진 기록은 버림", same(loadDailyShots(DAY), [water[0], ships[0]]) && same(loadDailyShots("2026-12-28"), []));
  store.set("jmb-sea-daily-v1", "망가짐");
  check("읽을 수 없는 저장이면 빈 기록", same(loadDailyShots(DAY), []));
  store.set("jmb-sea-daily-v1", JSON.stringify({ [DAY]: [...ships, water[0]] }));
  check("끝난 뒤에 적힌 칸은 버림", loadDailyShots(DAY).length === SHIP_CELLS);
  store.clear();
  const oldDay = addDays(DAY, -367);
  addDailyShot(oldDay, [], 0);
  addDailyShot(addDays(DAY, -366), [], 0);
  addDailyShot(DAY, [], 0);
  check("1년이 넘은 날은 지움", loadDailyShots(oldDay).length === 0 && loadDailyShots(addDays(DAY, -366)).length === 1 && loadDailyShots(DAY).length === 1);
  /** 오늘부터 이만큼 전 날들에 모두 성공해 둔 기록 */
  const solvedOn = (backs) =>
    store.set(
      "jmb-sea-daily-v1",
      JSON.stringify(
        Object.fromEntries(backs.map((back) => [addDays(DAY, -back), dailyFleet(addDays(DAY, -back)).flatMap((ship, i) => shipCells(ship, FLEET[i]))])),
      ),
    );
  const status = () => dailyStatus(Date.parse(`${DAY}T03:00:00Z`));
  solvedOn([0, 1, 2, 4]);
  check("오늘 상태와 연속 성공 일수", status().today === DAY && status().state.kind === "solved" && status().streak === 3);
  solvedOn(Array.from({ length: 100 }, (_, back) => back));
  check("100일 연속도 그대로 셈", status().streak === 100);
  const blocked = globalThis.window.localStorage.setItem;
  globalThis.window.localStorage.setItem = () => {
    throw new Error("막힘");
  };
  check("저장이 막혀도 이어서 쏠 수 있음", play("2026-12-30", [0, 63]).length === 2);
  globalThis.window.localStorage.setItem = blocked;
}

/* ---------- 기록 ---------- */
store.clear();
check("처음엔 1단계만 열림", isVsOpen(loadRecord(), 1) && !isVsOpen(loadRecord(), 2) && !isVsLegend(loadRecord()));
check(
  "이기면 다음 단계가 열리고 ★은 한 번만 새로 얻음",
  addVsWin(1, true).newStar && !addVsWin(1, true).newStar && isVsOpen(loadRecord(), 2) && same(loadRecord().stars, [1]),
);
for (let n = 2; n < VS_LEVELS; n++) addVsWin(n, false);
check("10단계를 이기면 전설(처음 한 번만)", addVsWin(VS_LEVELS, false).newLegend && !addVsWin(VS_LEVELS, false).newLegend && isVsLegend(loadRecord()));
check("무한 연승 최고 · 이어 하기", addVsStreak(3).newBest && !addVsStreak(2).newBest && same([loadRecord().vsStreakBest, loadRecord().vsStreakSaved], [3, 2]));
clearVsSaved();
check("판을 시작하면 이어 할 연승을 비움", loadRecord().vsStreakSaved === 0 && loadRecord().vsStreakBest === 3);
check("윷놀이 기록과 섞이지 않음", store.has("jmb-sea-v1") && !store.has("jmb-yut-v1"));

/* ---------- 숫자 묶음을 함께 돌려 차례로 보여 주기 ---------- */
const run = (name) =>
  new Promise((resolve) => {
    const args = ["--no-warnings", process.argv[1], name, ...(QUICK ? ["quick"] : [])];
    execFile(process.execPath, args, (error, out, err) => resolve({ error, text: `\n${out}${err}`.trimEnd() }));
  });
for (const { error, text } of await Promise.all(Object.keys(NUMBERS).map(run))) {
  console.log(text);
  if (error) failed++;
}

console.log(`\n${failed ? `실패 ${failed}개` : "모두 통과"} (${((Date.now() - began) / 1000).toFixed(0)}초)`);
process.exit(failed ? 1 : 0);
