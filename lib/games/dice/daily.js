/**
 * 오늘의 주사위(비행기오락실 앱 daily.ts를 웹으로): 날짜마다 정해진 눈. 같은 날에는 누구나 같은 눈이 나와요.
 *  - 눈은 [차례, 몇 번째 굴리기, 자리]마다 정해져 있어요. 그래서 똑같이 찜하면 똑같이 나와서, 친구와 점수를 공평하게 견줘요.
 *  - 하루 한 번: 다시 하면 나올 눈을 알게 되니까요. 중간에 나갔다 와도 이어서 해요(판을 굴릴 때·찜할 때·적을 때마다 저장).
 *  - 목표: '오늘의 컴퓨터'가 같은 날 같은 주사위로 미리 둔 점수 이상이면 성공.
 *    보통 날(월~목)은 5단계, 어려움 날(금·토·일)은 7단계 컴퓨터예요(요일 난이도는 사이트의 다른 오늘의 문제와 같아요).
 *  - 기록은 이 브라우저에만 저장해요(서버 저장 없음).
 * 주의: 씨앗 계산을 바꾸면 지난 날짜의 눈도 바뀌어요. ai.js의 단계 숫자를 바꾸면 아직 안 한 날의 목표 점수가 바뀌어요
 *   (한 번 시작한 날의 목표는 판과 함께 저장해서 바뀌지 않아요).
 */
import { addDays, levelOf, PUZZLE_EPOCH, streakOf } from "../daily.js";
import { seededRandom } from "../slide/slide.js";
import { botMoveAt } from "./ai.js";
import {
  CATEGORIES,
  DICE_COUNT,
  FIVE_OF_A_KIND,
  isSheetFull,
  isValidDice,
  newTurn,
  ROLLS_PER_TURN,
  rollTurn,
  totalOf,
  turnsDone,
  writeScore,
} from "./dice.js";

const DAY = 86400000;
const dayNumber = (key) => Math.floor(Date.parse(`${key}T00:00:00Z`) / DAY);
/** 처음 날(2026-10-01)부터 며칠째인지(처음 날이 1) — 앱과 같은 씨앗이에요 */
const puzzleNumber = (key) => dayNumber(key) - dayNumber(PUZZLE_EPOCH) + 1;

/** 이 날 [차례(0~11), 굴리기(0~2), 자리(0~4)]의 눈 */
export function dailyFace(date, turn, roll, slot) {
  const index = (turn * ROLLS_PER_TURN + roll) * DICE_COUNT + slot;
  const random = seededRandom(puzzleNumber(date) * 104729 + index * 7919 + 17);
  random(); // 첫 값은 씨앗과 너무 가까워서 한 번 버려요
  return 1 + Math.floor(random() * 6);
}

/** 이 날 이 차례·이 굴리기에 쓸 눈(rollTurn에 넘겨요) */
export const dailyFaces = (date, turn, roll) => (slot) => dailyFace(date, turn, roll, slot);

/** 한 판의 차례 수 */
export const DAILY_TURNS = CATEGORIES.length;

/** 이 단계 컴퓨터가 이 날의 주사위로 한 판을 두었을 때의 총점. 같은 날·같은 단계면 늘 같아요 */
export function dailyBotScore(date, level) {
  const random = seededRandom(puzzleNumber(date) * 15485863 + level * 31 + 5);
  random();
  let sheet = {};
  for (let t = 0; t < DAILY_TURNS; t++) {
    let turn = newTurn();
    for (;;) {
      const move = botMoveAt(level, sheet, turn, random);
      if ("write" in move) {
        sheet = writeScore(sheet, turn, move.write);
        break;
      }
      const held = turn.rolls === 0 ? turn.held : move.roll;
      turn = rollTurn({ ...turn, held }, dailyFaces(date, t, turn.rolls));
    }
  }
  return totalOf(sheet);
}

