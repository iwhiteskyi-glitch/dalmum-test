// 족보 주사위 컴퓨터: 지금 주사위와 점수판을 보고 "무엇을 찜하고 굴릴지" 또는 "어느 칸에 적을지"를 정한다.
// 반칙은 없다: 다음에 나올 눈은 모르고, 사람과 똑같이 굴린다. 확률만 계산한다.
// 생각 방식은 두 가지이고, 단계마다 쓰는 비율과 깊이가 다르다 (LEVELS):
//  - 초보: 가장 많은 눈을 찜하고, 지금 점수가 가장 높은 칸에 적는다
//  - 계산: 무엇을 찜하면 평균적으로 가장 좋은지 모든 경우를 따진다. 얼마나 멀리 보는지(look)가 단계마다 다르다
//      look 0 = 이번 차례 점수만, look 1 = 남은 칸과 보너스까지 (aiTable.ts의 "남은 칸의 값")
//    센 단계는 마지막 차례에 이길 점수를 노린다
// 화면·연결을 모르는 순수 계산만 둔다 (방의 컴퓨터 참가자와 혼자 하기의 컴퓨터 대결이 함께 쓴다).
import { LOWER_SHIFT, LOWER_VALUES, UPPER_SHIFT, UPPER_VALUES } from "./aiTable.js";
import {
  bestOpenCategory,
  BONUS,
  BONUS_LINE,
  CATEGORIES,
  DICE_COUNT,
  ROLLS_PER_TURN,
  scoreFor,
  totalOf,
  upperSum,
} from "./dice.js";
export const LEVELS = [
  { hasty: 0.45, smart: 0, look: 0, aims: false },
  { hasty: 0.25, smart: 0, look: 0, aims: false },
  { hasty: 0.08, smart: 0, look: 0, aims: false },
  { hasty: 0, smart: 0.1, look: 0, aims: false },
  { hasty: 0, smart: 0.3, look: 0, aims: false },
  { hasty: 0, smart: 0.55, look: 0, aims: false },
  { hasty: 0, smart: 0.88, look: 0, aims: false },
  { hasty: 0, smart: 1, look: 0.1, aims: false },
  { hasty: 0, smart: 1, look: 0.45, aims: true },
  { hasty: 0, smart: 1, look: 1, aims: true },
];
export const BOT_LEVELS = LEVELS.length;
/** 초보는 지금 점수가 이만큼이면 더 굴리지 않고 적는다 */
const SIMPLE_STOP = 25;
// ── 표: 주사위 5개의 모든 경우(252가지)와 남길 수 있는 모든 조합(462가지) ──
// 주사위는 "눈마다 몇 개인지"로 나타낸다 (자리 순서는 상관없으니 경우가 크게 준다)
const KEY = [1, 6, 36, 216, 1296, 7776];
const keyOf = (v) => v.reduce((k, c, i) => k + c * KEY[i], 0);
const FACTORIAL = [1, 1, 2, 6, 24, 120];
/** 주사위 n개를 눈마다 몇 개인지로 나타낸 모든 경우 */
function countVectors(n) {
  const out = [];
  const cur = [0, 0, 0, 0, 0, 0];
  const fill = (i, left) => {
    if (i === 5) {
      cur[5] = left;
      out.push(cur.slice());
      return;
    }
    for (let c = 0; c <= left; c++) {
      cur[i] = c;
      fill(i + 1, left - c);
    }
  };
  fill(0, n);
  return out;
}
let built = null;
function tables() {
  if (built) return built;
  const keeps = [];
  for (let n = 0; n <= DICE_COUNT; n++) keeps.push(...countVectors(n));
  const keepOfKey = new Map(keeps.map((v, i) => [keyOf(v), i]));
  const dice = countVectors(DICE_COUNT);
  const diceOfKey = new Map(dice.map((v, i) => [keyOf(v), i]));
  const toStart = [];
  const to = [];
  const p = [];
  for (const keep of keeps) {
    toStart.push(to.length);
    const n = DICE_COUNT - keep.reduce((a, b) => a + b, 0);
    for (const rolled of countVectors(n)) {
      to.push(diceOfKey.get(keyOf(keep.map((c, i) => c + rolled[i]))));
      p.push(FACTORIAL[n] / rolled.reduce((a, c) => a * FACTORIAL[c], 1) / 6 ** n);
    }
  }
  toStart.push(to.length);
  const subStart = [];
  const sub = [];
  for (const d of dice) {
    subStart.push(sub.length);
    const cur = [0, 0, 0, 0, 0, 0];
    const fill = (i) => {
      if (i === 6) {
        sub.push(keepOfKey.get(keyOf(cur)));
        return;
      }
      for (let c = 0; c <= d[i]; c++) {
        cur[i] = c;
        fill(i + 1);
      }
      cur[i] = 0;
    };
    fill(0);
  }
  subStart.push(sub.length);
  const asDice = (v) => v.flatMap((c, i) => Array(c).fill(i + 1));
  const unpack = (text, shift) =>
    Array.from({ length: text.length / 2 }, (_, i) => parseInt(text.slice(i * 2, i * 2 + 2), 36) / 10 - shift);
  built = {
    keeps,
    keepSize: keeps.map((keep) => keep.reduce((a, b) => a + b, 0)),
    keepOfDice: dice.map((d) => keepOfKey.get(keyOf(d))),
    diceOfKey,
    diceCount: dice.length,
    toStart,
    to,
    p,
    subStart,
    sub,
    score: CATEGORIES.map((cat) => dice.map((d) => scoreFor(cat, asDice(d)))),
    upper: unpack(UPPER_VALUES, UPPER_SHIFT),
    lower: unpack(LOWER_VALUES, LOWER_SHIFT),
  };
  return built;
}
const countsOf = (dice) => {
  const c = [0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d - 1]++;
  return c;
};
// ── 계산 ──
/** 빈칸을 비트로 (첫 비트가 1의 칸) */
const maskOf = (sheet) => CATEGORIES.reduce((mask, cat, i) => (sheet[cat] === undefined ? mask | (1 << i) : mask), 0);
/** 남긴 조합마다: 나머지를 굴렸을 때 값의 평균 */
function expectOver(t, values) {
  const out = new Float64Array(t.keeps.length);
  for (let k = 0; k < out.length; k++) {
    let total = 0;
    for (let j = t.toStart[k]; j < t.toStart[k + 1]; j++) total += t.p[j] * values[t.to[j]];
    out[k] = total;
  }
  return out;
}
/** 주사위마다: 가장 좋게 남겼을 때의 값 */
function bestOver(t, expected) {
  const out = new Float64Array(t.diceCount);
  for (let d = 0; d < out.length; d++) {
    let best = -Infinity;
    for (let j = t.subStart[d]; j < t.subStart[d + 1]; j++) if (expected[t.sub[j]] > best) best = expected[t.sub[j]];
    out[d] = best;
  }
  return out;
}
// 같은 차례 안에서는 점수판이 그대로라, 마지막 계산을 기억해 두고 다시 쓴다
let remembered = null;
/**
 * 이번 차례의 계산. target이 있으면 (마지막 칸, 다른 사람은 다 끝남) 점수 대신 "그 점수를 넘길 확률"을 키운다
 */
