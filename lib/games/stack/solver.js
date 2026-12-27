// 층층 짝꿍: 끝까지 풀리는 길 찾기와, 그걸 쓰는 힌트·파워 짝 고르기.
// 이 파일은 앱에서 옮긴 게 아니라 사이트에서 새로 만들었어요. 앱은 모든 길을 차례로 살피다 한도를 넘으면 포기해서,
// 큰 판에서는 힌트를 따라가도 막히는 때가 있었어요. 여기서는 지금 판을 끝까지 빼 보기를 무작위로 여러 번 해서,
// 타일이 다 빠지는 길이 나오면 그 길의 첫 짝을 알려 줘요(확인: scripts/games/check-stack.mjs).
import { seededRandom } from "../slide/slide.js";
import { EMPTY, isOpen, neighborsOf } from "./stack.js";

/** 길을 찾아보는 횟수와 시간 한도. 느린 폰에서도 누른 뒤 멈칫하지 않게 */
const TRIES = 2000;
const LIMIT_MS = 120;

const linkCache = new WeakMap();
/** 자리마다: 덮고 있는 아래 자리들, 왼쪽·오른쪽에 붙은 자리(같은 층은 바둑판처럼 놓여서 많아야 하나, 없으면 -1) */
function linksOf(spots) {
  let links = linkCache.get(spots);
  if (!links) {
    const { above, left, right } = neighborsOf(spots);
    const below = spots.map(() => []);
    above.forEach((list, j) => list.forEach((i) => below[i].push(j)));
    links = { above, below, left: Int16Array.from(left, (list) => list[0] ?? -1), right: Int16Array.from(right, (list) => list[0] ?? -1) };
    linkCache.set(spots, links);
  }
  return links;
}

/**
 * 다 빠지는 길의 첫 짝 [자리, 자리]. 못 찾으면 null(이미 갇혔거나, 길이 아주 드문 판).
 * 남은 장이 모두 열려 있는 그림은 다 빼도 손해가 없어서(다른 타일이 열릴 뿐) 고민 없이 먼저 빼고, 나머지는 무작위로 골라요.
 */
export function findWay(board, { tries = TRIES, limitMs = LIMIT_MS } = {}) {
  const { spots, cells } = board;
  const { above, below, left, right } = linksOf(spots);
  const size = cells.length;
  // 그림마다 남은 자리(많아야 4장)를 네 칸씩 나란히
  const groupOf = new Uint8Array(size);
  const number = new Map();
  cells.forEach((v, i) => {
    if (v === EMPTY) return;
    if (!number.has(v)) number.set(v, number.size);
    groupOf[i] = number.get(v);
  });
  const kinds = number.size;
  if (!kinds) return null;
  const member = new Int16Array(kinds * 4).fill(-1);
  const total = new Uint8Array(kinds);
  const upStart = new Uint8Array(size);
  const goneStart = new Uint8Array(size);
  cells.forEach((v, i) => {
    if (v === EMPTY) {
      goneStart[i] = 1;
      return;
    }
    const g = groupOf[i];
    member[g * 4 + total[g]++] = i;
    for (const j of above[i]) if (cells[j] !== EMPTY) upStart[i]++;
  });

  const random = seededRandom(cells.reduce((h, v) => (Math.imul(h, 31) + v + 7) | 0, size) >>> 0);
  const deadline = performance.now() + limitMs;
  const up = new Uint8Array(size);
  const gone = new Uint8Array(size);
  const rest = new Uint8Array(kinds);
  const alive = new Uint8Array(kinds);
  const ready = new Int16Array(4);
  const choice = new Int16Array(kinds * 12);
  const remove = (i) => {
    gone[i] = 1;
    const list = below[i];
    for (let k = 0; k < list.length; k++) up[list[k]]--;
  };

  for (let t = 1; t <= tries; t++) {
    if (t % 32 === 0 && performance.now() > deadline) return null;
    up.set(upStart);
    gone.set(goneStart);
    rest.set(total);
    for (let g = 0; g < kinds; g++) alive[g] = g;
    let aliveCount = kinds;
    let first = null;
    for (;;) {
      let choices = 0;
      let free = false;
      for (let a = 0; a < aliveCount; a++) {
        const g = alive[a];
        let open = 0;
        for (let k = g * 4; k < g * 4 + 4; k++) {
          const i = member[k];
          if (i < 0 || gone[i] || up[i]) continue;
          const l = left[i];
          const r = right[i];
          if (l < 0 || gone[l] || r < 0 || gone[r]) ready[open++] = i;
        }
        if (open === rest[g]) {
          first ??= [ready[0], ready[1]];
          for (let k = 0; k < open; k++) remove(ready[k]);
          alive[a--] = alive[--aliveCount];
          free = true;
          continue;
        }
        for (let x = 0; x < open; x++)
          for (let y = x + 1; y < open; y++) {
            choice[choices++] = ready[x];
            choice[choices++] = ready[y];
          }
      }
      if (!aliveCount) return first;
      if (free) continue; // 새로 열린 타일이 있으니 다시 살펴요
      if (!choices) break;
      const pick = Math.floor((random() * choices) / 2) * 2;
      const x = choice[pick];
      const y = choice[pick + 1];
      first ??= [x, y];
      remove(x);
      remove(y);
      rest[groupOf[x]] -= 2;
    }
  }
  return null;
}

/**
 * 파워(5콤보)로 index 타일을 깰 때 함께 없앨 짝: 같은 그림 타일 중 빼도 끝까지 풀리는 쪽을 먼저,
 * 그중에서도 못 빼던(막히거나 깔린) 타일을 먼저 골라 파워가 쓸모 있게 해요. 빈자리면 null
 */
export function powerPartner(board, index, options = { tries: 1000, limitMs: 60 }) {
  const picture = board.cells[index];
  if (picture === undefined || picture === EMPTY) return null;
  const partners = board.cells
    .map((_, i) => i)
    .filter((i) => i !== index && board.cells[i] === picture)
    .sort((a, b) => Number(isOpen(board, a)) - Number(isOpen(board, b)));
  if (partners.length < 2) return partners[0] ?? null;
  for (const partner of partners) {
    const cells = board.cells.slice();
    cells[index] = EMPTY;
    cells[partner] = EMPTY;
    if (cells.every((v) => v === EMPTY) || findWay({ ...board, cells }, options)) return partner;
  }
  return partners[0];
}
