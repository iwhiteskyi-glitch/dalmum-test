import s from "./stack.module.css";
import { tileUrl } from "@/lib/games/link/pictures";

// 어떤 타일을 뺄 수 있는지 한눈에 보여 주는 그림(다섯 장 한 줄 + 위에 한 장).
const TILE = 42;
const LIFT = 6;
// 그림 번호: 0 도넛 · 4 바나나 · 13 별 · 5 딸기 · 6 커피
const PILE = [
  { x: 0, z: 0, picture: 0, ok: true },
  { x: 1, z: 0, picture: 4, ok: false },
  { x: 2, z: 0, picture: 13, ok: false },
  { x: 3, z: 0, picture: 5, ok: false },
  { x: 4, z: 0, picture: 0, ok: true },
  { x: 2.5, z: 1, picture: 6 },
];

export default function StackHow() {
  return (
    <figure className={s.how}>
      <div className={s.pile} style={{ width: TILE * 5 + LIFT + 4, height: TILE * 1.42 + LIFT + 14, "--tile": `${TILE}px` }} aria-hidden="true">
        {PILE.map(({ x, z, picture, ok }, i) => (
          <span
            key={i}
            className={`${s.tile} ${ok ? s.howOk : ""}`}
            style={{ transform: `translate(${x * TILE + (1 - z) * LIFT}px, ${z ? 0 : TILE * 0.42 + LIFT}px)`, zIndex: z + 1 }}
          >
            <img src={tileUrl(picture)} alt="" width="128" height="128" />
            {ok !== undefined && <i className={ok ? s.markOk : s.markNo}>{ok ? "✓" : "✕"}</i>}
          </span>
        ))}
      </div>
      <figcaption>
        <b>도넛</b>은 한쪽 옆이 비어서 지금 뺄 수 있어요. <b>바나나</b>는 양옆이 막혔고, <b>별</b>과 <b>딸기</b>는 위에 커피가 얹혀 있어 아직이에요.
      </figcaption>
    </figure>
  );
}
