// 바다 대결 컴퓨터(비행기오락실 앱 ai.ts를 웹으로): 사람과 똑같이 자기가 쏜 결과(marksOf)만 보고 쏴요. 상대 배 자리는 몰라요.
// 세 가지로 쏠 칸을 고르고, 단계마다 얼마나 자주 잘 고르는지가 달라요(LEVELS).
//  - 쫓기: 찾다 만 배가 있으면 그 옆을 쏴요(낮은 단계는 가끔 잊어버려요)
//  - 넓게 찾기: 아무 데나 → 체크무늬로 띄엄띄엄 → 남은 배가 들어갈 수 있는 칸만
//  - 따져 보기: 지금까지 본 것과 맞는 배 자리를 아주 많이 떠올려 보고, 배가 가장 자주 나온 칸을 쏴요(높은 단계)
// 배 숨기기도 높은 단계는 찾기 어려운 자리를 골라요(hideFleet).
// 여기 숫자를 바꾸면 scripts/games/check-sea.mjs의 단계 사다리와 페이지에 적은 숫자를 다시 보세요.
import { around, CELLS, colOf, FLEET, placesOf, randomFleet, rowOf, shipCells } from "./sea.js";

/**
 * 1~10단계.
 * chase 찾다 만 배를 이어서 쫓을 확률 · line 두 칸을 찾으면 그 줄의 양 끝만 볼지 · spread 넓게 찾을 때 띄엄띄엄 쏠 확률 ·
 * fits 남은 배가 들어갈 수 없는 칸은 빼는지 · think 본 것을 모두 따져 볼 확률 · hide 찾기 어려운 자리에 배를 숨길 확률
 */
export const LEVELS = [
  { chase: 0.15, line: false, spread: 0, fits: false, think: 0, hide: 0 },
  { chase: 0.5, line: false, spread: 0, fits: false, think: 0, hide: 0 },
  { chase: 0.85, line: false, spread: 0, fits: false, think: 0, hide: 0 },
  { chase: 0.95, line: true, spread: 0, fits: false, think: 0, hide: 0 },
  { chase: 1, line: true, spread: 0.6, fits: false, think: 0, hide: 0 },
  { chase: 1, line: true, spread: 1, fits: true, think: 0, hide: 0 },
  { chase: 1, line: true, spread: 1, fits: true, think: 0.2, hide: 0.5 },
  { chase: 1, line: true, spread: 1, fits: true, think: 0.45, hide: 0.5 },
  { chase: 1, line: true, spread: 1, fits: true, think: 0.7, hide: 0.7 },
  { chase: 1, line: true, spread: 1, fits: true, think: 1, hide: 0.7 },
];

const cellsWith = (marks, mark) => marks.map((m, c) => (m === mark ? c : -1)).filter((c) => c >= 0);
const pick = (list, random) => list[Math.floor(random() * list.length)];
/** 위·아래·왼쪽·오른쪽 칸(바다 안쪽만) */
const beside = (cell) => around(cell).filter((c) => colOf(c) === colOf(cell) || rowOf(c) === rowOf(cell));

/**
 * 찾았지만 아직 다 찾지 못한 배를 이어서 쫓을 칸들. 쫓을 배가 없으면 빈 목록이에요.
 * line이면 나란히 찾은 칸이 있는 쪽으로만 이어요(배는 곧으니 방향이 정해졌어요)
 */
export function chaseCells(marks, line = true) {
  const out = new Set();
  for (const hit of cellsWith(marks, "hit")) {
    const sides = beside(hit);
    const found = line ? sides.find((c) => marks[c] === "hit") : undefined;
    for (const c of sides) {
      if (marks[c] !== "unknown") continue;
      // 가로로 이어졌으면 가로로만, 세로로 이어졌으면 세로로만
      if (found !== undefined && (Math.abs(found - hit) === 1) !== (Math.abs(c - hit) === 1)) continue;
      out.add(c);
    }
  }
  return [...out];
}

/** 아직 다 찾지 못한 배들의 길이 */
export function lengthsLeft(marks) {
  const left = [...FLEET];
  const seen = new Set();
  for (const start of cellsWith(marks, "sunk")) {
    if (seen.has(start)) continue;
    // 배끼리 붙지 않으니 이어진 칸이 곧 배 하나예요
    const ship = [start];
    seen.add(start);
    for (let i = 0; i < ship.length; i++)
      for (const c of beside(ship[i]))
        if (marks[c] === "sunk" && !seen.has(c)) {
          seen.add(c);
          ship.push(c);
        }
    left.splice(left.indexOf(ship.length), 1);
  }
  return left;
}

/** 이 길이의 배가 아직 있을 수 있는 자리들(모르는 칸과 찾다 만 칸만 지나는 자리) */
const placesFor = (marks, length) => placesOf(length).filter(({ cells }) => cells.every((c) => marks[c] === "unknown" || marks[c] === "hit"));

/** 따져 볼 때 떠올리는 배 자리 수(폰에서도 한순간에 끝나는 만큼) */
const TRIES = 2000;

/**
 * 칸마다 배가 있을 법한 정도: 지금까지 본 것과 맞는 배 자리 전체에서 그 칸에 배가 있는 경우를 세요.
 * 먼저 찾다 만 칸을 모두 덮는 방법(두 배를 동시에 찾다 말았을 수도 있어요)을 빠짐없이 구하고, 나머지 배를 채워요.
 * 경우의 수가 적으면(판 후반) 빠짐없이 세고, 많으면 무작위로 TRIES번 떠올려 봐요.
 */
