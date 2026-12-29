"use client";

import { useEffect, useRef, useState } from "react";
import games from "../games.module.css";
import s from "./sea.module.css";
import { ARROWS, Boat, placeShip, Sea, Status } from "./Sea";
import { SHIP_NAMES } from "@/lib/games/sea/art";
import { cellAt, moveShip, sameShip, shipThrough, stepShip, turnShip } from "@/lib/games/sea/placing";
import { CELLS, FLEET, randomFleet, shipCells } from "@/lib/games/sea/sea";

/*
 * 배 숨기기: 무작위로 놓인 채 시작해서, 배를 끌어 옮기고(잡은 칸이 손가락을 따라가요) 누르면 가로↔세로로 돌려요.
 * 놓을 수 없는 자리는 빨갛게 보이고, 거기서 손을 떼면 제자리로 돌아가요. 키보드는 방향키로 옮기고 Enter로 돌려요.
 */

const CALM = new Array(CELLS).fill("unknown");
/** 손가락이 이만큼(px) 움직이기 전에 떼면 누른 것(돌리기) */
const TAP_SLOP = 8;
const WARN_MS = 2200;
/** 안내 두 줄: 평소 · 놓을 수 없는 자리(move) · 가까이에 돌릴 자리가 없음(turn) */
const TEXT = {
  calm: ["상대가 못 찾게 내 배를 숨겨요", "끌어서 옮기고, 눌러서 돌려요"],
  move: ["거기는 놓을 수 없어요", "배끼리는 대각선까지 한 칸씩 띄워야 해요"],
  turn: ["둘레가 좁아서 못 돌려요", "넓은 곳으로 끌어 놓고 눌러 보세요"],
};
const LONGEST = [TEXT.calm[0], TEXT.move[1]];

export default function SeaPlacer({ onDone }) {
  const [fleet, setFleet] = useState(() => randomFleet(Math.random));
  /** 끌고 있는 배: { index, grab(잡은 칸이 배의 몇 번째인지), x0, y0, moved, ship(지금 놓일 자리), ok } */
  const [drag, setDrag] = useState(null);
  /** 방금 안 된 일: "move" | "turn" | null */
  const [warn, setWarn] = useState(null);
  const boardRef = useRef(null);
  // 화면이 다시 그려지기 전에 다음 손가락 움직임이 와도 맞게, 지금 값은 여기서 읽어요
  const live = useRef({ drag: null, pointer: null, byPointer: false });

  useEffect(() => {
    if (!warn) return;
    const t = setTimeout(() => setWarn(null), WARN_MS);
    return () => clearTimeout(t);
  }, [warn]);

  const show = (next) => {
    live.current.drag = next;
    setDrag(next);
  };
  /** 바뀐 배들을 놓아요. 안 되는 일(null)이면 이유(why)를 알려 줘요 */
  const put = (next, why) => {
    setWarn(next ? null : why);
    if (next) setFleet(next);
  };
  const cellUnder = (e) => {
    const sea = boardRef.current.firstElementChild; // 테두리 안쪽이 칸들이 놓인 자리예요
    const { left, top } = sea.getBoundingClientRect();
    return cellAt((e.clientX - left - sea.clientLeft) / sea.clientWidth, (e.clientY - top - sea.clientTop) / sea.clientHeight);
  };

  const grab = (e, index) => {
    if (live.current.drag || (e.pointerType === "mouse" && e.button !== 0)) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return; // 화면 읽기 프로그램이 만들어 낸 누르기는 붙잡을 손가락이 없어요. 뒤따라오는 click(press)이 돌려요
    }
    live.current.pointer = e.pointerId;
    live.current.byPointer = true;
    const at = shipCells(fleet[index], FLEET[index]).indexOf(cellUnder(e));
    show({ index, grab: Math.max(0, at), x0: e.clientX, y0: e.clientY, moved: false, ship: fleet[index], ok: true });
  };
  const pull = (e) => {
    const d = live.current.drag;
    if (!d || e.pointerId !== live.current.pointer) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) <= TAP_SLOP) return;
    const ship = shipThrough(FLEET[d.index], d.ship.vertical, cellUnder(e), d.grab);
    if (d.moved && sameShip(ship, d.ship)) return;
    show({ ...d, moved: true, ship, ok: moveShip(fleet, d.index, ship) !== null });
  };
  const drop = (e) => {
    const d = live.current.drag;
    if (!d || e.pointerId !== live.current.pointer) return;
    show(null);
    if (!d.moved) put(turnShip(fleet, d.index, d.grab), "turn");
    else if (!sameShip(d.ship, fleet[d.index])) put(moveShip(fleet, d.index, d.ship), "move");
  };
  const cancel = (e) => e.pointerId === live.current.pointer && show(null);

  /** 손가락·마우스는 뗄 때(drop) 이미 돌렸으니, 여기서는 키보드와 화면 읽기 프로그램이 누른 것만 받아요 */
  const press = (index) => {
    if (live.current.byPointer) live.current.byPointer = false;
    else put(turnShip(fleet, index, 0), "turn");
  };
  const step = (e, index) => {
    live.current.byPointer = false;
    const by = ARROWS[e.key];
    if (!by) return;
    e.preventDefault();
    put(stepShip(fleet, index, ...by), "move");
  };

  const away = drag && drag.moved && !sameShip(drag.ship, fleet[drag.index]);
  const say = away && !drag.ok ? "move" : (warn ?? "calm");
  return (
    <div className={`${s.table} ${s.placer}`}>
      <Status tone={say === "calm" ? "go" : "bad"} title={TEXT[say][0]} longest={LONGEST}>
        {TEXT[say][1]}
      </Status>
      <div className={s.big} ref={boardRef}>
        <Sea marks={CALM} ships={away ? [{ index: drag.index, ship: fleet[drag.index], tone: "ghost" }] : []}>
          {fleet.map((home, index) => {
            const held = drag?.index === index;
            const ship = held ? drag.ship : home;
            return (
              <button
                key={index}
                type="button"
                className={`${s.ship} ${held ? s.held : ""}`}
                style={placeShip(ship, index)}
                aria-label={`${SHIP_NAMES[index]} ${FLEET[index]}칸, ${ship.vertical ? "세로" : "가로"}, ${ship.row + 1}행 ${ship.col + 1}열부터. 방향키로 옮기고 Enter로 돌려요`}
                onPointerDown={(e) => grab(e, index)}
                onPointerMove={pull}
                onPointerUp={drop}
                onPointerCancel={cancel}
                onKeyDown={(e) => step(e, index)}
                onClick={() => press(index)}
              >
                <Boat index={index} vertical={ship.vertical} tone={held ? (drag.ok ? "held" : "bad") : "own"} />
              </button>
            );
          })}
        </Sea>
      </div>
      <div className={`${games.btns} ${s.placerBtns}`}>
        <button type="button" className={games.btn} onClick={() => put(randomFleet(Math.random))}>
          🎲 다시 섞기
        </button>
        <button type="button" className={games.primary} onClick={(e) => onDone(fleet, e.detail === 0)}>
          이대로 시작
        </button>
      </div>
    </div>
  );
}
