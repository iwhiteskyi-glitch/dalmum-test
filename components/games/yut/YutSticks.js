"use client";

import { memo, useLayoutEffect, useRef } from "react";
import styles from "./yut.module.css";
import { MAT_H, MAT_W, matShapes, STICK_H, STICK_W, stickShapes } from "@/lib/games/yut/art";
import { stickMotion, stickRest } from "@/lib/games/yut/motion";
import { STICK_LANDS_MS } from "@/lib/games/yut/timing";
import { Art } from "./parts";
import { reducedMotion } from "./YutBoard";

/*
 * 윷가락 4개: 멍석 위에 누워 있다가, 던지면 윷판 위까지 솟아올라 구르며 하나씩 떨어져요(길은 lib/games/yut/motion.js).
 * 버튼을 누르고 있는 동안은 손안에서 흔들리듯 달그락거려요.
 */

/** 처음 놓인 모양(아직 아무도 안 던졌을 때) */
const FIRST_STICKS = [true, false, true, false];
const MAT = matShapes();
const ROUND = stickShapes("round");
const FLAT = stickShapes("flat");
const BACK_FLAT = stickShapes("back");
/** 멍석 높이에서 윷가락 길이가 차지하는 몫 */
const STICK_LONG = 0.8;

/** 때(at)마다 값(value)이 있는 목록에서 어느 때의 값을 읽어요(사이는 고르게 이어요) */
function valueAt({ at, value }, t) {
  if (t <= at[0]) return value[0];
  for (let i = 1; i < at.length; i++) {
    if (t <= at[i]) return at[i] === at[i - 1] ? value[i] : value[i - 1] + ((value[i] - value[i - 1]) * (t - at[i - 1])) / (at[i] - at[i - 1]);
  }
  return value[value.length - 1];
}
/** 윷가락의 자리: x·y는 윷 길이의 배수, wide는 구를 때 납작해지는 폭 */
const stickStyle = (x, y, turn, scale = 1, wide = 1) => `translate(${((x * STICK_H) / STICK_W) * 100}%, ${y * 100}%) rotate(${turn}deg) scale(${scale}) scaleX(${wide})`;

const Stick = memo(function Stick({ index, from, to, wasFlat, isFlat, marked, lean }) {
  const outer = useRef(null);
  const flat = useRef(null);
  const round = useRef(null);
  useLayoutEffect(() => {
    if (!to || !outer.current?.animate || reducedMotion()) return;
    const m = stickMotion(index, from, to, wasFlat, isFlat, lean.current);
    const duration = STICK_LANDS_MS[index] + 100;
    const timing = { duration, fill: "forwards", easing: "linear" };
    const times = [...new Set([0, ...m.x.at, ...m.y.at, ...m.turn.at, ...m.scale.at, ...m.width.at, duration])].filter((t) => t <= duration).sort((a, b) => a - b);
    const path = times.map((t) => ({
      offset: t / duration,
      transform: stickStyle(valueAt(m.x, t), valueAt(m.y, t), valueAt(m.turn, t), valueAt(m.scale, t), valueAt(m.width, t)),
    }));
    // 끝(offset 1)까지 적어요. 비워 두면 브라우저가 떨어진 뒤에 던지기 전 면으로 되돌려요
    const face = (up) =>
      [...m.flat.at, duration].map((t, i) => {
        const value = m.flat.value[Math.min(i, m.flat.value.length - 1)];
        return { offset: Math.min(1, Math.max(0, t / duration)), opacity: up ? value : 1 - value };
      });
    const runs = [outer.current.animate(path, timing), flat.current.animate(face(true), timing), round.current.animate(face(false), timing)];
    return () => runs.forEach((run) => run.cancel());
    // 던질 때마다(떨어질 자리가 새로 정해질 때) 한 번
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  return (
    <div ref={outer} className={styles.stick} style={{ transform: stickStyle(from.x, from.y, from.turn) }}>
      <div ref={flat} className={styles.fill} style={{ opacity: wasFlat ? 1 : 0 }}>
        <Art shapes={marked ? BACK_FLAT : FLAT} w={STICK_W} h={STICK_H} className={styles.fill} />
      </div>
      <div ref={round} className={styles.fill} style={{ opacity: wasFlat ? 0 : 1 }}>
        <Art shapes={ROUND} w={STICK_W} h={STICK_H} className={styles.fill} />
      </div>
    </div>
  );
});

/**
 * resting: 지금 누워 있는 모양 { seq, sticks }(아직 없으면 null) · throwing: 던지는 중인 모양(떨어지면 resting이 돼요)
 * back: 빽도가 있는 판이면 첫 윷가락의 배에 표시가 있어요 · toward: 날아오를 때 그 위로 기울 요소(윷판)의 ref
 * press: 멍석을 눌러도 던질 수 있을 때의 누르기(useThrowPress), 아니면 null
 */
export default function YutSticks({ resting, throwing, back, shaking, toward, press }) {
  const mat = useRef(null);
  const lean = useRef(0);
  const from = resting ?? { seq: 0, sticks: FIRST_STICKS };
  const seq = throwing?.seq ?? null;

  // 떨어질 자리는 던질 때 한 번 정해요(다시 그려도 연출이 처음부터 다시 돌지 않게)
  const landing = useRef({ seq: null, to: [] });
  if (landing.current.seq !== seq) landing.current = { seq, to: throwing ? [0, 1, 2, 3].map((i) => stickRest(seq, i)) : [] };

  // 멍석이 윷판 한쪽에 치우쳐 있으면, 윷이 윷판 가운데 위로 날아가게 기울여요
  if (throwing && mat.current && toward?.current) {
    const a = mat.current.getBoundingClientRect();
    const b = toward.current.getBoundingClientRect();
    lean.current = a.height > 0 ? ((b.left + b.width / 2 - (a.left + a.width / 2)) / (a.height * STICK_LONG)) * 0.8 : 0;
  }

  // 윷이 떨어질 때마다 멍석이 살짝 튀어요(마지막은 조금 더)
  useLayoutEffect(() => {
    if (seq === null || !mat.current?.animate || reducedMotion()) return;
    const end = STICK_LANDS_MS[3] + 100;
    const frames = [{ offset: 0, transform: "scale(1)" }];
    STICK_LANDS_MS.forEach((ms, i) => {
      frames.push({ offset: ms / end, transform: "scale(1)" }, { offset: (ms + 35) / end, transform: `scale(${i === 3 ? 1.06 : 1.03})` }, { offset: (ms + 100) / end, transform: "scale(1)" });
    });
    const run = mat.current.animate(frames, { duration: end, easing: "linear" });
    return () => run.cancel();
  }, [seq]);

  return (
    <div className={`${styles.mat} ${press ? styles.matOn : ""}`} {...press} aria-hidden="true">
      <div ref={mat} className={styles.fill}>
        <Art shapes={MAT} w={MAT_W} h={MAT_H} className={styles.fill} />
      </div>
      <div className={`${styles.sticks} ${shaking ? styles.sticksShake : ""}`}>
        {from.sticks.map((wasFlat, i) => (
          <Stick key={i} index={i} from={stickRest(from.seq, i)} to={landing.current.to[i] ?? null} wasFlat={wasFlat} isFlat={throwing ? throwing.sticks[i] : wasFlat} marked={back && i === 0} lean={lean} />
        ))}
      </div>
    </div>
  );
}
