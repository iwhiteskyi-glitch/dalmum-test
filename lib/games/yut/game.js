// 윷놀이 한 판의 흐름: 던지기 → (윷·모면 더 던지기) → 모인 윷을 말에 쓰기 → (잡으면 더 던지기) → 다음 편.
// 편이 몇이든(2~4) 같고, 한 편이 몇 사람인지는 모른다. 던진 모양은 밖에서 뽑아 넣는다.
// 비행기오락실 앱의 src/games/yut/game.ts를 그대로 옮긴 것 (yut·ai·timing·puzzle·layout·motion·picking·puzzlePicking·art도 같다).
// 판(play): { rules:{pieces,back}, sides:[[말 자리…]…], turn, throws(던질 횟수), tray(안 쓴 윷), seq(일이 생길 때마다 +1), last(방금 생긴 일), winner }
// 생긴 일(last): { kind:'throw', side, sticks, result, again, wasted } 또는 { kind:'move', side, result, from, to, carried, joined, caught, wasted }
import { allHome, movePieces, movesFor, throwOf, throwsAgain, WAITING } from "./yut.js";
/** 편마다 말 개수 (첫 번째가 기본) */
export const PIECE_OPTIONS = [4, 3, 2];
export const DEFAULT_YUT_RULES = { pieces: PIECE_OPTIONS[0], back: true };
export function newYutPlay(sideCount, rules, first = 0) {
  return {
    rules,
    sides: Array.from({ length: sideCount }, () => Array(rules.pieces).fill(WAITING)),
    turn: first,
    throws: 1,
    tray: [],
    seq: 0,
    last: null,
    winner: null,
  };
}
/** 나간 편인지 */
export const isGone = (play, side) => play.sides[side].length === 0;
const nextSide = (play) => {
  const count = play.sides.length;
  for (let i = 1; i <= count; i++) {
    const side = (play.turn + i) % count;
    if (!isGone(play, side)) return side;
  }
  return play.turn;
};
const passTurn = (play) => ({ ...play, turn: nextSide(play), throws: 1, tray: [] });
/** 모인 윷으로 할 수 있는 움직임 전부 (같은 윷이 여러 개면 한 번만) */
export function choicesOf(play) {
  if (play.winner !== null || play.throws > 0) return [];
  const mine = play.sides[play.turn];
  return [...new Set(play.tray)].flatMap((result) => movesFor(mine, result).map((move) => ({ result, ...move })));
}
/** 던질 것도 쓸 것도 없으면 다음 편으로. 쓸 말이 없는 윷은 버린다 */
function settleTurn(play, event) {
  const next = { ...play, seq: play.seq + 1, last: event };
  if (next.winner !== null || next.throws > 0 || choicesOf(next).length > 0) return next;
  return passTurn({ ...next, last: { ...event, wasted: next.tray } });
}
export const canThrow = (play) => play.winner === null && play.throws > 0;
/** 던진 윷을 판에 넣는다. 지금 던질 때가 아니면 null */
export function throwYut(play, sticks) {
  if (!canThrow(play)) return null;
  const result = throwOf(sticks, play.rules.back);
  const again = throwsAgain(result);
  return settleTurn(
    { ...play, throws: play.throws - 1 + (again ? 1 : 0), tray: [...play.tray, result] },
    { kind: "throw", side: play.turn, sticks, result, again, wasted: [] },
  );
}
/** 모인 윷 하나를 from 자리의 말에 쓴다. 쓸 수 없으면 null */
export function spendThrow(play, result, from) {
  const at = play.tray.indexOf(result);
  if (play.winner !== null || play.throws > 0 || at < 0) return null;
  const moved = movePieces(play.sides, play.turn, from, result);
  if (!moved) return null;
  const { sides, to, carried, joined, caught } = moved;
  return settleTurn(
    {
      ...play,
      sides,
      tray: play.tray.filter((_, i) => i !== at),
      // 잡으면 한 번 더 (윷·모로 잡아도)
      throws: caught ? 1 : 0,
      winner: allHome(sides[play.turn]) ? play.turn : null,
    },
    { kind: "move", side: play.turn, result, from, to, carried, joined, caught, wasted: [] },
  );
}
/** 한 편이 나감: 말을 판에서 빼고, 그 편 차례였으면 다음 편으로. 한 편만 남으면 그 편이 이긴다 */
export function dropSide(play, side) {
  if (play.winner !== null || isGone(play, side)) return play;
  const next = { ...play, sides: play.sides.map((places, i) => (i === side ? [] : places)) };
  const left = next.sides.flatMap((_, i) => (isGone(next, i) ? [] : [i]));
  if (left.length === 1) return { ...next, winner: left[0], throws: 0, tray: [] };
  return play.turn === side ? passTurn(next) : next;
}
