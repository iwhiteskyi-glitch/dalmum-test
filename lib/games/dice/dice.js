// 족보 주사위 규칙: 주사위 5개를 한 차례에 3번까지 굴려 점수판 12칸 중 빈칸 하나에 적는다.
// 위쪽 숫자 칸(1~6) 합이 63점 이상이면 보너스 35점. 12칸이 다 차면 끝이고 총점이 높은 쪽이 이긴다.
// 화면·연결을 모르는 순수 계산만 둔다 (방·혼자 하기·오늘의 주사위가 함께 쓴다).
export const DICE_COUNT = 5;
/** 한 차례에 굴릴 수 있는 횟수 */
export const ROLLS_PER_TURN = 3;
/** 점수판 칸 (보여 주는 순서). 위쪽 6칸은 숫자 칸, 아래쪽 6칸은 족보 칸 */
export const CATEGORIES = [
  "ones",
  "twos",
  "threes",
  "fours",
  "fives",
  "sixes",
  "choice",
  "four",
  "full",
  "small",
  "large",
  "five",
];
export const UPPER = ["ones", "twos", "threes", "fours", "fives", "sixes"];
export const LOWER = ["choice", "four", "full", "small", "large", "five"];
/** 위쪽 합이 이만큼이면 보너스 (숫자마다 3개씩이면 딱 63) */
export const BONUS_LINE = 63;
export const BONUS = 35;
export const SMALL_STRAIGHT = 15;
export const LARGE_STRAIGHT = 30;
export const FIVE_OF_A_KIND = 50;
const sum = (dice) => dice.reduce((a, b) => a + b, 0);
/** 눈마다 몇 개인지 (index 1~6) */
function counts(dice) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d]++;
  return c;
}
/** 이어진 눈이 가장 길게 몇 개인지 (같은 눈은 하나로) */
function longestRun(dice) {
  const c = counts(dice);
  let best = 0;
  let run = 0;
  for (let face = 1; face <= 6; face++) {
    run = c[face] > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
export const isValidDice = (dice) =>
  dice.length === DICE_COUNT && dice.every((d) => Number.isInteger(d) && d >= 1 && d <= 6);
/** 이 주사위를 이 칸에 적으면 몇 점인지 (족보가 안 맞으면 0) */
export function scoreFor(category, dice) {
  const c = counts(dice);
  const most = Math.max(...c);
  const upper = UPPER.indexOf(category);
  if (upper >= 0) return c[upper + 1] * (upper + 1);
  switch (category) {
    case "choice":
      return sum(dice);
    case "four":
      return most >= 4 ? sum(dice) : 0;
    case "full":
      // 셋·둘. 다섯 같은 것도 된다 (2026-11-20 결정: 아이들이 헷갈리지 않게)
      return most === 5 || (c.includes(3) && c.includes(2)) ? sum(dice) : 0;
    case "small":
      return longestRun(dice) >= 4 ? SMALL_STRAIGHT : 0;
    case "large":
      return longestRun(dice) === 5 ? LARGE_STRAIGHT : 0;
    case "five":
      return most === 5 ? FIVE_OF_A_KIND : 0;
  }
  return 0;
}
export const upperSum = (sheet) => UPPER.reduce((total, cat) => total + (sheet[cat] ?? 0), 0);
export const bonusOf = (sheet) => (upperSum(sheet) >= BONUS_LINE ? BONUS : 0);
/** 보너스까지 남은 점수 (이미 받았으면 0) */
export const bonusLeft = (sheet) => Math.max(0, BONUS_LINE - upperSum(sheet));
export const totalOf = (sheet) => CATEGORIES.reduce((total, cat) => total + (sheet[cat] ?? 0), 0) + bonusOf(sheet);
export const openCategories = (sheet) => CATEGORIES.filter((cat) => sheet[cat] === undefined);
export const isSheetFull = (sheet) => openCategories(sheet).length === 0;
/** 지금까지 적은 칸 수 = 끝낸 차례 수 */
export const turnsDone = (sheet) => CATEGORIES.length - openCategories(sheet).length;
export const newTurn = () => ({
  dice: [1, 2, 3, 4, 5],
  held: [false, false, false, false, false],
  rolls: 0,
});
export const canRoll = (turn) => turn.rolls < ROLLS_PER_TURN && turn.held.some((h) => !h);
/** 굴리기: 찜하지 않은 자리만 새 눈. face(자리)가 그 자리의 새 눈을 준다 (오늘의 주사위는 날짜로 정한 눈) */
export function rollTurn(turn, face) {
  if (!canRoll(turn)) return turn;
  // 첫 굴리기는 찜이 없다 (처음 주사위는 그림일 뿐)
  const held = turn.rolls === 0 ? turn.held.map(() => false) : turn.held;
  return {
    dice: turn.dice.map((d, slot) => (held[slot] ? d : face(slot))),
    held,
    rolls: turn.rolls + 1,
  };
}
/** 그냥 아무 눈 (방·혼자 하기) */
export const randomFace =
  (random = Math.random) =>
  () =>
    1 + Math.floor(random() * 6);
/** 찜 켜고 끄기: 한 번이라도 굴린 뒤, 더 굴릴 수 있을 때만 */
export function toggleHold(turn, slot) {
  if (turn.rolls === 0 || turn.rolls >= ROLLS_PER_TURN || slot < 0 || slot >= DICE_COUNT) return turn;
  return { ...turn, held: turn.held.map((h, i) => (i === slot ? !h : h)) };
}
/** 칸에 적을 수 있는지: 한 번이라도 굴렸고, 빈칸이어야 */
export const canWrite = (sheet, turn, category) => turn.rolls > 0 && sheet[category] === undefined;
/** 칸에 적기 (못 적으면 그대로) */
export function writeScore(sheet, turn, category) {
  if (!canWrite(sheet, turn, category)) return sheet;
  return { ...sheet, [category]: scoreFor(category, turn.dice) };
}
/** 빈칸 중 지금 가장 점수가 높은 칸 (차례 시간이 다 됐을 때 저절로 적는 곳). 같으면 앞 칸 */
export function bestOpenCategory(sheet, dice) {
  const open = openCategories(sheet);
  let best = open[0];
  for (const cat of open) if (scoreFor(cat, dice) > scoreFor(best, dice)) best = cat;
  return best;
}
