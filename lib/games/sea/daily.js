"use client";

/**
 * 오늘의 바다(비행기오락실 앱 daily.ts를 웹으로): 날짜마다 정해진 바다. 같은 날에는 누구나 배 자리가 같아요.
 *  - 상대 없이 혼자 쏴서, 정해진 횟수 안에 배 4척을 다 찾으면 성공. 월~목 35번, 금~일 31번이에요
 *    (요일 난이도는 사이트의 다른 오늘의 문제와 같아요. 앱은 금요일이 보통이라 금요일 횟수만 달라요)
 *  - 하루 한 번: 다시 하면 배 자리를 알고 하니까요. 쏠 때마다 저장해서, 중간에 나갔다 와도 이어서 해요
 *  - 기록은 이 브라우저에만 저장해요(서버 저장 없음). 쏜 칸만 저장하고 결과는 그날 바다에 다시 쏴서 알아내요
 * 주의: 씨앗이나 randomFleet을 바꾸면 지난 날짜의 바다도 바뀌어요(check-sea.mjs가 지켜요).
 */
import { addDays, levelOf, puzzleNumber, streakOf, todayKey } from "../daily.js";
import { seededRandom } from "../slide/slide.js";
import { fire, isAllSunk, randomFleet } from "./sea.js";

const KEY = "jmb-sea-daily-v1";
/** 저장해 두는 날 수(며칠 연속인지 이만큼까지 세요). 더 오래된 날은 지워요 */
const KEEP_DAYS = 366;

/** 난이도별 쏠 수 있는 횟수(쉬움은 2026-11-03까지의 지난 날짜에만 있어요) */
const CHANCES = { medium: 35, hard: 31 };
export const dailyChances = (date) => CHANCES[levelOf(date)] ?? CHANCES.medium;

/** 이 날의 배 자리 */
export const dailyFleet = (date) => randomFleet(seededRandom(puzzleNumber(date) * 7919 + 505));

/** 쏜 칸들을 그날 바다에 차례로 다시 쏴서, 쏠 수 있었던 칸만 남겨요(다 찾았거나 횟수를 다 쓴 뒤는 버려요) */
function replay(date, cells) {
  const fleet = dailyFleet(date);
  const out = [];
  for (const cell of cells) {
    if (out.length >= dailyChances(date) || isAllSunk(fleet, out)) break;
    if (fire(fleet, out, cell)) out.push(cell);
  }
  return out;
}

/** { [날짜]: [쏜 칸…] } — 저장된 그대로(모양이 망가진 것은 버려요. 쏠 수 있는 칸인지는 쓰는 곳에서 replay로 봐요) */
function loadAll() {
  let raw = {};
  try {
    raw = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {};
  } catch {
    raw = {};
  }
  return Object.fromEntries(Object.entries(raw).filter(([date, cells]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && Array.isArray(cells)));
}

/** 이 날 쏜 칸들 */
export const loadDailyShots = (date) => replay(date, loadAll()[date] ?? []);

/** 이 날 도전이 어떻게 됐는지: new 아직 · playing 하는 중 · solved 다 찾음 · failed 횟수를 다 씀. used는 쏜 횟수 */
export function dailyStateOf(date, shots) {
  const used = shots.length;
  if (!used) return { kind: "new", used };
  if (isAllSunk(dailyFleet(date), shots)) return { kind: "solved", used };
  return { kind: used >= dailyChances(date) ? "failed" : "playing", used };
}

/**
 * 한 칸 더 쏜 뒤의 칸들을 저장하고 돌려줘요. 끝난 날이나 쏠 수 없는 칸이면 그대로예요.
 * 다른 창에서 더 쏘아 둔 것이 있으면 이번 칸은 쓰지 않고 그 기록을 돌려줘요(하루 한 번이라 덮어쓰면 안 돼요)
 */
export function addDailyShot(date, shots, cell) {
  const saved = loadDailyShots(date);
  if (saved.length > shots.length) return saved;
  const next = replay(date, [...shots, cell]);
  if (next.length === shots.length) return shots;
  const oldest = addDays(date, -KEEP_DAYS);
  const kept = Object.fromEntries(Object.entries(loadAll()).filter(([d]) => d >= oldest));
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...kept, [date]: next }));
  } catch {
    /* 저장이 안 되는 환경이면 기록만 남지 않아요 */
  }
  return next;
}

/** 오늘 상태와 며칠 연속으로 다 찾았는지(성공한 날만 세요) */
export function dailyStatus(now = Date.now()) {
  const today = todayKey(now);
  const solved = {};
  for (const [date, cells] of Object.entries(loadAll())) if (isAllSunk(dailyFleet(date), cells)) solved[date] = true;
  return { today, state: dailyStateOf(today, loadDailyShots(today)), streak: streakOf(solved, today) };
}
