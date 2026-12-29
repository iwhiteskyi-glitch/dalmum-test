"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./games.module.css";
import useOnReturn from "../useOnReturn";
import {
  BONUS,
  BONUS_LINE,
  canRoll,
  canWrite,
  CATEGORIES,
  LOWER,
  newTurn,
  randomFace,
  ROLLS_PER_TURN,
  rollTurn,
  scoreFor,
  toggleHold,
  totalOf,
  turnsDone,
  UPPER,
  upperSum,
  bonusOf,
  writeScore,
} from "@/lib/games/dice/dice";
import { diceBot } from "@/lib/games/dice/bot";
import { hold as holdIn, isRoundOver, roll as rollIn, startMatch, write as writeIn } from "@/lib/games/dice/match";
import {
  addSoloGame,
  addVsStreak,
  addVsWin,
  averageOf,
  clearVsSaved,
  EMPTY_RECORD,
  isVsLegend,
  isVsOpen,
  loadRecord,
  VS_AVERAGE,
  VS_LEVELS,
} from "@/lib/games/dice/record";
import { dailyBotLevel, dailyFaces, dailyStatus, dailyTarget, saveDaily } from "@/lib/games/dice/daily";
import { LEVELS as DAY_LEVELS, levelOf, todayKey } from "@/lib/games/daily";

// 족보 주사위 화면(비행기오락실 앱의 혼자 하기를 웹으로 옮겼어요).
//  - 최고 점수 도전: 12차례 혼자 굴려 최고 점수에 도전해요(최고·평균·판 수 기록)
//  - 컴퓨터와 대결: 컴퓨터와 번갈아 12차례씩, 총점이 높으면 이겨요(10단계 · 무한 연승)
// 주사위를 누르면 찜(남기기), 점수판 칸을 누르면 고르고 한 번 더 누르거나 [적기]로 적어요.
//  - 오늘의 주사위: 날짜마다 정해진 눈으로 하루 한 번, 오늘의 컴퓨터 점수 이상이면 성공(lib/games/dice/daily.js)
// 키보드: R 또는 Space 굴리기, 1~5 찜, Enter 고른 칸에 적기.

const ENDLESS = 0;
const ME = "me";
const BOT = "bot";
/** 굴리는 연출 시간(이동안 찜 안 한 주사위의 눈이 빠르게 바뀌어요) */
const ROLL_MS = 550;
/** 컴퓨터가 움직이기까지 bot.js가 정한 시간에 더하는 시간(앱의 방과 같은 빠르기) */
const BOT_EXTRA_MS = 250;
const BOT_MIN_MS = 500;
/** 마지막 칸을 적는 걸 본 뒤에 결과를 보여 줘요 */
const RESULT_DELAY_MS = 1200;

const NAMES = {
  ones: "1",
  twos: "2",
  threes: "3",
  fours: "4",
  fives: "5",
  sixes: "6",
  choice: "아무거나",
  four: "넷 같은",
  full: "셋·둘",
  small: "작은 줄",
  large: "큰 줄",
  five: "다섯 같은",
};
const HINTS = {
  ones: "1끼리 합",
  twos: "2끼리 합",
  threes: "3끼리 합",
  fours: "4끼리 합",
  fives: "5끼리 합",
  sixes: "6끼리 합",
  choice: "다섯 개 합",
  four: "같은 눈 4개 · 합",
  full: "같은 눈 3개+2개 · 합",
  small: "이어진 눈 4개 · 15점",
  large: "이어진 눈 5개 · 30점",
  five: "같은 눈 5개 · 50점",
};
/** 눈마다 점 자리(3×3 칸의 번호, 0이 왼쪽 위) */
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

const FIRST_HINT = "[굴리기]를 눌러 주사위를 던져요";
const HOLD_HINT = "남길 주사위를 눌러 찜하고, 다시 굴리거나 칸을 골라요";
const PICK_HINT = "점수판에서 적을 칸을 골라요";
/** 찜을 켜고 끌 수 있는 때: 한 번 이상 굴렸고 굴릴 기회가 남았을 때(5개를 다 찜해도 풀 수 있어요) */
const canHold = (turn) => turn.rolls > 0 && turn.rolls < ROLLS_PER_TURN;
const ALL_HELD_HINT = "5개를 모두 찜했어요. 칸을 고르거나, 주사위를 다시 눌러 찜을 풀어요";
const hintOf = (turn) =>
  turn.rolls === 0 ? FIRST_HINT : canRoll(turn) ? HOLD_HINT : canHold(turn) ? ALL_HELD_HINT : PICK_HINT;

