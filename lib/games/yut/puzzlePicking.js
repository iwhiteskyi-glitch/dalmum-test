// 오늘의 윷에서 고르기: 말과 윷 가운데 아무거나 먼저 고르고, 나머지 하나까지 정해지면 움직인다.
// 어느 윷을 남기는지가 문제라서, 여러 윷으로 나갈 수 있는 말이면 어느 윷을 쓸지까지 고르게 한다 (진짜 판은 가장 작은 윷을 쓴다).
// 계산만 하므로 자동 테스트로 확인할 수 있다.
import { ME } from "./puzzle.js";
import { FINISH_SPOT, spotOf, WAITING } from "./yut.js";
import { LOT_SIZE, lotOf, nearest, OUT_AT, SPOT_AT } from "./layout.js";
import { movableFrom } from "./picking.js";
export const NO_PICK = { from: null, result: null };
/** 움직일 수 있는 말이 하나뿐이면 골라 둔 것으로 */
export function settlePick(targets, pick) {
  const froms = movableFrom(targets);
  return pick.from === null && pick.result === null && froms.length === 1 ? { from: froms[0], result: null } : pick;
}
/** 고른 말·윷에 맞는 움직임 (아무것도 안 골랐으면 전부) */
export const fitting = (targets, pick) =>
  targets.filter(
    (t) => (pick.from === null || t.from === pick.from) && (pick.result === null || t.result === pick.result),
  );
/** 고른 말이나 윷으로 갈 수 있는 자리들. 아무것도 안 골랐으면 없다 */
export function endsOf(targets, pick) {
  if (pick.from === null && pick.result === null) return [];
  const fit = fitting(targets, pick);
  // 참먹이에 딱 서는 길과 나가는 길이 함께 있으면, 나가는 쪽을 비켜 놓는다
  const standing = fit.some((t) => t.spot === FINISH_SPOT && t.kind !== "home");
  const ends = [];
  for (const { kind, result, from, ...t } of fit) {
    const at = standing && kind === "home" ? OUT_AT : t.at;
    const same = ends.find((end) => end.at === at);
    if (same) same.moves.push({ result, from });
    else ends.push({ at, kind, moves: [{ result, from }] });
  }
  return ends;
}
/** 윷판의 at을 눌렀을 때 */
export function tapBoard(play, targets, pick, at) {
  const pieces = movableFrom(targets).map((from) =>
    from === WAITING
      ? { at: lotOf(ME, ME, play.sides.length), value: from, reach: LOT_SIZE * 0.72 }
      : { at: SPOT_AT[spotOf(from)], value: from },
  );
  const ends = endsOf(targets, pick).map((end) => ({ at: end.at, value: end }));
  // 말을 골랐으면 갈 자리가 먼저고(내 말 위로 가서 업을 때), 윷만 골랐으면 말이 먼저다
  const [first, second] = pick.from === null ? [pieces, ends] : [ends, pieces];
  const covered = new Set(first.map((one) => one.at));
  const found = nearest(at, [...first, ...second.filter((one) => !covered.has(one.at))]);
  if (found === null) return { pick: NO_PICK };
  if (typeof found !== "number") {
    if (found.moves.length === 1) return { go: found.moves[0] };
    // 한 자리로 가는 방법이 여럿: 말을 골랐으면 어느 윷인지, 윷을 골랐으면 어느 말인지 정해야 한다
    return pick.from === null ? { pick } : { ask: found.moves.map((move) => move.result) };
  }
  // 윷을 고르고 말을 누르거나, 힌트가 가리킨 말을 누르면 간다
  const wanted = pick.from === null || pick.from === found ? pick.result : null;
  if (wanted !== null && targets.some((t) => t.from === found && t.result === wanted))
    return { go: { result: wanted, from: found } };
  // 고른 말을 한 번 더 누르면, 갈 길이 하나일 때 바로 간다
  const ways = targets.filter((t) => t.from === found);
  if (pick.from === found && ways.length === 1) return { go: { result: ways[0].result, from: found } };
  return { pick: { from: found, result: null } };
}
/** 나온 윷을 눌렀을 때: 말을 골라 두었으면 그 윷으로 가고, 아니면 윷부터 고른다 (한 번 더 누르면 취소) */
export function tapThrow(targets, pick, result) {
  if (pick.from !== null && targets.some((t) => t.from === pick.from && t.result === result))
    return { go: { result, from: pick.from } };
  return { pick: pick.from === null && pick.result === result ? NO_PICK : { from: null, result } };
}
