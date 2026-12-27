// 윷놀이 규칙: 윷 4개를 던져 나온 만큼 말을 움직여, 내 편 말을 모두 먼저 내보내면 이긴다.
// - 윷: 배(평평한 쪽)가 나온 개수만큼 간다 (도 1·개 2·걸 3·윷 4, 모두 등이면 모 5). 표시된 하나만 배면 빽도(뒤로 1)
// - 판: 자리 29개. 모서리나 가운데에 딱 멈추면 다음부터 지름길로 간다 (길은 고르지 않는다)
// - 멈춘 자리에 내 편 말이 있으면 업고(함께 움직임), 상대 말이 있으면 잡는다(그 말은 처음으로)
// - 참먹이(도착 자리)를 지나야 난다. 딱 서면 한 칸이라도 더 가야 한다
// 자세한 규칙: docs/윷놀이_규칙초안.md (2026-12-20 사용자가 추천대로 정함). 연결 방식과 상관없는 순수한 계산만 한다.
export const BACK = -1;
/** 윷가락 하나가 배로 떨어질 확률. 진짜 윷처럼 반반보다 조금 높다 (걸·개가 흔하고 모가 가장 드물다) */
export const FLAT_CHANCE = 0.54;
export function tossSticks(random) {
  const flat = () => random() < FLAT_CHANCE;
  return [flat(), flat(), flat(), flat()];
}
/** 떨어진 모양 → 결과. back이 false면 빽도 없이 하는 판 (표시된 가락도 그냥 도) */
export function throwOf(sticks, back) {
  const flats = sticks.filter(Boolean).length;
  if (flats === 0) return 5;
  if (flats === 1 && sticks[0] && back) return BACK;
  return flats;
}
/** 윷·모는 한 번 더 던진다 */
export const throwsAgain = (result) => result >= 4;
/** 결과마다 나올 확률 (컴퓨터가 잡힐 위험을 따질 때) */
export function throwChances(back) {
  const p = FLAT_CHANCE;
  const q = 1 - p;
  const one = 4 * p * q ** 3;
  return [
    { result: BACK, chance: back ? one / 4 : 0 },
    { result: 1, chance: back ? (one * 3) / 4 : one },
    { result: 2, chance: 6 * p * p * q * q },
    { result: 3, chance: 4 * p ** 3 * q },
    { result: 4, chance: p ** 4 },
    { result: 5, chance: q ** 4 },
  ];
}
// ── 윷판 ──
/** 판 위 자리 수. 0은 참먹이(출발·도착), 1~19는 둘레(시계 반대 방향), 20~28은 대각선과 가운데 */
export const SPOTS = 29;
export const FINISH_SPOT = 0;
export const CENTER_SPOT = 22;
/** 큰 자리: 네 모서리와 가운데 */
export const BIG_SPOTS = [0, 5, 10, 15, CENTER_SPOT];
const upTo = (last) => Array.from({ length: last + 1 }, (_, i) => i);
/** 길: 걸음 번호 → 자리. 0걸음은 출발, 마지막 걸음은 다시 참먹이 */
export const ROUTES = [
  // 0: 둘레를 따라
  [...upTo(19), 0],
  // 1: 첫 모서리에서 꺾어, 가운데를 지나쳐 맞은편 모서리로
  [...upTo(5), 20, 21, 22, 23, 24, 15, 16, 17, 18, 19, 0],
  // 2: 첫 모서리에서 꺾어, 가운데에 딱 멈춘 뒤 도착 쪽으로
  [...upTo(5), 20, 21, 22, 27, 28, 0],
  // 3: 둘째 모서리에서 꺾어, 가운데를 지나 도착으로
  [...upTo(10), 25, 26, 22, 27, 28, 0],
];
/** 꺾는 자리의 걸음 번호: 첫 모서리, 둘째 모서리, (첫 모서리에서 온) 가운데 */
const FIRST_CORNER = 5;
const SECOND_CORNER = 10;
const CENTER_STEP = 8;
export const WAITING = -1;
export const HOME = -2;
export const isOnBoard = (place) => place >= 0;
const routeOf = (place) => Math.floor(place / 100);
const stepOf = (place) => place % 100;
/** 판 위의 말이 있는 자리 번호 (판 밖이면 null) */
export const spotOf = (place) => (isOnBoard(place) ? ROUTES[routeOf(place)][stepOf(place)] : null);
/** 그 걸음에서 멈췄을 때의 자리: 꺾는 자리면 지름길로 갈아타고, 꺾기 전으로 물러났으면 원래 길로 돌아온다 */
function settle(route, step) {
  let r = route;
  if (r === 2 && step < CENTER_STEP) r = 1;
  if (r === 1 && step < FIRST_CORNER) r = 0;
  if (r === 3 && step < SECOND_CORNER) r = 0;
  if (r === 0 && step === FIRST_CORNER) r = 1;
  else if (r === 0 && step === SECOND_CORNER) r = 3;
  else if (r === 1 && step === CENTER_STEP) r = 2;
  return r * 100 + step;
}
/** 그 자리에 바로 놓은 말 (오늘의 윷 문제). 길이 여럿인 자리면 번호가 가장 작은 길로 온 것으로 친다 */
export function placeOn(spot) {
  const route = ROUTES.findIndex((spots) => spots.includes(spot));
  return settle(route, ROUTES[route].indexOf(spot));
}
/** 참먹이에 서 있는 자리 (도에서 빽도가 나와 뒤로 온 말). 앞으로 가는 윷이면 뭐든 난다 */
const AT_FINISH = ROUTES[0].length - 1;
/** 이 윷을 쓰면 멈출 자리. 쓸 수 없으면 null (다 나간 말, 아직 안 오른 말의 빽도) */
export function walk(place, result) {
  if (place === HOME) return null;
  if (place === WAITING) return result > 0 ? settle(0, result) : null;
  const route = routeOf(place);
  const step = stepOf(place) + result;
  if (step >= ROUTES[route].length) return HOME;
  return step <= 0 ? AT_FINISH : settle(route, step);
}
/** 지금 길로 쭉 가서 나기까지 남은 칸 수. 아직 안 오른 말은 둘레 한 바퀴 */
export function stepsLeft(place) {
  if (place === HOME) return 0;
  return place === WAITING ? ROUTES[0].length : ROUTES[routeOf(place)].length - stepOf(place);
}
/** 지나가는 자리들 (멈출 자리까지, 한 칸씩 움직이는 연출용). 나는 말은 참먹이를 지나 HOME으로 끝난다 */
export function pathOf(place, result) {
  const to = walk(place, result);
  if (to === null) return [];
  if (result < 0) return [spotOf(to)];
  const route = place === WAITING ? ROUTES[0] : ROUTES[routeOf(place)];
  const from = place === WAITING ? 0 : stepOf(place);
  const passed = route.slice(from + 1, from + result + 1);
  return to === HOME ? [...passed, HOME] : passed;
}
/** 이 윷으로 움직일 수 있는 말(업은 무리는 하나로)과 멈출 자리 */
export function movesFor(mine, result) {
  return [...new Set(mine)].flatMap((from) => {
    const to = walk(from, result);
    return to === null ? [] : [{ from, to }];
  });
}
/** side편의 from 자리 말(업은 말은 함께, 판에 없던 말은 하나만)을 움직인다. 못 움직이면 null */
export function movePieces(sides, side, from, result) {
  const mine = sides[side];
  const to = mine.includes(from) ? walk(from, result) : null;
  if (to === null) return null;
  const first = mine.indexOf(from);
  const moving = mine.map((place, i) => (from === WAITING ? i === first : place === from));
  const spot = spotOf(to);
  const onSpot = (place) => spot !== null && spotOf(place) === spot;
  let joined = 0;
  let caught = null;
  const next = sides.map((places, i) => {
    if (i === side)
      return places.map((place, k) => {
        if (moving[k]) return to;
        if (!onSpot(place)) return place;
        // 업힌 말도 방금 온 말의 길을 따른다 (함께 움직이니 자리가 똑같아야 한다)
        joined++;
        return to;
      });
    const count = places.filter(onSpot).length;
    if (count === 0) return places;
    caught = { side: i, count };
    return places.map((place) => (onSpot(place) ? WAITING : place));
  });
  return { sides: next, to, carried: moving.filter(Boolean).length, joined, caught };
}
export const homeCount = (mine) => mine.filter((place) => place === HOME).length;
export const allHome = (mine) => mine.length > 0 && homeCount(mine) === mine.length;
