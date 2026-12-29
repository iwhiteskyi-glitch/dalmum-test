// 비행기오락실 앱 src/games/stack/stack.ts를 그대로 옮겼어요(tsc로 JS로 바꿈). 규칙을 고치면 앱과 판이 달라지니 조심해요.
// 층층 짝꿍 규칙: 여러 층으로 쌓인 타일에서 열린 타일 중 같은 그림 두 개를 골라 없앤다. 타일을 모두 없애면 성공.
//  - 열린 타일: 위에 걸친 타일이 없고, 같은 층의 왼쪽이나 오른쪽 중 한쪽이 비어 있다
//  - 판은 처음부터 끝까지 풀 수 있게 만든다 (다 깔린 판에서 열린 자리 두 곳씩 골라 같은 그림을 정해 가며 깐다)
//  - 섞기(횟수 제한): 남은 타일의 그림만 바꿔 다시 끝까지 풀 수 있게. 자리가 너무 꼬였으면 아래층부터 다시 놓는다
//  - 힌트: 빼도 끝까지 풀 수 있는 짝, 파워(5콤보): 위·양옆 상관없이 아무 타일이나 같은 그림 하나와 함께 깬다
// 자리는 반 칸 단위 좌표 (타일 하나가 가로·세로 2칸을 차지). 위층은 반 칸 어긋나게 얹어 탑 모양이 된다.
// 쌓는 모양은 우리가 새로 그린 윤곽선(1층) 위에 반 칸씩 안쪽으로 층을 자동으로 얹은 것 (2026-11-30 사용자 결정)
// 씨앗(숫자)이 같으면 같은 판이 나온다 → 방 대결·오늘의 퍼즐에서 모두 같은 판
// (연결 방식과 상관없는 순수한 계산)
import { TILE_PICTURES } from "../link/link.js";
/** 빈자리 */
export const EMPTY = -1;
/** 판마다 힌트·섞기 횟수 (2026-11-30 사용자 결정) */
export const HINTS = 3;
export const SHUFFLES = 3;
/**
 * 쌓는 모양의 1층 윤곽선 (#이 타일 하나, 가로 8칸까지).
 * 주의: 오늘의 퍼즐 판이 날짜마다 바뀌지 않도록 모양을 고치거나 순서를 바꾸지 않는다 (새 모양은 맨 뒤에)
 */
