"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import games from "../games.module.css";
import s from "./sea.module.css";
import useShowResult from "../useShowResult";
import { ENDLESS } from "../VsStages";
import SeaPlacer from "./SeaPlacer";
import { FoeHead, foundShips, HowToFire, RESULT_MS, Sea, shipObject, shotText, Status, Targets } from "./Sea";
import { BOT, botCell, ME, newGame, shoot, STAR_SHOTS } from "@/lib/games/sea/game";
import { FLEET, marksOf, sunkShips } from "@/lib/games/sea/sea";
import { addVsStreak, addVsWin, clearVsSaved, hasStar, loadRecord, VS_LEVELS } from "@/lib/games/sea/record";

/*
 * 컴퓨터와 대결 한 판(판마다 새로 만들어요): 배를 숨기고(SeaPlacer), 번갈아 한 칸씩 쏴요. 늘 내가 먼저예요.
 * level 0(ENDLESS)은 무한 연승: 가장 센 컴퓨터와 하고, 이기면 연승 +1, 지면 끝이에요.
 */

/** 상대가 쏘기 전에 뜸 들이는 시간(내가 쏜 결과를 볼 틈) */
const BOT_MS = 950;
/** 상대 차례에 미리 누른 칸을 쏘기 전에, 상대가 쏜 결과를 보여 주는 시간 */
const NEXT_MS = 400;

const foeShotText = ({ result, ship }) =>
  result === "miss" ? "상대는 빈 바다를 쐈어요" : result === "hit" ? `상대가 내 ${shipObject(ship)} 맞혔어요` : `상대가 내 ${shipObject(ship)} 다 찾았어요`;