/** 요일 난이도별 '오늘의 컴퓨터' 단계(쉬움은 2026-11-03까지의 지난 날짜에만 있어요) */
export const DAILY_BOT_LEVEL = { easy: 3, medium: 5, hard: 7 };
export const dailyBotLevel = (date) => DAILY_BOT_LEVEL[levelOf(date)] ?? DAILY_BOT_LEVEL.medium;

const targets = new Map();
/** 이 날의 목표 점수: 오늘의 컴퓨터가 같은 주사위로 낸 점수. 이 점수 이상이면 성공 */
export function dailyTarget(date) {
  let target = targets.get(date);
  if (target === undefined) {
    target = dailyBotScore(date, dailyBotLevel(date));
    targets.set(date, target);
  }
  return target;
}

/* ---------- 하루 한 번: 하는 중인 판을 날짜마다 저장해요 ---------- */

const KEY = "jmb-dice-daily-v1";
/** 저장해 두는 날 수(며칠 연속인지 이만큼까지 세요). 더 오래된 날은 지워요 */
const KEEP_DAYS = 366;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function cleanState(date, v) {
  if (typeof v !== "object" || v === null || typeof v.sheet !== "object" || v.sheet === null) return null;
  const sheet = {};
  for (const cat of CATEGORIES) {
    const points = v.sheet[cat];
    if (points === undefined) continue;
    if (!Number.isInteger(points) || points < 0 || points > FIVE_OF_A_KIND) return null;
    sheet[cat] = points;
  }
  const t = v.turn;
  const turnOk =
    typeof t === "object" &&
    t !== null &&
    Array.isArray(t.dice) &&
    isValidDice(t.dice) &&
    Array.isArray(t.held) &&
    t.held.length === DICE_COUNT &&
    t.held.every((h) => typeof h === "boolean") &&
    Number.isInteger(t.rolls) &&
    t.rolls >= 0 &&
    t.rolls <= ROLLS_PER_TURN;
  return {
    sheet,
    turn: turnOk ? { dice: [...t.dice], held: [...t.held], rolls: t.rolls } : newTurn(),
    target: Number.isInteger(v.target) && v.target >= 0 ? v.target : dailyTarget(date),
  };
}

/** { [날짜]: { sheet, turn, target } } (망가진 값은 버려요) */
export function loadDailySaves() {
  let raw = {};
  try {
    raw = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {};
  } catch {
    raw = {};
  }
  const out = {};
  for (const [date, value] of Object.entries(raw)) {
    const state = DATE_KEY.test(date) ? cleanState(date, value) : null;
    if (state) out[date] = state;
  }
  return out;
}

/** 이 날 판이 어떻게 됐는지: new(아직 안 함) · playing(끝낸 차례 수) · done(총점, 목표 이상이면 성공) */
export function dailyProgress(saves, date) {
  const state = saves[date];
  if (!state || (turnsDone(state.sheet) === 0 && state.turn.rolls === 0)) return { kind: "new" };
  if (isSheetFull(state.sheet)) {
    const total = totalOf(state.sheet);
    return { kind: "done", total, target: state.target, success: total >= state.target };
  }
  return { kind: "playing", turns: turnsDone(state.sheet) };
}

/** 이 날의 판을 저장해요. 이미 끝난 날이면 그대로. today 기준으로 오래된 날은 지워요 */
export function saveDaily(date, state, today) {
  const saves = loadDailySaves();
  if (dailyProgress(saves, date).kind === "done") return;
  const oldest = addDays(today, -KEEP_DAYS);
  const out = {};
  for (const [d, saved] of Object.entries(saves)) if (d >= oldest) out[d] = saved;
  out[date] = state;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(out));
  } catch {
    /* 저장이 안 되는 환경이면 기록만 남지 않아요 */
  }
}

/** 오늘 상태와 며칠 연속으로 성공했는지(성공한 날만 세요) */
export function dailyStatus(today) {
  const saves = loadDailySaves();
  const won = {};
  for (const d of Object.keys(saves)) if (dailyProgress(saves, d).success) won[d] = true;
  return { today, progress: dailyProgress(saves, today), saved: saves[today] ?? null, streak: streakOf(won, today) };
}
