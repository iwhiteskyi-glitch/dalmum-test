"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import games from "../games.module.css";
import s from "./sea.module.css";
import useShowResult from "../useShowResult";
import { FoeHead, foundShips, HowToFire, RESULT_MS, Sea, shotText, Status, Targets } from "./Sea";
import { addDailyShot, dailyChances, dailyFleet, dailyStateOf, dailyStatus, loadDailyShots } from "@/lib/games/sea/daily";
import { fire, marksOf, sunkShips } from "@/lib/games/sea/sea";
import { LEVELS, levelOf, todayKey } from "@/lib/games/daily";

/*
 * 오늘의 바다: 상대 없이 혼자, 정해진 횟수 안에 숨은 배 4척을 찾아요. 하루 한 번이고, 쏠 때마다 저장해서 나갔다 와도 이어서 해요.
 * 날짜는 이 화면을 연 때로 정해요(자정이 지나도 하던 바다를 끝까지).
 */

export default function SeaDaily({ onExit }) {
  const [date] = useState(() => todayKey());
  const fleet = useMemo(() => dailyFleet(date), [date]);
  const [shots, setShots] = useState(() => loadDailyShots(date));
  /** 이 화면에서 마지막으로 쏜 것 { key, cell, result, ship } */
  const [shot, setShot] = useState(null);
  /** 손가락으로 고른 칸(Targets) */
  const [aim, setAim] = useState(null);
  const { kind, used } = dailyStateOf(date, shots);
  const over = kind === "solved" || kind === "failed";
  const [showResult, setShowResult] = useState(over);
  const resultRef = useRef(null);
  useShowResult(resultRef, showResult);

  const chances = dailyChances(date);
  const left = chances - used;
  const marks = useMemo(() => marksOf(fleet, shots), [fleet, shots]);
  const found = sunkShips(fleet, shots);

  useEffect(() => {
    if (!over || showResult) return;
    const timer = setTimeout(() => setShowResult(true), RESULT_MS);
    return () => clearTimeout(timer);
  }, [over, showResult]);

  const fireAt = (cell) => {
    const next = addDailyShot(date, shots, cell);
    if (next === shots) return;
    setShots(next);
    // 다른 창에서 더 쏘아 둔 판을 이어받았으면 이번 칸은 쏘지 않은 거예요
    setShot(next.at(-1) === cell ? { key: next.length, cell, ...fire(fleet, shots, cell) } : null);
    setAim(null);
  };

  /** 위쪽 안내: 색, 큰 글, 작은 글 */
  const status = () => {
    if (kind === "solved") return ["win", "다 찾았어요!", "숨은 배 4척을 모두 찾았어요"];
    if (kind === "failed") return ["lose", "기회를 다 썼어요", "못 찾은 배는 흐리게 보여요"];
    const title = shot ? shotText(shot) : used ? "이어서 찾아요" : `${chances}번 안에 배 4척을 찾아요`;
    if (aim) return ["go", title, "한 번 더 누르면 쏴요"];
    return ["go", title, used ? `남은 기회 ${left}번` : <HowToFire key="how" />];
  };
  const [tone, title, text] = status();
  const streak = kind === "solved" ? dailyStatus().streak : 0;

  return (
    <div className={s.play}>
      <div className={games.slideTop}>
        <span className={games.slideTitle}>오늘의 바다 · {LEVELS[levelOf(date)].label}</span>
        <button type="button" className={games.slideBack} onClick={onExit}>
          나가기
        </button>
      </div>
      <div className={`${s.table} ${s.daily}`}>
        <Status tone={tone} title={title}>
          {text}
        </Status>
        <div className={s.foe}>
          <FoeHead title="숨은 배" found={found} />
          <div className={s.big}>
            <Sea marks={marks} ships={foundShips(fleet, found, showResult)} last={shots.at(-1)} shot={shot}>
              {!over && <Targets name="오늘의 바다" marks={marks} aim={aim} ready onAim={setAim} onFire={fireAt} />}
            </Sea>
          </div>
        </div>
        {showResult ? (
          <div className={`${s.info} ${s.result}`} ref={resultRef} role="status">
            <p className={s.resultTitle}>{kind === "solved" ? `${used}번 만에 성공!` : found.length ? `${found.length}척을 찾았어요` : "아쉬워요"}</p>
            {streak > 1 && <span className={s.note}>{streak}일 연속으로 다 찾았어요</span>}
            <span>하루 한 번이에요. 자정에 새 바다가 나와요</span>
            <button type="button" className={games.primary} onClick={onExit}>
              처음으로
            </button>
          </div>
        ) : (
          <div className={s.info}>
            <span>
              남은 기회 <strong>{left}번</strong>
            </span>
            <div className={games.bar} aria-hidden="true">
              <i style={{ width: `${(left / chances) * 100}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
