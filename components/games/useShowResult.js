"use client";

import { useEffect } from "react";

/** 결과가 나왔는데(when) 화면 밖이면, 보이는 만큼만 내려가요 */
export default function useShowResult(ref, when) {
  useEffect(() => {
    if (!when) return;
    const t = setTimeout(() => ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 200);
    return () => clearTimeout(t);
  }, [when, ref]);
}
