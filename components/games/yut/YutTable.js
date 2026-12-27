"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import games from "../games.module.css";
import styles from "./yut.module.css";
import { canThrow } from "@/lib/games/yut/game";
import { SPOT_AT, BOARD } from "@/lib/games/yut/layout";
import { moveFrames } from "@/lib/games/yut/motion";
import { keyOf, movableFrom, shownTargets, tapAt, targetsOf, trailsOf } from "@/lib/games/yut/picking";
import { eventMs, LANDED_MS, landMs } from "@/lib/games/yut/timing";
import { FINISH_SPOT, HOME, spotOf } from "@/lib/games/yut/yut";
import { Cards, Choices, MARK_TEXT, Pop, SIDE_COLORS, stepsText, THROW_NAMES, ThrowPicture, Tray } from "./parts";
import { useShow } from "./useShow";
import YutBoard from "./YutBoard";
import YutSticks from "./YutSticks";

/*
 * 윷놀이 한 판을 하는 자리: 편 이름표, 윷판, 나온 윷, 멍석과 [던지기].
 * 판(play)을 받아 생긴 일을 하나씩 연출하고(useShow), 내 차례면 던지기·말 고르기를 받아 밖으로 알려요.
 * 규칙 계산과 컴퓨터는 밖에서 해요: 컴퓨터와 대결과 가족끼리가 함께 써요(YutGame.js).
 */

/** 움직일 길이 하나뿐이면 이만큼 보여 준 뒤 저절로 가요 */
const AUTO_MOVE_MS = 260;
/** 진짜 윷을 던지고 결과만 누를 때: 큰 글자를 보여 주는 만큼만 */
const MANUAL_MS = 620;
const MANUAL_WASTED_MS = 1500;
const manualMs = (event) => (event.kind === "throw" ? (event.wasted.length > 0 ? MANUAL_WASTED_MS : MANUAL_MS) : eventMs(event));
/** 진짜 윷의 결과 버튼 차례 */
const RESULTS = [1, 2, 3, 4, 5, -1];

/**
 * play: 지금 판 · names: 편 이름 · wins: 편마다 이긴 판 수(없으면 안 보여요)
 * me: 나의 편(잡혔을 때의 글이 달라져요. 가족끼리는 null) · isMine: 이 판에서 던지고 고를 차례가 화면 앞의 사람인지
 * turnText: 차례 글 · manual: 진짜 윷을 던지고 결과만 누르는 판
 * onThrow(seq) · onResult(seq, result)(manual일 때) · onMove(seq, result, from) · onSettled(seq): 연출이 끝나 지금 판이 그대로 보일 때
 * footer: 판이 끝나면 멍석 자리에 놓을 결과와 버튼
 */
