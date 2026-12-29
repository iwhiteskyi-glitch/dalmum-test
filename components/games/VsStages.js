"use client";

import styles from "./games.module.css";
import { hasStar, isVsLegend, isVsOpen, VS_LEVELS } from "@/lib/games/vsRecord";

/** 무한 연승의 단계 번호 */
export const ENDLESS = 0;

/**
 * 컴퓨터와 대결 10단계 목록과 무한 연승(윷놀이·바다 대결이 함께 써요).
 *  - id: 제목에 붙일 이름표 · record: lib/games/vsRecord.js의 기록 · foes: 단계마다 { name, note }
 *  - goal: 아직 하나도 못 이긴 사람에게 보여 줄 한 줄 · guide: 그 사람에게 차례로 알려 줄 규칙들 · children: 그 아래 그림 설명
 *  - starNote: ★ 받는 법 · onStart(단계, 이어서 할 연승) · clearSaved: 이어서 할 연승을 지우는 함수
 */
export default function VsStages({ id, record, foes, goal, guide, starNote, onStart, clearSaved, className = "", children }) {
  const cleared = record.vsCleared;
  const restart = () => {
    if (!window.confirm(`이어 하던 ${record.vsStreakSaved}연승은 사라져요. 최고 기록은 그대로예요. 처음부터 할까요?`)) return;
    clearSaved();
    onStart(ENDLESS, 0);
  };
  return (
    <section className={`${styles.stagesBox} ${className}`} aria-labelledby={id}>
      <h2 id={id} className={styles.stagesTitle}>
        컴퓨터와 대결 10단계
      </h2>
      <p className={styles.stagesLead}>
        {isVsLegend(record)
          ? "👑 전설! 모두 이겼어요"
          : cleared
            ? `${cleared}단계까지 이겼어요${record.stars.length ? ` · ★ ${record.stars.length}개` : ""}`
            : goal}
      </p>
      <div className={styles.bar} aria-hidden="true">
        <i style={{ width: `${(cleared / VS_LEVELS) * 100}%` }} />
      </div>
      {cleared === 0 && (
        <>
          <ol className={styles.vsGuide}>
            {guide.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          {children}
        </>
      )}
      <ol className={styles.stages}>
        {foes.map((foe, i) => {
          const n = i + 1;
          const open = isVsOpen(record, n);
          const done = n <= cleared;
          return (
            <li key={n}>
              <button
                type="button"
                className={`${styles.stage} ${done ? styles.stageDone : ""} ${n === cleared + 1 ? styles.stageNow : ""}`}
                disabled={!open}
                onClick={() => onStart(n, 0)}
              >
                <span className={styles.num}>{n}</span>
                <span className={styles.stageText}>
                  <b>{foe.name}</b>
                  <small>{foe.note}</small>
                </span>
                <span className={styles.stageState}>{hasStar(record, n) ? "★ 완벽" : done ? "✓ 이김" : open ? "도전 ›" : "잠김"}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className={styles.spNote}>{starNote}</p>
      <div className={styles.sdEndless}>
        <h3 className={styles.sdEndlessTitle}>👑 무한 연승</h3>
        {isVsLegend(record) ? (
          <>
            <p className={styles.sdEndlessText}>가장 센 컴퓨터를 연달아 몇 번 이기는지 도전해요.</p>
            <p className={styles.endlessBest}>{record.vsStreakBest ? `내 최고 기록 ${record.vsStreakBest}연승` : "아직 기록이 없어요"}</p>
            <button type="button" className={`${styles.primary} ${styles.endlessStart}`} onClick={() => onStart(ENDLESS, record.vsStreakSaved)}>
              {record.vsStreakSaved ? `이어서 하기 · ${record.vsStreakSaved}연승부터` : "무한 연승 시작"}
            </button>
            {record.vsStreakSaved > 0 && (
              <button type="button" className={styles.slideBack} onClick={restart}>
                처음부터 다시
              </button>
            )}
          </>
        ) : (
          <p className={styles.sdEndlessText}>10단계를 이기면 열려요.</p>
        )}
      </div>
    </section>
  );
}