/** 주사위 하나(점으로 그려요) */
export function Die({ value, held = false, rolling = false, onClick, disabled = true, slot }) {
  const cls = `${styles.dcDie} ${held ? styles.dcHeld : ""} ${rolling ? styles.dcRolling : ""} ${value === 1 ? styles.dcOne : ""}`;
  const pips = Array.from({ length: 9 }, (_, cell) => <i key={cell} className={PIPS[value]?.includes(cell) ? styles.dcPip : ""} />);
  if (!onClick) {
    return (
      <span className={cls} aria-hidden="true">
        {pips}
      </span>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled} aria-pressed={held} aria-label={`${slot + 1}번 주사위 ${value}${held ? " · 찜함" : ""}`} onClick={onClick}>
      {pips}
    </button>
  );
}

/** 굴리는 연출: start 뒤 ROLL_MS 동안 rolling */
function useRolling() {
  const [rolling, setRolling] = useState(false);
  useEffect(() => {
    if (!rolling) return;
    const t = setTimeout(() => setRolling(false), ROLL_MS);
    return () => clearTimeout(t);
  }, [rolling]);
  const start = useCallback(() => setRolling(true), []);
  return { rolling, start };
}

/**
 * 점수판 + 주사위 + [굴리기]·[적기]. 상태는 갖지 않고 받은 대로 그려요(혼자 하기·컴퓨터와 대결이 함께 써요).
 *  - active: 주사위·칸·버튼을 누를 수 있는지(내 차례)
 *  - preview: 빈칸에 "지금 적으면 몇 점"을 흐리게 보여 줄지(지금 차례인 사람의 점수판일 때)
 */
