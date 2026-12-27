// 오늘의 윷 (오늘의 퍼즐): 운이 없는 묘수풀이. 이미 나와 있는 윷을 어느 말에 어떤 차례로 쓸지 골라 내 말을 모두 내보낸다.
// - 던지지 않는다. 윷·모를 써도 한 번 더가 없다
// - 상대 말은 움직이지 않고, 저마다 덤(윷 하나)을 달고 있다. 잡으면 그 윷을 받는다 ("잡으면 한 번 더"를 운 없이 바꾼 것)
// - 움직이기·지름길·업기·잡기는 진짜 판과 똑같다 (yut.js)
// 문제는 앱의 scripts/make-yut-puzzles.mjs가 만든 것을 public/games/puzzles/yut.json에 담았다: 덤까지 윷을 모두 써야만 풀린다.
import { choicesOf } from "./game.js";
import { allHome, BACK, isOnBoard, movePieces, movesFor, placeOn, WAITING } from "./yut.js";
/** 퍼즐에서 내 편 (늘 내 차례다). 다른 한 편은 덤을 단 상대 말들 */
export const ME = 0;
const RIVAL = 1;
/** 문제 글자: 내 말 자리(w는 대기) / 상대 말 자리:덤 / 나온 윷. 빽도는 b. 예) "w,27/22:1/1344" */
export function startPuzzle(text) {
  const [mine, rivals, tray] = text.split("/");
  const placeOf = (spot) => (spot === "w" ? WAITING : placeOn(Number(spot)));
  const throwFrom = (letter) => (letter === "b" ? BACK : Number(letter));
  const foes = rivals.split(",").map((rival) => rival.split(":"));
  const places = mine.split(",").map(placeOf);
  return {
    rules: { pieces: places.length, back: true },
    sides: [places, foes.map(([spot]) => placeOf(spot))],
    gifts: foes.map(([, gift]) => throwFrom(gift)),
    turn: ME,
    throws: 0,
    tray: [...tray].map(throwFrom),
    seq: 0,
    last: null,
    winner: null,
  };
}
/** 윷 하나를 쓴 뒤의 판과 남은 윷. 잡은 말의 덤은 맨 뒤에 붙는다 */
function spend(sides, tray, gifts, { result, from }) {
  const used = tray.indexOf(result);
  const moved = used < 0 ? null : movePieces(sides, ME, from, result);
  if (!moved) return null;
  const got = gifts.filter((_, k) => isOnBoard(sides[RIVAL][k]) && !isOnBoard(moved.sides[RIVAL][k]));
  return { ...moved, tray: [...tray.filter((_, i) => i !== used), ...got], got };
}
/** 윷 하나를 from 자리의 말에 쓴다. 쓸 수 없으면 null */
export function playPuzzle(play, move) {
  const next = play.winner === null ? spend(play.sides, play.tray, play.gifts, move) : null;
  if (!next) return null;
  const { sides, tray, to, carried, joined, caught } = next;
  return {
    ...play,
    sides,
    tray,
    seq: play.seq + 1,
    last: { kind: "move", side: ME, ...move, to, carried, joined, caught, wasted: [] },
    winner: allHome(sides[ME]) ? ME : null,
  };
}
/** 아직 달려 있는 덤: 상대 말이 선 자리와 윷 */
export const giftsOn = ({ sides, gifts }) =>
  sides[RIVAL].flatMap((place, k) => (isOnBoard(place) ? [{ place, gift: gifts[k] }] : []));
/** 말이 남았는데 더 쓸 수 있는 윷이 없는지 */
export const isStuck = (play) => play.winner === null && choicesOf(play).length === 0;
/** 지금 판에서 모두 내보내는 차례. 여기서는 더 풀 수 없으면 null (힌트) */
export function answerFrom(play) {
  const dead = new Set();
  const search = (sides, tray) => {
    if (allHome(sides[ME])) return [];
    // 말끼리, 윷끼리는 차례가 달라도 같은 판이다
    const key = `${[...sides[ME]].sort().join()}|${sides[RIVAL].map(isOnBoard).join()}|${[...tray].sort().join()}`;
    if (dead.has(key)) return null;
    for (const result of new Set(tray)) {
      for (const { from } of movesFor(sides[ME], result)) {
        const next = spend(sides, tray, play.gifts, { result, from });
        const rest = search(next.sides, next.tray);
        if (rest) return [{ result, from }, ...rest];
      }
    }
    dead.add(key);
    return null;
  };
  return search(play.sides, play.tray);
}
