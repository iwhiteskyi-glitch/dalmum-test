"use client";

import { useEffect, useState } from "react";
import { dailyStatus } from "@/lib/games/sea/daily";
import { loadRecord } from "@/lib/games/sea/record";
import { vsSummary } from "@/lib/games/vsRecord";

/** 게임 목록에 바다 대결 기록을 보여 줘요(기록은 이 브라우저에만 있어서 화면에서 읽어요). */
export default function SeaProgress({ className }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const { state, streak } = dailyStatus();
    const today = state.kind === "solved" && `오늘의 바다 ✓${streak > 1 ? ` ${streak}일 연속` : ""}`;
    setText([today, vsSummary(loadRecord())].filter(Boolean).join(" · ") || "모두 10단계 · 오늘의 바다");
  }, []);
  return <p className={className}>{text || "\u00a0"}</p>;
}
