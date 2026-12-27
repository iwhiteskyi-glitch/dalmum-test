"use client";

import { useEffect, useRef, useState } from "react";

/** 버튼에서 이만큼 벗어나 손을 떼면 던지지 않아요(마음을 바꾼 것으로 봐요) */
const SLOP = 24;

/**
 * [던지기]와 멍석 누르기: 누르고 있는 동안 윷이 흔들리고(holding), 손을 떼면 던져요.
 * 휴대폰은 오래(약 0.5초) 누르고 있으면 click을 보내지 않아서, 손을 뗀 때(pointerup)에 던져요.
 * click은 키보드와 화면을 읽어 주는 프로그램용이에요. 손을 뗄 때 이미 던졌으면 can이 false라서 두 번 던져지지 않아요.
 *
 * can: 지금 던질 수 있는지 · onThrow: 던지기 → { holding, press(요소에 그대로 펼쳐 넣기) }
 */
export function useThrowPress(can, onThrow) {
  const [holding, setHolding] = useState(false);
  const pressed = useRef(false);
  const end = () => {
    pressed.current = false;
    setHolding(false);
  };

  // 누른 채 밖에서 손을 떼거나 화면이 밀리기 시작해도 흔들림이 멈추게
  useEffect(() => {
    if (!holding) return;
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [holding]);

  const press = {
    onPointerDown: (e) => {
      if (!can || e.button !== 0) return;
      pressed.current = true;
      setHolding(true);
    },
    onPointerUp: (e) => {
      if (!pressed.current) return;
      end();
      const box = e.currentTarget.getBoundingClientRect();
      const inside = e.clientX > box.left - SLOP && e.clientX < box.right + SLOP && e.clientY > box.top - SLOP && e.clientY < box.bottom + SLOP;
      if (can && inside) onThrow();
    },
    onClick: () => can && onThrow(),
    // 오래 누를 때 휴대폰 메뉴가 끼어들지 않게
    onContextMenu: (e) => e.preventDefault(),
  };
  return { holding: holding && can, press };
}
