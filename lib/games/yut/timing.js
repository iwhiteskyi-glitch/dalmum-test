// 윷놀이 연출 시간. 화면(연출)과 컴퓨터가 같은 값을 보게 한곳에 둔다.
import { FINISH_SPOT, HOME, pathOf, WAITING } from "./yut.js";
// ── 던지기 ──
/** 윷가락마다 떨어지는 때. 마지막 하나는 늦게 떨어져서 가슴 졸이게 */
export const STICK_LANDS_MS = [680, 790, 900, 1130];
/** 다 떨어져서 결과를 보여 주는 때 */
export const LANDED_MS = 1250;
/** 결과를 보여 주는 시간: 보통, 윷·모 */
const RESULT_MS = 550;
const RESULT_AGAIN_MS = 950;
/** 쓸 말이 없어서 버린 윷이 있으면 조금 더 */
const WASTED_MS = 900;
// ── 움직이기 ──
/** 떠나기 전: 어디로 가는지 잠깐 보여 준다 */
export const LEAD_MS = 160;
/** 주기장에서 출발 자리까지, 한 칸, 참먹이를 지나 날아가기 */
const ENTER_MS = 260;
const HOP_MS = 190;
const EXIT_MS = 380;
/** 멈춘 뒤: 그냥, 업기, 났을 때, 잡기 (잡힌 말이 튕겨 돌아가는 시간) */
const SETTLE_MS = 160;
const JOIN_MS = 420;
const HOME_MS = 420;
export const CAUGHT_MS = 620;
/** 지나갈 자리와 걸리는 시간. 판에 새로 오르는 말은 출발 자리부터 */
export function legsOf(from, result) {
  const legs = pathOf(from, result).map((spot) => ({ spot, ms: spot === HOME ? EXIT_MS : HOP_MS }));
  return from === WAITING ? [{ spot: FINISH_SPOT, ms: ENTER_MS }, ...legs] : legs;
}
/** 움직이기 시작해서 멈출 자리에 닿는 때 */
export const landMs = (event) => legsOf(event.from, event.result).reduce((sum, leg) => sum + leg.ms, LEAD_MS);
/** 이 일의 연출이 끝나서 다음으로 넘어가도 되는 때 */
export function eventMs(event) {
  const wasted = event.wasted.length > 0 ? WASTED_MS : 0;
  if (event.kind === "throw") return LANDED_MS + (event.again ? RESULT_AGAIN_MS : RESULT_MS) + wasted;
  const after = event.caught ? CAUGHT_MS : event.to === HOME ? HOME_MS : event.joined > 0 ? JOIN_MS : SETTLE_MS;
  return landMs(event) + after + wasted;
}
