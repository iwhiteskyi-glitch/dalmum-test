// 윷놀이 컴퓨터: 판과 모인 윷만 보고 어느 윷을 어느 말에 쓸지 정한다.
// 속임수는 없다: 다음에 나올 윷은 모르고, 컴퓨터라고 좋은 윷이 더 나오지도 않는다.
// 생각하는 법: 말들이 어떻게 놓였든 "다 나가려면 평균 몇 번 더 던져야 하는지"(남은 던지기)로 바꿔서,
// 내 것은 적고 상대 것은 많아지는 쪽을 고른다. 잡기·업기·지름길·나기를 모두 이 숫자 하나로 견줄 수 있다.
//  - 위험: 상대가 바로 잡을 수 있는 말은, 잡힐 확률만큼 손해로 친다
//  - 계획: 모인 윷이 여럿이면 쓰는 순서까지 따진다
// 단계(1~10)는 이것들을 얼마나 잘하는지로 나눈다 (LEVELS). 화면을 모르는 순수 계산만 둔다.
import { choicesOf } from "./game.js";
import { allHome, HOME, movePieces, movesFor, spotOf, SPOTS, stepsLeft, throwChances, WAITING, walk } from "./yut.js";
/**
 * 단계(1~10)의 컴퓨터
 *  - slip: 수마다 값을 이만큼까지 멋대로 더한다 (던지기 몇 번만큼 엉뚱한 수를 두는지)
 *  - care: 잡힐 위험을 얼마나 크게 보는지 (0이면 뒤를 안 본다)
 *  - plan: 모인 윷을 몇 개까지 미리 써 보는지
 * 단계끼리 겨룬 결과는 scripts/games/check-yut.mjs가 보여 준다. 숫자를 바꾸면 페이지·FAQ에 쓴 설명도 다시 볼 것
 */
export const LEVELS = [
  { slip: 60, care: 0, plan: 1 },
  { slip: 18, care: 0, plan: 1 },
  { slip: 9.3, care: 0, plan: 1 },
  { slip: 5.3, care: 0, plan: 1 },
  { slip: 3.5, care: 0, plan: 1 },
  { slip: 4.4, care: 1, plan: 2 },
  { slip: 3.3, care: 1, plan: 2 },
  { slip: 2.4, care: 1, plan: 2 },
  { slip: 1.5, care: 2, plan: 3 },
  { slip: 0.1, care: 2, plan: 3 },
];
export const BOT_LEVELS = LEVELS.length;
/** 이기는 수의 값 (다른 무엇보다 크다) */
const WIN = 1000;
/** 잡으면 한 번 더 던지는 덤의 값. 값의 단위가 던지기 수라서 딱 1 */
const EXTRA_THROW = 1;
/** 내가 상대를 잡을 수 있는 자리에 있는 것은, 정말 잡은 것의 절반만 친다 (다음 차례까지 그대로일지 모른다) */
const CHASE = 0.5;
/** 빽도가 있는 판과 없는 판의 표. 처음 쓸 때 한 번 계산해 둔다 */
const tables = new Map();
/** 가장 잘 움직였을 때 둘이 나가기까지 평균 몇 번 던지는지를, 둘의 자리마다 모두 세어 둔다 */
function costsFor(back) {
  const ready = tables.get(back);
  if (ready) return ready;
  const chances = throwChances(back);
  const places = [HOME, WAITING];
  for (const place of places) {
    for (const { result } of chances) {
      const to = walk(place, result);
      if (to !== null && !places.includes(to)) places.push(to);
    }
  }
  // 도착에 가까운 자리부터 세면 몇 번만 훑어도 값이 맞는다 (뒤로 가는 것은 빽도뿐이라)
  places.sort((a, b) => stepsLeft(a) - stepsLeft(b));
  const count = places.length;
  const indexOf = new Map(places.map((place, i) => [place, i]));
  const home = indexOf.get(HOME);
  const waiting = indexOf.get(WAITING);
  const spots = places.map(spotOf);
  const next = places.map((place) =>
    chances.map(({ result }) => {
      const to = walk(place, result);
      return to === null ? -1 : indexOf.get(to);
    }),
  );
  const cost = new Float64Array(count * count);
  /** a의 말을 이 윷으로 움직인 뒤의 값. 못 움직이면 Infinity */
  const after = (a, b, k) => {
    const to = next[a][k];
    if (to < 0) return Infinity;
    // 업은 둘은 함께 가고, 멈춘 자리에 다른 말이 있으면 그때부터 함께다
    const together = (a === b && a !== waiting) || (spots[to] !== null && spots[to] === spots[b]);
    return cost[to * count + (together ? to : b)];
  };
  for (let change = 1; change > 0.001;) {
    change = 0;
    for (let a = 0; a < count; a++) {
      for (let b = 0; b <= a; b++) {
        if (a === home && b === home) continue;
        let throws = 1;
        let stuck = 0;
        for (let k = 0; k < chances.length; k++) {
          const best = Math.min(after(a, b, k), a === b ? Infinity : after(b, a, k));
          if (best === Infinity) stuck += chances[k].chance;
          else throws += chances[k].chance * best;
        }
        const value = throws / (1 - stuck);
        change = Math.max(change, Math.abs(value - cost[a * count + b]));
        cost[a * count + b] = value;
        cost[b * count + a] = value;
      }
    }
  }
  const two = (a, b) => cost[indexOf.get(a) * count + indexOf.get(b)];
  const costs = { one: (place) => two(place, HOME), two };
  tables.set(back, costs);
  return costs;
}
/** 따로 움직이는 무리들의 자리 (업은 말은 하나로, 안 오른 말은 하나하나, 나간 말은 빼고) */
const groupsOf = (mine) =>
  mine.filter((place, i) => place !== HOME && (place === WAITING || mine.indexOf(place) === i));
