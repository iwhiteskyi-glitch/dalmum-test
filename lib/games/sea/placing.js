// 배 숨기기에서 배를 옮기고 돌리는 계산(비행기오락실 앱 SeaBoardView.tsx에서 떼어 왔어요). 화면 없이 계산만 해요.
import { canPlace, cellOf, colOf, FLEET, placesOf, rowOf, shipCells, SIZE } from "./sea.js";

const withShip = (fleet, index, ship) => fleet.map((s, i) => (i === index ? ship : s));

export const sameShip = (a, b) => a.row === b.row && a.col === b.col && a.vertical === b.vertical;

/** 배의 grab번째 칸이 cell에 오는 자리(바다 밖으로 나가면 안쪽으로 당겨요) */
export function shipThrough(length, vertical, cell, grab) {
  const into = (at, room) => Math.max(0, Math.min(at, SIZE - room));
  const row = rowOf(cell);
  const col = colOf(cell);
  return vertical ? { row: into(row - grab, length), col: into(col, 1), vertical } : { row: into(row, 1), col: into(col - grab, length), vertical };
}

/** 배를 옮긴 뒤의 배들. 놓을 수 없으면 null */
export const moveShip = (fleet, index, ship) => (canPlace(fleet, index, ship) ? withShip(fleet, index, ship) : null);

/** 두 칸 사이의 [세로, 가로] 거리 */
const gap = (a, b) => [Math.abs(rowOf(a) - rowOf(b)), Math.abs(colOf(a) - colOf(b))];
/** 돌릴 때 누른 칸에서 이만큼(칸)까지만 비켜요. 더 멀리 가면 배가 다른 데로 날아간 것처럼 보여요 */
const TURN_REACH = 2;

/**
 * 가로↔세로로 돌려요. 누른 칸(배의 grab번째 칸)을 축으로 돌리고, 거기 놓을 수 없으면 누른 칸에서 가장 가깝고 덜 움직이는 자리로 비켜요.
 * 배들 사이는 좁아서, 누른 칸만 고집하면 셋에 하나는 못 돌려요. 가까이에 자리가 없으면 null
 */
export function turnShip(fleet, index, grab) {
  const { vertical } = fleet[index];
  const pivot = shipCells(fleet[index], FLEET[index])[grab];
  let best = null;
  for (const { ship, cells } of placesOf(FLEET[index])) {
    if (ship.vertical === vertical || !canPlace(fleet, index, ship)) continue;
    const near = Math.min(...cells.map((c) => Math.max(...gap(c, pivot))));
    const [down, side] = gap(cells[grab], pivot);
    const away = near * SIZE * 2 + down + side;
    if (near <= TURN_REACH && (!best || away < best.away)) best = { ship, away };
  }
  return best && withShip(fleet, index, best.ship);
}

/** 방향키로 옮기기: 그쪽으로 가장 가까운, 놓을 수 있는 자리(다른 배에 막히면 건너뛰어요). 없으면 null */
export function stepShip(fleet, index, dr, dc) {
  const ship = fleet[index];
  for (let k = 1; k < SIZE; k++) {
    const next = moveShip(fleet, index, { ...ship, row: ship.row + dr * k, col: ship.col + dc * k });
    if (next) return next;
  }
  return null;
}

/** 바다 안의 자리(0~1로 나타낸 가로·세로)가 어느 칸인지. 바다 밖이면 가장 가까운 가장자리 칸 */
export function cellAt(x, y) {
  const line = (v) => Math.max(0, Math.min(SIZE - 1, Math.floor(v * SIZE)));
  return cellOf(line(y), line(x));
}
