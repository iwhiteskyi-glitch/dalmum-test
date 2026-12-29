"use client";

import { useEffect, useState } from "react";
import { loadRecord } from "@/lib/games/yut/record";
import { vsSummary } from "@/lib/games/vsRecord";
import { loadSolved, streakOf, todayKey } from "@/lib/games/daily";

/** 게임 목록에 윷놀이 기록을 보여 줘요(기록은 이 브라우저에만 있어서 화면에서 읽어요). */
export default function YutProgress({ className }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const today = todayKey();
    const solved = loadSolved("yut");
    const streak = streakOf(solved, today);
    const done = solved[today] && `오늘의 윷 ✓${streak > 1 ? ` ${streak}일 연속` : ""}`;
    setText([done, vsSummary(loadRecord())].filter(Boolean).join(" · ") || "모두 10단계 · 오늘의 윷");
  }, []);
  return <p className={className}>{text || " "}</p>;
}
