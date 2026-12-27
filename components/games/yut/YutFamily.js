"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import games from "../games.module.css";
import styles from "./yut.module.css";
import { canThrow, newYutPlay, PIECE_OPTIONS, spendThrow, throwYut } from "@/lib/games/yut/game";
import { targetsOf } from "@/lib/games/yut/picking";
import { LANDED_MS } from "@/lib/games/yut/timing";
import { throwOf, throwsAgain, tossSticks } from "@/lib/games/yut/yut";
import { HAVE, loadFamily, MINUTES, saveFamily, SIDE_OPTIONS, sticksFor } from "@/lib/games/yut/family";
import { Pop, SIDE_NAMES, stepsText, THROW_NAMES, ThrowPicture, Tray } from "./parts";
import { useShowResult } from "./YutVs";
import YutSticks from "./YutSticks";
import YutTable from "./YutTable";

/*
 * 가족끼리: 한 화면을 가운데 놓고 2~4편이 돌아가며 해요. 이름은 받지 않고 편을 색으로 불러요.
 * 집에 윷이 있으면 화면은 말판으로만, 말판이 있으면 화면은 윷 던지기로만 쓸 수 있어요.
 * 던지거나 옮길 때마다 저장해서, 화면이 꺼지거나 다른 데 다녀와도 이어서 할 수 있어요(lib/games/yut/family.js).
 */

const HAVE_TEXT = {
  none: ["아무것도 없어요", "윷도 말판도 이 화면으로 해요"],
  sticks: ["윷이 있어요", "윷은 진짜로 던지고, 화면은 말판으로 써요"],
  board: ["말판이 있어요", "화면은 윷 던지기로만 써요"],
};

