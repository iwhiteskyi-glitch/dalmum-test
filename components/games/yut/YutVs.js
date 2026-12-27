"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import games from "../games.module.css";
import styles from "./yut.module.css";
import { pickMove } from "@/lib/games/yut/ai";
import { canThrow, DEFAULT_YUT_RULES, newYutPlay, spendThrow, throwYut } from "@/lib/games/yut/game";
import { homeCount, tossSticks } from "@/lib/games/yut/yut";
import { addVsStreak, addVsWin, clearVsSaved, hasStar, loadRecord, VS_LEVELS } from "@/lib/games/yut/record";
import YutTable from "./YutTable";

/*
 * 컴퓨터와 대결 한 판(판마다 새로 만들어요). 늘 내가 먼저 던져요: 누가 먼저인지는 승부에 거의 영향이 없어요(check-yut.mjs).
 * level 0은 무한 연승: 가장 센 컴퓨터와 하고, 이기면 연승 +1, 지면 끝이에요.
 */

export const ENDLESS = 0;
const ME = 0;
const BOT = 1;
const NAMES = ["나", "컴퓨터"];
/** 컴퓨터가 던지기·움직이기 전에 쉬는 시간 */
const BOT_THROW_MS = 500;
const BOT_MOVE_MS = 450;

/** 결과가 화면 밖이면 보이는 만큼만 내려가요 */
export function useShowResult(ref, when) {
  useEffect(() => {
    if (!when) return;
    const t = setTimeout(() => ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 200);
    return () => clearTimeout(t);
  }, [when, ref]);
}

export default function YutVs({ level, startStreak, onNext, onExit, onRecorded }) {
  const endless = level === ENDLESS;
  const skill = endless ? VS_LEVELS : level;
  const [play, setPlay] = useState(() => newYutPlay(2, DEFAULT_YUT_RULES));
  /** 화면이 다 보여 준 판의 번호, 그때까지 도착한 컴퓨터의 말 수 */
  const [settled, setSettled] = useState({ seq: 0, botHome: 0 });
  const [streak, setStreak] = useState(startStreak);
  /** 이번 판에서 새로 얻은 것(끝나면 한 번 정해져요) */
  const [earned, setEarned] = useState(null);
  const resultRef = useRef(null);

  const over = play.winner !== null;
  const won = play.winner === ME;
  /** 컴퓨터 말이 하나도 도착하기 전에 이김 */
  const perfect = won && homeCount(play.sides[BOT]) === 0;
  const showResult = over && settled.seq === play.seq && earned !== null;
  useShowResult(resultRef, showResult);

  // 판이 끝나면 바로 기록해요(한 판에 한 번. 마지막 말이 도착하는 연출 중에 나가도 남게)
  useEffect(() => {
    if (!over || earned) return;
    if (!won) setEarned({});
    else if (endless) {
      setStreak(streak + 1);
      setEarned(addVsStreak(streak + 1));
    } else setEarned({ ...addVsWin(level, perfect), hadStar: hasStar(loadRecord(), level) });
    onRecorded();
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  /** 윷 던지기. 보고 있던 판(seq)이 지났으면 무시해요(두 번 눌렀을 때) */
  const toss = useCallback(
    (seq) => {
      // 무한 연승은 첫 윷을 던질 때 이어서 할 자리를 써요(이기면 다시 저장. 지거나 판 중간에 나가면 연승이 끝나요)
      if (endless && seq === 0) clearVsSaved();
      const sticks = tossSticks(Math.random);
      setPlay((cur) => (cur.seq === seq ? (throwYut(cur, sticks) ?? cur) : cur));
    },
    [endless],
  );

  // 컴퓨터 차례: 앞의 연출이 끝나면 잠깐 쉬고 한 가지씩
  useEffect(() => {
    if (play.winner !== null || play.turn !== BOT || settled.seq !== play.seq) return;
    const timer = setTimeout(
      () => {
        if (canThrow(play)) {
          toss(play.seq);
          return;
        }
        const move = pickMove(play, skill, Math.random);
        if (move) setPlay((cur) => (cur === play ? (spendThrow(play, move.result, move.from) ?? play) : cur));
      },
      canThrow(play) ? BOT_THROW_MS : BOT_MOVE_MS,
    );
    return () => clearTimeout(timer);
  }, [play, settled.seq, skill, toss]);

  const leave = () => {
    if (!over && play.seq > 0) {
      const msg = endless ? "지금 나가면 연승이 여기서 끝나요. 판이 끝난 뒤에 나가면 다음에 이어서 할 수 있어요. 나갈까요?" : "지금 나가면 이번 판은 사라져요. 나갈까요?";
      if (!window.confirm(msg)) return;
    }
    onExit();
  };

  let title = won ? (perfect && !endless ? "완벽하게 이겼어요!" : "이겼어요!") : "졌어요";
  let note = "";
  if (endless) {
    if (won) title = `${streak}연승!`;
    note = won ? (earned?.newBest ? "🎉 새 기록이에요!" : "") : `${streak}연승에서 멈췄어요`;
  } else if (earned?.newLegend) note = "👑 전설! 무한 연승이 열렸어요";
  else if (earned?.newStar) note = "★을 받았어요!";
  else if (won && !earned?.hadStar) note = "컴퓨터 말이 하나도 도착하기 전에 이기면 ★을 받아요";

  const footer = showResult && (
    <div className={`${games.slideResult} ${styles.result}`} ref={resultRef} role="status">
      <p className={games.endTitle}>{title}</p>
      <p className={styles.score}>
        도착한 말: 나 {homeCount(play.sides[ME])} · 컴퓨터 {homeCount(play.sides[BOT])}
      </p>
      {note && <p className={games.endText}>{note}</p>}
      <div className={`${games.btns} ${styles.endBtns}`}>
        {endless ? (
          <button type="button" className={games.primary} onClick={() => onNext(ENDLESS, won ? streak : 0)}>
            {won ? "다음 판" : "다시 도전"}
          </button>
        ) : won ? (
          <button type="button" className={games.primary} onClick={() => onNext(level < VS_LEVELS ? level + 1 : ENDLESS, null)}>
            {level < VS_LEVELS ? "다음 단계" : "👑 무한 연승"}
          </button>
        ) : (
          <button type="button" className={games.primary} onClick={() => onNext(level, 0)}>
            다시 도전
          </button>
        )}
        <button type="button" className={games.btn} onClick={onExit}>
          단계 고르기
        </button>
      </div>
    </div>
  );

  return (
    <div className={styles.play}>
      <div className={games.slideTop}>
        <span className={games.slideTitle}>
          {endless ? `👑 무한 연승 · ${streak}연승 중` : `${level}단계 컴퓨터`}
          {!endless && (
            <span className={settled.botHome === 0 ? styles.starOn : styles.starOff} title="컴퓨터 말이 하나도 도착하기 전에 이기면 ★">
              ★
            </span>
          )}
        </span>
        <button type="button" className={games.slideBack} onClick={leave}>
          단계 고르기
        </button>
      </div>
      <YutTable
        play={play}
        names={NAMES}
        me={ME}
        isMine={(shown) => shown.turn === ME}
        turnText={(shown) => (shown.turn === ME ? "내 차례!" : "컴퓨터 차례")}
        onThrow={toss}
        onMove={(seq, result, from) => setPlay((cur) => (cur.seq === seq ? (spendThrow(cur, result, from) ?? cur) : cur))}
        onSettled={(seq) => setSettled({ seq, botHome: homeCount(play.sides[BOT]) })}
        footer={footer || undefined}
      />
    </div>
  );
}
