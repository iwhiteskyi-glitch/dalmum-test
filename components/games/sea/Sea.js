"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Art } from "../Art";
import s from "./sea.module.css";
import { AIM, boatArt, burstShapes, markShapes, seaShapes, SHIP_NAMES, tileShapes, U } from "@/lib/games/sea/art";
import { CELLS, cellOf, colOf, FLEET, rowOf, SIZE } from "@/lib/games/sea/sea";
import { eulReul } from "@/lib/korean";

/*
 * 바다 판 하나: 물 칸 → 배 → 표시(물결·번쩍) → 방금 쏜 칸과 효과 → 누르는 칸(children) 순서로 겹쳐요.
 * 자리는 모두 판 크기의 %로 놓아서, 판이 커지거나 작아져도 그대로 맞아요.
 */

/** 마지막 한 방의 효과를 보여 주고 결과가 나오기까지 */
export const RESULT_MS = 950;
/** 방향키로 움직이는 쪽(행, 열) */
export const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

const SIDE = SIZE * U;
const pct = (cells) => `${(cells / SIZE) * 100}%`;
/** 바다 안에서 (row, col)부터 가로 cols칸, 세로 rows칸 자리 */
const place = (row, col, cols = 1, rows = 1) => ({ left: pct(col), top: pct(row), width: pct(cols), height: pct(rows) });
const placeCell = (cell) => place(rowOf(cell), colOf(cell));
export const placeShip = (ship, index) => place(ship.row, ship.col, ...(ship.vertical ? [1, FLEET[index]] : [FLEET[index], 1]));

/**
 * 바다 위의 안내 두 줄. tone: go 내 차례 · wait 기다리는 중 · bad 안 됨 · win · lose
 * longest: 여기 나올 수 있는 가장 긴 글. 안 보이게 함께 놓아서, 글씨를 크게 해 둔 폰에서도 글이 바뀔 때 바다가 위아래로 밀리지 않아요
 */
export function Status({ tone, title, longest = LONGEST, children }) {
  return (
    <div className={`${s.status} ${s[tone]}`}>
      <p role="status">
        <b>{title}</b>
        <span>{children}</span>
      </p>
      <p className={s.longest} aria-hidden="true">
        <b>{longest[0]}</b>
        <span>{longest[1]}</span>
      </p>
    </div>
  );
}

/** "유람선을"처럼 조사를 붙인 배 이름 */
export const shipObject = (index) => `${SHIP_NAMES[index]}${eulReul(SHIP_NAMES[index])}`;
/** 내가 쏜 결과를 말로. shot은 { result, ship } */
export const shotText = ({ result, ship }) => (result === "miss" ? "빈 바다예요" : result === "hit" ? "배를 찾았어요!" : `${shipObject(ship)} 다 찾았어요!`);

/** 쏘는 법: 손가락으로 누르는 화면과 마우스를 쓰는 화면이 달라요(Targets) */
export const HowToFire = () => (
  <>
    <span className={s.byFinger}>칸을 눌러 고르고, 한 번 더 누르면 쏴요</span>
    <span className={s.byMouse}>쏠 칸을 눌러요</span>
  </>
);

const LONGEST = ["35번 안에 배 4척을 찾아요", <HowToFire key="how" />];

/** 배 그림. tone은 lib/games/sea/art.js의 TONES */
export function Boat({ index, vertical = false, tone = "own" }) {
  const long = FLEET[index] * U;
  return <Art shapes={boatArt(index, vertical, tone)} w={vertical ? U : long} h={vertical ? long : U} className={s.fill} />;
}

const BURST = burstShapes();

/** 방금 쏜 자리 효과: 빈 바다는 물이 튀고, 배를 찾으면 번쩍해요 */
function ShotFx({ cell, result }) {
  return result === "miss" ? (
    <span className={s.splash} style={placeCell(cell)} aria-hidden="true">
      <i />
      <b />
      <b />
      <b />
      <b />
    </span>
  ) : (
    <span className={s.flash} style={placeCell(cell)} aria-hidden="true">
      <i />
      <span>
        <Art shapes={BURST} className={s.fill} />
      </span>
    </span>
  );
}

/** 찾는 바다에 보여 줄 배들: 다 찾은 배, 판이 끝났으면(reveal) 못 찾은 배도 흐리게 */
export const foundShips = (fleet, sunk, reveal) =>
  fleet.map((ship, index) => ({ index, ship, tone: sunk.includes(index) ? "found" : "reveal" })).filter(({ tone }) => tone === "found" || reveal);

/**
 * marks: 쏜 사람이 아는 바다(marksOf) · ships: [{ index, ship, tone }] · mine: 내 바다(상대가 다 찾은 내 배에도 번쩍 표시를 남겨요)
 * last: 마지막으로 쏜 칸(없으면 비워요) · shot: 이 화면에서 방금 쏜 것 { key, cell, result, ship } — 한 번 효과를 보여 줘요
 */
