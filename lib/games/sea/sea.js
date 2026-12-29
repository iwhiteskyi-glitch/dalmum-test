// 바다 대결 규칙(비행기오락실 앱 sea.ts를 웹으로): 각자 내 바다에 배를 숨기고, 번갈아 상대 바다의 칸을 하나씩 쏴서
// 상대 배를 모두 먼저 찾으면 이겨요. 화면과 상관없는 계산만 해요.
//  - 바다는 8×8, 배는 4척이에요(앱의 방 대결에는 10×10도 있지만, 혼자 하기는 앱도 8×8만 써요)
//  - 배는 가로나 세로로 곧게, 배끼리는 옆·대각선 모두 한 칸 띄워요
//  - 배 하나를 다 찾으면 그 둘레에는 배가 있을 수 없으니 저절로 "빈 바다"로 보여 줘요
// 배 하나는 { row, col, vertical }: 맨 왼쪽 위 칸(0부터)과 방향이에요. 길이는 FLEET의 같은 번호예요.

export const SIZE = 8;
export const CELLS = SIZE * SIZE;
/** 배 길이(긴 것부터. 배 번호는 이 순서예요) */
export const FLEET = [4, 3, 3, 2];
/** 배가 차지하는 칸 수 */
export const SHIP_CELLS = FLEET.reduce((sum, length) => sum + length, 0);

export const cellOf = (row, col) => row * SIZE + col;
export const rowOf = (cell) => Math.floor(cell / SIZE);
export const colOf = (cell) => cell % SIZE;

/** 배가 차지하는 칸들. 바다 밖으로 나가면 null */
export function shipCells(ship, length) {
  const cells = [];
  for (let i = 0; i < length; i++) {
    const row = ship.row + (ship.vertical ? i : 0);
    const col = ship.col + (ship.vertical ? 0 : i);
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return null;
    cells.push(cellOf(row, col));
  }
  return cells;
}

const EACH_CELL = Array.from({ length: CELLS }, (_, cell) => cell);
const AROUND = EACH_CELL.map((cell) => EACH_CELL.filter((c) => c !== cell && Math.abs(rowOf(c) - rowOf(cell)) <= 1 && Math.abs(colOf(c) - colOf(cell)) <= 1));
/** 칸 둘레 8칸(바다 안쪽만) */
export const around = (cell) => AROUND[cell];

/** 배 길이마다 바다 안에 놓을 수 있는 자리 모두: { ship, cells(배가 있는 칸), zone(둘레까지: 다른 배를 놓을 수 없는 칸) } */
const PLACES = Object.fromEntries(
  FLEET.map((length) => [
    length,
    EACH_CELL.flatMap((cell) =>
      [false, true].flatMap((vertical) => {
        const ship = { row: rowOf(cell), col: colOf(cell), vertical };
        const cells = shipCells(ship, length);
        return cells ? [{ ship, cells, zone: [...new Set(cells.flatMap((c) => [c, ...around(c)]))] }] : [];
      }),
    ),
  ]),
);
export const placesOf = (length) => PLACES[length];

/**
 * 배 하나를 이 자리에 놓을 수 있는지: 바다 안이고, 다른 배와 겹치거나 닿지(대각선 포함) 않아야 해요.
 * index번 배는 빼고 봐요(옮기는 중인 배 자신)
 */
export function canPlace(fleet, index, ship) {
  const mine = shipCells(ship, FLEET[index]);
  if (!mine) return false;
  const near = new Set(mine.flatMap((c) => [c, ...around(c)]));
  return fleet.every((other, i) => i === index || !shipCells(other, FLEET[i]).some((c) => near.has(c)));
}

/** 배를 무작위로 놓아요(긴 배부터. 자리가 막히면 처음부터 다시) */
export function randomFleet(random) {
  for (;;) {
    const fleet = [];
    const blocked = new Set();
    for (const length of FLEET) {
      const spots = placesOf(length).filter(({ cells }) => !cells.some((c) => blocked.has(c)));
      if (!spots.length) break;
      const { ship, zone } = spots[Math.floor(random() * spots.length)];
      fleet.push({ ...ship });
      for (const c of zone) blocked.add(c);
    }
    if (fleet.length === FLEET.length) return fleet;
  }
}

const fleetCells = (fleet) => fleet.map((ship, i) => shipCells(ship, FLEET[i]));

/** 다 찾은 배 번호들 */
export function sunkShips(fleet, shots) {
  const fired = new Set(shots);
  return fleetCells(fleet)
    .map((cells, i) => (cells.every((c) => fired.has(c)) ? i : -1))
    .filter((i) => i >= 0);
}
export const isAllSunk = (fleet, shots) => sunkShips(fleet, shots).length === fleet.length;

/**
 * 쏜 사람이 아는 바다. 칸마다:
 * unknown 아직 모름 · miss 쏴 보니 빈 바다 · water 다 찾은 배의 둘레라 빈 바다 · hit 배를 찾음 · sunk 다 찾은 배
 */
export function marksOf(fleet, shots) {
  const marks = new Array(CELLS).fill("unknown");
  const ships = fleetCells(fleet);
  const shipAt = new Set(ships.flat());
  for (const c of shots) marks[c] = shipAt.has(c) ? "hit" : "miss";
  for (const i of sunkShips(fleet, shots))
    for (const c of ships[i]) {
      marks[c] = "sunk";
      for (const a of around(c)) if (marks[a] === "unknown") marks[a] = "water";
    }
  return marks;
}

/** 이 칸을 쏠 수 있는지(바다 안이고 아직 모르는 칸) */
export const canFire = (fleet, shots, cell) => Number.isInteger(cell) && cell >= 0 && cell < CELLS && marksOf(fleet, shots)[cell] === "unknown";

/** 쏘기: { result: "miss" | "hit" | "sunk", ship: 맞은 배 번호 또는 null, allSunk: 배를 모두 찾았는지 }. 쏠 수 없으면 null */
export function fire(fleet, shots, cell) {
  if (!canFire(fleet, shots, cell)) return null;
  const after = [...shots, cell];
  const ship = fleetCells(fleet).findIndex((cells) => cells.includes(cell));
  if (ship < 0) return { result: "miss", ship: null, allSunk: false };
  const sunk = sunkShips(fleet, after).includes(ship);
  return { result: sunk ? "sunk" : "hit", ship, allSunk: sunk && isAllSunk(fleet, after) };
}
