"use client";

import { useEffect, useState } from "react";
import { eventMs } from "@/lib/games/yut/timing";

/**
 * 판에서 생긴 일(던지기·움직이기)을 하나씩 차례로 보여 줘요. 연출이 끝나기 전에 다음 일이 오면 줄을 세워요.
 *  - shown: 화면에 다 보여 준 판 · queue: 보여 줄 판들(맨 앞이 지금 연출 중) · jumps: 연출을 건너뛴 횟수
 * 되돌리기처럼 중간이 빠지면(번호가 이어지지 않거나 last가 없으면) 연출 없이 지금 판으로 바로 가요.
 */

/** 이보다 밀리면 따라잡아요 */
const MAX_WAITING = 3;

/** 새 판이 왔을 때 */
function arrive(show, play) {
  const { shown, queue, jumps } = show;
  const latest = queue[queue.length - 1] ?? shown;
  if (play === latest) return show;
  const next = play.seq === latest.seq + 1 && play.last !== null;
  return next && queue.length < MAX_WAITING
    ? { shown, queue: [...queue, play], jumps }
    : { shown: play, queue: [], jumps: jumps + 1 };
}

/** 맨 앞의 연출이 끝났을 때 */
const finish = (show) => (show.queue.length === 0 ? show : { ...show, shown: show.queue[0], queue: show.queue.slice(1) });

/** msOf: 일 하나의 연출 시간(진짜 윷을 던지고 결과만 누를 때는 짧게) */
export function useShow(play, msOf = eventMs) {
  const [show, setShow] = useState({ shown: play, queue: [], jumps: 0 });
  // 그리는 중에 바로 줄을 세워요(한 박자 늦으면 움직이기 전에 버튼이 한 번 깜빡여요)
  const [seen, setSeen] = useState(play);
  if (seen !== play) {
    setSeen(play);
    setShow(arrive(show, play));
  }
  const current = show.queue[0] ?? null;
  const seq = current?.seq ?? null;
  useEffect(() => {
    if (!current?.last) return;
    const timer = setTimeout(() => setShow(finish), msOf(current.last));
    return () => clearTimeout(timer);
    // 같은 일을 보여 주는 동안 판만 바뀌어도 처음부터 다시 재지 않아요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);
  return { shown: show.shown, current, jumps: show.jumps };
}
