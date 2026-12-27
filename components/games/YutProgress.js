"use client";

import { useEffect, useState } from "react";
import { loadRecord, VS_LEVELS } from "@/lib/games/yut/record";
import { loadSolved, streakOf, todayKey } from "@/lib/games/daily";

/** 게임 목록에 윷놀이 기록을 보여 줘요(기록은 이 브라우저에만 있어서 화면에서 읽어요). */
export default function YutProgress({ className }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const today = todayKey();
    const solved = loadSolved("yut");
    const streak = streakOf(solved, today);
    const r = loadRecord();
    const parts = [];
    if (solved[today]) parts.push(`오늘의 윷 ✓${streak > 1 ? ` ${streak}일 연속` : ""}`);
    if (r.vsCleared >= VS_LEVELS) parts.push(r.vsStreakBest ? `👑 최고 ${r.vsStreakBest}연승` : "👑 전설");
    else if (r.vsCleared) parts.push(`대결 ${r.vsCleared}단계`);
    setText(parts.length ? parts.join(" · ") : "모두 10단계 · 오늘의 윷");
  }, []);
  return <p className={className}>{text || " "}</p>;
}
