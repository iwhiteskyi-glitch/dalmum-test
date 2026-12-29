"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./games.module.css";
import s from "./sea/sea.module.css";
import VsStages from "./VsStages";
import useOnReturn from "../useOnReturn";
import SeaDaily from "./sea/SeaDaily";
import SeaVs from "./sea/SeaVs";
import { SeaHow } from "./sea/Sea";
import { dailyChances, dailyStatus } from "@/lib/games/sea/daily";
import { STAR_SHOTS } from "@/lib/games/sea/game";
import { clearVsSaved, EMPTY_RECORD, loadRecord } from "@/lib/games/sea/record";
import { LEVELS as DAY_LEVELS, levelOf } from "@/lib/games/daily";

// 바다 대결 첫 화면(비행기오락실 앱의 바다 대결 혼자 하기를 웹으로 옮겼어요).
//  - 오늘의 바다: 날마다 바뀌는 바다에서 정해진 횟수 안에 배 찾기, 하루 한 번(sea/SeaDaily.js)
//  - 컴퓨터와 대결: 배를 숨기고 번갈아 쏘는 10단계와 무한 연승(sea/SeaVs.js)

/** 단계마다 만나는 상대(lib/games/sea/ai.js의 LEVELS와 맞춰요) */
const FOES = [
  { name: "아기 갈매기", note: "아무 데나 쏴요" },
  { name: "모래성 쌓는 꼬마", note: "찾으면 가끔 주변을 봐요" },
  { name: "바닷가 낚시꾼", note: "찾으면 주변을 쫓아요" },
  { name: "통통배 선장", note: "배가 뻗은 방향을 알아채요" },
  { name: "등대지기", note: "띄엄띄엄 넓게 찾아요" },
  { name: "고기잡이배 선장", note: "배가 들어갈 자리를 따져요" },
  { name: "해양 구조대원", note: "배를 잘 숨겨요" },
  { name: "바다 탐험가", note: "어디가 그럴듯한지 곧잘 따져요" },
  { name: "백전노장 항해사", note: "실수가 거의 없어요" },
  { name: "바다의 전설", note: "가장 그럴듯한 칸만 쏴요" },
];
const GUIDE = [
  "내 배 4척을 바다에 숨겨요",
  "번갈아 한 칸씩 쏴서 상대 배를 찾아요",
  "다 찾은 배의 둘레는 저절로 빈 바다가 돼요",
  "상대 배 4척을 먼저 다 찾으면 이겨요",
];

function dailyText({ today, state, streak }) {
  if (state.kind === "solved") return `오늘 ${state.used}번 만에 다 찾았어요 ✓${streak > 1 ? ` · ${streak}일 연속` : ""}`;
  if (state.kind === "failed") return "오늘은 다 못 찾았어요 · 자정에 새 바다가 나와요";
  if (state.kind === "playing") return `이어서 하기 · 남은 기회 ${dailyChances(today) - state.used}번`;
  return `${dailyChances(today)}번 안에 숨은 배 4척을 찾아요. 하루 한 번이에요`;
}

export default function SeaGame() {
  const topRef = useRef(null);
  const roundRef = useRef(0);
  const [record, setRecord] = useState(EMPTY_RECORD);
  /** 오늘의 바다 상태(날짜는 방문자 기기에서 한국 시간으로 계산해요) */
  const [daily, setDaily] = useState(null);
  /** 지금 하는 것: { kind: "daily" } · { kind: "vs", level, streak } */
  const [play, setPlay] = useState(null);

  const refresh = useCallback(() => {
    setRecord(loadRecord());
    setDaily(dailyStatus());
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  useOnReturn(refresh);

  const toTop = useCallback(() => requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" })), []);
  const start = (next) => {
    roundRef.current += 1;
    setPlay({ ...next, round: roundRef.current });
    toTop();
  };
  const startVs = (level, streak) => start({ kind: "vs", level, streak });
  const exit = () => {
    setPlay(null);
    refresh();
    toTop();
  };

  if (play) {
    return (
      <div className={s.anchor} ref={topRef}>
        {play.kind === "daily" ? (
          <SeaDaily key={play.round} onExit={exit} />
        ) : (
          <SeaVs
            key={play.round}
            level={play.level}
            foe={FOES[play.level - 1]}
            startStreak={play.streak}
            onExit={exit}
            onTop={toTop}
            // 무한 연승으로 처음 넘어갈 때(null)는 저장된 이어 할 연승부터
            onNext={(level, streak) => startVs(level, streak ?? loadRecord().vsStreakSaved)}
          />
        )}
      </div>
    );
  }

  const today = daily && DAY_LEVELS[levelOf(daily.today)];
  return (
    <div className={s.anchor} ref={topRef}>
      <button type="button" className={styles.slideDaily} onClick={() => start({ kind: "daily" })}>
        <span>
          <strong>
            오늘의 바다
            {today && <span className={`${styles.lv} ${styles[`lv_${today.tone}`]}`}>{today.label}</span>}
          </strong>
          <small>{daily ? dailyText(daily) : "\u00a0"}</small>
        </span>
        <span className={styles.gameGo} aria-hidden="true">
          ›
        </span>
      </button>
      <VsStages
        id="sea-vs-title"
        record={record}
        foes={FOES}
        goal="숨은 배를 상대보다 먼저 다 찾으면 이겨요"
        guide={GUIDE}
        starNote={`${STAR_SHOTS}번 안에 다 찾고 이기면 ★을 받아요.`}
        onStart={startVs}
        clearSaved={clearVsSaved}
      >
        <SeaHow />
      </VsStages>
      <p className={styles.saveNote}>기록은 이 기기의 브라우저에만 저장돼요. 다른 기기에서는 처음부터 시작해요.</p>
    </div>
  );
}