function Board({ sheet, turn, rolling, active, preview, message, onRoll, onHold, onWrite, footer }) {
  const [selected, setSelected] = useState(null);
  const [spin, setSpin] = useState([1, 1, 1, 1, 1]);
  const [five, setFive] = useState(0);

  // 고른 칸은 새로 굴리거나 내 차례가 아니게 되면 풀려요
  const [seenRolls, setSeenRolls] = useState(turn.rolls);
  if (seenRolls !== turn.rolls) {
    setSeenRolls(turn.rolls);
    setSelected(null);
  }
  if (selected && (!active || !canWrite(sheet, turn, selected))) setSelected(null);

  // 굴리는 동안 찜 안 한 주사위의 눈을 빠르게 바꿔요
  useEffect(() => {
    if (!rolling) return;
    const t = setInterval(() => setSpin(Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * 6))), 70);
    return () => clearInterval(t);
  }, [rolling]);

  // 굴러가기가 멈췄을 때 다섯 같은 눈이면 잠깐 축하
  const wasRolling = useRef(false);
  useEffect(() => {
    if (wasRolling.current && !rolling && turn.rolls > 0 && scoreFor("five", turn.dice) > 0) setFive((k) => k + 1);
    wasRolling.current = rolling;
  }, [rolling, turn]);
  const [fiveShown, setFiveShown] = useState(false);
  useEffect(() => {
    if (!five) return;
    setFiveShown(true);
    const t = setTimeout(() => setFiveShown(false), 1800);
    return () => clearTimeout(t);
  }, [five]);

  const canAct = active && !rolling && !footer;
  const write = (category) => {
    if (!canAct || !canWrite(sheet, turn, category)) return;
    setSelected(null);
    onWrite(category);
  };
  const pick = (category) => {
    if (!canAct || !canWrite(sheet, turn, category)) return;
    if (selected === category) write(category);
    else setSelected(category);
  };
  const roll = () => {
    if (!canAct || !canRoll(turn)) return;
    setSelected(null);
    onRoll();
  };
  const hold = (slot) => {
    if (!canAct || !canHold(turn)) return;
    onHold(slot);
  };

  // 키보드: R·Space 굴리기, 1~5 찜, Enter 고른 칸에 적기(버튼에 초점이 있을 때는 버튼이 먼저예요)
  const keys = useRef({});
  keys.current = { roll, hold, write, selected };
  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const onButton = tag === "BUTTON";
      const k = keys.current;
      if (e.key >= "1" && e.key <= "5") {
        k.hold(Number(e.key) - 1);
      } else if (e.key === "r" || e.key === "R" || e.key === " ") {
        // Space는 초점이 칸·주사위에 있어도 늘 굴리기예요(눌린 칸에 바로 적히는 사고를 막아요)
        e.preventDefault();
        k.roll();
      } else if (e.key === "Enter" && !onButton && k.selected) {
        e.preventDefault();
        k.write(k.selected);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const showPreview = preview && turn.rolls > 0 && !rolling;
  const row = (category) => {
    const written = sheet[category];
    const points = showPreview && written === undefined ? scoreFor(category, turn.dice) : null;
    const isSel = selected === category;
    const can = canAct && showPreview && written === undefined;
    return (
      <button
        key={category}
        type="button"
        className={`${styles.dcRow} ${written !== undefined ? styles.dcRowDone : ""} ${isSel ? styles.dcRowSel : ""}`}
        disabled={!can}
        aria-pressed={isSel}
        aria-label={`${NAMES[category]}${UPPER.includes(category) ? "의 칸" : ""}: ${written !== undefined ? `${written}점 적음` : points !== null ? `지금 적으면 ${points}점` : "빈칸"}`}
        onClick={() => pick(category)}
      >
        <span className={styles.dcRowName}>
          <b>{NAMES[category]}</b>
          <small>{HINTS[category]}</small>
        </span>
        <span className={`${styles.dcRowScore} ${written === undefined ? styles.dcPreview : ""} ${points > 0 ? styles.dcPreviewGood : ""}`}>{written ?? points ?? ""}</span>
      </button>
    );
  };

  const upper = upperSum(sheet);
  const got = upper >= BONUS_LINE;
  const shown = footer ? null : message !== undefined ? message : active ? hintOf(turn) : null;

  return (
    <div className={styles.dcBoard}>
      <div className={styles.dcCard}>
        <span className={styles.dcHead}>숫자 칸</span>
        <span className={styles.dcHead}>족보 칸</span>
        {UPPER.map((category, i) => [row(category), row(LOWER[i])])}
        <div className={styles.dcSum}>
          <span>보너스 +{BONUS}</span>
          <b className={got ? styles.dcGot : ""}>{got ? "✓ 받음" : `${upper}/${BONUS_LINE}`}</b>
        </div>
        <div className={styles.dcSum}>
          <span>총점</span>
          <b className={styles.dcTotal}>{totalOf(sheet)}</b>
        </div>
      </div>

      {shown && (
        <p className={styles.dcMsg} role="status">
          {shown}
        </p>
      )}
      {fiveShown && (
        <p className={styles.dcFive} aria-live="polite">
          🎲 다섯 같은 눈!
        </p>
      )}

      <div className={styles.dcDice}>
        {turn.dice.map((value, slot) => {
          const spinning = rolling && !turn.held[slot];
          return (
            <Die
              key={slot}
              slot={slot}
              value={spinning ? spin[slot] : value}
              held={turn.held[slot] && canHold(turn) && !footer}
              rolling={spinning}
              disabled={!canAct || !canHold(turn)}
              onClick={() => hold(slot)}
            />
          );
        })}
      </div>

      {footer ||
        (active && (
          <div className={styles.dcBtns}>
            <button type="button" className={selected ? styles.btn : styles.primary} disabled={!canAct || !canRoll(turn)} onClick={roll}>
              굴리기 <span className={styles.dcLeft}>{"●".repeat(ROLLS_PER_TURN - turn.rolls) + "○".repeat(turn.rolls)}</span>
            </button>
            {selected && (
              <button type="button" className={`${styles.primary} ${styles.dcWrite}`} onClick={() => write(selected)}>
                {NAMES[selected]}에 {scoreFor(selected, turn.dice)}점 적기
              </button>
            )}
          </div>
        ))}
    </div>
  );
}

/** 점수 나눠 보기: 숫자 칸 + 보너스 + 족보 칸 */
const detailOf = (sheet) => {
  const upper = upperSum(sheet);
  const bonus = bonusOf(sheet);
  const lower = totalOf(sheet) - upper - bonus;
  return bonus > 0 ? `숫자 ${upper} + 보너스 ${bonus} + 족보 ${lower}` : `숫자 ${upper} + 족보 ${lower}`;
};

