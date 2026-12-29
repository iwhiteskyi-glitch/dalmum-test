"use client";

/**
 * 컴퓨터와 대결 기록(윷놀이·바다 대결이 같이 써요). 이 브라우저에만 저장해요(서버 저장 없음).
 *  - 이긴 가장 높은 단계, ★을 받은 단계(★ 조건은 게임마다 달라요), 무한 연승 최고 · 이어서 할 연승
 */

/** 컴퓨터와 대결 단계 수 */
export const VS_LEVELS = 10;

export const EMPTY_RECORD = { vsCleared: 0, stars: [], vsStreakBest: 0, vsStreakSaved: 0 };

/** 1단계는 늘, 그다음은 앞 단계를 이겨야 열려요 */
export const isVsOpen = (record, level) => level <= record.vsCleared + 1;
/** 10단계를 이기면 무한 연승이 열려요 */
export const isVsLegend = (record) => record.vsCleared >= VS_LEVELS;
export const hasStar = (record, level) => record.stars.includes(level);
/** 게임 목록에 보여 줄 대결 기록 한마디(이긴 단계가 없으면 빈 글) */
export const vsSummary = (record) =>
  isVsLegend(record) ? (record.vsStreakBest ? `👑 최고 ${record.vsStreakBest}연승` : "👑 전설") : record.vsCleared ? `대결 ${record.vsCleared}단계` : "";

const positiveInt = (v) => Number.isInteger(v) && v > 0;

/** 이 이름(key)으로 저장하는 게임의 기록을 읽고 쓰는 함수들 */
export function makeVsRecord(key) {
  /** 저장된 기록(망가진 값은 버려요) */
  function loadRecord() {
    let raw = {};
    try {
      raw = JSON.parse(window.localStorage.getItem(key) || "{}") || {};
    } catch {
      raw = {};
    }
    const vsCleared = positiveInt(raw.vsCleared) ? Math.min(VS_LEVELS, raw.vsCleared) : 0;
    const stars = Array.isArray(raw.stars) ? raw.stars.filter((n) => positiveInt(n) && n <= vsCleared) : [];
    return {
      vsCleared,
      stars: [...new Set(stars)].sort((a, b) => a - b),
      vsStreakBest: positiveInt(raw.vsStreakBest) ? raw.vsStreakBest : 0,
      vsStreakSaved: positiveInt(raw.vsStreakSaved) ? raw.vsStreakSaved : 0,
    };
  }

  function save(record) {
    try {
      window.localStorage.setItem(key, JSON.stringify(record));
    } catch {
      /* 저장이 안 되는 환경이면 기록만 남지 않아요 */
    }
  }

  /** 단계를 이김(star면 ★도). 이번에 새로 얻은 것을 알려 줘요 */
  function addVsWin(level, star) {
    const before = loadRecord();
    const newStar = star && !hasStar(before, level);
    save({
      ...before,
      vsCleared: Math.max(before.vsCleared, level),
      stars: newStar ? [...before.stars, level].sort((a, b) => a - b) : before.stars,
    });
    return { newStar, newLegend: level === VS_LEVELS && !isVsLegend(before) };
  }

  /** 무한 연승에서 한 판 이김: 최고 연승(더 많을 때만)과 이어서 할 연승을 바꿔요 */
  function addVsStreak(streak) {
    const before = loadRecord();
    const newBest = streak > before.vsStreakBest;
    save({ ...before, vsStreakBest: Math.max(before.vsStreakBest, streak), vsStreakSaved: streak });
    return { newBest };
  }

  /** 무한 연승 판을 시작함: 이어서 할 자리를 지워요(이기면 다시 저장. 지거나 판 중간에 나가면 연승이 끝나요) */
  function clearVsSaved() {
    const before = loadRecord();
    if (before.vsStreakSaved > 0) save({ ...before, vsStreakSaved: 0 });
  }

  return { loadRecord, addVsWin, addVsStreak, clearVsSaved };
}
