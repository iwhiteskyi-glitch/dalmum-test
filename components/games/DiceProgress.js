"use client";

import { useEffect, useState } from "react";
import { averageOf, loadRecord } from "@/lib/games/dice/record";

/** 게임 목록에 족보 주사위 기록을 보여 줘요(기록은 이 브라우저에만 있어서 화면에서 읽어요). */
export default function DiceProgress({ className }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const r = loadRecord();
    const parts = [];
    if (r.plays) parts.push(`최고 ${r.best}점 · 평균 ${averageOf(r)}점`);
    if (r.vsCleared) parts.push(`대결 ${r.vsCleared}단계`);
    setText(parts.length ? parts.join(" · ") : "최고 점수 도전 · 컴퓨터와 대결 10단계");
  }, []);
  return <p className={className}>{text || "\u00a0"}</p>;
}
