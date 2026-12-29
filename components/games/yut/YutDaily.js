"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import games from "../games.module.css";
import styles from "./yut.module.css";
import PastDays from "../PastDays";
import { dateLabel, LEVELS, levelOf, loadPuzzleSet, loadSolved, puzzleFor, saveSolved, streakOf, todayKey } from "@/lib/games/daily";
import { BOARD, SPOT_AT } from "@/lib/games/yut/layout";
import { moveFrames } from "@/lib/games/yut/motion";
import { everyTarget, keyOf, movableFrom, trailsOf } from "@/lib/games/yut/picking";
import { answerFrom, giftsOn, ME, playPuzzle, startPuzzle } from "@/lib/games/yut/puzzle";
import { endsOf, fitting, NO_PICK, settlePick, tapBoard, tapThrow } from "@/lib/games/yut/puzzlePicking";
import { landMs } from "@/lib/games/yut/timing";
import { FINISH_SPOT, HOME, spotOf } from "@/lib/games/yut/yut";
import { Choices, Gifts, MARK_TEXT, Pop, SIDE_COLORS, THROW_NAMES, ThrowPicture, Tray } from "./parts";
import { useShow } from "./useShow";
import useShowResult from "../useShowResult";
import YutBoard from "./YutBoard";

/*
 * 오늘의 윷: 이미 나와 있는 윷을 어느 말에 어떤 차례로 쓸지 골라 내 말을 모두 내보내는 퍼즐이에요.
 * 던지기도 상대 차례도 없어요. 상대 말은 덤(🎁 윷 하나)을 달고 서 있고, 잡으면 그 윷을 받아요(규칙은 lib/games/yut/puzzle.js).
 * 말과 윷은 아무거나 먼저 골라요. 힌트·무르기·처음부터는 몇 번이든 쓸 수 있어요.
 */

export const DAILY_GAME = "yut";