export function likelyCells(marks, random) {
  const score = new Array(CELLS).fill(0);
  const hits = cellsWith(marks, "hit");
  // 배마다 있을 수 있는 자리
  const places = lengthsLeft(marks).map((length) => placesFor(marks, length));
  // 찾다 만 칸을 지나지 않는 자리(찾다 만 칸을 다 덮은 뒤 나머지 배를 놓을 곳)
  const free = places.map((list) => list.filter(({ cells }) => !cells.some((c) => marks[c] === "hit")));

  // 지금 놓아 본 배들과, 칸마다 그 배·둘레가 몇 겹인지(0인 칸에만 다음 배를 놓아요)
  const fleet = [];
  const taken = new Uint8Array(CELLS);
  const put = (place) => {
    if (place.cells.some((c) => taken[c] > 0)) return false;
    for (const c of place.zone) taken[c]++;
    fleet.push(place);
    return true;
  };
  const lift = () => {
    for (const c of fleet.pop().zone) taken[c]--;
  };

  /** 찾다 만 칸을 모두 덮는 방법: 덮은 배들, 남은 배마다 놓을 자리, 남은 배를 채우는 경우의 수 */
  const covers = [];
  const cover = (left) => {
    const hit = hits.find((h) => !fleet.some(({ cells }) => cells.includes(h)));
    if (hit === undefined) {
      const rest = left.map((i) => free[i]);
      covers.push({ placed: [...fleet], rest, ways: rest.reduce((n, list) => n * list.length, 1) });
      return;
    }
    for (const i of left)
      for (const place of places[i]) {
        if (!place.cells.includes(hit) || !put(place)) continue;
        cover(left.filter((k) => k !== i));
        lift();
      }
  };
  cover(places.map((_, i) => i));

  const count = () => {
    for (const { cells } of fleet) for (const c of cells) if (marks[c] === "unknown") score[c]++;
  };
  const total = covers.reduce((n, { ways }) => n + ways, 0);
  if (total <= TRIES) {
    const fill = (rest, k) => {
      if (k === rest.length) return count();
      for (const place of rest[k]) {
        if (!put(place)) continue;
        fill(rest, k + 1);
        lift();
      }
    };
    for (const { placed, rest } of covers) {
      placed.forEach(put);
      fill(rest, 0);
      while (fleet.length > 0) lift();
    }
    return score;
  }
  for (let t = 0; t < TRIES; t++) {
    let r = random() * total;
    const chosen = covers.find(({ ways }) => (r -= ways) < 0);
    if (!chosen) continue;
    chosen.placed.forEach(put);
    if (chosen.rest.every((list) => put(pick(list, random)))) count();
    while (fleet.length > 0) lift();
  }
  return score;
}

/** 넓게 찾기: 아직 모르는 칸 중에서 */
function huntCells(marks, skill, random) {
  const open = cellsWith(marks, "unknown");
  let pool = open;
  if (skill.fits) {
    const can = new Set(lengthsLeft(marks).flatMap((length) => placesFor(marks, length).flatMap(({ cells }) => cells)));
    pool = pool.filter((c) => can.has(c));
  }
  if (random() < skill.spread) {
    const even = pool.filter((c) => (rowOf(c) + colOf(c)) % 2 === 0);
    if (even.length > 0) pool = even;
  }
  return pool.length > 0 ? pool : open;
}

/** 이 단계(1~10) 컴퓨터가 쏠 칸. 쏠 칸이 없으면 null */
export function chooseShot(marks, level, random) {
  const skill = LEVELS[level - 1];
  if (random() < skill.think) {
    const score = likelyCells(marks, random);
    const best = Math.max(...score);
    if (best > 0)
      return pick(
        cellsWith(marks, "unknown").filter((c) => score[c] === best),
        random,
      );
  }
  const chase = random() < skill.chase ? chaseCells(marks, skill.line) : [];
  const pool = chase.length > 0 ? chase : huntCells(marks, skill, random);
  return pool.length > 0 ? pick(pool, random) : null;
}

/** 잘 숨기려고 견주어 보는 배 자리 수와, 그중 좋은 쪽에서 고르는 수(늘 같은 모양이 되지 않게) */
const HIDE_CANDIDATES = 16;
const HIDE_BEST = 4;

/** 배를 다 찾았을 때 저절로 드러나는 칸 수(배가 차지한 칸 포함). 적을수록 상대가 얻는 것이 적어요 */
export function shownBy(fleet) {
  const seen = new Set();
  fleet.forEach((ship, i) => {
    for (const c of shipCells(ship, FLEET[i])) for (const a of around(c)) seen.add(a);
  });
  return seen.size;
}

/** 배 숨기기. 가장자리에 붙일수록 둘레가 적게 드러나서, 높은 단계는 그런 자리를 자주 골라요 */
export function hideFleet(level, random) {
  if (random() >= LEVELS[level - 1].hide) return randomFleet(random);
  const best = Array.from({ length: HIDE_CANDIDATES }, () => randomFleet(random))
    .map((fleet) => ({ fleet, seen: shownBy(fleet) }))
    .sort((a, b) => a.seen - b.seen)
    .slice(0, HIDE_BEST);
  return best[Math.floor(random() * HIDE_BEST)].fleet;
}
