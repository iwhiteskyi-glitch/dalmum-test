"use client";

import { memo, useId } from "react";
import styles from "./yut.module.css";
import { groupTray } from "@/lib/games/yut/picking";
import { BOARD, SPOT_AT } from "@/lib/games/yut/layout";
import { homeCount, spotOf, WAITING } from "@/lib/games/yut/yut";
import { planeShapes } from "@/lib/games/yut/art";

/** 윷 이름(-1은 빽도)과 동물 그림(비행기오락실 앱과 같은 그림) */
export const THROW_NAMES = { [-1]: "빽도", 1: "도", 2: "개", 3: "걸", 4: "윷", 5: "모" };
const PICTURES = { [-1]: "back", 1: "do", 2: "gae", 3: "geol", 4: "yut", 5: "mo" };
export const stepsText = (result) => (result < 0 ? "뒤로 1칸" : `${result}칸`);

/** 갈 자리에서 생기는 일(빈 자리로 가는 것은 따로 적지 않아요) */
export const MARK_TEXT = { stack: "업기", catch: "잡기", home: "도착" };

/** 편 색: 말·주기장·이름표가 같은 색이에요 */
export const SIDE_COLORS = ["#ff4f7b", "#3fc5ff", "#3ee08f", "#ffd23f"];
export const SIDE_NAMES = ["빨강", "하늘", "초록", "노랑"];
const PLANES = SIDE_COLORS.map((color) => planeShapes(color));
export const planeOf = (side) => PLANES[side];

/* ---------- 모양 목록 그리기 ---------- */

function draw(shape, key, id) {
  const paint = {
    fill: shape.fill ? shape.fill.replace("url(#", `url(#${id}`) : "none",
    stroke: shape.stroke,
    strokeWidth: shape.sw,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    opacity: shape.opacity,
  };
  switch (shape.t) {
    case "rect":
      return <rect key={key} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} {...paint} />;
    case "circle":
      return <circle key={key} cx={shape.cx} cy={shape.cy} r={shape.r} {...paint} />;
    case "ellipse":
      return <ellipse key={key} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} {...paint} />;
    case "path":
      return <path key={key} d={shape.d} {...paint} />;
    case "g":
      return (
        <g key={key} transform={shape.transform} opacity={shape.opacity}>
          {shape.children.map((child, i) => draw(child, i, id))}
        </g>
      );
    default:
      return null;
  }
}

/** 모양 목록(lib/games/yut/art.js)을 w×h 크기의 그림으로. 같은 목록이면 다시 그리지 않아요 */
export const Art = memo(function Art({ shapes, w = 100, h = 100, className }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradients = shapes.filter((s) => s.t === "linear" || s.t === "radial");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true" focusable="false">
      {gradients.length > 0 && (
        <defs>
          {gradients.map((g) => {
            const stops = g.stops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity ?? 1} />);
            return g.t === "linear" ? (
              <linearGradient key={g.id} id={`${id}${g.id}`} x1="0" y1="0" x2="0" y2="1">
                {stops}
              </linearGradient>
            ) : (
              <radialGradient key={g.id} id={`${id}${g.id}`} cx="0.5" cy="0.5" r="0.5">
                {stops}
              </radialGradient>
            );
          })}
        </defs>
      )}
      {shapes.map((shape, i) => draw(shape, i, id))}
    </svg>
  );
});