export const SHAPES = {
  star: ["...##...", "..####..", "########", ".######.", "..####..", ".##..##."],
  cloud: ["..##....", ".#####..", "#######.", "########", ".######."],
  heart: [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."],
  diamond: ["..##..", ".####.", "######", "######", ".####.", "..##.."],
  fish: ["..###...", ".#####.#", "########", ".#####.#", "..###..."],
  boat: ["...#....", "...##...", "...###..", "...####.", "########", ".######.", "..####.."],
  plane: ["...##...", "...##...", "..####..", "########", "########", "...##...", "...##...", "..####..", "..####.."],
  bigHeart: [".##..##.", "########", "########", "########", ".######.", "..####..", "...##..."],
  house: ["...##...", "..####..", ".######.", "########", ".######.", ".######.", ".##..##."],
  rocket: ["...##...", "..####..", "..####..", "..####..", "..####..", ".######.", "########", "##.##.##"],
  tree: ["...##...", "..####..", ".######.", "..####..", ".######.", "########", "...##...", "...##..."],
  butterfly: ["##....##", "###..###", "########", ".######.", "########", "###..###", "##....##"],
  jet: [
    "...##...",
    "...##...",
    "..####..",
    ".######.",
    "########",
    "########",
    "########",
    "...##...",
    "..####..",
    ".######.",
  ],
  giantHeart: [
    ".##..##.",
    "########",
    "########",
    "########",
    "########",
    ".######.",
    ".######.",
    "..####..",
    "...##...",
  ],
  bigCloud: ["..##.##.", ".#######", "########", "########", "########", "########", ".######.", "..##.##."],
  balloon: [
    "..####..",
    ".######.",
    "########",
    "########",
    "########",
    ".######.",
    "..####..",
    "...##...",
    "...##...",
    "..####..",
  ],
  castle: ["#.#..#.#", "########", "########", ".######.", ".######.", ".######.", "########", "########", "########"],
  lantern: ["..####..", ".######.", "########", "########", "########", "########", "########", ".######.", "..####.."],
};
/** 혼자 하기 단계 (1 ~ 10). seconds: 제한 시간. 타일 수는 주석 (폰에서 해 보고 조정) */
export const LEVELS = [
  // 36~44장, 2층
  {
    picks: [
      { shape: "star", layers: 2 },
      { shape: "heart", layers: 2 },
      { shape: "fish", layers: 2 },
      { shape: "diamond", layers: 2 },
      { shape: "boat", layers: 2 },
      { shape: "cloud", layers: 2 },
    ],
    fours: 0,
    seconds: 180,
  },
  // 46~54장
  {
    picks: [
      { shape: "cloud", layers: 3 },
      { shape: "boat", layers: 3 },
      { shape: "plane", layers: 2 },
      { shape: "tree", layers: 2 },
    ],
    fours: 0.2,
    seconds: 180,
  },
  // 56~64장
  {
    picks: [
      { shape: "tree", layers: 4 },
      { shape: "house", layers: 2 },
      { shape: "rocket", layers: 2 },
      { shape: "butterfly", layers: 2 },
      { shape: "bigHeart", layers: 2 },
    ],
    fours: 0.35,
    seconds: 180,
  },
  // 66~70장
  {
    picks: [
      { shape: "house", layers: 3 },
      { shape: "rocket", layers: 3 },
      { shape: "butterfly", layers: 3 },
      { shape: "rocket", layers: 4 },
      { shape: "house", layers: 4 },
    ],
    fours: 0.5,
    seconds: 210,
  },
  // 76~80장
  {
    picks: [
      { shape: "bigHeart", layers: 3 },
      { shape: "jet", layers: 2 },
      { shape: "bigHeart", layers: 4 },
    ],
    fours: 0.6,
    seconds: 240,
  },
  // 84~90장
  {
    picks: [
      { shape: "balloon", layers: 2 },
      { shape: "bigCloud", layers: 2 },
      { shape: "giantHeart", layers: 2 },
      { shape: "jet", layers: 3 },
    ],
    fours: 0.7,
    seconds: 240,
  },
  // 94~104장
  {
    picks: [
      { shape: "jet", layers: 4 },
      { shape: "castle", layers: 2 },
      { shape: "balloon", layers: 3 },
      { shape: "lantern", layers: 2 },
    ],
    fours: 0.8,
    seconds: 270,
  },
  // 110~112장
  {
    picks: [
      { shape: "bigCloud", layers: 3 },
      { shape: "balloon", layers: 4 },
      { shape: "giantHeart", layers: 3 },
      { shape: "balloon", layers: 5 },
    ],
    fours: 0.9,
    seconds: 300,
  },
  // 122~128장
  {
    picks: [
      { shape: "bigCloud", layers: 4 },
      { shape: "giantHeart", layers: 4 },
      { shape: "castle", layers: 3 },
      { shape: "giantHeart", layers: 5 },
    ],
    fours: 1,
    seconds: 300,
  },
  // 126~134장
  {
    picks: [
      { shape: "giantHeart", layers: 6 },
      { shape: "bigCloud", layers: 6 },
      { shape: "lantern", layers: 3 },
      { shape: "bigCloud", layers: 5 },
    ],
    fours: 1,
    seconds: 300,
  },
];
/** 무한 도전 (10단계를 깬 뒤): 10단계 판에 5분에서 시작해 판마다 10초씩 줄고 3분 아래로는 안 줄어든다. round는 1부터 */
export function endlessSpec(round) {
  return { ...LEVELS[LEVELS.length - 1], seconds: Math.max(180, 300 - (round - 1) * 10) };
}
/** 방 대결 판 크기: 작게 약 50장 · 보통 약 70장 · 크게 약 100장 */
export const ROOM_SIZES = {
  small: { picks: LEVELS[1].picks, fours: 0.5 },
  normal: { picks: LEVELS[3].picks, fours: 0.7 },
  large: { picks: LEVELS[6].picks, fours: 0.8 },
};
// ── 모양 → 자리 ──
/** 이 조건으로 나올 수 있는 타일 수 (가장 적은·많은) */
export function tileRangeOf(spec) {
  const counts = spec.picks.map((p) => shapeSpots(p.shape, p.layers).length);
  return [Math.min(...counts), Math.max(...counts)];
}
const layoutCache = new Map();
/**
 * 모양의 자리들: 1층은 윤곽선 그대로, 그 위 층은 아래층 네 타일이 모인 곳마다 반 칸 어긋나게 하나씩 얹는다.
 * 타일 수가 홀수면 맨 위층 마지막 타일을 뺀다 (짝을 맞추려고)
 */
export function shapeSpots(shape, layers) {
  const cacheKey = `${shape}-${layers}`;
  const cached = layoutCache.get(cacheKey);
  if (cached) return cached;
  let layer = [];
  SHAPES[shape].forEach((row, y) => [...row].forEach((ch, x) => ch === "#" && layer.push([2 * x, 2 * y])));
  const spots = [];
  for (let z = 0; z < layers && layer.length > 0; z++) {
    for (const [x, y] of layer) spots.push({ x, y, z });
    const here = new Set(layer.map(([x, y]) => `${x},${y}`));
    const has = (x, y) => here.has(`${x},${y}`);
    layer = layer
      .filter(([x, y]) => has(x + 2, y) && has(x, y + 2) && has(x + 2, y + 2))
      .map(([x, y]) => [x + 1, y + 1]);
  }
  if (spots.length % 2 === 1) spots.pop();
  spots.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  layoutCache.set(cacheKey, spots);
  return spots;
}
const neighborCache = new WeakMap();
export function neighborsOf(spots) {
  const cached = neighborCache.get(spots);
  if (cached) return cached;
  const above = spots.map(() => []);
  const left = spots.map(() => []);
  const right = spots.map(() => []);
  spots.forEach((a, i) =>
    spots.forEach((b, j) => {
      if (i === j) return;
      const overlapX = Math.abs(a.x - b.x) < 2;
      const overlapY = Math.abs(a.y - b.y) < 2;
      if (b.z > a.z && overlapX && overlapY) above[i].push(j);
      if (b.z === a.z && overlapY && b.x === a.x - 2) left[i].push(j);
      if (b.z === a.z && overlapY && b.x === a.x + 2) right[i].push(j);
    }),
  );
  const result = { above, left, right };
  neighborCache.set(spots, result);
  return result;
}
const allEmpty = (cells, list) => list.every((j) => cells[j] === EMPTY);
/** 위에 걸친 타일이 없는지 (파워로 깰 수 있는 타일) */
export function isUncovered(board, i) {
  return board.cells[i] !== EMPTY && allEmpty(board.cells, neighborsOf(board.spots).above[i]);
}
/** 열린 타일인지: 위가 비었고, 왼쪽이나 오른쪽 한쪽이 비었다 */
export function isOpen(board, i) {
  return openIn(board.cells, neighborsOf(board.spots), i);
}
function openIn(cells, n, i) {
  return (
    cells[i] !== EMPTY && allEmpty(cells, n.above[i]) && (allEmpty(cells, n.left[i]) || allEmpty(cells, n.right[i]))
  );
}
/** 열린 타일 번호들 */
export function openTiles(board) {
  const n = neighborsOf(board.spots);
  return board.cells.map((_, i) => i).filter((i) => openIn(board.cells, n, i));
}
/** 지금 뺄 수 있는 짝 모두 (같은 그림의 열린 타일 두 개) */
export function openPairs(board) {
  const byPicture = new Map();
  for (const i of openTiles(board)) {
    const list = byPicture.get(board.cells[i]) ?? [];
    list.push(i);
    byPicture.set(board.cells[i], list);
  }
  const pairs = [];
  for (const list of byPicture.values())
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) pairs.push([list[a], list[b]]);
  return pairs;
}
/** 남은 타일 수 */
export const tilesLeft = (board) => board.cells.filter((v) => v !== EMPTY).length;
export const isCleared = (board) => tilesLeft(board) === 0;
/** 뺄 짝이 하나도 없는지 (섞기나 파워가 필요) */
export const isStuck = (board) => !isCleared(board) && openPairs(board).length === 0;
/** 두 타일 빼기. 같은 그림의 서로 다른 열린 타일이 아니면 null */
export function removePair(board, a, b) {
  if (a === b || board.cells[a] === EMPTY || board.cells[a] !== board.cells[b]) return null;
  if (!isOpen(board, a) || !isOpen(board, b)) return null;
  const cells = board.cells.slice();
  cells[a] = EMPTY;
  cells[b] = EMPTY;
  return { ...board, cells };
}
// ── 판 깔기 ──
/**
 * 자리 목록(used가 true인 곳)에 짝 그림들을 깐다: 다 깔린 상태에서 열린 자리 두 곳을 골라 다음 짝을 정하고
 * 그 두 곳을 비우기를 되풀이한다. 그렇게 정한 순서대로 빼면 끝까지 풀리므로 늘 풀 수 있는 판이 된다.
 * 도중에 열린 자리가 하나뿐이면 실패(null) — 다시 시도한다
 */
