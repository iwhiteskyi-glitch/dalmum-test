"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import styles from "./yut.module.css";
import { BOARD, dotsAlong, headingFrom, LOT_SIZE, lotOf, OUT_AT, slotShift, SPOT_AT } from "@/lib/games/yut/layout";
import { pieceKey, poseOf } from "@/lib/games/yut/motion";
import { boardShapes, emptySlotShapes, homeSlotShapes, lotShapes } from "@/lib/games/yut/art";
import { HOME, isOnBoard, spotOf } from "@/lib/games/yut/yut";
import { Art } from "../Art";
import { planeOf, SIDE_COLORS } from "./parts";

/*
 * 윷판: 별자리 판 위에 주기장(기다리는 말·도착한 말), 말, 갈 자리 표시를 얹어요.
 * 말은 lib/games/yut/motion.js가 만든 길을 따라 움직이고, 누르면 윷판의 어디인지(1000 기준)를 알려 줘요.
 * 자리는 모두 판 크기의 %로 놓아서, 판이 커지거나 작아져도 그대로 맞아요.
 */

const EMPTY = SIDE_COLORS.map((color) => emptySlotShapes(color));
const STAR = homeSlotShapes();
/** 말 상자의 크기(윷판 1000 기준). 그림은 이 크기로 한 번 그리고, 작게 보일 때는 줄여요 */
const BOX = 140;
const GHOST_SIZE = 104;
const RING_SIZE = 142;
/** 길의 화살표 간격 */
const DOT_GAP = 52;
/** 화살표 하나가 밝아졌다 어두워지는 동안(한 번 흐르는 시간 1100ms에서 차지하는 몫) */
const FLOW_MS = 1100;
const FLOW_SPAN = 0.16;
/** 둘레에서 이웃한 두 자리 사이 */
const SPOT_GAP = SPOT_AT[0][1] - SPOT_AT[1][1];

const pc = (n) => `${Math.round(n * 100) / 1000}%`;
/** 윷판 위의 점을 가운데로 하는 네모 */
const boxAt = ([x, y], size) => ({ left: pc(x - size / 2), top: pc(y - size / 2), width: pc(size), height: pc(size) });

const placeStyle = (pose) => ({
  opacity: pose.alpha,
  transform: `translate(${((pose.x - BOX / 2) / BOX) * 100}%, ${((pose.y - BOX / 2) / BOX) * 100}%) scale(${pose.size / BOX})`,
});
const turnStyle = (pose) => ({ transform: `rotate(${pose.turn}deg)` });

export const reducedMotion = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * 말 하나: 자리(밖)와 돌기(안)를 나눠서, "×2" 글자는 비행기가 돌아도 바로 서 있어요.
 * 움직이는 동안(frames)은 목록을 따라가고 끝에 멈춰 있다가, 판이 바뀌면 그 자리의 모습으로 이어져요.
 */
const Piece = memo(function Piece({ x, y, turn, size, alpha, frames, side, glow, lifted, count }) {
  const outer = useRef(null);
  const inner = useRef(null);
  useLayoutEffect(() => {
    if (!frames || !outer.current?.animate || reducedMotion()) return;
    const duration = frames[frames.length - 1].at;
    const timing = { duration, fill: "forwards", easing: "linear" };
    const runs = [
      outer.current.animate(frames.map((f) => ({ offset: f.at / duration, ...placeStyle(f) })), timing),
      inner.current.animate(frames.map((f) => ({ offset: f.at / duration, ...turnStyle(f) })), timing),
    ];
    return () => runs.forEach((run) => run.cancel());
  }, [frames]);
  const pose = { x, y, turn, size, alpha };
  return (
    <div ref={outer} className={`${styles.piece} ${frames ? styles.pieceMoving : ""} ${lifted ? styles.pieceLifted : ""}`} style={{ ...placeStyle(pose), "--side": SIDE_COLORS[side] }}>
      {glow && <span className={`${styles.glow} ${styles[`glow_${glow}`]}`} />}
      <div className={styles.pieceArt}>
        <div ref={inner} className={styles.fill} style={turnStyle(pose)}>
          <Art shapes={planeOf(side)} className={styles.fill} />
        </div>
      </div>
      {count > 1 && <b className={styles.count}>×{count}</b>}
    </div>
  );
});