export default function YutTable({ play, names, wins, me = null, isMine, turnText, manual = false, onThrow, onResult, onMove, onSettled, footer }) {
  const boardRef = useRef(null);
  const { shown, current, jumps } = useShow(play, manual ? manualMs : eventMs);
  const event = current?.last ?? null;
  const settled = current === null && shown === play;
  const myTurn = shown.winner === null && isMine(shown);

  const settledRef = useRef(onSettled);
  settledRef.current = onSettled;
  useEffect(() => {
    if (settled) settledRef.current?.(play.seq);
  }, [settled, play.seq]);

  /* ---------- 일마다 큰 글자 ---------- */
  const [pop, setPop] = useState(null);
  /** 다 떨어진 윷의 번호(결과가 "나온 윷"에 놓여요) */
  const [landed, setLanded] = useState(null);
  /** 화면을 읽어 주는 프로그램에 알려 줄 말 */
  const [spoken, setSpoken] = useState("");
  const eventSeq = current?.seq ?? null;
  useEffect(() => {
    if (!current || !event) return;
    const timers = [];
    const at = (ms, run) => timers.push(setTimeout(run, ms));
    const show = (message, part = "") => setPop({ key: `${current.seq}${part}`, ...message });
    const wasted = () => show({ title: "넘어가요", sub: "쓸 수 있는 말이 없어요", tone: "bad", holdMs: 700 }, "-wasted");
    const who = names[event.side];

    if (event.kind === "throw") {
      const land = manual ? 0 : LANDED_MS;
      at(land, () => {
        setLanded(current.seq);
        setSpoken(`${who}: ${THROW_NAMES[event.result]}, ${stepsText(event.result)}${event.again ? ", 한 번 더" : ""}`);
        show({
          icon: <ThrowPicture result={event.result} />,
          title: `${THROW_NAMES[event.result]}!`,
          sub: event.again ? "한 번 더!" : stepsText(event.result),
          tone: event.again ? "great" : event.result < 0 ? "bad" : "good",
          holdMs: manual ? 260 : event.again ? 650 : 330,
        });
      });
      if (event.wasted.length > 0) at(land + 620, wasted);
    } else {
      const land = landMs(event);
      const spot = spotOf(event.to);
      // 판 위쪽에서 일어난 일이면 글자는 아래쪽에
      const low = spot !== null && SPOT_AT[spot][1] < BOARD / 2;
      at(land, () => {
        if (event.caught) {
          const lostMine = event.caught.side === me;
          const many = event.caught.count > 1 ? `한꺼번에 ${event.caught.count}개!` : null;
          show({ icon: "💥", title: lostMine ? "잡혔어요" : "잡았다!", sub: many ?? (lostMine ? null : "한 번 더!"), tone: lostMine ? "bad" : "great", low, holdMs: 480 });
          setSpoken(`${who}: ${names[event.caught.side]} 말 ${event.caught.count}개를 잡았어요`);
        } else if (event.to === HOME) {
          show({ icon: "🏁", title: "도착!", tone: me === null || event.side === me ? "great" : "good", holdMs: 350 });
          setSpoken(`${who}: 말 ${event.carried}개 도착`);
        } else if (event.joined > 0) {
          show({ title: `업었다 ×${event.carried + event.joined}`, tone: "good", low, holdMs: 300 });
          setSpoken(`${who}: 말을 업었어요`);
        } else {
          setSpoken(`${who}: ${THROW_NAMES[event.result]}로 옮겼어요`);
        }
      });
      if (event.wasted.length > 0) at(land + 620, wasted);
    }
    return () => timers.forEach(clearTimeout);
    // 일이 하나 생길 때마다 한 번
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventSeq]);

  /* ---------- 나온 윷 ---------- */
  const thrown = event?.kind === "throw" && landed === eventSeq;
  let tray = shown.tray;
  if (event?.kind === "throw" && thrown) tray = [...tray, event.result];
  if (event?.kind === "move") {
    const used = tray.indexOf(event.result);
    tray = tray.filter((_, i) => i !== used);
  }

  /* ---------- 던지기 ---------- */
  const throwable = settled && myTurn && canThrow(shown);
  const [holding, setHolding] = useState(false);
  const throwNow = () => {
    setHolding(false);
    if (throwable && !manual) onThrow(shown.seq);
  };
  const hold = () => throwable && !manual && setHolding(true);
  // 누른 채 밖에서 손을 떼도 흔들림이 멈추게
  useEffect(() => {
    if (!holding) return;
    const stop = () => setHolding(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [holding]);
  // 키보드: Space·R로 던져요(버튼에 초점이 있으면 버튼이 먼저예요)
  const throwRef = useRef(throwNow);
  throwRef.current = throwNow;
  useEffect(() => {
    if (!throwable || manual) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A", "SUMMARY"].includes(e.target?.tagName)) return;
      if (e.key !== " " && e.key !== "r" && e.key !== "R") return;
      e.preventDefault();
      throwRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [throwable, manual]);

  /* ---------- 말 고르기 ---------- */
  const choosing = settled && myTurn && !canThrow(shown);
  const targets = useMemo(() => (choosing ? targetsOf(shown) : []), [choosing, shown]);
  const froms = movableFrom(targets);
  const [pickedAt, setPickedAt] = useState({ seq: -1, from: null });
  // 움직일 말이 하나뿐이면 골라 둔 것으로(갈 자리만 고르면 되게)
  const picked = !choosing ? null : froms.length === 1 ? froms[0] : pickedAt.seq === shown.seq ? pickedAt.from : null;
  const go = (result, from) => onMove(shown.seq, result, from);

  const only = targets.length === 1 ? targets[0] : null;
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    if (!only) return;
    const timer = setTimeout(() => goRef.current(only.result, only.from), AUTO_MOVE_MS);
    return () => clearTimeout(timer);
  }, [only]);

  const onTap = (at) => {
    const tapped = tapAt(shown, 0, targets, picked, at);
    if ("go" in tapped) go(tapped.go.result, tapped.go.from);
    else if (tapped.pick !== picked) setPickedAt({ seq: shown.seq, from: tapped.pick });
  };

  // 나온 윷이 여러 가지면 갈 자리에 어느 윷으로 가는지 적어요(잡기·도착은 색으로 알아요). 하나뿐이면 무슨 일이 생기는지
  const manyThrows = new Set(shown.tray).size > 1;
  const ends = shownTargets(targets, picked);
  const marks = ends.map(({ at, kind, result }) => ({ at, kind, label: manyThrows ? THROW_NAMES[result] : (MARK_TEXT[kind] ?? null) }));
  // 움직이는 동안에는 닿을 자리를 보여 줘요(컴퓨터나 다른 편이 어디로 가는지 눈으로 따라가게)
  if (event?.kind === "move") marks.push({ at: SPOT_AT[spotOf(event.to) ?? FINISH_SPOT], kind: "go", label: null });

  const motion = useMemo(
    () => (current && event?.kind === "move" ? moveFrames(shown.sides, current.sides, event, 0) : null),
    // 같은 일을 보여 주는 동안은 그대로
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventSeq],
  );

  /* ---------- 안내 ---------- */
  let hint = "";
  if (myTurn && settled) {
    const more = shown.seq > 0 && shown.last?.side === shown.turn;
    if (throwable) hint = manual ? (more ? "한 번 더 던지고 결과를 눌러요" : "윷을 던지고 결과를 눌러요") : more ? "한 번 더 던져요" : "윷을 던져요";
    else if (only) hint = "말이 움직여요";
    else if (picked === null) hint = "움직일 말을 눌러요";
    else hint = ends.length > 1 ? "갈 자리를 눌러요" : "한 번 더 누르면 출발!";
  } else if (event?.kind === "throw") hint = thrown ? "" : "윷을 던졌어요";
  else if (event?.kind === "move") hint = "말이 움직여요";

  // 마지막에 던진 모양이 그대로 누워 있어요(말이 움직이는 동안에도)
  const [resting, setResting] = useState(null);
  if (shown.last?.kind === "throw" && resting?.seq !== shown.seq) setResting({ seq: shown.seq, sticks: shown.last.sticks });
  const throwing = useMemo(
    () => (current?.last?.kind === "throw" ? { seq: current.seq, sticks: current.last.sticks } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventSeq],
  );

  const isOff = useCallback((result) => choosing && !targets.some((t) => t.result === result), [choosing, targets]);
  const turn = shown.winner === null ? shown.turn : null;

  return (
    <div className={styles.table}>
      <Cards sides={shown.sides} names={names} wins={wins} turn={turn} pieces={shown.rules.pieces} />

      <div className={styles.boardBox} ref={boardRef}>
        <YutBoard
          sides={shown.sides}
          motion={motion}
          jumps={jumps}
          turn={turn}
          movable={choosing && !only ? froms.map((from) => keyOf(shown, from)) : []}
          picked={picked !== null && !only ? [keyOf(shown, picked)] : []}
          marks={marks}
          trails={trailsOf(targets, picked)}
          markColor={SIDE_COLORS[shown.turn]}
          onTap={choosing && !only ? onTap : null}
        />
        <Pop message={pop} />
      </div>
      <p className={styles.srOnly} role="status">
        {spoken}
      </p>
      {choosing && !only && <Choices targets={targets} onGo={go} />}

      <div className={styles.side}>
        {footer ?? (
          <>
            <Tray tray={tray} back={shown.rules.back} fresh={thrown} isOff={isOff} />
            <div className={`${styles.bottom} ${manual ? styles.bottomManual : ""}`}>
              {!manual && <YutSticks resting={resting} throwing={throwing} back={shown.rules.back} shaking={holding} toward={boardRef} onClick={throwable ? throwNow : undefined} />}
              <div className={styles.controls}>
                <p className={styles.status} style={turn === null ? undefined : { "--side": SIDE_COLORS[turn] }}>
                  <b className={myTurn ? styles.statusMine : ""}>{turn === null ? "" : turnText(shown)}</b>
                  <span>{hint || "\u00a0"}</span>
                </p>
                {manual ? (
                  <div className={styles.results} role="group" aria-label="나온 윷 고르기">
                    {RESULTS.filter((r) => r > 0 || shown.rules.back).map((r) => (
                      <button key={r} type="button" disabled={!throwable} onClick={() => onResult(shown.seq, r)}>
                        <ThrowPicture result={r} />
                        {THROW_NAMES[r]}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button type="button" className={`${games.primary} ${styles.throwBtn}`} disabled={!throwable} onPointerDown={hold} onClick={throwNow}>
                    던지기
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