function layPairs(spots, used, pairs, random) {
  const n = neighborsOf(spots);
  const cells = spots.map((_, i) => (used[i] ? 0 : EMPTY));
  const result = spots.map(() => EMPTY);
  for (const picture of pairs) {
    const open = cells.map((_, i) => i).filter((i) => openIn(cells, n, i));
    if (open.length < 2) return null;
    const a = open.splice(Math.floor(random() * open.length), 1)[0];
    const b = open[Math.floor(random() * open.length)];
    for (const i of [a, b]) {
      result[i] = picture;
      cells[i] = EMPTY;
    }
  }
  return result;
}
function shuffleList(list, random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** 짝 개수와 4장 비율로 짝 목록(그림 번호, 4장짜리는 두 번)을 만든다. 그림은 36가지에서 무작위로 */
function pickPairs(pairCount, fours, random) {
  // 4장짜리 그림 수: 비율대로, 그림이 36가지를 넘지 않게
  const minFours = Math.max(0, pairCount - TILE_PICTURES.length);
  const fourKinds = Math.min(Math.floor(pairCount / 2), Math.max(minFours, Math.round((pairCount * fours) / 2)));
  const kinds = pairCount - fourKinds;
  const pictures = shuffleList(
    TILE_PICTURES.map((_, i) => i),
    random,
  ).slice(0, kinds);
  const pairs = pictures.flatMap((picture, i) => (i < fourKinds ? [picture, picture] : [picture]));
  return shuffleList(pairs, random);
}
/**
 * 새 판. 모양을 고르고, 그림을 골라 끝까지 풀 수 있게 깐다.
 * random이 같은 순서로 나오면 같은 판 (방·오늘의 퍼즐은 씨앗으로 만든 random을 준다)
 */
export function makeBoard(spec, random = Math.random) {
  const pick = spec.picks[Math.floor(random() * spec.picks.length)];
  const spots = shapeSpots(pick.shape, pick.layers);
  const used = spots.map(() => true);
  for (;;) {
    const pairs = pickPairs(spots.length / 2, spec.fours, random);
    const cells = layPairs(spots, used, pairs, random);
    if (cells) return { shape: pick.shape, spots, cells };
  }
}
/**
 * 끝까지 풀 수 있는지 깊이 우선으로 찾아본다. budget: 살펴볼 판 수 한도 (넘으면 'unknown').
 * 어떤 그림의 남은 타일이 모두 열려 있으면 그 그림은 바로 다 빼도 손해가 없어서(빼면 다른 타일이 열릴 뿐) 갈래 없이 뺀다
 */
export function solve(board, budget = 20000, meter = { spent: 0 }) {
  const n = neighborsOf(board.spots);
  const failed = new Set();
  let visited = 0;
  const run = (cells) => {
    if (cells.every((v) => v === EMPTY)) return true;
    const key = cells.map((v) => (v === EMPTY ? "." : "o")).join("");
    if (failed.has(key)) return false;
    meter.spent++;
    if (++visited > budget) return null;
    const open = new Map();
    const left = new Map();
    cells.forEach((v, i) => {
      if (v === EMPTY) return;
      left.set(v, (left.get(v) ?? 0) + 1);
      if (openIn(cells, n, i)) open.set(v, [...(open.get(v) ?? []), i]);
    });
    // 손해 없는 빼기
    for (const [picture, list] of open) {
      if (list.length === left.get(picture)) {
        const next = cells.slice();
        for (const i of list) next[i] = EMPTY;
        const r = run(next);
        if (r === false) failed.add(key);
        return r;
      }
    }
    let unknown = false;
    for (const list of open.values()) {
      for (let a = 0; a < list.length; a++)
        for (let b = a + 1; b < list.length; b++) {
          const next = cells.slice();
          next[list[a]] = EMPTY;
          next[list[b]] = EMPTY;
          const r = run(next);
          if (r === true) return true;
          if (r === null) unknown = true;
        }
    }
    if (unknown) return null;
    failed.add(key);
    return false;
  };
  const r = run(board.cells);
  return r === true ? "yes" : r === false ? "no" : "unknown";
}
// 힌트·파워 짝 고르기(앱의 safePair·powerPartner)는 사이트에서 새로 만든 solver.js에 있어요
// ── 파워 ──
/** 파워로 같은 그림 두 타일 깨기 (위·양옆 상관없이. 밑이 빠진 위층 타일은 그 자리에 그대로 남는다) */
export function breakPair(board, a, b) {
  if (a === b || board.cells[a] === EMPTY || board.cells[a] !== board.cells[b]) return null;
  const cells = board.cells.slice();
  cells[a] = EMPTY;
  cells[b] = EMPTY;
  return { ...board, cells };
}
// ── 섞기 ──
/**
 * 섞기 + 어느 타일이 어디로 갔는지. from[i]: 지금 i자리에 있는 타일이 원래 있던 자리 (빈자리는 EMPTY).
 * 남은 자리 그대로 그림만 바꿔 끝까지 풀리게 깐다. 남은 자리가 꼬여 어떻게 깔아도 안 풀리면
 * (예: 마지막 두 장이 위아래로 겹침) 같은 모양의 아래층·가운데 자리부터 다시 놓는다.
 * 타일은 될 수 있으면 제자리에 남고, 그림이 바뀐 곳만 다른 타일이 날아온다
 */
export function reshuffle(board, random) {
  const { spots } = board;
  const left = board.cells.map((v, i) => i).filter((i) => board.cells[i] !== EMPTY);
  const pictures = left.map((i) => board.cells[i]);
  // 짝 목록: 그림마다 남은 장 수의 절반
  const counts = new Map();
  for (const p of pictures) counts.set(p, (counts.get(p) ?? 0) + 1);
  const pairs = [];
  for (const [p, c] of counts) for (let k = 0; k < c / 2; k++) pairs.push(p);
  const tryLay = (used) => {
    for (let attempt = 0; attempt < 30; attempt++) {
      const cells = layPairs(spots, used, shuffleList(pairs, random), random);
      if (cells) return cells;
    }
    return null;
  };
  let cells = tryLay(spots.map((_, i) => board.cells[i] !== EMPTY));
  if (!cells) {
    // 아래층부터, 같은 층은 가운데에 가까운 자리부터 남은 장 수만큼 다시 고른다 (늘 받쳐 주는 타일이 있다)
    const cx = Math.max(...spots.map((s) => s.x)) / 2;
    const cy = Math.max(...spots.map((s) => s.y)) / 2;
    const order = spots
      .map((s, i) => i)
      .sort((a, b) => {
        const sa = spots[a];
        const sb = spots[b];
        return sa.z - sb.z || Math.hypot(sa.x - cx, sa.y - cy) - Math.hypot(sb.x - cx, sb.y - cy);
      });
    const chosen = new Set(order.slice(0, left.length));
    cells = tryLay(spots.map((_, i) => chosen.has(i)));
    // 1층만으로도 못 깔면(그럴 일은 없지만) 그림만 그대로 둔다
    if (!cells) return { board, from: board.cells.map((v, i) => (v === EMPTY ? EMPTY : i)) };
  }
  // 어느 타일이 어디로 가는지: 같은 자리·같은 그림이면 그대로, 나머지는 같은 그림끼리 짝지어 날아간다
  const from = cells.map(() => EMPTY);
  const spare = new Map();
  for (const i of left) {
    if (cells[i] === board.cells[i]) from[i] = i;
    else spare.set(board.cells[i], [...(spare.get(board.cells[i]) ?? []), i]);
  }
  cells.forEach((p, i) => {
    if (p === EMPTY || from[i] !== EMPTY) return;
    from[i] = spare.get(p).shift();
  });
  return { board: { ...board, cells }, from };
}