export default function SeaVs({ level, foe, startStreak, onNext, onExit, onTop }) {
  const endless = level === ENDLESS;
  const skill = endless ? VS_LEVELS : level;
  /** 배를 숨기는 동안은 null. 시작하면 { game, shots: [내가, 상대가] 마지막으로 쏜 것 { key, cell, result, ship } } */
  const [play, setPlay] = useState(null);
  /** 고른 칸 { cell, sure }. sure면 상대 차례에 미리 쏘려고 누른 칸이에요(Targets) */
  const [aim, setAim] = useState(null);
  const [streak, setStreak] = useState(startStreak);
  /** 이번 판에서 새로 얻은 것(끝나면 한 번 정해져요) */
  const [earned, setEarned] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const byKeyboard = useRef(false);

  const game = play?.game ?? null;
  const over = game !== null && game.winner !== null;
  const won = over && game.winner === ME;
  /** 내가 쏜 횟수 */
  const used = game ? game.shots[ME].length : 0;

  const begin = (fleet, byKey) => {
    byKeyboard.current = byKey;
    setPlay({ game: newGame(fleet, skill), shots: [null, null] });
    onTop();
  };
  const fireAt = (side, cell) => {
    const next = shoot(game, side, cell);
    if (!next) return;
    // 무한 연승은 첫 칸을 쏠 때 이어서 할 자리를 써요(이기면 다시 저장. 지거나 판 중간에 나가면 연승이 끝나요)
    if (endless && used === 0) clearVsSaved();
    const shot = { ...next.last, key: next.shots[ME].length + next.shots[BOT].length };
    setPlay({ game: next, shots: play.shots.map((old, i) => (i === side ? shot : old)) });
    if (side === ME) setAim(null);
  };

  // 상대 차례: 잠깐 뜸을 들이고 한 칸
  useEffect(() => {
    if (!game || over || game.turn !== BOT) return;
    const timer = setTimeout(() => fireAt(BOT, botCell(game, skill)), BOT_MS);
    return () => clearTimeout(timer);
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps

  // 미리 누른 칸: 내 차례가 되면 저절로 쏴요. 그사이 다른 칸을 누르면 그 칸으로 바뀌어요
  useEffect(() => {
    if (!aim?.sure || over || game.turn !== ME) return;
    const timer = setTimeout(() => fireAt(ME, aim.cell), NEXT_MS);
    return () => clearTimeout(timer);
  }, [game, aim]); // eslint-disable-line react-hooks/exhaustive-deps

  // 판이 끝나면 바로 기록하고(마지막 한 방을 보는 동안 나가도 남게), 결과는 조금 뒤에 보여 줘요
  useEffect(() => {
    if (!over) return;
    if (!won) setEarned({});
    else if (endless) {
      setStreak(streak + 1);
      setEarned(addVsStreak(streak + 1));
    } else setEarned({ ...addVsWin(level, used <= STAR_SHOTS), hadStar: hasStar(loadRecord(), level) });
    const timer = setTimeout(() => setShowResult(true), RESULT_MS);
    return () => clearTimeout(timer);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = () => {
    if (!over && used > 0) {
      const msg = endless
        ? "지금 나가면 연승이 여기서 끝나요. 판이 끝난 뒤에 나가면 다음에 이어서 할 수 있어요. 나갈까요?"
        : "지금 나가면 이번 판은 사라져요. 나갈까요?";
      if (!window.confirm(msg)) return;
    }
    onExit();
  };

  const [foeSea, mySea] = useMemo(() => {
    if (!game) return [];
    return [BOT, ME].map((side) => {
      const shots = game.shots[1 - side];
      return { marks: marksOf(game.fleets[side], shots), sunk: sunkShips(game.fleets[side], shots) };
    });
  }, [game]);

  const top = (
    <div className={games.slideTop}>
      <span className={games.slideTitle}>{endless ? `👑 무한 연승 · ${streak}연승 중` : `${level}단계 · ${foe.name}`}</span>
      <button type="button" className={games.slideBack} onClick={leave}>
        단계 고르기
      </button>
    </div>
  );
  if (!game)
    return (
      <div className={s.play}>
        {top}
        <SeaPlacer onDone={begin} />
      </div>
    );

  const [myShot, foeShot] = play.shots;
  const myTurn = game.turn === ME;
  const myShipsLeft = FLEET.length - mySea.sunk.length;
  /** 위쪽 안내: 색, 큰 글, 작은 글 */
  const status = () => {
    if (won) return ["win", "이겼어요!", "숨은 배 4척을 먼저 다 찾았어요"];
    if (over) return ["lose", "졌어요", "상대가 내 배를 먼저 다 찾았어요"];
    if (!myTurn) return ["wait", shotText(myShot), aim?.sure ? "상대가 쏘고 나면 바로 쏴요" : "상대가 고르고 있어요…"];
    if (aim && !aim.sure) return ["go", "내 차례!", "한 번 더 누르면 쏴요"];
    return ["go", "내 차례!", foeShot ? foeShotText(foeShot) : <HowToFire key="how" />];
  };
  const [tone, title, text] = status();
  return (
    <div className={s.play}>
      {top}
      <div className={s.table}>
        <Status tone={tone} title={title}>
          {text}
        </Status>
        <div className={s.foe}>
          <FoeHead title="상대 바다" found={foeSea.sunk} />
          <div className={s.big}>
            <Sea marks={foeSea.marks} ships={foundShips(game.fleets[BOT], foeSea.sunk, showResult)} last={myShot?.cell} shot={myShot}>
              {!over && (
                <Targets
                  name="상대 바다"
                  marks={foeSea.marks}
                  aim={aim}
                  ready={myTurn}
                  focusFirst={byKeyboard.current}
                  onAim={setAim}
                  onFire={(cell) => fireAt(ME, cell)}
                />
              )}
            </Sea>
          </div>
        </div>
        <div className={s.mine}>
          <div className={s.small}>
            <Sea
              mine
              marks={mySea.marks}
              ships={game.fleets[ME].map((ship, index) => ({ index, ship, tone: mySea.sunk.includes(index) ? "lost" : "own" }))}
              last={foeShot?.cell}
              shot={foeShot}
              label={`내 바다. 상대가 ${game.shots[BOT].length}번 쐈고, 내 배는 ${myShipsLeft}척 남았어요`}
            />
          </div>
          {showResult ? (
            <Result {...{ level, endless, won, used, streak, earned, onNext, onExit }} />
          ) : (
            <div className={s.info}>
              <b>내 바다</b>
              <span>내 배 {myShipsLeft}척 남음</span>
              <span>
                내가 쏜 횟수 <strong>{used}번</strong>
              </span>
              {!endless &&
                (used < STAR_SHOTS || (won && used === STAR_SHOTS) ? (
                  <small className={s.star}>{STAR_SHOTS}번 안에 이기면 ★</small>
                ) : (
                  <small>{STAR_SHOTS}번을 다 써서 ★은 다음에</small>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 판이 끝난 뒤: 내 바다 옆 자리에 결과와 다음에 할 일 */
function Result({ level, endless, won, used, streak, earned, onNext, onExit }) {
  const ref = useRef(null);
  useShowResult(ref, true);
  let title = won ? `${used}번 만에 승리!` : "아쉬워요";
  let note = won ? null : "못 찾은 배는 흐리게 보여요";
  let next = ["다시 도전", () => onNext(level, 0)];
  if (endless) {
    if (streak) title = won ? `${streak}연승!` : `${streak}연승에서 멈췄어요`;
    if (won && earned.newBest) note = "🎉 새 기록이에요!";
    if (won) next = ["다음 판", () => onNext(ENDLESS, streak)];
  } else if (won) {
    if (earned.newLegend) note = "👑 전설! 무한 연승이 열렸어요";
    else if (earned.newStar) note = "★을 받았어요!";
    else if (!earned.hadStar) note = `★은 ${STAR_SHOTS}번 안에 이기면 받아요`;
    next = level < VS_LEVELS ? ["다음 단계", () => onNext(level + 1, 0)] : ["👑 무한 연승", () => onNext(ENDLESS, null)];
  }
  return (
    <div className={`${s.info} ${s.result}`} ref={ref} role="status">
      <p className={s.resultTitle}>{title}</p>
      {note && <span className={won ? s.note : undefined}>{note}</span>}
      <button type="button" className={games.primary} onClick={next[1]}>
        {next[0]}
      </button>
      <button type="button" className={games.slideBack} onClick={onExit}>
        단계 고르기
      </button>
    </div>
  );
}