/**
 * 말이 모두 나가기까지 평균 몇 번 더 던지는지. 둘까지는 정확한 값이고, 셋부터는
 * 가장 느린 둘의 값에 나머지를 조금씩 더한 어림이다 (14만 9천 가지를 다 센 표에 맞춘 무게. 평균 0.3번쯤 다르다)
 */
function costOf(mine, { one, two }) {
  const [a = HOME, b = HOME, c, d] = groupsOf(mine).sort((x, y) => one(y) - one(x));
  if (c === undefined) return two(a, b);
  if (d === undefined) return 0.941 * two(a, b) + 0.32 * one(c) + 0.441;
  return 0.941 * two(a, b) + 0.167 * one(c) + 0.272 * one(d) + 0.86;
}
// ── 고르기 ──
/** 모인 윷 가운데 무엇을 어느 말에 쓸지. 쓸 수 있는 게 없으면 null */
export function pickMove(play, level, random) {
  const { slip, care, plan } = LEVELS[Math.min(BOT_LEVELS, Math.max(1, level)) - 1];
  const me = play.turn;
  const rivals = play.sides.flatMap((places, i) => (i !== me && places.length > 0 ? [i] : []));
  const costs = costsFor(play.rules.back);
  const chances = throwChances(play.rules.back);
  // 안 움직인 편의 말 목록은 그대로라, 한 번 센 값을 다시 쓴다
  const costMemo = new Map();
  const cost = (places) => {
    const value = costMemo.get(places) ?? costOf(places, costs);
    costMemo.set(places, value);
    return value;
  };
  const hitMemo = new Map();
  /** 이 말들이 한 번 던져서 자리마다 멈출 수 있는 확률 */
  const hits = (places) => {
    const ready = hitMemo.get(places);
    if (ready) return ready;
    const chanceAt = Array(SPOTS).fill(0);
    const groups = groupsOf(places);
    for (const { result, chance } of chances) {
      const reached = new Set();
      for (const place of groups) {
        const to = walk(place, result);
        const spot = to === null ? null : spotOf(to);
        if (spot !== null) reached.add(spot);
      }
      for (const spot of reached) chanceAt[spot] += chance;
    }
    hitMemo.set(places, chanceAt);
    return chanceAt;
  };
  /** 다음 한 번에 잡혀서 잃는 것의 평균 (늘어나는 던지기 수 + 상대가 얻는 한 번 더) */
  const risk = (places, hunters) => {
    let loss = 0;
    for (const place of groupsOf(places)) {
      const spot = spotOf(place);
      if (spot === null) continue;
      const caught = 1 - hunters.reduce((safe, hunter) => safe * (1 - hits(hunter)[spot]), 1);
      if (caught === 0) continue;
      const sentBack = places.map((p) => (p === place ? WAITING : p));
      loss += caught * (costOf(sentBack, costs) - cost(places) + EXTRA_THROW);
    }
    return loss;
  };
  /** 내 차례가 이 모양으로 끝나면 얼마나 좋은지 */
  const worth = (sides) => {
    const mine = sides[me];
    let value = -cost(mine);
    if (care > 0) {
      value -=
        care *
        risk(
          mine,
          rivals.map((i) => sides[i]),
        );
      for (const i of rivals) value += CHASE * risk(sides[i], [mine]);
    }
    for (const i of rivals) value += cost(sides[i]);
    return value;
  };
  /** 남은 윷을 가장 좋게 썼을 때의 값. left개까지만 따진다 (윷이 많이 모이면 경우가 너무 많아진다) */
  const bestOf = (sides, tray, left) => {
    let best = -Infinity;
    if (left > 0) {
      for (const result of new Set(tray)) {
        for (const { from } of movesFor(sides[me], result)) {
          best = Math.max(best, valueOf(sides, tray, result, from, left));
        }
      }
    }
    return best === -Infinity ? worth(sides) : best;
  };
  const valueOf = (sides, tray, result, from, left) => {
    const moved = movePieces(sides, me, from, result);
    if (allHome(moved.sides[me])) return WIN;
    const at = tray.indexOf(result);
    const rest = tray.filter((_, i) => i !== at);
    return bestOf(moved.sides, rest, left - 1) + (moved.caught ? EXTRA_THROW : 0);
  };
  let best = null;
  let bestValue = -Infinity;
  for (const { result, from } of choicesOf(play)) {
    const value = valueOf(play.sides, play.tray, result, from, plan) + random() * slip;
    if (value > bestValue) {
      best = { result, from };
      bestValue = value;
    }
  }
  return best;
}
