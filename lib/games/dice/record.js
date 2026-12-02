"use client";

/**
 * 족보 주사위 기록(비행기오락실 앱 record.ts를 웹으로). 이 브라우저에만 저장해요(서버 저장 없음).
 *  - 최고 점수 도전: 최고 점수 · 끝까지 한 판 수 · 점수 합(평균 보기)
 *  - 컴퓨터와 대결: 이긴 가장 높은 단계, 무한 연승 최고 · 이어서 할 연승
 */
const KEY = "jmb-dice-v1";

/** 컴퓨터와 대결 단계 수 (ai.js의 단계와 같아요) */
export const VS_LEVELS = 10;

/** 단계별 컴퓨터 혼자 한 판 평균 점수(scripts/games/check-dice.mjs가 같은 씨앗으로 다시 재서 맞는지 확인해요) */
export const VS_AVERAGE = [102, 110, 121, 129, 141, 150, 161, 169, 178, 187];

export const EMPTY_RECORD = { best: 0, plays: 0, sum: 0, vsCleared: 0, vsStreakBest: 0, vsStreakSaved: 0 };

const positiveInt = (v) => Number.isInteger(v) && v > 0;

/** 저장된 기록(망가진 값은 버려요) */
export function loadRecord() {
  let raw = {};
  try {
    raw = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {};
  } catch {
    raw = {};
  }
  const out = { ...EMPTY_RECORD };
  for (const k of ["best", "plays", "sum", "vsStreakBest", "vsStreakSaved"]) if (positiveInt(raw[k])) out[k] = raw[k];
  if (positiveInt(raw.vsCleared)) out.vsCleared = Math.min(VS_LEVELS, raw.vsCleared);
  return out;
}

function update(change) {
  const next = change(loadRecord());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* 저장이 안 되는 환경이면 기록만 남지 않아요 */
  }
  return next;
}

/** 평균 점수(반올림, 판이 없으면 0) */
export const averageOf = (record) => (record.plays > 0 ? Math.round(record.sum / record.plays) : 0);

/** 최고 점수 도전 한 판 끝: 판 수·합을 더하고, 더 높으면 최고 점수 */
export function addSoloGame(score) {
  let newBest = false;
  update((record) => {
    newBest = score > record.best;
    return { ...record, best: newBest ? score : record.best, plays: record.plays + 1, sum: record.sum + score };
  });
  return { newBest };
}

/* ---------- 컴퓨터와 대결 ---------- */

/** 1단계는 늘, 그다음은 앞 단계를 이겨야 열려요 */
export const isVsOpen = (record, level) => level <= record.vsCleared + 1;
/** 10단계를 이기면 무한 연승이 열려요 */
export const isVsLegend = (record) => record.vsCleared >= VS_LEVELS;

/** 단계를 이김(더 높은 단계일 때만 바뀌어요) */
export const addVsWin = (level) =>
  update((record) => (level > record.vsCleared ? { ...record, vsCleared: Math.min(VS_LEVELS, level) } : record));

/** 무한 연승에서 한 판 끝남(이기거나 비김): 최고 연승(더 많을 때만)과 이어서 할 연승을 바꿔요 */
export function addVsStreak(streak) {
  let newBest = false;
  update((record) => {
    newBest = streak > record.vsStreakBest;
    return { ...record, vsStreakBest: newBest ? streak : record.vsStreakBest, vsStreakSaved: streak };
  });
  return { newBest };
}

/** 무한 연승 판을 시작함: 이어서 할 자리를 지워요(판이 끝나면 다시 저장. 판 중간에 나가면 연승이 끝나요) */
export const clearVsSaved = () => update((record) => (record.vsStreakSaved === 0 ? record : { ...record, vsStreakSaved: 0 }));
