"use client";

import { useEffect, useRef } from "react";

/** 켜 둔 채 떠났다가 돌아올 때마다 onReturn을 불러요. 그사이 자정이 지났거나 다른 창에서 한 것이 있을 수 있어요 */
export default function useOnReturn(onReturn) {
  const latest = useRef(onReturn);
  useEffect(() => {
    latest.current = onReturn;
  });
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") latest.current();
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
}
