// 말 고르기: 손가락이 닿은 곳으로 "어느 말을 어느 자리로"를 정한다.
// 처음 누르면 말을 고르고(갈 자리가 보인다), 한 번 더 누르거나 갈 자리를 누르면 간다. 계산만 하므로 자동 테스트로 확인할 수 있다.
import { choicesOf } from "./game.js";
import { BACK, FINISH_SPOT, HOME, movePieces, pathOf, spotOf, WAITING } from "./yut.js";
import { LOT_SIZE, lotOf, nearest, OUT_AT, SPOT_AT } from "./layout.js";
import { pieceKey } from "./motion.js";
/**
 * 나온 윷을 같은 것끼리 모은다 (윷·모가 이어지면 여러 개가 쌓인다).
 * 쓰는 순서는 상관없어서 늘 도·개·걸·윷·모·빽도 차례로 둔다. 하나를 써도 나머지가 자리를 바꾸지 않는다
 */
export const groupTray = (tray) =>
  [1, 2, 3, 4, 5, BACK]
    .map((result) => ({ result, count: tray.filter((one) => one === result).length }))
    .filter(({ count }) => count > 0);
/** 지금 할 수 있는 움직임 전부 (작은 윷부터) */
export function everyTarget(play) {
  return [...choicesOf(play)]
    .sort((a, b) => a.result - b.result)
    .map(({ result, from, to }) => {
      const spot = to === HOME ? FINISH_SPOT : spotOf(to);
      const { caught, joined } = movePieces(play.sides, play.turn, from, result);
      const kind = to === HOME ? "home" : caught ? "catch" : joined > 0 ? "stack" : "go";
      return { result, from, spot, at: SPOT_AT[spot], kind };
    });
}
/** 고를 수 있는 움직임. 같은 말이 같은 자리로 가면(어느 윷이든 나는 때) 가장 작은 윷만 남긴다 */
export const targetsOf = (play) =>
  everyTarget(play).filter(
    (t, i, all) => t.kind !== "home" || all.findIndex((o) => o.from === t.from && o.kind === "home") === i,
  );
/** 고를 수 있는 말들 (업은 말은 하나로) */
export const movableFrom = (targets) => [...new Set(targets.map((t) => t.from))];
/** 고른 말이 갈 수 있는 자리들. 안 골랐으면 눈여겨볼 자리(잡기·업기·도착)만 한 자리에 하나씩 */
export function shownTargets(targets, picked) {
  if (picked !== null) {
    const ends = targets.filter((t) => t.from === picked);
    // 작은 윷으로는 참먹이에 딱 서고 큰 윷으로는 날 수 있으면, 나가는 쪽을 비켜 놓는다
    const standing = ends.some((t) => t.spot === FINISH_SPOT && t.kind !== "home");
    return ends.map((t) => (standing && t.kind === "home" ? { ...t, at: OUT_AT } : t));
  }
  return targets.filter(
    (t, i) => t.kind !== "go" && targets.findIndex((o) => o.spot === t.spot && o.kind !== "go") === i,
  );
}
/** 윷판에서 반짝일 말의 이름표: 업은 말은 맨 아래 하나만, 주기장에서는 나갈 차례인 말 하나 */
export const keyOf = (play, from) => pieceKey(play.turn, play.sides[play.turn].indexOf(from));
/**
 * 고른 말에서 갈 자리까지 이어 보일 길.
 * 앞으로 가는 길은 가장 먼 윷의 길 하나면 된다 (더 가까운 갈 자리는 그 길 위에 있다). 빽도가 있으면 뒤로 가는 길도 하나
 */
export function trailsOf(targets, picked) {
  if (picked === null) return [];
  const ends = shownTargets(targets, picked);
  const farthest = ends.reduce((best, t) => (t.result > 0 && (!best || t.result > best.result) ? t : best), null);
  return [farthest, ends.find((t) => t.result < 0) ?? null].flatMap((end) => {
    if (!end) return [];
    // 나는 말의 길은 표시한 자리에서 끝난다 (참먹이나, 비켜 놓은 나가는 자리)
    const points = pathOf(picked, end.result).map((spot) => (spot === HOME ? end.at : SPOT_AT[spot]));
    return [{ points: points.filter((point, i) => point !== points[i - 1]), back: end.result < 0 }];
  });
}
/** 윷판의 at을 눌렀을 때 할 일 */
export function tapAt(play, me, targets, picked, at) {
  const ends = shownTargets(targets, picked);
  const endSpots = new Set(ends.map((t) => t.spot));
  const pieces = movableFrom(targets).map((from) => {
    const waiting = from === WAITING;
    return {
      at: waiting ? lotOf(play.turn, me, play.sides.length) : SPOT_AT[spotOf(from)],
      // 주기장은 넓어서 어디를 눌러도 되게
      reach: waiting ? LOT_SIZE * 0.72 : undefined,
      value: { pick: from },
      spot: waiting ? null : spotOf(from),
    };
  });
  if (picked === null) {
    // 갈 자리를 먼저 눌러도 그리로 갈 말을 골라 준다. 거기에 내 말이 서 있으면 그 말을 고른 것으로 본다
    const spots = new Set(pieces.map((p) => p.spot));
    const hints = ends.filter((t) => !spots.has(t.spot));
    return (
      nearest(at, [...pieces, ...hints.map((t) => ({ at: t.at, value: { pick: t.from } }))]) ?? {
        pick: null,
      }
    );
  }
  // 말을 고른 뒤에는 갈 자리가 먼저다 (내 말 위로 가서 업을 때)
  const found = nearest(at, [
    ...pieces.filter((p) => p.spot === null || !endSpots.has(p.spot)),
    ...ends.map((t) => ({ at: t.at, value: { go: t } })),
  ]);
  if (!found) return { pick: null };
  // 고른 말을 한 번 더 누르면, 갈 자리가 하나일 때 바로 간다
  if ("pick" in found && found.pick === picked && ends.length === 1) return { go: ends[0] };
  return found;
}
