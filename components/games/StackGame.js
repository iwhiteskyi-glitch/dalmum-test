"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import styles from "./games.module.css";
import useOnReturn from "../useOnReturn";
import s from "./stack/stack.module.css";
import useScrollHold from "./useScrollHold";
import { FX_MS, powerArea, PowerBadge, PowerFloor } from "./PowerFx";
import StackBoard, { boardSize, tileSide } from "./stack/StackBoard";
import StackHow from "./stack/StackHow";
import { EMPTY, endlessSpec, isOpen, isStuck, isUncovered, LEVELS, makeBoard, shapeSpots, tileRangeOf, tilesLeft } from "@/lib/games/stack/stack";
import { breakWithPower, newPlay, shufflePlay, takeHint, takePair } from "@/lib/games/stack/play";
import {
  addEndlessStreak,
  addStageClear,
  clearedCount,
  clearEndlessSaved,
  dailyShuffleRandom,
  dailyStackBoard,
  dailyStatus,
  EMPTY_RECORD,
  formatClock,
  isEndlessOpen,
  isStageCleared,
  isStageOpen,
  loadRecord,
  nextStage,
  saveDaily,
  STAGE_COUNT,
  STAR_LINES,
  starsFor,
  starTotal,
} from "@/lib/games/stack/record";
import { LEVELS as DAY_LEVELS, levelOf } from "@/lib/games/daily";
import { tileUrl } from "@/lib/games/link/pictures";
import { screenHeight } from "@/lib/games/screen";

// 층층 짝꿍 화면(비행기오락실 앱의 혼자 하기를 웹으로 옮겼어요).
// 쌓인 타일에서 위가 비고 한쪽 옆이 빈 타일끼리, 같은 그림 두 개를 골라 없애요. 3초 안에 이어서 빼면 콤보,
// 5콤보마다 파워(막힌 타일도 같은 그림 하나와 함께 깨짐). 뺄 짝이 없으면 섞기 단추가 두근거리고(저절로 섞지 않아요),
// 섞기도 파워도 없으면 거기서 끝나요. 짝꿍 잇기와 달리 막힘은 순서 때문이라, 섞기는 세 번뿐이고 시계도 멈추지 않아요.

const ENDLESS = 0;
/** 이 시간 안에 다음 짝을 없애면 콤보 */
const COMBO_MS = 3000;
/** 콤보가 이 수의 배수가 될 때마다 파워 */
const POWER_EVERY = 5;
const POWER_MS = 5000;
/** 섞은 타일이 새 자리로 날아가는 동안(그동안은 누를 수 없어요) */
const SHUFFLE_MOVE_MS = 650;
/** 없앤 짝이 사라지는 모습을 보여 주는 시간 */
const GONE_MS = 400;
/** 남은 시간이 이보다 적으면 빨갛게 */
const LOW_MS = 20000;
/** 타일 그림을 기다리는 가장 긴 시간(다 받으면 바로 시작해요) */
const LOAD_WAIT_MS = 3000;
/** 판을 풀 때 위에 비워 두는 자리: 붙어 있는 메뉴 + 조금(stack.module.css의 .play와 같아요) */
const HEADER = 72;
/** 판을 뺀 나머지(메뉴·제목·시계·안내·단추)의 대강 높이, 이보다 작으면 누르기 어려운 타일 크기 */
const AROUND = 255;
const COMFY_TILE = 33;

const SHAPE_NAMES = {
  star: "별", cloud: "구름", heart: "하트", diamond: "다이아몬드", fish: "물고기", boat: "돛단배",
  plane: "비행기", bigHeart: "큰 하트", house: "집", rocket: "로켓", tree: "나무", butterfly: "나비",
  jet: "큰 비행기", giantHeart: "왕 하트", bigCloud: "큰 구름", balloon: "열기구", castle: "성", lantern: "등불",
};
const starText = (n) => "★".repeat(n) + "☆".repeat(3 - n);
const range = (min, max) => (min === max ? `${min}` : `${min}~${max}`);
/** 단계마다 나올 수 있는 타일 수와 층 수(모양마다 조금씩 달라요) */
const STAGE_INFO = LEVELS.map((spec) => {
  const layers = spec.picks.map((p) => Math.max(...shapeSpots(p.shape, p.layers).map((spot) => spot.z)) + 1);
  return `타일 ${range(...tileRangeOf(spec))}장 · ${range(Math.min(...layers), Math.max(...layers))}층`;
});