/** 끝나면 결과 쪽으로 내려가요 */
function useScrollTo(ref, when) {
  useEffect(() => {
    if (!when) return;
    const t = setTimeout(() => ref.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
    return () => clearTimeout(t);
  }, [when, ref]);
}

/* ---------- 최고 점수 도전 한 판 ---------- */
function SoloPlay({ onExit, onAgain, onRecorded }) {
  const [sheet, setSheet] = useState({});
  const [turn, setTurn] = useState(newTurn);
  const [done, setDone] = useState(null);
  const { rolling, start } = useRolling();
  const resultRef = useRef(null);
  const count = turnsDone(sheet);
  const full = count === CATEGORIES.length;

  useEffect(() => {
    if (!full || done) return;
    const total = totalOf(sheet);
    setDone({ total, ...addSoloGame(total) });
    onRecorded();
  }, [full, done, sheet, onRecorded]);
  useScrollTo(resultRef, Boolean(done));

  const leave = () => {
    if (!full && (count > 0 || turn.rolls > 0) && !window.confirm("지금 나가면 이번 판은 기록에 남지 않아요. 나갈까요?")) return;
    onExit();
  };

  const footer = done && (
    <div className={styles.slideResult} role="status" ref={resultRef}>
      <p className={styles.endTitle}>{done.total}점으로 끝!</p>
      <p className={styles.dcDetail}>{detailOf(sheet)}</p>
      {done.newBest && <p className={styles.endText}>🎲 최고 점수예요!</p>}
      <div className={styles.btns}>
        <button type="button" className={styles.primary} onClick={onAgain}>
          다시 하기
        </button>
        <button type="button" className={styles.btn} onClick={onExit}>
          처음으로
        </button>
      </div>
    </div>
  );

  return (
    <div className={`${styles.slidePlay} ${styles.dcWrap}`}>
      <div className={styles.slideTop}>
        <span className={styles.slideTitle}>
          최고 점수 도전 · {Math.min(count + 1, CATEGORIES.length)} / {CATEGORIES.length}차례
        </span>
        <button type="button" className={styles.slideBack} onClick={leave}>
          {full ? "처음으로" : "그만하기"}
        </button>
      </div>
      <Board
        sheet={sheet}
        turn={turn}
        rolling={rolling}
        active={!full}
        preview
        onRoll={() => {
          setTurn((t) => rollTurn(t, randomFace()));
          start();
        }}
        onHold={(slot) => setTurn((t) => toggleHold(t, slot))}
        onWrite={(category) => {
          if (!canWrite(sheet, turn, category)) return;
          setSheet(writeScore(sheet, turn, category));
          setTurn(newTurn());
        }}
        footer={footer || undefined}
      />
    </div>
  );
}

/* ---------- 오늘의 주사위 한 판 ---------- */
function DailyPlay({ date, onExit, onRecorded }) {
  const [state, setState] = useState(() => dailyStatus(date).saved ?? { sheet: {}, turn: newTurn(), target: dailyTarget(date) });
  const { sheet, turn, target } = state;
  const { rolling, start } = useRolling();
  const resultRef = useRef(null);
  const count = turnsDone(sheet);
  const full = count === CATEGORIES.length;
  const [result, setResult] = useState(null);

  // 굴릴 때·찜할 때·적을 때마다 저장해요(나갔다 와도 이어서, 다시 해서 눈을 미리 아는 일은 막아요)
  useEffect(() => {
    saveDaily(date, state, todayKey());
  }, [date, state]);
  useEffect(() => {
    if (!full || result) return;
    const total = totalOf(sheet);
    setResult({ total, success: total >= target, streak: dailyStatus(todayKey()).streak });
    onRecorded();
  }, [full, result, sheet, target, onRecorded]);
  useScrollTo(resultRef, Boolean(result));

  const level = DAY_LEVELS[levelOf(date)]?.label ?? "보통";
  const bot = dailyBotLevel(date);
  const footer = result && (
    <div className={styles.slideResult} role="status" ref={resultRef}>
      <p className={styles.endTitle}>{result.success ? `🔥 성공! ${result.total}점` : `${result.total}점, 아쉬워요`}</p>
      <p className={styles.dcDetail}>{detailOf(sheet)}</p>
      <p className={styles.endText}>
        {result.success
          ? `오늘의 컴퓨터(${bot}단계) ${target}점${result.total === target ? "과 같아요" : `보다 ${result.total - target}점 높아요`}`
          : `오늘의 컴퓨터(${bot}단계) ${target}점까지 ${target - result.total}점 모자라요`}
        {result.success && result.streak > 1 ? ` · ${result.streak}일 연속 성공` : ""}
      </p>
      <p className={styles.spNote}>오늘의 주사위는 하루 한 번이에요. 한국 시간 자정에 새 주사위가 나와요.</p>
      <div className={styles.btns}>
        <button type="button" className={styles.primary} onClick={onExit}>
          처음으로
        </button>
      </div>
    </div>
  );

  return (
    <div className={`${styles.slidePlay} ${styles.dcWrap}`}>
      <div className={styles.slideTop}>
        <span className={styles.slideTitle}>
          오늘의 주사위 · {level} · {Math.min(count + 1, CATEGORIES.length)} / {CATEGORIES.length}차례
        </span>
        <button type="button" className={styles.slideBack} onClick={onExit}>
          {full ? "처음으로" : "나가기"}
        </button>
      </div>
      <p className={styles.dcGoal}>
        목표 <b>{target}점</b> 이상 · 오늘의 컴퓨터({bot}단계)가 같은 주사위로 낸 점수예요
      </p>
      <Board
        sheet={sheet}
        turn={turn}
        rolling={rolling}
        active={!full}
        preview
        onRoll={() => {
          setState((s) => ({ ...s, turn: rollTurn(s.turn, dailyFaces(date, turnsDone(s.sheet), s.turn.rolls)) }));
          start();
        }}
        onHold={(slot) => setState((s) => ({ ...s, turn: toggleHold(s.turn, slot) }))}
        onWrite={(category) => {
          if (!canWrite(sheet, turn, category)) return;
          setState((s) => ({ ...s, sheet: writeScore(s.sheet, s.turn, category), turn: newTurn() }));
        }}
        footer={footer || undefined}
      />
      {!full && <p className={styles.spNote}>나가도 저장돼서 오늘 안에 이어서 할 수 있어요. 같은 날에는 누구나 같은 눈이 나와요.</p>}
    </div>
  );
}

/* ---------- 컴퓨터와 대결 한 판 ---------- */

/** 새 판: 늘 내가 먼저 시작해요(앱과 같아요) */
function newGame(skill) {
  const match = startMatch({ winsToChampion: 1, turnSeconds: 0, botLevel: skill }, [ME, BOT], 0, Math.random);
  return { ...match, round: { ...match.round, order: [ME, BOT], turn: ME, opening: false } };
}
/** 굴리기·찜·적기를 판에 반영해요(규칙에 안 맞으면 그대로) */
function applyTo(match, from, message) {
  if (message.type === "roll") return rollIn(match, from, message.rolls, Math.random) ?? match;
  if (message.type === "hold") return holdIn(match, from, message.slot, message.on) ?? match;
  if (message.type === "write") return writeIn(match, from, message.category, 0) ?? match;
  return match;
}
const WHO = { [ME]: "나", [BOT]: "컴퓨터" };

function VsPlay({ level, startStreak, onNext, onExit, onRecorded }) {
  const endless = level === ENDLESS;
  const skill = endless ? VS_LEVELS : level;
  const [match, setMatch] = useState(() => newGame(skill));
  const [streak, setStreak] = useState(startStreak);
  const [outcome, setOutcome] = useState(null);
  const [resultShown, setResultShown] = useState(false);
  const { rolling, start } = useRolling();
  const resultRef = useRef(null);
  const round = match.round;
  const over = isRoundOver(match);

  // 누가 굴리면(나든 컴퓨터든) 굴러가는 연출
  const [seenRoll, setSeenRoll] = useState(round.rollSeq);
  if (seenRoll !== round.rollSeq) {
    setSeenRoll(round.rollSeq);
    if (round.rollSeq > 0) start();
  }

  // 컴퓨터 차례: 한 가지씩 해요(굴리기 → 찜 하나씩 → 적기)
  useEffect(() => {
    if (isRoundOver(match) || match.round.turn !== BOT) return;
    const wait = Math.max(BOT_MIN_MS, diceBot.delay(match) + BOT_EXTRA_MS);
    const t = setTimeout(() => {
      setMatch((cur) => {
        const message = diceBot.act(cur, BOT, Math.random);
        return message ? applyTo(cur, BOT, message) : cur;
      });
    }, wait);
    return () => clearTimeout(t);
  }, [match]);

  // 판이 끝나면 기록(한 판에 한 번), 마지막 칸을 본 뒤 결과
  useEffect(() => {
    if (!over || outcome) return;
    const winners = round.winners ?? [];
    const draw = winners.length > 1;
    const won = !draw && winners.includes(ME);
    const lost = !draw && !won;
    let next = { won, lost, draw, streak, newBest: false };
    if (!endless) {
      if (won) addVsWin(level);
    } else if (!lost) {
      // 무한 연승: 이기면 +1, 비기면 그대로 이어져요. 지면 끝
      const s = streak + (won ? 1 : 0);
      next = { ...next, streak: s, newBest: addVsStreak(s).newBest && won };
      setStreak(s);
    }
    setOutcome(next);
    onRecorded();
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!over) return;
    const t = setTimeout(() => setResultShown(true), RESULT_DELAY_MS);
    return () => clearTimeout(t);
  }, [over]);
  useScrollTo(resultRef, resultShown);

  // 보는 점수판: 늘 지금 차례인 사람. 이름을 누르면 다음 차례까지 그 사람 것
  const turnKey = `${round.turn}-${turnsDone(round.sheets[round.turn] ?? {})}`;
  const [picked, setPicked] = useState(null);
  const viewed = picked && picked.turnKey === turnKey && !over ? picked.id : over ? ME : round.turn;
  const myTurn = !over && round.turn === ME;

  const started = round.rollSeq > 0 || turnsDone(round.sheets[ME]) > 0;
  const send = (message) => {
    // 무한 연승은 내가 처음 굴릴 때 이어서 할 자리를 써요(판이 끝나야 다시 저장. 중간에 나가면 연승이 끝나요)
    if (endless && !started && message.type === "roll") clearVsSaved();
    setMatch((cur) => applyTo(cur, ME, message));
  };
  const leave = () => {
    if (!over && started) {
      const msg = endless ? "지금 나가면 연승이 여기서 끝나요. 판이 끝난 뒤에 나가면 다음에 이어서 할 수 있어요. 나갈까요?" : "지금 나가면 이번 판은 사라져요. 나갈까요?";
      if (!window.confirm(msg)) return;
    }
    onExit();
  };

  const written = round.written;
  let message;
  if (over) message = null;
  else if (viewed !== round.turn) message = myTurn ? "내 차례예요! [나]를 눌러 내 점수판으로 돌아가요" : `${viewed === ME ? "내" : "컴퓨터"} 점수판을 보는 중이에요`;
  else if (myTurn) message = written && written.id === BOT && round.current.rolls === 0 ? `컴퓨터: ${NAMES[written.category]}에 ${written.points}점 · 내 차례예요` : `내 차례 · ${hintOf(round.current)}`;
  else message = written && written.id === ME && round.current.rolls === 0 ? `나: ${NAMES[written.category]}에 ${written.points}점 · 컴퓨터 차례예요` : "컴퓨터가 굴리는 중…";

  const o = outcome;
  const footer = over
    ? resultShown && o && (
        <div className={styles.slideResult} role="status" ref={resultRef}>
          <p className={styles.endTitle}>{o.draw ? "무승부! 점수가 같아요" : o.won ? "이겼어요!" : "졌어요"}</p>
          <ul className={styles.dcRank}>
            {[ME, BOT].map((id) => (
              <li key={id} className={round.winners?.includes(id) ? styles.dcRankWin : ""}>
                <b>{WHO[id]}</b> <strong>{totalOf(round.sheets[id])}점</strong>
                <small>{detailOf(round.sheets[id])}</small>
              </li>
            ))}
          </ul>
          {endless && (
            <p className={styles.endText}>
              {o.lost ? o.streak > 0 && `${o.streak}연승에서 멈췄어요` : o.won ? `${o.streak}연승!${o.newBest ? " 🎉 새 기록이에요!" : ""}` : "비겨도 연승은 이어져요"}
            </p>
          )}
          {!endless && o.won && level === VS_LEVELS && <p className={styles.endText}>👑 전설! 무한 연승이 열렸어요</p>}
          <div className={styles.btns}>
            {endless ? (
              <button type="button" className={styles.primary} onClick={() => onNext(ENDLESS, o.lost ? 0 : o.streak)}>
                {o.lost ? "다시 도전" : "다음 판"}
              </button>
            ) : o.won ? (
              <button type="button" className={styles.primary} onClick={() => onNext(level < VS_LEVELS ? level + 1 : ENDLESS, null)}>
                {level < VS_LEVELS ? "다음 단계" : "👑 무한 연승"}
              </button>
            ) : (
              <button type="button" className={styles.primary} onClick={() => onNext(level, 0)}>
                다시 도전
              </button>
            )}
            <button type="button" className={styles.btn} onClick={onExit}>
              단계 고르기
            </button>
          </div>
        </div>
      )
    : undefined;

  return (
    <div className={`${styles.slidePlay} ${styles.dcWrap}`}>
      <div className={styles.slideTop}>
        <span className={styles.slideTitle}>{endless ? `👑 무한 연승 · ${streak}연승 중` : `${level}단계 컴퓨터`}</span>
        <button type="button" className={styles.slideBack} onClick={leave}>
          단계 고르기
        </button>
      </div>
      <div className={styles.dcPlayers} role="group" aria-label="점수판 고르기">
        {[ME, BOT].map((id) => {
          const sheet = round.sheets[id];
          const now = !over && round.turn === id;
          return (
            <button
              key={id}
              type="button"
              className={`${styles.dcPlayer} ${now ? styles.dcPlayerNow : ""} ${viewed === id ? styles.dcPlayerView : ""}`}
              aria-pressed={viewed === id}
              onClick={() => setPicked({ id, turnKey })}
            >
              <span>
                {WHO[id]}
                {now ? " · 차례" : ""}
              </span>
              <b>{totalOf(sheet)}</b>
              <small>
                {Math.min(turnsDone(sheet) + (now ? 1 : 0), CATEGORIES.length)} / {CATEGORIES.length}차례
              </small>
            </button>
          );
        })}
      </div>
      <Board
        sheet={round.sheets[viewed]}
        turn={round.current}
        rolling={rolling}
        active={myTurn && viewed === ME}
        preview={viewed === round.turn}
        message={message}
        onRoll={() => send({ type: "roll", rolls: round.current.rolls })}
        onHold={(slot) => send({ type: "hold", slot, on: !round.current.held[slot] })}
        onWrite={(category) => send({ type: "write", category })}
        footer={footer}
      />
    </div>
  );
}

