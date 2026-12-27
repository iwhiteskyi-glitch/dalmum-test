// 윷판 위의 자리들이 그림에서 어디인지와 말(비행기)이 바라보는 방향. 화면 부품을 쓰지 않는 계산만 둔다.
// 단위: 윷판 한 변 = 1000. 참먹이(0번)가 오른쪽 아래이고 시계 반대 방향으로 돈다
import { CENTER_SPOT, HOME, isOnBoard, pathOf, spotOf } from "./yut.js";
export const BOARD = 1000;
const NEAR = 112;
const FAR = BOARD - NEAR;
const CENTER = [BOARD / 2, BOARD / 2];
/** 모서리 네 곳: 참먹이(오른쪽 아래)부터 시계 반대 방향 */
const CORNERS = [
  [FAR, FAR],
  [FAR, NEAR],
  [NEAR, NEAR],
  [NEAR, FAR],
];
/** a에서 b까지 n등분한 i번째 점 */
const between = (a, b, i, n) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
const third = (a, b) => [between(a, b, 1, 3), between(a, b, 2, 3)];
/** 자리 번호 → 그림 위의 점 (번호는 yut.js의 ROUTES와 같다) */
export const SPOT_AT = [
  // 0~19: 둘레
  ...CORNERS.flatMap((from, k) => [0, 1, 2, 3, 4].map((i) => between(from, CORNERS[(k + 1) % 4], i, 5))),
  // 20·21 첫 모서리 → 가운데, 22 가운데, 23·24 가운데 → 맞은편 모서리
  ...third(CORNERS[1], CENTER),
  CENTER,
  ...third(CENTER, CORNERS[3]),
  // 25·26 둘째 모서리 → 가운데, 27·28 가운데 → 참먹이
  ...third(CORNERS[2], CENTER),
  ...third(CENTER, CORNERS[0]),
];
/** 난 말이 날아가 사라지는 곳 (참먹이 너머) */
export const EXIT_AT = [BOARD + 90, BOARD + 90];
/** 참먹이에 딱 서는 자리와 나가는 자리를 함께 보여 줄 때, 나가는 쪽을 비켜 놓는 곳 */
export const OUT_AT = [FAR + 70, FAR + 70];
/** pathOf가 알려 주는 자리(또는 HOME)의 점 */
export const pointOf = (spot) => (spot === HOME ? EXIT_AT : SPOT_AT[spot]);
/** a에서 b를 바라보는 각도 (위가 0, 시계 방향) */
export const headingFrom = (a, b) => (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI;
/** 멈춰 있는 말이 바라보는 방향: 다음에 갈 칸 쪽 (판 밖의 말은 위) */
export function restHeading(place) {
  if (!isOnBoard(place)) return 0;
  return headingFrom(SPOT_AT[spotOf(place)], pointOf(pathOf(place, 1)[0]));
}
/** 지금 각도에서 덜 도는 쪽으로 돌린 새 각도 (350도 → 10도를 거꾸로 340도 돌지 않게) */
export const turnTo = (now, target) => now + ((((target - now) % 360) + 540) % 360) - 180;
/** 업은 말을 겹쳐 놓을 때 조금씩 어긋나게 (아래부터 k번째 말) */
export const stackShift = (k) => [-15 * k, -15 * k];
// ── 주기장: 아직 안 오른 말이 기다리는 곳 (대각선이 나눈 빈 삼각형 네 곳의 가운데) ──
/** 주기장 자리: 오른쪽(내 편), 위, 왼쪽, 아래. 도는 방향과 같은 순서 */
const LOT_AT = [
  [727, 500],
  [500, 273],
  [273, 500],
  [500, 727],
];
export const LOT_SIZE = 184;
/** 편의 주기장. 이 화면에서 보는 편(me)이 늘 출발 자리에 가까운 오른쪽이고, 두 편이면 서로 마주 본다 */
export function lotOf(side, me, sideCount) {
  const seat = (((side - me) % sideCount) + sideCount) % sideCount;
  return LOT_AT[sideCount === 2 ? seat * 2 : seat];
}
/** 주기장 안에서 k번째 말의 자리 (말이 count개일 때) */
export function slotShift(k, count) {
  const d = 42;
  if (count <= 1) return [0, 0];
  if (count === 2) return [k === 0 ? -d : d, 0];
  if (count === 3)
    return [
      [-d, 36],
      [d, 36],
      [0, -44],
    ][k];
  return [k % 2 === 0 ? -d : d, k < 2 ? -d : d];
}
/** 손가락이 닿은 점에서 가장 가까운 후보. 닿는 거리(reach)보다 멀면 null */
export function nearest([x, y], candidates) {
  let best = null;
  let bestDistance = Infinity;
  for (const { at, value, reach = 95 } of candidates) {
    const distance = Math.hypot(at[0] - x, at[1] - y);
    if (distance < reach && distance < bestDistance) {
      best = value;
      bestDistance = distance;
    }
  }
  return best;
}
/**
 * 꺾은선(points)을 따라 gap마다 찍은 점들 (고른 말에서 갈 자리까지 이어 보이는 화살표들).
 * 말이나 갈 자리 표시에 가리지 않게, keepOff의 점마다 그 둘레(reach) 안에는 찍지 않는다
 */
export function dotsAlong(points, gap, keepOff) {
  const lengths = points.slice(1).map((to, i) => Math.hypot(to[0] - points[i][0], to[1] - points[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const dots = [];
  let passed = 0;
  let next = gap / 2;
  lengths.forEach((length, i) => {
    for (; length > 0 && next <= passed + length; next += gap) {
      const at = between(points[i], points[i + 1], next - passed, length);
      if (keepOff.every((off) => Math.hypot(off.at[0] - at[0], off.at[1] - at[1]) >= off.reach))
        dots.push({ at, turn: headingFrom(points[i], points[i + 1]), along: next / total });
    }
    passed += length;
  });
  return dots;
}
/** 딱 멈추면 지름길로 꺾는 자리 (별을 크게 그린다) */
export const TURN_SPOTS = [5, 10, CENTER_SPOT];
