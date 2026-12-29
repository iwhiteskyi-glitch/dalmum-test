// 컴퓨터와 대결하는 한 판의 진행: 배를 숨기면 시작하고, 늘 내가 먼저 번갈아 한 칸씩 쏴요. 화면 없이 계산만 해요.
// 쏜 결과를 보고 되돌리면 반칙이라 무르기는 없어요.
import { chooseShot, hideFleet } from "./ai.js";
import { fire, marksOf } from "./sea.js";

export const ME = 0;
export const BOT = 1;
/** 이 횟수 안에 상대 배를 다 찾고 이기면 ★ */
export const STAR_SHOTS = 30;

/** 새 판. fleets·shots는 [나, 컴퓨터] 순서이고, shots[ME]는 내가 컴퓨터 바다에 쏜 칸이에요 */
export const newGame = (myFleet, level, random = Math.random) => ({
  fleets: [myFleet, hideFleet(level, random)],
  shots: [[], []],
  turn: ME,
  winner: null,
  /** 방금 쏜 것 { side, cell, result, ship } */
  last: null,
});

/** side가 상대 바다의 cell을 쏴요. 차례가 아니거나 쏠 수 없는 칸이면 null */
export function shoot(game, side, cell) {
  if (game.winner !== null || game.turn !== side) return null;
  const shot = fire(game.fleets[1 - side], game.shots[side], cell);
  if (!shot) return null;
  const shots = [...game.shots];
  shots[side] = [...shots[side], cell];
  return {
    ...game,
    shots,
    turn: 1 - side,
    winner: shot.allSunk ? side : null,
    last: { side, cell, result: shot.result, ship: shot.ship },
  };
}

/** 컴퓨터가 쏠 칸: 나처럼 자기가 쏜 결과만 보고 골라요 */
export const botCell = (game, level, random = Math.random) => chooseShot(marksOf(game.fleets[ME], game.shots[BOT]), level, random);