function planFor(look, sheet, target) {
  const t = tables();
  const mask = maskOf(sheet);
  const sum = Math.min(BONUS_LINE, upperSum(sheet));
  const base = totalOf(sheet);
  const key = `${look}:${mask}:${sum}:${target === undefined ? "" : `${target}:${base}`}`;
  if (remembered?.key === key) return remembered;
  const end = new Float64Array(t.diceCount);
  const writeAt = new Int8Array(t.diceCount);
  for (let d = 0; d < t.diceCount; d++) {
    let best = -Infinity;
    let bestCat = -1;
    for (let c = 0; c < CATEGORIES.length; c++) {
      if (!(mask & (1 << c))) continue;
      const points = t.score[c][d];
      const nextSum = c < 6 ? Math.min(BONUS_LINE, sum + points) : sum;
      const gain = points + (sum < BONUS_LINE && nextSum >= BONUS_LINE ? BONUS : 0);
      let value = gain;
      if (target !== undefined) {
        // 이기면 1, 비기면 0.5. 같은 확률이면 점수가 높은 쪽
        const total = base + gain;
        value = (total > target ? 1 : total === target ? 0.5 : 0) + total / 10_000;
      } else if (look > 0) {
        const left = mask ^ (1 << c);
        value += look * (t.upper[(left & 63) * 64 + nextSum] + t.lower[left >> 6]);
      }
      if (value > best) {
        best = value;
        bestCat = c;
      }
    }
    end[d] = best;
    writeAt[d] = bestCat;
  }
  remembered = { key, writeAt, lastRoll: expectOver(t, end), firstRoll: null };
  return remembered;
}
/** 주사위 d에서 값이 가장 큰 남기기. 값이 같으면 더 많이 남기는 쪽 (다 남기면 그만 굴린다는 뜻) */
function bestKeep(t, expected, d) {
  let best = -1;
  for (let j = t.subStart[d]; j < t.subStart[d + 1]; j++) {
    const k = t.sub[j];
    const diff = best < 0 ? 1 : expected[k] - expected[best];
    if (diff > 1e-9 || (diff > -1e-9 && t.keepSize[k] > t.keepSize[best])) best = k;
  }
  return best;
}
/**
 * 남길 눈(눈마다 몇 개)을 자리로 바꾼다. 이미 찜한 자리를 먼저 쓴다
 * (컴퓨터 참가자가 찜을 하나씩 바꾸는 동안 목표가 흔들리지 않게)
 */