/** 갈 자리에 미리 보여 주는 말이 바라보는 쪽: 그 자리로 들어오는 방향(뒤로 물러날 때는 보던 쪽 그대로) */
function arrivalTurn(trails, start, facing, at) {
  for (const { points, back } of trails) {
    const i = points.findIndex((point) => point[0] === at[0] && point[1] === at[1]);
    if (i >= 0) return back ? facing : headingFrom(i === 0 ? start : points[i - 1], at);
  }
  return facing;
}

/** 갈 자리의 색: 잡기는 빨강, 도착은 노랑, 나머지는 지금 편 색 */
const markColorOf = (mark, color) => (mark.kind === "catch" ? "#ff6b6b" : mark.kind === "home" ? "#ffd23f" : color);

/**
 * 갈 자리에서 일어날 일(잡기·업기·도착)이나 쓸 윷 이름. 빈 자리는 동그라미 안에, 말이나 깃발이 있으면 위에(판 위쪽 끝은 아래에) 적어요.
 * 고른 말을 미리 보여 주는 자리(rim)는 그 말을 가리지 않게 동그라미 위쪽 테두리에 걸쳐 적어요.
 */
function SpotLabel({ mark, color, rim }) {
  const [x, y] = mark.at;
  const inside = mark.kind === "go" || mark.at === OUT_AT;
  const top = rim ? `calc(${pc(y - RING_SIZE / 2)} - 10px)` : inside ? `calc(${pc(y)} - 10px)` : y < 250 ? pc(y + 74) : `calc(${pc(y - SPOT_GAP)} + 12px)`;
  const wide = mark.label.length > 7 ? 112 : 70;
  return (
    <span className={styles.spotLabel} style={{ width: wide, left: `clamp(0px, calc(${pc(x)} - ${wide / 2}px), calc(100% - ${wide}px))`, top }}>
      <b style={{ background: markColorOf(mark, color) }}>{mark.label}</b>
    </span>
  );
}

/**
 * sides: 화면에 서 있는 말들(움직이는 중이면 움직이기 전) · view: 주기장이 오른쪽에 오는 편
 * motion: 움직이는 중인 말의 길(Map: pieceKey → frames) · turn: 지금 차례인 편(주기장이 빛나요)
 * movable·picked: 고를 수 있는 말·고른 말(pieceKey) · marks·trails: 갈 자리와 그리로 가는 길
 * onTap: 누를 수 있으면 누른 곳을 [x, y](1000 기준)로 알려 줘요 · children: 말 위에 얹을 것(오늘의 윷의 덤 딱지)
 */