export function Sea({ marks, ships, mine = false, last, shot = null, label, children }) {
  const look = marks.join();
  const water = useMemo(() => seaShapes(marks), [look]); // eslint-disable-line react-hooks/exhaustive-deps
  const signs = useMemo(() => markShapes(marks, mine), [look, mine]); // eslint-disable-line react-hooks/exhaustive-deps
  const risen = shot?.result === "sunk" && !mine ? shot.ship : null;
  return (
    <div className={s.sea} role={label ? "img" : undefined} aria-label={label}>
      <Art shapes={water} w={SIDE} h={SIDE} className={s.fill} />
      {ships.map(({ index, ship, tone }) => (
        <span key={index} className={`${s.boat} ${risen === index ? s.risen : ""}`} style={placeShip(ship, index)}>
          <Boat index={index} vertical={ship.vertical} tone={tone} />
        </span>
      ))}
      <Art shapes={signs} w={SIDE} h={SIDE} className={s.fill} />
      {last !== undefined && <span className={s.last} style={placeCell(last)} />}
      {shot && <ShotFx key={shot.key} cell={shot.cell} result={shot.result} />}
      {children}
    </div>
  );
}

/** 칸마다 읽어 줄 말(화면 읽기 프로그램용) */
const MARK_NAMES = { unknown: "아직 안 쏜 칸", miss: "빈 바다", water: "빈 바다", hit: "배를 찾은 칸", sunk: "다 찾은 배" };

/**
 * 배를 찾는 바다(name)의 누르는 칸들. 손가락은 한 번 눌러 고르고 같은 칸을 한 번 더 눌러 쏴요(옆 칸을 잘못 누르기 쉬워서).
 * 마우스와 키보드는 한 번에 쏴요. aim은 고른 칸 { cell, sure }: sure면 내 차례가 아닐 때(ready가 아닐 때) 쏘려고 누른 칸이라,
 * 내 차례가 되면 부른 쪽에서 저절로 쏴요.
 * 키보드는 Tab으로 들어와 방향키로 옮기고 Enter나 Space로 쏴요. focusFirst: 키보드로 시작했으면 바로 첫 칸에 초점을 둬요
 */
export function Targets({ name, marks, aim, ready, focusFirst = false, onAim, onFire }) {
  const finger = useRef(false);
  const cells = useRef([]);
  const [at, setAt] = useState(cellOf(3, 3));
  useEffect(() => {
    if (focusFirst) cells.current[at].focus({ preventScroll: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const press = (cell, byKey) => {
    if (marks[cell] !== "unknown") return;
    const sure = byKey || !finger.current || aim?.cell === cell;
    if (sure && ready) onFire(cell);
    else onAim({ cell, sure });
  };
  const move = (e, cell) => {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    const row = rowOf(cell) + step[0];
    const col = colOf(cell) + step[1];
    if (row >= 0 && col >= 0 && row < SIZE && col < SIZE) cells.current[cellOf(row, col)].focus();
  };

  return (
    <div
      className={s.targets}
      role="group"
      aria-label={`${name}. 방향키로 옮기고 Enter로 쏴요`}
      onPointerDown={(e) => (finger.current = e.pointerType !== "mouse")}
    >
      {Array.from({ length: CELLS }, (_, cell) => (
        <button
          key={cell}
          ref={(el) => {
            cells.current[cell] = el;
          }}
          type="button"
          className={marks[cell] === "unknown" ? s.target : undefined}
          tabIndex={cell === at ? 0 : -1}
          aria-disabled={marks[cell] !== "unknown" || undefined}
          aria-label={`${rowOf(cell) + 1}행 ${colOf(cell) + 1}열, ${aim?.cell === cell ? "고른 칸" : MARK_NAMES[marks[cell]]}`}
          onFocus={() => setAt(cell)}
          onKeyDown={(e) => move(e, cell)}
          onClick={(e) => press(cell, e.detail === 0)}
        />
      ))}
      {aim && (
        <span className={`${s.aim} ${aim.sure ? s.sure : ""}`} style={placeCell(aim.cell)}>
          <Art shapes={AIM} className={s.fill} />
        </span>
      )}
    </div>
  );
}

/** 찾는 바다의 제목과 배 4척(칸 위에 놓아서 몇 칸짜리인지 보여요). 다 찾은 배는 흐려지고 ✓ */
export function FoeHead({ title, found }) {
  return (
    <div className={s.head}>
      <b>{title}</b>
      <ul aria-label={`남은 배 ${FLEET.length - found.length}척`}>
        {FLEET.map((length, index) => {
          const gone = found.includes(index);
          return (
            <li
              key={index}
              className={gone ? s.gone : undefined}
              style={{ "--long": length }}
              aria-label={`${SHIP_NAMES[index]} ${length}칸${gone ? ", 다 찾음" : ""}`}
            >
              <Boat index={index} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const SAMPLE = {
  unknown: tileShapes("unknown"),
  miss: [...tileShapes("miss"), ...markShapes(["miss"])],
  hit: [...tileShapes("hit"), ...BURST],
  sunk: [...tileShapes("sunk"), ...tileShapes("sunk", U)],
};
/** 칸 색이 무엇을 뜻하는지 보여 주는 그림 */
export function SeaHow() {
  return (
    <ul className={s.how}>
      <li>
        <span>
          <Art shapes={SAMPLE.unknown} className={s.fill} />
        </span>
        안 쏜 칸
      </li>
      <li>
        <span>
          <Art shapes={SAMPLE.miss} className={s.fill} />
        </span>
        빈 바다
      </li>
      <li>
        <span>
          <Art shapes={SAMPLE.hit} className={s.fill} />
        </span>
        배 찾은 칸
      </li>
      <li>
        <span className={s.howWide}>
          <Art shapes={SAMPLE.sunk} w={U * 2} className={s.fill} />
          <Boat index={3} />
        </span>
        다 찾은 배
      </li>
    </ul>
  );
}
