"use client";

import { useEffect } from "react";

/** 막은 뒤에도 손가락을 튕긴 기운으로 화면이 더 밀릴 수 있어서, 이 시간 동안은 제자리를 지켜요 */
const SETTLE_MS = 700;

/**
 * 판을 푸는 동안(on) 손가락이 미끄러져도 화면이 움직이지 않게 스크롤을 막아요. 짝꿍 잇기와 층층 짝꿍이 함께 써요.
 * 그림을 받는 동안 화면을 밀었거나, 폰을 돌리거나 주소창이 숨어서 막게 된 때는 판이 메뉴 뒤에 가려진 채 갇힐 수 있어요.
 * 그래서 막을 때 늘 판(ref)을 제자리로 올려놓아요
 */
export default function useScrollHold(on, ref) {
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    const before = { overflow: root.style.overflow, overscroll: root.style.overscrollBehavior };
    root.style.overflow = "hidden";
    root.style.overscrollBehavior = "none";
    const stop = (e) => e.cancelable && e.preventDefault(); // 아이폰 사파리는 overflow만으로는 안 막혀요
    const home = () => ref.current?.scrollIntoView({ block: "start" });
    home();
    document.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("scroll", home);
    const settled = setTimeout(() => window.removeEventListener("scroll", home), SETTLE_MS);
    return () => {
      clearTimeout(settled);
      window.removeEventListener("scroll", home);
      document.removeEventListener("touchmove", stop);
      root.style.overflow = before.overflow;
      root.style.overscrollBehavior = before.overscroll;
    };
  }, [on, ref]);
}