/** 문제 하나. 풀면 onSolved({ tries, hint })를 한 번 불러요 */
function Puzzle({ text, result, onSolved, onExit }) {
  const [history, setHistory] = useState(() => [startPuzzle(text)]);
  const play = history[history.length - 1];
  const { shown, current, jumps } = useShow(play);
  const event = current?.last?.kind === "move" ? current.last : null;
  const settled = current === null && shown === play;
  const solved = settled && play.winner !== null;
  const start = history[0];

  const [picked, setPicked] = useState(NO_PICK);
  /** 이 윷들 가운데 하나로 도착해요: 어느 윷인지 묻는 중 */
  const [asking, setAsking] = useState([]);
  /** 힌트를 본 뒤의 안내: "shown" 또는 "noAnswer" */
  const [hint, setHint] = useState(null);
  // 기록에 들어갈 값: 되돌린 횟수(이어서 여러 번 무르면 한 번)와 힌트를 썼는지
  const undos = useRef(0);
  const goingBack = useRef(false);
  const hintUsed = useRef(false);
  const resultRef = useRef(null);
  useShowResult(resultRef, solved);

  /* ---------- 움직이기·무르기·힌트 ---------- */
  const clearPick = () => {
    setPicked(NO_PICK);
    setAsking([]);
    setHint(null);
  };
  const go = (move) => {
    const next = playPuzzle(play, move);
    if (!next) return;
    goingBack.current = false;
    clearPick();
    setHistory([...history, next]);
    if (next.winner !== null) onSolved({ tries: undos.current + 1, hint: hintUsed.current });
  };
  /** 판을 count개만 남겨요. 새 번호를 달아서 연출 없이 바로 그 판으로 돌아가요 */
  const rewind = (count) => {
    if (!goingBack.current) undos.current += 1;
    goingBack.current = true;
    clearPick();
    const kept = history.slice(0, count);
    setHistory([...kept.slice(0, -1), { ...kept[count - 1], seq: play.seq + 1, last: null }]);
  };
  /** 푼 뒤에 처음부터 다시: 되돌린 횟수와 힌트도 새로 세요 */
  const again = () => {
    undos.current = 0;
    hintUsed.current = false;
    goingBack.current = true; // 이 되돌리기는 횟수에 넣지 않아요
    rewind(1);
  };
  const showHint = () => {
    const answer = answerFrom(play);
    hintUsed.current = true;
    setAsking([]);
    setPicked(answer ? answer[0] : NO_PICK);
    setHint(answer ? "shown" : "noAnswer");
  };

  /* ---------- 말·윷 고르기 ---------- */
  const choosing = settled && !solved;
  const targets = useMemo(() => (choosing ? everyTarget(shown) : []), [choosing, shown]);
  const stuck = choosing && targets.length === 0;
  const pick = settlePick(targets, picked);
  const ends = endsOf(targets, pick);
  const apply = (tap) => {
    if ("go" in tap) {
      go(tap.go);
      return;
    }
    setHint(null);
    if ("ask" in tap) setAsking(tap.ask);
    else {
      setPicked(tap.pick);
      setAsking([]);
    }
  };

  /* ---------- 움직이는 동안의 큰 글자, 닿는 순간 받는 덤 ---------- */
  const [pop, setPop] = useState(null);
  const [landedSeq, setLandedSeq] = useState(null);
  const eventSeq = current?.seq ?? null;
  useEffect(() => {
    if (!current || !event) return;
    const timer = setTimeout(() => {
      setLandedSeq(current.seq);
      const spot = spotOf(event.to);
      // 판 위쪽에서 일어난 일이면 글자는 아래쪽에
      const show = (message) => setPop({ key: `${current.seq}`, low: spot !== null && SPOT_AT[spot][1] < BOARD / 2, ...message });
      if (event.caught) {
        const gift = current.tray[current.tray.length - 1];
        show({ icon: <ThrowPicture result={gift} />, title: "잡았다!", sub: `덤으로 ${THROW_NAMES[gift]}!`, tone: "great", holdMs: 620 });
      } else if (event.to === HOME) show({ icon: "🏁", title: "도착!", tone: "great", holdMs: 350 });
      else if (event.joined > 0) show({ title: `업었다 ×${event.carried + event.joined}`, tone: "good", holdMs: 300 });
    }, landMs(event));
    return () => clearTimeout(timer);
    // 일이 하나 생길 때마다 한 번
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventSeq]);

  // 움직이는 동안 쓴 윷은 빠져 있고, 잡은 말의 덤은 닿는 순간 들어와요
  const landed = current !== null && landedSeq === current.seq;
  const table = landed ? current : shown;
  const used = event && !landed ? shown.tray.indexOf(event.result) : -1;
  const tray = table.tray.filter((_, i) => i !== used);

  const manyThrows = new Set(shown.tray).size > 1;
  const marks = ends.map(({ at, kind, moves }) => ({
    at,
    kind,
    // 말을 골랐으면 어느 윷으로 가는지, 윷만 골랐으면 무슨 일이 생기는지
    label: pick.from !== null && manyThrows ? moves.map((move) => THROW_NAMES[move.result]).join("·") : (MARK_TEXT[kind] ?? null),
  }));
  if (event) marks.push({ at: SPOT_AT[spotOf(event.to) ?? FINISH_SPOT], kind: "go", label: null });
  const motion = useMemo(
    () => (current && event ? moveFrames(shown.sides, current.sides, event, ME) : null),
    // 같은 일을 보여 주는 동안은 그대로
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventSeq],
  );

  let status = "움직일 말이나 쓸 윷을 눌러요";
  if (event) status = "말이 움직여요";
  else if (stuck) status = "더 쓸 윷이 없어요. 무르기를 눌러 보세요";
  else if (hint === "noAnswer") status = "여기서는 못 풀어요. 무르기를 눌러 보세요";
  else if (hint === "shown") status = "이렇게 움직여 보세요";
  else if (asking.length > 0) status = "어느 윷으로 나갈까요? 윷을 눌러요";
  else if (pick.from !== null) status = ends.length === 1 && ends[0].moves.length === 1 ? "한 번 더 누르면 출발!" : "갈 자리나 쓸 윷을 눌러요";
  else if (pick.result !== null) status = "이 윷을 쓸 말을 눌러요";

  return (
    <div className={styles.table}>
      <p className={styles.goal}>
        나온 윷 {start.tray.length}개를 모두 써서 <b>내 말 {start.rules.pieces}개</b>를 다 내보내 보세요. 상대 말을 잡으면 🎁 달린 윷을 받아요.
      </p>
      <div className={styles.boardBox}>
        <YutBoard
          sides={shown.sides}
          motion={motion}
          jumps={jumps}
          turn={null}
          // 윷부터 골랐으면 그 윷을 쓸 수 있는 말만 빛나요
          movable={movableFrom(pick.from === null ? fitting(targets, pick) : targets).map((from) => keyOf(shown, from))}
          picked={pick.from !== null ? [keyOf(shown, pick.from)] : []}
          marks={marks}
          trails={trailsOf(fitting(targets, pick), pick.from)}
          markColor={SIDE_COLORS[ME]}
          onTap={choosing && !stuck ? (at) => apply(tapBoard(shown, targets, pick, at)) : null}
        >
          <Gifts gifts={giftsOn(table)} />
        </YutBoard>
        <Pop message={pop} />
      </div>
      {choosing && !stuck && <Choices targets={targets} onGo={(chosen, from) => go({ result: chosen, from })} />}

      <div className={styles.side}>
        {solved ? (
          <div className={`${games.slideResult} ${styles.result}`} ref={resultRef} role="status">
            <p className={games.endTitle}>정답이에요!</p>
            <p className={games.endText}>
              {result}
              {hintUsed.current ? " · 힌트를 썼어요" : ""}
            </p>
            <div className={`${games.btns} ${styles.endBtns}`}>
              <button type="button" className={games.primary} onClick={onExit}>
                처음으로
              </button>
              <button type="button" className={games.btn} onClick={again}>
                다시 풀어 보기
              </button>
            </div>
          </div>
        ) : (
          <>
            <Tray
              tray={tray}
              back
              fresh={landed && Boolean(event?.caught)}
              isOff={(r) => choosing && !targets.some((t) => t.result === r)}
              onPick={(r) => choosing && apply(tapThrow(targets, pick, r))}
              picked={pick.result}
              asking={asking}
            />
            <p className={`${styles.pzStatus} ${stuck || hint === "noAnswer" ? styles.pzWarn : ""}`} role="status">
              {status}
            </p>
            <div className={`${games.btns} ${styles.pzBtns}`}>
              <button type="button" className={games.btn} disabled={!choosing || stuck} onClick={showHint}>
                힌트
              </button>
              <button type="button" className={games.btn} disabled={history.length === 1} onClick={() => rewind(history.length - 1)}>
                무르기
              </button>
              <button type="button" className={games.btn} disabled={history.length === 1} onClick={() => rewind(1)}>
                처음부터
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** 오늘의 윷 화면: 오늘 문제와 지난 문제 */
export default function YutDaily({ onExit, onRecorded, onTop }) {
  const [today] = useState(() => todayKey());
  const [date, setDate] = useState(today);
  const [set, setSet] = useState(null);
  const [failed, setFailed] = useState(false);
  const [solved, setSolved] = useState({});
  /** 방금 푼 기록(결과 글에 써요) */
  const [done, setDone] = useState(null);

  useEffect(() => {
    setSolved(loadSolved(DAILY_GAME));
    loadPuzzleSet(DAILY_GAME)
      .then(setSet)
      .catch(() => setFailed(true));
  }, []);

  const level = LEVELS[levelOf(date)];
  const onSolved = (record) => {
    saveSolved(DAILY_GAME, date, { ...record, onDay: date === todayKey() });
    const now = loadSolved(DAILY_GAME);
    setSolved(now);
    setDone({ ...record, streak: date === today ? streakOf(now, today) : 0 });
    onRecorded();
  };
  const result = done && `${done.tries === 1 ? "한 번에 풀었어요!" : `${done.tries - 1}번 되돌린 끝에 풀었어요`}${done.streak > 1 ? ` · ${done.streak}일 연속` : ""}`;

  return (
    <div className={styles.play}>
      <div className={games.slideTop}>
        <span className={games.slideTitle}>
          {date === today ? "오늘의 윷" : "지난 윷"} · {dateLabel(date)}
          <span className={`${games.lv} ${games[`lv_${level.tone}`]}`}>{level.label}</span>
        </span>
        <button type="button" className={games.slideBack} onClick={onExit}>
          나가기
        </button>
      </div>
      {failed ? (
        <p className={games.pzError}>문제를 불러오지 못했어요. 잠시 뒤에 다시 들어와 주세요.</p>
      ) : set ? (
        <Puzzle key={date} text={puzzleFor(set, date).text} result={result} onSolved={onSolved} onExit={onExit} />
      ) : (
        <div className={styles.loading} role="status">
          문제를 불러오는 중…
        </div>
      )}
      <PastDays
        today={today}
        date={date}
        solved={solved}
        onPick={(d) => {
          setDone(null);
          setDate(d);
          onTop();
        }}
      />
    </div>
  );
}