/** 윷 결과의 동물 그림 */
export function ThrowPicture({ result, className }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/games/yut/${PICTURES[result]}.webp`} alt="" width={144} height={144} draggable="false" className={className} />;
}

/* ---------- 나온 윷 ---------- */

const NONE = [];
/**
 * 아직 안 쓴 윷이 놓이는 줄(같은 윷은 하나로 모아 ×3처럼). 비어 있으면 윷마다 몇 칸인지 알려 줘요.
 *  - fresh: 맨 뒤의 윷이 방금 나왔는지(통 튀어나와요) · isOff: 지금 쓸 수 없는 윷인지(흐리게)
 *  - onPick: 눌러서 고를 수 있으면(오늘의 윷) · asking: 이 가운데 하나를 골라 달라고 들썩이는 윷들
 */
export function Tray({ tray, back, fresh, isOff, onPick, picked = null, asking = NONE }) {
  if (tray.length === 0) {
    return (
      <ul className={`${styles.tray} ${styles.legend}`} aria-label="윷마다 가는 칸 수">
        {[1, 2, 3, 4, 5, ...(back ? [-1] : [])].map((result) => (
          <li key={result}>
            <ThrowPicture result={result} />
            {THROW_NAMES[result]} {result}
          </li>
        ))}
      </ul>
    );
  }
  const last = tray[tray.length - 1];
  const kinds = groupTray(tray);
  return (
    // 여러 가지가 모이면 한 줄에 들어가게 칸을 줄여요
    <div className={`${styles.tray} ${kinds.length > 4 ? styles.trayTiny : kinds.length > 3 ? styles.trayTight : ""}`} role="group" aria-label="나온 윷">
      {kinds.map(({ result, count }) => {
        const off = isOff(result);
        const cls = [
          styles.chip,
          result >= 4 ? styles.chipGreat : "",
          result < 0 ? styles.chipBack : "",
          result === picked || asking.includes(result) ? styles.chipPicked : "",
          asking.includes(result) ? styles.chipAsk : "",
          off ? styles.chipOff : "",
          fresh && result === last ? styles.chipFresh : "",
        ].join(" ");
        const inner = (
          <>
            <ThrowPicture result={result} />
            <b>{THROW_NAMES[result]}</b>
            <small>{result}</small>
            {count > 1 && <i>×{count}</i>}
          </>
        );
        // 같은 윷이 또 나오면 새로 그려서 다시 튀어나오게 해요
        const key = `${result}-${count}`;
        return onPick ? (
          <button key={key} type="button" className={cls} disabled={off} aria-pressed={result === picked} onClick={() => onPick(result)}>
            {inner}
          </button>
        ) : (
          <span key={key} className={cls}>
            {inner}
          </span>
        );
      })}
    </div>
  );
}

/* ---------- 편 이름표 ---------- */

/** 편 색 비행기, 이름, 도착한 말 수, 이긴 판 수. 지금 차례인 편의 테두리가 빛나요 */
export function Cards({ sides, names, wins, turn, pieces }) {
  return (
    <ul className={styles.cards}>
      {sides.map((mine, side) => (
        <li key={side} className={`${styles.card} ${turn === side ? styles.cardNow : ""}`} style={{ "--side": SIDE_COLORS[side] }} aria-current={turn === side ? "true" : undefined}>
          <Art shapes={PLANES[side]} className={styles.cardPlane} />
          <span className={styles.cardText}>
            <b>{names[side]}</b>
            <small>
              <span className={styles.wideOnly}>도착 </span>
              {homeCount(mine)}/{pieces}
            </small>
          </span>
          {wins?.[side] > 0 && <span className={styles.cardWins}>🏆{wins[side]}</span>}
        </li>
      ))}
    </ul>
  );
}

/* ---------- 큰 글자 ---------- */

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 14;
  const far = i % 2 === 0 ? 150 : 105;
  return { "--dx": `${Math.round(Math.cos(angle) * far)}px`, "--dy": `${Math.round(Math.sin(angle) * far)}px` };
});

/**
 * 윷판 위에 튀어나오는 큰 글자: "걸!"과 동물, "모! 한 번 더!", "잡았다!"
 * message: { key(바뀔 때마다 한 번 튀어나와요), icon, title, sub, tone: great·good·bad, low(윷판 아래쪽에), holdMs }
 */
export const Pop = memo(function Pop({ message }) {
  if (!message) return null;
  return (
    <div key={message.key} className={`${styles.pop} ${message.low ? styles.popLow : ""} ${styles[`pop_${message.tone}`]}`} style={{ "--hold": `${message.holdMs}ms` }} aria-hidden="true">
      {message.tone === "great" && SPARKS.map((spark, i) => <i key={i} className={styles.spark} style={spark} />)}
      <div className={styles.popBox}>
        <p>
          {message.icon}
          <b>{message.title}</b>
        </p>
        {message.sub && <small>{message.sub}</small>}
      </div>
    </div>
  );
});

/* ---------- 오늘의 윷: 상대 말이 단 덤 ---------- */

/** "🎁 걸" 딱지. 말 바로 아래에 달고, 판 위쪽 끝에서는 위에 달아요(잡을 때의 글자는 늘 그 반대쪽에 적혀요) */
export function Gifts({ gifts }) {
  return gifts.map(({ place, gift }) => {
    const [x, y] = SPOT_AT[spotOf(place)];
    const top = y / (BOARD / 100);
    const style = {
      left: `clamp(0px, calc(${x / (BOARD / 100)}% - 33px), calc(100% - 66px))`,
      top: y < 250 ? `calc(${top - 4.6}% - 19px)` : `${top + 4.6}%`,
    };
    return (
      <span key={place} className={styles.gift} style={style}>
        🎁 {THROW_NAMES[gift]}
      </span>
    );
  });
}

/* ---------- 키보드·화면 읽어 주는 프로그램 ---------- */

/** 윷판은 그림이라, 키보드와 화면을 읽어 주는 프로그램은 이 버튼들로 말을 옮겨요(평소에는 안 보이고 초점이 오면 보여요) */
export function Choices({ targets, onGo }) {
  return (
    <div className={styles.choices} role="group" aria-label="옮길 수 있는 말">
      {targets.map((t) => (
        <button key={`${t.result}-${t.from}`} type="button" onClick={() => onGo(t.result, t.from)}>
          {THROW_NAMES[t.result]}({stepsText(t.result)})로 {t.from === WAITING ? "기다리는 말 출발" : `출발에서 ${spotOf(t.from)}번 자리의 말 옮기기`}
          {t.kind === "go" ? "" : ` · ${MARK_TEXT[t.kind]}`}
        </button>
      ))}
    </div>
  );
}