/** 타일 그림을 미리 받아요. 받은 그림을 붙들고 있어서 다음 판에서 다시 받지 않아요 */
const pictures = new Map();
const loadPicture = (picture) => {
  if (!pictures.has(picture)) {
    pictures.set(
      picture,
      new Promise((done) => {
        const img = new Image();
        img.onload = () => done(img);
        img.onerror = () => {
          pictures.delete(picture);
          done(null);
        };
        img.src = tileUrl(picture);
      }),
    );
  }
  return pictures.get(picture);
};

export default function StackGame() {
  const topRef = useRef(null);
  const infoRef = useRef(null);
  const matRef = useRef(null);
  const toolsRef = useRef(null);
  const resultRef = useRef(null);
  const roundRef = useRef(0);
  const keys = useRef(0);
  const [record, setRecord] = useState(EMPTY_RECORD);
  const [daily, setDaily] = useState(null);
  const [run, setRun] = useState(null);
  const [selected, setSelected] = useState(null);
  const [hint, setHint] = useState(null);
  const [gone, setGone] = useState(null);
  const [fx, setFx] = useState(null);
  const [shake, setShake] = useState(null);
  const [message, setMessage] = useState(null);
  const [pausedAt, setPausedAt] = useState(null);
  const [moving, setMoving] = useState(false);
  const [now, setNow] = useState(0);
  const [tile, setTile] = useState(0);
  const [fits, setFits] = useState(false);
  const combo = useRef({ count: 0, at: 0 });
  const powerUntil = useRef(0);
  const shuffleRandom = useRef(Math.random);

  const refresh = () => {
    setRecord(loadRecord());
    setDaily(dailyStatus());
  };
  useEffect(() => {
    refresh();
  }, []);
  useOnReturn(refresh);

  /** stage: 1~10 단계, 0 무한 도전, "daily" 오늘의 층층 짝꿍 */
  const start = (stage, streak = 0) => {
    let board;
    let seconds = null;
    let key = null;
    if (stage === "daily") {
      key = dailyStatus().today;
      board = dailyStackBoard(key);
      shuffleRandom.current = dailyShuffleRandom(key);
    } else {
      if (stage === ENDLESS) clearEndlessSaved(); // 판을 깨야 다시 저장돼요. 중간에 나가면 연속이 끝나요
      const spec = stage === ENDLESS ? endlessSpec(streak + 1) : LEVELS[stage - 1];
      seconds = spec.seconds;
      // 화면이 낮은 폰에서는 세로로 긴 모양(열 줄)을 빼고, 타일이 더 크게 보이는 모양 가운데에서 골라요
      const sides = spec.picks.map((p) => tileSide(shapeSpots(p.shape, p.layers), topRef.current.clientWidth - 8, screenHeight() - AROUND));
      const enough = Math.min(COMFY_TILE, Math.max(...sides));
      board = makeBoard({ ...spec, picks: spec.picks.filter((_, i) => sides[i] >= enough) }, Math.random);
      shuffleRandom.current = Math.random;
    }
    roundRef.current += 1;
    combo.current = { count: 0, at: 0 };
    powerUntil.current = 0;
    // 시계는 타일 그림을 다 받은 뒤에 가기 시작해요(startedAt이 null인 동안은 준비 중)
    setRun({ stage, daily: key, seconds, play: newPlay(board), round: roundRef.current, startedAt: null, streak, done: null });
    setSelected(null);
    setHint(null);
    setGone(null);
    setFx(null);
    setShake(null);
    setMessage(null);
    setMoving(false);
    setPausedAt(null);
    setTile(0); // 앞 판의 큰 타일로 그리면 판이 옆으로 삐져나와서, 폰이 화면 높이를 실제보다 크게 알려 줘요. 새로 잰 뒤에 그려요
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
  };
  const round = run?.round;
  const board = run?.play.board;
  const boardRef = useRef(board);
  boardRef.current = board;
  useEffect(() => {
    if (!round) return;
    let waiting = true;
    const begin = () => {
      if (!waiting) return;
      waiting = false;
      const t = Date.now();
      setRun((r) => (r?.round === round ? { ...r, startedAt: t } : r));
      setNow(t);
      if (document.hidden) setPausedAt(t);
    };
    const timer = setTimeout(begin, LOAD_WAIT_MS);
    Promise.all([...new Set(boardRef.current.cells)].map(loadPicture)).then(begin);
    return () => {
      waiting = false;
      clearTimeout(timer);
    };
  }, [round]);

  /* ---------- 판 크기: 화면 폭과, 메뉴·시계·단추를 뺀 높이에 맞춰요 ---------- */
  const spots = board?.spots;
  useLayoutEffect(() => {
    if (!round) return;
    let width = 0;
    let tallest = 0;
    const fit = () => {
      const mat = matRef.current;
      if (!mat) return;
      const sameWidth = mat.clientWidth === width;
      width = mat.clientWidth;
      // 글씨를 크게 해 둔 폰에서는 안내 글이 두세 줄이 되기도 해요. 한 줄로 줄 때마다 판이 튀면 잘못 누르기 쉬워서,
      // 이 판에서 가장 높았던 자리를 지켜요
      const line = infoRef.current;
      if (line && !sameWidth) {
        line.style.minHeight = "";
        tallest = 0;
      }
      if (line && line.offsetHeight > tallest) {
        tallest = line.offsetHeight;
        line.style.minHeight = `${tallest}px`;
      }
      const above = mat.getBoundingClientRect().top - topRef.current.getBoundingClientRect().top;
      const below = toolsRef.current ? toolsRef.current.offsetHeight + parseFloat(getComputedStyle(toolsRef.current).marginTop) : 54;
      const pad = parseFloat(getComputedStyle(mat).paddingTop) * 2;
      const room = screenHeight() - HEADER - above - pad - below - 4;
      const next = tileSide(spots, mat.clientWidth - 8, room);
      setFits(boardSize(spots, next).height <= room);
      // 폰에서 주소창이 숨으며 높이만 커질 때는 하던 판이 갑자기 커지지 않게 그대로 둬요
      setTile((old) => (sameWidth && next > old ? old : next));
    };
    fit();
    window.addEventListener("resize", fit);
    // 안내 글 줄 수가 늘면 그만큼 판을 줄여서 단추가 화면 밖으로 밀리지 않게 해요
    const lines = new ResizeObserver(fit);
    if (infoRef.current) lines.observe(infoRef.current);
    return () => {
      window.removeEventListener("resize", fit);
      lines.disconnect();
    };
  }, [round, spots]);

  /* ---------- 시계 ---------- */
  const ready = Boolean(run) && run.startedAt !== null;
  const limitMs = run?.seconds ? run.seconds * 1000 : 0;
  const elapsed = ready ? Math.max(0, run.done?.ms ?? (pausedAt ?? now) - run.startedAt) : 0;
  const running = ready && !run.done && pausedAt === null;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);

  const play = run?.play;
  const stuck = useMemo(() => Boolean(board) && isStuck(board), [board]);
  const powerOn = running && powerUntil.current > now;
  const locked = !running || moving;
  // 시계는 0.25초마다 가서, 파워가 꺼지는 때는 따로 딱 맞춰요(남은 시간 줄이 다 줄었는데 아직 켜져 보이지 않게)
  useEffect(() => {
    if (!powerOn) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, powerUntil.current - Date.now()));
    return () => clearTimeout(timer);
  }, [powerOn]);

  /** 판을 끝내요(다 없앰·시간이 다 됨·더 뺄 짝이 없음) */
  const finish = (done, lastPlay) => {
    powerUntil.current = 0;
    setSelected(null);
    setHint(null);
    setMessage(null);
    setRun((r) => r && { ...r, play: lastPlay ?? r.play, done });
    refresh();
  };
  const timedOut = running && limitMs > 0 && elapsed >= limitMs;
  // 뺄 짝도 섞기도 없으면 끝(파워가 켜져 있으면 꺼질 때까지 기다려요)
  const noMoves = running && stuck && play.shufflesLeft <= 0 && !powerOn;
  const failed = timedOut ? "timeUp" : noMoves ? "stuck" : null;
  useEffect(() => {
    if (!failed) return;
    if (run.stage === ENDLESS) clearEndlessSaved();
    finish({ kind: failed, ms: failed === "timeUp" ? limitMs : elapsed });
  }, [failed]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 하는 동안 화면이 밀리지 않게(짝꿍 잇기와 같아요) ---------- */
  // 판을 푸는 동안(준비·멈춤·끝 제외)은 손가락이 미끄러져도 화면이 움직이지 않게 스크롤을 막아요. 끝나면 결과 쪽으로 내려가요.
  // 마우스를 쓰는 화면과, 가로로 눕힌 폰처럼 낮아서 판과 단추가 한 화면에 안 들어오는 때는 막지 않아요
  const solving = running && fits && window.matchMedia("(pointer: coarse)").matches;
  useScrollHold(solving, topRef);
  const finished = Boolean(run?.done);
  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => resultRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 450);
    return () => clearTimeout(timer);
  }, [finished]);

  /* ---------- 잠깐 멈춤(다른 탭으로 가면 저절로) ---------- */
  const pause = () => {
    if (running) setPausedAt(Date.now());
  };
  const resume = () => {
    if (pausedAt === null) return;
    // 멈췄던 시간만큼 시작·콤보·파워 시각을 뒤로 밀어요
    const t = Date.now();
    const ms = t - pausedAt;
    setRun((r) => r && { ...r, startedAt: r.startedAt + ms });
    combo.current = { ...combo.current, at: combo.current.at + ms };
    if (powerUntil.current) powerUntil.current += ms;
    setPausedAt(null);
    setNow(t);
  };
  const pauseRef = useRef(pause);
  pauseRef.current = pause;
  useEffect(() => {
    const onHide = () => document.hidden && pauseRef.current();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  // 사라지는 짝, 파워 효과, 흔들림, 섞인 타일이 날아가는 모습은 잠깐만
  useEffect(() => {
    if (!gone) return;
    const timer = setTimeout(() => setGone(null), GONE_MS);
    return () => clearTimeout(timer);
  }, [gone]);
  useEffect(() => {
    if (!fx) return;
    const timer = setTimeout(() => setFx(null), FX_MS);
    return () => clearTimeout(timer);
  }, [fx]);
  useEffect(() => {
    if (!shake) return;
    const timer = setTimeout(() => setShake(null), 320);
    return () => clearTimeout(timer);
  }, [shake]);
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setMoving(false), SHUFFLE_MOVE_MS);
    return () => clearTimeout(timer);
  }, [moving]);

  /** 짝을 없앤 뒤: 다 없앴는지·콤보·파워를 처리해요. byPower: 파워로 깬 짝인지 */
  const afterRemove = (result, byPower = false) => {
    const t = Date.now();
    const count = t - combo.current.at <= COMBO_MS ? combo.current.count + 1 : 1;
    combo.current = { count, at: t };
    const cleared = tilesLeft(result.play.board) === 0;
    const powerUp = !cleared && count % POWER_EVERY === 0;
    setGone({ key: ++keys.current, removed: result.removed });
    if (powerUp || byPower) setFx({ key: keys.current, at: result.removed.map((r) => r.index), burst: powerUp, bolt: byPower });
    setSelected(null);
    setHint(null);
    setMessage(null);
    setNow(t);
    if (cleared) {
      const ms = t - run.startedAt;
      let done;
      if (run.daily) done = { kind: "clear", ms, newBest: saveDaily(run.daily, ms) };
      else if (run.stage === ENDLESS) done = { kind: "clear", ms, count: run.streak + 1, ...addEndlessStreak(run.streak + 1) };
      else {
        const stars = starsFor(ms, run.seconds);
        done = { kind: "clear", ms, stars, ...addStageClear(run.stage, ms, stars) };
      }
      finish(done, result.play);
      return;
    }
    if (powerUp) powerUntil.current = t + POWER_MS;
    setRun({ ...run, play: result.play });
  };

  const pressTile = (index) => {
    if (locked || board.cells[index] === EMPTY) return;
    const t = Date.now();
    // 시간이 막 다 됐는데 아직 시계가 안 바뀐 때(0.25초 사이)는 누르기를 받지 않아요. 곧 "시간이 다 됐어요"로 바뀌어요
    if (limitMs && t - run.startedAt >= limitMs) {
      setNow(t);
      return;
    }
    // 파워: 누른 타일이 막혀 있어도 같은 그림 하나와 함께 깨져요
    if (powerUntil.current > t) {
      const result = breakWithPower(play, index);
      if (result) {
        powerUntil.current = 0;
        afterRemove(result, true);
        return;
      }
    }
    if (!isOpen(board, index)) {
      setShake({ key: ++keys.current, index });
      setMessage({ text: isUncovered(board, index) ? "양옆이 막혀서 아직 못 빼요" : "위에 타일이 있어서 아직 못 빼요", warn: true });
      return;
    }
    setMessage(null);
    if (selected === index) {
      setSelected(null);
      return;
    }
    const result = selected === null ? null : takePair(play, selected, index);
    if (result) afterRemove(result);
    else setSelected(index);
  };
  // 판에 주는 누르기 함수는 늘 같은 것(그래야 시계가 바뀔 때 판을 다시 그리지 않아요)
  const pressRef = useRef(pressTile);
  pressRef.current = pressTile;
  const onPress = useCallback((index) => pressRef.current(index), []);

  const pressHint = () => {
    if (locked || hint) return; // 보여 준 힌트를 쓰기 전에 또 누르면 같은 짝에 힌트만 줄어요
    const r = takeHint(play);
    if (!r) return;
    setHint(r.pair);
    setSelected(null);
    // 이미 순서가 꼬여 끝까지 뺄 수 없는 판이면 아무 짝이나 보여 주지 않고 섞으라고 알려요
    setMessage(r.pair ? null : { text: "이대로는 막힐 것 같아요. 섞기를 눌러 보세요", warn: true, shuffle: true });
    setRun({ ...run, play: r.play });
  };
  const pressShuffle = () => {
    if (locked) return;
    const next = shufflePlay(play, shuffleRandom.current);
    if (!next) return;
    setRun({ ...run, play: next });
    setSelected(null);
    setHint(null);
    setMessage({ text: "섞었어요! 다시 끝까지 풀 수 있어요" });
    setMoving(true);
  };

  const leave = () => {
    // 막 시작한 판은 묻지 않고 나가요. 이어 온 무한 도전은 바로 나가도 연속이 끊기니 꼭 물어봐요
    if (run && !run.done && (elapsed > 20000 || (run.stage === ENDLESS && run.streak > 0))) {
      const msg =
        run.stage === ENDLESS && run.streak > 0
          ? `지금 그만두면 연속 ${run.streak}판에서 끝나요. 판을 깬 뒤에 나가면 다음에 이어서 할 수 있어요. 나갈까요?`
          : "지금 나가면 이번 판은 사라져요. 나갈까요?";
      if (!window.confirm(msg)) return;
    }
    setRun(null);
    setPausedAt(null);
    refresh();
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
  };

  /* ---------- 단계 고르기 ---------- */
  if (!run) {
    const cleared = clearedCount(record);
    const current = nextStage(record);
    const todayLevel = daily ? levelOf(daily.today) : null;
    return (
      <div className={styles.anchor} ref={topRef}>
        <StackHow />
        <button type="button" className={styles.slideDaily} onClick={() => start("daily")}>
          <span>
            <strong>
              오늘의 층층 짝꿍
              {todayLevel && <span className={`${styles.lv} ${styles[`lv_${todayLevel}`]}`}>{DAY_LEVELS[todayLevel].label}</span>}
            </strong>
            <small>
              {daily?.done
                ? `오늘 ⏱ ${formatClock(daily.done.ms)}${daily.streak > 1 ? ` · ${daily.streak}일 연속` : ""}`
                : "자정마다 바뀌는 한 판, 시간 제한은 없어요"}
            </small>
          </span>
          <span className={styles.gameGo} aria-hidden="true">
            ›
          </span>
        </button>

        <section className={styles.stagesBox} aria-labelledby="stages-title">
          <h2 id="stages-title" className={styles.stagesTitle}>
            10단계 도전
          </h2>
          <p className={styles.stagesLead}>
            {cleared >= STAGE_COUNT ? "모두 깼어요!" : cleared ? `${cleared}단계까지 깼어요` : "별·하트처럼 작은 모양부터 시작해요"}
            {cleared > 0 && ` · ★ ${starTotal(record)}/${STAGE_COUNT * 3}`}
          </p>
          <div className={styles.bar} aria-hidden="true">
            <i style={{ width: `${(cleared / STAGE_COUNT) * 100}%` }} />
          </div>
          <ol className={styles.stages}>
            {LEVELS.map((spec, i) => {
              const n = i + 1;
              const r = record.stages[n];
              const open = isStageOpen(record, n);
              const done = isStageCleared(record, n);
              return (
                <li key={n}>
                  <button
                    type="button"
                    className={`${styles.stage} ${done ? styles.stageDone : ""} ${n === current && !done ? styles.stageNow : ""}`}
                    disabled={!open}
                    onClick={() => start(n)}
                  >
                    <span className={styles.num}>{n}</span>
                    <span className={styles.stageText}>
                      <b>
                        {STAGE_INFO[i]}
                        {done && (
                          <span className={styles.star} aria-label={`별 ${r.stars}개`}>
                            {" "}
                            {starText(r.stars)}
                          </span>
                        )}
                      </b>
                      <small>
                        제한 {formatClock(spec.seconds * 1000)}
                        {r?.bestMs ? ` · 최고 ⏱ ${formatClock(r.bestMs)}` : ""}
                      </small>
                    </span>
                    <span className={styles.stageState}>{done ? "다시 하기" : open ? "도전 ›" : "잠김"}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className={styles.starNote}>★ = 남은 시간이 절반 넘으면 3개, 4분의 1 넘으면 2개</p>

          <div className={styles.sdEndless}>
            <h3 className={styles.sdEndlessTitle}>👑 무한 도전</h3>
            {isEndlessOpen(record) ? (
              <>
                <p className={styles.sdEndlessText}>
                  10단계 크기의 판이 계속 나와요. 5분에서 시작해 판마다 10초씩 줄어요. 판을 깬 뒤에 나가면 다음에 이어서 할 수 있어요.
                </p>
                <p className={styles.endlessBest}>{record.endlessBest ? `내 최고 기록 연속 ${record.endlessBest}판` : "아직 기록이 없어요"}</p>
                <button type="button" className={`${styles.primary} ${styles.endlessStart}`} onClick={() => start(ENDLESS, record.endlessSaved)}>
                  {record.endlessSaved ? `이어서 하기 · ${record.endlessSaved + 1}판째부터` : "무한 도전 시작"}
                </button>
                {record.endlessSaved > 0 && (
                  <button
                    type="button"
                    className={styles.slideBack}
                    onClick={() =>
                      window.confirm(`이어 하던 연속 ${record.endlessSaved}판은 사라져요. 최고 기록은 그대로예요. 처음부터 할까요?`) && start(ENDLESS)
                    }
                  >
                    처음부터 다시
                  </button>
                )}
              </>
            ) : (
              <p className={styles.sdEndlessText}>10단계를 깨면 열려요.</p>
            )}
          </div>
          <p className={styles.saveNote}>기록은 이 기기의 브라우저에만 저장돼요. 다른 기기에서는 1단계부터 시작해요.</p>
        </section>
      </div>
    );
  }

  /* ---------- 푸는 화면 ---------- */
  const { done } = run;
  const left = tilesLeft(board);
  const leftMs = Math.max(0, limitMs - elapsed);
  const low = limitMs > 0 && !done && leftMs < LOW_MS;
  const comboShown = running && combo.current.count >= 2 && now - combo.current.at <= COMBO_MS ? combo.current.count : 0;
  const name = run.daily ? "오늘의 층층 짝꿍" : run.stage === ENDLESS ? `👑 무한 도전 ${run.streak + 1}판째` : `${run.stage}단계`;
  const canShuffle = play.shufflesLeft > 0;

  let info = "위가 비고, 한쪽 옆이 빈 타일끼리 짝지어요";
  let tone = "";
  if (pausedAt !== null) info = "잠깐 멈췄어요";
  else if (!ready) info = "타일을 쌓는 중이에요";
  else if (powerOn) {
    info = (
      <PowerBadge key={powerUntil.current} leftMs={powerUntil.current - now} totalMs={POWER_MS}>
        {stuck ? "막힌 타일도 눌러서 깰 수 있어요" : "아무 타일이나 누르면 짝과 함께 깨져요"}
      </PowerBadge>
    );
  } else if (stuck) {
    info = "뺄 짝이 없어요! 섞기를 눌러 보세요";
    tone = s.warn;
  } else if (message) {
    info = message.text;
    tone = message.warn ? s.warn : "";
  } else if (hint) info = "파란 테두리 두 개를 빼 보세요";
  else if (comboShown) {
    info = `🔥 ${comboShown}콤보!${comboShown % POWER_EVERY === POWER_EVERY - 1 ? " 한 번 더 빼면 파워" : ""}`;
    tone = s.comboText;
  } else if (selected !== null) info = "같은 그림을 하나 더 눌러요";

  let title;
  let text = null;
  if (done?.kind === "clear") {
    title = run.stage === ENDLESS ? `연속 ${done.count}판 성공!` : `다 없앴어요! ⏱ ${formatClock(done.ms)}`;
    if (done.newBest) text = run.daily ? "오늘의 최고 기록이에요!" : run.stage === ENDLESS ? "🎉 새 기록이에요!" : "최고 기록이에요!";
  } else if (done) {
    title = done.kind === "timeUp" ? "시간이 다 됐어요!" : "더 뺄 짝도, 섞기도 없어요";
    text = `남은 타일 ${left}장`;
    if (run.stage === ENDLESS && run.streak > 0) {
      text = `${title.replace("!", "")} · ${text}`;
      title = `연속 ${run.streak}판에서 끝났어요`;
    }
  }

  return (
    <div className={`${styles.slidePlay} ${s.play} ${powerArea}`} ref={topRef}>
      <div className={styles.slideTop}>
        <span className={styles.slideTitle}>
          {name} <small className={s.shape}>{SHAPE_NAMES[board.shape]} 모양</small>
        </span>
        <button type="button" className={styles.slideBack} onClick={leave}>
          {run.daily ? "나가기" : "단계 고르기"}
        </button>
      </div>
      <div className={`${styles.spStatus} ${s.status}`}>
        <button
          type="button"
          className={styles.sdPause}
          onClick={pausedAt === null ? pause : resume}
          disabled={!ready || Boolean(done)}
          aria-label={pausedAt === null ? "잠깐 멈추기" : "다시 시작"}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            {pausedAt === null ? <path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" /> : <path d="M3.5 2 12 7l-8.5 5z" fill="currentColor" />}
          </svg>
        </button>
        <span className={styles.spCount}>
          남은 타일 <b>{left}</b>
        </span>
        {!run.daily && run.stage !== ENDLESS && !done && <span className={styles.lkStarNow}>{starText(starsFor(elapsed, run.seconds))}</span>}
        <span className={`${styles.spTime} ${s.time} ${low ? styles.spTimeLow : ""}`}>
          {run.daily ? `⏱ ${formatClock(elapsed)}` : done ? "끝" : formatClock(leftMs + 999)}
        </span>
      </div>
      {limitMs > 0 && (
        <div className={`${styles.spTrack} ${styles.lkTrack} ${s.track}`} aria-hidden="true">
          <i className={low ? styles.spTrackLow : ""} style={{ width: `${(leftMs / limitMs) * 100}%` }} />
          {run.stage !== ENDLESS && STAR_LINES.map((line) => <b key={line} style={{ left: `${line * 100}%` }} />)}
        </div>
      )}
      {!done && (
        <p className={`${s.info} ${tone}`} role="status" ref={infoRef}>
          {info}
        </p>
      )}

      <div className={s.mat} ref={matRef}>
        <PowerFloor on={powerOn} />
        {tile > 0 && !ready && <div style={boardSize(spots, tile)} />}
        {tile > 0 && ready && (
          <StackBoard
            key={round}
            board={board}
            ids={play.ids}
            tile={tile}
            selected={selected}
            hint={hint}
            shake={shake}
            gone={gone}
            fx={fx}
            moveMs={moving ? SHUFFLE_MOVE_MS : 0}
            hidden={pausedAt !== null}
            onPress={onPress}
          />
        )}
        {pausedAt !== null && (
          <button type="button" className={styles.sdResume} onClick={resume}>
            이어서 하기
          </button>
        )}
      </div>

      {done ? (
        <div className={styles.slideResult} role="status" ref={resultRef}>
          <p className={styles.endTitle}>{title}</p>
          {done.stars && <p className={styles.lkEndStars}>{starText(done.stars)}</p>}
          {text && <p className={styles.endText}>{text}</p>}
          {done.kind === "stuck" && <p className={s.tip}>같은 그림이 네 장이면 어느 둘을 먼저 빼느냐에 따라 아래가 갇혀요. 위에 많이 쌓인 쪽부터 빼 보세요.</p>}
          <div className={styles.btns}>
            {done.kind !== "clear" ? (
              <button type="button" className={styles.primary} onClick={() => start(run.daily ? "daily" : run.stage)}>
                다시 하기
              </button>
            ) : run.daily ? (
              <button type="button" className={styles.primary} onClick={leave}>
                단계 고르기로
              </button>
            ) : run.stage === ENDLESS ? (
              <button type="button" className={styles.primary} onClick={() => start(ENDLESS, done.count)}>
                다음 판
              </button>
            ) : run.stage < STAGE_COUNT ? (
              <button type="button" className={styles.primary} onClick={() => start(run.stage + 1)}>
                다음 단계
              </button>
            ) : (
              <button type="button" className={styles.primary} onClick={() => start(ENDLESS, record.endlessSaved)}>
                👑 무한 도전
              </button>
            )}
            {(!run.daily || done.kind !== "clear") && (
              <button type="button" className={styles.btn} onClick={leave}>
                단계 고르기
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={s.tools} ref={toolsRef}>
          <button type="button" className={`${s.tool} ${(stuck || message?.shuffle) && canShuffle && !locked ? s.lit : ""}`} onClick={pressShuffle} disabled={locked || !canShuffle}>
            🔀 섞기 <b>{play.shufflesLeft}</b>
          </button>
          <button type="button" className={s.tool} onClick={pressHint} disabled={locked || stuck || Boolean(hint) || play.hintsLeft <= 0}>
            💡 힌트 <b>{play.hintsLeft}</b>
          </button>
        </div>
      )}
    </div>
  );
}
