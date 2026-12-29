"use client";

import { useState } from "react";
import p from "./power.module.css";

// 파워가 켜지고 쓰일 때의 화면 효과. 층층 짝꿍과 짝꿍 잇기가 함께 써요.
// 판을 가리면 다음 타일을 찾는 데 방해돼서(앱에서 사용자가 정한 것), 오래 보이는 것은 타일 밑(바탕)과 판 밖(안내 줄)에 두고
// 판 위에는 1초 안에 끝나는 얇은 것만 그려요. 모두 누르기를 받지 않아요.

/** 판 위 효과(고리·별 조각·번개)가 다 끝나는 시간 */
export const FX_MS = 800;
/** 고리가 퍼지는 동안 타일이 차례로 들썩여요. 가장 먼 타일이 기다리는 시간 */
const HOP_SPREAD_MS = 330;
/** 타일 하나에서 튀는 별 조각 수 */
const SPARKS = 8;
const STAR = "M5 0 6.3 3.7 10 5 6.3 6.3 5 10 3.7 6.3 0 5 3.7 3.7Z";

/** 고리가 시작하는 곳과, 거기서 판의 가장 먼 귀퉁이까지의 거리 */
export const burstFrom = ({ x, y }, width, height) => ({ x, y, reach: Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) });
/** 고리가 이 자리에 닿아 타일이 들썩이기까지 기다리는 시간 */
export const hopDelay = (burst, { x, y }) => `${Math.round((Math.hypot(x - burst.x, y - burst.y) / burst.reach) * HOP_SPREAD_MS)}ms`;
/** 판에 붙이면 타일(button)이 --d만큼 기다렸다가 한 번 들썩여요 */
export const hopClass = p.hop;

/** 판을 감싼 칸에 붙여요. 판 둘레 빛이 안내 글씨와 단추를 덮지 않고 그 밑에 깔리게 해요 */
export const powerArea = p.area;

/** 타일 밑에 까는 바탕. 파워가 켜진 동안 보랏빛이 되고 빛줄기가 천천히 돌아요. 판 둘레에도 빛이 번져요 */
export const PowerFloor = ({ on }) => (
  <>
    <span className={`${p.glow} ${on ? p.on : ""}`} aria-hidden="true">
      <i />
    </span>
    <span className={`${p.floor} ${on ? p.on : ""}`} aria-hidden="true">
      <i />
    </span>
  </>
);

/** 판 밖 안내 줄에 뜨는 파워 알림. 아래 금색 줄이 남은 시간이에요 */
export function PowerBadge({ leftMs, totalMs, children }) {
  // 멈췄다 이어 하면 남은 만큼부터 줄어요. 그릴 때마다 바꾸면 줄이 건너뛰어서 처음 값만 써요
  const [delay] = useState(leftMs - totalMs);
  return (
    <span className={p.badge}>
      <b>⚡ 파워!</b> {children}
      <span className={p.fuel} aria-hidden="true">
        {/* 움직임을 줄이도록 해 둔 기기에서는 시계가 갈 때마다(0.25초) transform 값으로만 줄어요 */}
        <i style={{ transform: `scaleX(${leftMs / totalMs})`, animationDuration: `${totalMs}ms`, animationDelay: `${delay}ms` }} />
      </span>
    </span>
  );
}

/** 두 점을 잇는 번개 모양 */
function zigzag([a, b], tile) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const far = Math.hypot(dx, dy) || 1;
  const n = Math.max(4, Math.min(14, Math.round(far / (tile * 0.6))));
  let d = `M${a.x} ${a.y}`;
  for (let k = 1; k <= n; k++) {
    const swing = k === n ? 0 : (k % 2 ? 1 : -1) * tile * (0.17 + (k % 3) * 0.07);
    d += `L${(a.x + (dx * k) / n - (dy / far) * swing).toFixed(1)} ${(a.y + (dy * k) / n + (dx / far) * swing).toFixed(1)}`;
  }
  return d;
}

/**
 * 판 위에 잠깐 그리는 효과.
 * at: 방금 없앤 두 타일의 한가운데, burst: 파워가 켜질 때 퍼지는 고리(burstFrom), bolt: 파워로 깬 두 타일을 번개로 이을지
 */
export function PowerFx({ at, burst, bolt, tile, width, height }) {
  const path = bolt ? zigzag(at, tile) : null;
  return (
    <span className={p.fx} aria-hidden="true">
      <span className={p.stage} style={{ width, height, "--star": `${Math.round(tile * 0.46)}px`, "--bolt": `${(tile * 0.075).toFixed(1)}px` }}>
        {burst && <i className={p.wave} style={{ left: burst.x, top: burst.y, "--reach": `${Math.round(burst.reach)}px` }} />}
        {path && (
          <svg className={p.bolt} width={width} height={height}>
            <path d={path} pathLength="1" />
            <path d={path} pathLength="1" />
            <path d={path} pathLength="1" />
          </svg>
        )}
        {at.map((c, side) =>
          Array.from({ length: SPARKS }, (_, k) => {
            const angle = (Math.PI * 2 * k) / SPARKS + (k % 2 ? 0.25 : -0.15) + side * 0.4;
            const far = tile * (0.75 + (k % 3) * 0.2);
            return (
              <svg
                key={`${side}-${k}`}
                className={p.spark}
                viewBox="0 0 10 10"
                style={{ left: c.x, top: c.y, "--dx": `${Math.round(Math.cos(angle) * far)}px`, "--dy": `${Math.round(Math.sin(angle) * far)}px` }}
              >
                <path d={STAR} />
              </svg>
            );
          }),
        )}
      </span>
    </span>
  );
}
