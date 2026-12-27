import n from "./name.module.css";

/** 한 줄 적는 데 걸리는 시간. 이름이 길어 줄이 많아지면 줄마다 조금씩 빨라져요 */
const stepOf = (rows) => Math.min(280, Math.round(1700 / rows.length));
/** 동그라미까지 다 그려지는 때(ms) */
export const writeTime = (rows) => stepOf(rows) * (rows.length + 1) + 450;

/**
 * 공책 한 장에 적은 이름 궁합 계산: 이름 줄 → 획수 줄 → 이웃끼리 더한 끝자리 줄 → 마지막 두 자리에 빨간 동그라미.
 * 줄마다 한 칸씩 줄고 가운데로 모이기 때문에, 숫자는 늘 바로 위 두 숫자의 사이에 놓여요.
 */
export default function NamePaper({ letters, rows, animate = false }) {
  const last = rows.length - 1;
  const spoken =
    letters.map((l, i) => `${l.letter} ${rows[0][i]}획`).join(", ") +
    `. 이웃한 두 수를 더해 끝자리만 남기며 내려가면 마지막에 ${rows[last][0]}, ${rows[last][1]}만 남아요.`;
  return (
    <div
      className={`${n.paper} ${animate ? n.writing : ""}`}
      style={{ "--n": letters.length, "--step": `${stepOf(rows)}ms` }}
      role="img"
      aria-label={spoken}
    >
      <div className={n.sheet}>
        <div className={`${n.row} ${n.names}`} style={{ "--r": 0 }}>
          {letters.map((l, i) => (
            <span key={i} className={l.mine ? n.mine : n.theirs} style={{ "--c": i }}>
              {l.letter}
            </span>
          ))}
        </div>
        {rows.map((row, r) => (
          <div key={r} className={n.row} style={{ "--r": r + 1 }}>
            {row.map((num, i) => (
              <span
                key={i}
                className={r === 0 ? `${letters[i].mine ? n.mine : n.theirs} ${num > 9 ? n.two : ""}` : undefined}
                style={{ "--c": i }}
              >
                {num}
              </span>
            ))}
            {r === last && (
              <svg className={n.circle} viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength="1" d="M62 7C38 1 8 9 6 30c-2 18 22 25 46 24 26-1 44-11 42-28C92 10 66 3 40 8" />
              </svg>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
