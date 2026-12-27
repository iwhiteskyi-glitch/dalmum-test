"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./games.module.css";
import yut from "./yut/yut.module.css";
import YutVs, { ENDLESS } from "./yut/YutVs";
import YutDaily, { DAILY_GAME } from "./yut/YutDaily";
import { FamilyGame, FamilyMenu, ThrowOnly } from "./yut/YutFamily";
import { clearVsSaved, EMPTY_RECORD, hasStar, isVsLegend, isVsOpen, loadRecord, VS_LEVELS } from "@/lib/games/yut/record";
import { LEVELS as DAY_LEVELS, levelOf, loadSolved, streakOf, todayKey } from "@/lib/games/daily";

// 윷놀이 첫 화면(비행기오락실 앱의 윷놀이를 웹으로 옮기고, 한 화면에서 가족끼리 하기를 더했어요).
//  - 오늘의 윷: 날마다 바뀌는 퍼즐(yut/YutDaily.js) · 컴퓨터와 대결: 10단계와 무한 연승(yut/YutVs.js)
//  - 가족끼리: 2~4편이 한 화면에서, 또는 말판만·윷 던지기만(yut/YutFamily.js)

/** 단계 설명(lib/games/yut/ai.js의 LEVELS와 맞춰요) */
const VS_NOTES = [
  "아무 말이나 움직여요",
  "좋은 수를 자주 놓쳐요",
  "잡기를 조금 배웠어요",
  "잡기와 업기를 좋아해요",
  "잘 잡지만 뒤를 안 봐요",
  "잡힐 자리를 살피기 시작해요",
  "윷을 쓰는 순서도 생각해요",
  "실수가 많이 줄었어요",
  "빈틈이 거의 없어요",
  "가장 센 컴퓨터예요",
];