function heldFor(keep, turn) {
  const held = turn.dice.map(() => false);
  for (let face = 1; face <= 6; face++) {
    const slots = turn.dice.map((_, slot) => slot).filter((slot) => turn.dice[slot] === face);
    const ordered = [...slots.filter((slot) => turn.held[slot]), ...slots.filter((slot) => !turn.held[slot])];
    for (const slot of ordered.slice(0, keep[face - 1])) held[slot] = true;
  }
  return held;
}
/** 초보: 지금 점수가 높으면 적고, 아니면 가장 많은 눈(같으면 큰 눈)만 찜한다. 그만 굴릴 때는 null */
function simpleHold(sheet, turn) {
  if (scoreFor(bestOpenCategory(sheet, turn.dice), turn.dice) >= SIMPLE_STOP) return null;
  const c = countsOf(turn.dice);
  let face = 1;
  for (let f = 2; f <= 6; f++) if (c[f - 1] >= c[face - 1]) face = f;
  if (c[face - 1] === DICE_COUNT) return null;
  return turn.dice.map((d) => d === face);
}
/**
 * 이 생각 방식으로 지금 할 일. target은 다른 사람이 모두 끝났을 때 그중 가장 높은 총점
 * (계산할 때 마지막 칸에서만 쓴다: 그 점수를 넘길 확률이 가장 높게 굴린다)
 */
export function botMove(brain, sheet, turn, target) {
  if (turn.rolls === 0) return { roll: turn.dice.map(() => false) };
  const canRollMore = turn.rolls < ROLLS_PER_TURN;
  if (brain === "simple") {
    const held = canRollMore ? simpleHold(sheet, turn) : null;
    return held ? { roll: held } : { write: bestOpenCategory(sheet, turn.dice) };
  }
  const t = tables();
  const lastBox = CATEGORIES.filter((cat) => sheet[cat] === undefined).length === 1;
  const plan = planFor(brain, sheet, lastBox ? target : undefined);
  const d = t.diceOfKey.get(keyOf(countsOf(turn.dice)));
  if (canRollMore) {
    let expected = plan.lastRoll;
    if (turn.rolls < ROLLS_PER_TURN - 1) {
      plan.firstRoll ??= expectOver(t, bestOver(t, plan.lastRoll));
      expected = plan.firstRoll;
    }
    const keep = bestKeep(t, expected, d);
    if (keep !== t.keepOfDice[d]) return { roll: heldFor(t.keeps[keep], turn) };
  }
  return { write: CATEGORIES[plan.writeAt[d]] };
}
/** 단계(1~10)의 컴퓨터가 지금 할 일. target은 botMove와 같다 (센 단계만 쓴다) */
export function botMoveAt(level, sheet, turn, random, target) {
  if (turn.rolls === 0) return { roll: turn.dice.map(() => false) };
  const { hasty, smart, look, aims } = LEVELS[Math.min(BOT_LEVELS, Math.max(1, level)) - 1];
  // 확률은 늘 같은 순서로 뽑는다 (같은 씨앗이면 같은 선택)
  const rush = random() < hasty;
  const brain = random() < smart ? look : "simple";
  if (rush) return { write: bestOpenCategory(sheet, turn.dice) };
  return botMove(brain, sheet, turn, aims ? target : undefined);
}
