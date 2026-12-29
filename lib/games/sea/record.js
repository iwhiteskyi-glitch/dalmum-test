"use client";

/**
 * 바다 대결 기록(★은 30번 안에 상대 배를 다 찾고 이기면). 이 브라우저에만 저장해요(서버 저장 없음).
 * 오늘의 바다에서 쏜 칸은 daily.js가 따로 저장해요.
 */
import { makeVsRecord } from "../vsRecord.js";

export { EMPTY_RECORD, hasStar, isVsLegend, isVsOpen, VS_LEVELS } from "../vsRecord.js";
export const { loadRecord, addVsWin, addVsStreak, clearVsSaved } = makeVsRecord("jmb-sea-v1");
