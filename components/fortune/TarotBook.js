"use client";

import styles from "./tarot.module.css";
import { TarotMini } from "./TarotCard";
import { CARDS, artSrc } from "@/lib/fortune/tarot";

/** 펼친 카드가 화면 밖에 있으면 보이는 데까지만 옮겨요 */
function reveal(e) {
  if (!e.currentTarget.open) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  e.currentTarget.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
}

/**
 * 스물두 장의 뜻: 카드를 늘어놓고, 누르면 그 자리 아래에 큰 그림과 글이 펼쳐져요(한 번에 한 장).
 * 접힌 글도 HTML에 그대로 들어 있어요. '지난 카드'를 누르면 여기 해당 카드가 펼쳐져요.
 */
export default function TarotBook() {
  return (
    <div className={styles.book}>
      {CARDS.map((c) => (
        <details key={c.no} id={`tarot-${c.no}`} name="tarot-book" className={styles.entry} onToggle={reveal}>
          <summary>
            <TarotMini card={c} />
            <span className={styles.entryName}>
              <i>{c.no}</i> {c.name}
            </span>
            <span className={styles.entryKey}>{c.key[0]}</span>
          </summary>
          <div className={styles.entryBody}>
            <img src={artSrc(c.no)} alt={c.alt} width={480} height={720} loading="lazy" draggable="false" />
            <div>
              <p className={styles.entryKeys}>
                <span lang="en">{c.en}</span>
                {c.key.join(" · ")}
              </p>
              <h4>카드의 뜻</h4>
              <p>{c.mean}</p>
              <h4>그림 이야기</h4>
              <p>{c.tale}</p>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
