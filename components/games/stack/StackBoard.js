"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import s from "./stack.module.css";
import { burstFrom, hopClass, hopDelay, PowerFx } from "../PowerFx";
import { EMPTY } from "@/lib/games/stack/stack";
import { PICTURE_NAMES, tileUrl } from "@/lib/games/link/pictures";

// 층층 짝꿍 판. 위층 타일은 왼쪽 위로 조금씩 비켜 그리고, 타일마다 오른쪽·아래에 옆면을 그려 층이 보이게 해요.
// 못 빼는 타일도 똑같이 밝게 그려요(어둡게 하면 뺄 수 있는 타일이 다 보여서 재미가 줄어요 — 앱에서 정한 것).

/** 한 층 올라갈 때마다 왼쪽 위로 비키는 정도, 옆면 두께(타일 크기에 곱해요) */
const LIFT = 0.12;
const EDGE = 0.09;
const SIDE_MAX = 60;
const SIDE_MIN = 28;

function extentOf(spots) {
  const far = { x: 0, y: 0, z: 0 };
  for (const p of spots) {
    far.x = Math.max(far.x, p.x);
    far.y = Math.max(far.y, p.y);
    far.z = Math.max(far.z, p.z);
  }
  return far;
}

function measure(spots, tile) {
  const { x, y, z } = extentOf(spots);
  const lift = Math.round(tile * LIFT);
  const edge = Math.max(2, Math.round(tile * EDGE));
  return { lift, edge, top: z, width: ((x + 2) * tile) / 2 + z * lift + edge, height: ((y + 2) * tile) / 2 + z * lift + edge };
}

/** 판이 차지하는 크기(그림을 받는 동안 자리를 미리 비워 두려고) */
export const boardSize = (spots, tile) => {
  const { width, height } = measure(spots, tile);
  return { width, height };
};

/** 이 넓이 안에 판이 다 들어가는 가장 큰 타일. 반 칸씩 어긋나게 놓이므로 화소가 큰 PC 화면에서는 짝수로 해서 또렷하게 */
export function tileSide(spots, width, height) {
  const step = window.devicePixelRatio >= 2 ? 1 : 2;
  for (let tile = SIDE_MAX; tile > SIDE_MIN; tile -= step) {
    const m = measure(spots, tile);
    if (m.width <= width && m.height <= height) return tile;
  }
  return SIDE_MIN;
}

/** 옆면: 한 화소씩 오른쪽 아래로 겹친 그림자. 바닥에 닿는 쪽 두 겹은 조금 진하게 */
const sideOf = (edge) =>
  Array.from({ length: edge }, (_, k) => `${k + 1}px ${k + 1}px 0 ${k >= edge - 1 ? "#b08f5e" : "#dcc7a0"}`).join(", ");

const StackBoard = memo(function StackBoard({ board, ids, tile, selected, hint, shake, gone, fx, moveMs, hidden, onPress }) {
  const { spots, cells } = board;
  const { lift, edge, top, width, height } = useMemo(() => measure(spots, tile), [spots, tile]);
  // 처음에만 아래층부터 차례로 내려앉아요
  const [fresh, setFresh] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setFresh(false), 260 + top * 90 + 60);
    return () => clearTimeout(timer);
  }, [top]);

  // 손가락이 닿는 순간 받아요(빠르게 이어 누르는 게임이라). 키보드와 화면 읽기 프로그램은 click으로 와요(detail 0).
  // 화면 읽기 프로그램 가운데 pointerdown과 click을 함께 보내는 것이 있어서, 방금 닿은 뒤의 click은 넘겨요
  const touchedAt = useRef(-Infinity);
  const onDown = (e, index) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    touchedAt.current = e.timeStamp;
    onPress(index);
  };
  const onClick = (e, index) => {
    if (e.detail === 0 && e.timeStamp - touchedAt.current > 600) onPress(index);
  };

  const corner = (index) => {
    const p = spots[index];
    return { left: (p.x * tile) / 2 + (top - p.z) * lift, top: (p.y * tile) / 2 + (top - p.z) * lift };
  };
  const at = (index) => `translate(${corner(index).left}px, ${corner(index).top}px)`;
  const middle = (index) => ({ x: corner(index).left + tile / 2, y: corner(index).top + tile / 2 });
  // 파워가 켜지면 방금 누른 타일에서 고리가 퍼지고, 고리가 닿는 차례로 타일이 들썩여요
  const burst = fx?.burst ? burstFrom(middle(fx.at[1]), width, height) : null;
  // 이름표(id) 순서로 그려서, 섞을 때 같은 타일이 제자리에서 새 자리로 날아가요
  const order = cells
    .map((_, index) => index)
    .filter((index) => cells[index] !== EMPTY)
    .sort((a, b) => ids[a] - ids[b]);

  return (
    <>
      <div
        className={`${s.board} ${fresh ? s.fresh : ""} ${hidden ? s.hidden : ""} ${burst ? hopClass : ""}`}
        style={{ width, height, "--tile": `${tile}px`, "--side": sideOf(edge), "--move": `${moveMs}ms` }}
        role="group"
        aria-label="쌓인 타일"
      >
        {order.map((index) => {
          const { x, y, z } = spots[index];
          const cls = [
            s.tile,
            index === selected ? s.picked : "",
            hint?.includes(index) ? s.hinted : "",
            shake?.index === index ? s.shaking : "",
          ].join(" ");
          return (
            <button
              key={ids[index]}
              type="button"
              className={cls}
              // 뒤에 놓인 자리일수록 위층이라 위에 그려요
              style={{ transform: at(index), zIndex: index + 1, "--z": z, "--d": burst ? hopDelay(burst, middle(index)) : undefined }}
              aria-label={`${PICTURE_NAMES[cells[index]]}, ${z + 1}층 ${y / 2 + 1}행 ${x / 2 + 1}열`}
              aria-pressed={index === selected}
              onPointerDown={(e) => onDown(e, index)}
              onClick={(e) => onClick(e, index)}
            >
              <img src={tileUrl(cells[index])} alt="" draggable="false" />
            </button>
          );
        })}
        {/* transform으로 놓은 것을 scale로 키우면 자리까지 밀려서, 사라지는 타일은 left·top으로 놓아요 */}
        {gone?.removed.map((r) => (
          <span key={`${gone.key}-${r.id}`} className={`${s.tile} ${s.gone}`} style={corner(r.index)} aria-hidden="true">
            <img src={tileUrl(r.picture)} alt="" />
          </span>
        ))}
      </div>
      {fx && !hidden && <PowerFx key={fx.key} at={fx.at.map(middle)} burst={burst} bolt={fx.bolt} tile={tile} width={width} height={height} />}
    </>
  );
});

export default StackBoard;