export default function YutGame() {
  const topRef = useRef(null);
  const roundRef = useRef(0);
  const [record, setRecord] = useState(EMPTY_RECORD);
  const [tab, setTab] = useState("vs");
  /** 지금 하는 것: { kind: "vs", level, streak } · { kind: "daily" } · { kind: "family", options, saved } · { kind: "throw", back } */
  const [play, setPlay] = useState(null);
  /** 오늘의 윷 상태(날짜는 방문자 기기에서 한국 시간으로 계산해요) */
  const [daily, setDaily] = useState(null);

  const refresh = useCallback(() => {
    const today = todayKey();
    const solved = loadSolved(DAILY_GAME);
    setRecord(loadRecord());
    setDaily({ today, done: Boolean(solved[today]), streak: streakOf(solved, today) });
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const toTop = useCallback(() => requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" })), []);
  const start = (next) => {
    roundRef.current += 1;
    setPlay({ ...next, round: roundRef.current });
    toTop();
  };
  const startVs = (level, streak = 0) => start({ kind: "vs", level, streak });
  const exit = () => {
    setPlay(null);
    refresh();
    toTop();
  };

  if (play) {
    return (
      <div className={yut.anchor} ref={topRef}>
        {play.kind === "vs" && (
          <YutVs
            key={play.round}
            level={play.level}
            startStreak={play.streak}
            onExit={exit}
            onRecorded={refresh}
            // 무한 연승으로 처음 넘어갈 때는 저장된 이어 할 연승부터
            onNext={(level, streak) => startVs(level, streak ?? (level === ENDLESS ? loadRecord().vsStreakSaved : 0))}
          />
        )}
        {play.kind === "daily" && <YutDaily key={play.round} onExit={exit} onRecorded={refresh} onTop={toTop} />}
        {play.kind === "family" && (
          <FamilyGame key={play.round} options={play.options} saved={play.saved} onExit={exit} onAgain={(saved) => start({ kind: "family", options: play.options, saved })} />
        )}
        {play.kind === "throw" && <ThrowOnly key={play.round} back={play.back} onExit={exit} />}
      </div>
    );
  }

  const todayLevel = daily ? DAY_LEVELS[levelOf(daily.today)] : null;
  return (
    <div className={yut.anchor} ref={topRef}>
      <button type="button" className={styles.slideDaily} onClick={() => start({ kind: "daily" })}>
        <span>
          <strong>
            오늘의 윷
            {todayLevel && <span className={`${styles.lv} ${styles[`lv_${todayLevel.tone}`]}`}>{todayLevel.label}</span>}
          </strong>
          <small>
            {!daily
              ? "\u00a0"
              : daily.done
                ? `오늘 문제를 풀었어요 ✓${daily.streak > 1 ? ` · ${daily.streak}일 연속` : ""}`
                : "나온 윷을 어디에 쓸까요? 매일 바뀌는 윷놀이 퍼즐이에요"}
          </small>
        </span>
        <span className={styles.gameGo} aria-hidden="true">
          ›
        </span>
      </button>

      <div className={styles.tabs} role="group" aria-label="놀이 방식">
        <button type="button" className={`${styles.tab} ${tab === "vs" ? styles.slideTabOn : ""}`} aria-pressed={tab === "vs"} onClick={() => setTab("vs")}>
          컴퓨터와 대결
        </button>
        <button type="button" className={`${styles.tab} ${tab === "family" ? styles.slideTabOn : ""}`} aria-pressed={tab === "family"} onClick={() => setTab("family")}>
          가족끼리
        </button>
      </div>

      {tab === "vs" ? (
        <section className={`${styles.stagesBox} ${yut.menuBox}`} aria-labelledby="yut-vs-title">
          <h2 id="yut-vs-title" className={styles.stagesTitle}>
            컴퓨터와 대결 10단계
          </h2>
          <p className={styles.stagesLead}>
            {record.vsCleared >= VS_LEVELS
              ? "👑 전설! 모두 이겼어요"
              : record.vsCleared
                ? `${record.vsCleared}단계까지 이겼어요${record.stars.length ? ` · ★ ${record.stars.length}개` : ""}`
                : "말 4개를 컴퓨터보다 먼저 모두 내보내면 이겨요"}
          </p>
          <div className={styles.bar} aria-hidden="true">
            <i style={{ width: `${(record.vsCleared / VS_LEVELS) * 100}%` }} />
          </div>
          {record.vsCleared === 0 && (
            <ol className={yut.guide}>
              <li>윷을 던져 나온 만큼 말을 움직여요</li>
              <li>상대 말을 잡거나 윷·모가 나오면 한 번 더!</li>
              <li>금색 큰 별에 딱 멈추면 지름길로 가요</li>
            </ol>
          )}
          <ol className={styles.stages}>
            {Array.from({ length: VS_LEVELS }, (_, i) => {
              const n = i + 1;
              const open = isVsOpen(record, n);
              const done = n <= record.vsCleared;
              return (
                <li key={n}>
                  <button type="button" className={`${styles.stage} ${done ? styles.stageDone : ""} ${n === record.vsCleared + 1 ? styles.stageNow : ""}`} disabled={!open} onClick={() => startVs(n)}>
                    <span className={styles.num}>{n}</span>
                    <span className={styles.stageText}>
                      <b>{n}단계 컴퓨터</b>
                      <small>{VS_NOTES[i]}</small>
                    </span>
                    <span className={styles.stageState}>{hasStar(record, n) ? "★ 완벽" : done ? "✓ 이김" : open ? "도전 ›" : "잠김"}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className={styles.spNote}>컴퓨터 말이 하나도 도착하기 전에 이기면 ★을 받아요.</p>
          <div className={styles.sdEndless}>
            <h3 className={styles.sdEndlessTitle}>👑 무한 연승</h3>
            {isVsLegend(record) ? (
              <>
                <p className={styles.sdEndlessText}>가장 센 컴퓨터를 연달아 몇 번 이기는지 도전해요.</p>
                <p className={styles.endlessBest}>{record.vsStreakBest ? `내 최고 기록 ${record.vsStreakBest}연승` : "아직 기록이 없어요"}</p>
                <button type="button" className={`${styles.primary} ${styles.endlessStart}`} onClick={() => startVs(ENDLESS, record.vsStreakSaved)}>
                  {record.vsStreakSaved ? `이어서 하기 · ${record.vsStreakSaved}연승부터` : "무한 연승 시작"}
                </button>
                {record.vsStreakSaved > 0 && (
                  <button
                    type="button"
                    className={styles.slideBack}
                    onClick={() => {
                      if (!window.confirm(`이어 하던 ${record.vsStreakSaved}연승은 사라져요. 최고 기록은 그대로예요. 처음부터 할까요?`)) return;
                      clearVsSaved();
                      startVs(ENDLESS);
                    }}
                  >
                    처음부터 다시
                  </button>
                )}
              </>
            ) : (
              <p className={styles.sdEndlessText}>10단계를 이기면 열려요.</p>
            )}
          </div>
        </section>
      ) : (
        <section className={`${styles.stagesBox} ${yut.menuBox}`} aria-labelledby="yut-family-title">
          <h2 id="yut-family-title" className={styles.stagesTitle}>
            한 화면에서 가족끼리
          </h2>
          <p className={styles.stagesLead}>휴대폰 하나를 가운데 놓고 2~4편이 번갈아 해요</p>
          <FamilyMenu onStart={(options, saved) => start(options.have === "board" ? { kind: "throw", back: options.back } : { kind: "family", options, saved })} />
        </section>
      )}
      <p className={styles.saveNote}>기록과 가족끼리 하던 판은 이 기기의 브라우저에만 저장돼요. 다른 기기에서는 처음부터 시작해요.</p>
    </div>
  );
}
