"use client";

/**
 * 윷놀이 대결 기록(★은 컴퓨터 말이 하나도 도착하기 전에 이기면). 이 브라우저에만 저장해요(서버 저장 없음).
 * 오늘의 윷을 푼 기록은 다른 오늘의 문제와 함께 lib/games/daily.js가 저장해요.
 */
import { makeVsRecord } from "../vsRecord.js";

export { EMPTY_RECORD, hasStar, isVsLegend, isVsOpen, VS_LEVELS } from "../vsRecord.js";
export const { loadRecord, addVsWin, addVsStreak, clearVsSaved } = makeVsRecord("jmb-yut-v1");