/** 고르기 한 줄: 가운데 하나만 켜져요 */
function Choice({ label, options, value, onPick, text }) {
  return (
    <div className={styles.optRow}>
      <span id={`yut-opt-${label}`}>{label}</span>
      <div className={styles.optBtns} role="group" aria-labelledby={`yut-opt-${label}`}>
        {options.map((option) => (
          <button key={String(option)} type="button" className={option === value ? styles.optOn : ""} aria-pressed={option === value} onClick={() => onPick(option)}>
            {text(option)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** 첫 화면의 "가족끼리" 칸: 설정을 고르고 시작하거나, 하던 판을 이어서 해요 */
export function FamilyMenu({ onStart }) {
  const [saved, setSaved] = useState(null);
  const [options, setOptions] = useState(null);
  useEffect(() => {
    const now = loadFamily();
    setSaved(now);
    setOptions(now.options);
  }, []);
  if (!options) return <div className={styles.menuWait} />;

  const set = (part) => setOptions({ ...options, ...part });
  const game = saved.game;
  const onlyThrow = options.have === "board";
  const start = () => {
    if (game && !onlyThrow && !window.confirm("하던 판은 사라져요. 새로 시작할까요?")) return;
    // 윷 던지기만 쓸 때는 하던 판을 그대로 남겨 둬요
    if (!onlyThrow || !game) saveFamily(options, null);
    onStart(options, null);
  };
  return (
    <>
      {game && (
        <div className={styles.resume}>
          <p>
            <b>하던 판이 있어요</b>
            <small>
              {saved.options.sides}편 · 말 {saved.options.pieces}개 · {SIDE_NAMES[game.play.turn]} 편 차례
            </small>
          </p>
          <button type="button" className={games.primary} onClick={() => onStart(saved.options, game)}>
            이어서 하기
          </button>
        </div>
      )}
      <h3 className={styles.optTitle}>집에 무엇이 있나요?</h3>
      <div className={styles.have} role="group" aria-label="집에 있는 것">
        {HAVE.map((have) => (
          <button key={have} type="button" className={options.have === have ? styles.haveOn : ""} aria-pressed={options.have === have} onClick={() => set({ have })}>
            <b>{HAVE_TEXT[have][0]}</b>
            <small>{HAVE_TEXT[have][1]}</small>
          </button>
        ))}
      </div>
      {!onlyThrow && (
        <>
          <Choice label="편 나누기" options={SIDE_OPTIONS} value={options.sides} onPick={(sides) => set({ sides })} text={(n) => `${n}편`} />
          <Choice label="말 개수" options={PIECE_OPTIONS} value={options.pieces} onPick={(pieces) => set({ pieces })} text={(n) => `${n}개`} />
        </>
      )}
      <Choice label="빽도" options={[true, false]} value={options.back} onPick={(back) => set({ back })} text={(on) => (on ? "있음" : "없음")} />
      <p className={styles.optNote}>
        {onlyThrow
          ? "빽도가 있으면 빨간 표시가 된 윷 하나만 뒤집혔을 때 뒤로 한 칸 가요."
          : `한 편에 몇 명이든 괜찮아요. 번갈아 던지면 돼요. 쉬지 않고 하면 한 판에 ${MINUTES[options.sides][options.pieces]}분쯤 걸려요.`}
      </p>
      <button type="button" className={`${games.primary} ${styles.startBtn}`} onClick={start}>
        {onlyThrow ? "윷 던지러 가기" : "시작"}
      </button>
    </>
  );
}

/* ---------- 말판까지 화면으로 하는 판 ---------- */

/** 되돌아가서 다시 고를 것이 있는 판인지(저절로 가는 자리로 돌아가면 곧바로 또 가 버려요) */
const hasChoice = (play) => canThrow(play) || targetsOf(play).length > 1;

export function FamilyGame({ options, saved, onExit, onAgain }) {
  const manual = options.have === "sticks";
  const names = SIDE_NAMES.slice(0, options.sides);
  const [wins] = useState(() => saved?.wins ?? Array(options.sides).fill(0));
  /** past: 되돌아갈 수 있는 판들. 화면에서 던진 윷은 되돌리지 않아요(다시 던지면 불공평하니까) */
  const [{ play, past }, setState] = useState(() => ({ play: saved?.play ?? newYutPlay(options.sides, { pieces: options.pieces, back: options.back }, saved?.first ?? 0), past: [] }));
  const [settledSeq, setSettledSeq] = useState(null);
  const resultRef = useRef(null);
  const over = play.winner !== null;
  const showResult = over && settledSeq === play.seq;
  useShowResult(resultRef, showResult);

  useEffect(() => {
    saveFamily(options, over ? null : { play, wins });
  }, [options, play, wins, over]);

  /** 보고 있던 판(seq)이 지났으면 무시해요(두 번 눌렀을 때) */
  const act = useCallback((seq, run, keepPast) => {
    setState((cur) => {
      if (cur.play.seq !== seq) return cur;
      const next = run(cur.play);
      return next ? { play: next, past: keepPast ? [...cur.past, cur.play] : [] } : cur;
    });
  }, []);
  const toss = (seq) => {
    const sticks = tossSticks(Math.random);
    act(seq, (cur) => throwYut(cur, sticks), false);
  };

  const backTo = past.reduce((found, before, i) => (hasChoice(before) ? i : found), -1);
  const undo = () => setState((cur) => ({ play: { ...cur.past[backTo], seq: cur.play.seq + 1, last: null }, past: cur.past.slice(0, backTo) }));

  const nextWins = over ? wins.map((n, side) => n + (side === play.winner ? 1 : 0)) : wins;
  const footer = showResult && (
    <div className={`${games.slideResult} ${styles.result}`} ref={resultRef} role="status">
      <p className={games.endTitle}>🎉 {names[play.winner]} 편이 이겼어요!</p>
      <p className={styles.score}>{names.map((name, side) => `${name} ${nextWins[side]}승`).join(" · ")}</p>
      <div className={`${games.btns} ${styles.endBtns}`}>
        <button type="button" className={games.primary} onClick={() => onAgain({ wins: nextWins, first: play.winner })}>
          한 판 더
        </button>
        <button type="button" className={games.btn} onClick={onExit}>
          처음으로
        </button>
      </div>
      <p className={games.spNote}>다음 판은 이긴 편부터 던져요.</p>
    </div>
  );

  return (
    <div className={styles.play}>
      <div className={games.slideTop}>
        <span className={games.slideTitle}>
          가족끼리 · {options.sides}편 · 말 {options.pieces}개
        </span>
        <span className={styles.topBtns}>
          {!over && (
            <button type="button" className={games.slideBack} disabled={backTo < 0} onClick={undo}>
              ↩ 되돌리기
            </button>
          )}
          <button type="button" className={games.slideBack} onClick={onExit}>
            나가기
          </button>
        </span>
      </div>
      <YutTable
        play={play}
        names={names}
        wins={nextWins}
        isMine={() => true}
        turnText={(shown) => `${names[shown.turn]} 편 차례`}
        manual={manual}
        onThrow={toss}
        onResult={(seq, result) => act(seq, (cur) => throwYut(cur, sticksFor(result)), true)}
        onMove={(seq, result, from) => act(seq, (cur) => spendThrow(cur, result, from), true)}
        onSettled={setSettledSeq}
        footer={footer || undefined}
      />
    </div>
  );
}

/* ---------- 윷 던지기만(말판은 진짜로) ---------- */

/** 지난 차례를 몇 번까지 보여 줄지 */
const LOG_MAX = 6;

export function ThrowOnly({ back, onExit }) {
  const [throwing, setThrowing] = useState(null);
  const [resting, setResting] = useState(null);
  /** 이번 차례에 나온 윷과, 다음에 던지면 새 차례인지 */
  const [turn, setTurn] = useState({ tray: [], done: true });
  const [log, setLog] = useState([]);
  const [pop, setPop] = useState(null);
  const [holding, setHolding] = useState(false);
  const panelRef = useRef(null);

  const toss = () => {
    setHolding(false);
    if (throwing) return;
    if (turn.done && turn.tray.length > 0) {
      setLog([turn.tray, ...log].slice(0, LOG_MAX));
      setTurn({ tray: [], done: false });
    }
    setThrowing({ seq: (resting?.seq ?? 0) + 1, sticks: tossSticks(Math.random) });
  };
  useEffect(() => {
    if (!throwing) return;
    const timer = setTimeout(() => {
      const result = throwOf(throwing.sticks, back);
      const again = throwsAgain(result);
      setResting(throwing);
      setThrowing(null);
      setTurn((cur) => ({ tray: [...cur.tray, result], done: !again }));
      setPop({
        key: `${throwing.seq}`,
        icon: <ThrowPicture result={result} />,
        title: `${THROW_NAMES[result]}!`,
        sub: again ? "한 번 더!" : stepsText(result),
        tone: again ? "great" : result < 0 ? "bad" : "good",
        holdMs: 900,
      });
    }, LANDED_MS);
    return () => clearTimeout(timer);
  }, [throwing, back]);

  // 둘째 줄은 비어 있어도 자리를 남겨 둬요(던질 때마다 버튼이 위아래로 안 움직이게)
  const [say, more] = throwing
    ? ["윷을 던졌어요", ""]
    : turn.tray.length === 0
      ? ["윷을 던져요", "멍석을 눌러도 던져요"]
      : turn.done
        ? ["다음 사람 차례예요", "상대 말을 잡았으면 한 번 더 던져요"]
        : ["한 번 더 던져요!", ""];
  return (
    <div className={styles.play}>
      <div className={games.slideTop}>
        <span className={games.slideTitle}>윷 던지기</span>
        <button type="button" className={games.slideBack} onClick={onExit}>
          나가기
        </button>
      </div>
      <div className={styles.throwPanel} ref={panelRef}>
        <YutSticks resting={resting} throwing={throwing} back={back} shaking={holding} onClick={toss} />
        <Pop message={pop} />
      </div>
      <div className={styles.throwTray}>
        <Tray tray={turn.tray} back={back} fresh={!throwing} isOff={() => false} />
      </div>
      <p className={styles.throwSay} role="status">
        {say}
        <small>{more || "\u00a0"}</small>
      </p>
      <button
        type="button"
        className={`${games.primary} ${styles.throwBtn}`}
        disabled={Boolean(throwing)}
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onClick={toss}
      >
        던지기
      </button>
      {log.length > 0 && (
        <p className={styles.throwLog}>
          앞에서 나온 윷: {log.map((tray) => tray.map((r) => THROW_NAMES[r]).join("+")).join(" · ")}
        </p>
      )}
    </div>
  );
}
