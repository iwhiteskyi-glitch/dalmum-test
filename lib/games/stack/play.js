// 비행기오락실 앱 src/games/stack/play.ts를 옮겼어요(tsc로 JS로 바꿈). 힌트만 사이트에서 고쳤어요.
// 층층 짝꿍 한 판 진행: 판과 함께 타일마다 이름표(id), 남은 힌트·섞기 수를 들고 다닌다.
// 화면이 이름표로 같은 타일을 알아보고, 섞을 때 제자리에서 새 자리로 날아가게 그린다.
// (연결 방식과 상관없는 순수한 계산)
import { findWay, powerPartner } from "./solver.js";
import { breakPair, EMPTY, HINTS, isStuck, openPairs, removePair, reshuffle, SHUFFLES } from "./stack.js";
export function newPlay(board, hints = HINTS, shuffles = SHUFFLES) {
  const ids = board.cells.map((v, i) => (v === EMPTY ? EMPTY : i));
  return { board, ids, hintsLeft: hints, shufflesLeft: shuffles };
}
function afterRemove(play, board, a, b) {
  const removed = [a, b].map((index) => ({ id: play.ids[index], index, picture: play.board.cells[index] }));
  const ids = play.ids.slice();
  ids[a] = EMPTY;
  ids[b] = EMPTY;
  const next = { ...play, board, ids };
  return { play: next, removed, stuck: isStuck(board) };
}
/** 열린 두 타일 빼기. 뺄 수 없으면 null */
export function takePair(play, a, b) {
  const board = removePair(play.board, a, b);
  return board ? afterRemove(play, board, a, b) : null;
}
/** 파워(5콤보)로 깨기: index 타일과 같은 그림 하나를 위·양옆 상관없이 함께 없앤다. 빈자리면 null */
export function breakWithPower(play, index) {
  const partner = powerPartner(play.board, index);
  if (partner === null) return null;
  const board = breakPair(play.board, index, partner);
  return board ? afterRemove(play, board, index, partner) : null;
}
/** 섞기 한 번 쓰기. 남은 섞기가 없으면 null. 이름표도 타일을 따라가서, 화면에서 타일이 새 자리로 날아간다 */
export function shufflePlay(play, random) {
  if (play.shufflesLeft <= 0) return null;
  const { board, from } = reshuffle(play.board, random);
  return {
    ...play,
    board,
    ids: from.map((source) => (source === EMPTY ? EMPTY : play.ids[source])),
    shufflesLeft: play.shufflesLeft - 1,
  };
}
/**
 * 힌트: 빼도 끝까지 풀리는 짝 하나. 이미 순서가 꼬여 그런 짝이 없으면, 섞기가 남았을 때는 pair를 null로 돌려줘요
 * (화면이 "섞기를 눌러 보세요"라고 알려요. 이때 힌트는 줄지 않아요). 섞기도 없으면 뺄 수 있는 아무 짝.
 * 힌트가 없거나 뺄 짝이 없으면 null
 */
export function takeHint(play, options) {
  const pairs = openPairs(play.board);
  if (play.hintsLeft <= 0 || !pairs.length) return null;
  const pair = findWay(play.board, options);
  if (!pair && play.shufflesLeft > 0) return { play, pair: null };
  return { play: { ...play, hintsLeft: play.hintsLeft - 1 }, pair: pair ?? pairs[0] };
}