/* ---------- 첫 화면 ---------- */
export default function DiceGame() {
  const topRef = useRef(null);
  const roundRef = useRef(0);
  const [record, setRecord] = useState(EMPTY_RECORD);
  const [tab, setTab] = useState("solo");
  /** 지금 하는 판: { kind: "solo", round } 또는 { kind: "vs", level(1~10·0 무한), streak, round } */
  const [play, setPlay] = useState(null);
  /** 오늘의 주사위 상태(날짜는 방문자 기기에서 한국 시간으로 계산해요) */
  const [daily, setDaily] = useState(null);

  const refresh = useCallback(() => {
    setRecord(loadRecord());
    setDaily(dailyStatus(todayKey()));
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  useOnReturn(refresh);
  const toTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));

  const startSolo = () => {
    roundRef.current += 1;
    setPlay({ kind: "solo", round: roundRef.current });
    toTop();
  };
  const startDaily = () => {
    roundRef.current += 1;
    setPlay({ kind: "daily", date: todayKey(), round: roundRef.current });
    toTop();
  };
  const startVs = (level, streak = 0) => {
    roundRef.current += 1;
    setPlay({ kind: "vs", level, streak, round: roundRef.current });
    toTop();
  };
  const exit = () => {
    setPlay(null);
    refresh();
  };

  if (play?.kind === "solo") {
    return (
      <div className={styles.anchor} ref={topRef}>
        <SoloPlay key={play.round} onExit={exit} onAgain={startSolo} onRecorded={refresh} />
      </div>
    );
  }
  if (play?.kind === "daily") {
    return (
      <div className={styles.anchor} ref={topRef}>
        <DailyPlay key={play.round} date={play.date} onExit={exit} onRecorded={refresh} />
      </div>
    );
  }
  if (play?.kind === "vs") {
    return (
      <div className={styles.anchor} ref={topRef}>
        <VsPlay
          key={play.round}
          level={play.level}
          startStreak={play.streak}
          onExit={exit}
          onRecorded={refresh}
          // 무한 연승으로 처음 넘어갈 때는 저장된 이어 할 연승부터
          onNext={(level, streak) => startVs(level, streak ?? (level === ENDLESS ? loadRecord().vsStreakSaved : 0))}
        />
      </div>
    );
  }

  const todayLevel = daily ? levelOf(daily.today) : null;
  const dp = daily?.progress;
  const dailyText = !dp
    ? "\u00a0"
    : dp.kind === "done"
      ? dp.success
        ? `오늘 🔥 성공 · ${dp.total}점(목표 ${dp.target}점)${daily.streak > 1 ? ` · ${daily.streak}일 연속` : ""}`
        : `오늘은 ${dp.total}점(목표 ${dp.target}점) · 자정에 새 주사위가 나와요`
      : dp.kind === "playing"
        ? `이어서 하기 · ${dp.turns} / ${CATEGORIES.length}차례 했어요`
        : "누구나 같은 눈으로 하루 한 번, 오늘의 컴퓨터 점수를 넘겨요";
  return (
    <div className={styles.anchor} ref={topRef}>
      <button type="button" className={styles.slideDaily} onClick={startDaily}>
        <span>
          <strong>
            오늘의 주사위
            {todayLevel && <span className={`${styles.lv} ${styles[`lv_${todayLevel}`]}`}>{DAY_LEVELS[todayLevel].label}</span>}
          </strong>
          <small>{dailyText}</small>
        </span>
        <span className={styles.gameGo} aria-hidden="true">
          ›
        </span>
      </button>

      <div className={styles.tabs} role="group" aria-label="놀이 방식">
        <button type="button" className={`${styles.tab} ${tab === "solo" ? styles.slideTabOn : ""}`} aria-pressed={tab === "solo"} onClick={() => setTab("solo")}>
          최고 점수 도전
        </button>
        <button type="button" className={`${styles.tab} ${tab === "vs" ? styles.slideTabOn : ""}`} aria-pressed={tab === "vs"} onClick={() => setTab("vs")}>
          컴퓨터와 대결
        </button>
      </div>

      {tab === "solo" ? (
        <section className={styles.stagesBox} aria-labelledby="dice-solo-title">
          <h2 id="dice-solo-title" className={styles.stagesTitle}>
            최고 점수 도전
          </h2>
          <p className={styles.stagesLead}>12차례 동안 점수판 12칸을 채워 최고 점수에 도전해요</p>
          <div className={styles.dcShow} aria-hidden="true">
            {[6, 6, 6, 6, 6].map((v, i) => (
              <Die key={i} value={v} held={i === 2} />
            ))}
          </div>
          <div className={styles.dcRecord}>
            {record.plays > 0 ? (
              <>
                <b>최고 {record.best}점</b>
                <span>
                  평균 {averageOf(record)}점 · {record.plays}판
                </span>
              </>
            ) : (
              <span>아직 기록이 없어요. 첫 판을 해 보세요!</span>
            )}
          </div>
          <button type="button" className={`${styles.primary} ${styles.dcStart}`} onClick={startSolo}>
            시작
          </button>
        </section>
      ) : (
        <section className={styles.stagesBox} aria-labelledby="dice-vs-title">
          <h2 id="dice-vs-title" className={styles.stagesTitle}>
            컴퓨터와 대결 10단계
          </h2>
          <p className={styles.stagesLead}>
            {record.vsCleared >= VS_LEVELS ? "👑 전설! 모두 이겼어요" : record.vsCleared ? `${record.vsCleared}단계까지 이겼어요` : "컴퓨터와 번갈아 12차례씩 굴려요. 총점이 높으면 이겨요"}
          </p>
          <div className={styles.bar} aria-hidden="true">
            <i style={{ width: `${(record.vsCleared / VS_LEVELS) * 100}%` }} />
          </div>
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
                      <small>
                        평균 약 {VS_AVERAGE[i]}점 · {VS_NOTES[i]}
                      </small>
                    </span>
                    <span className={styles.stageState}>{done ? "✓ 이김" : open ? "도전 ›" : "잠김"}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className={styles.sdEndless}>
            <h3 className={styles.sdEndlessTitle}>👑 무한 연승</h3>
            {isVsLegend(record) ? (
              <>
                <p className={styles.sdEndlessText}>가장 센 컴퓨터와 몇 판 연속으로 이기는지 도전해요. 비겨도 연승은 이어져요.</p>
                <p className={styles.endlessBest}>{record.vsStreakBest ? `내 최고 기록 ${record.vsStreakBest}연승` : "아직 기록이 없어요"}</p>
                <button type="button" className={`${styles.primary} ${styles.endlessStart}`} onClick={() => startVs(ENDLESS, record.vsStreakSaved)}>
                  {record.vsStreakSaved ? `이어서 하기 · ${record.vsStreakSaved}연승부터` : "무한 연승 시작"}
                </button>
                {record.vsStreakSaved > 0 && (
                  <button type="button" className={styles.slideBack} onClick={() => {
                      if (!window.confirm(`이어 하던 ${record.vsStreakSaved}연승은 사라져요. 최고 기록은 그대로예요. 처음부터 할까요?`)) return;
                      clearVsSaved();
                      startVs(ENDLESS);
                    }}>
                    처음부터 다시
                  </button>
                )}
              </>
            ) : (
              <p className={styles.sdEndlessText}>10단계를 이기면 열려요.</p>
            )}
          </div>
        </section>
      )}
      <p className={styles.saveNote}>기록은 이 기기의 브라우저에만 저장돼요. 다른 기기에서는 처음부터 시작해요.</p>
    </div>
  );
}

/** 단계 설명(ai.js의 LEVELS: 1~3은 서둘러 적기가 줄고, 4~7은 확률을 따지는 비율이 늘고, 8~10은 남은 칸까지 내다봐요) */
const VS_NOTES = [
  "더 굴릴 수 있어도 서둘러 적을 때가 많아요",
  "서둘러 적는 일이 줄어요",
  "많이 나온 눈을 모으고, 서두르는 일은 드물어요",
  "가끔 확률을 따져요",
  "확률을 따지는 때가 늘어요",
  "절반 넘게 확률을 따져요",
  "거의 늘 확률을 따져요",
  "늘 확률을 따지고, 남은 칸도 조금 내다봐요",
  "남은 칸과 보너스까지 내다봐요",
  "가장 센 컴퓨터",
];
