"use client";

import { levelOf, PUZZLE_EPOCH, streakOf, todayKey } from "../daily.js";
import { clearedCount, formatClock, isStageCleared, isStageOpen, STAR_LINES, starsFor, starTotal } from "../link/record.js";
import { seededRandom } from "../slide/slide.js";
import { LEVELS, makeBoard } from "./stack.js";

/**
 * 층층 짝꿍 기록과 오늘의 층층 짝꿍. 기록은 이 브라우저에만 저장해요(서버 저장 없음).
 * 기록 모양(단계마다 ★·가장 빠른 시간, 무한 도전)은 짝꿍 잇기와 같아서 그 계산을 함께 써요(둘 다 10단계).
 */
const KEY = "jmb-stack-v1";
const DAILY_KEY = "jmb-stack-daily-v1";

export { clearedCount, formatClock, isStageCleared, isStageOpen, STAR_LINES, starsFor, starTotal };
export const STAGE_COUNT = LEVELS.length;
export const EMPTY_RECORD = { stages: {}, endlessBest: 0, endlessSaved: 0 };

function read(key) {
  try {
    const v = JSON.parse(window.localStorage.getItem(key) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장이 안 되는 환경이면 기록만 남지 않아요 */
  }
}

/** 저장된 기록(망가진 값은 버려요) */
export function loadRecord() {
  const raw = read(KEY);
  const out = { stages: {}, endlessBest: 0, endlessSaved: 0 };
  for (const [key, v] of Object.entries(raw.stages || {})) {
    const stage = Number(key);
    if (!Number.isInteger(stage) || stage < 1 || stage > STAGE_COUNT || !v) continue;
    if (typeof v.stars !== "number" || v.stars < 1) continue;
    out.stages[stage] = {
      stars: Math.min(3, Math.floor(v.stars)),
      bestMs: typeof v.bestMs === "number" && v.bestMs > 0 ? v.bestMs : null,
    };
  }
  if (Number.isInteger(raw.endlessBest) && raw.endlessBest > 0) out.endlessBest = raw.endlessBest;
  if (Number.isInteger(raw.endlessSaved) && raw.endlessSaved > 0) out.endlessSaved = raw.endlessSaved;
  return out;
}

/** 10단계를 깨면 무한 도전 */
export const isEndlessOpen = (record) => isStageCleared(record, STAGE_COUNT);

/** 처음 열어 줄 단계: 아직 안 깬 가장 앞 단계(다 깼으면 마지막) */
export function nextStage(record) {
  for (let stage = 1; stage <= STAGE_COUNT; stage++) if (!isStageCleared(record, stage)) return stage;
  return STAGE_COUNT;
}

/** 단계를 깼을 때. ★과 시간은 더 좋을 때만 바꿔요 */
export function addStageClear(stage, ms, stars) {
  const record = loadRecord();
  const old = record.stages[stage] || { stars: 0, bestMs: null };
  const newBest = old.bestMs === null || ms < old.bestMs;
  record.stages[stage] = { stars: Math.max(old.stars, stars), bestMs: newBest ? ms : old.bestMs };
  write(KEY, record);
  return { newBest };
}

/** 무한 도전에서 한 판 깸: 최고 연속(더 많을 때만)과 이어서 할 자리를 바꿔요 */
export function addEndlessStreak(streak) {
  const record = loadRecord();
  const newBest = streak > record.endlessBest;
  write(KEY, { ...record, endlessBest: newBest ? streak : record.endlessBest, endlessSaved: streak });
  return { newBest };
}

/** 무한 도전 판을 시작함·실패함: 이어서 할 자리를 지워요(판을 깨면 다시 저장). 중간에 나가면 연속이 끝나요 */
export function clearEndlessSaved() {
  const record = loadRecord();
  if (record.endlessSaved) write(KEY, { ...record, endlessSaved: 0 });
}

/* ---------- 오늘의 층층 짝꿍 ---------- */

/**
 * 난이도별 판(앱의 오늘의 퍼즐과 같은 크기): 보통(월~목) 66~70장, 어려움(금~일) 84~90장.
 * 앱은 제한 시간이 있지만, 사이트는 다른 오늘의 문제처럼 시간 제한 없이 걸린 시간을 남겨요.
 */
export const DAILY_SPECS = {
  medium: { picks: LEVELS[3].picks, fours: 0.5 },
  hard: { picks: LEVELS[5].picks, fours: 0.7 },
};

const dayIndex = (key) => Math.round((Date.parse(`${key}T00:00:00Z`) - Date.parse(`${PUZZLE_EPOCH}T00:00:00Z`)) / 86400000);

/**
 * 이 날의 판. 같은 날에는 누구나 같은 판이 나와요.
 * 주의: 판 만들기(makeBoard·shapeSpots)·그림 순서(TILE_PICTURES)·위 조건·이 씨앗을 바꾸면 지난 날짜의 판도 바뀌어요
 */
export function dailyStackBoard(key) {
  return makeBoard(DAILY_SPECS[levelOf(key)] ?? DAILY_SPECS.medium, seededRandom(dayIndex(key) * 7919 + 1404));
}
/** 섞을 때 쓰는 무작위도 날짜에서 나오게 해요(같은 날에는 같은 때 섞으면 섞이는 모양도 같아요) */
export const dailyShuffleRandom = (key) => seededRandom(dayIndex(key) * 104729 + 404);

/** { [날짜]: { ms } } — 그날 푼 판의 가장 빠른 시간 */
export function loadDaily() {
  const raw = read(DAILY_KEY);
  const out = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v?.ms === "number" && v.ms > 0) out[k] = { ms: v.ms };
  return out;
}

/** 오늘 판 시간을 남겨요. 처음이거나 더 빠르면 true */
export function saveDaily(key, ms) {
  const all = loadDaily();
  if (all[key] && ms >= all[key].ms) return false;
  all[key] = { ms };
  write(DAILY_KEY, all);
  return true;
}

/** 오늘 푼 기록과 며칠 연속으로 풀었는지 */
export function dailyStatus(now = Date.now()) {
  const today = todayKey(now);
  const all = loadDaily();
  return { today, done: all[today] || null, streak: streakOf(all, today) };
}