export default function YutBoard({ sides, view = 0, motion, jumps, turn, movable, picked, marks, trails, markColor, onTap, children }) {
  const sideCount = sides.length;
  const background = useMemo(
    () => [...boardShapes(), ...Array.from({ length: sideCount }, (_, side) => lotShapes(lotOf(side, view, sideCount), SIDE_COLORS[side])).flat()],
    [sideCount, view],
  );

  const spots = sides.map((mine) => mine.map(spotOf));
  const pieces = sides.flatMap((mine, side) => mine.map((place, k) => ({ side, k, place, key: pieceKey(side, k) })));

  // 고른 말: 그 말만 크게 띄우고, 갈 자리까지 화살표를 잇고, 빈 갈 자리에는 그 말의 모습을 미리 보여 줘요
  const chosen = pieces.find((piece) => piece.key === picked[0]) ?? null;
  const from = chosen && poseOf(sides, chosen.side, chosen.k, view);
  const goesAlong = (side, k, place) => chosen !== null && side === chosen.side && (k === chosen.k || (isOnBoard(place) && place === chosen.place));
  const start = from && [from.x, from.y];
  const dots = start
    ? trails.flatMap(({ points }) =>
        dotsAlong([start, ...points], DOT_GAP, [{ at: start, reach: from.size / 2 + 14 }, ...marks.map((mark) => ({ at: mark.at, reach: RING_SIZE / 2 + 12 }))]),
      )
    : [];
  const ghosts = start ? marks.filter((mark) => mark.kind === "go" && mark.at !== OUT_AT).map((mark) => ({ mark, turn: arrivalTurn(trails, start, from.turn, mark.at) })) : [];
  const riders = chosen ? sides[chosen.side].filter((place, k) => goesAlong(chosen.side, k, place)).length : 0;

  const tap = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    onTap?.([((e.clientX - box.left) / box.width) * BOARD, ((e.clientY - box.top) / box.height) * BOARD]);
  };

  return (
    <div className={`${styles.board} ${onTap ? styles.boardOn : ""}`} onClick={onTap ? tap : undefined} aria-hidden="true">
      <Art shapes={background} w={BOARD} h={BOARD} className={styles.fill} />

      {/* 주기장: 말의 자국(서 있는 말이 덮어요)과 도착한 말의 별 */}
      {sides.flatMap((mine, side) =>
        mine.map((place, k) => {
          const [x, y] = lotOf(side, view, sideCount);
          const [dx, dy] = slotShift(k, mine.length);
          const home = place === HOME;
          return (
            <div key={pieceKey(side, k)} className={styles.slot} style={boxAt([x + dx, y + dy], home ? 68 : 72)}>
              <Art shapes={home ? STAR : EMPTY[side]} className={styles.fill} />
            </div>
          );
        }),
      )}
      {!marks.some((mark) => mark.at === OUT_AT) && <span className={styles.startText}>출발·도착</span>}

      <svg viewBox={`0 0 ${BOARD} ${BOARD}`} className={styles.over} focusable="false">
        {/* 지금 차례인 편의 주기장 테두리 */}
        {turn !== null && (
          <rect
            x={lotOf(turn, view, sideCount)[0] - LOT_SIZE / 2 - 5}
            y={lotOf(turn, view, sideCount)[1] - LOT_SIZE / 2 - 5}
            width={LOT_SIZE + 10}
            height={LOT_SIZE + 10}
            rx={54}
            fill="none"
            stroke={SIDE_COLORS[turn]}
            strokeWidth={9}
            className={styles.lotGlow}
          />
        )}
        {/* 고른 말에서 갈 자리까지의 길 */}
        {dots.map(({ at, turn: angle, along }, i) => (
          <g key={`${picked[0]}-${at.map(Math.round).join()}`} transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`}>
            <path d="M0 -20 L23 18 L-23 18 Z" fill={markColor} stroke="#fff" strokeWidth={5} strokeLinejoin="round" className={styles.trail} style={{ animationDelay: `${Math.round((1 - FLOW_SPAN * 2) * along * FLOW_MS)}ms` }} data-i={i} />
          </g>
        ))}
        {marks.map((mark) => {
          const paint = markColorOf(mark, markColor);
          return <circle key={`${mark.at.join()}-${mark.kind}`} cx={mark.at[0]} cy={mark.at[1]} r={RING_SIZE / 2} fill={paint} fillOpacity={0.2} stroke={paint} strokeWidth={10} className={styles.ring} />;
        })}
      </svg>
      {/* 빈 갈 자리에는 고른 말이 가 있는 모습을 흐리게 */}
      {ghosts.map(({ mark, turn: angle }) => (
        <div key={mark.at.join()} className={styles.ghost} style={{ ...boxAt(mark.at, GHOST_SIZE), "--side": SIDE_COLORS[chosen.side] }}>
          <div className={styles.fill} style={{ transform: `rotate(${angle}deg)` }}>
            <Art shapes={planeOf(chosen.side)} className={styles.fill} />
          </div>
          {riders > 1 && <b className={styles.count}>×{riders}</b>}
        </div>
      ))}

      {pieces.map(({ side, k, place, key }) => {
        // 도착한 말은 별로 보여 줘요(판 밖에 투명하게 두면 휴대폰 화면이 옆으로 밀려요)
        if (place === HOME) return null;
        const spot = isOnBoard(place) ? spots[side][k] : null;
        const together = spot === null ? [] : spots[side].flatMap((other, i) => (other === spot ? [i] : []));
        return (
          <Piece
            key={`${jumps}-${key}`}
            {...poseOf(sides, side, k, view)}
            frames={motion?.get(key) ?? null}
            side={side}
            // 말을 고르면 그 말만 빛나고, 다른 말은 얌전한 테두리만 남아요(눌러서 바꿀 수는 있어요)
            glow={picked.includes(key) ? "picked" : !movable.includes(key) ? null : chosen ? "calm" : "movable"}
            lifted={goesAlong(side, k, place)}
            // 업은 말은 맨 위 말에만 몇 개인지 적어요
            count={together[together.length - 1] === k ? together.length : 0}
          />
        );
      })}

      {children}

      {/* 갈 자리 글자는 말에 가리지 않게 맨 위에 */}
      {marks.map((mark) => mark.label && <SpotLabel key={`${mark.at.join()}-${mark.label}`} mark={mark} color={markColor} rim={ghosts.some((ghost) => ghost.mark === mark)} />)}
    </div>
  );
}
