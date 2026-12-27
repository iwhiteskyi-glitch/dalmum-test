"use client";

import { useState } from "react";
import styles from "./games.module.css";
import { addDays, dateLabel, LEVELS, levelOf, PUZZLE_EPOCH } from "@/lib/games/daily";

const PAST_STEP = 14;

/** 지난 문제: 오늘부터 거꾸로 날짜 목록(처음 날까지) */
export default function PastDays({ today, date, solved, onPick }) {
  const [count, setCount] = useState(PAST_STEP);
  const days = [];
  for (let i = 0; i < count; i++) {
    const d = addDays(today, -i);
    if (d < PUZZLE_EPOCH) break;
    days.push(d);
  }
  const more = addDays(today, -count) >= PUZZLE_EPOCH;
  const done = days.filter((d) => solved[d]).length;
  return (
    <section className={styles.pzPast} aria-labelledby="pz-past">
      <h2 id="pz-past" className={styles.pzPastTitle}>
        지난 문제 <small>최근 {days.length}일 중 {done}개 풀었어요</small>
      </h2>
      <ul className={styles.pzDays}>
        {days.map((d) => {
          const lv = LEVELS[levelOf(d)];
          const on = d === date;
          return (
            <li key={d}>
              <button type="button" className={`${styles.pzDay} ${on ? styles.pzDayOn : ""} ${solved[d] ? styles.pzDaySolved : ""}`} onClick={() => onPick(d)} aria-current={on ? "true" : undefined}>
                <b>{d === today ? "오늘" : dateLabel(d).replace(/^\d+월 /, "")}</b>
                <small className={styles[`lvText_${lv.tone}`]}>{lv.label}</small>
                <span aria-label={solved[d] ? "푼 문제" : "안 푼 문제"}>{solved[d] ? "✓" : "·"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {more && (
        <button type="button" className={styles.btn} onClick={() => setCount((c) => c + PAST_STEP)}>
          더 이전 문제 보기
        </button>
      )}
      <p className={styles.saveNote}>푼 기록은 이 기기의 브라우저에만 저장돼요.</p>
    </section>
  );
}
