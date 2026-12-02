"use client";

import { useEffect, useState } from "react";
import { averageOf, loadRecord } from "@/lib/games/dice/record";
import { dailyStatus } from "@/lib/games/dice/daily";
import { todayKey } from "@/lib/games/daily";

/** 게임 목록에 족보 주사위 기록을 보여 줘요(기록은 이 브라우저에만 있어서 화면에서 읽어요). */
export default function DiceProgress({ className }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const { progress, streak } = dailyStatus(todayKey());
    if (progress.kind === "done" && progress.success) {
      setText(`오늘의 주사위 🔥 ${progress.total}점 성공${streak > 1 ? ` · ${streak}일 연속` : ""}`);
      return;
    }
    const r = loadRecord();
    const parts = [];
    if (r.plays) parts.push(`최고 ${r.best}점 · 평균 ${averageOf(r)}점`);
    if (r.vsCleared) parts.push(`대결 ${r.vsCleared}단계`);
    setText(parts.length ? parts.join(" · ") : "최고 점수 도전 · 컴퓨터와 대결 · 오늘의 주사위");
  }, []);
  return <p className={className}>{text || " "}</p>;
}
