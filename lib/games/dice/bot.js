// 족보 주사위 컴퓨터 참가자: 방장 폰이 컴퓨터 대신 굴리고, 찜하고, 적는다 (생각은 ai.ts).
// 사람이 따라 볼 수 있게 한 번에 하나씩 한다: 굴리기 → 찜을 하나씩 바꾸기 → 굴리기 → … → 적기.
// 공개된 것(주사위, 점수판)만 보고 정한다. 실력은 방 설정의 botLevel (ai.ts의 단계).
import { SPIN_MS } from "../opening.js";
import { botMoveAt } from "./ai.js";
import { isSheetFull, totalOf, turnsDone } from "./dice.js";
import { isRoundOver } from "./match.js";
// 방장 폰은 0.25초마다 컴퓨터를 살핀다. 그래서 실제로는 아래 시간보다 0.25~0.5초 더 걸린다.
/** 차례가 넘어온 뒤 처음 굴리기까지 */
export const BOT_START_MS = 500;
/** 굴린 뒤 찜하거나 적기까지 (주사위가 굴러가는 0.55초 + 눈을 볼 틈) */
export const BOT_THINK_MS = 750;
/** 찜을 하나 바꾼 뒤 다음 찜이나 굴리기까지 */
export const BOT_HOLD_MS = 0;
/** 글자로 정하는 0~1 사이 수 (같은 글자면 늘 같다) */
function unitOf(key) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}
function act(match, botId) {
  const { round } = match;
  if (isRoundOver(match) || round.turn !== botId) return null;
  const { current } = round;
  const sheet = round.sheets[botId];
  // 다른 사람이 모두 끝났으면 넘어야 할 점수를 안다 (센 단계가 마지막 차례에 쓴다)
  const others = round.order.filter((id) => id !== botId).map((id) => round.sheets[id]);
  const target = others.length > 0 && others.every(isSheetFull) ? Math.max(...others.map(totalOf)) : undefined;
  // 찜을 하나씩 바꾸는 동안 여러 번 물어봐도 같은 답을 하도록, 무작위 수를 지금 주사위로 정한다
  const key = `${match.roundNumber}-${botId}-${turnsDone(sheet)}-${current.rolls}-${current.dice.join("")}`;
  let asked = 0;
  const move = botMoveAt(match.settings.botLevel, sheet, current, () => unitOf(`${key}-${asked++}`), target);
  if ("write" in move) return { type: "write", category: move.write };
  if (current.rolls > 0) {
    const slot = move.roll.findIndex((on, i) => on !== current.held[i]);
    if (slot >= 0) return { type: "hold", slot, on: move.roll[slot] };
  }
  return { type: "roll", rolls: current.rolls };
}
function delay(match) {
  const { round } = match;
  // 첫 판은 룰렛이 멈춘 뒤에
  if (round.current.rolls === 0) return (round.opening ? SPIN_MS : 0) + BOT_START_MS;
  return round.holds > 0 ? BOT_HOLD_MS : BOT_THINK_MS;
}
export const diceBot = { act, delay };
